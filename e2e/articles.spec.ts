// An article page in a real browser (#165, ADR-0009): its text is in the HTML the host serves,
// readable with JavaScript off, and the app still mounts on top of it, under the enforced policy.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { articlePages, loadArticles } from "../articles";
import { expect, test } from "./fixtures";
import { forbidOffsite } from "./page";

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

test("an article that doesn't exist gets the 404 page", async ({ page }) => {
	const res = await page.goto("/articles/no-such-article");
	expect(res?.status()).toBe(404);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"Page not found",
	);
});
