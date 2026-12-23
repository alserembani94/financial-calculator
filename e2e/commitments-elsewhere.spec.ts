// Commitments on Salary and Your map in a real browser (#228): the way between the three pages in each
// language, no sideways scroll at 320px and 375px with 200% text, and axe in light and dark.
//
// That the figures and signals are the same on every page is checked in
// src/commitments/Elsewhere.test.tsx, and what each card says in src/salary and src/map.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
	forbidOffsite,
	runsPast,
	SALARY_KEY,
	setTextSize,
	sideways,
	THEME_KEY,
} from "./page";

const KEY = "petawang-commitments";

/** Saved salary details and lines, put in storage before the page reads them, on the first load. */
async function seed(
	page: Page,
	lines: Record<string, unknown>[],
	salary: Record<string, unknown> = {},
) {
	await page.addInitScript(
		([salaryKey, salaryValue, key, value]) => {
			if (sessionStorage.getItem("seeded")) return;
			const today = new Date();
			const enteredIn = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
			localStorage.setItem(salaryKey, salaryValue);
			localStorage.setItem(
				key,
				JSON.stringify({
					lines: (JSON.parse(value) as object[]).map((each, i) => ({
						id: i + 1,
						name: "",
						enteredIn,
						...each,
					})),
				}),
			);
			sessionStorage.setItem("seeded", "1");
		},
		[
			SALARY_KEY,
			JSON.stringify({
				salary: 500_000,
				age: 30,
				status: "single",
				children: 0,
				skbbk: true,
				zakat: false,
				wifeDeduction: false,
				savedOn: "2026-12-01",
				...salary,
			}),
			KEY,
			JSON.stringify(lines),
		] as const,
	);
}

/** A car loan and rent: on RM 5,000, a DSR of 27.06% and RM 2,113.37 left (#219, #220). */
const SOME = [
	{ kind: "car", amount: 115_483 },
	{ kind: "rent", amount: 100_000 },
];
/** Twenty of the largest lines: millions in every figure, far over take-home. */
const FULL = Array.from({ length: 20 }, (_, i) => ({
	kind: ["house", "personal", "rent", "ptptn", "otherLoan", "otherPayment"][
		i % 6
	],
	amount: 99_999_999,
}));

const WORDS = {
	en: {
		prefix: "",
		title: "Your commitments",
		see: "See your commitments",
		h1: "Your commitments",
		tile: "Left after commitments",
	},
	ms: {
		prefix: "/ms",
		title: "Komitmen anda",
		see: "Lihat komitmen anda",
		h1: "Komitmen anda",
		tile: "Baki selepas komitmen",
	},
} as const;

for (const [lang, width] of [
	["en", 1440],
	["ms", 390],
] as const)
	test(`${lang} at ${width}px: Salary's card and Your map's Left after commitments tile show what Commitments does, and lead to it`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		const offsite = forbidOffsite(page);
		// Take-home RM 4,268.20, less RM 1,154.83 and RM 1,000.00.
		const left = page.locator('[data-figure="left-after"]');
		await page.setViewportSize({ width, height: 900 });
		await seed(page, SOME);
		await page.goto(`${W.prefix}/salary`);
		await expect(left).toHaveAttribute("data-sen", "211337");
		await page.getByRole("link", { name: W.see }).click();
		await expect(page).toHaveURL(new RegExp(`${W.prefix}/commitments$`));
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(W.h1);
		await expect(left).toHaveAttribute("data-sen", "211337");
		await page.goto(`${W.prefix}/map`);
		await expect(
			page.locator('[data-tile="left"] [data-figure="left-after"]'),
		).toHaveAttribute("data-sen", "211337");
		await page.getByRole("link", { name: W.tile }).click();
		await expect(page).toHaveURL(new RegExp(`${W.prefix}/commitments$`));
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(W.h1);
		expect(offsite).toEqual([]);
	});

const salaryCard = (page: Page, title: string) =>
	page
		.locator("div", {
			has: page.getByRole("heading", { name: title, level: 3, exact: true }),
		})
		.last();

/** The page's text and controls: the drawings behind the hero are clipped by their own box. */
const TEXT = "main :is(p, span, a, h2, h3, li, button, dd, dt)";

for (const width of [320, 375])
	test(`no sideways scroll at ${width}px with 200% text: Salary's card and Your map's tiles, in both languages`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seed(page, FULL);
		const wide: string[] = [];
		for (const lang of ["en", "ms"] as const) {
			const W = WORDS[lang];
			await page.goto(`${W.prefix}/salary`);
			await salaryCard(page, W.title).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const salary = await sideways(page);
			if (salary > 0) wide.push(`${lang} Salary by ${salary}px`);
			// The card's amounts break inside themselves rather than run into its padding (QA228-1).
			for (const each of await salaryCard(page, W.title).evaluate((card) => {
				const style = getComputedStyle(card);
				const inside =
					card.getBoundingClientRect().right -
					Number.parseFloat(style.borderRightWidth) -
					Number.parseFloat(style.paddingRight);
				return [...card.querySelectorAll("[data-figure], p")]
					.filter((el) => el.getBoundingClientRect().right > inside + 0.5)
					.map((el) => `"${(el.textContent ?? "").slice(0, 30)}"`);
			}))
				wide.push(`${lang} Salary card: ${each}`);
			for (const each of await runsPast(page, TEXT, "main"))
				wide.push(`${lang} Salary: ${each}`);

			await page.goto(`${W.prefix}/map`);
			await page.locator('[data-figure="ndi"]').waitFor();
			await page.evaluate(() => document.fonts.ready);
			const map = await sideways(page);
			if (map > 0) wide.push(`${lang} Your map by ${map}px`);
			for (const each of await runsPast(page, TEXT, "main"))
				wide.push(`${lang} Your map: ${each}`);
			// Nothing runs out of a tile, or scrolls inside it (#419).
			for (const each of await runsPast(
				page,
				'[data-tile="left"] :is(p, span, a, h2, li)',
				'[data-tile="left"]',
			))
				wide.push(`${lang} Your map's hero tile: ${each}`);
			const inner = await page
				.locator('[data-tile="left"] > *')
				.evaluate((e) => e.scrollWidth - e.clientWidth);
			if (inner > 0) wide.push(`${lang} the hero tile scrolls by ${inner}px`);
		}
		expect(wide).toEqual([]);
	});

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);
const axeViolations = (page: Page) =>
	page.evaluate(async () => {
		const result = await (
			window as unknown as {
				axe: {
					run: (options: object) => Promise<{
						violations: { id: string; nodes: unknown[] }[];
					}>;
				};
			}
		).axe.run({
			runOnly: {
				type: "tag",
				values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
			},
		});
		return result.violations.map((v) => `${v.id} (${v.nodes.length})`);
	});

for (const lang of ["en", "ms"] as const)
	test(`${lang}: axe finds nothing on Salary's card and Your map's tiles, in light and dark`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		for (const theme of ["light", "dark"] as const)
			for (const [lines, salary] of [
				[SOME, {}],
				// Above BNM's 60%: the concern sides, and Salary's card's over line.
				[
					[
						{ kind: "house", amount: 180_000 },
						{ kind: "rent", amount: 120_000 },
					],
					{ salary: 300_000 },
				],
				[[], {}],
			] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width: 375, height: 740 });
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await seed(page, [...lines], salary);
				for (const path of [`${W.prefix}/salary`, `${W.prefix}/map`]) {
					await page.goto(path);
					await page.getByRole("heading", { level: 1 }).waitFor();
					await page.addScriptTag({ content: AXE });
					await page.waitForFunction(() =>
						document.getAnimations().every((a) => a.playState !== "running"),
					);
					expect(
						await axeViolations(page),
						`${theme} ${path} ${lines.length} lines`,
					).toEqual([]);
				}
				await context.close();
			}
	});
