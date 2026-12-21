// Your map printed (#427, spec #415 "Prefilled links, llms.txt, calculator tool, print", story
// 89): the tiles in the person's order, as they're seen on screen, in one or two columns; no
// arrange controls (Arrange tiles, Hidden tiles, the help lines, each tile's ⋯ and resize handle)
// and no contour lines; light on paper whatever the theme. Print is emulated in the page
// (`emulateMedia`), which keeps the page's script running: the grid must not take the printed
// columns for the screen's. A PDF is printed too, so Chromium's own print layout runs. The CSP is
// checked on every test by the fixture.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize, THEME_KEY } from "./page";

const COMMITMENTS_KEY = "petawang-commitments";
const LAYOUT_KEY = "petawang-map-layout";

/** The person's own desktop order: Tax relief first, What you owe hidden. */
const DESKTOP = [
	{ id: "tax", w: 1, h: 1 },
	{ id: "left", w: 2, h: 2 },
	{ id: "buffer", w: 1, h: 1 },
	{ id: "takehome", w: 2, h: 1 },
	{ id: "retire", w: 2, h: 1 },
	{ id: "networth", w: 1, h: 1 },
];
/** How the desktop order is seen at 4 columns: Net worth floats up into the gap by Buffer. */
const SEEN_DESKTOP = [
	"tax",
	"left",
	"buffer",
	"networth",
	"takehome",
	"retire",
];
/** Their phone order: Take-home first, Net worth hidden. */
const PHONE = [
	{ id: "takehome", w: 2, h: 1 },
	{ id: "left", w: 2, h: 2 },
	{ id: "tax", w: 1, h: 1 },
	{ id: "buffer", w: 1, h: 1 },
	{ id: "owe", w: 1, h: 1 },
	{ id: "retire", w: 2, h: 1 },
];

async function seed(page: Page, theme: "light" | "dark") {
	await page.addInitScript(
		([salaryKey, record, linesKey, lines, layoutKey, layout, themeKey, t]) => {
			if (sessionStorage.getItem("seeded")) return;
			sessionStorage.setItem("seeded", "1");
			localStorage.setItem(salaryKey, record);
			localStorage.setItem(linesKey, lines);
			localStorage.setItem(layoutKey, layout);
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
						kind: "car",
						amount: 115_483,
						name: "",
						enteredIn: "2026-12",
					},
					{ id: 2, kind: "rent", amount: 100_000, name: "" },
				],
			}),
			LAYOUT_KEY,
			JSON.stringify({
				version: 1,
				desktop: { order: DESKTOP, hidden: ["owe"] },
				phone: { order: PHONE, hidden: ["networth"] },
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

/** The tiles drawn, in the order they're seen (row, then column), and the grid's column count. */
const seen = (page: Page) =>
	page.locator("ul[data-bento]").evaluate((ul) => {
		const shown = [
			...ul.querySelectorAll<HTMLElement>(":scope > li[data-tile]"),
		]
			.filter((li) => getComputedStyle(li).display !== "none")
			.map((li) => ({ id: li.dataset.tile, box: li.getBoundingClientRect() }))
			.sort(
				(a, b) =>
					Math.round(a.box.top) - Math.round(b.box.top) ||
					a.box.left - b.box.left,
			);
		return {
			order: shown.map((t) => t.id),
			columns: getComputedStyle(ul).gridTemplateColumns.split(" ").length,
		};
	});

/** Arrange controls, contour lines and help lines that would print: shown and with a size. */
const printedControls = (page: Page) =>
	page.evaluate(() => {
		const shown = (el: Element) => {
			const box = el.getBoundingClientRect();
			return (
				box.width > 0 &&
				box.height > 0 &&
				getComputedStyle(el).visibility !== "hidden"
			);
		};
		const found: string[] = [];
		for (const [name, selector] of [
			["Arrange tiles / Done", "[data-arrange-toggle]"],
			["Hidden tiles", "[data-hidden-tiles]"],
			["a ⋯ menu", "[data-tile-variant] button[aria-haspopup]"],
			["a resize handle", "[data-resize-handle]"],
			["the drag help", "[data-drag-help]"],
			["the hold help", "[data-hold-help]"],
			["contour lines", "[data-contour]"],
			["the drop spot", "[data-drop-spot]"],
		] as const)
			for (const el of document.querySelectorAll(selector))
				if (shown(el)) found.push(name);
		return found;
	});

for (const [prefix, theme] of [
	["", "light"],
	["/ms", "dark"],
] as const)
	for (const [width, text] of [
		[1440, 100],
		[390, 100],
		[1440, 200],
	] as const)
		test(`${prefix || "/en"} ${theme}, ${width}px at ${text}% text: printed in the order seen, one or two columns, no arrange controls or contour lines, reading and arranging`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, text);
			await seed(page, theme);
			await openMap(page, prefix);
			const columns = await page
				.locator("ul[data-bento]")
				.getAttribute("data-columns");
			for (const arranging of [false, true]) {
				if (arranging) {
					await page.locator("[data-arrange-toggle]").click();
					await page.locator("[data-hidden-tiles]").waitFor();
				}
				const screen = await seen(page);
				// The person's own order is what's on screen: desktop's at 3 or 4 columns, phone's below.
				expect(screen.order).toEqual(
					screen.columns >= 3 ? SEEN_DESKTOP : PHONE.map((t) => t.id),
				);
				await page.emulateMedia({ media: "print" });
				const printed = await seen(page);
				expect(printed.order, "the order printed").toEqual(screen.order);
				// Two columns, or one where 200% text leaves under 36rem; the screen's count unchanged.
				expect(printed.columns).toBe(width === 390 ? 1 : 2);
				await expect(page.locator("ul[data-bento]")).toHaveAttribute(
					"data-columns",
					columns ?? "",
				);
				expect(await printedControls(page)).toEqual([]);
				// Light on paper, whatever the theme on screen.
				expect(
					await page.evaluate(
						() => getComputedStyle(document.documentElement).colorScheme,
					),
				).toBe("light");
				// No tile split across pages.
				expect(
					await page
						.locator("ul[data-bento] > li[data-tile]")
						.first()
						.evaluate((li) => getComputedStyle(li).breakInside),
				).toBe("avoid");
				// Chromium's own print layout runs, and the page keeps the screen's count and order.
				const pdf = await page.pdf({ format: "A4" });
				expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
				await page.emulateMedia({ media: "screen" });
				expect(await seen(page)).toEqual(screen);
			}
		});
