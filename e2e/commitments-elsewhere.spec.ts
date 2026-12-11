// Commitments on Salary and Your map in a real browser (#228, spec #205 "Salary and Your map"):
// Salary's card in both states and Your map's DSR and NDI cards, in English and Malay, on a phone
// and a laptop, each figure the one Commitments shows and each link to Commitments; no sideways
// scroll at 320px and 375px with 200% text; and axe in light and dark. The header's one row is
// site-header.spec.ts's, and is unchanged.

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
		withSome:
			"RM 1,154.83 a month goes to loans and credit and RM 1,000.00 to other monthly payments, leaving RM 2,113.37.",
		rules: "Take-home uses 2026 rules, from your saved salary.",
		see: "See your commitments",
		none: "Add your commitments to see what's left after them.",
		add: "Add your commitments",
		dsr: "Debt service ratio (DSR)",
		ndi: "Net disposable income (NDI)",
		noLoans: "Add your loans and credit to see your DSR and NDI.",
		h1: "Your commitments",
	},
	ms: {
		prefix: "/ms",
		title: "Komitmen anda",
		withSome:
			"RM 1,154.83 sebulan digunakan untuk pinjaman dan kredit dan RM 1,000.00 untuk bayaran bulanan lain, dengan baki RM 2,113.37.",
		rules:
			"Gaji bersih menggunakan peraturan tahun 2026, daripada gaji yang anda simpan.",
		see: "Lihat komitmen anda",
		none: "Masukkan komitmen anda untuk melihat baki selepas semuanya dibayar.",
		add: "Masukkan komitmen",
		dsr: "Nisbah khidmat hutang (DSR)",
		ndi: "Pendapatan boleh guna bersih (NDI)",
		noLoans: "Masukkan pinjaman dan kredit anda untuk melihat DSR dan NDI.",
		h1: "Komitmen anda",
	},
} as const;

const norm = (text: string) => text.replace(/\s+/g, " ").trim();
const salaryCard = (page: Page, title: string) =>
	page
		.locator("div", {
			has: page.getByRole("heading", { name: title, level: 2, exact: true }),
		})
		.last();
/** Every amount and share on the page, by its key. */
const figures = (page: Page) =>
	page.evaluate(() =>
		Object.fromEntries(
			[...document.querySelectorAll("[data-figure]")].map((el) => [
				el.getAttribute("data-figure"),
				el.getAttribute("data-sen") ?? el.getAttribute("data-basis-points"),
			]),
		),
	);

const SIZES = [
	{ name: "phone", width: 390, height: 844 },
	{ name: "laptop", width: 1440, height: 900 },
] as const;

for (const lang of ["en", "ms"] as const)
	for (const size of SIZES) {
		const W = WORDS[lang];
		test(`${lang} ${size.name}: Salary's card and Your map's DSR and NDI show Commitments' figures, and link to it`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			await page.setViewportSize(size);
			await seed(page, SOME);
			await page.goto(`${W.prefix}/commitments`);
			await page.locator('[data-figure="dsr"]').waitFor();
			const shown = await figures(page);

			await page.goto(`${W.prefix}/salary`);
			const card = salaryCard(page, W.title);
			await expect(card).toBeVisible();
			expect(norm(await card.innerText())).toBe(
				`${W.title} ${W.withSome} ${W.rules} ${W.see}`,
			);
			for (const key of ["loans-total", "payments-total", "left-after"])
				await expect(
					card.locator(`[data-figure="${key}"]`),
					key,
				).toHaveAttribute("data-sen", shown[key] as string);
			// Just before "What this adds up to by 60", and nothing else on Salary moves.
			const next = card.locator("xpath=following-sibling::*[1]");
			await expect(next.getByRole("heading", { level: 2 })).toHaveText(
				lang === "en"
					? "What this adds up to by 60"
					: "Simpanan anda pada umur 60",
			);
			await expect(page.locator('[data-figure="take-home"]')).toBeVisible();

			await page.goto(`${W.prefix}/map`);
			const dsr = page.getByRole("region", { name: W.dsr });
			const ndi = page.getByRole("region", { name: W.ndi });
			await expect(dsr).toBeVisible();
			await expect(ndi).toBeVisible();
			await expect(dsr.locator('[data-figure="dsr"]')).toHaveAttribute(
				"data-basis-points",
				shown.dsr as string,
			);
			await expect(ndi.locator('[data-figure="ndi"]')).toHaveAttribute(
				"data-sen",
				shown.ndi as string,
			);
			const see = page.getByRole("link", { name: W.see });
			await see.click();
			await expect(page).toHaveURL(new RegExp(`${W.prefix}/commitments$`));
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(W.h1);
			expect(offsite).toEqual([]);
		});

		test(`${lang} ${size.name}: with nothing saved, Salary's card and Your map's line lead to Commitments`, async ({
			page,
		}) => {
			await page.setViewportSize(size);
			await seed(page, []);
			await page.goto(`${W.prefix}/salary`);
			const card = salaryCard(page, W.title);
			expect(norm(await card.innerText())).toBe(
				`${W.title} ${W.none} ${W.add}`,
			);
			await page.goto(`${W.prefix}/map`);
			// In a card under Salary's card's title, an h2 like the DSR and NDI cards' (CR228-3).
			const noLoans = salaryCard(page, W.title);
			expect(norm(await noLoans.innerText())).toBe(
				`${W.title} ${W.noLoans} ${W.add}`,
			);
			await expect(page.getByRole("region", { name: W.dsr })).toHaveCount(0);
			await expect(page.getByRole("region", { name: W.ndi })).toHaveCount(0);
			await page.getByRole("link", { name: W.add }).click();
			await expect(page).toHaveURL(new RegExp(`${W.prefix}/commitments$`));
		});

		test(`${lang} ${size.name}: with payments only, Your map's card leads to the commitments saved`, async ({
			page,
		}) => {
			await page.setViewportSize(size);
			await seed(page, [{ kind: "rent", amount: 100_000 }]);
			await page.goto(`${W.prefix}/map`);
			const noLoans = salaryCard(page, W.title);
			expect(norm(await noLoans.innerText())).toBe(
				`${W.title} ${W.noLoans} ${W.see}`,
			);
			await expect(page.getByRole("link", { name: W.add })).toHaveCount(0);
			await page.getByRole("link", { name: W.see }).click();
			await expect(page).toHaveURL(new RegExp(`${W.prefix}/commitments$`));
		});
	}

/** The page's text and controls: the drawings behind the hero are clipped by their own box. */
const TEXT = "main :is(p, span, a, h2, h3, li, button, dd, dt)";

for (const width of [320, 375])
	test(`no sideways scroll at ${width}px with 200% text: Salary's card and Your map's cards, in both languages`, async ({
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
			for (const name of [W.dsr, W.ndi]) {
				const inner = await page
					.getByRole("region", { name })
					.evaluate((e) => e.scrollWidth - e.clientWidth);
				if (inner > 0) wide.push(`${lang} ${name} scrolls by ${inner}px`);
			}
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
	test(`${lang}: axe finds nothing on Salary's card and Your map's cards, in light and dark`, async ({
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
