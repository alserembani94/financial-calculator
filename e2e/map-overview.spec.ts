// Your map's overview in a real browser (#419, spec #415 "Testing Decisions", seam 3): the bento
// grid's columns by its own width, the hero figure's steps and its contour lines kept off text,
// prompts' dashed edge, the take-home picture by tile size, the focus ring round the whole tile,
// nothing out of a tile and no sideways scroll at 320px with 200% text, in English and Malay, and
// axe in light and dark; Safety buffer, What you owe and Net worth (#420): their figures What you
// own's in the browser, their pictures by tile size; Tax relief this year (#422): its figures the Tax
// relief page's, its marks by tile size and its height. The CSP is checked on every test by the
// fixture.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize, THEME_KEY, WHAT_YOU_OWN_KEY } from "./page";

const COMMITMENTS_KEY = "petawang-commitments";
const TAX_KEY = "petawang-tax";

/** A car loan and rent on RM 5,000 at 30: RM 2,113.37 left, a DSR of 27.06%. */
const SOME = [
	{ id: 1, kind: "car", amount: 115_483, name: "", enteredIn: "2026-12" },
	{ id: 2, kind: "rent", amount: 100_000, name: "" },
];

/** This month as What you own and Commitments keep it: "2026-12". */
const MONTH = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;

/**
 * Saves the salary (RM 5,000 at 30, or `salary` in sen), commitments, What you own's list and Tax
 * relief's entries for `year` before the app reads them.
 */
async function seed(
	page: Page,
	{
		lines = SOME,
		salary = 500_000,
		items = [],
		tax = null,
		year = new Date().getFullYear(),
	}: {
		lines?: object[] | null;
		salary?: number;
		items?: Record<string, unknown>[];
		tax?: object[] | null;
		year?: number;
	} = {},
) {
	await page.addInitScript(
		([salaryKey, record, linesKey, list, ownKey, owned, taxKey, reliefs]) => {
			if (sessionStorage.getItem("seeded")) return;
			sessionStorage.setItem("seeded", "1");
			localStorage.setItem(salaryKey, record);
			if (list !== null) localStorage.setItem(linesKey, list);
			if (owned !== null) localStorage.setItem(ownKey, owned);
			if (reliefs !== null) localStorage.setItem(taxKey, reliefs);
		},
		[
			SALARY_KEY,
			savedRecord({ salary, zakat: false }),
			COMMITMENTS_KEY,
			lines === null ? null : JSON.stringify({ lines }),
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
			TAX_KEY,
			tax === null
				? null
				: JSON.stringify({ version: 1, years: { [year]: { entries: tax } } }),
		] as const,
	);
}

/**
 * What you own: a bank account of RM 5,000.00 and EPF's Fleksibel of RM 6,000.00 available now
 * (RM 11,000.00); a fixed deposit and a house that aren't.
 */
const OWNED = [
	{ kind: "bank", value: 500_000 },
	{
		kind: "epf",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
		enteredOn: "2026-12-01",
	},
	{ kind: "fd", value: 1_000_000 },
	{ kind: "property", value: 46_000_000 },
];
/** Loans of three kinds owing RM 220,000.00 (the card's statement amount among it). */
const OWING = [
	{
		id: 1,
		kind: "house",
		amount: 185_000,
		owed: 18_000_000,
		name: "",
		enteredIn: "2026-12",
	},
	{
		id: 2,
		kind: "car",
		amount: 105_000,
		owed: 3_850_000,
		name: "",
		enteredIn: "2026-12",
	},
	{ id: 3, kind: "card", amount: 150_000, name: "" },
];
/** Every item at its most: net worth, what's available now and what's owed in the millions. */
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
	...Array.from({ length: 6 }, () => ({ kind: "bank", value: 10_000_000_000 })),
	...Array.from({ length: 6 }, () => ({
		kind: "property",
		value: 10_000_000_000,
	})),
];

async function openMap(page: Page, prefix = "") {
	await page.goto(`${prefix}/map`);
	await page.getByRole("contentinfo").waitFor();
	await page.locator("[data-tile]").first().waitFor();
	await page.evaluate(() => document.fonts.ready);
}

/**
 * The grid's column count, from its computed tracks, which must be equal: a tile placed past the
 * grid's columns makes an implicit, narrower track that a bare count would take for a column
 * (QA419-4, Q15). And the count the grid says it drew its reading order for.
 */
const columns = (page: Page) =>
	page.locator("ul:has(> li[data-tile])").evaluate((ul) => {
		const tracks = getComputedStyle(ul)
			.gridTemplateColumns.split(" ")
			.map(Number.parseFloat);
		const equal = tracks.every((t) => Math.abs(t - tracks[0]) < 1);
		return equal ? tracks.length : `unequal tracks: ${tracks.join(", ")}`;
	});

/** The count BentoGrid measured, once it has (it then draws the tiles in reading order). */
const measured = async (page: Page) => {
	const list = page.locator("ul:has(> li[data-tile])");
	await expect(list).toHaveAttribute("data-columns", /^[1-4]$/);
	return Number(await list.getAttribute("data-columns"));
};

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
			const inner = tile.querySelector("[data-tile-variant]") as HTMLElement;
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
		[632, 200, 1],
		[640, 200, 2],
		[390, 100, 2],
		// 3 columns from an 840px screen and 4 from 1160px (#411, story 87): Your map's content is
		// the screen less its gutters from md to lg (page-width-wide).
		[839, 100, 2],
		[840, 100, 3],
		[900, 100, 3],
		[1159, 100, 3],
		[1160, 100, 4],
		[1280, 100, 4],
		[1359, 100, 4],
		[1360, 100, 4],
		// With 200% text the steps are in rem: md is 1680px, where the grid is 49.5rem again.
		[840, 200, 2],
		[1160, 200, 2],
		[1679, 200, 2],
		[1680, 200, 3],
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
			expect(await measured(page)).toBe(expected);
			// The grid's width against the token's steps, so the count is the one for that width.
			const grid = await page
				.locator("ul:has(> li[data-tile])")
				.evaluate((ul) => ul.getBoundingClientRect().width);
			const r = await rem(page);
			const steps = [18, 49.5, 68].filter((s) => grid >= s * r).length + 1;
			expect(steps).toBe(expected);
		});
});

/** Commitments over take-home on RM 5,000 at 30: -RM 872.80 left (QA419-2). */
const OVER = [
	{ id: 1, kind: "car", amount: 514_100, name: "", enteredIn: "2026-12" },
];

/**
 * The hero figure as drawn: its step (the figure's font size) and the amount's own, in rem, the
 * tile's whole width in rem, how many lines the amount takes, and whether it ends inside the tile.
 */
const heroFigure = (page: Page) =>
	page
		// The figure's amount: what's left, or take-home before commitments.
		.locator('[data-tile="left"] p > span[data-figure]')
		.evaluate((el) => {
			const r = Number.parseFloat(
				getComputedStyle(document.documentElement).fontSize,
			);
			const tile = (
				el.closest("[data-tile-variant]") as HTMLElement
			).getBoundingClientRect();
			const range = document.createRange();
			range.selectNodeContents(el);
			const rects = [...range.getClientRects()].filter((x) => x.width > 0);
			const lines = new Set(rects.map((x) => Math.round(x.top + x.height / 2)))
				.size;
			const box = el.getBoundingClientRect();
			return {
				text: (el.textContent ?? "").replace(/\s/g, " "),
				step:
					Number.parseFloat(
						getComputedStyle(el.closest("p") as HTMLElement).fontSize,
					) / r,
				size: Number.parseFloat(getComputedStyle(el).fontSize) / r,
				tile: tile.width / r,
				lines,
				inside: box.left >= tile.left - 0.5 && box.right <= tile.right + 0.5,
			};
		});

/** The step for a tile's whole width, in rem: 2.5 from 24, 2 from 16, 1.5 from 12, else 1.125. */
const stepFor = (tile: number) =>
	tile >= 24 ? 2.5 : tile >= 16 ? 2 : tile >= 12 ? 1.5 : 1.125;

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
		const figure = await heroFigure(page);
		sizes[`${width}/${text}`] = figure.step;
		expect(figure.lines, `${width}px ${figure.text} on one line`).toBe(1);
		// The step matches the tile's whole width in rem, and holds the usual amount unshrunk.
		expect(figure.step, `${width}px`).toBe(stepFor(figure.tile));
		expect(figure.size, `${width}px`).toBe(figure.step);
	}
	expect(sizes["1440/100"]).toBe(2.5);
	expect(sizes["320/200"]).toBe(1.125);
});

// QA419-2: on phones with 200% text, every amount stays whole on one line, a leading minus with
// "RM", and inside its tile: the usual (5 digits), over take-home (a minus) and millions (shrunk to
// fit only then), in English and Malay.
for (const prefix of ["", "/ms"])
	for (const [name, salary, lines, shrinks] of [
		["usual", 500_000, SOME, false],
		["over take-home", 500_000, OVER, false],
		["take-home only", 10_000_000, null, false],
		["millions", 300_000, null, true],
	] as const)
		test(`${prefix || "/en"} ${name}: the hero amount stays whole on one line at 314 to 384px with 200% text`, async ({
			page,
		}) => {
			await seed(page, { salary, lines: name === "millions" ? FULL : lines });
			for (const width of [314, 320, 340, 375, 384]) {
				await page.setViewportSize({ width, height: 900 });
				await setTextSize(page, 200);
				await openMap(page, prefix);
				const figure = await heroFigure(page);
				const at = `${width}px: ${figure.text}`;
				expect(figure.lines, at).toBe(1);
				expect(figure.inside, at).toBe(true);
				expect(figure.step, at).toBe(stepFor(figure.tile));
				if (name === "over take-home") expect(figure.text).toBe("-RM 872.80");
				// Its step holds it, or nearly (a 12-character amount in a 314px tile shrinks a few
				// percent); only millions shrink further.
				expect(figure.size, at).toBeLessThanOrEqual(figure.step);
				if (!shrinks)
					expect(figure.size, at).toBeGreaterThanOrEqual(figure.step * 0.9);
			}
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
						li.querySelector("[data-tile-variant]") as HTMLElement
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
			// Every ring's box is inside the drawing's, so none reaches past the tile (QA419-1).
			const past = await page
				.locator('[data-tile="left"] [data-contour] svg')
				.evaluate((svg) => {
					const box = svg.getBoundingClientRect();
					return [...svg.querySelectorAll("path")]
						.map((path) => path.getBoundingClientRect())
						.filter(
							(r) =>
								r.left < box.left - 0.5 ||
								r.right > box.right + 0.5 ||
								r.top < box.top - 0.5 ||
								r.bottom > box.bottom + 0.5,
						).length;
				});
			expect(past, `${prefix} ${width}px`).toBe(0);
		}
	}
});

test("prompt tiles: a dashed edge; See … hides in tiles under 12rem, where the title still opens the page", async ({
	page,
}) => {
	// Nothing on What you own: Net worth is a prompt.
	await seed(page);
	await page.setViewportSize({ width: 1440, height: 900 });
	await openMap(page);
	const networth = page.locator('[data-tile="networth"] [data-tile-variant]');
	await expect(networth).toHaveCSS("border-top-style", "dashed");
	await expect(
		page.locator('[data-tile="takehome"] [data-tile-variant]'),
	).toHaveCSS("border-top-style", "solid");
	await expect(networth.getByText("See What you own")).toBeVisible();
	await page.setViewportSize({ width: 320, height: 900 });
	await setTextSize(page, 200);
	await openMap(page);
	await expect(
		page.locator('[data-tile="networth"]').getByText("See What you own"),
	).toBeHidden();
	await page.getByRole("link", { name: "Net worth" }).click();
	await expect(page).toHaveURL(/\/what-you-own$/);
});

// #420: Safety buffer, What you owe and Net worth give What you own's own figures, in the browser.
for (const [prefix, months] of [
	["", "3.7 months"],
	["/ms", "3.7 bulan"],
] as const)
	test(`${prefix || "/en"}: Safety buffer, What you owe and Net worth give What you own's figures, and open its page or Commitments`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await seed(page, { lines: OWING, items: OWNED });
		await page.goto(`${prefix}/what-you-own`);
		await page.locator('main [data-figure="owe"]').waitFor();
		const onOwn = (name: string, attribute = "data-sen") =>
			page
				.locator(`main [data-figure="${name}"]`)
				.first()
				.getAttribute(attribute);
		const expected = {
			tenths: await onOwn("months", "data-tenths"),
			owe: await onOwn("owe"),
			net: await onOwn("net-worth"),
		};
		// RM 11,000.00 ÷ RM 2,975.00 a month (the card counted as Commitments counts it): 3.7 months;
		// RM 220,000.00 owed, the card's statement amount among it; RM 535,000.00 owned.
		expect(expected).toEqual({
			tenths: "37",
			owe: "22000000",
			net: "31500000",
		});
		await openMap(page, prefix);
		const at = (id: string, name: string, attribute = "data-sen") =>
			page
				.locator(`[data-tile="${id}"] [data-figure="${name}"]`)
				.getAttribute(attribute);
		expect({
			tenths: await at("buffer", "months", "data-tenths"),
			owe: await at("owe", "owe"),
			net: await at("networth", "net-worth"),
		}).toEqual(expected);
		await expect(
			page.locator('[data-tile="buffer"] [data-figure="months"]'),
		).toHaveText("3.7");
		await expect(page.locator('[data-tile="buffer"]')).toContainText(months);
		for (const [id, path] of [
			["buffer", "/what-you-own"],
			["owe", "/commitments"],
			["networth", "/what-you-own"],
		] as const) {
			await page.locator(`[data-tile="${id}"] h2 a`).click();
			await expect(page).toHaveURL(new RegExp(`${prefix}${path}$`));
			await openMap(page, prefix);
		}
	});

/** A tile's whole width in rem, and which of its pictures show. */
const pictures = (page: Page, id: string) =>
	page.locator(`[data-tile="${id}"]`).evaluate((li) => {
		const shows = (name: string) => {
			const el = li.querySelector<HTMLElement>(`[data-picture="${name}"]`);
			return el !== null && getComputedStyle(el).display !== "none";
		};
		return {
			rem:
				(
					li.querySelector("[data-tile-variant]") as HTMLElement
				).getBoundingClientRect().width /
				Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
			months: shows("months"),
			kinds: shows("kinds"),
			ownOwe: shows("own-owe"),
		};
	});

test("#420 pictures by the tile's width: month cells, loans by kind and own against owe from 16rem, on every desktop column count; 3:1 cell edges", async ({
	page,
}) => {
	await seed(page, { lines: OWING, items: OWNED });
	const seen: number[] = [];
	for (const [width, text, desktop] of [
		[320, 200, false],
		[390, 100, false],
		// #419's columns (owner): 3 from 840px, 4 from 1160px; 1x1 tiles about 16rem at both steps.
		[840, 100, true],
		[900, 100, true],
		[1000, 100, true],
		[1160, 100, true],
		[1280, 100, true],
		[1440, 100, true],
	] as const) {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, text);
		await openMap(page);
		for (const id of ["buffer", "owe", "networth"] as const) {
			const p = await pictures(page, id);
			seen.push(p.rem);
			const at = `${width}px ${text}%: ${id} ${p.rem.toFixed(1)}rem`;
			const shown = { buffer: p.months, owe: p.kinds, networth: p.ownOwe }[id];
			expect(shown, at).toBe(p.rem >= 16);
			// On a desktop width every 1x1 tile is 16rem or wider, so its picture shows.
			if (desktop) expect(shown, at).toBe(true);
		}
		expect(await outOfTiles(page), `${width}px`).toEqual([]);
	}
	expect(seen.some((w) => w < 16)).toBe(true);
	expect(seen.some((w) => w >= 16)).toBe(true);
	// Loans by kind, named and with their amounts, at layout A's 1x1 size; and own against owe with
	// both amounts on screen (CR420-1).
	await page.setViewportSize({ width: 1440, height: 900 });
	await setTextSize(page, 100);
	await openMap(page);
	await expect(
		page
			.getByRole("list", { name: "What you owe by kind" })
			.getByRole("listitem"),
	).toHaveText([
		/House loan\s*RM\u00a0180,000\.00/,
		/Car or motorbike loan\s*RM\u00a038,500\.00/,
		/Credit card\s*RM\u00a01,500\.00/,
	]);
	await expect(
		page.locator('[data-tile="networth"] [data-picture="own-owe"] li'),
	).toHaveText([
		/What you own\s*RM\u00a0[\d,]+\.\d\d/,
		/What you owe\s*RM\u00a0220,000\.00/,
	]);
	// Empty month cells: a 3:1 edge (line-mark), in light and dark.
	for (const theme of ["light", "dark"] as const) {
		await page.evaluate(
			([key, value]) => localStorage.setItem(key, value),
			[THEME_KEY, theme],
		);
		await openMap(page);
		const contrast = await page
			.locator('[data-tile="buffer"] [data-cell="12"]')
			.evaluate((cell) => {
				const parse = (c: string) =>
					(c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
				const lum = ([r, g, b]: number[]) => {
					const f = (v: number) => {
						const s = v / 255;
						return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
					};
					return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
				};
				let bg = "rgba(0, 0, 0, 0)";
				for (
					let el: Element | null = cell;
					el && /rgba\(0, 0, 0, 0\)|transparent/.test(bg);
					el = el.parentElement
				)
					bg = getComputedStyle(el).backgroundColor;
				const a = lum(parse(getComputedStyle(cell).borderTopColor));
				const b = lum(parse(bg));
				return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
			});
		expect(contrast, theme).toBeGreaterThanOrEqual(3);
	}
});

// #421: EPF retirement savings. What you own's Akaun Persaraan of RM 45,000 on RM 5,000 at 30: the
// #64 example, RM 691,000 to RM 952,000 (the figure, Q-B), RM 787,000 at the median (the curve).
test("#421 EPF retirement savings: the Simulator's Your map figures as its range, its sources and assumptions, and the detail and curve from 28rem on every desktop column count", async ({
	page,
}) => {
	await seed(page, { items: OWNED });
	await page.setViewportSize({ width: 1440, height: 900 });
	await openMap(page);
	const figure = page.locator('[data-tile="retire"] [data-figure="retire"]');
	expect({
		median: await figure.getAttribute("data-sen"),
		low: await figure.getAttribute("data-low"),
		high: await figure.getAttribute("data-high"),
		now: await figure.getAttribute("data-now"),
	}).toEqual({
		median: "78700000",
		low: "69100000",
		high: "95200000",
		now: "4500000",
	});
	const tile = page.locator('[data-tile="retire"]');
	await expect(tile.locator("[data-tile-variant] > div").first()).toContainText(
		/RM\s691,000 to\s*RM\s952,000 at 60\s*Akaun Persaraan only, from EPF's lowest to highest dividend for conventional savings, in today's ringgit\./,
	);
	await expect(tile).toContainText(
		/Source: EPF, Retirement Income Adequacy, \d{4}\. Checked /,
	);
	// What the figure rests on, with each file's source (CR421-2), then the estimate line.
	await expect(tile.locator('[data-note="assumptions"]')).toContainText(
		/^Assumes your salary of RM\s5,000\.00 a month rises only with prices; .* Source: EPF, Dividend rates, 2016 to 2025\. Checked .* Source: DOSM, Consumer Price Index, 2016 to 2025\. Checked [^.]+\.$/,
	);
	await expect(
		tile.getByRole("img", {
			name: /^Your EPF retirement savings from RM 45,000 now, at 30, to about RM 787,000 at 60 at the median dividend\. The dashed line is EPF's Basic Savings at 60, RM [\d,]+\.$/,
		}),
	).toBeVisible();
	// The same two amounts as the Simulator's Your map line, from the same storage.
	await page.goto("/simulator");
	const line = page.locator('[data-line="your-map"]');
	await expect(line).toContainText(/RM\s691,000/);
	await expect(line).toContainText(/RM\s952,000/);
	// The tile opens the Simulator.
	await openMap(page);
	await page.locator('[data-tile="retire"] h2 a').click();
	await expect(page).toHaveURL(/\/simulator$/);

	// The curve with the detail, from 28rem (RE421-2), drawn at its full size; a 1x1 tile at 200% text
	// on a laptop (16 to 28rem) shows the figure and its lines only.
	const seen: number[] = [];
	for (const [width, text, desktop] of [
		[320, 200, false],
		[390, 100, false],
		[840, 100, true],
		[1000, 100, true],
		[1160, 100, true],
		[1160, 200, false],
		[1440, 100, true],
	] as const) {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, text);
		await openMap(page);
		const p = await tile.evaluate((li) => {
			const curve = li.querySelector<HTMLElement>('[data-picture="curve"]');
			const svg = curve?.querySelector("svg")?.getBoundingClientRect();
			const seen = (selector: string) => {
				const node = li.querySelector<HTMLElement>(selector);
				return node !== null && node.getClientRects().length > 0;
			};
			return {
				// The detail goes with the curve (QA421-1): the signal never without its source.
				signal: seen("[data-signal]"),
				source: seen('[data-note="source"]'),
				assumptions: seen('[data-note="assumptions"]'),
				about: seen('[data-note="about"]'),
				estimate: seen('[data-note="estimate"]'),
				estimateShort: seen('[data-note="estimate-short"]'),
				rem:
					(
						li.querySelector("[data-tile-variant]") as HTMLElement
					).getBoundingClientRect().width /
					Number.parseFloat(
						getComputedStyle(document.documentElement).fontSize,
					),
				// Its own class or the detail's (RE421-2) can hide it.
				shown: curve !== null && curve.getClientRects().length > 0,
				drawn: (svg?.width ?? 0) > 0 && (svg?.height ?? 0) > 0,
			};
		});
		seen.push(p.rem);
		const at = `${width}px ${text}%: ${p.rem.toFixed(1)}rem`;
		expect(p.shown, at).toBe(p.rem >= 28);
		expect(p.drawn, at).toBe(p.shown);
		expect(p.signal, at).toBe(p.shown);
		expect(p.source, at).toBe(p.signal);
		expect(p.assumptions, at).toBe(p.shown);
		expect(p.about, at).toBe(true);
		// brand.md's line next to a projection at every size, one of the two (RE421-1).
		expect(p.estimate, at).toBe(p.shown);
		expect(p.estimateShort, at).toBe(!p.shown);
		if (desktop) expect(p.shown, at).toBe(true);
		expect(await outOfTiles(page), at).toEqual([]);
	}
	expect(seen.some((w) => w < 16)).toBe(true);
	expect(seen.some((w) => w >= 16 && w < 28)).toBe(true);
	expect(seen.some((w) => w >= 28)).toBe(true);
});

// QA421-1: the EPF tile was 900 to 2,100px tall on phones and at 200% text, and stretched the tile
// beside it. Each tile's own height (its row's stretch undone while measured) against its row
// partners', or the other tiles' when it has a row to itself.
for (const prefix of ["", "/ms"] as const)
	test(`${prefix || "/en"}: #421 the EPF tile stays within twice its row's other tiles at 320, 390, 900, 1160 and 1440px, 100% and 200% text (QA421-1, RE421-2)`, async ({
		page,
	}) => {
		await seed(page, { items: OWNED });
		for (const width of [320, 390, 900, 1160, 1440])
			for (const text of [100, 200]) {
				await page.setViewportSize({ width, height: 900 });
				await setTextSize(page, text);
				await openMap(page, prefix);
				const m = await page.evaluate(() => {
					const items = [
						...document.querySelectorAll<HTMLElement>("[data-tile]"),
					];
					const card = (li: HTMLElement) =>
						li.querySelector("[data-tile-variant]") as HTMLElement;
					const stretched = new Map(
						items.map((li) => [li, card(li).getBoundingClientRect()]),
					);
					for (const li of items) li.style.alignSelf = "start";
					const own = new Map(
						items.map((li) => [li, card(li).getBoundingClientRect().height]),
					);
					for (const li of items) li.style.alignSelf = "";
					const retire = items.find(
						(li) => li.dataset.tile === "retire",
					) as HTMLElement;
					const top = (stretched.get(retire) as DOMRect).top;
					const partners = items.filter(
						(li) =>
							li !== retire &&
							Math.abs((stretched.get(li) as DOMRect).top - top) < 1,
					);
					const others =
						partners.length > 0
							? partners
							: items.filter((li) => li !== retire);
					return {
						retire: own.get(retire) as number,
						stretched: (stretched.get(retire) as DOMRect).height,
						partner: Math.max(...others.map((li) => own.get(li) as number)),
						rowPartner: partners.length > 0,
						partnerIds: others.map((li) => li.dataset.tile).join("+"),
						rem:
							card(retire).getBoundingClientRect().width /
							Number.parseFloat(
								getComputedStyle(document.documentElement).fontSize,
							),
					};
				});
				const at = `${width}px ${text}%: retire ${m.rem.toFixed(1)}rem wide, ${Math.round(m.retire)}px (in its row ${Math.round(m.stretched)}px), ${m.rowPartner ? "row partner" : "tallest other tile"} ${Math.round(m.partner)}px (${m.partnerIds})`;
				// A wide tile (from tile-lg, 28rem) shows the benchmark and the assumptions side by side;
				// there it may be a little taller than QA's 2x1 laptop tile (458 to 554px), 40rem at most.
				const fontPx = (16 * text) / 100;
				expect(m.retire, at).toBeLessThanOrEqual(
					m.rem >= 28 ? Math.max(2 * m.partner, 40 * fontPx) : 2 * m.partner,
				);
				expect(await outOfTiles(page), at).toEqual([]);
			}
	});

for (const [prefix, epf] of [
	["", "EPF"],
	["/ms", "KWSP"],
] as const)
	test(`${prefix || "/en"}: #421 with no EPF on What you own, the EPF tile is a prompt that opens EPF's form there`, async ({
		page,
	}) => {
		await seed(page);
		await page.setViewportSize({ width: 1440, height: 900 });
		await openMap(page, prefix);
		const tile = page.locator('[data-tile="retire"]');
		await expect(tile.locator("[data-tile-variant]")).toHaveCSS(
			"border-top-style",
			"dashed",
		);
		await expect(tile.locator('[data-figure="retire"]')).toHaveCount(0);
		await tile.locator("h2 a").click();
		await expect(page).toHaveURL(
			new RegExp(`${prefix}/what-you-own(#edit-epf)?$`),
		);
		await expect(page.getByRole("dialog")).toHaveAccessibleName(epf);
	});

// #422: Tax relief this year. 2026's entries: lifestyle at its RM 2,500.00 limit, medical RM 3,000.00
// of RM 10,000.00, sports RM 500.00 of RM 1,000.00, a registered disabled person's yes (a fixed
// amount, not a limit), and a donation to an approved body, which is no relief type: 3 limits, 2 with
// room.
const RELIEFS = [
	{ id: 1, relief: "lifestyle", amount: 250_000, name: "Laptop" },
	{ id: 2, relief: "medical", amount: 300_000, name: "" },
	{ id: 3, relief: "sports", amount: 50_000, name: "" },
	{ id: 4, relief: "disabledSelf", amount: 700_000, name: "" },
	{
		id: 5,
		relief: "donations",
		amount: 100_000,
		name: "",
		donation: "approvedBody",
	},
];
/** Every relief type 2026 takes on the page, each half used: the most marks a tile can show. */
const EVERY_RELIEF = [
	"medical",
	"parentsMedical",
	"educationSelf",
	"lifestyle",
	"sports",
	"childcare",
	"lifeInsurance",
	"educationMedicalInsurance",
	"sspn",
	"prsDeferredAnnuity",
	"voluntaryEpf",
	"supportingEquipment",
	"breastfeeding",
	"evChargingCompost",
	"tourismAdmission",
	"alimony",
].map((relief, i) => ({ id: i + 1, relief, amount: 50_000, name: "" }));

for (const [prefix, room] of [
	["", "2 of the 3 limits you're using still have room."],
	["/ms", "2 daripada 3 had yang digunakan belum dicapai."],
] as const)
	test(`${prefix || "/en"}: #422 Tax relief this year gives Tax relief's own refund and reliefs counted, and how many of the limits used still have room, naming none; it opens Tax relief`, async ({
		page,
	}) => {
		page.clock.setFixedTime(new Date("2026-12-10T09:00:00"));
		await page.setViewportSize({ width: 1440, height: 900 });
		await seed(page, { tax: RELIEFS, year: 2026 });
		await page.goto(`${prefix}/tax-relief`);
		await page.locator('main [data-figure="refund"]').waitFor();
		const onPage = (name: string) =>
			page
				.locator(`main [data-figure="${name}"]`)
				.first()
				.getAttribute("data-sen");
		const expected = {
			refund: await onPage("refund"),
			reliefs: await onPage("reliefs"),
		};
		expect(Number(expected.refund)).toBeGreaterThan(0);
		await openMap(page, prefix);
		const tile = page.locator('[data-tile="tax"]');
		const at = (name: string) =>
			tile.locator(`[data-figure="${name}"]`).getAttribute("data-sen");
		expect({
			refund: await at("refund"),
			reliefs: await at("reliefs"),
		}).toEqual(expected);
		await expect(tile.locator('[data-figure="room"]')).toHaveText(room);
		// A dot a limit: the disabled person's fixed amount isn't one (PM422-1).
		await expect(tile.locator("[data-mark]")).toHaveCount(3);
		await expect(tile.locator('[data-mark="filled"]')).toHaveCount(1);
		await expect(tile).not.toContainText(
			/lifestyle|medical|sports|disab|gaya hidup|perubatan|sukan|kurang upaya|derma|donation/i,
		);
		await tile.locator("h2 a").click();
		await expect(page).toHaveURL(new RegExp(`${prefix}/tax-relief$`));
	});

// #422 (PM422-3): a prefilled link's salary, nothing saved: the tile's refund is the page's from
// the same link, and its line says the estimate is from the salary in the link.
for (const [prefix, line] of [
	[
		"",
		"Possible refund when you file for 2026. An estimate from the salary in the link.",
	],
	[
		"/ms",
		"Anggaran bayaran balik semasa mengisi borang cukai bagi tahun 2026, dikira daripada gaji dalam pautan.",
	],
] as const)
	test(`${prefix || "/en"}: #422 a link's salary: the tax tile's refund is Tax relief's from the link, and says so`, async ({
		page,
	}) => {
		page.clock.setFixedTime(new Date("2026-12-10T09:00:00"));
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto(`${prefix}/tax-relief#gross=8000&age=40`);
		const onPage = await page
			.locator('main [data-figure="refund"]')
			.first()
			.getAttribute("data-sen");
		expect(Number(onPage)).toBeGreaterThan(0);
		await page.goto(`${prefix}/map#gross=8000&age=40`);
		const tile = page.locator('[data-tile="tax"]');
		await expect(tile.locator('[data-figure="refund"]')).toHaveAttribute(
			"data-sen",
			onPage as string,
		);
		await expect(tile.locator('[data-note="refund"]')).toHaveText(line);
	});

// #422: the tax tile by its width: the marks from 16rem, a 3:1 ring in light and dark, and its
// height within twice its row's other tiles, or the tallest other tile when it has a row to itself
// (as QA421-1 measured the EPF tile), with every relief type added; nothing out of it. Measured at
// build: 282 to 396px at 100% text, 482 to 846px at 200% (320px Malay), never the tallest tile.
for (const prefix of ["", "/ms"] as const)
	test(`${prefix || "/en"}: #422 the tax tile's marks from 16rem, their 3:1 ring, and its height at 320, 390, 900, 1160 and 1440px, 100% and 200% text`, async ({
		page,
	}) => {
		page.clock.setFixedTime(new Date("2026-12-10T09:00:00"));
		await seed(page, { items: OWNED, tax: EVERY_RELIEF, year: 2026 });
		const seen: number[] = [];
		for (const width of [320, 390, 900, 1160, 1440])
			for (const text of [100, 200]) {
				await page.setViewportSize({ width, height: 900 });
				await setTextSize(page, text);
				await openMap(page, prefix);
				const m = await page.evaluate(() => {
					const items = [
						...document.querySelectorAll<HTMLElement>("[data-tile]"),
					];
					const card = (li: HTMLElement) =>
						li.querySelector("[data-tile-variant]") as HTMLElement;
					const tax = items.find(
						(li) => li.dataset.tile === "tax",
					) as HTMLElement;
					const top = card(tax).getBoundingClientRect().top;
					for (const li of items) li.style.alignSelf = "start";
					const own = new Map(
						items.map((li) => [li, card(li).getBoundingClientRect().height]),
					);
					for (const li of items) li.style.alignSelf = "";
					const partners = items.filter(
						(li) =>
							li !== tax &&
							Math.abs(card(li).getBoundingClientRect().top - top) < 1,
					);
					const others =
						partners.length > 0 ? partners : items.filter((li) => li !== tax);
					const marks = tax.querySelector<HTMLElement>(
						'[data-picture="marks"]',
					);
					return {
						tax: own.get(tax) as number,
						partner: Math.max(...others.map((li) => own.get(li) as number)),
						rem:
							card(tax).getBoundingClientRect().width /
							Number.parseFloat(
								getComputedStyle(document.documentElement).fontSize,
							),
						marks: marks !== null && getComputedStyle(marks).display !== "none",
					};
				});
				seen.push(m.rem);
				const at = `${width}px ${text}%: tax ${m.rem.toFixed(1)}rem, ${Math.round(m.tax)}px, partner ${Math.round(m.partner)}px`;
				expect(m.marks, at).toBe(m.rem >= 16);
				expect(m.tax, at).toBeLessThanOrEqual(2 * m.partner);
				expect(await outOfTiles(page), at).toEqual([]);
			}
		expect(seen.some((w) => w < 16)).toBe(true);
		expect(seen.some((w) => w >= 16)).toBe(true);
		// A hollow mark's ring: 3:1 against the tile, in light and dark.
		await page.setViewportSize({ width: 1440, height: 900 });
		await setTextSize(page, 100);
		for (const theme of ["light", "dark"] as const) {
			await page.evaluate(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await openMap(page, prefix);
			const contrast = await page
				.locator('[data-tile="tax"] [data-mark="hollow"]')
				.first()
				.evaluate((mark) => {
					const parse = (c: string) =>
						(c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
					const lum = ([r, g, b]: number[]) => {
						const f = (v: number) => {
							const s = v / 255;
							return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
						};
						return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
					};
					let bg = "rgba(0, 0, 0, 0)";
					for (
						let el: Element | null = mark.parentElement;
						el && /rgba\(0, 0, 0, 0\)|transparent/.test(bg);
						el = el.parentElement
					)
						bg = getComputedStyle(el).backgroundColor;
					const a = lum(parse(getComputedStyle(mark).borderTopColor));
					const b = lum(parse(bg));
					return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
				});
			expect(contrast, theme).toBeGreaterThanOrEqual(3);
		}
	});

test("Take-home: the strip in a tile under 28rem, Salary's BreakdownBar from 28rem, always exactly one", async ({
	page,
}) => {
	await seed(page);
	const widths: number[] = [];
	for (const [width, text] of [
		[390, 100],
		[840, 200],
		[900, 100],
		[1160, 100],
		[1440, 100],
		[1440, 200],
	] as const) {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, text);
		await openMap(page);
		const tile = page.locator('[data-tile="takehome"]');
		const rem = await tile.evaluate(
			(li) =>
				(
					li.querySelector("[data-tile-variant]") as HTMLElement
				).getBoundingClientRect().width /
				Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
		);
		widths.push(rem);
		const strip = await tile.locator('[data-picture="strip"]').isVisible();
		const bar = await tile.locator('[data-picture="breakdown"]').isVisible();
		const at = `${width}px ${text}%: a ${rem.toFixed(1)}rem tile`;
		// Never neither, never both (QA419-4, Q21), and the switch is at 28rem of the tile's width.
		expect(strip !== bar, at).toBe(true);
		expect(bar, at).toBe(rem >= 28);
	}
	// The cases include a tile between 24 and 28rem, where a wrong step would show neither.
	expect(widths.some((w) => w >= 24 && w < 28)).toBe(true);
	expect(widths.some((w) => w >= 28)).toBe(true);
	expect(widths.some((w) => w < 24)).toBe(true);
});

// QA419-3 (WCAG 2.4.3, 1.3.2): Tab goes through the tiles in the order they're seen, row by row,
// at every column count.
for (const [width, text, cols] of [
	[1440, 100, 4],
	[1000, 100, 3],
	[390, 100, 2],
	[320, 200, 1],
] as const)
	test(`${cols} column${cols > 1 ? "s" : ""}: Tab goes through the tiles in the order they're seen`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, text);
		await seed(page);
		await openMap(page);
		expect(await measured(page)).toBe(cols);
		// As seen: by the tile's top, then its start edge.
		const seen = await page.locator("li[data-tile]").evaluateAll((items) =>
			items
				.map((li) => {
					const r = li.getBoundingClientRect();
					return {
						id: (li as HTMLElement).dataset.tile as string,
						top: Math.round(r.top),
						left: Math.round(r.left),
					};
				})
				.sort((a, b) => a.top - b.top || a.left - b.left)
				.map((t) => t.id),
		);
		await page.getByRole("link", { name: "Left after commitments" }).focus();
		const focused: string[] = [];
		for (let i = 0; i < seen.length; i++) {
			focused.push(
				await page.evaluate(
					() =>
						(
							document.activeElement?.closest(
								"li[data-tile]",
							) as HTMLElement | null
						)?.dataset.tile ?? "",
				),
			);
			await page.keyboard.press("Tab");
		}
		expect(focused).toEqual(seen);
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
	const tile = page.locator('[data-tile="left"] [data-tile-variant]');
	await expect(tile).toHaveCSS("outline-style", "solid");
	await expect(tile).toHaveCSS("outline-width", "2px");
	// Not on another tile.
	await expect(
		page.locator('[data-tile="takehome"] [data-tile-variant]'),
	).toHaveCSS("outline-style", "none");
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/\/commitments$/);
});

test("the whole tile opens its page when pressed anywhere on it", async ({
	page,
}) => {
	await seed(page);
	await page.setViewportSize({ width: 1440, height: 900 });
	await openMap(page);
	const box = await page
		.locator('[data-tile="takehome"] [data-tile-variant]')
		.boundingBox();
	if (!box) throw new Error("no tile");
	await page.mouse.click(box.x + box.width - 10, box.y + box.height - 10);
	await expect(page).toHaveURL(/\/salary$/);
});

/**
 * Millions in every figure, far over take-home, with the pair note; each house loan owing the
 * most Commitments takes (RM 10,000,000.00), RM 70,000,000.00 in all (#420).
 */
const FULL = Array.from({ length: 20 }, (_, i) => ({
	id: i + 1,
	kind: ["house", "personal", "rent"][i % 3],
	amount: 99_999_999,
	name: "",
	...(i % 3 === 0 && { owed: 1_000_000_000 }),
}));

for (const prefix of ["", "/ms"])
	for (const [width, text] of [
		[314, 200],
		[320, 200],
		[340, 200],
		[375, 200],
		[384, 200],
		[390, 100],
		// #419's 3 and 4 columns (owner): 840 to 1159px and 1160px up.
		[840, 100],
		[1000, 100],
		[1160, 100],
		[1280, 100],
		[1440, 200],
	] as const)
		for (const [name, salary, lines, items, tax] of [
			["full", 300_000, FULL, LARGEST, EVERY_RELIEF],
			["usual", 500_000, SOME, OWNED, RELIEFS],
			["salary only", 10_000_000, null, [], null],
		] as const)
			test(`${prefix || "/en"} ${width}px, ${text}% text, ${name}: nothing runs out of a tile, no sideways scroll`, async ({
				page,
			}) => {
				await page.setViewportSize({ width, height: 900 });
				await setTextSize(page, text);
				await seed(page, {
					salary,
					lines,
					items: [...items],
					tax: tax && [...tax],
				});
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
					await seed(page, { lines, tax: lines ? RELIEFS : null });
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
