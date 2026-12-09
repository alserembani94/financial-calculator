// The article loader and the article pages' built HTML (#165; spec #163, "Testing Decisions"):
// good and bad article folders give the records or the exact build error, and the shell the build
// writes for an article holds its text, under the same rules as every other shell (ADR-0009).

import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
	ARTICLES_DIR,
	articlePages,
	articles as articlesPlugin,
	checkArticles,
	loadArticles,
	type RawArticle,
	readArticles,
	sitePages,
} from "../articles.ts";
import {
	hostRedirects,
	redirectSources,
	routePaths,
	routeProblems,
	type ShellSources,
	seoShells,
	shell,
} from "../seo-shells.ts";
import { cardFor } from "../src/seo/pages.ts";
import { avoidedWords, unlawfulYear } from "../src/seo/wording-check.ts";

const SHARED = {
	published: "2026-12-09",
	tags: ["not-in-effect-yet", "budget-2027"],
	authors: ["atif", "claude"],
	sources: [
		{
			publisher: "Ministry of Finance Malaysia",
			title: "Budget 2027 infographics",
			href: "https://belanjawan.mof.gov.my/ms/2027/infografik",
			checked: "2026-12-09",
		},
	],
	checkAgainBy: "2027-01-05",
};
const FRONT = {
	title: "A title",
	description: "A description.",
	cardLine: "A card line.",
	cardAlt: "A card's alt text.",
};
const BODY = "A paragraph with **bold** and [a link](/pcb).\n\n## A heading\n";

const part = (front: Record<string, string> = FRONT, body = BODY) =>
	`---\n${Object.entries(front)
		.map(([key, value]) => `${key}: ${value}`)
		.join("\n")}\n---\n\n${body}`;

/** An article folder as the loader reads it, good unless changed. */
const raw = (
	shared: Record<string, unknown> = SHARED,
	en: string = part(),
	slug = "an-article",
): RawArticle => ({
	slug,
	shared: JSON.stringify(shared),
	parts: { en },
	others: [],
});

const TODAY = "2026-12-09";
/** The build error for these folders, as one string. */
const error = (...raws: RawArticle[]) => {
	try {
		checkArticles(raws, TODAY);
	} catch (e) {
		return (e as Error).message;
	}
	throw new Error("no error");
};
const without = (key: string) =>
	Object.fromEntries(Object.entries(SHARED).filter(([k]) => k !== key));

describe("the article loader", () => {
	it("gives a good article's record, its body parsed", () => {
		const { articles, warnings } = checkArticles([raw()], TODAY);
		expect(warnings).toEqual([]);
		expect(articles).toEqual([
			{
				slug: "an-article",
				...SHARED,
				updated: {},
				text: {
					en: {
						...FRONT,
						body: [
							{
								type: "paragraph",
								children: [
									"A paragraph with ",
									{ type: "strong", children: ["bold"] },
									" and ",
									{ type: "link", href: "/pcb", children: ["a link"] },
									".",
								],
							},
							{ type: "heading", level: 2, children: ["A heading"] },
						],
					},
				},
			},
		]);
	});

	it("fails the build on an article with no sources", () => {
		const message =
			"articles: fix these before the build can go on:\n- an-article: no sources";
		expect(error(raw({ ...SHARED, sources: [] }))).toBe(message);
		expect(error(raw(without("sources")))).toBe(message);
	});

	it("fails the build on an article with no human author", () => {
		expect(error(raw({ ...SHARED, authors: ["claude"] }))).toBe(
			"articles: fix these before the build can go on:\n- an-article: no human author: an AI can only be a co-author",
		);
		expect(error(raw({ ...SHARED, authors: [] }))).toContain(
			"- an-article: no authors",
		);
	});

	it("fails the build on an unknown tag or author", () => {
		expect(error(raw({ ...SHARED, tags: ["budget-2027", "crypto"] }))).toBe(
			"articles: fix these before the build can go on:\n- an-article: unknown tag: crypto",
		);
		expect(error(raw({ ...SHARED, authors: ["atif", "someone"] }))).toBe(
			"articles: fix these before the build can go on:\n- an-article: unknown author: someone",
		);
	});

	it("fails the build on a card line over 60 characters", () => {
		const cardLine = "x".repeat(61);
		expect(error(raw(SHARED, part({ ...FRONT, cardLine })))).toBe(
			"articles: fix these before the build can go on:\n- an-article: en.md: the card line is 61 characters, over 60",
		);
		// 60 is fine.
		expect(() =>
			checkArticles([
				raw(SHARED, part({ ...FRONT, cardLine: "x".repeat(60) })),
			]),
		).not.toThrow();
	});

	it('fails the build on "Not in effect yet" without a "check again by" date', () => {
		expect(error(raw(without("checkAgainBy")))).toBe(
			'articles: fix these before the build can go on:\n- an-article: the "not-in-effect-yet" tag needs a "check again by" date (checkAgainBy)',
		);
		// Without the tag, the date isn't needed.
		const shared = { ...without("checkAgainBy"), tags: ["budget-2027"] };
		expect(checkArticles([raw(shared)], TODAY).articles).toHaveLength(1);
	});

	it("fails the build on a duplicate slug", () => {
		expect(error(raw(), raw())).toBe(
			"articles: fix these before the build can go on:\n- an-article: another article has the same slug",
		);
	});

	it("fails the build on a missing English part; Malay isn't required yet (#166)", () => {
		expect(error({ ...raw(), parts: {} })).toBe(
			"articles: fix these before the build can go on:\n- an-article: no English part (en.md)",
		);
		const { articles } = checkArticles([raw()], TODAY);
		expect(Object.keys(articles[0].text)).toEqual(["en"]);
	});

	it("fails the build on raw HTML in the body, with its file and line", () => {
		expect(error(raw(SHARED, part(FRONT, "Text\n\n<b>bold</b>\n")))).toBe(
			"articles: fix these before the build can go on:\n- an-article: en.md line 10: raw HTML isn't allowed",
		);
	});

	it("lists every problem in every article at once", () => {
		expect(
			error(
				raw({ ...SHARED, sources: [], tags: ["nope"] }),
				raw(SHARED, part({ ...FRONT, title: "" }), "Bad_Slug"),
			),
		).toBe(
			[
				"articles: fix these before the build can go on:",
				"- an-article: unknown tag: nope",
				"- an-article: no sources",
				"- Bad_Slug: the folder's name isn't a slug: lower case, words joined by -",
				'- Bad_Slug: en.md line 2: not a "key: value" line',
				"- Bad_Slug: en.md: no title",
			].join("\n"),
		);
	});

	it("fails the build on a shared part's other mistakes", () => {
		for (const [shared, problem] of [
			[
				{ ...SHARED, published: "2026-02-30" },
				"the published date isn't a real day as YYYY-MM-DD: 2026-02-30",
			],
			[
				{ ...SHARED, updated: { en: "2026-12-01" } },
				"the en updated date is before the published date",
			],
			[
				{ ...SHARED, checkAgainBy: "soon" },
				'the "check again by" date isn\'t a real day as YYYY-MM-DD: soon',
			],
			[
				{ ...SHARED, sources: [{ ...SHARED.sources[0], href: "http://x.my" }] },
				"source 1: its href must be an https:// address",
			],
			[
				{ ...SHARED, sources: [{ ...SHARED.sources[0], checked: undefined }] },
				"source 1's checked date isn't a real day as YYYY-MM-DD: undefined",
			],
			[{ ...SHARED, related: ["pcb"] }, "article.json: unknown field related"],
			[
				{ ...SHARED, tags: ["budget-2027", "budget-2027"] },
				"a tag is listed twice",
			],
		] as const)
			expect(error(raw(shared)), problem).toContain(`- an-article: ${problem}`);
		expect(error({ ...raw(), shared: undefined })).toContain(
			"- an-article: no shared part (article.json)",
		);
		expect(error({ ...raw(), others: ["en.MD"] })).toContain(
			"- an-article: unexpected file: en.MD",
		);
	});

	it('only warns when the "check again by" date has passed', () => {
		const { articles, warnings } = checkArticles([raw()], "2027-01-06");
		expect(articles).toHaveLength(1);
		expect(warnings).toEqual([
			'articles: an-article: its "check again by" date, 2027-01-05, has passed. Check the article against the law as it stands, then set a new date or remove the "not-in-effect-yet" tag.',
		]);
		// On the day itself, not yet.
		expect(checkArticles([raw()], "2027-01-05").warnings).toEqual([]);
	});

	describe("reading folders", () => {
		let dir: string;
		beforeEach(() => {
			dir = mkdtempSync(join(tmpdir(), "articles-"));
		});
		afterEach(() => rmSync(dir, { recursive: true }));

		const folder = (slug: string, files: Record<string, string>) => {
			mkdirSync(join(dir, slug));
			for (const [name, text] of Object.entries(files))
				writeFileSync(join(dir, slug, name), text);
		};

		it("reads one folder per slug, with its shared and English parts", () => {
			folder("an-article", {
				"article.json": JSON.stringify(SHARED),
				"en.md": part(),
			});
			expect(readArticles(dir)).toEqual([raw()]);
			expect(loadArticles(dir, TODAY).articles.map((a) => a.slug)).toEqual([
				"an-article",
			]);
		});

		it("skips the hidden files a Mac or an editor writes (CR165-3)", () => {
			folder("an-article", {
				"article.json": JSON.stringify(SHARED),
				"en.md": part(),
				".DS_Store": "",
			});
			mkdirSync(join(dir, ".cache"));
			writeFileSync(join(dir, ".DS_Store"), "");
			expect(readArticles(dir)).toEqual([raw()]);
		});

		it("fails the build on a folder with no English part", () => {
			folder("an-article", { "article.json": JSON.stringify(SHARED) });
			expect(() => loadArticles(dir, TODAY)).toThrow(
				"- an-article: no English part (en.md)",
			);
		});

		it("fails the build through the plugin, and warns through it", () => {
			folder("an-article", {
				"article.json": JSON.stringify({
					...SHARED,
					checkAgainBy: "2026-01-01",
				}),
				"en.md": part(),
			});
			const warned: string[] = [];
			const plugin = articlesPlugin(dir);
			(plugin.buildStart as (this: unknown) => void).call({
				warn: (message: string) => warned.push(message),
			});
			expect(warned).toEqual([
				expect.stringContaining("2026-01-01, has passed"),
			]);
			writeFileSync(join(dir, "an-article", "article.json"), "{}");
			expect(() =>
				(plugin.buildStart as (this: unknown) => void).call({ warn: () => {} }),
			).toThrow("articles: fix these before the build can go on:");
		});
	});
});

describe("the real articles", () => {
	const { articles, warnings } = loadArticles(ARTICLES_DIR, "2026-12-09");
	const budget = articles.find((a) => a.slug === "belanjawan-2027");

	it("pass the loader, with no warning on the day they were written", () => {
		expect(articles.map((a) => a.slug)).toEqual(["belanjawan-2027"]);
		expect(warnings).toEqual([]);
	});

	it("include Budget 2027 as Atif approved it (#165)", () => {
		expect(budget).toMatchObject({
			published: "2026-12-09",
			tags: ["not-in-effect-yet", "budget-2027", "income-tax", "minimum-wage"],
			authors: ["atif", "claude"],
			checkAgainBy: "2027-01-05",
			sources: [
				{
					publisher: "Ministry of Finance Malaysia",
					title: "Budget 2027 infographics",
					href: "https://belanjawan.mof.gov.my/ms/2027/infografik",
					checked: "2026-12-09",
				},
			],
		});
		expect(budget?.text.en?.title).toBe(
			"What Budget 2027 means for your Petawang numbers",
		);
	});

	it("never advise: no word the brand avoids, in any article's text", () => {
		for (const page of articlePages(articles)) {
			const text = `${page.title} ${page.description} ${page.body}`;
			expect(avoidedWords(text), page.id).toEqual([]);
		}
	});

	it('are exempt from the "2027 next to not law" check, which every other page keeps (spec #163)', () => {
		// The article discusses 2027 throughout, so the check would fail it. Article pages aren't
		// in the registry's PAGES, whose tests run it on every other page (src/seo/pages.test.ts).
		const [page] = articlePages(articles);
		expect(unlawfulYear(page.body ?? "")).toBe(true);
		expect(sitePages(true, articles).filter((p) => p.body)).toEqual([page]);
	});
});

/** The words of a Markdown body as a reader sees them, one string per block or table cell. */
function visibleText(markdown: string): string[] {
	return markdown
		.split("\n")
		.filter((line) => line.trim() && !/^\|\s*-/.test(line))
		.flatMap((line) =>
			line.startsWith("|") ? line.split("|").map((c) => c.trim()) : [line],
		)
		.map((line) =>
			line
				.replace(/^(?:#+|-|\d+\.) /, "")
				.replace(/\*\*/g, "")
				.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
				.replace(/&/g, "&amp;")
				.replace(/</g, "&lt;")
				.replace(/>/g, "&gt;")
				.replace(/"/g, "&quot;"),
		)
		.filter(Boolean);
}

describe("an article's built HTML (ADR-0009)", () => {
	const TEMPLATE = `<!doctype html>
<html lang="en-MY">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="/preferences.js"></script>
    <script type="module" crossorigin src="/assets/index-abc.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/index-abc.css">
  </head>
  <body>
    <div id="app"></div>
  </body>
</html>
`;
	const { articles } = loadArticles(ARTICLES_DIR, "2026-12-09");
	const [page] = articlePages(articles);
	let dir: string;
	let html: string;

	beforeEach(async () => {
		dir = mkdtempSync(join(tmpdir(), "article-shell-"));
		const sources: ShellSources = {
			routeTree: join(dir, "routeTree.gen.ts"),
			redirects: join(dir, "_redirects"),
			publicDir: join(dir, "public"),
			malay: true,
		};
		mkdirSync(sources.publicDir);
		writeFileSync(
			sources.routeTree,
			"  fullPaths: '/' | '/articles/$slug'\n  fileRoutesByTo: X\n",
		);
		const redirects = readFileSync(
			join(import.meta.dirname, "../public/_redirects"),
			"utf8",
		);
		writeFileSync(sources.redirects, redirects);
		const out = join(dir, "dist");
		mkdirSync(out);
		writeFileSync(join(out, "_redirects"), redirects);
		const notFound = sitePages(true, articles).find(
			(p) => p.id === "not-found",
		);
		const plugin = seoShells(sources, [notFound as never, page]);
		const bundle = { "index.html": { type: "asset", source: TEMPLATE } };
		type Hook = (options: { dir?: string }, bundle: object) => Promise<void>;
		await (plugin.generateBundle as Hook)({ dir: out }, bundle);
		await (plugin.writeBundle as Hook)({ dir: out }, bundle);
		html = readFileSync(join(out, "articles", "belanjawan-2027.html"), "utf8");
	});
	afterEach(() => rmSync(dir, { recursive: true }));

	it("is written to the file the host serves at /articles/belanjawan-2027", () => {
		expect(page.path).toBe("/articles/belanjawan-2027");
		expect(page.file).toBe("articles/belanjawan-2027.html");
		expect(html).toContain(
			"<title>What Budget 2027 means for your Petawang numbers · Petawang</title>",
		);
		expect(html).toContain(
			'<link rel="canonical" href="https://finance.alserembani.com/articles/belanjawan-2027" />',
		);
	});

	it("holds every word of the article's text, in #app, with the app's script still loaded", () => {
		const source = readFileSync(
			join(ARTICLES_DIR, "belanjawan-2027", "en.md"),
			"utf8",
		);
		const body = source.slice(source.indexOf("\n---\n") + 5);
		const app = html.slice(
			html.indexOf('<div id="app">'),
			html.indexOf("</body>"),
		);
		const words = visibleText(body);
		expect(words.length).toBeGreaterThan(30);
		// As a reader or a crawler reads it: the text without its tags.
		const read = app.replace(/<[^>]+>/g, "");
		for (const text of words) expect(read, text).toContain(text);
		// The h1, the byline, the tags and the sources list.
		for (const text of [
			'<h1 class="font-display text-title-lg">What Budget 2027 means for your Petawang numbers</h1>',
			'By <a class="text-interactive-primary underline decoration-1 underline-offset-4" href="/about">Atif</a>, written with <a class="text-interactive-primary underline decoration-1 underline-offset-4" href="https://www.anthropic.com/claude">Claude (AI)</a>',
			"Published 9 December 2026",
			">Not in effect yet</li>",
			">Minimum wage</li>",
			'Ministry of Finance Malaysia, <a class="text-interactive-primary underline decoration-1 underline-offset-4" href="https://belanjawan.mof.gov.my/ms/2027/infografik">Budget 2027 infographics</a>. Checked 9 December 2026.',
		])
			expect(app).toContain(text);
		expect(html).toContain(
			'<script type="module" crossorigin src="/assets/index-abc.js"></script>',
		);
	});

	it("is plain elements with classes: no inline style or script, so the CSP is unchanged (ADR-0006)", () => {
		const app = html.slice(html.indexOf('<div id="app">'));
		expect(app).not.toMatch(/<style\b|\sstyle=|<script\b(?![^>]*\ssrc=)/i);
		expect(app).not.toMatch(/\son[a-z]+=/i);
		// The shell is any page's shell, with the text in #app as the one change.
		const url = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
		const image = { url: url as string, alt: cardFor(page).alt };
		expect(html).toBe(shell(TEMPLATE, page, image));
		expect(html.replace(page.body as string, "")).toBe(
			shell(TEMPLATE, { ...page, body: undefined }, image),
		);
	});

	it("leaves every other page's #app empty", () => {
		const notFound = readFileSync(join(dir, "dist", "404.html"), "utf8");
		expect(notFound).toContain('<div id="app"></div>');
	});
});

describe("the article route and the registry", () => {
	it("pass the route check: /articles/$slug serves one page per article, and no other address", () => {
		const read = (path: string) =>
			readFileSync(join(import.meta.dirname, "..", path), "utf8");
		const routes = routePaths(read("src/routeTree.gen.ts")).filter(
			(path) => !/^\/showcase(?:\/|$)/.test(path),
		);
		expect(routes).toContain("/articles/$slug");
		const on = redirectSources(hostRedirects(read("public/_redirects"), true));
		expect(routeProblems(routes, sitePages(true), [...on, "/"])).toEqual([]);
		// An article entry with no route to serve it fails, as any other entry would.
		expect(
			routeProblems(
				routes.filter((r) => r !== "/articles/$slug"),
				sitePages(true),
				[...on, "/"],
			),
		).toEqual([
			"the registry entry for /articles/belanjawan-2027 has no route",
		]);
	});
});
