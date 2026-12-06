// Helpers for driving the Salary screen in a real browser.

import type { Page } from "@playwright/test";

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
