// Your map's overview in a real browser (#419, spec #415 "Testing Decisions", seam 3): the bento
// grid's columns by its own width, the hero figure's steps and its contour lines kept off text,
// prompts' dashed edge, the take-home picture by tile size, the focus ring round the whole tile,
// nothing out of a tile and no sideways scroll at 320px with 200% text, in English and Malay, and
// axe in light and dark. The CSP is checked on every test by the fixture.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize, THEME_KEY } from "./page";

const COMMITMENTS_KEY = "petawang-commitments";

/** A car loan and rent on RM 5,000 at 30: RM 2,113.37 left, a DSR of 27.06%. */
const SOME = [
	{ id: 1, kind: "car", amount: 115_483, name: "", enteredIn: "2026-12" },
	{ id: 2, kind: "rent", amount: 100_000, name: "" },
];

/** Saves the salary (RM 5,000 at 30, or `salary` in sen) and commitments before the app reads them. */
async function seed(
	page: Page,
	{
		lines = SOME,
		salary = 500_000,
	}: { lines?: object[] | null; salary?: number } = {},
) {
	await page.addInitScript(
		([salaryKey, record, linesKey, list]) => {
			if (sessionStorage.getItem("seeded")) return;
			sessionStorage.setItem("seeded", "1");
			localStorage.setItem(salaryKey, record);
			if (list !== null) localStorage.setItem(linesKey, list);
		},
		[
			SALARY_KEY,
			savedRecord({ salary, zakat: false }),
			COMMITMENTS_KEY,
			lines === null ? null : JSON.stringify({ lines }),
		] as const,
	);
}

async function openMap(page: Page, prefix = "") {
	await page.goto(`${prefix}/map`);
	await page.getByRole("contentinfo").waitFor();
	await page.locator("[data-tile]").first().waitFor();
	await page.evaluate(() => document.fonts.ready);
}

/** The grid's column count, from its computed tracks. */
const columns = (page: Page) =>
	page
		.locator("ul:has(> li[data-tile])")
		.evaluate(
			(ul) => getComputedStyle(ul).gridTemplateColumns.split(" ").length,
		);

/** The root font size, in px: 16 at 100% text, 32 at 200%. */
const rem = (page: Page) =>
	page.evaluate(() =>
		Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
	);

/**
 * Text that runs out of its own tile, and any sideways scroll of the page, measured on each text
 * node's own boxes.
 */
const outOfTiles = (page: Page) =>
	page.evaluate(() => {
		const out: string[] = [];
		const root = document.documentElement;
		if (root.scrollWidth > root.clientWidth)
			out.push(
				`page scrolls sideways by ${root.scrollWidth - root.clientWidth}px`,
			);
		for (const tile of document.querySelectorAll<HTMLElement>(
			"li[data-tile]",
		)) {
			const box = tile.getBoundingClientRect();
			const walker = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT);
			for (let n = walker.nextNode(); n; n = walker.nextNode()) {
				if (!n.textContent?.trim()) continue;
				const range = document.createRange();
				range.selectNodeContents(n);
				for (const r of range.getClientRects())
					if (
						r.width > 0 &&
						(r.left < box.left - 0.5 ||
							r.right > box.right + 0.5 ||
							r.bottom > box.bottom + 0.5)
					)
						out.push(`${tile.dataset.tile}: "${n.textContent.slice(0, 30)}"`);
			}
			const inner = tile.firstElementChild as HTMLElement;
			if (inner.scrollWidth > inner.clientWidth)
				out.push(
					`${tile.dataset.tile} scrolls by ${inner.scrollWidth - inner.clientWidth}px`,
				);
		}
		return out;
	});

/**
 * Text in the hero tile that a drawn contour line's box overlaps, and whether the lines show.
 */
const linesOverText = (page: Page) =>
	page.evaluate(() => {
		const tile = document.querySelector('li[data-tile="left"]') as HTMLElement;
		const lines = tile.querySelector<HTMLElement>("[data-contour]");
		const shown = lines !== null && getComputedStyle(lines).display !== "none";
		const over: string[] = [];
		if (shown && lines) {
			const l = lines.getBoundingClientRect();
			const walker = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT);
			for (let n = walker.nextNode(); n; n = walker.nextNode()) {
				if (!n.textContent?.trim()) continue;
				const range = document.createRange();
				range.selectNodeContents(n);
				for (const r of range.getClientRects())
					if (
						r.width > 0 &&
						r.left < l.right &&
						r.right > l.left &&
						r.top < l.bottom &&
						r.bottom > l.top
					)
						over.push(n.textContent.slice(0, 30));
			}
		}
		return { shown, over, width: lines?.getBoundingClientRect().width ?? 0 };
	});

test.describe("the grid's columns follow its own width", () => {
	for (const [width, text, expected] of [
		[320, 200, 1],
		[390, 100, 2],
		[900, 100, 2],
		[1280, 100, 3],
		[1440, 100, 4],
		[1920, 100, 4],
	] as const)
		test(`${width}px, ${text}% text: ${expected} column${expected > 1 ? "s" : ""}`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, text);
			await seed(page);
			await openMap(page);
			expect(await columns(page)).toBe(expected);
			// The grid's width against the token's steps, so the count is the one for that width.
			const grid = await page
				.locator("ul:has(> li[data-tile])")
				.evaluate((ul) => ul.getBoundingClientRect().width);
			const r = await rem(page);
			const steps = [18, 52.5, 72.5].filter((s) => grid >= s * r).length + 1;
			expect(steps).toBe(expected);
		});
});

test("the hero figure steps down in narrow tiles; RM stays with the amount", async ({
	page,
}) => {
	await seed(page);
	const sizes: Record<string, number> = {};
	for (const [width, text] of [
		[1440, 100],
		[390, 100],
		[320, 200],
	] as const) {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, text);
		await openMap(page);
		const figure = page.locator(
			'[data-tile="left"] [data-figure="left-after"]',
		);
		const [px, tileRem] = await figure.evaluate((el) => [
			Number.parseFloat(
				getComputedStyle(el.closest("p") as HTMLElement).fontSize,
			),
			(el.closest("[data-tile-variant]") as HTMLElement).getBoundingClientRect()
				.width,
		]);
		const r = await rem(page);
		sizes[`${width}/${text}`] = px / r;
		// "RM" and the amount's first digit on one line: no break after "RM" (the amount itself
		// may break inside when it's wider than the tile).
		const lines = await figure.evaluate((el) => {
			const range = document.createRange();
			range.setStart(el.firstChild as Text, 0);
			range.setEnd(el.firstChild as Text, 4);
			return new Set([...range.getClientRects()].map((x) => Math.round(x.top)))
				.size;
		});
		expect(lines, `${width}px "RM 2" on one line`).toBe(1);
		// The step matches the tile's width in rem: 2.5rem from 24rem, 2rem from 16rem, else 1.5rem.
		const w = tileRem / r;
		expect(px / r).toBe(w >= 24 ? 2.5 : w >= 16 ? 2 : 1.5);
	}
	expect(sizes["1440/100"]).toBe(2.5);
	expect(sizes["320/200"]).toBe(1.5);
});

test("contour lines show only in a wide hero tile, in its top-end corner, never behind text", async ({
	page,
}) => {
	await seed(page);
	for (const [prefix, width, shown] of [
		["", 1440, true],
		["/ms", 1440, true],
		["", 1920, true],
		["", 900, true],
		["", 390, false],
		["/ms", 390, false],
	] as const) {
		await page.setViewportSize({ width, height: 900 });
		await openMap(page, prefix);
		const result = await linesOverText(page);
		expect(result.shown, `${prefix} ${width}px`).toBe(shown);
		expect(result.over, `${prefix} ${width}px`).toEqual([]);
		if (shown) {
			// A third of the tile, at its top-end corner.
			const [tile, lines] = await page
				.locator('[data-tile="left"]')
				.evaluate((li) => {
					const t = (
						li.firstElementChild as HTMLElement
					).getBoundingClientRect();
					const l = (
						li.querySelector("[data-contour]") as HTMLElement
					).getBoundingClientRect();
					return [
						{ right: t.right, top: t.top, width: t.width },
						{ right: l.right, top: l.top, width: l.width },
					];
				});
			expect(Math.abs(lines.right - tile.right)).toBeLessThan(2);
			expect(Math.abs(lines.top - tile.top)).toBeLessThan(2);
			expect(Math.abs(lines.width - tile.width / 3)).toBeLessThan(2);
		}
	}
});

test("prompt tiles: a dashed edge; See … hides in tiles under 12rem, where the title still opens the page", async ({
	page,
}) => {
	await seed(page);
	await page.setViewportSize({ width: 1440, height: 900 });
	await openMap(page);
	const buffer = page.locator('[data-tile="buffer"] > *');
	await expect(buffer).toHaveCSS("border-top-style", "dashed");
	await expect(page.locator('[data-tile="takehome"] > *')).toHaveCSS(
		"border-top-style",
		"solid",
	);
	await expect(buffer.getByText("See What you own")).toBeVisible();
	await page.setViewportSize({ width: 320, height: 900 });
	await setTextSize(page, 200);
	await openMap(page);
	await expect(
		page.locator('[data-tile="buffer"]').getByText("See What you own"),
	).toBeHidden();
	await page.getByRole("link", { name: "Safety buffer" }).click();
	await expect(page).toHaveURL(/\/what-you-own$/);
});

test("Take-home: the strip in a small tile, Salary's BreakdownBar in a large one", async ({
	page,
}) => {
	await seed(page);
	await page.setViewportSize({ width: 390, height: 900 });
	await openMap(page);
	const tile = page.locator('[data-tile="takehome"]');
	await expect(tile.locator('[data-picture="strip"]')).toBeVisible();
	await expect(tile.locator('[data-picture="breakdown"]')).toBeHidden();
	await page.setViewportSize({ width: 1440, height: 900 });
	await expect(tile.locator('[data-picture="breakdown"]')).toBeVisible();
	await expect(tile.locator('[data-picture="strip"]')).toBeHidden();
});

test("keyboard focus draws the ring around the whole tile, and Enter opens its page", async ({
	page,
}) => {
	await seed(page);
	await page.setViewportSize({ width: 1440, height: 900 });
	await openMap(page);
	const link = page.getByRole("link", { name: "Left after commitments" });
	await link.focus();
	await page.keyboard.press("Shift+Tab");
	await page.keyboard.press("Tab");
	await expect(link).toBeFocused();
	const tile = page.locator('[data-tile="left"] > *');
	await expect(tile).toHaveCSS("outline-style", "solid");
	await expect(tile).toHaveCSS("outline-width", "2px");
	// Not on another tile.
	await expect(page.locator('[data-tile="takehome"] > *')).toHaveCSS(
		"outline-style",
		"none",
	);
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/\/commitments$/);
});

test("the whole tile opens its page when pressed anywhere on it", async ({
	page,
}) => {
	await seed(page);
	await page.setViewportSize({ width: 1440, height: 900 });
	await openMap(page);
	const box = await page.locator('[data-tile="takehome"] > *').boundingBox();
	if (!box) throw new Error("no tile");
	await page.mouse.click(box.x + box.width - 10, box.y + box.height - 10);
	await expect(page).toHaveURL(/\/salary$/);
});

/** Millions in every figure, far over take-home, with the pair note. */
const FULL = Array.from({ length: 20 }, (_, i) => ({
	id: i + 1,
	kind: ["house", "personal", "rent"][i % 3],
	amount: 99_999_999,
	name: "",
}));

for (const prefix of ["", "/ms"])
	for (const [width, text] of [
		[320, 200],
		[375, 200],
		[390, 100],
		[1440, 200],
	] as const)
		for (const [name, salary, lines] of [
			["full", 300_000, FULL],
			["usual", 500_000, SOME],
			["salary only", 10_000_000, null],
		] as const)
			test(`${prefix || "/en"} ${width}px, ${text}% text, ${name}: nothing runs out of a tile, no sideways scroll`, async ({
				page,
			}) => {
				await page.setViewportSize({ width, height: 900 });
				await setTextSize(page, text);
				await seed(page, { salary, lines });
				await openMap(page, prefix);
				expect(await outOfTiles(page)).toEqual([]);
			});

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);

for (const prefix of ["", "/ms"])
	test(`${prefix || "/en"}: axe finds nothing on the overview, in light and dark, wide and narrow`, async ({
		browser,
	}) => {
		test.setTimeout(120_000);
		const found: string[] = [];
		for (const theme of ["light", "dark"] as const)
			for (const [width, text] of [
				[1440, 100],
				[390, 100],
				[320, 200],
			] as const)
				for (const lines of [SOME, null]) {
					// axe needs bypassCSP to be injected; the app's own CSP is checked by the other tests.
					const context = await browser.newContext({ bypassCSP: true });
					const page = await context.newPage();
					await page.setViewportSize({ width, height: 900 });
					await setTextSize(page, text);
					await page.addInitScript(
						([key, value]) => localStorage.setItem(key, value),
						[THEME_KEY, theme],
					);
					await seed(page, { lines });
					await openMap(page, prefix);
					await page.addScriptTag({ content: AXE });
					const violations = await page.evaluate(async () => {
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
					for (const v of violations)
						found.push(
							`${theme} ${width}px ${text}% ${lines ? "full" : "partial"}: ${v}`,
						);
					await context.close();
				}
		expect(found).toEqual([]);
	});
