// Helpers for arranging Your map's tiles in a real browser, with the keyboard, a mouse or a finger:
// what's on the page while arranging, where things are aside from a drag's own movement.

import { expect, type Locator, type Page } from "@playwright/test";
import { LAYOUT_KEY, openMap } from "./map";
import { settle } from "./settle";

export const START = { "": "Arrange tiles", "/ms": "Susun petak" } as const;

/** Where the result of each change is said. */
export const status = (page: Page) =>
	page.locator('[role="status"][data-arrange-status]');
/** The dashed "Drops here". */
export const spot = (page: Page) => page.locator("li[data-drop-spot]");
export const tray = (page: Page) => page.locator("[data-hidden-tiles]");
export const title = (page: Page, id: string) =>
	page.locator(`li[data-tile="${id}"] [data-tile-title]`);

/** The kept arrangement, or null while it's the usual one. */
export const kept = (page: Page) =>
	page.evaluate(
		(key) => JSON.parse(localStorage.getItem(key) ?? "null"),
		LAYOUT_KEY,
	) as Promise<
		| (Record<
				"desktop" | "phone",
				{ order: { id: string; w: number; h: number }[]; hidden: string[] }
		  > & { version: number })
		| null
	>;

export const scrollY = (page: Page) =>
	page.evaluate(() => Math.round(window.scrollY));

export async function openArranging(page: Page, prefix: "" | "/ms" = "") {
	await openMap(page, prefix);
	await page.getByRole("button", { name: START[prefix] }).click();
	await expect(status(page)).toBeAttached();
}

/** Scrolls a tile to the middle of the window, at once. */
export const centre = (locator: Locator) =>
	locator.evaluate((el) =>
		el.scrollIntoView({ block: "center", behavior: "instant" }),
	);

const measure = (locator: Locator, inGrid: boolean) =>
	locator.evaluate((el, inGrid) => {
		const r = el.getBoundingClientRect();
		const m = new DOMMatrix(getComputedStyle(el).transform);
		const scale = m.a || 1;
		const from = inGrid
			? (el.parentElement as HTMLElement).getBoundingClientRect()
			: { left: 0, top: 0 };
		return {
			x: Math.round(r.left - m.e - from.left),
			y: Math.round(r.top - m.f - from.top),
			w: Math.round(r.width / scale),
			h: Math.round(r.height / scale),
		};
	}, inGrid);

/** A box in the window, without the movement or the smaller size a drag or a slide puts on it. */
export const box = (locator: Locator) => measure(locator, false);
/** `box` from the grid's top-left: the same before and after Hidden tiles changes height. */
export const gridBox = (locator: Locator) => measure(locator, true);

/**
 * Waits until "Drops here" is where the pointer means it to be, and every slide has ended. A new
 * place can wait 120ms after the last one before it shows (SETTLE in useTileDrag.ts), with nothing
 * on the page to say that it's waiting.
 */
export async function settled(page: Page) {
	await page.waitForTimeout(200);
	await settle(page);
}

/** How many tiles are sliding to a new place now. */
export const sliding = (page: Page) =>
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
