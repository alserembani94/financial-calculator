// Your map's whole matrix (#427, spec #415 "Testing Decisions", seam 3): at 1440, 900, 390 and
// 320px, in light and dark, at 100% and 200% text, in English and Malay, reading and arranging:
// axe finds nothing, no text runs out of a tile, and the page doesn't scroll sideways. One test a
// language and width, so the 64 setups shard like the rest of the suite. axe needs bypassCSP to be
// injected, so each test also opens the page in the fixture's own browser, at 200% text, reading
// and arranging with a ⋯ menu open, where any CSP violation fails it.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { outOfTiles, savedRecord } from "./map";
import { SALARY_KEY, setTextSize, THEME_KEY, WHAT_YOU_OWN_KEY } from "./page";

const COMMITMENTS_KEY = "petawang-commitments";
const TAX_KEY = "petawang-tax";
const MONTH = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;

/** Every tile with its figure and picture: a salary, loans of three kinds, what's owned, reliefs. */
async function seed(page: Page, theme: "light" | "dark") {
	await page.addInitScript(
		([
			salaryKey,
			record,
			linesKey,
			lines,
			ownKey,
			own,
			taxKey,
			tax,
			themeKey,
			t,
		]) => {
			if (sessionStorage.getItem("seeded")) return;
			sessionStorage.setItem("seeded", "1");
			localStorage.setItem(salaryKey, record);
			localStorage.setItem(linesKey, lines);
			localStorage.setItem(ownKey, own);
			localStorage.setItem(taxKey, tax);
			localStorage.setItem(themeKey, t);
		},
		[
			SALARY_KEY,
			savedRecord({ salary: 500_000, zakat: false }),
			COMMITMENTS_KEY,
			JSON.stringify({
				lines: [
					{
						id: 1,
						kind: "house",
						amount: 185_000,
						owed: 18_000_000,
						name: "",
						enteredIn: MONTH,
					},
					{
						id: 2,
						kind: "car",
						amount: 105_000,
						owed: 3_850_000,
						name: "",
						enteredIn: MONTH,
					},
					{ id: 3, kind: "card", amount: 150_000, name: "" },
				],
			}),
			WHAT_YOU_OWN_KEY,
			JSON.stringify({
				version: 5,
				items: [
					{ kind: "bank", value: 500_000 },
					{
						kind: "epf",
						epf: {
							persaraan: 4_500_000,
							sejahtera: 900_000,
							fleksibel: 600_000,
						},
						enteredOn: `${MONTH}-01`,
					},
					{ kind: "property", value: 46_000_000 },
				].map((item, i) => ({ id: i + 1, name: "", asAt: MONTH, ...item })),
			}),
			TAX_KEY,
			JSON.stringify({
				version: 1,
				years: {
					[new Date().getFullYear()]: {
						entries: [
							{ id: 1, relief: "lifestyle", amount: 250_000, name: "" },
							{ id: 2, relief: "medical", amount: 300_000, name: "" },
						],
					},
				},
			}),
			THEME_KEY,
			theme,
		] as const,
	);
}

async function openMap(page: Page, prefix: string) {
	await page.goto(`${prefix}/map`);
	await page.getByRole("contentinfo").waitFor();
	await expect(page.locator("ul[data-bento]")).toHaveAttribute(
		"data-columns",
		/^[1-4]$/,
	);
	await page.evaluate(() => document.fonts.ready);
}

/** Arrange tiles, then waits for the Hidden tiles area and every finite animation to settle. */
async function arrange(page: Page) {
	await page.locator("[data-arrange-toggle]").click();
	await page.locator("[data-hidden-tiles]").waitFor();
	await settled(page);
}

/** Every finite animation finished: mid-fade, axe reads text at part opacity (RE424-3). */
const settled = (page: Page) =>
	page.evaluate(() =>
		Promise.all(
			document
				.getAnimations()
				.filter((a) => a.effect?.getTiming().iterations !== Infinity)
				.map((a) => a.finished),
		),
	);

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);

const axe = async (page: Page) => {
	await page.addScriptTag({ content: AXE });
	return page.evaluate(async () => {
		const result = await (
			window as unknown as {
				axe: {
					run: (options: object) => Promise<{
						violations: { id: string; nodes: { target: unknown }[] }[];
					}>;
				};
			}
		).axe.run({
			runOnly: {
				type: "tag",
				values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
			},
		});
		return result.violations.map(
			(v) =>
				`${v.id} (${v.nodes.length}: ${JSON.stringify(v.nodes[0]?.target)})`,
		);
	});
};

for (const prefix of ["", "/ms"] as const)
	for (const width of [1440, 900, 390, 320] as const)
		test(`${prefix || "/en"} ${width}px: light and dark, 100% and 200% text, reading and arranging: axe clean, nothing out of a tile, no sideways scroll, no CSP violation`, async ({
			browser,
			page,
		}) => {
			test.setTimeout(180_000);
			const found: string[] = [];
			for (const theme of ["light", "dark"] as const)
				for (const text of [100, 200] as const) {
					const context = await browser.newContext({ bypassCSP: true });
					const tab = await context.newPage();
					await tab.setViewportSize({ width, height: 900 });
					await setTextSize(tab, text);
					await seed(tab, theme);
					await openMap(tab, prefix);
					for (const mode of ["reading", "arranging"] as const) {
						if (mode === "arranging") await arrange(tab);
						const at = `${theme} ${text}% ${mode}`;
						for (const out of await outOfTiles(tab))
							found.push(`${at}: ${out}`);
						for (const v of await axe(tab)) found.push(`${at}: ${v}`);
					}
					await context.close();
				}
			expect(found).toEqual([]);

			// Under the CSP (the fixture fails the test on any violation): reading, arranging and a
			// ⋯ menu open, at 200% text.
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, 200);
			await seed(page, "dark");
			await openMap(page, prefix);
			await arrange(page);
			await page
				.locator("[data-tile-variant] button[aria-haspopup]")
				.first()
				.click();
			await page.getByRole("menu").waitFor();
			await settled(page);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("menu")).toHaveCount(0);
		});
