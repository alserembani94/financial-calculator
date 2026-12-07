// Helpers for driving the Salary screen in a real browser.

import { existsSync, readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

/** The key the screen saves Details under (`src/salary/storage.ts`). */
export const SALARY_KEY = "petawang-salary";
export const THEME_KEY = "petawang-theme";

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
