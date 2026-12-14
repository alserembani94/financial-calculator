// Your map's net worth card and its link to the Simulator in a real browser (#319, copy §14): in
// English and Malay, on a phone and a laptop, the card's figures What you own's hero's, to the sen,
// with the loans from Commitments, and each link going where it says; hidden with nothing entered
// on What you own; no sideways scroll at 320px and 375px with 200% text, with figures in the
// millions; and axe in light and dark.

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
	WHAT_YOU_OWN_KEY,
} from "./page";

const COMMITMENTS_KEY = "petawang-commitments";

/** This month as What you own and Commitments keep it: "2026-12". */
const MONTH = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;

/** Saved details, What you own's list and Commitments' lines, put in storage on the first load. */
async function seed(
	page: Page,
	items: Record<string, unknown>[],
	lines: Record<string, unknown>[],
	salary: Record<string, unknown> | null = {},
) {
	await page.addInitScript(
		([entries]) => {
			if (sessionStorage.getItem("seeded")) return;
			for (const [key, value] of entries as readonly (readonly [
				string,
				string | null,
			])[])
				if (value !== null) localStorage.setItem(key, value);
			sessionStorage.setItem("seeded", "1");
		},
		[
			[
				[
					SALARY_KEY,
					salary === null
						? null
						: JSON.stringify({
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
				],
				[
					WHAT_YOU_OWN_KEY,
					items.length === 0
						? null
						: JSON.stringify({
								version: 5,
								items: items.map((item, i) => ({
									id: i + 1,
									name: "",
									asAt: MONTH,
									...item,
								})),
							}),
				],
				[
					COMMITMENTS_KEY,
					JSON.stringify({
						lines: lines.map((line, i) => ({
							id: i + 1,
							name: "",
							enteredIn: MONTH,
							...line,
						})),
					}),
				],
			],
		] as const,
	);
}

/** EPF RM 60,000.00, a bank account RM 12,500.50 and a house RM 460,000.00. */
const SOME = [
	{
		kind: "epf",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
		enteredOn: "2026-12-01",
	},
	{ kind: "bank", value: 1_250_050 },
	{ kind: "property", value: 46_000_000 },
];
/** A house loan with RM 380,000.00 owed, a card, and a personal loan with no amount owed. */
const OWING = [
	{ kind: "house", amount: 185_000, owed: 38_000_000 },
	{ kind: "card", amount: 620_000 },
	{ kind: "personal", amount: 42_000 },
];
/** The largest figures: every account and item at its most, so each figure is in the millions. */
const LARGEST = [
	{
		kind: "epf",
		epf: {
			persaraan: 500_000_000,
			sejahtera: 500_000_000,
			fleksibel: 500_000_000,
		},
		enteredOn: "2026-12-01",
	},
	...Array.from({ length: 10 }, () => ({
		kind: "property",
		value: 10_000_000_000,
	})),
];

const WORDS = {
	en: {
		prefix: "",
		heading: "Net worth",
		withoutEpf: "Without EPF:",
		link: "See What you own",
		simulator: "Try your own figures in the Simulator",
		ownH1: "What you own",
		simulatorH1: "Simulator",
	},
	ms: {
		prefix: "/ms",
		heading: "Nilai bersih",
		withoutEpf: "Tanpa KWSP:",
		link: "Lihat Harta anda",
		simulator: "Cuba angka anda sendiri dalam Simulator",
		ownH1: "Harta anda",
		simulatorH1: "Simulator",
	},
} as const;

const norm = (text: string) => text.replace(/\s+/g, " ").trim();
const card = (page: Page, heading: string) =>
	page.getByRole("region", { name: heading, exact: true });
const sen = (page: Page, scope: string, name: string) =>
	page.locator(`${scope} [data-figure="${name}"]`).getAttribute("data-sen");

const SIZES = [
	{ name: "phone", width: 390, height: 844 },
	{ name: "laptop", width: 1440, height: 900 },
] as const;

for (const lang of ["en", "ms"] as const)
	for (const size of SIZES) {
		const W = WORDS[lang];
		test(`${lang} ${size.name}: Your map's net worth card shows What you own's figures and links there; the Simulator's link goes to it`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			await page.setViewportSize(size);
			await seed(page, SOME, OWING);
			await page.goto(`${W.prefix}/what-you-own`);
			await page.locator('main [data-figure="net-worth"]').waitFor();
			const net = await sen(page, "main", "net-worth");
			const withoutEpf = await sen(page, "main", "without-epf");
			// RM 532,500.50 owned, RM 386,200.00 owed; RM 60,000.00 of it EPF.
			expect([net, withoutEpf]).toEqual(["14630050", "8630050"]);

			await page.goto(`${W.prefix}/map`);
			const shown = card(page, W.heading);
			await expect(shown).toBeVisible();
			expect(await sen(page, "main section", "net-worth")).toBe(net);
			expect(await sen(page, "main section", "without-epf")).toBe(withoutEpf);
			expect(norm(await shown.innerText())).toBe(
				`${W.heading} RM 146,300.50 ${W.withoutEpf} RM 86,300.50 ${W.link}`,
			);

			const simulator = page.getByRole("link", { name: W.simulator });
			await expect(simulator).toBeVisible();
			await simulator.click();
			await expect(page).toHaveURL(new RegExp(`${W.prefix}/simulator$`));
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				W.simulatorH1,
			);

			await page.goto(`${W.prefix}/map`);
			await card(page, W.heading).getByRole("link", { name: W.link }).click();
			await expect(page).toHaveURL(new RegExp(`${W.prefix}/what-you-own$`));
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(W.ownH1);
			expect(offsite).toEqual([]);
		});

		test(`${lang} ${size.name}: no net worth card with nothing entered on What you own, loans or not`, async ({
			page,
		}) => {
			await page.setViewportSize(size);
			await seed(page, [], OWING);
			await page.goto(`${W.prefix}/map`);
			await page.getByRole("link", { name: W.simulator }).waitFor();
			await expect(card(page, W.heading)).toHaveCount(0);
			await expect(page.getByRole("link", { name: W.link })).toHaveCount(0);
		});
	}

/** The page's text and controls. */
const TEXT = "main :is(p, span, a, h2, h3, li, button, dd, dt)";

for (const width of [320, 375])
	test(`no sideways scroll at ${width}px with 200% text: Your map's net worth card in the millions, in both languages`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seed(page, LARGEST, [{ kind: "card", amount: 99_999_999 }]);
		const wide: string[] = [];
		for (const lang of ["en", "ms"] as const) {
			const W = WORDS[lang];
			await page.goto(`${W.prefix}/map`);
			const shown = card(page, W.heading);
			await shown.waitFor();
			await page.evaluate(() => document.fonts.ready);
			const by = await sideways(page);
			if (by > 0) wide.push(`${lang} Your map by ${by}px`);
			for (const each of await runsPast(page, TEXT, "main"))
				wide.push(`${lang} Your map: ${each}`);
			// Nothing in the card runs past its padding, and it doesn't scroll inside itself.
			for (const each of await shown.evaluate((section) => {
				const box = section.querySelector('[class*="rounded-card"]') as Element;
				const style = getComputedStyle(box);
				const inside =
					box.getBoundingClientRect().right -
					Number.parseFloat(style.borderRightWidth) -
					Number.parseFloat(style.paddingRight);
				return [...box.querySelectorAll("[data-figure], p, a, h2")]
					.filter((el) => el.getBoundingClientRect().right > inside + 0.5)
					.map((el) => `"${(el.textContent ?? "").slice(0, 30)}"`);
			}))
				wide.push(`${lang} card: ${each}`);
			const inner = await shown.evaluate((e) => e.scrollWidth - e.clientWidth);
			if (inner > 0) wide.push(`${lang} card scrolls by ${inner}px`);
		}
		expect(wide).toEqual([]);
	});

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);

for (const lang of ["en", "ms"] as const)
	test(`${lang}: axe finds nothing on Your map's net worth card, in light and dark`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		for (const theme of ["light", "dark"] as const)
			for (const [items, lines] of [
				[SOME, OWING],
				// Below zero.
				[[{ kind: "bank", value: 100_000 }], OWING],
			] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width: 375, height: 740 });
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await seed(page, [...items], [...lines]);
				await page.goto(`${W.prefix}/map`);
				await card(page, W.heading).waitFor();
				await page.addScriptTag({ content: AXE });
				await page.waitForFunction(() =>
					document.getAnimations().every((a) => a.playState !== "running"),
				);
				const violations = await page.evaluate(async () => {
					const result = await (
						window as unknown as {
							axe: {
								run: (
									context: object,
									options: object,
								) => Promise<{
									violations: { id: string; nodes: unknown[] }[];
								}>;
							};
						}
					).axe.run(
						{ include: [["main"]] },
						{
							runOnly: {
								type: "tag",
								values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
							},
						},
					);
					return result.violations.map((v) => `${v.id} (${v.nodes.length})`);
				});
				expect(violations, `${lang} ${theme}`).toEqual([]);
				await context.close();
			}
	});
