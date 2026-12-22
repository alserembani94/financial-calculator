// The language switch, the saved choice and the page at / (#109), in a build with the Malay pages
// (playwright.config.ts builds with MALAY_PAGES=on). A build with the launch switch off has neither:
// its build is checked in tests/seo-shells.test.ts and src/site/LanguageSwitch.off.test.tsx.

import type { Browser, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { blockStorage, mapRecord } from "./map";
import {
	forbidOffsite,
	SALARY_KEY,
	setTextSize,
	sideways,
	WHAT_YOU_OWN_KEY,
} from "./page";
import { ready } from "./settle";
import { MAP_LABELS, salaryLabels, siteWords } from "./words";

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
		// The EPF tile's title is in the page's language (#112, #421), its savings now RM 30,000 in each.
		const savings = (lang: "en" | "ms") =>
			page.locator('[data-tile="retire"]', {
				has: page.getByRole("heading", { name: MAP_LABELS[lang].retire }),
			});
		const now = '[data-figure="retire"]';
		await expect(savings("en").locator(now)).toHaveAttribute(
			"data-now",
			"3000000",
		);
		await mark(page);

		await expect(theSwitch(page)).toHaveAccessibleName("BM Bahasa Melayu");
		await theSwitch(page).click();
		await expect(page).toHaveURL(/\/ms\/map$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "ms-MY");
		await expect(savings("ms").locator(now)).toHaveAttribute(
			"data-now",
			"3000000",
		);
		await expect(savings("en")).toHaveCount(0);
		expect(await marked(page)).toBe(false);
		expect(
			await page.evaluate((k) => localStorage.getItem(k), LANGUAGE_KEY),
		).toBe("ms");
		await mark(page);

		await expect(theSwitch(page)).toHaveAccessibleName("EN English");
		await theSwitch(page).click();
		await expect(page).toHaveURL(/\/map$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "en-MY");
		await expect(savings("en").locator(now)).toHaveAttribute(
			"data-now",
			"3000000",
		);
		await expect(savings("ms")).toHaveCount(0);
		expect(await marked(page)).toBe(false);
		expect(
			await page.evaluate((k) => localStorage.getItem(k), LANGUAGE_KEY),
		).toBe("en");
		// The details untouched. The figure is What you own's EPF since #311: carried there from
		// Salary's record on the first load, and kept there as it was entered; Salary's record keeps
		// it too, for older builds (CR311-2).
		expect(
			JSON.parse(
				(await page.evaluate((k) => localStorage.getItem(k), SALARY_KEY)) ??
					"null",
			),
		).toEqual(JSON.parse(record));
		const own = JSON.parse(
			(await page.evaluate((k) => localStorage.getItem(k), WHAT_YOU_OWN_KEY)) ??
				"null",
		);
		expect(own?.items?.[0]).toMatchObject({
			kind: "epf",
			epf: { persaraan: 3_000_000, sejahtera: 0, fleksibel: 0 },
			enteredOn: JSON.parse(record).savingsNow.enteredOn,
		});
		expect(offsite).toEqual([]);
	});

	test("a middle click opens the other language in a new tab and saves the choice, as a click does", async ({
		page,
		context,
	}) => {
		await page.goto("/salary");
		await mark(page);
		await theSwitch(page).waitFor();
		await ready(page);
		// 20 s for the tab, not the 5 s an action gets: on CI it sometimes hadn't opened by then, and
		// why isn't known (#155).
		const opened = context.waitForEvent("page", { timeout: 20_000 });
		await theSwitch(page).click({ button: "middle" });
		const tab = await opened;
		// Waits for the address: a new tab is about:blank at first.
		await expect(tab).toHaveURL(/\/ms\/salary$/);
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
		const ms = salaryLabels("/ms/salary");
		await expect(page.getByRole("textbox", { name: ms.salary })).toHaveValue(
			/^RM\s5,000\.00$/,
		);
		await expect(page.getByRole("textbox", { name: ms.age })).toHaveValue("30");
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

	test("shows the full name at every width: in the header from 1160px, in the Menu drawer below (#122)", async ({
		page,
	}) => {
		for (const width of [1280, 1160, 1159, 648, 600, 320]) {
			await page.setViewportSize({ width, height: 700 });
			await page.goto("/salary");
			const menu = page
				.locator("header")
				.getByRole("button", { name: "Menu", exact: true });
			const link =
				width >= 1160
					? theSwitch(page)
					: page.getByRole("dialog", { name: "Menu" }).locator("a[hreflang]");
			if (width >= 1160) await expect(menu, `${width}`).toBeHidden();
			else {
				await expect(theSwitch(page), `${width}`).toBeHidden();
				await menu.click();
			}
			// The header shows the short name, which starts its name (#217, QA217-1); the drawer has
			// room for the full one.
			await expect(link, `${width}`).toHaveAccessibleName(
				width >= 1160 ? "BM Bahasa Melayu" : "Bahasa Melayu",
			);
			if (width < 1160)
				await expect(link, `${width}`).toHaveText("Bahasa Melayu");
			// A 44px target, as Change display's button and the drawer's links are.
			const box = await link.boundingBox();
			expect(box?.height, `${width}`).toBeGreaterThanOrEqual(44);
		}
	});
});

/**
 * Every page's header at 320px (#122): with 100% text and nothing saved, Salary's wordmark and Menu
 * on one row; every other page has Add details beside Menu, the two on one row, beside the wordmark
 * or under it (where they wrap depends on how the machine renders text; site-menu.spec.ts has them
 * on one row with the wordmark from 360px). With 200% text the wordmark alone is nearly the
 * column's width, so Menu sits under it, as Change display did before (spec #13 §8): the allowance
 * fails if the wordmark and Menu would fit on one row. Nothing scrolls sideways.
 */
test.describe("one header row at 320px", () => {
	for (const path of [
		"/salary",
		"/commitments",
		"/map",
		"/epf",
		"/ccris",
		"/interest",
		"/reliefs",
		"/savings-and-investments",
		"/check-a-firm",
		"/about",
		"/no-such-page",
		"/ms/salary",
		"/ms/commitments",
		"/ms/map",
		"/ms/pcb",
		"/ms/ccris",
		"/ms/interest",
		"/ms/reliefs",
		"/ms/savings-and-investments",
		"/ms/check-a-firm",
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
				const [wordmark, menu] = await Promise.all(
					[
						header.getByRole("link").first(),
						header.getByRole("button", { name: "Menu", exact: true }),
					].map(async (l) => {
						const b = await l.boundingBox();
						if (!b) throw new Error(`${path}: not shown`);
						return b;
					}),
				);
				const middle = (b: { y: number; height: number }) => b.y + b.height / 2;
				const key = `${textSize}%`;
				// The language link isn't in the phone header: it's in the Menu drawer.
				await expect(theSwitch(page), key).toBeHidden();
				if (textSize === 100 && /\/salary$/.test(path))
					expect(
						Math.abs(middle(wordmark) - middle(menu)),
						key,
					).toBeLessThanOrEqual(1);
				else if (textSize === 100) {
					const add = await header
						.getByRole("link", { name: siteWords(path).NAV.add })
						.boundingBox();
					expect(add, key).not.toBeNull();
					expect(
						Math.abs(middle(menu) - middle(add ?? menu)),
						key,
					).toBeLessThanOrEqual(1);
				} else {
					const column = await header.locator(":scope > div").evaluate((d) => {
						const s = getComputedStyle(d);
						return (
							d.clientWidth -
							Number.parseFloat(s.paddingLeft) -
							Number.parseFloat(s.paddingRight)
						);
					});
					// The wordmark beside Menu wouldn't fit, even with Menu reaching 8px into the gutter.
					expect(wordmark.width + 8 + menu.width - 8, key).toBeGreaterThan(
						column,
					);
					expect(middle(wordmark), key).toBeLessThan(middle(menu));
				}
				expect(await sideways(page), key).toBe(0);
			}
		});
});
