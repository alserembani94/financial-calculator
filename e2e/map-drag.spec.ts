// Dragging Your map's tiles with a mouse on wider grids (#425, spec #415), for what only a real
// browser can check: the tile under the pointer and landing where "Drops here" shows, the page
// scrolling under a drag, Hidden tiles in view, a real click after a drag, tiles sliding or not, and
// axe on what's drawn mid-drag.
//
// What a drag does, says and keeps, and everything that stops one (Escape, the window, another tab,
// the browser taking the pointer, a narrower grid, another button), is checked in src/map
// (MapScreen.drag.test.tsx). A finger's press and hold is map-hold.spec.ts (#426).

import type { Page } from "@playwright/test";
import { axeViolations } from "./axe";
import { expect, test } from "./fixtures";
import { grid, orders, SOME, seedTiles, tile } from "./map";
import {
	box,
	centre,
	gridBox,
	kept,
	openArranging,
	scrollY,
	settled,
	sliding,
	spot,
	status,
	title,
	tray,
} from "./map-arranging";

/** Presses on a tile's body, clear of its title and ⋯. Gives where the pointer is. */
async function pickUp(page: Page, id: string) {
	const b = await box(tile(page, id));
	const at = { x: b.x + b.w / 2, y: b.y + b.h - 24 };
	// Well inside the window: near its edges the page scrolls while dragging.
	expect(at.y, `${id} is in view`).toBeLessThan(
		(page.viewportSize()?.height ?? 0) - 60,
	);
	await page.mouse.move(at.x, at.y);
	await page.mouse.down();
	return at;
}

/** Drags a tile, still held, until its top-left corner is on `onto`'s. Gives where that is. */
async function dragOnto(page: Page, id: string, onto: string) {
	const held = await box(tile(page, id));
	const target = await box(tile(page, onto));
	const from = await pickUp(page, id);
	await page.mouse.move(
		from.x + (target.x - held.x),
		from.y + (target.y - held.y),
		{ steps: 12 },
	);
	await expect(spot(page)).toBeVisible();
	return target;
}

for (const [width, columns] of [
	[1000, 3],
	[1440, 4],
] as const)
	test(`${columns} columns: a dragged tile follows the pointer and lands where "Drops here" shows, with focus on it`, {
		tag: "@safari",
	}, async ({ page }) => {
		await page.setViewportSize({ width, height: 1700 });
		await seedTiles(page, { lines: SOME });
		await openArranging(page);
		await expect(grid(page)).toHaveAttribute("data-columns", `${columns}`);
		const before = await orders(page);
		const target = await dragOnto(page, "tax", "takehome");
		await expect(spot(page)).toHaveText("Drops here");
		await settled(page);
		// Under the pointer, where it was held.
		const under = await tile(page, "tax").boundingBox();
		expect(Math.abs((under?.x ?? 0) - target.x)).toBeLessThan(2);
		expect(Math.abs((under?.y ?? 0) - target.y)).toBeLessThan(2);
		const landing = await gridBox(spot(page));
		await page.mouse.up();
		await expect(spot(page)).toHaveCount(0);
		await settled(page);
		expect(await gridBox(tile(page, "tax"))).toEqual(landing);
		await expect(title(page, "tax")).toBeFocused();
		const { dom, seen } = await orders(page);
		expect(dom).not.toEqual(before.dom);
		expect(dom).toEqual(seen);
		expect(await kept(page)).not.toBeNull();
	});

test("a drag that ends on the title it began on doesn't pick the tile up for the keyboard", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1400 });
	await seedTiles(page, { lines: SOME });
	await openArranging(page);
	const t = await box(title(page, "buffer"));
	const at = { x: t.x + 20, y: t.y + t.h / 2 };
	await page.mouse.move(at.x, at.y);
	await page.mouse.down();
	await page.mouse.move(at.x + 12, at.y + 4, { steps: 4 });
	await page.mouse.move(at.x, at.y, { steps: 4 });
	// The browser makes a click of this.
	await page.mouse.up();
	await expect(status(page)).toContainText("Safety buffer put down.");
	await expect(title(page, "buffer")).toHaveAttribute("aria-pressed", "false");
});

test("a tile's corner drags it to its next size, also when the wheel does the moving", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 800 });
	await seedTiles(page, { lines: SOME });
	await openArranging(page);
	await centre(tile(page, "takehome"));
	const handle = page.locator('[data-resize-handle="takehome"]');
	const size = async () =>
		(await kept(page))?.desktop.order.find((i) => i.id === "takehome");
	const hold = async () => {
		await settled(page);
		const h = await box(handle);
		const at = { x: h.x + h.w / 2, y: h.y + h.h / 2 };
		await page.mouse.move(at.x, at.y);
		await page.mouse.down();
		return at;
	};
	const wide = await box(tile(page, "takehome"));
	// Two columns wide: most of a column narrower makes it one.
	const at = await hold();
	await page.mouse.move(at.x - wide.w * 0.4, at.y, { steps: 8 });
	await page.mouse.up();
	await settled(page);
	expect(await size()).toEqual({ id: "takehome", w: 1, h: 1 });
	expect((await box(tile(page, "takehome"))).w).toBeLessThan(wide.w / 2 + 2);
	// Held still while the page scrolls a row and a bit under it: two rows tall.
	const again = await hold();
	await page.mouse.move(again.x + 12, again.y + 12, { steps: 3 });
	await expect(status(page)).toContainText("Changing the size of Take-home.");
	const y = await scrollY(page);
	await page.mouse.wheel(0, 320);
	await expect.poll(() => scrollY(page)).toBeGreaterThan(y + 200);
	await page.mouse.up();
	await expect.poll(async () => (await size())?.h).toBe(2);
});

test("Hidden tiles stays in view during a drag, takes a tile without moving the grid, and gives it back where it's let go", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 700 });
	await seedTiles(page, { lines: SOME });
	await openArranging(page);
	await expect(tray(page)).toHaveCSS("position", "static");
	await centre(tile(page, "networth"));
	await expect(tray(page)).not.toBeInViewport();
	const from = await pickUp(page, "networth");
	await page.mouse.move(from.x + 10, from.y + 10, { steps: 3 });
	await expect(tray(page)).toHaveCSS("position", "sticky");
	await expect(tray(page)).toBeInViewport();
	const stuck = await box(tray(page));
	await page.mouse.move(stuck.x + 40, stuck.y + stuck.h / 2, { steps: 12 });
	await expect(tray(page)).toHaveAttribute("data-drop-over", "");
	// The tile shows there, not under it, and no row is added: only the edge goes from 1px to 2px.
	await expect(tile(page, "networth")).toBeHidden();
	await expect(tray(page).locator("[data-hidden-ghost]")).toHaveText(
		"Net worth",
	);
	expect((await box(tray(page))).h - stuck.h).toBeLessThanOrEqual(2);
	await page.mouse.up();
	await expect(tile(page, "networth")).toHaveCount(0);
	await expect(
		tray(page).getByRole("button", { name: "Add back Net worth" }),
	).toBeFocused();

	// Out again, held by its chip, onto EPF's place.
	await page.setViewportSize({ width: 1440, height: 1400 });
	await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
	await settled(page);
	const chip = await box(page.locator('[data-hidden-chip="networth"]'));
	const target = await box(tile(page, "retire"));
	await page.mouse.move(chip.x + 30, chip.y + chip.h / 2);
	await page.mouse.down();
	await page.mouse.move(target.x + 24, target.y + 24, { steps: 14 });
	await expect(spot(page)).toBeVisible();
	await expect(tray(page)).toHaveCSS("position", "sticky");
	await settled(page);
	const landing = await gridBox(spot(page));
	await page.mouse.up();
	await expect(tile(page, "networth")).toHaveCount(1);
	await settled(page);
	expect(await gridBox(tile(page, "networth"))).toEqual(landing);
	await expect(title(page, "networth")).toBeFocused();
	const { dom, seen } = await orders(page);
	expect(dom).toEqual(seen);
});

for (const motion of ["the device's reduced motion", "Less motion"] as const)
	test(`tiles slide out of a drag's way, but not with ${motion}`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1400 });
		await seedTiles(page, { lines: SOME });
		if (motion === "Less motion")
			await page.addInitScript(() =>
				localStorage.setItem("petawang-motion", "reduced"),
			);
		else await page.emulateMedia({ reducedMotion: "reduce" });
		await openArranging(page);
		/** The most tiles seen sliding at once as one is dragged down over the others, and let go. */
		const seenSliding = async (id: string, onto: string) => {
			const held = await box(tile(page, id));
			const target = await box(tile(page, onto));
			const from = await pickUp(page, id);
			let most = 0;
			for (let i = 1; i <= 12; i++) {
				await page.mouse.move(
					from.x + ((target.x - held.x) * i) / 12,
					from.y + ((target.y - held.y) * i) / 12,
				);
				most = Math.max(most, await sliding(page));
			}
			await expect(spot(page)).toBeVisible();
			await page.mouse.up();
			return Math.max(most, await sliding(page));
		};
		expect(await seenSliding("buffer", "networth")).toBe(0);
		// The same with full motion, so the check above can fail.
		await page.evaluate(() => {
			localStorage.setItem("petawang-motion", "full");
			document.documentElement.setAttribute("data-motion", "full");
		});
		await settled(page);
		expect(await seenSliding("takehome", "owe")).toBeGreaterThan(0);
	});

test("a tile dragged into the margin beside the page is still seen there", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1920, height: 1080 });
	await seedTiles(page, { lines: SOME });
	await openArranging(page);
	const column = await page
		.locator("main")
		.evaluate((main) => main.getBoundingClientRect().right);
	// The page is narrower than the window here, so there's a margin to drag into.
	expect(column).toBeLessThan(1920 - 200);
	await centre(tile(page, "tax"));
	const from = await pickUp(page, "tax");
	await page.mouse.move(from.x + 40, from.y, { steps: 4 });
	await page.mouse.move(1880, from.y, { steps: 12 });
	await expect(spot(page)).toBeVisible();
	const seen = await tile(page, "tax").evaluate((li, column) => {
		const r = li.getBoundingClientRect();
		const x = Math.min(r.right - 10, innerWidth - 10);
		return {
			past: x > column,
			hit: li.contains(document.elementFromPoint(x, r.top + r.height / 2)),
		};
	}, column);
	expect(seen).toEqual({ past: true, hit: true });
	await page.keyboard.press("Escape");
	await page.mouse.up();
});

test("the tile stays under the pointer when the wheel scrolls the page", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1100 });
	await seedTiles(page, { lines: SOME });
	await openArranging(page);
	await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }));
	await expect.poll(() => scrollY(page)).toBe(300);
	const held = await box(tile(page, "buffer"));
	const from = await pickUp(page, "buffer");
	await page.mouse.move(from.x + 40, from.y - 30, { steps: 6 });
	await expect(spot(page)).toBeVisible();
	await page.mouse.wheel(0, 200);
	await expect.poll(() => scrollY(page)).toBe(500);
	await expect
		.poll(async () =>
			Math.round((await tile(page, "buffer").boundingBox())?.y ?? 0),
		)
		.toBe(held.y - 30);
	await page.keyboard.press("Escape");
	await page.mouse.up();
});

test("a hand's 1px tremor doesn't move the drop spot or say anything, at any boundary between rows", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 2200 });
	await seedTiles(page, { lines: SOME });
	await openArranging(page);
	await expect(grid(page)).toHaveAttribute("data-columns", "4");
	// The rows as drawn before the drag: each boundary is halfway between two rows' starts.
	const rows = await grid(page).evaluate((ul) => {
		const style = getComputedStyle(ul);
		const gap = Number.parseFloat(style.rowGap) || 0;
		let at = 0;
		return style.gridTemplateRows.split(" ").map((size) => {
			const start = at;
			at += Number.parseFloat(size) + gap;
			return start;
		});
	});
	expect(rows.length).toBeGreaterThan(2);
	const tops = [
		// Where it was found to flicker: beside the lower half of Left after commitments (#425).
		450,
		...rows.slice(1).map((r, i) => (rows[i] + r) / 2),
	];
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
		await settled(page);
		// Everything drawn or said from here on, frame by frame: each sentence is a new node.
		await page.evaluate(() => {
			const w = window as unknown as {
				tremor: { said: number; spots: Set<string>; stop: () => void };
			};
			const region = document.querySelector("[data-arrange-status]") as Node;
			const watch = new MutationObserver((records) => {
				for (const r of records) w.tremor.said += r.addedNodes.length;
			});
			watch.observe(region, { childList: true });
			let frame = 0;
			const look = () => {
				const s = document.querySelector("li[data-drop-spot]");
				const g = s?.parentElement?.getBoundingClientRect();
				const r = s?.getBoundingClientRect();
				w.tremor.spots.add(
					r && g
						? `${Math.round(r.left - g.left)},${Math.round(r.top - g.top)}`
						: "none",
				);
				frame = requestAnimationFrame(look);
			};
			w.tremor = {
				said: 0,
				spots: new Set(),
				stop: () => {
					cancelAnimationFrame(frame);
					watch.disconnect();
				},
			};
			look();
		});
		for (let i = 0; i < 20; i++) {
			await page.mouse.move(x, y + (i % 2));
			await page.waitForTimeout(16);
		}
		await settled(page);
		const { said, spots } = await page.evaluate(() => {
			const { tremor } = window as unknown as {
				tremor: { said: number; spots: Set<string>; stop: () => void };
			};
			tremor.stop();
			return { said: tremor.said, spots: [...tremor.spots] };
		});
		expect(spots, `with the tile's top ${top}px down`).toHaveLength(1);
		expect(spots).not.toContain("none");
		expect(said, `with the tile's top ${top}px down`).toBe(0);
	}
	await page.keyboard.press("Escape");
	await page.mouse.up();
});

test("the page doesn't jump mid-drag as the grid changes above it", async ({
	page,
}) => {
	await page.setViewportSize({ width: 900, height: 900 });
	await seedTiles(page, { lines: SOME });
	await openArranging(page);
	await expect(grid(page)).toHaveAttribute("data-columns", "3");
	// Net worth's bottom 10px under the window's bottom, by the wheel, as it was found (#425).
	const t0 = await box(tile(page, "networth"));
	const by = t0.y + t0.h - 900 + 10;
	const y0 = await scrollY(page);
	await page.mouse.move(450, 450);
	await page.mouse.wheel(0, by);
	await expect.poll(() => scrollY(page)).toBe(y0 + by);
	const t = await box(tile(page, "networth"));
	// Pressed within 48px of the window's bottom: the page scrolls a little by itself.
	const at = { x: t.x + t.w / 2, y: t.y + t.h - 30 };
	expect(at.y).toBeGreaterThan(900 - 48);
	await page.mouse.move(at.x, at.y);
	await page.mouse.down();
	await page.mouse.move(at.x, at.y - 6);
	await expect.poll(() => scrollY(page)).toBeGreaterThan(y0 + by);
	// Then up to the first place in the grid, in 20 steps, as a hand would.
	const g = await box(grid(page));
	const to = { x: g.x + (at.x - t.x), y: g.y + (at.y - t.y) };
	const ys = [await scrollY(page)];
	for (let i = 1; i <= 20; i++) {
		await page.mouse.move(
			at.x + ((to.x - at.x) * i) / 20,
			at.y - 6 + ((to.y - at.y + 6) * i) / 20,
		);
		ys.push(await scrollY(page));
	}
	// A few pixels a frame. Chromium's scroll anchoring moved it 200 to 500px in one step.
	const steps = ys.slice(1).map((y, i) => Math.abs(y - ys[i]));
	expect(Math.max(...steps), ys.join(" ")).toBeLessThan(60);
	await page.keyboard.press("Escape");
	await page.mouse.up();
});

test("a drag near the window's bottom scrolls the page down, and just under Hidden tiles up, but not over it", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 700 });
	await seedTiles(page, { lines: SOME });
	await openArranging(page);
	await centre(tile(page, "takehome"));
	const top = await scrollY(page);
	const from = await pickUp(page, "takehome");
	await page.mouse.move(from.x, 690, { steps: 8 });
	await expect.poll(() => scrollY(page)).toBeGreaterThan(top + 100);
	await page.keyboard.press("Escape");
	await page.mouse.up();

	// From the bottom of the page, Tax relief held near its top.
	await page.evaluate(() =>
		window.scrollTo({
			top: document.body.scrollHeight,
			behavior: "instant",
		}),
	);
	await settled(page);
	const bottom = await scrollY(page);
	const b = await box(tile(page, "tax"));
	const tax = { x: b.x + b.w / 2, y: b.y + 70 };
	await page.mouse.move(tax.x, tax.y);
	await page.mouse.down();
	await page.mouse.move(tax.x, tax.y - 20, { steps: 4 });
	await expect(tray(page)).toHaveCSS("position", "sticky");
	const stuck = await box(tray(page));
	// It covers the strip at the window's top where the page would scroll.
	expect(stuck.y + stuck.h).toBeGreaterThan(48);
	await page.mouse.move(tax.x, stuck.y + stuck.h / 2, { steps: 8 });
	await expect(tray(page)).toHaveAttribute("data-drop-over", "");
	const over = await scrollY(page);
	await page.waitForTimeout(500);
	expect(await scrollY(page)).toBe(over);
	await page.mouse.move(tax.x, stuck.y + stuck.h + 16, { steps: 3 });
	await expect(tray(page)).not.toHaveAttribute("data-drop-over", "");
	await expect.poll(() => scrollY(page)).toBeLessThan(bottom - 200);
	await page.keyboard.press("Escape");
	await page.mouse.up();
});

test("axe finds nothing mid-drag, over the grid and over Hidden tiles, in light and dark", async ({
	browser,
}) => {
	for (const theme of ["light", "dark"] as const) {
		const context = await browser.newContext({ bypassCSP: true });
		const page = await context.newPage();
		// Tall enough that nothing is near the window's edge, where the page scrolls mid-drag.
		await page.setViewportSize({ width: 1440, height: 1700 });
		await seedTiles(page, { lines: SOME, theme });
		await openArranging(page);
		await dragOnto(page, "buffer", "networth");
		await settled(page);
		expect(await axeViolations(page), `${theme}, over the grid`).toEqual([]);
		const t = await box(tray(page));
		await page.mouse.move(t.x + 40, t.y + 20, { steps: 8 });
		await expect(tray(page)).toHaveAttribute("data-drop-over", "");
		expect(await axeViolations(page), `${theme}, over Hidden tiles`).toEqual(
			[],
		);
		await context.close();
	}
});
