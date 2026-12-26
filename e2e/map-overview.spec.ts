// Your map's tiles, read (#419, spec #415), for what only a real browser can check: how many columns
// the grid takes, the figure and picture each tile has room for, edges that can be seen, Tab in the
// order the tiles are drawn, and the ring and the press on a whole tile. And one short journey in
// each language.
//
// What each tile says and works out, its prompts and its links are checked in src/map
// (docs/testing.md). Text that runs out of a tile, how tall a tile gets and axe are in
// map-layout.spec.ts; arranging in map-arrange, map-drag and map-hold; printing in map-print.

import { expect, test } from "./fixtures";
import {
	EVERY_RELIEF,
	grid,
	OWING,
	OWNED,
	openMap,
	orders,
	outOfTiles,
	SOME,
	seedTiles,
	tile,
} from "./map";
import { forbidOffsite, setTextSize } from "./page";

/** Tax relief for 2026: lifestyle at its RM 2,500.00 limit, medical and sports with room left. */
const RELIEFS = [
	{ relief: "lifestyle", amount: 250_000 },
	{ relief: "medical", amount: 300_000 },
	{ relief: "sports", amount: 50_000 },
];

for (const [prefix, W] of [
	[
		"",
		{
			tax: "Tax relief this year",
			room: "2 of the 3 limits you're using still have room.",
			months: "3.7 months",
			worth: "Net worth",
			own: "What you own",
		},
	],
	[
		"/ms",
		{
			tax: "Pelepasan cukai tahun ini",
			room: "2 daripada 3 had yang digunakan belum dicapai.",
			months: "3.7 bulan",
			worth: "Nilai bersih",
			own: "Harta anda",
		},
	],
] as const)
	test(`${prefix || "/en"}: every tile gives its figure from what's saved, and opens the page it comes from`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		await page.clock.setFixedTime(new Date("2026-12-10T09:00:00"));
		await page.setViewportSize({ width: 1440, height: 900 });
		await seedTiles(page, {
			lines: OWING,
			items: OWNED,
			tax: RELIEFS,
			month: "2026-12",
		});
		await openMap(page, prefix);
		const figure = (id: string, name: string) =>
			tile(page, id).locator(`[data-figure="${name}"]`);
		// RM 11,000.00 available now against RM 2,975.00 a month: 3.7 months.
		await expect(tile(page, "buffer")).toContainText(W.months);
		await expect(figure("owe", "owe")).toHaveText(/^RM\s220,000\.00$/);
		// RM 535,000.00 owned.
		await expect(figure("networth", "net-worth")).toHaveText(
			/^RM\s315,000\.00$/,
		);
		// #64's example: 30 on RM 5,000 with RM 45,000 in Akaun Persaraan.
		await expect(tile(page, "retire")).toContainText(/RM\s691,000/);
		await expect(tile(page, "retire")).toContainText(/RM\s952,000/);
		await expect(figure("tax", "room")).toHaveText(W.room);
		const refund = await figure("tax", "refund").getAttribute("data-sen");

		await tile(page, "tax").getByRole("link", { name: W.tax }).click();
		await expect(page).toHaveURL(new RegExp(`${prefix}/tax-relief$`));
		await expect(
			page.locator('main [data-figure="refund"]').first(),
		).toHaveAttribute("data-sen", refund ?? "none");
		await page.goBack();
		await tile(page, "networth").getByRole("link", { name: W.worth }).click();
		await expect(page).toHaveURL(new RegExp(`${prefix}/what-you-own$`));
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(W.own);
		expect(offsite).toEqual([]);
	});

for (const [text, widths] of [
	// 3 columns from an 840px screen, 4 from 1160px (#411). 1360px is where the page gets wider.
	[
		100,
		[
			[390, 2],
			[839, 2],
			[840, 3],
			[1159, 3],
			[1160, 4],
			[1359, 4],
			[1360, 4],
		],
	],
	// The steps are in rem, so with larger text they come at twice the width.
	[
		200,
		[
			[320, 1],
			[632, 1],
			[640, 2],
			[1679, 2],
			[1680, 3],
		],
	],
] as const)
	test(`the grid takes as many columns as it has room for, ${text}% text, and the page's order is the one seen`, async ({
		page,
	}) => {
		await seedTiles(page, { lines: SOME });
		await setTextSize(page, text);
		for (const [width, columns] of widths) {
			await page.setViewportSize({ width, height: 900 });
			await openMap(page);
			// Equal tracks: a tile placed past the last column would add a narrower one of its own.
			const tracks = await grid(page).evaluate((ul) =>
				getComputedStyle(ul)
					.gridTemplateColumns.split(" ")
					.map((t) => Math.round(Number.parseFloat(t))),
			);
			expect(tracks, `${width}px`).toHaveLength(columns);
			expect(
				Math.max(...tracks) - Math.min(...tracks),
				`${width}px`,
			).toBeLessThanOrEqual(1);
			// The count the tiles are put in order for.
			await expect(grid(page)).toHaveAttribute("data-columns", `${columns}`);
			const { dom, seen } = await orders(page);
			expect(dom, `${width}px`).toEqual(seen);
		}
	});

/** Millions a month in commitments, far over take-home. */
const MILLIONS = Array.from({ length: 20 }, () => ({
	kind: "rent",
	amount: 99_999_999,
}));

for (const [name, salary, lines, shrinks] of [
	["the usual amount", 500_000, SOME, false],
	["an amount below zero", 500_000, [{ kind: "car", amount: 514_100 }], false],
	["take-home alone", 10_000_000, undefined, false],
	["millions", 300_000, MILLIONS, true],
] as const)
	test(`the largest figure stays whole, on one line, inside its tile: ${name}`, async ({
		page,
	}) => {
		await seedTiles(page, { salary, lines: lines && [...lines] });
		const steps = new Set<number>();
		for (const [width, text] of [
			[1440, 100],
			[390, 100],
			[384, 200],
			[314, 200],
		] as const) {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, text);
			await openMap(page);
			const figure = await tile(page, "left")
				.locator("p > span[data-figure]")
				.evaluate((el) => {
					const px = (e: Element) =>
						Number.parseFloat(getComputedStyle(e).fontSize);
					const rem = px(document.documentElement);
					const card = (
						el.closest("[data-tile-variant]") as HTMLElement
					).getBoundingClientRect();
					const range = document.createRange();
					range.selectNodeContents(el);
					const lines = [...range.getClientRects()].filter((r) => r.width > 0);
					const box = el.getBoundingClientRect();
					return {
						text: (el.textContent ?? "").replace(/\s/g, " "),
						step: px(el.closest("p") as HTMLElement) / rem,
						size: px(el) / rem,
						tile: card.width / rem,
						lines: new Set(lines.map((r) => Math.round(r.top + r.height / 2)))
							.size,
						inside:
							box.left >= card.left - 0.5 && box.right <= card.right + 0.5,
					};
				});
			const at = `${width}px ${text}%: ${figure.text}`;
			expect(figure.lines, at).toBe(1);
			expect(figure.inside, at).toBe(true);
			// The size steps with the tile's own width, in rem.
			expect(figure.step, at).toBe(
				figure.tile >= 24
					? 2.5
					: figure.tile >= 16
						? 2
						: figure.tile >= 12
							? 1.5
							: 1.125,
			);
			steps.add(figure.step);
			// Only millions shrink further to fit; a 12-character amount may by a few percent.
			expect(figure.size, at).toBeLessThanOrEqual(figure.step);
			if (!shrinks)
				expect(figure.size, at).toBeGreaterThanOrEqual(figure.step * 0.9);
			if (name === "an amount below zero")
				expect(figure.text).toBe("-RM 872.80");
		}
		// The widths above reach the largest and the smallest.
		expect(steps).toContain(2.5);
		expect(steps).toContain(1.125);
	});

test("contour lines are drawn only in a wide tile, in its top corner, and never behind text", async ({
	page,
}) => {
	await seedTiles(page, { lines: SOME });
	for (const [prefix, width, shown] of [
		["", 1440, true],
		["/ms", 1440, true],
		["", 900, true],
		["", 390, false],
	] as const) {
		await page.setViewportSize({ width, height: 900 });
		await openMap(page, prefix);
		const at = `${prefix} ${width}px`;
		const lines = tile(page, "left").locator("[data-contour]");
		await expect(lines, at).toBeVisible({ visible: shown });
		if (!shown) continue;
		const found = await lines.evaluate((el) => {
			const card = el.closest("[data-tile-variant]") as HTMLElement;
			const l = el.getBoundingClientRect();
			const t = card.getBoundingClientRect();
			const over: string[] = [];
			const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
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
			// Each ring stays inside the drawing, so none reaches past the tile.
			const rings = [...el.querySelectorAll("svg path")].map((p) =>
				p.getBoundingClientRect(),
			);
			const past = rings.filter(
				(r) =>
					r.left < l.left - 0.5 ||
					r.right > l.right + 0.5 ||
					r.top < l.top - 0.5 ||
					r.bottom > l.bottom + 0.5,
			);
			return {
				over,
				rings: rings.length,
				past: past.length,
				right: t.right - l.right,
				top: l.top - t.top,
				third: l.width - t.width / 3,
			};
		});
		expect(found.over, at).toEqual([]);
		expect(found.rings, at).toBeGreaterThan(0);
		expect(found.past, at).toBe(0);
		for (const off of [found.right, found.top, found.third])
			expect(Math.abs(off), at).toBeLessThan(2);
	}
});

test("a tile that asks for something has a dashed edge; its See line hides in a narrow tile, where the title still opens the page", async ({
	page,
}) => {
	// Nothing on What you own: Net worth asks for it.
	await seedTiles(page, { lines: SOME });
	await page.setViewportSize({ width: 1440, height: 900 });
	await openMap(page);
	const card = (id: string) => tile(page, id).locator("[data-tile-variant]");
	const see = tile(page, "networth").getByText("See What you own");
	await expect(card("networth")).toHaveCSS("border-top-style", "dashed");
	await expect(card("takehome")).toHaveCSS("border-top-style", "solid");
	await expect(see).toBeVisible();
	await page.setViewportSize({ width: 320, height: 900 });
	await setTextSize(page, 200);
	await openMap(page);
	await expect(see).toBeHidden();
	await page.getByRole("link", { name: "Net worth" }).click();
	await expect(page).toHaveURL(/\/what-you-own$/);
});

test("each tile shows its picture and details once it's wide enough, and on every laptop width", async ({
	page,
}) => {
	await seedTiles(page, { lines: OWING, items: OWNED, tax: EVERY_RELIEF });
	/** Each part by its tile, and the tile's width it shows from, in rem. */
	const parts = [
		["buffer", '[data-picture="months"]', 16],
		["owe", '[data-picture="kinds"]', 16],
		["networth", '[data-picture="own-owe"]', 16],
		["tax", '[data-picture="marks"]', 16],
		["takehome", '[data-picture="breakdown"]', 28],
		["retire", '[data-picture="curve"] svg', 28],
		// A signal never shows without its source beside it.
		["retire", "[data-signal]", 28],
		["retire", '[data-note="source"]', 28],
		["retire", '[data-note="assumptions"]', 28],
		["retire", '[data-note="estimate"]', 28],
	] as const;
	/** What stands in below 28rem, and goes from there: always one or the other. */
	const instead = [
		["takehome", '[data-picture="strip"]', 28],
		["retire", '[data-note="estimate-short"]', 28],
	] as const;
	const seen = new Map<string, Set<boolean>>();
	for (const [width, text] of [
		[320, 200],
		[390, 100],
		[840, 100],
		// A tile between 24 and 28rem, where a wrong step would leave Take-home with no picture.
		[840, 200],
		[1160, 100],
		[1160, 200],
		[1440, 100],
	] as const) {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, text);
		await openMap(page);
		const check = async (
			[id, selector, from]: (typeof parts | typeof instead)[number],
			wide: boolean,
		) => {
			const rem = await tile(page, id)
				.locator("[data-tile-variant]")
				.evaluate(
					(card) =>
						card.getBoundingClientRect().width /
						Number.parseFloat(
							getComputedStyle(document.documentElement).fontSize,
						),
				);
			const at = `${width}px ${text}%: ${id} ${selector}, ${rem.toFixed(1)}rem`;
			await expect(tile(page, id).locator(selector), at).toBeVisible({
				visible: rem >= from === wide,
			});
			if (text === 100 && width >= 840)
				expect(rem, at).toBeGreaterThanOrEqual(from);
			const states = seen.get(selector) ?? new Set();
			seen.set(selector, states.add(rem >= from));
		};
		for (const part of parts) await check(part, true);
		for (const part of instead) await check(part, false);
	}
	// Each was seen both ways, so none passes by never showing, or by never hiding.
	for (const [selector, states] of seen) expect(states.size, selector).toBe(2);
});

for (const theme of ["light", "dark"] as const)
	test(`an empty month and a limit with room can be seen against their tile (3:1), ${theme}`, async ({
		page,
	}) => {
		await seedTiles(page, {
			lines: OWING,
			items: OWNED,
			tax: EVERY_RELIEF,
			theme,
		});
		await page.setViewportSize({ width: 1440, height: 900 });
		await openMap(page);
		for (const [id, selector] of [
			["buffer", '[data-cell="12"]'],
			["tax", '[data-mark="hollow"]'],
		] as const) {
			const contrast = await tile(page, id)
				.locator(selector)
				.first()
				.evaluate((mark) => {
					const parse = (c: string) =>
						(c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
					const luminance = (colour: string) => {
						const [r, g, b] = parse(colour).map((v) => {
							const s = v / 255;
							return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
						});
						return 0.2126 * r + 0.7152 * g + 0.0722 * b;
					};
					let behind = "rgba(0, 0, 0, 0)";
					for (
						let el = mark.parentElement;
						el && /rgba\(0, 0, 0, 0\)|transparent/.test(behind);
						el = el.parentElement
					)
						behind = getComputedStyle(el).backgroundColor;
					const a = luminance(getComputedStyle(mark).borderTopColor);
					const b = luminance(behind);
					return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
				});
			expect(contrast, id).toBeGreaterThanOrEqual(3);
		}
	});

test("Tab goes through the tiles in the order they're seen, a ring around the whole of each, and Enter opens its page", {
	tag: "@safari",
}, async ({ page }) => {
	await seedTiles(page, { lines: SOME });
	await page.setViewportSize({ width: 1440, height: 900 });
	await openMap(page);
	const { seen } = await orders(page);
	expect(seen).toHaveLength(7);
	await page.getByRole("button", { name: "Arrange tiles" }).focus();
	for (const id of seen) {
		await page.keyboard.press("Tab");
		await expect(tile(page, id ?? "").getByRole("link")).toBeFocused();
		const ringed = await page.locator("li[data-tile]").evaluateAll((tiles) =>
			(tiles as HTMLElement[])
				.filter((li) => {
					const s = getComputedStyle(
						li.querySelector("[data-tile-variant]") as HTMLElement,
					);
					return s.outlineStyle === "solid" && s.outlineWidth === "2px";
				})
				.map((li) => li.dataset.tile),
		);
		expect(ringed).toEqual([id]);
	}
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/\/tax-relief$/);
});

test("a tile opens its page when pressed anywhere on it", {
	tag: "@safari",
}, async ({ page }) => {
	await seedTiles(page, { lines: SOME });
	await page.setViewportSize({ width: 1440, height: 900 });
	await openMap(page);
	const box = await tile(page, "takehome")
		.locator("[data-tile-variant]")
		.boundingBox();
	if (!box) throw new Error("no tile");
	await page.mouse.click(box.x + box.width - 10, box.y + box.height - 10);
	await expect(page).toHaveURL(/\/salary$/);
});

for (const prefix of ["", "/ms"] as const)
	test(`${prefix || "/en"}: a figure's unit is never broken over two lines, nor out of its tile`, async ({
		page,
	}) => {
		// RM 13,600.00 with nothing on Commitments: "RM 10,224.50 a" had "month" on the next line.
		await seedTiles(page, { salary: 1_360_000, items: OWNED });
		for (const [width, text] of [
			[320, 200],
			[390, 100],
			[390, 200],
			[840, 100],
			[1160, 200],
			[1440, 100],
			[1662, 100],
		] as const) {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, text);
			await openMap(page, prefix);
			const broken = await grid(page).evaluate((ul) =>
				[...ul.querySelectorAll("[data-unit]")]
					.filter((unit) => unit.getClientRects().length > 1)
					.map((unit) => unit.textContent),
			);
			expect(broken, `${width}px, ${text}%`).toEqual([]);
			expect(await outOfTiles(page), `${width}px, ${text}%`).toEqual([]);
		}
	});
