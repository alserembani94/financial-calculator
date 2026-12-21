// Press and hold to drag Your map's tiles with a finger (#426; spec #415 story 55, "Arrange mode
// UI"): in a touch browser (Chromium's touch emulation, fed touches through the DevTools protocol, so
// the browser's own scrolling and pointer events run as on a phone), a tile held still for half a
// second is picked up, said and shown lifted; the finger then moves the tile and not the page; it
// lands on its "Drops here"; the page scrolls near the window's edges; Hidden tiles takes it and
// gives it back. A swipe still scrolls the page and picks nothing up, a tap still picks a title up
// for the keyboard, and a hold let go doesn't. Phones at 320, 390 and 600px and a tablet at 1024px
// landscape, at 100% and 200% text, English and Malay; the page never runs off sideways, mid-drag or
// as a tile slides back (a phone's browser would widen its layout: QA426-1); axe while a tile is held,
// light and dark, English and Malay.
// The CSP is checked on every test by the fixture.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CDPSession, Locator, Page } from "@playwright/test";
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
		holdHelp:
			"On a touch screen: press and hold a tile to pick it up, then move your finger to move it, or let go over Hidden tiles to hide it. Press and hold a hidden tile and drag it out to bring it back.",
		holding: (t: string) =>
			`${t} picked up. Move your finger to move it, and let go to put it down.`,
		dropped: (t: string) => `${t} put down.`,
		where: (t: string, r: number, c: number, s: string) =>
			`${t}, row ${r} column ${c}, size ${s}.`,
		picked: (t: string) => `${t} picked up. The arrow keys move it`,
		overHidden: (t: string) => `Let go to hide ${t}.`,
		hiddenSaid: (t: string) => `${t} hidden. It's in Hidden tiles.`,
		shown: (t: string) => `${t} added back.`,
		dragStopped: (t: string) =>
			`${t} is back where it was, because the screen's width changed the layout.`,
		cancelled: (t: string) => `Move cancelled. ${t} is back where it was.`,
		addBack: (t: string) => `Add back ${t}`,
		buffer: "Safety buffer",
		owe: "What you owe",
		tax: "Tax relief this year",
		takehome: "Take-home",
	},
	"/ms": {
		start: "Susun petak",
		holdHelp:
			"Pada skrin sentuh: tekan dan tahan petak untuk mengangkatnya, kemudian gerakkan jari untuk mengalihkannya, atau lepaskan di Petak tersembunyi untuk menyembunyikannya. Untuk memaparkannya semula, tekan dan tahan petak itu, kemudian seret keluar.",
		holding: (t: string) =>
			`${t} diangkat. Gerakkan jari untuk mengalihkannya, kemudian lepaskan untuk meletakkannya.`,
		dropped: (t: string) => `${t} diletakkan.`,
		where: (t: string, r: number, c: number, s: string) =>
			`${t}, baris ${r} lajur ${c}, saiz ${s}.`,
		picked: (t: string) => `${t} diangkat.`,
		overHidden: (t: string) => `Lepaskan untuk menyembunyikan ${t}.`,
		hiddenSaid: (t: string) =>
			`${t} disembunyikan dan dialihkan ke Petak tersembunyi.`,
		shown: (t: string) => `${t} dipaparkan semula.`,
		dragStopped: (t: string) =>
			`${t} dikembalikan ke tempat asalnya kerana susunan petak berubah mengikut lebar skrin.`,
		cancelled: (t: string) => `${t} dikembalikan ke tempat asalnya.`,
		addBack: (t: string) => `Papar semula ${t}`,
		buffer: "Simpanan kecemasan",
		owe: "Jumlah yang anda berhutang",
		tax: "Pelepasan cukai tahun ini",
		takehome: "Gaji bersih",
	},
} as const;

const PHONE = { hasTouch: true, isMobile: true };

const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function seed(page: Page, layout?: object) {
	await page.addInitScript(
		([salaryKey, record, linesKey, list, layoutKey, kept]) => {
			if (sessionStorage.getItem("seeded")) return;
			sessionStorage.setItem("seeded", "1");
			localStorage.setItem(salaryKey, record);
			localStorage.setItem(linesKey, list);
			if (kept) localStorage.setItem(layoutKey, kept);
		},
		[
			SALARY_KEY,
			savedRecord({ salary: 500_000, zakat: false }),
			COMMITMENTS_KEY,
			JSON.stringify({ lines: SOME }),
			LAYOUT_KEY,
			layout ? JSON.stringify(layout) : "",
		] as const,
	);
}

const grid = (page: Page) => page.locator("ul:has(> li[data-tile])");
const status = (page: Page) =>
	page.locator('[role="status"][data-arrange-status]');
const tile = (page: Page, id: string) => page.locator(`li[data-tile="${id}"]`);
const title = (page: Page, id: string) =>
	tile(page, id).locator("[data-tile-title]");
const spot = (page: Page) => page.locator("li[data-drop-spot]");
const tray = (page: Page) => page.locator("[data-hidden-tiles]");
const kept = (page: Page) =>
	page.evaluate((key) => localStorage.getItem(key), LAYOUT_KEY);
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

async function openArranging(page: Page, prefix: "" | "/ms" = "") {
	await page.goto(`${prefix}/map`);
	await page.getByRole("contentinfo").waitFor();
	await expect(grid(page)).toHaveAttribute("data-columns", /^[1-4]$/);
	await page.evaluate(() => document.fonts.ready);
	await page.getByRole("button", { name: WORDS[prefix].start }).tap();
	await expect(status(page)).toBeAttached();
}

/** A box in the window, without the transform a drag or a slide puts on it. */
const box = (locator: Locator) =>
	locator.evaluate((el) => {
		const r = el.getBoundingClientRect();
		const m = new DOMMatrix(getComputedStyle(el).transform);
		const scale = m.a || 1;
		return {
			x: Math.round(r.left - m.e),
			y: Math.round(r.top - m.f),
			w: Math.round(r.width / scale),
			h: Math.round(r.height / scale),
		};
	});

/** A box from the grid's top-left, without a drag's transform. */
const gridBox = (locator: Locator) =>
	locator.evaluate((el) => {
		const r = el.getBoundingClientRect();
		const g = (el.parentElement as HTMLElement).getBoundingClientRect();
		const m = new DOMMatrix(getComputedStyle(el).transform);
		const scale = m.a || 1;
		return {
			x: Math.round(r.left - m.e - g.left),
			y: Math.round(r.top - m.f - g.top),
			w: Math.round(r.width / scale),
			h: Math.round(r.height / scale),
		};
	});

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
	/** Down, still for longer than React Aria's half-second hold. */
	async hold(x: number, y: number) {
		await this.down(x, y);
		await new Promise((done) => setTimeout(done, 700));
	}
}

/** A point on a tile's body (not its title, not its ⋯), the tile in the middle of the window. */
async function bodyOf(page: Page, id: string) {
	await tile(page, id).evaluate((li) =>
		li.scrollIntoView({ block: "center", behavior: "instant" }),
	);
	const b = await box(tile(page, id));
	return { b, at: { x: b.x + 24, y: b.y + Math.min(b.h - 80, 110) } };
}

/** How far the page runs past the window sideways, and the layout's width (a phone widens it). */
const sideways = (page: Page) =>
	page.evaluate(() => ({
		over: document.documentElement.scrollWidth - window.innerWidth,
		width: window.innerWidth,
	}));

/**
 * Watches every frame from now on: the most the page ran off sideways, and the widest the layout
 * was. A phone's browser widens its layout to a page that runs off, and the page jumps (QA426-1).
 */
const watchSideways = (page: Page) =>
	page.evaluate(() => {
		const w = window as unknown as {
			sideways: { over: number; width: number };
		};
		w.sideways = { over: 0, width: 0 };
		const tick = () => {
			w.sideways.over = Math.max(
				w.sideways.over,
				document.documentElement.scrollWidth - window.innerWidth,
			);
			w.sideways.width = Math.max(w.sideways.width, window.innerWidth);
			requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	});
const sidewaysSeen = (page: Page) =>
	page.evaluate(
		() =>
			(window as unknown as { sideways: { over: number; width: number } })
				.sideways,
	);

/** Waits for the drop spot to settle (at most one new place every 120ms) and slides to end. */
const settled = async (page: Page) => {
	await page.waitForTimeout(200);
	await page.evaluate(() =>
		Promise.all(
			document.getAnimations().map((a) => a.finished.catch(() => {})),
		),
	);
};

for (const prefix of ["", "/ms"] as const) {
	const W = WORDS[prefix];
	test.describe(`${prefix || "/en"}: a phone (390px)`, () => {
		test.use({ ...PHONE, viewport: { width: 390, height: 844 } });

		test("held still, a tile is picked up: said, pressed, lifted; the finger moves it and not the page; let go on its spot it lands there, said, focus on it, kept", async ({
			page,
		}) => {
			await seed(page);
			await openArranging(page, prefix);
			await expect(page.getByText(W.holdHelp)).toBeVisible();
			const finger = await Finger.on(page);
			const { b: held, at } = await bodyOf(page, "owe");
			const target = await gridBox(tile(page, "networth"));
			const start = await gridBox(tile(page, "owe"));
			await finger.hold(at.x, at.y);
			await expect(status(page)).toHaveText(W.holding(W.owe));
			await expect(title(page, "owe")).toHaveAttribute("aria-pressed", "true");
			await expect(page.locator("html")).toHaveAttribute("data-tile-drag", "");
			// The held tile still where it was under the finger, and lifted.
			expect(await box(tile(page, "owe"))).toEqual(held);
			const y0 = await scrollY(page);
			// Onto Net worth's place, beside it: no auto-scroll on the way.
			const to = {
				x: at.x + (target.x - start.x),
				y: at.y + (target.y - start.y),
			};
			await finger.move(to.x, to.y);
			await settled(page);
			// The page didn't scroll with the finger, and the tile is under it.
			expect(await scrollY(page)).toBe(y0);
			const under = await tile(page, "owe").evaluate((li, p) => {
				const r = li.getBoundingClientRect();
				return (
					p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom
				);
			}, to);
			expect(under).toBe(true);
			await expect(spot(page)).toBeVisible();
			const shown = await gridBox(spot(page));
			await expect(status(page)).toContainText(W.owe);
			expect(await kept(page)).toBeNull();
			await finger.up();
			await expect(spot(page)).toHaveCount(0);
			await expect(status(page)).toContainText(W.dropped(W.owe));
			await settled(page);
			expect(await gridBox(tile(page, "owe"))).toEqual(shown);
			await expect(title(page, "owe")).toBeFocused();
			await expect(title(page, "owe")).toHaveAttribute("aria-pressed", "false");
			await expect(page.locator("html")).not.toHaveAttribute(
				"data-tile-drag",
				"",
			);
			const layout = JSON.parse((await kept(page)) ?? "{}");
			expect(layout.phone.order.map((i: { id: string }) => i.id)).not.toEqual([
				"left",
				"takehome",
				"buffer",
				"retire",
				"owe",
				"networth",
				"tax",
			]);
			expect(
				await tile(page, "owe").evaluate((li) => li.style.touchAction),
			).toBe("");
		});

		test("held and dragged onto Hidden tiles (stuck at the top) it's hidden; its chip held and dragged onto the grid brings it back there", async ({
			page,
		}) => {
			await seed(page);
			await openArranging(page, prefix);
			const finger = await Finger.on(page);
			// Far down the page: Hidden tiles is out of view until a tile is held.
			const { at } = await bodyOf(page, "tax");
			await expect(tray(page)).not.toBeInViewport();
			await finger.hold(at.x, at.y);
			await expect(status(page)).toHaveText(W.holding(W.tax));
			await expect(tray(page)).toBeInViewport();
			expect(
				await tray(page).evaluate((el) => getComputedStyle(el).position),
			).toBe("sticky");
			const t = await box(tray(page));
			await finger.move(t.x + 40, t.y + 20);
			await expect(tray(page)).toHaveAttribute("data-drop-over", "");
			await expect(status(page)).toHaveText(W.overHidden(W.tax));
			await finger.up();
			await expect(status(page)).toHaveText(W.hiddenSaid(W.tax));
			await expect(tile(page, "tax")).toHaveCount(0);
			const addBack = page.getByRole("button", {
				name: W.addBack(W.tax),
			});
			await expect(addBack).toBeFocused();
			// Out again: held on its chip, onto the grid's second row.
			const chip = page.locator('[data-hidden-chip="tax"]');
			await chip.scrollIntoViewIfNeeded();
			const c = await box(chip);
			await finger.hold(c.x + 20, c.y + c.h / 2);
			await expect(status(page)).toHaveText(W.holding(W.tax));
			// Held from Hidden tiles on a phone, Hidden tiles doesn't stick: stuck, it would cover the
			// grid the chip is going to.
			expect(
				await tray(page).evaluate((el) => getComputedStyle(el).position),
			).toBe("static");
			const target = await box(tile(page, "takehome"));
			await finger.move(target.x + 30, target.y + 30);
			await settled(page);
			await expect(spot(page)).toBeVisible();
			await finger.up();
			await expect(status(page)).toContainText(W.shown(W.tax));
			await expect(title(page, "tax")).toBeFocused();
			expect(JSON.parse((await kept(page)) ?? "{}").phone.hidden).toEqual([]);
		});
	});
}

test.describe("a phone (390px), in English", () => {
	test.use({ ...PHONE, viewport: { width: 390, height: 844 } });
	const W = WORDS[""];

	test("a swipe on a tile scrolls the page and picks nothing up; the page's touchmoves stay the browser's until a hold", async ({
		page,
	}) => {
		await seed(page);
		await openArranging(page);
		const finger = await Finger.on(page);
		const { at } = await bodyOf(page, "buffer");
		const y0 = await scrollY(page);
		await finger.down(at.x, at.y);
		await finger.move(at.x, at.y - 200, 10);
		await finger.up();
		await page.waitForTimeout(800);
		expect(await scrollY(page)).toBeGreaterThan(y0 + 100);
		await expect(status(page)).toHaveText("");
		await expect(spot(page)).toHaveCount(0);
		await expect(page.locator("html")).not.toHaveAttribute(
			"data-tile-drag",
			"",
		);
		expect(await kept(page)).toBeNull();
		// A slow swipe that starts still for most of the half second, but shorter than the hold,
		// scrolls too: the half second is what keeps such a swipe a scroll (QA426-4).
		const y1 = await scrollY(page);
		const { at: at2 } = await bodyOf(page, "owe");
		const y2 = await scrollY(page);
		await finger.down(at2.x, at2.y);
		await page.waitForTimeout(420);
		await finger.move(at2.x, at2.y - 160, 10);
		await page.waitForTimeout(500);
		await finger.up();
		expect(await scrollY(page)).toBeGreaterThan(y2 + 80);
		await expect(status(page)).toHaveText("");
		expect(await kept(page)).toBeNull();
		expect(y1).toBeGreaterThan(0);
	});

	test("a tap on a title still picks it up for the keyboard; a hold let go without moving puts it down where it was and doesn't pick it up", async ({
		page,
	}) => {
		await seed(page);
		await openArranging(page);
		const finger = await Finger.on(page);
		await title(page, "buffer").scrollIntoViewIfNeeded();
		const t = await box(title(page, "buffer"));
		await finger.hold(t.x + 20, t.y + t.h / 2);
		await expect(status(page)).toHaveText(W.holding(W.buffer));
		await finger.up();
		await expect(status(page)).toHaveText(
			`${W.dropped(W.buffer)} ${W.where(W.buffer, 4, 1, "small")}`,
		);
		await page.waitForTimeout(400);
		await expect(title(page, "buffer")).toHaveAttribute(
			"aria-pressed",
			"false",
		);
		expect(await kept(page)).toBeNull();
		await title(page, "buffer").tap();
		await expect(title(page, "buffer")).toHaveAttribute("aria-pressed", "true");
		await expect(status(page)).toContainText(W.picked(W.buffer));
	});

	test("auto-scroll: held near the window's bottom the page scrolls down, and just under the stuck Hidden tiles it scrolls up; the tile stays under the finger", async ({
		page,
	}) => {
		await seed(page);
		await openArranging(page);
		const finger = await Finger.on(page);
		const { at } = await bodyOf(page, "takehome");
		await finger.hold(at.x, at.y);
		await expect(status(page)).toHaveText(W.holding(W.takehome));
		const y0 = await scrollY(page);
		await finger.move(at.x, 844 - 12);
		await page.waitForTimeout(700);
		const y1 = await scrollY(page);
		expect(y1).toBeGreaterThan(y0 + 100);
		const t = await box(tray(page));
		expect(t.y).toBeLessThan(40);
		await finger.move(at.x, t.y + t.h + 12);
		await page.waitForTimeout(700);
		expect(await scrollY(page)).toBeLessThan(y1 - 100);
		const under = await tile(page, "takehome").evaluate((li, x) => {
			const r = li.getBoundingClientRect();
			return x >= r.left && x <= r.right && r.height > 0;
		}, at.x);
		expect(under).toBe(true);
		await finger.up();
		await expect(status(page)).toContainText(W.dropped(W.takehome));
	});

	test("the browser taking the finger (pointercancel) mid-drag puts the tile back, nothing kept; a turn to landscape mid-drag stops it, said", async ({
		page,
	}) => {
		await seed(page);
		await openArranging(page);
		const finger = await Finger.on(page);
		const { at } = await bodyOf(page, "owe");
		await finger.hold(at.x, at.y);
		await finger.move(at.x + 120, at.y - 120);
		await expect(spot(page)).toBeVisible();
		await page.evaluate(() =>
			window.dispatchEvent(new PointerEvent("pointercancel")),
		);
		await expect(spot(page)).toHaveCount(0);
		await expect(status(page)).toHaveText(W.cancelled(W.owe));
		await finger.up();
		expect(await kept(page)).toBeNull();
		const { at: at2 } = await bodyOf(page, "owe");
		await finger.hold(at2.x, at2.y);
		await finger.move(at2.x + 40, at2.y - 120);
		await page.setViewportSize({ width: 900, height: 390 });
		// The browser may take the finger as the window turns (Chromium does: pointercancel) or
		// the layout may change first: either way it's back, and it's said why.
		await expect(status(page)).toHaveText(
			new RegExp(
				`^(${literal(W.dragStopped(W.owe))}|${literal(W.cancelled(W.owe))})$`,
			),
		);
		await expect(spot(page)).toHaveCount(0);
		await finger.up();
		expect(await kept(page)).toBeNull();
	});
});

for (const motion of ["device", "app"] as const)
	test.describe(`less motion (${motion})`, () => {
		test.use({ ...PHONE, viewport: { width: 390, height: 844 } });
		test("a hold still picks up and the finger still moves the tile; nothing slides", async ({
			page,
		}) => {
			await seed(page);
			if (motion === "device")
				await page.emulateMedia({ reducedMotion: "reduce" });
			else
				await page.addInitScript(() =>
					localStorage.setItem("petawang-motion", "reduced"),
				);
			await openArranging(page);
			const finger = await Finger.on(page);
			const { at } = await bodyOf(page, "owe");
			await finger.hold(at.x, at.y);
			await expect(status(page)).toHaveText(WORDS[""].holding(WORDS[""].owe));
			let slides = 0;
			for (const dy of [-60, -120, -180, -240]) {
				await finger.move(at.x + 100, at.y + dy, 3);
				slides = Math.max(
					slides,
					await page.evaluate(
						() =>
							document
								.getAnimations()
								.filter(
									(a) =>
										(a.effect as KeyframeEffect | null)?.target instanceof
										HTMLLIElement,
								).length,
					),
				);
			}
			expect(slides).toBe(0);
			await finger.up();
			await expect(status(page)).toContainText(
				WORDS[""].dropped(WORDS[""].owe),
			);
		});
	});

// The matrix: each width and text size, a hold and a drag one place on lands on its spot, the page
// doesn't move under the finger, and the stuck Hidden tiles leaves most of the window to the grid.
const SETUPS = [
	{ width: 320, height: 568, text: 100 },
	{ width: 320, height: 568, text: 200 },
	{ width: 390, height: 844, text: 100 },
	{ width: 390, height: 844, text: 200 },
	{ width: 600, height: 960, text: 100 },
	{ width: 600, height: 960, text: 200 },
	{ width: 1024, height: 768, text: 100 },
	{ width: 1024, height: 768, text: 200 },
] as const;

for (const prefix of ["", "/ms"] as const)
	for (const s of SETUPS)
		test.describe(`${prefix || "/en"}: ${s.width}x${s.height} at ${s.text}% text`, () => {
			test.use({ ...PHONE, viewport: { width: s.width, height: s.height } });
			const W = WORDS[prefix];
			test("held, moved a place on, let go: it lands on its Drops here; the grid doesn't jump at the hold; Hidden tiles stuck at most 40% of the window; nothing runs off sideways", async ({
				page,
			}) => {
				// Two tiles hidden: the most Hidden tiles holds at once here.
				await seed(page, {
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
				});
				if (s.text !== 100) await setTextSize(page, s.text);
				await openArranging(page, prefix);
				const finger = await Finger.on(page);
				const { at } = await bodyOf(page, "buffer");
				const before = await box(tile(page, "takehome"));
				await finger.hold(at.x, at.y);
				await expect(status(page)).toHaveText(W.holding(W.buffer));
				await settled(page);
				// Nothing under the finger jumped as Hidden tiles stuck to the top.
				expect(
					Math.abs((await box(tile(page, "takehome"))).y - before.y),
				).toBeLessThanOrEqual(1);
				const t = await box(tray(page));
				expect(t.h).toBeLessThanOrEqual(s.height * 0.4);
				// A tall tile is shown smaller around the finger, so the grid around it stays in sight.
				const held = await tile(page, "buffer").evaluate(
					(li) => li.getBoundingClientRect().height,
				);
				expect(held).toBeLessThanOrEqual(s.height * 0.4 + 1);
				// Up to Take-home's place, which sits above it at every count.
				const start = await gridBox(tile(page, "buffer"));
				const target = await gridBox(tile(page, "takehome"));
				const to = {
					x: at.x + (target.x - start.x),
					y: Math.max(at.y + (target.y - start.y), t.y + t.h + 60),
				};
				await finger.move(to.x, to.y);
				await settled(page);
				await expect(spot(page)).toBeVisible();
				// Nothing runs off sideways mid-drag either: the page keeps the window's width (QA426-1).
				expect(await sideways(page)).toEqual({ over: 0, width: s.width });
				const shown = await gridBox(spot(page));
				await finger.up();
				await expect(status(page)).toContainText(W.dropped(W.buffer));
				await settled(page);
				expect(await gridBox(tile(page, "buffer"))).toEqual(shown);
				// Nothing runs off sideways.
				expect(await sideways(page)).toEqual({ over: 0, width: s.width });
			});
		});

test.describe("a phone (390px) with hidden tiles", () => {
	test.use({ ...PHONE, viewport: { width: 390, height: 844 } });
	test("a drag the browser takes (pointercancel) is put back without the grid jumping as Hidden tiles lists its chips again (CR426-4)", async ({
		page,
	}) => {
		await seed(page, {
			version: 1,
			desktop: { order: [], hidden: [] },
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
		});
		await openArranging(page);
		const finger = await Finger.on(page);
		const { at } = await bodyOf(page, "buffer");
		const before = await box(tile(page, "takehome"));
		await finger.hold(at.x, at.y);
		await finger.move(at.x + 20, at.y + 20, 4);
		await settled(page);
		await page.evaluate(() =>
			window.dispatchEvent(new PointerEvent("pointercancel")),
		);
		await expect(status(page)).toHaveText(
			WORDS[""].cancelled(WORDS[""].buffer),
		);
		await expect(page.locator('[data-hidden-chip="networth"]')).toBeVisible();
		await settled(page);
		expect(
			Math.abs((await box(tile(page, "takehome"))).y - before.y),
		).toBeLessThanOrEqual(1);
		await finger.up();
	});

	test("a second finger on another tile while the first waits for its hold picks nothing up (CR426-2)", async ({
		page,
	}) => {
		await seed(page);
		await openArranging(page);
		const cdp = await page.context().newCDPSession(page);
		const { at: a } = await bodyOf(page, "buffer");
		const o = await box(tile(page, "owe"));
		const b = { x: o.x + 24, y: o.y + 40 };
		const touch = (
			type: "touchStart" | "touchEnd",
			points: { x: number; y: number }[],
		) =>
			cdp.send("Input.dispatchTouchEvent", {
				type,
				touchPoints: points.map((p, id) => ({
					...p,
					id,
					radiusX: 8,
					radiusY: 8,
				})),
			});
		await touch("touchStart", [a]);
		await page.waitForTimeout(400);
		await touch("touchStart", [a, b]);
		// Past the first finger's half second, short of the second's.
		await page.waitForTimeout(250);
		await expect(status(page)).toHaveText("");
		await expect(page.locator("html")).not.toHaveAttribute("data-tile-drag");
		await touch("touchEnd", []);
		expect(await kept(page)).toBeNull();
	});
});

// A held tile hanging past the window's right edge widened the page, and a phone's browser widened
// its layout to match: the page jumped about 110px and the bottom edge stopped scrolling (QA426-1).
// Safety buffer on 2 columns, taken 200px right into the other column: the tile there slides across,
// and Chromium counted that slide as running off the page.
for (const setup of [
	{ width: 390, height: 844, text: 100, id: "takehome", dx: 80 },
	{ width: 390, height: 844, text: 100, id: "buffer", dx: 200 },
	{ width: 320, height: 568, text: 200, id: "buffer", dx: 80 },
] as const)
	test.describe(`a phone (${setup.width}px at ${setup.text}% text), ${setup.id} held ${setup.dx}px toward the right edge`, () => {
		test.use({
			...PHONE,
			viewport: { width: setup.width, height: setup.height },
		});
		test("the page never runs off sideways, mid-drag or as it slides back; the bottom edge still scrolls; nothing jumps when it's let go (QA426-1)", async ({
			page,
		}) => {
			await seed(page);
			if (setup.text !== 100) await setTextSize(page, setup.text);
			await openArranging(page);
			const W = WORDS[""];
			const finger = await Finger.on(page);
			const { at } = await bodyOf(page, setup.id);
			await watchSideways(page);
			await finger.hold(at.x, at.y);
			await expect(status(page)).toContainText(W.holding(""));
			// Right, past the edge, and a little down.
			await finger.move(at.x + setup.dx, at.y + 40, 6);
			await settled(page);
			expect(await sidewaysSeen(page)).toEqual({ over: 0, width: setup.width });
			const right = await tile(page, setup.id).evaluate(
				(li) => li.getBoundingClientRect().right,
			);
			expect(right).toBeLessThanOrEqual(setup.width);
			// The finger is still on the tile.
			const under = await tile(page, setup.id).evaluate((li, x) => {
				const r = li.getBoundingClientRect();
				return x >= r.left && x <= r.right;
			}, at.x + setup.dx);
			expect(under).toBe(true);
			// Down to the bottom edge, still right: the page scrolls.
			const y0 = await scrollY(page);
			await finger.move(at.x + setup.dx, setup.height - 12, 10);
			await page.waitForTimeout(700);
			expect(await scrollY(page)).toBeGreaterThan(y0 + 100);
			// Back to the middle, far right, and let go: the slide back doesn't run off either, and the
			// grid doesn't jump.
			await finger.move(setup.width - 4, setup.height / 2, 10);
			await settled(page);
			const top = await grid(page).evaluate(
				(ul) => ul.getBoundingClientRect().top,
			);
			await finger.up();
			await expect(status(page)).toContainText(W.dropped(""));
			await settled(page);
			expect(await sidewaysSeen(page)).toEqual({ over: 0, width: setup.width });
			const after = await grid(page).evaluate(
				(ul) => ul.getBoundingClientRect().top,
			);
			expect(Math.abs(after - top)).toBeLessThanOrEqual(1);
		});
	});

test.describe("/ms: a small phone (320px) at 200% text", () => {
	test.use({ ...PHONE, viewport: { width: 320, height: 568 } });
	test("Hidden tiles stuck at the top stays small, and a tile held in the middle of the screen and moved a little doesn't scroll the page by itself (QA426-2)", async ({
		page,
	}) => {
		const W = WORDS["/ms"];
		await seed(page);
		await setTextSize(page, 200);
		await openArranging(page, "/ms");
		const finger = await Finger.on(page);
		await tile(page, "owe").evaluate((li) =>
			li.scrollIntoView({ block: "center", behavior: "instant" }),
		);
		const b = await box(tile(page, "owe"));
		const at = { x: b.x + 24, y: Math.round(568 / 2) };
		expect(at.y).toBeGreaterThan(b.y + 80);
		expect(at.y).toBeLessThan(b.y + b.h - 20);
		await finger.hold(at.x, at.y);
		await expect(status(page)).toHaveText(W.holding(W.owe));
		await settled(page);
		const t = await box(tray(page));
		expect(t.y + t.h).toBeLessThanOrEqual(568 * 0.4);
		// The line under the heading is one line, and still says all of it to a screen reader.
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
		const y0 = await scrollY(page);
		await finger.move(at.x + 4, at.y + 4, 3);
		await page.waitForTimeout(500);
		expect(await scrollY(page)).toBe(y0);
		await finger.up();
		await expect(status(page)).toContainText(W.dropped(W.owe));
	});
});

// A tablet in landscape with a hidden tile: Hidden tiles sits in its place on the page, low on the
// screen. A hidden tile's chip held out and taken to the bottom edge, still over Hidden tiles, scrolls
// the page down to the grid: a finger can't scroll by hand mid-drag (QA426-3). At 125% text, so
// Hidden tiles can be at the window's bottom with the help lines above it (at 100% with one help line
// it now ends above the bottom edge).
test.describe("/ms: a tablet (1024x768) at 125% text, touch", () => {
	test.use({ ...PHONE, viewport: { width: 1024, height: 768 } });
	test("a hidden tile's chip held over Hidden tiles at the window's bottom edge scrolls the page down; let go on the grid, it's added back (QA426-3)", async ({
		page,
	}) => {
		const W = WORDS["/ms"];
		await seed(page, {
			version: 1,
			desktop: {
				order: [
					{ id: "left", w: 2, h: 2 },
					{ id: "takehome", w: 2, h: 1 },
					{ id: "buffer", w: 1, h: 1 },
					{ id: "owe", w: 1, h: 1 },
					{ id: "retire", w: 2, h: 1 },
					{ id: "networth", w: 1, h: 1 },
				],
				hidden: ["tax"],
			},
			phone: {
				order: [
					{ id: "left", w: 2, h: 2 },
					{ id: "takehome", w: 2, h: 1 },
					{ id: "buffer", w: 1, h: 1 },
					{ id: "retire", w: 1, h: 1 },
					{ id: "owe", w: 1, h: 1 },
					{ id: "networth", w: 1, h: 1 },
				],
				hidden: ["tax"],
			},
		});
		await setTextSize(page, 125);
		await openArranging(page, "/ms");
		// Hidden tiles' bottom at the window's bottom edge.
		await tray(page).evaluate((el) => {
			const r = el.getBoundingClientRect();
			window.scrollBy({
				top: r.bottom - (innerHeight - 4),
				behavior: "instant",
			});
		});
		const t = await box(tray(page));
		expect(t.y + t.h).toBeGreaterThan(768 - 48);
		const chip = await box(page.locator('[data-hidden-chip="tax"]'));
		const finger = await Finger.on(page);
		await finger.hold(chip.x + 20, chip.y + chip.h / 2);
		await expect(status(page)).toHaveText(W.holding(W.tax));
		const y0 = await scrollY(page);
		// Down within Hidden tiles, into the window's bottom edge.
		await finger.move(chip.x + 20, 768 - 8, 6);
		await page.waitForTimeout(1200);
		expect(await scrollY(page)).toBeGreaterThan(y0 + 100);
		// Up onto the grid, and let go: it's back.
		const g = await grid(page).evaluate((ul) => {
			const r = ul.getBoundingClientRect();
			return { x: r.left, y: r.top, h: r.height };
		});
		await finger.move(g.x + 60, Math.max(g.y + 60, 200), 8);
		await settled(page);
		await finger.up();
		await expect(status(page)).toContainText(W.shown(W.tax));
	});
});

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);

for (const prefix of ["", "/ms"] as const)
	for (const setup of [
		{ width: 390, height: 844, text: 100 },
		{ width: 320, height: 568, text: 200 },
	] as const)
		test(`${prefix || "/en"}: axe finds nothing while a tile is held, ${setup.width}px at ${setup.text}% text, light and dark`, async ({
			browser,
		}) => {
			test.setTimeout(120_000);
			const found: string[] = [];
			for (const theme of ["light", "dark"] as const) {
				const context = await browser.newContext({
					bypassCSP: true,
					...PHONE,
					viewport: { width: setup.width, height: setup.height },
				});
				const page = await context.newPage();
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					["petawang-theme", theme],
				);
				await seed(page);
				if (setup.text !== 100) await setTextSize(page, setup.text);
				await openArranging(page, prefix);
				const finger = await Finger.on(page);
				const { at } = await bodyOf(page, "owe");
				await finger.hold(at.x, at.y);
				await finger.move(at.x + 20, at.y - 80, 6);
				await settled(page);
				await expect(
					page.locator('[role="status"][data-arrange-status]'),
				).toContainText(WORDS[prefix].owe);
				await page.addScriptTag({ content: AXE });
				const violations = await page.evaluate(async () => {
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
				for (const v of violations) found.push(`${theme}: ${v}`);
				await finger.up();
				await context.close();
			}
			expect(found).toEqual([]);
		});
