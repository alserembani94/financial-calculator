// The language switch, the saved choice and the page at / (#109), in a build with the Malay pages
// (playwright.config.ts builds with MALAY_PAGES=on). Production before launch has neither: its
// build is checked in tests/seo-shells.test.ts and src/site/LanguageSwitch.off.test.tsx.

import type { Browser, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { blockStorage, mapRecord } from "./map";
import { forbidOffsite, SALARY_KEY, setTextSize, sideways } from "./page";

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

test.describe("the page at /", () => {
	for (const [saved, to] of [
		[null, "/salary"],
		["en", "/salary"],
		["ms", "/ms/salary"],
		["bahasa", "/salary"],
		["MS", "/salary"],
		["//evil.example", "/salary"],
	] as const)
		test(`with ${saved === null ? "nothing" : `"${saved}"`} saved, goes to ${to}, leaving no / in the history`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			if (saved !== null) await saveChoice(page, saved);
			const documents: string[] = [];
			page.on("framenavigated", (f) => {
				if (f === page.mainFrame()) documents.push(new URL(f.url()).pathname);
			});
			await page.goto("/");
			await expect(page).toHaveURL(new RegExp(`${to.replaceAll("/", "\\/")}$`));
			await expect(page.locator("header")).toBeVisible();
			expect(documents.at(-1)).toBe(to);
			// Replaced, not pushed: the tab's blank start and this page, no / between them, so Back
			// doesn't return to / only to be sent on again.
			expect(await page.evaluate(() => history.length)).toBe(2);
			await page.goBack();
			expect(page.url()).toBe("about:blank");
			expect(offsite).toEqual([]);
		});

	test("keeps the query and fragment, as the 302 without the Malay pages keeps the query", async ({
		page,
	}) => {
		await saveChoice(page, "ms");
		await page.goto("/?x=1#top");
		await expect(page).toHaveURL(/\/ms\/salary\?x=1#top$/);
		await expect(page.locator("header")).toBeVisible();
	});

	test("with storage blocked, goes to /salary and throws nothing", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (e) => errors.push(e.message));
		await blockStorage(page);
		await page.goto("/");
		await expect(page).toHaveURL(/\/salary$/);
		await expect(page.locator("header")).toBeVisible();
		expect(errors).toEqual([]);
	});

	test("without scripts, shows a plain link to each language's Salary page", async ({
		browser,
	}) => {
		const context = await (browser as Browser).newContext({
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
});

test.describe("shared links open in their own language, whatever is saved", () => {
	for (const [saved, path, lang] of [
		["ms", "/salary", "en-MY"],
		["ms", "/epf", "en-MY"],
		["en", "/ms/epf", "ms-MY"],
		["en", "/ms/salary", "ms-MY"],
	] as const)
		test(`${path} with "${saved}" saved`, async ({ page }) => {
			await saveChoice(page, saved);
			await page.goto(path);
			await expect(page.locator("header")).toBeVisible();
			await expect(page).toHaveURL(
				new RegExp(`${path.replaceAll("/", "\\/")}$`),
			);
			await expect(page.locator("html")).toHaveAttribute("lang", lang);
			// Visiting doesn't change the choice: only the switch does.
			expect(
				await page.evaluate((k) => localStorage.getItem(k), LANGUAGE_KEY),
			).toBe(saved);
		});
});

test.describe("the switch", () => {
	test("round trip on Your map: a whole page load each way, saving the choice, and the savings stay", async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		await page.goto("/map");
		// Saved once, as Salary and Your map save it: not re-seeded on each load.
		const record = mapRecord({ salary: 5000, age: 30, savings: 30000 });
		await page.evaluate(
			([k, v]) => localStorage.setItem(k, v),
			[SALARY_KEY, record],
		);
		await page.reload();
		const savings = page.getByRole("textbox", { name: "Akaun Persaraan now" });
		await expect(savings).toHaveValue(/^RM\s30,000\.00$/);
		await mark(page);

		await expect(theSwitch(page)).toHaveAccessibleName("Bahasa Melayu");
		await theSwitch(page).click();
		await expect(page).toHaveURL(/\/ms\/map$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "ms-MY");
		await expect(savings).toHaveValue(/^RM\s30,000\.00$/);
		expect(await marked(page)).toBe(false);
		expect(
			await page.evaluate((k) => localStorage.getItem(k), LANGUAGE_KEY),
		).toBe("ms");
		await mark(page);

		await expect(theSwitch(page)).toHaveAccessibleName("English");
		await theSwitch(page).click();
		await expect(page).toHaveURL(/\/map$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "en-MY");
		await expect(savings).toHaveValue(/^RM\s30,000\.00$/);
		expect(await marked(page)).toBe(false);
		expect(
			await page.evaluate((k) => localStorage.getItem(k), LANGUAGE_KEY),
		).toBe("en");
		// The record itself untouched.
		expect(
			await page.evaluate((k) => localStorage.getItem(k), SALARY_KEY),
		).toBe(record);
		expect(offsite).toEqual([]);
	});

	test("a middle click opens the other language in a new tab and saves the choice, as a click does", async ({
		page,
		context,
	}) => {
		await page.goto("/salary");
		await mark(page);
		const opened = context.waitForEvent("page");
		await theSwitch(page).click({ button: "middle" });
		const tab = await opened;
		await tab.waitForLoadState();
		expect(new URL(tab.url()).pathname).toBe("/ms/salary");
		await tab.close();
		// This tab stayed where it was, and / now follows the choice.
		expect(new URL(page.url()).pathname).toBe("/salary");
		expect(await marked(page)).toBe(true);
		expect(
			await page.evaluate((k) => localStorage.getItem(k), LANGUAGE_KEY),
		).toBe("ms");
		await page.goto("/");
		await expect(page).toHaveURL(/\/ms\/salary$/);
	});

	test("round trip on Salary by keyboard: Details stay, and / then follows the choice", async ({
		page,
	}) => {
		await page.goto("/salary");
		await page.getByRole("textbox", { name: "Monthly salary" }).fill("5000");
		await page.getByRole("textbox", { name: "Age" }).fill("30");
		await expect(
			page.getByRole("heading", { name: "Take-home a month", level: 2 }),
		).toBeVisible();
		await theSwitch(page).focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/ms\/salary$/);
		await expect(
			page.getByRole("textbox", { name: "Monthly salary" }),
		).toHaveValue(/^RM\s5,000\.00$/);
		await expect(page.getByRole("textbox", { name: "Age" })).toHaveValue("30");
		await page.goto("/");
		await expect(page).toHaveURL(/\/ms\/salary$/);
		await theSwitch(page).focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/salary$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "en-MY");
		await page.goto("/");
		await expect(page).toHaveURL(/\/salary$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "en-MY");
	});

	test("on the 404 pages, a direct visit opens the other language's 404 page", async ({
		page,
	}) => {
		// The preview answers as the host does: 404.html with a 404 (vite.config.ts).
		const res = await page.goto("/no-such-page");
		expect(res?.status()).toBe(404);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			"Page not found",
		);
		await expect(theSwitch(page)).toHaveAttribute("href", "/ms/no-such-page");
		await theSwitch(page).click();
		await expect(page).toHaveURL(/\/ms\/no-such-page$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "ms-MY");
		await expect(theSwitch(page)).toHaveAttribute("href", "/no-such-page");
	});

	test("shows the full name from 40.5rem, and BM under it, keeping the full name as its name", async ({
		page,
	}) => {
		for (const [width, shown] of [
			[1280, "Bahasa Melayu"],
			[648, "Bahasa Melayu"],
			[647, "BM"],
			[600, "BM"],
			[320, "BM"],
		] as const) {
			await page.setViewportSize({ width, height: 700 });
			await page.goto("/salary");
			const link = theSwitch(page);
			await expect(link, `${width}`).toHaveAccessibleName("Bahasa Melayu");
			// What shows: the span with a visible box (sr-only clips the other to 1px).
			const seen = await link.locator("span").evaluateAll((spans) =>
				spans
					.filter((s) => {
						const b = s.getBoundingClientRect();
						return b.width > 1 && b.height > 1;
					})
					.map((s) => s.textContent),
			);
			expect(seen, `${width}`).toEqual([shown]);
			// A 44px target on a phone, as Change display's button has.
			const box = await link.boundingBox();
			expect(box?.height, `${width}`).toBeGreaterThanOrEqual(44);
		}
	});
});

/**
 * Every page's header at 320px: with 100% text, the wordmark, the switch and Change display on
 * one row. With 200% text the wordmark alone is nearly the column's width, so Change display
 * already sat under it before #109 (spec #13 §8): the switch and Change display share that second
 * row, and the allowance fails if the wordmark and Change display would fit on one. Nothing
 * scrolls sideways. Salary with no breakdown: with one, Edit details joins the actions
 * (a11y.spec.ts).
 */
test.describe("one header row at 320px", () => {
	for (const path of [
		"/salary",
		"/map",
		"/epf",
		"/about",
		"/no-such-page",
		"/ms/salary",
		"/ms/map",
		"/ms/pcb",
		"/ms/about",
		"/ms/no-such-page",
	])
		test(`${path}, with 100% and 200% text`, async ({ page }) => {
			for (const textSize of [100, 200]) {
				await page.setViewportSize({ width: 320, height: 640 });
				await setTextSize(page, textSize);
				await page.goto(path);
				// The page asked for, not another it was sent on to.
				expect(new URL(page.url()).pathname).toBe(path);
				const header = page.locator("header");
				const [wordmark, language, display] = await Promise.all(
					[
						header.getByRole("link").first(),
						theSwitch(page),
						header.getByRole("button", { name: "Change display" }),
					].map(async (l) => {
						const b = await l.boundingBox();
						if (!b) throw new Error(`${path}: not shown`);
						return b;
					}),
				);
				const middle = (b: { y: number; height: number }) => b.y + b.height / 2;
				const key = `${textSize}%`;
				expect(
					Math.abs(middle(language) - middle(display)),
					key,
				).toBeLessThanOrEqual(1);
				if (textSize === 100)
					expect(
						Math.abs(middle(wordmark) - middle(language)),
						key,
					).toBeLessThanOrEqual(1);
				else {
					const column = await header.locator(":scope > div").evaluate((d) => {
						const s = getComputedStyle(d);
						return (
							d.clientWidth -
							Number.parseFloat(s.paddingLeft) -
							Number.parseFloat(s.paddingRight)
						);
					});
					// The wordmark beside Change display alone, as before #109, wouldn't fit either.
					expect(wordmark.width + display.width, key).toBeGreaterThan(column);
					expect(middle(wordmark), key).toBeLessThan(middle(language));
				}
				expect(await sideways(page), key).toBe(0);
			}
		});
});
