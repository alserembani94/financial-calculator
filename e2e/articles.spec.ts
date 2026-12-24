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

test("with JavaScript off the text is there, and a 320px phone doesn't scroll sideways", async ({
	browser,
}) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.setViewportSize({ width: 320, height: 900 });
	const res = await page.goto(PATH);
	expect(res?.status()).toBe(200);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
	for (const text of TEXTS)
		await expect(page.getByText(text, { exact: false }).first()).toBeVisible();
	// The app didn't run: no header.
	await expect(
		page.getByRole("button", { name: "Change display" }),
	).toHaveCount(0);
	// Its table is wider than a phone and scrolls on its own, never the page (#163, story 35);
	// stress.spec.ts checks the same with the app running.
	for (const text of [100, 200]) {
		await setTextSize(page, text);
		await page.reload();
		expect(await sideways(page), `${text}% text`).toBe(0);
	}
	await context.close();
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

for (const [path, title, h1, display] of [
	[PATH, `${TITLE} · Petawang`, TITLE, "Change display"],
	[`/ms${PATH}`, MS_TITLE, MS_TITLE, "Tukar paparan"],
] as const)
	test(`${path}: the app mounts on the article's text, under the policy, with nothing sent off the machine`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		const res = await page.goto(path);
		expect(res?.status()).toBe(200);
		// The app's header is there: it mounted.
		await expect(page.getByRole("button", { name: display })).toBeVisible();
		await expect(page).toHaveTitle(title);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
		// One article, not the static one and the app's side by side.
		await expect(page.locator("article")).toHaveCount(1);
		expect(offsite).toEqual([]);
	});

test("from the list to an article, then its Malay twin and the Malay list, each served with its own page", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const res = await page.goto("/articles");
	expect(res?.status()).toBe(200);
	await expect(page).toHaveTitle("Articles · Petawang");
	await page.getByRole("link", { name: "Read the article" }).first().click();
	await expect(page).toHaveURL(new RegExp(`${PATH}$`));
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
	// The switch loads the twin as a page of its own (#166).
	const [twin] = await Promise.all([
		page.waitForResponse((r) => new URL(r.url()).pathname === `/ms${PATH}`),
		page.locator("header a[hreflang]").click(),
	]);
	expect(twin.status()).toBe(200);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(MS_TITLE);
	const list = await page.goto("/ms/articles");
	expect(list?.status()).toBe(200);
	await expect(page).toHaveTitle("Artikel · Petawang");
	await page.getByRole("link", { name: "Baca artikel" }).first().click();
	await expect(page).toHaveURL(new RegExp(`/ms${PATH}$`));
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
