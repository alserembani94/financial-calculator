// Pressing and holding Your map's tiles to drag them with a finger (#426, spec #415), in a touch
// browser: Chromium's touch emulation, fed touches through the DevTools protocol, so the browser's
// own scrolling and pointer events run as on a phone. For what only that can check: a hold moves the
// tile and a swipe the page, the grid doesn't jump under the finger, Hidden tiles leaves room for the
// grid, the page scrolls near the window's edges, and it never runs off sideways.
//
// What a hold does, says and keeps, and everything that stops one, is checked in src/map
// (MapScreen.hold.test.tsx). A real phone was tried by hand (#426).

import type { CDPSession, Page } from "@playwright/test";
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
	spot,
	status,
	title,
	tray,
} from "./map-arranging";
import { setTextSize } from "./page";

const TOUCH = { hasTouch: true, isMobile: true };
const PHONE = { ...TOUCH, viewport: { width: 390, height: 844 } };

/** Net worth and Tax relief hidden, in both layouts: two chips in Hidden tiles. */
const TWO_HIDDEN = {
	version: 1,
	desktop: {
		order: [
			{ id: "left", w: 2, h: 2 },
			{ id: "takehome", w: 2, h: 1 },
			{ id: "buffer", w: 1, h: 1 },
			{ id: "retire", w: 2, h: 1 },
			{ id: "owe", w: 1, h: 1 },
		],
		hidden: ["networth", "tax"],
	},
	phone: {
		order: [
			{ id: "left", w: 2, h: 2 },
			{ id: "takehome", w: 2, h: 1 },
			{ id: "buffer", w: 1, h: 1 },
			{ id: "retire", w: 1, h: 1 },
			{ id: "owe", w: 1, h: 1 },
		],
		hidden: ["networth", "tax"],
	},
};

/** One finger, through the DevTools protocol: the browser scrolls and makes pointer events from it. */
class Finger {
	private at = { x: 0, y: 0 };
	private constructor(private cdp: CDPSession) {}
	static async on(page: Page) {
		return new Finger(await page.context().newCDPSession(page));
	}
	private send(
		type: "touchStart" | "touchMove" | "touchEnd",
		points: { x: number; y: number }[],
	) {
		return this.cdp.send("Input.dispatchTouchEvent", {
			type,
			touchPoints: points.map((p) => ({ ...p, radiusX: 8, radiusY: 8 })),
		});
	}
	async down(x: number, y: number) {
		this.at = { x, y };
		await this.send("touchStart", [this.at]);
	}
	/** Moves in steps of about 16ms, as a finger's touchmoves come. */
	async move(x: number, y: number, steps = 12) {
		const from = this.at;
		for (let i = 1; i <= steps; i++) {
			this.at = {
				x: from.x + ((x - from.x) * i) / steps,
				y: from.y + ((y - from.y) * i) / steps,
			};
			await this.send("touchMove", [this.at]);
			await new Promise((done) => setTimeout(done, 16));
		}
	}
	async up() {
		await this.send("touchEnd", []);
	}
}

/** Puts a finger down and keeps it still until the page says it has picked something up. */
async function hold(page: Page, finger: Finger, at: { x: number; y: number }) {
	await finger.down(at.x, at.y);
	await expect(page.locator("html")).toHaveAttribute("data-tile-drag", "");
}

/** A point on a tile's body, clear of its title and ⋯, with the tile in the middle of the window. */
async function bodyOf(page: Page, id: string) {
	await centre(tile(page, id));
	const b = await box(tile(page, id));
	return { x: b.x + 24, y: b.y + Math.min(b.h - 80, 110) };
}

/** Whether a point across the window is on the tile as it's drawn now. */
const isOn = (page: Page, id: string, at: { x: number; y: number }) =>
	tile(page, id).evaluate((li, at) => {
		const r = li.getBoundingClientRect();
		return (
			at.x >= r.left && at.x <= r.right && at.y >= r.top && at.y <= r.bottom
		);
	}, at);

test.describe("a phone (390px)", () => {
	test.use(PHONE);

	test("a tile held still is picked up; the finger moves it and not the page, and it lands where it's let go, with focus on it", async ({
		page,
	}) => {
		await seedTiles(page, { lines: SOME });
		await openArranging(page);
		await expect(
			page.getByText("On a touch screen: press and hold a tile"),
		).toBeVisible();
		const finger = await Finger.on(page);
		const at = await bodyOf(page, "owe");
		const start = await gridBox(tile(page, "owe"));
		const target = await gridBox(tile(page, "networth"));
		const before = await orders(page);
		const y = await scrollY(page);
		await hold(page, finger, at);
		await expect(status(page)).toContainText("What you owe picked up.");
		const to = {
			x: at.x + (target.x - start.x),
			y: at.y + (target.y - start.y),
		};
		await finger.move(to.x, to.y);
		await settled(page);
		expect(await scrollY(page)).toBe(y);
		expect(await isOn(page, "owe", to)).toBe(true);
		const landing = await gridBox(spot(page));
		await finger.up();
		await expect(spot(page)).toHaveCount(0);
		await settled(page);
		expect(await gridBox(tile(page, "owe"))).toEqual(landing);
		await expect(title(page, "owe")).toBeFocused();
		const { dom, seen } = await orders(page);
		expect(dom).not.toEqual(before.dom);
		expect(dom).toEqual(seen);
	});

	test("Hidden tiles comes into view to take a held tile, and stays out of the way of one held out of it", async ({
		page,
	}) => {
		await seedTiles(page, { lines: SOME });
		await openArranging(page);
		const finger = await Finger.on(page);
		const at = await bodyOf(page, "tax");
		await expect(tray(page)).not.toBeInViewport();
		await hold(page, finger, at);
		await expect(tray(page)).toBeInViewport();
		await expect(tray(page)).toHaveCSS("position", "sticky");
		const t = await box(tray(page));
		await finger.move(t.x + 40, t.y + 20);
		await expect(tray(page)).toHaveAttribute("data-drop-over", "");
		await finger.up();
		await expect(tile(page, "tax")).toHaveCount(0);
		await expect(
			page.getByRole("button", { name: "Add back Tax relief this year" }),
		).toBeFocused();
		const chip = page.locator('[data-hidden-chip="tax"]');
		await chip.scrollIntoViewIfNeeded();
		const c = await box(chip);
		await hold(page, finger, { x: c.x + 20, y: c.y + c.h / 2 });
		// Stuck to the top, it would cover the grid the tile is going to.
		await expect(tray(page)).toHaveCSS("position", "static");
		const target = await box(tile(page, "takehome"));
		await finger.move(target.x + 30, target.y + 30);
		await expect(spot(page)).toBeVisible();
		await finger.up();
		await expect(title(page, "tax")).toBeFocused();
		expect(await kept(page)).toMatchObject({ phone: { hidden: [] } });
	});

	test("a swipe on a tile scrolls the page and picks nothing up, also when it starts slowly", async ({
		page,
	}) => {
		await seedTiles(page, { lines: SOME });
		await openArranging(page);
		const finger = await Finger.on(page);
		for (const wait of [0, 300]) {
			const at = await bodyOf(page, "buffer");
			const y = await scrollY(page);
			await finger.down(at.x, at.y);
			await page.waitForTimeout(wait);
			await finger.move(at.x, at.y - 200, 10);
			// Past the half second a hold takes, with the finger still down.
			await page.waitForTimeout(600);
			await expect(status(page)).toHaveText("");
			await finger.up();
			expect(await scrollY(page), `after ${wait}ms`).toBeGreaterThan(y + 80);
		}
		expect(await kept(page)).toBeNull();
	});

	test("a tap on a title picks its tile up for the keyboard; a hold let go doesn't", async ({
		page,
	}) => {
		await seedTiles(page, { lines: SOME });
		await openArranging(page);
		const finger = await Finger.on(page);
		await centre(title(page, "buffer"));
		const t = await box(title(page, "buffer"));
		await hold(page, finger, { x: t.x + 20, y: t.y + t.h / 2 });
		await finger.up();
		await expect(status(page)).toContainText("Safety buffer put down.");
		// Past any click the browser makes of it.
		await page.waitForTimeout(400);
		await expect(title(page, "buffer")).toHaveAttribute(
			"aria-pressed",
			"false",
		);
		await title(page, "buffer").tap();
		await expect(title(page, "buffer")).toHaveAttribute("aria-pressed", "true");
	});

	test("a tile held near the window's bottom scrolls the page down, and just under Hidden tiles up, and stays under the finger", async ({
		page,
	}) => {
		await seedTiles(page, { lines: SOME });
		await openArranging(page);
		const finger = await Finger.on(page);
		const at = await bodyOf(page, "takehome");
		await hold(page, finger, at);
		const y = await scrollY(page);
		await finger.move(at.x, 844 - 12);
		await expect.poll(() => scrollY(page)).toBeGreaterThan(y + 100);
		const t = await box(tray(page));
		expect(t.y).toBeLessThan(40);
		const under = { x: at.x, y: t.y + t.h + 12 };
		await finger.move(under.x, under.y);
		const down = await scrollY(page);
		await expect.poll(() => scrollY(page)).toBeLessThan(down - 100);
		expect(await isOn(page, "takehome", under)).toBe(true);
		await finger.up();
	});

	test("the grid doesn't jump when the browser takes the finger and Hidden tiles lists its tiles again", async ({
		page,
	}) => {
		await seedTiles(page, { lines: SOME, layout: TWO_HIDDEN });
		await openArranging(page);
		const finger = await Finger.on(page);
		const at = await bodyOf(page, "buffer");
		const before = await box(tile(page, "takehome"));
		await hold(page, finger, at);
		await expect(page.locator("[data-hidden-chip]")).toHaveCount(0);
		await finger.move(at.x + 20, at.y + 20, 4);
		await settled(page);
		await page.evaluate(() =>
			window.dispatchEvent(new PointerEvent("pointercancel")),
		);
		await expect(page.locator("[data-hidden-chip]")).toHaveCount(2);
		await settled(page);
		const after = await box(tile(page, "takehome"));
		expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);
		await finger.up();
	});

	test("axe finds nothing while a tile is held, in light and dark", async ({
		browser,
	}) => {
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true, ...PHONE });
			const page = await context.newPage();
			await seedTiles(page, { lines: SOME, theme });
			await openArranging(page);
			const finger = await Finger.on(page);
			const at = await bodyOf(page, "owe");
			await hold(page, finger, at);
			await finger.move(at.x + 20, at.y - 80, 6);
			await settled(page);
			await expect(spot(page)).toBeVisible();
			expect(await axeViolations(page), theme).toEqual([]);
			await context.close();
		}
	});
});

// Malay at 200% text is where Hidden tiles is tallest, and the tablet has the desktop's layout.
for (const [prefix, width, height, text] of [
	["", 390, 844, 100],
	["/ms", 320, 568, 200],
	["/ms", 1024, 768, 100],
	["/ms", 1024, 768, 200],
] as const)
	test.describe(`${prefix || "/en"}: ${width}x${height} at ${text}% text`, () => {
		test.use({ ...TOUCH, viewport: { width, height } });
		test("a hold moves nothing under the finger, leaves most of the window to the grid, and lands where it shows", async ({
			page,
		}) => {
			await seedTiles(page, { lines: SOME, layout: TWO_HIDDEN });
			await setTextSize(page, text);
			await openArranging(page, prefix);
			const finger = await Finger.on(page);
			const at = await bodyOf(page, "buffer");
			const before = await box(tile(page, "takehome"));
			await hold(page, finger, at);
			await settled(page);
			const after = await box(tile(page, "takehome"));
			expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);
			const t = await box(tray(page));
			expect(t.h).toBeLessThanOrEqual(height * 0.4);
			// A tall tile is shown smaller around the finger, so the grid around it stays in sight.
			const held = await tile(page, "buffer").boundingBox();
			expect(held?.height).toBeLessThanOrEqual(height * 0.4 + 1);
			// Up to Take-home's place, above it at every number of columns.
			const start = await gridBox(tile(page, "buffer"));
			const target = await gridBox(tile(page, "takehome"));
			await finger.move(
				at.x + (target.x - start.x),
				Math.max(at.y + (target.y - start.y), t.y + t.h + 60),
			);
			await settled(page);
			const landing = await gridBox(spot(page));
			await finger.up();
			await expect(spot(page)).toHaveCount(0);
			await settled(page);
			expect(await gridBox(tile(page, "buffer"))).toEqual(landing);
		});
	});

// A held tile past the window's right edge widened the page, and a phone's browser widened its
// layout to match: the page jumped about 110px and the bottom edge stopped scrolling (#426).
// Safety buffer taken 200px right makes the tile there slide across, which counted as running off.
for (const [width, height, text, id, dx] of [
	[390, 844, 100, "takehome", 80],
	[390, 844, 100, "buffer", 200],
	[320, 568, 200, "buffer", 80],
] as const)
	test.describe(`${width}px at ${text}% text, ${id} held ${dx}px to the right`, () => {
		test.use({ ...TOUCH, viewport: { width, height } });
		test("the page never runs off sideways, still scrolls at the bottom edge, and doesn't jump when the tile is let go", async ({
			page,
		}) => {
			await seedTiles(page, { lines: SOME });
			await setTextSize(page, text);
			await openArranging(page);
			const finger = await Finger.on(page);
			const at = await bodyOf(page, id);
			// Every frame from here: the most the page ran off, and the widest its layout was.
			await page.evaluate(() => {
				const seen = { over: 0, width: 0 };
				(window as unknown as { seen: typeof seen }).seen = seen;
				const look = () => {
					seen.over = Math.max(
						seen.over,
						document.documentElement.scrollWidth - window.innerWidth,
					);
					seen.width = Math.max(seen.width, window.innerWidth);
					requestAnimationFrame(look);
				};
				requestAnimationFrame(look);
			});
			const seen = () =>
				page.evaluate(
					() =>
						(window as unknown as { seen: { over: number; width: number } })
							.seen,
				);
			await hold(page, finger, at);
			const right = { x: at.x + dx, y: at.y + 40 };
			await finger.move(right.x, right.y, 6);
			await settled(page);
			expect(await seen()).toEqual({ over: 0, width });
			const held = await tile(page, id).boundingBox();
			expect((held?.x ?? 0) + (held?.width ?? 0)).toBeLessThanOrEqual(
				width + 0.5,
			);
			expect(await isOn(page, id, right)).toBe(true);
			const y = await scrollY(page);
			await finger.move(right.x, height - 12, 10);
			await expect.poll(() => scrollY(page)).toBeGreaterThan(y + 100);
			// Back to the middle, far right, and let go.
			await finger.move(width - 4, height / 2, 10);
			await settled(page);
			const top = (await box(grid(page))).y;
			await finger.up();
			await expect(spot(page)).toHaveCount(0);
			await settled(page);
			expect(await seen()).toEqual({ over: 0, width });
			expect(Math.abs((await box(grid(page))).y - top)).toBeLessThanOrEqual(1);
		});
	});

test.describe("/ms: a small phone (320px) at 200% text", () => {
	test.use({ ...TOUCH, viewport: { width: 320, height: 568 } });
	test("a tile held in the middle of the screen doesn't scroll the page: Hidden tiles keeps to one line above it", async ({
		page,
	}) => {
		await seedTiles(page, { lines: SOME });
		await setTextSize(page, 200);
		await openArranging(page, "/ms");
		const finger = await Finger.on(page);
		await centre(tile(page, "owe"));
		const b = await box(tile(page, "owe"));
		const at = { x: b.x + 24, y: 568 / 2 };
		expect(at.y).toBeGreaterThan(b.y + 80);
		expect(at.y).toBeLessThan(b.y + b.h - 20);
		await hold(page, finger, at);
		await settled(page);
		const t = await box(tray(page));
		expect(t.y + t.h).toBeLessThanOrEqual(568 * 0.4);
		// Cut short on screen, whole to a screen reader.
		const line = page.locator("[data-drop-to-hide]");
		await expect(line).toHaveText(
			"Lepaskan di sini untuk menyembunyikan petak itu.",
		);
		const lines = await line.evaluate(
			(p) =>
				p.getBoundingClientRect().height /
				Number.parseFloat(getComputedStyle(p).lineHeight),
		);
		expect(lines).toBeLessThan(1.5);
		const y = await scrollY(page);
		await finger.move(at.x + 4, at.y + 4, 3);
		await page.waitForTimeout(500);
		expect(await scrollY(page)).toBe(y);
		await finger.up();
	});
});

// At 125% text Hidden tiles can reach the window's bottom with the help lines above it.
test.describe("/ms: a tablet (1024x768) at 125% text", () => {
	test.use({ ...TOUCH, viewport: { width: 1024, height: 768 } });
	test("a hidden tile held out over Hidden tiles at the window's bottom scrolls the page down to the grid", async ({
		page,
	}) => {
		await seedTiles(page, { lines: SOME, layout: TWO_HIDDEN });
		await setTextSize(page, 125);
		await openArranging(page, "/ms");
		await tray(page).evaluate((el) =>
			window.scrollBy({
				top: el.getBoundingClientRect().bottom - (innerHeight - 4),
				behavior: "instant",
			}),
		);
		const t = await box(tray(page));
		expect(t.y + t.h).toBeGreaterThan(768 - 48);
		const chip = await box(page.locator('[data-hidden-chip="tax"]'));
		const finger = await Finger.on(page);
		await hold(page, finger, { x: chip.x + 20, y: chip.y + chip.h / 2 });
		const y = await scrollY(page);
		await finger.move(chip.x + 20, 768 - 8, 6);
		await expect.poll(() => scrollY(page)).toBeGreaterThan(y + 100);
		// Up onto the grid, and let go: it's back.
		const g = await box(grid(page));
		await finger.move(g.x + 60, Math.max(g.y + 60, 200), 8);
		await expect(spot(page)).toBeVisible();
		await finger.up();
		await expect(tile(page, "tax")).toHaveCount(1);
	});
});
