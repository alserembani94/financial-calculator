// Helpers for driving the Salary screen in a real browser.

import { existsSync, readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

/** The key the screen saves Details under (`src/salary/storage.ts`). */
export const SALARY_KEY = "petawang-salary";
export const THEME_KEY = "petawang-theme";
/** What you own's record: since #311 it also keeps Your map's EPF figure, in its EPF item. */
export const WHAT_YOU_OWN_KEY = "petawang-what-you-own";

export type Theme = "light" | "dark";

/**
 * Sets Chromium's own default text size, as a person would in the browser's settings: 200 means
 * 32px. Unlike setting the root font size, rem media queries move with it (spec #13 §11).
 */
export async function setTextSize(page: Page, percent: number) {
	const cdp = await page.context().newCDPSession(page);
	await cdp.send("Page.enable");
	await cdp.send("Page.setFontSizes", {
		fontSizes: {
			standard: Math.round((16 * percent) / 100),
			fixed: Math.round((13 * percent) / 100),
		},
	});
}

/** Fails the test on any request that leaves this machine (ADR-0002). */
export function forbidOffsite(page: Page): string[] {
	const offsite: string[] = [];
	page.on("request", (request) => {
		const host = new URL(request.url()).hostname;
		if (host !== "localhost" && host !== "127.0.0.1")
			offsite.push(request.url());
	});
	return offsite;
}

/** Clicks a React Aria radio or switch through its label; the input itself is visually hidden. */
export async function pick(page: Page, name: string, role: "radio" | "switch") {
	await page
		.getByRole(role, { name })
		.locator("xpath=ancestor::label[1]")
		.click();
}

/** How far the page scrolls sideways, in CSS pixels: 0 when nothing is wider than the viewport. */
export const sideways = (page: Page) =>
	page.evaluate(() => {
		const s = document.scrollingElement as HTMLElement;
		return s.scrollWidth - s.clientWidth;
	});

/**
 * What runs past the page's width, or past the right edge of the `box` it sits in, among the
 * elements `selector` finds: for 200% text checks. A visually hidden copy (`clip-path: inset(50%)`)
 * and React Aria's hidden focus guards are left out. Each as `tag "its first 30 characters"`.
 */
export const runsPast = (
	page: Page,
	selector = "[role=dialog] *, [role=listbox] *",
	box = "[role=dialog]",
) =>
	page.evaluate(
		([selector, box]) =>
			[...document.querySelectorAll(selector)]
				.filter((el) => {
					const at = el.getBoundingClientRect();
					// Inside the box's own edge, and not a visually hidden copy.
					const edge = document.querySelector(box)?.getBoundingClientRect();
					let a: Element | null = el;
					for (; a; a = a.parentElement)
						if (getComputedStyle(a).clipPath === "inset(50%)") return false;
					return (
						!el.closest("[data-react-aria-prevent-focus]") &&
						at.width > 0 &&
						(at.right > document.documentElement.clientWidth + 0.5 ||
							(edge !== undefined && at.right > edge.right + 0.5))
					);
				})
				.map(
					(el) =>
						`${el.tagName.toLowerCase()} "${(el.textContent ?? "").slice(0, 30)}"`,
				),
		[selector, box] as const,
	);

/**
 * What's cut off inside a box that clips sideways, such as an open disclosure's panel, under
 * `root`: an edge check alone misses it. Text boxes are left out, as they scroll their own text.
 * Each as `tag "its first 40 characters"`.
 */
export const clippedIn = (page: Page, root = "[role=dialog]") =>
	page.evaluate(
		(root) =>
			[...document.querySelectorAll(`${root} *`)]
				.filter((el) => {
					const style = getComputedStyle(el);
					return (
						// A text box scrolls its own text: a long amount isn't cut off.
						el.tagName !== "INPUT" &&
						["clip", "hidden"].includes(style.overflowX) &&
						style.clipPath !== "inset(50%)" &&
						el.clientWidth > 0 &&
						el.scrollWidth > el.clientWidth + 1
					);
				})
				.map(
					(el) =>
						`${el.tagName.toLowerCase()} "${(el.textContent ?? "").slice(0, 40)}"`,
				),
		root,
	);

/**
 * The words that run past the inside of their border, among the text under `selector`'s elements:
 * an element's box can stay inside while a long word in it overflows (the picker's tiles at 320px
 * with 200% text). Each as `"the word" in tag "its first 30 characters"`.
 */
export const wordsPast = (page: Page, selector: string) =>
	page.evaluate((selector) => {
		const past: string[] = [];
		for (const box of document.querySelectorAll(selector)) {
			const at = box.getBoundingClientRect();
			const right =
				at.right - Number.parseFloat(getComputedStyle(box).borderRightWidth);
			const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
			for (let node = walker.nextNode(); node; node = walker.nextNode()) {
				const text = node.textContent ?? "";
				for (const word of text.matchAll(/\S+/g)) {
					const range = document.createRange();
					range.setStart(node, word.index);
					range.setEnd(node, word.index + word[0].length);
					for (const r of range.getClientRects())
						if (r.width > 0 && r.right > right + 0.5) {
							past.push(
								`"${word[0]}" in ${box.tagName.toLowerCase()} "${(box.textContent ?? "").slice(0, 30)}"`,
							);
							break;
						}
				}
			}
		}
		return past;
	}, selector);

/** DejaVu, from fontconfig's fonts-dejavu-core (on Ubuntu, and so on CI's runner). */
const DEJAVU = ["/usr/share/fonts/truetype/dejavu", "/usr/share/fonts/dejavu"];

function dejavu(file: string): Buffer {
	const dir = DEJAVU.find((d) => existsSync(`${d}/${file}`));
	if (!dir)
		throw new Error(
			`${file} isn't installed: the wide-fallback test needs it (#24).`,
		);
	return readFileSync(`${dir}/${file}`);
}

/**
 * Stands in a wide fallback font for the app's own, as when they don't load (#24): Fraunces is
 * served as DejaVu Serif Bold, and with `sans`, Inter as DejaVu Sans. The CSP still applies: the
 * files come from the app's own address. Call before opening the page.
 */
export async function wideFallback(page: Page, { sans = false } = {}) {
	const serif = dejavu("DejaVuSerif-Bold.ttf");
	const sansFile = sans ? dejavu("DejaVuSans.ttf") : null;
	await page.route(/\/assets\/(fraunces|inter)-[^/]*\.woff2$/, (route) => {
		const isSerif = route.request().url().includes("/fraunces-");
		const body = isSerif ? serif : sansFile;
		return body
			? route.fulfill({ body, contentType: "font/ttf" })
			: route.continue();
	});
}

/**
 * The stand-ins are really drawn: the wordmark is as wide as DejaVu Serif makes it, not Fraunces,
 * and with `sans`, Inter's text as wide as DejaVu Sans. And the wordmark stays inside its row,
 * clear of the page gutter, which a sideways check alone wouldn't see.
 */
export async function expectFallbackInUse(page: Page, { sans = false } = {}) {
	await page.evaluate(() => document.fonts.ready);
	const m = await page.evaluate(() => {
		const word = [...document.querySelectorAll("header span")].find(
			(s) => s.textContent === "petawang" && s.children.length === 0,
		);
		if (!(word instanceof HTMLElement))
			throw new Error("No wordmark in the header");
		const row = word.closest("header > div") as HTMLElement;
		const rowRight =
			row.getBoundingClientRect().right -
			Number.parseFloat(getComputedStyle(row).paddingRight);
		const ctx = document.createElement("canvas").getContext("2d");
		if (!ctx) throw new Error("No canvas");
		ctx.font = "100px 'Inter Variable'";
		return {
			serifEms:
				word.getBoundingClientRect().width /
				Number.parseFloat(getComputedStyle(word).fontSize),
			sansEms: ctx.measureText("petawang").width / 100,
			past: word.getBoundingClientRect().right - rowRight,
		};
	});
	// "petawang" is 4.45em in Fraunces and 5.3em in DejaVu Serif Bold; in Inter 4.67em, and in
	// DejaVu Sans 4.95em.
	expect(m.serifEms, "the serif stand-in").toBeGreaterThan(5.1);
	if (sans) expect(m.sansEms, "the sans stand-in").toBeGreaterThan(4.85);
	expect(m.past, "the wordmark runs into the gutter").toBeLessThanOrEqual(0.5);
}

/**
 * Runs `act`, a modified or middle click on a link, and gives the address the browser then opens in
 * a new tab, as the browser itself reports it (`Page.frameRequestedNavigation`).
 *
 * Not `context.waitForEvent("page")`: Playwright 1.63 sometimes never reports a tab opened this way.
 * On CI, 55 of 900 such clicks timed out, while the browser's own messages showed each one asking
 * for its new tab and that tab attached (#492, #155).
 */
export async function newTabFrom(page: Page, act: () => Promise<void>) {
	const browser = await page.context().newCDPSession(page);
	await browser.send("Page.enable");
	const asked: string[] = [];
	browser.on("Page.frameRequestedNavigation", (e) => {
		asked.push(`${e.disposition} ${new URL(e.url).pathname}`);
	});
	await act();
	await expect.poll(() => asked, "the click opens a tab").toHaveLength(1);
	await browser.detach();
	return asked[0];
}

/**
 * Puts a value in the browser's storage before the page reads it, on the test's first load only, so
 * a reload finds what the page saved since.
 */
export const seedOnce = (page: Page, key: string, value: string) =>
	page.addInitScript(
		([key, value]) => {
			const seeded = `seeded:${key}`;
			if (sessionStorage.getItem(seeded)) return;
			localStorage.setItem(key, value);
			sessionStorage.setItem(seeded, "1");
		},
		[key, value],
	);

/** What the page has saved under `key`, or null. */
export const stored = (page: Page, key: string) =>
	page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), key);

/** The browser's clock, fixed: the year a page opens on, and "as at", depend on the day (#290). */
export const fixClock = (page: Page, iso = "2026-12-10T09:00:00") =>
	page.clock.setFixedTime(new Date(iso));

/** Scrolls by `y` with the wheel, as a person would, and waits until the page has moved and stopped. */
export async function scrollBy(page: Page, y: number) {
	const from = await page.evaluate(() => window.scrollY);
	await page.mouse.wheel(0, y);
	await expect
		.poll(() => page.evaluate(() => window.scrollY))
		.toBeGreaterThan(from + y / 2);
	// Until it stops.
	let last = -1;
	await expect
		.poll(async () => {
			const now = await page.evaluate(() => window.scrollY);
			const still = now === last;
			last = now;
			return still;
		})
		.toBe(true);
}
