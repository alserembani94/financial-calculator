// Dragging Your map's tiles with a mouse on wider grids (#425; spec #415 "Arrange mode UI"): the
// tile follows the pointer and the dashed "Drops here" shows where it lands, and it lands there;
// Escape puts it back; the corner handle snaps to allowed sizes; Hidden tiles takes a tile and
// gives it back; the others slide, unless motion is reduced (the device's or Petawang's Less
// motion); a drag that crosses 840px stops with nothing changed; axe finds nothing mid-drag; no
// mouse drag on phone layouts (a finger's press and hold is e2e/map-hold.spec.ts, #426). Each result is said in English and Malay, and focus stays
// on the tile. The CSP (placement by style properties only) is checked on every test by the
// fixture.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize } from "./page";

const COMMITMENTS_KEY = "petawang-commitments";
const LAYOUT_KEY = "petawang-map-layout";

const SOME = [
	{ id: 1, kind: "car", amount: 115_483, name: "", enteredIn: "2026-12" },
	{ id: 2, kind: "rent", amount: 100_000, name: "" },
];

const WORDS = {
	"": {
		start: "Arrange tiles",
		hidden: "Hidden tiles",
		spot: "Drops here",
		dropToHide: "Let go here to hide the tile.",
		buffer: "Safety buffer",
		networth: "Net worth",
		takehome: "Take-home",
		dragging: (t: string) =>
			`${t} picked up. Let go to put it down, or press Escape to put it back.`,
		dropped: (t: string) => `${t} put down.`,
		where: (t: string, r: number, c: number, s: string) =>
			`${t}, row ${r} column ${c}, size ${s}.`,
		cancelled: (t: string) => `Move cancelled. ${t} is back where it was.`,
		overHidden: (t: string) => `Let go to hide ${t}.`,
		hiddenSaid: (t: string) => `${t} hidden. It's in Hidden tiles.`,
		shown: (t: string) => `${t} added back.`,
		stillHidden: (t: string) => `${t} stays hidden.`,
		resized: (t: string) => `${t} resized.`,
		dragStopped: (t: string) =>
			`${t} is back where it was, because the screen's width changed the layout.`,
		addBack: (t: string) => `Add back ${t}`,
		resizeCancelled: (t: string) =>
			`Size change cancelled. ${t} keeps the size it had.`,
		small: "small",
		large: "large",
	},
	"/ms": {
		start: "Susun petak",
		hidden: "Petak tersembunyi",
		spot: "Akan diletakkan di sini",
		dropToHide: "Lepaskan di sini untuk menyembunyikan petak itu.",
		buffer: "Simpanan kecemasan",
		networth: "Nilai bersih",
		takehome: "Gaji bersih",
		dragging: (t: string) =>
			`${t} diangkat. Lepaskan untuk meletakkannya, atau tekan Escape untuk mengembalikannya ke tempat asal.`,
		dropped: (t: string) => `${t} diletakkan.`,
		where: (t: string, r: number, c: number, s: string) =>
			`${t}, baris ${r} lajur ${c}, saiz ${s}.`,
		cancelled: (t: string) => `${t} dikembalikan ke tempat asalnya.`,
		overHidden: (t: string) => `Lepaskan untuk menyembunyikan ${t}.`,
		hiddenSaid: (t: string) =>
			`${t} disembunyikan dan dialihkan ke Petak tersembunyi.`,
		shown: (t: string) => `${t} dipaparkan semula.`,
		stillHidden: (t: string) => `${t} kekal tersembunyi.`,
		resized: (t: string) => `Saiz ${t} ditukar.`,
		dragStopped: (t: string) =>
			`${t} dikembalikan ke tempat asalnya kerana susunan petak berubah mengikut lebar skrin.`,
		addBack: (t: string) => `Papar semula ${t}`,
		resizeCancelled: (t: string) => `Saiz ${t} kekal seperti asal.`,
		small: "kecil",
		large: "besar",
	},
} as const;

async function seed(page: Page) {
	await page.addInitScript(
		([salaryKey, record, linesKey, list]) => {
			if (sessionStorage.getItem("seeded")) return;
			sessionStorage.setItem("seeded", "1");
			localStorage.setItem(salaryKey, record);
			localStorage.setItem(linesKey, list);
		},
		[
			SALARY_KEY,
			savedRecord({ salary: 500_000, zakat: false }),
			COMMITMENTS_KEY,
			JSON.stringify({ lines: SOME }),
		] as const,
	);
}

const grid = (page: Page) => page.locator("ul:has(> li[data-tile])");

async function openArranging(page: Page, prefix: "" | "/ms" = "") {
	await page.goto(`${prefix}/map`);
	await page.getByRole("contentinfo").waitFor();
	await expect(grid(page)).toHaveAttribute("data-columns", /^[1-4]$/);
	await page.evaluate(() => document.fonts.ready);
	await page.getByRole("button", { name: WORDS[prefix].start }).click();
}

const status = (page: Page) =>
	page.locator('[role="status"][data-arrange-status]');
const tile = (page: Page, id: string) => page.locator(`li[data-tile="${id}"]`);
const spot = (page: Page) => page.locator("li[data-drop-spot]");
const kept = (page: Page) =>
	page.evaluate((key) => localStorage.getItem(key), LAYOUT_KEY);

/** The tiles in DOM order (Tab's), and in the order they're seen (row, then column). */
const orders = (page: Page) =>
	grid(page).evaluate((ul) => {
		const tiles = [
			...ul.querySelectorAll<HTMLElement>(":scope > li[data-tile]"),
		];
		const dom = tiles.map((li) => li.dataset.tile);
		const seen = tiles
			.map((li) => ({ id: li.dataset.tile, box: li.getBoundingClientRect() }))
			.sort(
				(a, b) =>
					Math.round(a.box.top) - Math.round(b.box.top) ||
					a.box.left - b.box.left,
			)
			.map((t) => t.id);
		return { dom, seen };
	});

/** A box on the page (scrolling aside), without the transform a drag or a slide puts on it. */
const pageBox = (locator: Locator) =>
	locator.evaluate((el) => {
		const r = el.getBoundingClientRect();
		const m = new DOMMatrix(getComputedStyle(el).transform);
		return {
			x: Math.round(r.left - m.e + window.scrollX),
			y: Math.round(r.top - m.f + window.scrollY),
			w: Math.round(r.width),
			h: Math.round(r.height),
		};
	});

/** A box from the grid's top-left, without the transform a drag or a slide puts on it. */
const gridBox = (locator: Locator) =>
	locator.evaluate((el) => {
		const r = el.getBoundingClientRect();
		const g = (el.parentElement as HTMLElement).getBoundingClientRect();
		const m = new DOMMatrix(getComputedStyle(el).transform);
		return {
			x: Math.round(r.left - m.e - g.left),
			y: Math.round(r.top - m.f - g.top),
			w: Math.round(r.width),
			h: Math.round(r.height),
		};
	});

/** A box in the window, without the transform a drag or a slide puts on it. */
const box = (locator: Locator) =>
	locator.evaluate((el) => {
		const r = el.getBoundingClientRect();
		const m = new DOMMatrix(getComputedStyle(el).transform);
		return {
			x: Math.round(r.left - m.e),
			y: Math.round(r.top - m.f),
			w: Math.round(r.width),
			h: Math.round(r.height),
		};
	});

/** Presses on a tile's body (not its title or ⋯) and moves, in steps, by `dx`, `dy`. */
async function pickUp(page: Page, id: string) {
	const b = await box(tile(page, id));
	const at = { x: b.x + b.w / 2, y: b.y + b.h - 24 };
	// Well inside the window: near its edges the page scrolls while dragging.
	const view = page.viewportSize();
	expect(at.y, `${id} is in view`).toBeLessThan((view?.height ?? 0) - 60);
	await page.mouse.move(at.x, at.y);
	await page.mouse.down();
	return at;
}

/** Moves the mouse, held, to put the held tile's top-left on `target`'s top-left. */
async function moveOnto(
	page: Page,
	from: { x: number; y: number },
	held: { x: number; y: number },
	target: { x: number; y: number },
) {
	const to = {
		x: target.x + (from.x - held.x),
		y: target.y + (from.y - held.y),
	};
	await page.mouse.move(to.x, to.y, { steps: 12 });
	return to;
}

/**
 * Waits for the drop spot to settle (a new place shows at most every 120ms after the last: QA425-2)
 * and any slide to end.
 */
const settled = async (page: Page) => {
	await page.waitForTimeout(150);
	await page.evaluate(() =>
		Promise.all(
			document.getAnimations().map((a) => a.finished.catch(() => {})),
		),
	);
};

for (const prefix of ["", "/ms"] as const) {
	const W = WORDS[prefix];
	test(`${prefix || "/en"}: drag a tile: it follows the pointer, "Drops here" shows where it lands, it lands there; said, focus on it, kept; DOM follows what's seen`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1400 });
		await seed(page);
		await openArranging(page, prefix);
		await expect(grid(page)).toHaveAttribute("data-columns", "4");
		const held = await box(tile(page, "buffer"));
		const target = await box(tile(page, "networth"));
		const from = await pickUp(page, "buffer");
		await page.mouse.move(from.x + 10, from.y + 10, { steps: 3 });
		await expect(status(page)).toHaveText(W.dragging(W.buffer));
		const to = await moveOnto(page, from, held, target);
		await expect(spot(page)).toBeVisible();
		await expect(spot(page)).toHaveText(W.spot);
		await expect(spot(page)).toHaveAttribute("aria-hidden", "true");
		// The tile is under the pointer, where it was held.
		const under = await tile(page, "buffer").boundingBox();
		expect(Math.abs((under?.x ?? 0) - (to.x - (from.x - held.x)))).toBeLessThan(
			2,
		);
		expect(Math.abs((under?.y ?? 0) - (to.y - (from.y - held.y)))).toBeLessThan(
			2,
		);
		await settled(page);
		const landing = await pageBox(spot(page));
		await expect(status(page)).toContainText(W.buffer);
		expect(await kept(page)).toBeNull();
		await page.mouse.up();
		await expect(spot(page)).toHaveCount(0);
		await settled(page);
		expect(await pageBox(tile(page, "buffer"))).toEqual(landing);
		await expect(status(page)).toContainText(W.dropped(W.buffer));
		await expect(
			tile(page, "buffer").locator("[data-tile-title]"),
		).toBeFocused();
		await expect(
			tile(page, "buffer").locator("[data-tile-title]"),
		).toHaveAttribute("aria-pressed", "false");
		const { dom, seen } = await orders(page);
		expect(dom).toEqual(seen);
		expect(dom.indexOf("buffer")).toBeGreaterThan(dom.indexOf("networth") - 1);
		const saved = JSON.parse((await kept(page)) ?? "null");
		expect(saved?.desktop.order.map((i: { id: string }) => i.id)).toEqual(dom);
		expect(saved?.phone.order.map((i: { id: string }) => i.id)).toEqual([
			"left",
			"takehome",
			"buffer",
			"retire",
			"owe",
			"networth",
			"tax",
		]);
	});

	test(`${prefix || "/en"}: Escape mid-drag puts the tile back, said, nothing kept; letting go after does nothing`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 1400 });
		await seed(page);
		await openArranging(page, prefix);
		const start = await orders(page);
		const was = await pageBox(tile(page, "buffer"));
		const inGrid = await gridBox(tile(page, "buffer"));
		const held = await box(tile(page, "buffer"));
		const target = await box(tile(page, "networth"));
		const from = await pickUp(page, "buffer");
		await moveOnto(page, from, held, target);
		await expect(spot(page)).toBeVisible();
		// Mid-drag the DOM keeps its order; the drop spot is somewhere else.
		expect((await orders(page)).dom).toEqual(start.dom);
		await settled(page);
		expect(await gridBox(spot(page))).not.toEqual(inGrid);
		await page.keyboard.press("Escape");
		await expect(status(page)).toHaveText(W.cancelled(W.buffer));
		await expect(spot(page)).toHaveCount(0);
		await page.mouse.move(target.x + 200, target.y + 100, { steps: 4 });
		await page.mouse.up();
		expect((await orders(page)).dom).toEqual(start.dom);
		await settled(page);
		expect(await pageBox(tile(page, "buffer"))).toEqual(was);
		expect(await kept(page)).toBeNull();
		await expect(
			tile(page, "buffer").locator("[data-tile-title]"),
		).toBeFocused();
		await expect(status(page)).toHaveText(W.cancelled(W.buffer));
	});

	test(`${prefix || "/en"}: the corner handle snaps only to allowed sizes, said and kept; 44px at least, beside nothing`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1400 });
		await seed(page);
		await openArranging(page, prefix);
		const handle = page.locator('[data-resize-handle="takehome"]');
		const h = await handle.boundingBox();
		expect(h && h.width >= 44 && h.height >= 44).toBe(true);
		const t = await box(tile(page, "takehome"));
		const cellW = t.w / 2;
		// Take-home is 2x1: half a column narrower snaps to 1x1 (small).
		const at = { x: (h?.x ?? 0) + 22, y: (h?.y ?? 0) + 22 };
		await page.mouse.move(at.x, at.y);
		await page.mouse.down();
		await page.mouse.move(at.x - cellW * 0.8, at.y, { steps: 8 });
		await expect(status(page)).toContainText(
			W.where(W.takehome, 1, 3, W.small),
		);
		// Up and left past any size: stays at the smallest allowed (no 0x0, no 1x2).
		await page.mouse.move(at.x - cellW * 3, at.y - 400, { steps: 8 });
		const small = await box(tile(page, "takehome"));
		expect(Math.round(small.w)).toBeLessThan(Math.round(cellW + 2));
		await page.mouse.up();
		await expect(status(page)).toHaveText(
			`${W.resized(W.takehome)} ${W.where(W.takehome, 1, 3, W.small)}`,
		);
		await expect(
			tile(page, "takehome").locator("[data-tile-title]"),
		).toBeFocused();
		let saved = JSON.parse((await kept(page)) ?? "null");
		expect(
			saved?.desktop.order.find((i: { id: string }) => i.id === "takehome"),
		).toEqual({ id: "takehome", w: 1, h: 1 });
		// Down and right: 2x2 (large), never Full width, which Take-home doesn't have.
		await settled(page);
		const h2 = await handle.boundingBox();
		const at2 = { x: (h2?.x ?? 0) + 22, y: (h2?.y ?? 0) + 22 };
		await page.mouse.move(at2.x, at2.y);
		await page.mouse.down();
		await page.mouse.move(at2.x + cellW * 3, at2.y + small.h, { steps: 10 });
		await page.mouse.up();
		await expect(status(page)).toContainText(W.resized(W.takehome));
		await expect(status(page)).toContainText(W.large);
		saved = JSON.parse((await kept(page)) ?? "null");
		expect(
			saved?.desktop.order.find((i: { id: string }) => i.id === "takehome"),
		).toEqual({ id: "takehome", w: 2, h: 2 });
		// Escape mid-resize puts the size back.
		await settled(page);
		const h3 = await handle.boundingBox();
		const at3 = { x: (h3?.x ?? 0) + 22, y: (h3?.y ?? 0) + 22 };
		await page.mouse.move(at3.x, at3.y);
		await page.mouse.down();
		await page.mouse.move(at3.x - cellW * 2, at3.y - 300, { steps: 8 });
		await page.keyboard.press("Escape");
		await page.mouse.up();
		await expect(status(page)).toHaveText(W.resizeCancelled(W.takehome));
		expect(JSON.parse((await kept(page)) ?? "null")).toEqual(saved);
	});

	test(`${prefix || "/en"}: drag a tile onto Hidden tiles to hide it, then drag it out onto the grid to bring it back there; Hidden tiles stays in view while dragging`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 700 });
		await seed(page);
		await openArranging(page, prefix);
		const tray = page.locator("[data-hidden-tiles]");
		await expect(tray).toHaveCSS("position", "static");
		// Scroll so the tray is off screen, then pick up Net worth.
		await tile(page, "networth").evaluate((li) =>
			li.scrollIntoView({ block: "center" }),
		);
		await expect(tray).not.toBeInViewport();
		const from = await pickUp(page, "networth");
		await page.mouse.move(from.x + 10, from.y + 10, { steps: 3 });
		await expect(tray).toHaveCSS("position", "sticky");
		await expect(tray.getByText(W.dropToHide)).toBeVisible();
		await expect(tray).toBeInViewport();
		const trayBox = await tray.boundingBox();
		await page.mouse.move(
			(trayBox?.x ?? 0) + 40,
			(trayBox?.y ?? 0) + (trayBox?.height ?? 0) / 2,
			{ steps: 12 },
		);
		await expect(tray).toHaveAttribute("data-drop-over", "");
		await expect(status(page)).toHaveText(W.overHidden(W.networth));
		await expect(spot(page)).toHaveCount(0);
		// Hidden tiles is as tall as it was, but for its edge going from 1px to 2px: no chip row is
		// added, so the grid under it doesn't move (QA425-6).
		expect(
			Math.abs(
				((await tray.boundingBox())?.height ?? 0) - (trayBox?.height ?? 0),
			),
		).toBeLessThanOrEqual(2);
		// The tile shows in Hidden tiles, not under it.
		await expect(tile(page, "networth")).toBeHidden();
		await expect(tray.locator('[data-hidden-ghost="networth"]')).toHaveText(
			W.networth,
		);
		await page.mouse.up();
		await expect(tile(page, "networth")).toHaveCount(0);
		await expect(status(page)).toHaveText(W.hiddenSaid(W.networth));
		const addBack = tray.getByRole("button", { name: W.addBack(W.networth) });
		await expect(addBack).toBeFocused();
		await expect(tray).toHaveCSS("position", "static");
		// Out again, onto the first cell of the grid's second row, in a taller window.
		await page.setViewportSize({ width: 1440, height: 1400 });
		await page.evaluate(() => window.scrollTo(0, 0));
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
		await settled(page);
		const chip = page.locator('[data-hidden-chip="networth"]');
		const c = await chip.boundingBox();
		const target = await box(tile(page, "retire"));
		const cx = (c?.x ?? 0) + 30;
		const cy = (c?.y ?? 0) + (c?.height ?? 0) / 2;
		await page.mouse.move(cx, cy);
		await page.mouse.down();
		// Held 24px from its corner, like the chip's grip.
		await page.mouse.move(target.x + 24, target.y + 24, { steps: 14 });
		await expect(spot(page)).toBeVisible();
		await settled(page);
		// From the grid: Hidden tiles gets shorter once the tile's out of it, and the grid moves up.
		const landing = await gridBox(spot(page));
		await page.mouse.up();
		await expect(tile(page, "networth")).toHaveCount(1);
		await settled(page);
		expect(await gridBox(tile(page, "networth"))).toEqual(landing);
		await expect(status(page)).toContainText(W.shown(W.networth));
		await expect(
			tile(page, "networth").locator("[data-tile-title]"),
		).toBeFocused();
		const { dom, seen } = await orders(page);
		expect(dom).toEqual(seen);
		// Back in view: kept, or, where it lands in its usual place, nothing to keep.
		const back = await kept(page);
		if (back !== null) expect(JSON.parse(back).desktop.hidden).toEqual([]);
		// Out, then back onto Hidden tiles: it stays hidden.
		await tile(page, "networth").evaluate((li) =>
			li.scrollIntoView({ block: "center" }),
		);
		const from2 = await pickUp(page, "networth");
		await page.mouse.move(from2.x + 8, from2.y + 8, { steps: 2 });
		const tb = await tray.boundingBox();
		await page.mouse.move((tb?.x ?? 0) + 40, (tb?.y ?? 0) + 20, {
			steps: 10,
		});
		await page.mouse.up();
		await expect(tile(page, "networth")).toHaveCount(0);
		// With taller tiles above (Malay, the tax tile) the drop leaves Hidden tiles above the
		// window: bring the chip into view before pressing on it.
		await chip.scrollIntoViewIfNeeded();
		await settled(page);
		const chip2 = await chip.boundingBox();
		await page.mouse.move((chip2?.x ?? 0) + 30, (chip2?.y ?? 0) + 20);
		await page.mouse.down();
		const g = await box(grid(page));
		// Halfway down the grid: Hidden tiles sticks to the top once the drag starts, and with taller
		// tiles (Malay, the tax tile) it can then cover the grid's top.
		await page.mouse.move(g.x + 40, g.y + g.h / 2, { steps: 10 });
		await expect(spot(page)).toBeVisible();
		// On wider grids Hidden tiles sticks for a hidden tile dragged out too (#425; on phones it
		// doesn't, #426).
		await expect(tray).toHaveCSS("position", "sticky");
		const tb2 = await tray.boundingBox();
		await page.mouse.move((tb2?.x ?? 0) + 200, (tb2?.y ?? 0) + 20, {
			steps: 10,
		});
		await expect(spot(page)).toHaveCount(0);
		await page.mouse.up();
		await expect(status(page)).toHaveText(W.stillHidden(W.networth));
		await expect(tile(page, "networth")).toHaveCount(0);
		await expect(addBack).toBeFocused();
		// On wider grids a tile dragged leaves Hidden tiles listing its chips (on phones it lists
		// none while a tile is held, #426).
		await tile(page, "buffer").evaluate((li) =>
			li.scrollIntoView({ block: "center", behavior: "instant" }),
		);
		await settled(page);
		const from3 = await pickUp(page, "buffer");
		await page.mouse.move(from3.x + 10, from3.y + 10, { steps: 3 });
		await expect(status(page)).toHaveText(W.dragging(W.buffer));
		await expect(tray).toHaveCSS("position", "sticky");
		await expect(chip).toBeVisible();
		await page.keyboard.press("Escape");
		await page.mouse.up();
	});

	test(`${prefix || "/en"}: a drag at 900px when the window narrows to 600px stops, said, nothing changed; letting go does nothing`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 900, height: 1400 });
		await seed(page);
		await openArranging(page, prefix);
		await expect(grid(page)).toHaveAttribute("data-columns", "3");
		const held = await box(tile(page, "buffer"));
		const target = await box(tile(page, "networth"));
		const from = await pickUp(page, "buffer");
		await moveOnto(page, from, held, target);
		await expect(spot(page)).toBeVisible();
		await page.setViewportSize({ width: 600, height: 900 });
		await expect(grid(page)).toHaveAttribute("data-columns", "2");
		await expect(status(page)).toHaveText(W.dragStopped(W.buffer));
		await expect(spot(page)).toHaveCount(0);
		await page.mouse.move(100, 400, { steps: 5 });
		await page.mouse.up();
		expect(await kept(page)).toBeNull();
		await expect(status(page)).toHaveText(W.dragStopped(W.buffer));
		await expect(
			tile(page, "buffer").locator("[data-tile-title]"),
		).toBeFocused();
		const transform = await tile(page, "buffer").evaluate(
			(li) => li.style.transform,
		);
		expect(transform).toBe("");
	});
}

for (const motion of ["device", "app"] as const)
	test(`no sliding with less motion (${motion === "device" ? "the device's reduced motion" : "Petawang's Less motion"}); tiles slide with full motion`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1400 });
		await seed(page);
		if (motion === "device")
			await page.emulateMedia({ reducedMotion: "reduce" });
		else
			await page.addInitScript(() =>
				localStorage.setItem("petawang-motion", "reduced"),
			);
		await openArranging(page);
		const slides = () =>
			page.evaluate(
				() =>
					document
						.getAnimations()
						.filter(
							(a) =>
								(a.effect as KeyframeEffect | null)?.target instanceof
								HTMLLIElement,
						).length,
			);
		const held = await box(tile(page, "buffer"));
		const target = await box(tile(page, "networth"));
		const from = await pickUp(page, "buffer");
		await moveOnto(page, from, held, target);
		await expect(spot(page)).toBeVisible();
		expect(await slides()).toBe(0);
		await page.mouse.up();
		expect(await slides()).toBe(0);
		// The same drag with full motion slides: the check above can fail.
		await page.evaluate(() => {
			localStorage.setItem("petawang-motion", "full");
			document.documentElement.setAttribute("data-motion", "full");
		});
		const held2 = await box(tile(page, "takehome"));
		const target2 = await box(tile(page, "owe"));
		const from2 = await pickUp(page, "takehome");
		let seen = 0;
		const to = {
			x: from2.x + (target2.x - held2.x),
			y: from2.y + (target2.y - held2.y),
		};
		for (let i = 1; i <= 12; i++) {
			await page.mouse.move(
				from2.x + ((to.x - from2.x) * i) / 12,
				from2.y + ((to.y - from2.y) * i) / 12,
			);
			seen = Math.max(seen, await slides());
		}
		await page.mouse.up();
		expect(seen).toBeGreaterThan(0);
	});

test("a click on a title without moving still picks it up (the keyboard path); a drag that ends on the title doesn't", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1400 });
	await seed(page);
	await openArranging(page);
	const title = tile(page, "buffer").locator("[data-tile-title]");
	await title.click();
	await expect(title).toHaveAttribute("aria-pressed", "true");
	await title.click();
	await expect(title).toHaveAttribute("aria-pressed", "false");
	// Pressed on the title, dragged a little, let go on it: a drag, not a press.
	const t = await title.boundingBox();
	const at = { x: (t?.x ?? 0) + 20, y: (t?.y ?? 0) + (t?.height ?? 0) / 2 };
	await page.mouse.move(at.x, at.y);
	await page.mouse.down();
	await page.mouse.move(at.x + 12, at.y + 4, { steps: 4 });
	await page.mouse.move(at.x, at.y, { steps: 4 });
	await page.mouse.up();
	await expect(status(page)).toContainText("Safety buffer put down.");
	await expect(title).toHaveAttribute("aria-pressed", "false");
});

test("a mouse click on a tile's title on a wider grid puts focus there: the arrow keys move the tile it picked up (CR425-1)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1400 });
	await seed(page);
	await openArranging(page);
	const title = tile(page, "buffer").locator("[data-tile-title]");
	await title.click();
	await expect(title).toHaveAttribute("aria-pressed", "true");
	await expect(title).toBeFocused();
	const before = await gridBox(tile(page, "buffer"));
	await title.press("ArrowRight");
	await expect(status(page)).toContainText(`${WORDS[""].buffer}, row`);
	await settled(page);
	expect(await gridBox(tile(page, "buffer"))).not.toEqual(before);
});

test("the browser taking the pointer mid-drag (pointercancel) puts the tile back, nothing kept (CR425-2)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1400 });
	await seed(page);
	await openArranging(page);
	const start = await orders(page);
	const held = await box(tile(page, "buffer"));
	const target = await box(tile(page, "networth"));
	const from = await pickUp(page, "buffer");
	await moveOnto(page, from, held, target);
	await expect(spot(page)).toBeVisible();
	// As a browser sends it: at what was pressed, bubbling to the window.
	await tile(page, "buffer").evaluate((li) =>
		li.dispatchEvent(
			new PointerEvent("pointercancel", {
				pointerId: 1,
				pointerType: "mouse",
				bubbles: true,
			}),
		),
	);
	await expect(spot(page)).toHaveCount(0);
	await expect(status(page)).toHaveText(WORDS[""].cancelled(WORDS[""].buffer));
	await page.mouse.up();
	expect(await kept(page)).toBeNull();
	expect((await orders(page)).dom).toEqual(start.dom);
});

test("on a wide screen, a tile dragged into the side margin beside the page's column is still seen there: only the window's edge cuts it (QA426-1, RE426-3)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1920, height: 1080 });
	await seed(page);
	await openArranging(page);
	const column = await page
		.locator("main")
		.evaluate((main) => main.getBoundingClientRect().right);
	// The column is narrower than the window here, so there's a margin to drag into.
	expect(column).toBeLessThan(1920 - 200);
	await tile(page, "tax").evaluate((li) =>
		li.scrollIntoView({ block: "center", behavior: "instant" }),
	);
	const from = await pickUp(page, "tax");
	await page.mouse.move(from.x + 40, from.y, { steps: 4 });
	await page.mouse.move(1880, from.y, { steps: 12 });
	await expect(spot(page)).toBeVisible();
	// A point on the tile out in the margin is the tile's: nothing clips it at the column's edge.
	const seen = await tile(page, "tax").evaluate((li, column) => {
		const r = li.getBoundingClientRect();
		const x = Math.min(r.right - 10, innerWidth - 10);
		const hit = document.elementFromPoint(x, r.top + r.height / 2);
		return { past: x > column, hit: hit !== null && li.contains(hit) };
	}, column);
	expect(seen).toEqual({ past: true, hit: true });
	await page.keyboard.press("Escape");
	await page.mouse.up();
	expect(await kept(page)).toBeNull();
});

test("a wheel scroll mid-drag keeps the tile under the pointer (CR425-6)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1100 });
	await seed(page);
	await openArranging(page);
	await page.evaluate(() => window.scrollTo(0, 300));
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300);
	const held = await box(tile(page, "buffer"));
	const from = await pickUp(page, "buffer");
	const to = { x: from.x + 40, y: from.y - 30 };
	await page.mouse.move(to.x, to.y, { steps: 6 });
	await expect(spot(page)).toBeVisible();
	await page.mouse.wheel(0, 200);
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(500);
	await expect
		.poll(async () =>
			Math.round((await tile(page, "buffer").boundingBox())?.y ?? 0),
		)
		.toBe(Math.round(to.y - (from.y - held.y)));
	await page.keyboard.press("Escape");
	await page.mouse.up();
});

for (const [width, text] of [
	// 3 columns (CR425-8): the other wider grid, which only the 900px kind change reached.
	[1000, 100],
	[1160, 100],
	[1280, 100],
	[1440, 100],
	[1160, 200],
	[1280, 200],
	[1440, 200],
] as const)
	test(`${width}px at ${text}% text: ${text === 100 ? "a drag lands on its drop spot, handles 44px inside their tiles" : "the phone layout: no drag, no handles, the title still picks up"}`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 1700 });
		await setTextSize(page, text);
		await seed(page);
		await openArranging(page);
		const cols = Number(await grid(page).getAttribute("data-columns"));
		if (text === 200) {
			expect(cols).toBeLessThanOrEqual(2);
			await expect(page.locator("[data-resize-handle]")).toHaveCount(0);
			await expect(page.locator("[data-drag-help]")).toHaveCount(0);
			const start = await orders(page);
			const b = await box(tile(page, "buffer"));
			await page.mouse.move(b.x + b.w / 2, b.y + b.h - 20);
			await page.mouse.down();
			await page.mouse.move(b.x + b.w / 2 + 150, b.y + 300, { steps: 10 });
			await expect(spot(page)).toHaveCount(0);
			await page.mouse.up();
			expect((await orders(page)).dom).toEqual(start.dom);
			expect(await kept(page)).toBeNull();
			const title = tile(page, "buffer").locator("[data-tile-title]");
			await title.click();
			await expect(title).toHaveAttribute("aria-pressed", "true");
			return;
		}
		expect(cols).toBe(width === 1000 ? 3 : 4);
		for (const handle of await page.locator("[data-resize-handle]").all()) {
			const h = await handle.boundingBox();
			const id = await handle.getAttribute("data-resize-handle");
			const t = await box(tile(page, id ?? ""));
			expect(h && h.width >= 44 && h.height >= 44).toBe(true);
			expect(
				h &&
					h.x >= t.x - 0.5 &&
					h.y >= t.y - 0.5 &&
					h.x + h.width <= t.x + t.w + 0.5 &&
					h.y + h.height <= t.y + t.h + 0.5,
			).toBe(true);
		}
		const held = await box(tile(page, "tax"));
		const target = await box(tile(page, "takehome"));
		const from = await pickUp(page, "tax");
		await moveOnto(page, from, held, target);
		await expect(spot(page)).toBeVisible();
		await settled(page);
		const landing = await pageBox(spot(page));
		await page.mouse.up();
		await settled(page);
		expect(await pageBox(tile(page, "tax"))).toEqual(landing);
		const { dom, seen } = await orders(page);
		expect(dom).toEqual(seen);
	});

test("phone width (390px): a mouse drag moves nothing and draws no drop spot (a finger's press and hold is #426's, in map-hold.spec.ts)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 900 });
	await seed(page);
	await openArranging(page);
	await expect(grid(page)).toHaveAttribute("data-columns", "2");
	// No mouse help line here: a mouse doesn't drag on phones.
	await expect(page.locator("[data-drag-help]")).toHaveCount(0);
	const start = await orders(page);
	const b = await box(tile(page, "buffer"));
	await page.mouse.move(b.x + b.w / 2, b.y + b.h - 20);
	await page.mouse.down();
	await page.mouse.move(b.x + 200, b.y + 300, { steps: 10 });
	await expect(spot(page)).toHaveCount(0);
	await page.mouse.up();
	expect((await orders(page)).dom).toEqual(start.dom);
	expect(await kept(page)).toBeNull();
});

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);

for (const prefix of ["", "/ms"] as const)
	test(`${prefix || "/en"}: axe finds nothing mid-drag: over the grid with the drop spot, and over Hidden tiles; light and dark`, async ({
		browser,
	}) => {
		test.setTimeout(120_000);
		const found: string[] = [];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			// Tall enough that nothing is near the window's edge, where the page scrolls mid-drag.
			await page.setViewportSize({ width: 1440, height: 1700 });
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				["petawang-theme", theme],
			);
			await seed(page);
			await openArranging(page, prefix);
			const held = await box(tile(page, "buffer"));
			const target = await box(tile(page, "networth"));
			const from = await pickUp(page, "buffer");
			await moveOnto(page, from, held, target);
			await expect(spot(page)).toBeVisible();
			await settled(page);
			await page.addScriptTag({ content: AXE });
			const run = () =>
				page.evaluate(async () => {
					const result = await (
						window as unknown as {
							axe: {
								run: (options: object) => Promise<{
									violations: {
										id: string;
										nodes: { target: unknown[] }[];
									}[];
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
							`${v.id} (${v.nodes.map((n) => JSON.stringify(n.target)).join(", ")})`,
					);
				});
			for (const v of await run()) found.push(`${theme} over the grid: ${v}`);
			const tray = await page.locator("[data-hidden-tiles]").boundingBox();
			await page.mouse.move((tray?.x ?? 0) + 40, (tray?.y ?? 0) + 20, {
				steps: 8,
			});
			await expect(page.locator("[data-hidden-tiles]")).toHaveAttribute(
				"data-drop-over",
				"",
			);
			for (const v of await run())
				found.push(`${theme} over Hidden tiles: ${v}`);
			await page.keyboard.press("Escape");
			await page.mouse.up();
			await context.close();
		}
		expect(found).toEqual([]);
	});

/** Counts what the status says from now on: each sentence is a new node (CR424-4). */
const countSaid = (page: Page) =>
	page.evaluate(() => {
		const w = window as unknown as { saidCount: number };
		w.saidCount = 0;
		const region = document.querySelector(
			'[role="status"][data-arrange-status]',
		);
		if (!region) return;
		new MutationObserver((records) => {
			for (const r of records) w.saidCount += r.addedNodes.length;
		}).observe(region, { childList: true });
	});
const said = (page: Page) =>
	page.evaluate(() => (window as unknown as { saidCount: number }).saidCount);

/** Where the drop spot is from the grid's top-left, or "none". */
const spotAt = (page: Page) =>
	page.evaluate(() => {
		const s = document.querySelector("li[data-drop-spot]");
		if (!s) return "none";
		const g = (s.parentElement as HTMLElement).getBoundingClientRect();
		const r = s.getBoundingClientRect();
		return `${Math.round(r.left - g.left)},${Math.round(r.top - g.top)}`;
	});

test("a hand's 1px tremor doesn't move the drop spot or say anything, near any row boundary (QA425-2)", async ({
	page,
}) => {
	test.setTimeout(90_000);
	await page.setViewportSize({ width: 1280, height: 2200 });
	await seed(page);
	await openArranging(page);
	await expect(grid(page)).toHaveAttribute("data-columns", "4");
	// The rows as drawn before the drag: each boundary is halfway between two row starts.
	const rows = await grid(page).evaluate((ul) => {
		const style = getComputedStyle(ul);
		const gap = Number.parseFloat(style.rowGap) || 0;
		let at = 0;
		const starts: number[] = [];
		for (const size of style.gridTemplateRows
			.split(" ")
			.map(Number.parseFloat)) {
			starts.push(at);
			at += size + gap;
		}
		return starts;
	});
	// QA's place (Net worth's top 450px down, beside Left's lower half), then each boundary.
	const tops = [450, ...rows.slice(1).map((r, i) => (rows[i] + r) / 2)];
	const t = await box(tile(page, "networth"));
	const at = { x: t.x + 16, y: t.y + t.h / 2 };
	await page.mouse.move(at.x, at.y);
	await page.mouse.down();
	await page.mouse.move(at.x, at.y + 6);
	const g = await box(grid(page));
	for (const top of tops) {
		const x = g.x + (at.x - t.x);
		const y = Math.round(g.y + top + (at.y - t.y));
		await page.mouse.move(x, y, { steps: 20 });
		await page.waitForTimeout(300);
		await countSaid(page);
		const spots = new Set<string>();
		for (let i = 0; i < 20; i++) {
			await page.mouse.move(x, y + (i % 2));
			await page.waitForTimeout(16);
			spots.add(await spotAt(page));
		}
		await page.waitForTimeout(200);
		spots.add(await spotAt(page));
		expect([...spots], `spots for a tile top ${top}px down`).toHaveLength(1);
		expect(await said(page), `said for a tile top ${top}px down`).toBe(0);
	}
	await page.keyboard.press("Escape");
	await page.mouse.up();
});

test("no page jump mid-drag after an auto-scroll: scroll anchoring is off while a tile is dragged (QA425-1)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 900, height: 900 });
	await seed(page);
	await openArranging(page);
	await expect(grid(page)).toHaveAttribute("data-columns", "3");
	// QA's steps: Net worth's bottom 10px under the window's bottom, by the wheel.
	const t0 = await box(tile(page, "networth"));
	await page.mouse.move(450, 450);
	await page.mouse.wheel(0, t0.y + t0.h - 900 + 10);
	await page.waitForTimeout(500);
	const t = await box(tile(page, "networth"));
	// Pressed on its body within 48px of the window's bottom: the page auto-scrolls a little.
	const at = { x: t.x + t.w / 2, y: t.y + t.h - 30 };
	expect(at.y).toBeGreaterThan(900 - 48);
	await page.mouse.move(at.x, at.y);
	await page.mouse.down();
	await page.mouse.move(at.x, at.y - 6);
	await page.waitForTimeout(300);
	// Then up toward the first row's first cell, in 20 steps, as a hand would.
	const g = await box(grid(page));
	const to = { x: g.x + (at.x - t.x), y: g.y + (at.y - t.y) };
	const from = { x: at.x, y: at.y - 6 };
	const ys = [await page.evaluate(() => Math.round(window.scrollY))];
	for (let i = 1; i <= 20; i++) {
		await page.mouse.move(
			from.x + ((to.x - from.x) * i) / 20,
			from.y + ((to.y - from.y) * i) / 20,
		);
		ys.push(await page.evaluate(() => Math.round(window.scrollY)));
	}
	// Auto-scroll moves the page a few pixels a frame; Chromium's scroll anchoring moved it by 200
	// to 500px in one step as the grid reflowed above what it anchored to.
	const steps = ys.slice(1).map((y, i) => Math.abs(y - ys[i]));
	expect(Math.max(...steps), ys.join(" ")).toBeLessThan(60);
	await page.keyboard.press("Escape");
	await page.mouse.up();
});

test("auto-scroll: down near the window's bottom; up just under Hidden tiles while it's stuck to the top; never while over Hidden tiles (QA425-3, QA425-5)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 700 });
	await seed(page);
	await openArranging(page);
	const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
	// Down: Take-home held, the pointer 10px over the window's bottom.
	await tile(page, "takehome").evaluate((li) =>
		li.scrollIntoView({ block: "center" }),
	);
	await page.waitForTimeout(200);
	const top = await scrollY();
	const from = await pickUp(page, "takehome");
	await page.mouse.move(from.x, 690, { steps: 8 });
	await page.waitForTimeout(500);
	expect(await scrollY()).toBeGreaterThan(top + 100);
	await page.keyboard.press("Escape");
	await page.mouse.up();
	// Up: from the bottom of the page, Tax relief dragged up to just under the stuck Hidden tiles.
	await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
	await page.waitForTimeout(200);
	const bottom = await scrollY();
	// Pressed on its body, near its top (the bottom of the page is at the window's bottom edge).
	const taxBox = await box(tile(page, "tax"));
	const tax = { x: taxBox.x + taxBox.w / 2, y: taxBox.y + 70 };
	await page.mouse.move(tax.x, tax.y);
	await page.mouse.down();
	await page.mouse.move(tax.x, tax.y - 20, { steps: 4 });
	const tray = page.locator("[data-hidden-tiles]");
	await expect(tray).toHaveCSS("position", "sticky");
	const trayBox = await tray.boundingBox();
	// Stuck at the top, it covers the window's top edge zone.
	expect((trayBox?.y ?? 0) + (trayBox?.height ?? 0)).toBeGreaterThan(48);
	// Over Hidden tiles: it would be hidden there, and the page stays still.
	await page.mouse.move(tax.x, (trayBox?.y ?? 0) + (trayBox?.height ?? 0) / 2, {
		steps: 8,
	});
	await expect(tray).toHaveAttribute("data-drop-over", "");
	const over = await scrollY();
	await page.waitForTimeout(500);
	expect(await scrollY()).toBe(over);
	// Just under it: the page scrolls up.
	const overBox = await tray.boundingBox();
	await page.mouse.move(
		tax.x,
		(overBox?.y ?? 0) + (overBox?.height ?? 0) + 16,
		{ steps: 3 },
	);
	await expect(tray).not.toHaveAttribute("data-drop-over", "");
	await expect.poll(scrollY, { timeout: 3000 }).toBeLessThan(bottom - 200);
	await page.keyboard.press("Escape");
	await page.mouse.up();
	expect(await kept(page)).toBeNull();
});

test("only the main mouse button drags: a right-button drag moves nothing and says nothing (QA425-5)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1400 });
	await seed(page);
	await openArranging(page);
	const start = await orders(page);
	const b = await box(tile(page, "buffer"));
	await page.mouse.move(b.x + b.w / 2, b.y + b.h - 24);
	await page.mouse.down({ button: "right" });
	await page.mouse.move(b.x + 300, b.y + 300, { steps: 10 });
	await expect(spot(page)).toHaveCount(0);
	await page.mouse.up({ button: "right" });
	await page.keyboard.press("Escape");
	expect((await orders(page)).dom).toEqual(start.dom);
	expect(await kept(page)).toBeNull();
	await expect(status(page)).toHaveText("");
});

test("a wheel scroll while the corner is held changes the size without another mouse move (QA425-4)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 800 });
	await seed(page);
	await openArranging(page);
	await tile(page, "takehome").evaluate((li) =>
		li.scrollIntoView({ block: "center" }),
	);
	await page.waitForTimeout(200);
	const handle = page.locator('[data-resize-handle="takehome"]');
	const h = await handle.boundingBox();
	const at = { x: (h?.x ?? 0) + 22, y: (h?.y ?? 0) + 22 };
	await page.mouse.move(at.x, at.y);
	await page.mouse.down();
	await page.mouse.move(at.x + 12, at.y + 12, { steps: 3 });
	await expect(status(page)).toHaveText(
		`Changing the size of ${WORDS[""].takehome}. Let go to keep it, or press Escape to put it back.`,
	);
	// Take-home is Wide (2x1); a row and a bit more down, by the wheel alone, makes it Large.
	await page.mouse.wheel(0, 320);
	await expect(status(page)).toContainText(WORDS[""].large);
	await page.mouse.up();
	const saved = JSON.parse((await kept(page)) ?? "null");
	expect(
		saved?.desktop.order.find((i: { id: string }) => i.id === "takehome"),
	).toEqual({ id: "takehome", w: 2, h: 2 });
});
