// Prefilled links in a real browser (#183, spec #181): the link's values leave the address and the
// history at once, stay in this tab only, and never travel in a request; the band above the page
// fits a phone and can be read in both themes. What each key fills, the notes, and what Save,
// Replace and Discard do to each saved list are in the unit tests (src/prefill, and each screen's
// prefill tests).

import type { Page, Request } from "@playwright/test";
import { axeViolations } from "./axe";
import { expect, test } from "./fixtures";
import { COMMITMENTS_KEY, savedRecord } from "./map";
import {
	SALARY_KEY,
	setTextSize,
	sideways,
	THEME_KEY,
	type Theme,
	WHAT_YOU_OWN_KEY,
} from "./page";

/** The band's words in each language. */
const WORDS = {
	en: {
		title: "These details came from a link",
		save: "Save as my details",
		saved: "Saved as your details on this device",
		unusable: "Some values in the link couldn't be used.",
	},
	ms: {
		title: "Butiran ini daripada pautan",
		replace: "Gantikan butiran saya",
		saved: "Disimpan sebagai butiran anda pada peranti ini",
		unusable: "Sebahagian nilai dalam pautan tidak dapat digunakan.",
	},
} as const;

/** Values no page would hold by chance, so finding them anywhere means the link's. */
const SALARY_LINK = "gross=5123.45&age=37&epf=67891";
/** A link that fills every page, and the values to look for in a request. */
const FULL_LINK = `${SALARY_LINK}&status=single&loan=car:706.71&card=3123.45&own=gold:8765.43&epfs=1234.56`;
const VALUES = [
	"5123",
	"67891",
	"706.71",
	"3123",
	"8765",
	"1234.56",
	"gross",
	"epf=",
	"loan=",
	"own=",
];

const band = (page: Page, name: string = WORDS.en.title) =>
	page.getByRole("region", { name });
/** The EPF retirement savings tile's figure (#421): `data-now` is the savings it starts from, in sen. */
const retire = (page: Page) => page.locator('[data-figure="retire"]');
const FROM_LINK = "6789100";

/** Every request the page makes from now on that carries a link value, with its body. */
function requestsWithValues(page: Page): string[] {
	const seen: string[] = [];
	page.on("request", (request: Request) => {
		const sent = `${request.url()} ${request.postData() ?? ""}`;
		if (VALUES.some((v) => sent.includes(v))) seen.push(sent);
	});
	return seen;
}

const stored = (page: Page, key: string) =>
	page.evaluate((k) => localStorage.getItem(k), key);

/** Saves details, one commitment and one thing owned, unlike any link's. */
const seedSaved = (page: Page) =>
	page.evaluate(
		(pairs) => {
			for (const [key, value] of pairs) localStorage.setItem(key, value);
		},
		[
			[SALARY_KEY, savedRecord()],
			[
				COMMITMENTS_KEY,
				JSON.stringify({
					lines: [
						{
							id: 1,
							kind: "house",
							amount: 150_000,
							name: "Rumah",
							enteredIn: "2026-01",
						},
					],
					guarantor: "no",
				}),
			],
			[
				WHAT_YOU_OWN_KEY,
				JSON.stringify({
					version: 5,
					items: [
						{
							id: 1,
							kind: "bank",
							name: "Kopi fund",
							asAt: "2026-01",
							value: 10_000,
						},
					],
				}),
			],
		],
	);

test("opening a link: the values show, the address and history lose them, and nothing is saved or sent", async ({
	page,
}) => {
	const sent = requestsWithValues(page);
	await page.goto("/salary");
	await page.goto(`/map?utm_source=chatgpt.com#${SALARY_LINK}`);
	await expect(band(page)).toBeVisible();
	await expect(retire(page)).toHaveAttribute("data-now", FROM_LINK);
	await expect(page).toHaveURL(/\/map\?utm_source=chatgpt\.com$/);
	expect(await stored(page, SALARY_KEY)).toBeNull();
	// No entry in this tab's history holds the link: Back goes to the page before it, and Forward
	// returns to Your map without it.
	await page.goBack();
	await expect(page).toHaveURL(/\/salary$/);
	await page.goForward();
	await expect(page).toHaveURL(/\/map\?utm_source=chatgpt\.com$/);
	await expect(band(page)).toBeVisible();
	expect(sent).toEqual([]);
});

test("a reload keeps the unsaved details, another tab doesn't see them, and once saved it does", async ({
	page,
	context,
}) => {
	await page.goto(`/map#${SALARY_LINK}`);
	await expect(band(page)).toBeVisible();
	await page.reload();
	await expect(band(page)).toBeVisible();
	await expect(retire(page)).toHaveAttribute("data-now", FROM_LINK);

	const other = await context.newPage();
	await other.goto("/map");
	await expect(
		other.getByRole("heading", { name: "Nothing on your map yet" }),
	).toBeVisible();
	await expect(band(other)).toHaveCount(0);

	// A tab in the background is slowed to seconds a step.
	await page.bringToFront();
	await page.getByRole("button", { name: WORDS.en.save }).click();
	await expect(page.locator(":focus")).toHaveText(WORDS.en.saved);
	await other.bringToFront();
	await other.reload();
	await expect(retire(other)).toHaveAttribute("data-now", FROM_LINK);
	await expect(band(other)).toHaveCount(0);
});

test("a second link opened over the page's address replaces the first, with no reload", async ({
	page,
}) => {
	await page.goto(`/map#${SALARY_LINK}`);
	await expect(retire(page)).toHaveAttribute("data-now", FROM_LINK);
	await page.evaluate(() => {
		location.hash = "gross=6000&age=40&epf=54321";
	});
	await expect(retire(page)).toHaveAttribute("data-now", "5432100");
	await expect(page).toHaveURL(/\/map$/);
});

test("in Malay: a link for every page follows from page to page and into English, unsaved until Replace, and none of it is sent", async ({
	page,
}) => {
	const sent = requestsWithValues(page);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto("/ms/what-you-own");
	await seedSaved(page);
	const keys = [SALARY_KEY, COMMITMENTS_KEY, WHAT_YOU_OWN_KEY];
	const all = () => Promise.all(keys.map((key) => stored(page, key)));
	const before = await all();

	await page.goto(`/ms/what-you-own?utm_source=chatgpt.com#${FULL_LINK}`);
	await expect(band(page, WORDS.ms.title)).toBeVisible();
	await expect(page).toHaveURL(/\/ms\/what-you-own\?utm_source=chatgpt\.com$/);
	const main = page.getByRole("main");
	await expect(main).toContainText("RM 8,765.43");
	await expect(main).not.toContainText("Kopi fund");

	for (const [path, figure] of [
		["/ms/commitments", "RM 706.71"],
		["/ms/salary", "RM 5,123.45"],
	]) {
		await page.goto(path);
		await expect(band(page, WORDS.ms.title), path).toBeVisible();
		await expect(main, path).toContainText(figure);
	}
	await page.goto("/ms/map");
	await expect(retire(page)).toHaveAttribute("data-now", FROM_LINK);
	await page.getByRole("link", { name: "English" }).first().click();
	await expect(page).toHaveURL(/\/map$/);
	await expect(band(page)).toBeVisible();
	await expect(retire(page)).toHaveAttribute("data-now", FROM_LINK);
	expect(await all()).toEqual(before);

	await page.goBack();
	await page.getByRole("button", { name: WORDS.ms.replace }).click();
	await expect(page.locator(":focus")).toHaveText(WORDS.ms.saved);
	const after = (await all()).map((record) => JSON.parse(record ?? "null"));
	expect(after[0]).toMatchObject({ salary: 512_345, age: 37 });
	expect(after[1].lines).toMatchObject([
		{ kind: "car", amount: 70_671 },
		{ kind: "card", amount: 312_345 },
	]);
	expect(after[2].items).toMatchObject([
		{ kind: "gold", value: 876_543 },
		{ kind: "epf" },
	]);
	expect(sent).toEqual([]);
});

/** Each page with its band at its longest: saved lists to replace, and values it can't use. */
const LONGEST = [
	["/salary", `${SALARY_LINK}&kids=x&year=2019`],
	["/map", `${FULL_LINK}&kids=x&year=2019`],
	["/commitments", "loan=car:706.71&card=3123.45&loan=boat:1"],
	[
		"/what-you-own",
		"own=asnb:12345.67&own=gold:8765.43&epfs=1234.56&own=boat:1",
	],
] as const;

for (const lang of ["en", "ms"] as const)
	test(`${lang}: the band fits a 320px phone with 200% text on every page, and scrolls away with the page`, async ({
		page,
	}) => {
		const prefix = lang === "ms" ? "/ms" : "";
		await page.setViewportSize({ width: 320, height: 900 });
		await setTextSize(page, 200);
		await page.goto(`${prefix}/salary`);
		await seedSaved(page);
		for (const [path, link] of LONGEST) {
			// From another page, so each link arrives on a fresh load.
			await page.goto("about:blank");
			await page.goto(`${prefix}${path}#${link}`);
			const shown = band(page, WORDS[lang].title);
			await expect(shown, path).toContainText(WORDS[lang].unusable);
			await page.evaluate(() => document.fonts.ready);
			expect(await sideways(page), path).toBe(0);
			await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
			await expect(shown, path).not.toBeInViewport();
		}
	});

for (const theme of ["light", "dark"] as const satisfies readonly Theme[])
	test(`axe finds nothing on the band or its confirmation, ${theme}`, async ({
		browser,
	}) => {
		const context = await browser.newContext({
			bypassCSP: true,
			viewport: { width: 390, height: 844 },
		});
		const page = await context.newPage();
		await page.addInitScript(
			([key, value]) => localStorage.setItem(key, value),
			[THEME_KEY, theme],
		);
		await page.goto("/commitments");
		await seedSaved(page);
		await page.goto("about:blank");
		await page.goto(`/commitments#${LONGEST[2][1]}`);
		await expect(band(page)).toContainText(WORDS.en.unusable);
		await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
		expect(await axeViolations(page)).toEqual([]);
		await band(page).getByRole("button", { name: "Discard" }).click();
		await expect(page.locator(":focus")).toContainText(
			"Link details discarded.",
		);
		expect(await axeViolations(page)).toEqual([]);
		await context.close();
	});
