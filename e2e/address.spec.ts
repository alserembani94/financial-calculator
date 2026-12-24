// The Salary screen's own address (#29). A visit to / gets the page at / (#109), which sends a
// person to their saved language's Salary page: language.spec.ts, and headers.spec.ts's wrangler
// block (a build without the Malay pages keeps the host's 302 to /salary). Here: the app's own
// redirect, for a navigation to / inside the app.

import type { Page } from "@playwright/test";
import { malayTwins } from "../src/seo/pages";
import { expect, test } from "./fixtures";
import { forbidOffsite } from "./page";
import { MALAY_HEADINGS, salaryLabels, siteWords } from "./words";

const salary = { name: "Monthly salary" } as const;

test("a navigation to / inside the app lands on /salary without a reload", async ({
	page,
}) => {
	await page.goto("/salary");
	await page.getByRole("textbox", salary).fill("5000");
	// Marks this document: a reload would lose it, and the field's value with it.
	await page.evaluate(() => {
		(window as unknown as { stayed: boolean }).stayed = true;
		history.pushState(null, "", "/");
		dispatchEvent(new PopStateEvent("popstate"));
	});
	await expect(page).toHaveURL(/\/salary$/);
	expect(
		await page.evaluate(
			() => (window as unknown as { stayed?: boolean }).stayed,
		),
	).toBe(true);
	// The value as typed, still focused: a reload would have emptied the field.
	await expect(page.getByRole("textbox", salary)).toHaveValue("5000");
});

// Your map's own address (#88, #94): /map opens there with its own title, and its links to and
// from Salary move inside the app, so nothing entered is lost to a reload.

/** Marks this document: a reload would lose the mark. */
const mark = (page: Page) =>
	page.evaluate(() => {
		(window as unknown as { stayed: boolean }).stayed = true;
	});
const stayed = (page: Page) =>
	page.evaluate(() => (window as unknown as { stayed?: boolean }).stayed);

const MAP_TITLE = "Your map: your money on one screen · Petawang";

test("/map opens at /map with its own title, and Add your salary goes to /salary in the app", async ({
	page,
}) => {
	await page.goto("/map");
	await expect(page).toHaveURL(/\/map$/);
	await expect(page).toHaveTitle(MAP_TITLE);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your map");
	await mark(page);
	await page.getByRole("link", { name: "Add your salary" }).click();
	await expect(page).toHaveURL(/\/salary$/);
	expect(await stayed(page)).toBe(true);
});

test("from the breakdown, See Your map goes to /map in the app, and Back to your salary returns", async ({
	page,
}) => {
	await page.goto("/salary");
	await page.getByRole("textbox", salary).fill("5000");
	await page.getByRole("textbox", { name: "Age" }).fill("30");
	// At the default 1280px the breakdown sits beside the form, with no See your breakdown to press.
	const toMap = page.getByRole("link", { name: "See Your map" });
	await toMap.waitFor();
	await expect(
		page.getByRole("button", { name: "See your breakdown" }),
	).toHaveCount(0);
	await mark(page);
	await toMap.click();
	await expect(page).toHaveURL(/\/map$/);
	await expect(page).toHaveTitle(MAP_TITLE);
	// The Details just typed reach Your map: its EPF tile asks for EPF savings on What you own (#421).
	await expect(
		page.locator('[data-tile="retire"] a[href="/what-you-own#edit-epf"]'),
	).toBeVisible();
	expect(await stayed(page)).toBe(true);
	await page.getByRole("link", { name: "Back to your salary" }).click();
	await expect(page).toHaveURL(/\/salary$/);
	await expect(page.getByRole("textbox", salary)).toHaveValue(
		/^RM\s5,000\.00$/,
	);
	expect(await stayed(page)).toBe(true);
});

// The Malay pages (#108): each English page's twin under /ms is the same screen, in a page whose
// language is Malay. Every page's words are Malay: Salary (#110), the education pages and About (#111), Your map (#112).
const SLUGS = [
	"salary",
	"epf",
	"socso",
	"eis",
	"pcb",
	"about",
	"map",
	// What is CCRIS? (#224) and How loan interest works (#225).
	"ccris",
	"interest",
	// How tax relief works (#334).
	"reliefs",
	// Kinds of savings and investments (#308).
	"savings-and-investments",
	// How to check a firm or scheme (#321).
	"check-a-firm",
];
/** The Malay h1 of each page whose Malay copy is written. */
const MALAY_H1: Record<string, string> = {
	salary: salaryLabels("/ms/salary").heading,
	...MALAY_HEADINGS,
};

/** Each Malay page's title, from the registry's Malay twins (#113). */
const MALAY_TITLE: Record<string, string> = Object.fromEntries(
	malayTwins().map((t) => [t.id.replace(/^ms-/, ""), t.title]),
);

test("every page's Malay twin at /ms/<slug> opens the same screen, in ms-MY, with its links under /ms, and neither asks another site for anything", async ({
	page,
}) => {
	const offsite = forbidOffsite(page);
	for (const slug of SLUGS) {
		await page.goto(`/${slug}`);
		const heading = await page.getByRole("heading", { level: 1 }).textContent();
		const title = await page.title();
		await page.goto(`/ms/${slug}`);
		await expect(page).toHaveURL(new RegExp(`/ms/${slug}$`));
		await expect(page.locator("html"), slug).toHaveAttribute("lang", "ms-MY");
		await expect(page.getByRole("heading", { level: 1 }), slug).toHaveText(
			MALAY_H1[slug] ?? heading ?? "",
		);
		// Its own Malay title (#113), not the English page's.
		expect(MALAY_TITLE[slug], slug).not.toBe(title);
		await expect(page, slug).toHaveTitle(MALAY_TITLE[slug]);
		// Every link but the language switch's, which goes to the English twin by design (#109).
		const hrefs = await page
			.locator("a[href^='/']:not([hreflang])")
			.evaluateAll((links) => links.map((a) => a.getAttribute("href")));
		for (const href of hrefs.filter(
			(h) => h !== "/rules.json" && h !== "/llms.txt",
		))
			expect(href, slug).toMatch(/^\/ms(?:\/|$)/);
		await expect(page.locator("a[hreflang]"), slug).toHaveAttribute(
			"href",
			`/${slug}`,
		);
	}
	expect(offsite).toEqual([]);
});

test("a link on a Malay page moves inside the app and stays in Malay", async ({
	page,
}) => {
	await page.goto("/ms/salary");
	await mark(page);
	await page
		.getByRole("link", { name: siteWords("/ms").FOOTER.links.epf, exact: true })
		.click();
	await expect(page).toHaveURL(/\/ms\/epf$/);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		MALAY_HEADINGS.epf,
	);
	expect(await stayed(page)).toBe(true);
	await expect(page.locator("html")).toHaveAttribute("lang", "ms-MY");
});

/**
 * Records every title the page sets from now on, as `document.title` is set (the root route's way,
 * src/routes/__root.tsx), so a test sees a wrong title that a later one replaced, which
 * `toHaveTitle`'s retries would hide (QA11-1).
 */
const recordTitles = (page: Page) =>
	page.evaluate(() => {
		const titles: string[] = [];
		(window as unknown as { titles: string[] }).titles = titles;
		const own = Object.getOwnPropertyDescriptor(
			Document.prototype,
			"title",
		) as PropertyDescriptor;
		Object.defineProperty(document, "title", {
			configurable: true,
			get() {
				return own.get?.call(this);
			},
			set(value: string) {
				titles.push(value);
				own.set?.call(this, value);
			},
		});
	});

/** The titles set since the last call, and empties the record. */
const titlesSet = (page: Page) =>
	page.evaluate(() =>
		(window as unknown as { titles: string[] }).titles.splice(0),
	);

test("after an in-app navigation between Malay pages, the tab's title is the Malay page's at every step, the not-found page's included (#113)", async ({
	page,
}) => {
	/** Opens /ms/salary and starts recording, once its first load has set its own title. */
	const open = async () => {
		await page.goto("/ms/salary");
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			MALAY_H1.salary,
		);
		await expect(page).toHaveTitle(MALAY_TITLE.salary);
		await mark(page);
		await recordTitles(page);
	};
	await open();
	const go = (path: string) =>
		page.evaluate((to) => {
			history.pushState(null, "", to);
			dispatchEvent(new PopStateEvent("popstate"));
		}, path);
	for (const slug of [...SLUGS.filter((s) => s !== "salary"), "salary"]) {
		await go(`/ms/${slug}`);
		await expect(page).toHaveURL(new RegExp(`/ms/${slug}$`));
		await expect(page.getByRole("heading", { level: 1 }), slug).toHaveText(
			MALAY_H1[slug],
		);
		await expect(page, slug).toHaveTitle(MALAY_TITLE[slug]);
		// Every title set on the way is this page's: none English, none another page's.
		const set = await titlesSet(page);
		expect(set.length, slug).toBeGreaterThan(0);
		expect(new Set(set), slug).toEqual(new Set([MALAY_TITLE[slug]]));
	}
	await go("/ms/tiada");
	await expect(page).toHaveTitle(MALAY_TITLE["not-found"]);
	expect(new Set(await titlesSet(page))).toEqual(
		new Set([MALAY_TITLE["not-found"]]),
	);
	expect(await stayed(page)).toBe(true);
	// A link the app follows itself: the footer's, to the Malay EPF page.
	await open();
	// Anything set before the click is Salary's own.
	for (const title of await titlesSet(page))
		expect(title).toBe(MALAY_TITLE.salary);
	await page
		.getByRole("contentinfo")
		.locator('a[href="/ms/epf"]')
		.first()
		.click();
	await expect(page).toHaveURL(/\/ms\/epf$/);
	await expect(page).toHaveTitle(MALAY_TITLE.epf);
	expect(new Set(await titlesSet(page))).toEqual(new Set([MALAY_TITLE.epf]));
	expect(await stayed(page)).toBe(true);
});
