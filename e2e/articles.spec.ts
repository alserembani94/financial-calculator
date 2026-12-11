// An article page in a real browser (#165, ADR-0009): its text is in the HTML the host serves,
// readable with JavaScript off, and the app still mounts on top of it, under the enforced policy.

import { readdirSync, readFileSync } from "node:fs";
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
	expect(app).toContain(
		`<h1 class="hyphens-auto font-display text-title-lg wrap-break-word">${TITLE}</h1>`,
	);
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

// The Malay twin and the list pages (#166).
const ms = articlePages(loadArticles().articles).find((p) => p.lang === "ms");
const MS_TITLE = "Belanjawan 2027: Apa yang berubah dalam kiraan gaji anda";

test("the built Malay page holds its Malay text in #app, in ms-MY (ADR-0009)", () => {
	if (!ms) throw new Error("no Malay article");
	expect(ms.file).toBe("ms/articles/belanjawan-2027.html");
	const html = readFileSync(join(dist, ms.file), "utf8");
	expect(html).toContain('<html lang="ms-MY">');
	// The title alone: with " · Petawang" it would be over 60 characters (articleTitle, #168).
	expect(html).toContain(`<title>${MS_TITLE}</title>`);
	const app = html.slice(html.indexOf('<div id="app">'));
	expect(app).toContain(ms.body as string);
	expect(app).toContain("Infografik Belanjawan 2027");
});

test("the Malay article is served, and the app mounts on it in Malay", async ({
	page,
}) => {
	const offsite = forbidOffsite(page);
	const res = await page.goto("/ms/articles/belanjawan-2027");
	expect(res?.status()).toBe(200);
	await expect(page).toHaveTitle(MS_TITLE);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(MS_TITLE);
	await expect(
		page.getByRole("button", { name: "Tukar paparan" }),
	).toBeVisible();
	await expect(page.locator("article")).toHaveCount(1);
	expect(offsite).toEqual([]);
});

for (const [path, title, heading, entry] of [
	[
		"/articles",
		"Articles · Petawang",
		"Articles",
		"What Budget 2027 means for your Petawang numbers",
	],
	["/ms/articles", "Artikel · Petawang", "Artikel", MS_TITLE],
] as const)
	test(`${path}: the list, served with its own shell, links each article in its language`, async ({
		page,
	}) => {
		const res = await page.goto(path);
		expect(res?.status()).toBe(200);
		await expect(page).toHaveTitle(title);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
		// Each article's link is "Read the article", described by its title (#167).
		await page
			.getByRole("link", {
				name: path.startsWith("/ms") ? "Baca artikel" : "Read the article",
			})
			.and(page.getByRole("link", { description: entry }))
			.click();
		await expect(page).toHaveURL(new RegExp(`${path}/belanjawan-2027$`));
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(entry);
	});

// The language switch opens the twin, on an article and on a list (#166; PM165-1's 404 is gone).
for (const [from, to, name, h1] of [
	[
		"/articles/belanjawan-2027",
		"/ms/articles/belanjawan-2027",
		"Bahasa Melayu",
		MS_TITLE,
	],
	[
		"/ms/articles/belanjawan-2027",
		"/articles/belanjawan-2027",
		"English",
		TITLE,
	],
	["/articles", "/ms/articles", "Bahasa Melayu", "Artikel"],
	["/ms/articles", "/articles", "English", "Articles"],
] as const)
	test(`the language switch on ${from} opens ${to}`, async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto(from);
		const link = page.locator("header a[hreflang]");
		// The short name, then the full one (#217).
		await expect(link).toHaveAccessibleName(new RegExp(`^(BM|EN) ${name}$`));
		await expect(link).toHaveAttribute("href", to);
		const [res] = await Promise.all([
			page.waitForResponse((r) => new URL(r.url()).pathname === to),
			link.click(),
		]);
		expect(res.status()).toBe(200);
		await expect(page).toHaveURL(new RegExp(`${to}$`));
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
	});

// Only the list pages load the list (CR166-1): every article's title and description, in both
// languages, would otherwise ride in the app's entry on every page, growing with each article.
test("the article list is in the list pages' scripts only, not in the app's entry", () => {
	const assets = join(dist, "assets");
	const read = (file: string) => readFileSync(join(assets, file), "utf8");
	/** A script and every script it imports, statically, all the way down. */
	const loads = (file: string, seen = new Set<string>()): Set<string> => {
		if (seen.has(file)) return seen;
		seen.add(file);
		for (const m of read(file).matchAll(/from"\.\/([^"]+\.js)"/g))
			loads(m[1], seen);
		return seen;
	};
	const html = readFileSync(join(dist, "salary.html"), "utf8");
	const main = /<script type="module"[^>]* src="\/assets\/([^"]+\.js)"/.exec(
		html,
	)?.[1];
	if (!main) throw new Error("no entry script in salary.html");
	const descriptions = loadArticles().articles.flatMap((a) =>
		Object.values(a.text).map((t) => t.description),
	);
	const holding = (files: Iterable<string>) =>
		[...files].filter((f) => descriptions.some((d) => read(f).includes(d)));
	expect(holding(loads(main))).toEqual([]);
	// Positive control: the list's descriptions are in a script the build wrote.
	expect(
		holding(readdirSync(assets).filter((f) => f.endsWith(".js"))),
	).not.toEqual([]);
});
