// The language switch, the saved choice and the page at / (#109) in a real browser: the script at /
// sending a person on, a choice changing no other address, whole page loads, and a new tab.
//
// What / makes of each saved value is in tests/seo-shells.routes.test.ts, and the switch's names, links and
// saving in src/site/LanguageSwitch.test.tsx. The header's rows and the Menu drawer that holds the
// switch below lg are in site-menu.spec.ts. This build has the Malay pages (playwright.config.ts);
// one without them is checked in tests/seo-shells.build.test.ts and LanguageSwitch.off.test.tsx.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { forbidOffsite, newTabFrom } from "./page";
import { ready } from "./settle";
import { salaryLabels } from "./words";

/** The key the switch saves the language under (`src/site/saved-language.ts`). */
const LANGUAGE_KEY = "petawang-language";

/** Saves a language choice once, before the first visit, as the switch would have. */
const saveChoice = (page: Page, value: string) =>
	page.addInitScript(
		([key, v]) => {
			// Once: a later load must read what the page itself left.
			if (!sessionStorage.getItem("seeded")) {
				localStorage.setItem(key, v);
				sessionStorage.setItem("seeded", "1");
			}
		},
		[LANGUAGE_KEY, value],
	);

/** Marks this document, so a test can tell a whole page load (the mark is gone) from an in-app one. */
const mark = (page: Page) =>
	page.evaluate(() => {
		(window as unknown as { loadMark: boolean }).loadMark = true;
	});
const marked = (page: Page) =>
	page.evaluate(
		() => (window as unknown as { loadMark?: boolean }).loadMark === true,
	);

const theSwitch = (page: Page) => page.locator("header a[hreflang]");

const choice = (page: Page) =>
	page.evaluate((k) => localStorage.getItem(k), LANGUAGE_KEY);

for (const [saved, to] of [
	[null, "/salary"],
	["ms", "/ms/salary"],
] as const)
	test(`/ with ${saved === null ? "nothing" : `"${saved}"`} saved goes to ${to}, its query and fragment kept, leaving no / in the history`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		if (saved !== null) await saveChoice(page, saved);
		await page.goto("/?x=1#top");
		await expect(page).toHaveURL(
			(url) => url.pathname + url.search + url.hash === `${to}?x=1#top`,
		);
		await expect(page.locator("header")).toBeVisible();
		// Replaced, not pushed: the tab's blank start and this page, no / between them, so Back
		// doesn't return to / only to be sent on again.
		expect(await page.evaluate(() => history.length)).toBe(2);
		await page.goBack();
		expect(page.url()).toBe("about:blank");
		expect(offsite).toEqual([]);
	});

test("without scripts, shows a plain link to each language's Salary page", async ({
	browser,
}) => {
	const context = await browser.newContext({
		javaScriptEnabled: false,
	});
	const page = await context.newPage();
	const res = await page.goto("/");
	expect(res?.status()).toBe(200);
	await expect(page).toHaveURL(/\/$/);
	await expect(page.locator("html")).toHaveAttribute("lang", "en-MY");
	const english = page.getByRole("link", { name: "Go to the Salary page" });
	await expect(english).toBeVisible();
	await expect(english).toHaveAttribute("href", "/salary");
	const malay = page.getByRole("link", { name: "Bahasa Melayu" });
	await expect(malay).toBeVisible();
	await expect(malay).toHaveAttribute("href", "/ms/salary");
	await expect(malay).toHaveAttribute("hreflang", "ms");
	await expect(malay).toHaveAttribute("lang", "ms");
	await malay.click();
	await expect(page).toHaveURL(/\/ms\/salary$/);
	await context.close();
});
test("a shared link opens in its own language, whatever is saved, and leaves the choice as it was", async ({
	page,
}) => {
	await saveChoice(page, "ms");
	await page.goto("/epf");
	await expect(page.locator("header")).toBeVisible();
	expect(new URL(page.url()).pathname).toBe("/epf");
	await expect(page.locator("html")).toHaveAttribute("lang", "en-MY");
	expect(await choice(page)).toBe("ms");
});

test("the switch, by keyboard: a whole page load each way, Salary's details stay, and / then follows the choice", async ({
	page,
}) => {
	const offsite = forbidOffsite(page);
	await page.goto("/salary");
	const en = salaryLabels("/salary");
	await page.getByRole("textbox", { name: en.salary }).fill("5000");
	await page.getByRole("textbox", { name: en.age }).fill("30");
	await expect(
		page.getByRole("heading", { name: "Take-home a month", level: 2 }),
	).toBeVisible();
	for (const [path, lang] of [
		["/ms/salary", "ms-MY"],
		["/salary", "en-MY"],
	] as const) {
		await mark(page);
		await theSwitch(page).focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL((url) => url.pathname === path);
		await expect(page.locator("html")).toHaveAttribute("lang", lang);
		const W = salaryLabels(path);
		await expect(page.getByRole("textbox", { name: W.salary })).toHaveValue(
			/^RM\s5,000\.00$/,
		);
		await expect(page.getByRole("textbox", { name: W.age })).toHaveValue("30");
		expect(await marked(page)).toBe(false);
		await page.goto("/");
		await expect(page).toHaveURL((url) => url.pathname === path);
	}
	expect(offsite).toEqual([]);
});

test("a middle click opens the other language in a new tab and saves the choice, as a click does", async ({
	page,
}) => {
	await page.goto("/salary");
	await mark(page);
	await theSwitch(page).waitFor();
	await ready(page);
	expect(
		await newTabFrom(page, () => theSwitch(page).click({ button: "middle" })),
	).toBe("newTab /ms/salary");
	// This tab stayed where it was, and / now follows the choice.
	expect(new URL(page.url()).pathname).toBe("/salary");
	expect(await marked(page)).toBe(true);
	expect(await choice(page)).toBe("ms");
	await page.goto("/");
	await expect(page).toHaveURL(/\/ms\/salary$/);
});
