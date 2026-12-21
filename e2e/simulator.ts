// The Simulator (#317) in a real browser: what's saved before a page opens, shared by
// simulator.spec.ts, stress.spec.ts and a11y.spec.ts.

import type { Page } from "@playwright/test";
import { savedRecord } from "./map";
import { SALARY_KEY, WHAT_YOU_OWN_KEY } from "./page";

export const SIMULATOR_KEY = "petawang-simulator";

/** What you own with EPF and a bank account, both projected, and a house, which isn't. */
export const SIMULATOR_ITEMS = [
	{
		id: 1,
		kind: "epf",
		name: "",
		asAt: "2026-12",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
		enteredOn: "2026-12-01",
	},
	{ id: 2, kind: "bank", name: "", asAt: "2026-12", value: 800_000 },
	{ id: 3, kind: "property", name: "", asAt: "2026-12", value: 50_000_000 },
];

/**
 * Saves a salary of RM 5,000.00 at 30 (or `age`), What you own's items (or `items`) and, if given, the
 * Simulator's settings, once, before the first page opens: a reload keeps what the page saved since.
 */
export const seedSimulator = (
	page: Page,
	{
		age = 30,
		settings,
		items = SIMULATOR_ITEMS,
	}: { age?: number; settings?: object; items?: readonly object[] } = {},
) =>
	page.addInitScript(
		([salaryKey, salary, ownKey, own, simKey, sim]) => {
			if (sessionStorage.getItem("seeded")) return;
			sessionStorage.setItem("seeded", "1");
			localStorage.setItem(salaryKey, salary);
			localStorage.setItem(ownKey, own);
			if (sim) localStorage.setItem(simKey, sim);
		},
		[
			SALARY_KEY,
			savedRecord({ age }),
			WHAT_YOU_OWN_KEY,
			JSON.stringify({ version: 5, items }),
			SIMULATOR_KEY,
			settings ? JSON.stringify({ version: 2, ...settings }) : "",
		] as const,
	);

/**
 * What runs over in the projection chart, in the page (`page.evaluate`): the axis's first and last
 * labels' text drawn over each other, and any of the chart's text past the chart's own box, into
 * its card's padding or beyond (QA318-9: "Kini, 30" over "Bersara pada umur 60", "RM 650 ribu" past
 * the column beside the plot). Text is measured line by line (its ranges' boxes), not by its
 * element's box, which text can run out of.
 */
export function chartTextProblems(): string[] {
	const TOLERANCE = 0.5;
	const problems: string[] = [];
	const lines = (el: Element) => {
		const range = document.createRange();
		range.selectNodeContents(el);
		return [...range.getClientRects()].filter((r) => r.width > 0);
	};
	const text = (el: Element) =>
		(el.textContent ?? "").replace(/\s+/g, " ").trim();
	for (const chart of document.querySelectorAll('[data-chart="projection"]')) {
		const box = chart.getBoundingClientRect();
		const axis = [
			...chart.querySelectorAll(':scope [aria-hidden="true"] > span'),
		].slice(-2);
		if (axis.length === 2) {
			const [start, end] = axis.map(lines);
			for (const a of start)
				for (const b of end)
					if (
						a.left < b.right - TOLERANCE &&
						b.left < a.right - TOLERANCE &&
						a.top < b.bottom - TOLERANCE &&
						b.top < a.bottom - TOLERANCE
					)
						problems.push(`"${text(axis[0])}" and "${text(axis[1])}" overlap`);
		}
		const walker = document.createTreeWalker(chart, NodeFilter.SHOW_TEXT);
		for (let n = walker.nextNode(); n; n = walker.nextNode()) {
			const parent = n.parentElement;
			if (!parent || !n.textContent?.trim()) continue;
			if (parent.closest(".sr-only, [hidden]")) continue;
			// The column's sizer: drawn nowhere, clipped away.
			if (parent.closest('[class*="clip-path"]')) continue;
			const range = document.createRange();
			range.selectNodeContents(n);
			for (const r of [...range.getClientRects()].filter((r) => r.width > 0)) {
				const by = Math.max(box.left - r.left, r.right - box.right);
				if (by > TOLERANCE)
					problems.push(
						`"${n.textContent.trim()}" runs ${Math.round(by * 10) / 10}px past the chart`,
					);
			}
		}
	}
	return problems;
}
