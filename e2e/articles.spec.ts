// An article page in a real browser (#165, ADR-0009): its text is in the HTML the host serves,
// readable with JavaScript off, and the app still mounts on top of it, under the enforced policy.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { articlePages, loadArticles } from "../articles";
import { expect, test } from "./fixtures";
import { forbidOffsite, setTextSize, sideways } from "./page";

const PATH = "/articles/belanjawan-2027";
const TITLE = "What Budget 2027 means for your Petawang numbers";
const [entry] = articlePages(loadArticles().articles);
const dist = join(import.meta.dirname, "../dist");
/** Text from the middle of the article's body, a table cell and its sources. */
const TEXTS = [
	"Everyone who pays income tax gets a fixed amount of income that isn't taxed",
	"about RM2,179",
	"Budget 2027 infographics",
];

test("the built page holds the article's text in #app (ADR-0009)", () => {
	const html = readFileSync(join(dist, entry.file), "utf8");
	const app = html.slice(html.indexOf('<div id="app">'));
	expect(app).toContain(`<h1 class="font-display text-title-lg">${TITLE}</h1>`);
	for (const text of TEXTS) expect(app).toContain(text);
	expect(app).toContain(entry.body as string);
});

test("the app mounts on the article's text, under the policy, with nothing sent off the machine", async ({
	page,
}) => {
	const offsite = forbidOffsite(page);
	const res = await page.goto(PATH);
	expect(res?.status()).toBe(200);
	await expect(page).toHaveTitle(`${TITLE} · Petawang`);
	// The app's header is there: it mounted.
	await expect(
		page.getByRole("button", { name: "Change display" }),
	).toBeVisible();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
	await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
	for (const text of TEXTS)
		await expect(page.getByText(text, { exact: false }).first()).toBeVisible();
	// One article, not the static one and the app's side by side.
	await expect(page.locator("article")).toHaveCount(1);
	expect(offsite).toEqual([]);
});

test("the text is there with JavaScript off, though nothing is promised beyond it", async ({
	browser,
}) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	const res = await page.goto(PATH);
	expect(res?.status()).toBe(200);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
	for (const text of TEXTS)
		await expect(page.getByText(text, { exact: false }).first()).toBeVisible();
	// The app didn't run: no header.
	await expect(
		page.getByRole("button", { name: "Change display" }),
	).toHaveCount(0);
	await context.close();
});

// The table is wider than a phone: it scrolls on its own, and the page never scrolls sideways
// (spec #163, story 35; QA165-1). Measured on the whole document, not the table (#91, PM91-1).
for (const width of [320, 375])
	for (const text of [100, 200])
		test(`no sideways scroll at ${width}px with ${text}% text, with the app and without it`, async ({
			browser,
		}) => {
			for (const javaScriptEnabled of [true, false]) {
				const context = await browser.newContext({ javaScriptEnabled });
				const page = await context.newPage();
				await page.setViewportSize({ width, height: 900 });
				await setTextSize(page, text);
				await page.goto(PATH);
				if (javaScriptEnabled)
					await expect(page.locator("footer")).toBeVisible();
				await expect(page.getByText("about RM2,179")).toBeAttached();
				expect(await sideways(page), `JavaScript ${javaScriptEnabled}`).toBe(0);
				await context.close();
			}
		});

test("an article that doesn't exist gets the 404 page", async ({ page }) => {
	const res = await page.goto("/articles/no-such-article");
	expect(res?.status()).toBe(404);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"Page not found",
	);
});
