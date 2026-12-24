// How Your map's tiles fit, read and arranged (#427, spec #415): at the tightest width of each number
// of columns, in English and Malay, no text or button runs out of its tile, no tile stretches its
// row, a tile's ⋯ menu fits the screen and the page never scrolls sideways. And axe on each state,
// in light and dark. The fixture checks the CSP throughout: tiles are placed by style properties.
//
// The EPF tile with every salary is in stress.spec.ts, and a ring on each stop in a11y.spec.ts.

import type { Page } from "@playwright/test";
import { axeViolations } from "./axe";
import { expect, test } from "./fixtures";
import {
	EVERY_RELIEF,
	OWING,
	OWNED,
	openMap,
	orders,
	outOfTiles,
	type Saved,
	SOME,
	seedTiles,
	tile,
} from "./map";
import { openArranging, tray } from "./map-arranging";
import { setTextSize } from "./page";
import { settle } from "./settle";

/** Every tile with its figure and picture, at everyday amounts. */
const USUAL: Saved = { lines: SOME, items: OWNED, tax: EVERY_RELIEF };
/** Every figure in the millions, commitments far over take-home, each house loan at its most. */
const MILLIONS: Saved = {
	salary: 300_000,
	lines: Array.from({ length: 20 }, (_, i) => ({
		kind: ["house", "personal", "rent"][i % 3],
		amount: 99_999_999,
		...(i % 3 === 0 && { owed: 1_000_000_000 }),
	})),
	items: [
		{
			kind: "epf",
			epf: {
				persaraan: 500_000_000,
				sejahtera: 500_000_000,
				fleksibel: 500_000_000,
			},
			enteredOn: "2026-12-01",
		},
		...Array.from({ length: 6 }, () => ({
			kind: "bank",
			value: 10_000_000_000,
		})),
		...Array.from({ length: 6 }, () => ({
			kind: "property",
			value: 10_000_000_000,
		})),
	],
	tax: EVERY_RELIEF,
};
/** Six tiles that ask for something. */
const SALARY_ONLY: Saved = { salary: 10_000_000 };

/**
 * The EPF and tax tiles, when either is more than twice as tall as the tallest tile beside it, or as
 * any other tile when it has a row to itself: the EPF tile was once 2,100px tall and stretched its
 * row (#421). A wide EPF tile shows its details too, and may take 40rem.
 */
const tooTall = (page: Page) =>
	page.evaluate(() => {
		const rem = Number.parseFloat(
			getComputedStyle(document.documentElement).fontSize,
		);
		const cards = [
			...document.querySelectorAll<HTMLElement>("li[data-tile]"),
		].map((li) => ({
			li,
			id: li.dataset.tile,
			card: li.querySelector("[data-tile-variant]") as HTMLElement,
			top: li.getBoundingClientRect().top,
		}));
		// Each at its own height, not its row's.
		for (const { li } of cards) li.style.alignSelf = "start";
		const own = cards.map((c) => ({
			...c,
			height: c.card.getBoundingClientRect().height,
			width: c.card.getBoundingClientRect().width / rem,
		}));
		for (const { li } of cards) li.style.alignSelf = "";
		return own
			.filter(({ id }) => id === "retire" || id === "tax")
			.flatMap(({ id, top, height, width }) => {
				const others = own.filter((o) => o.id !== id);
				const beside = others.filter((o) => Math.abs(o.top - top) < 1);
				const most =
					2 *
					Math.max(
						...(beside.length > 0 ? beside : others).map((o) => o.height),
					);
				const allowed =
					id === "retire" && width >= 28 ? Math.max(most, 40 * rem) : most;
				return height > allowed
					? [
							`${id} is ${Math.round(height)}px, ${Math.round(allowed)}px at most`,
						]
					: [];
			});
	});

/** What of the open ⋯ menu is off the screen or cut off. */
const menuCut = (page: Page) =>
	page.evaluate(() => {
		const list = document.querySelector<HTMLElement>('[role="menu"]');
		if (!list) return ["no menu"];
		const out: string[] = [];
		const width = document.documentElement.clientWidth;
		const panel = list.getBoundingClientRect();
		if (panel.left < 0 || panel.right > width)
			out.push(`menu from ${panel.left} to ${panel.right}`);
		for (const item of list.querySelectorAll<HTMLElement>(
			'[role^="menuitem"]',
		)) {
			const box = item.getBoundingClientRect();
			const range = document.createRange();
			range.selectNodeContents(item);
			if (
				item.scrollWidth > item.clientWidth + 0.5 ||
				[...range.getClientRects()].some(
					(r) =>
						r.width > 0 &&
						(r.left < box.left - 0.5 || r.right > box.right + 0.5),
				)
			)
				out.push(`${item.textContent}: cut off`);
		}
		return out;
	});

/** The ⋯ buttons and corner handles that are under 44px or out of their tile. */
const smallControls = (page: Page) =>
	page.evaluate(() =>
		[
			...document.querySelectorAll<HTMLElement>(
				"[data-tile-menu], [data-resize-handle]",
			),
		]
			.filter((control) => {
				const b = control.getBoundingClientRect();
				const t = (
					control.closest("li[data-tile]") as HTMLElement
				).getBoundingClientRect();
				return (
					b.width < 44 ||
					b.height < 44 ||
					b.left < t.left - 0.5 ||
					b.top < t.top - 0.5 ||
					b.right > t.right + 0.5 ||
					b.bottom > t.bottom + 0.5
				);
			})
			.map(
				(control) =>
					`${(control.closest("li[data-tile]") as HTMLElement).dataset.tile}'s ${control.hasAttribute("data-tile-menu") ? "⋯" : "handle"}`,
			),
	);

for (const prefix of ["", "/ms"] as const)
	for (const [width, text, columns] of [
		// The narrowest phone with a scrollbar, at 200% text: 1 column.
		[314, 200, 1],
		[320, 100, 2],
		[390, 100, 2],
		[840, 100, 3],
		[1160, 100, 4],
		[1440, 200, 2],
	] as const)
		test(`${prefix || "/en"} ${width}px, ${text}% text: everything fits its tile and the page, reading and arranging`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 800 });
			await setTextSize(page, text);
			for (const [name, saved] of [
				["salary only", SALARY_ONLY],
				["millions", MILLIONS],
				["usual", USUAL],
			] as const) {
				await seedTiles(page, saved);
				await openMap(page, prefix);
				await expect(page.locator("[data-columns]")).toHaveAttribute(
					"data-columns",
					`${columns}`,
				);
				await expect(page.locator('[data-tile-variant="prompt"]')).toHaveCount(
					name === "salary only" ? 4 : 0,
				);
				expect(await outOfTiles(page), name).toEqual([]);
				if (name === "usual") expect(await tooTall(page)).toEqual([]);
			}
			// Arranging, with the usual amounts, a tile hidden, and a menu open at each side.
			await openArranging(page, prefix);
			await tile(page, "networth").locator("[data-tile-menu]").click();
			await page.getByRole("menuitem").last().click();
			await expect(tile(page, "networth")).toHaveCount(0);
			await expect(tray(page).locator("[data-hidden-chip]")).toHaveCount(1);
			await settle(page);
			expect(await outOfTiles(page), "arranging").toEqual([]);
			expect(await smallControls(page), "arranging").toEqual([]);
			const { dom, seen } = await orders(page);
			expect(dom).toEqual(seen);
			for (const id of ["buffer", "tax"]) {
				await tile(page, id).locator("[data-tile-menu]").click();
				await page.getByRole("menu").waitFor();
				await settle(page);
				expect(await menuCut(page), id).toEqual([]);
				expect(await outOfTiles(page), `${id}'s menu open`).toEqual([]);
				await page.keyboard.press("Escape");
				await expect(page.getByRole("menu")).toHaveCount(0);
			}
		});

for (const theme of ["light", "dark"] as const)
	test(`axe finds nothing on the tiles, read, asking or arranged, wide and narrow, ${theme}`, async ({
		browser,
	}) => {
		const found: string[] = [];
		for (const [width, text] of [
			[1440, 100],
			[320, 200],
		] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, text);
			const check = async (state: string) => {
				for (const v of await axeViolations(page))
					found.push(`${width}px, ${state}: ${v}`);
			};
			await seedTiles(page, { ...SALARY_ONLY, theme });
			await openMap(page);
			await check("asking");
			await seedTiles(page, { ...USUAL, lines: OWING, theme });
			await openMap(page);
			await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
			await check("read");
			await openArranging(page);
			await tile(page, "networth").locator("[data-tile-menu]").click();
			await page.getByRole("menuitem", { name: "Hide" }).click();
			await expect(tile(page, "networth")).toHaveCount(0);
			await check("arranged");
			await tile(page, "buffer").locator("[data-tile-menu]").click();
			await page.getByRole("menu").waitFor();
			await check("a menu open");
			await context.close();
		}
		expect(found).toEqual([]);
	});
