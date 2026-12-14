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
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	ARTICLES_DIR,
	articlePages,
	articles as articlesPlugin,
	checkArticles,
	guideChecks,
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
import {
	avoidedMalayWords,
	avoidedWords,
	documentedMalayAvoids,
	unlawfulYear,
} from "../src/seo/wording-check.ts";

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

/** An article folder as the loader reads it, good unless changed: the same part in both languages. */
const raw = (
	shared: Record<string, unknown> = SHARED,
	en: string = part(),
	slug = "an-article",
	ms: string = part(),
): RawArticle => ({
	slug,
	shared: JSON.stringify(shared),
	parts: { en, ms },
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

/** `part()`'s fields and body, as the loader gives them. */
const GOOD_TEXT = {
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
};

describe("the article loader", () => {
	it("gives a good article's record, its body parsed", () => {
		const { articles, warnings } = checkArticles([raw()], TODAY);
		expect(warnings).toEqual([]);
		expect(articles).toEqual([
			{
				slug: "an-article",
				...SHARED,
				updated: {},
				text: { en: GOOD_TEXT, ms: GOOD_TEXT },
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

	it("fails the build on a missing English or Malay part (#166)", () => {
		expect(error({ ...raw(), parts: {} })).toBe(
			"articles: fix these before the build can go on:\n- an-article: no English part (en.md)\n- an-article: no Malay part (ms.md)",
		);
		expect(error({ ...raw(), parts: { en: part() } })).toBe(
			"articles: fix these before the build can go on:\n- an-article: no Malay part (ms.md)",
		);
		expect(error({ ...raw(), parts: { ms: part() } })).toBe(
			"articles: fix these before the build can go on:\n- an-article: no English part (en.md)",
		);
		// A Malay part is checked as the English one is, with its own file's name.
		expect(
			error(raw(SHARED, part(), "an-article", part(FRONT, "<b>x</b>\n"))),
		).toBe(
			"articles: fix these before the build can go on:\n- an-article: ms.md line 8: raw HTML isn't allowed",
		);
	});

	it("names a source's publisher and title in each language, or once for both (#166)", () => {
		const source = SHARED.sources[0];
		const byLang = {
			...SHARED,
			sources: [
				{
					...source,
					publisher: {
						en: "Ministry of Finance Malaysia",
						ms: "Kementerian Kewangan Malaysia",
					},
					title: {
						en: "Budget 2027 infographics",
						ms: "Infografik Belanjawan 2027",
					},
				},
			],
		};
		const [article] = checkArticles([raw(byLang)], TODAY).articles;
		expect(article.sources).toEqual(byLang.sources);
		for (const [shared, problem] of [
			[
				{ ...SHARED, sources: [{ ...source, publisher: { en: "MOF" } }] },
				"source 1: no Malay publisher",
			],
			[
				{ ...SHARED, sources: [{ ...source, title: { en: "A", ms: "" } }] },
				"source 1: no Malay title",
			],
			[
				{
					...SHARED,
					sources: [{ ...source, title: { en: "A", ms: "B", zh: "C" } }],
				},
				"source 1: its title names an unknown language: zh",
			],
		] as const)
			expect(error(raw(shared)), problem).toContain(`- an-article: ${problem}`);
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
			[{ ...SHARED, summary: "x" }, "article.json: unknown field summary"],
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

		it("reads one folder per slug, with its shared, English and Malay parts", () => {
			folder("an-article", {
				"article.json": JSON.stringify(SHARED),
				"en.md": part(),
				"ms.md": part(),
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
				"ms.md": part(),
				".DS_Store": "",
			});
			mkdirSync(join(dir, ".cache"));
			writeFileSync(join(dir, ".DS_Store"), "");
			expect(readArticles(dir)).toEqual([raw()]);
		});

		it("fails the build on a folder with no English or no Malay part", () => {
			folder("an-article", { "article.json": JSON.stringify(SHARED) });
			expect(() => loadArticles(dir, TODAY)).toThrow(
				"- an-article: no English part (en.md)\n- an-article: no Malay part (ms.md)",
			);
			writeFileSync(join(dir, "an-article", "en.md"), part());
			expect(() => loadArticles(dir, TODAY)).toThrow(
				/- an-article: no Malay part \(ms\.md\)$/,
			);
		});

		it("fails the build through the plugin, and warns through it", () => {
			folder("an-article", {
				"article.json": JSON.stringify({
					...SHARED,
					checkAgainBy: "2026-01-01",
				}),
				"en.md": part(),
				"ms.md": part(),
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

describe("the guides' check-again-by dates through the build (#225)", () => {
	// The thresholds themselves are tested once, beside `guideWarnings` (InterestPage.test).
	const start = (plugin = guideChecks()) => {
		const warned: string[] = [];
		(plugin.buildStart as (this: unknown) => void).call({
			warn: (message: string) => warned.push(message),
		});
		return warned;
	};
	const PD_WARNING =
		'guides: /interest: the "check again by" date of its source "Personal Financing policy document", 2027-01-01, has passed. Check the page against the law as it stands, then set a new date in src/commitments/sources.ts.';

	afterEach(() => {
		vi.useRealTimers();
	});

	it("are checked by every build: the config has the plugin (QA308-5)", async () => {
		const { default: config } = await import("../vite.config.ts");
		const resolved = await (
			config as (env: {
				command: "build" | "serve";
				mode: string;
				isPreview: boolean;
			}) => { plugins: unknown[] } | Promise<{ plugins: unknown[] }>
		)({ command: "build", mode: "production", isPreview: false });
		const names = (resolved.plugins as unknown[])
			.flat(Number.POSITIVE_INFINITY)
			.map((plugin) => (plugin as { name?: string } | null)?.name);
		expect(names.filter((name) => name === "guide-checks")).toHaveLength(1);
		expect(names).toContain("articles");
	});

	it("warn through this.warn, and never fail the build", () => {
		expect(() => start(guideChecks(() => "2027-04-01"))).not.toThrow();
		const warned = start(guideChecks(() => "2027-04-01"));
		expect(
			warned.filter((w) => w.startsWith("guides: /interest:")),
		).toHaveLength(2);
		// How tax relief works (#334, #372): its four sources.
		expect(
			warned.filter((w) => w.startsWith("guides: /reliefs:")),
		).toHaveLength(4);
		// Kinds of savings and investments (#308): sixteen of its sources are due by then.
		expect(
			warned.filter((w) => w.startsWith("guides: /savings-and-investments:")),
		).toHaveLength(16);
		// How to check a firm or scheme (#321): its registers and the scams pages, ten due by then.
		expect(
			warned.filter((w) => w.startsWith("guides: /check-a-firm:")),
		).toHaveLength(10);
		// Your EPF accounts on /epf (#321): KWSP's FAQ and its four voluntary contributions' pages.
		expect(
			warned.filter((w) => w.startsWith("guides: /epf#your-epf-accounts:")),
		).toHaveLength(5);
		// What you own's households' ratios (#313): BNM's FSR, through the same check.
		expect(
			warned.filter((w) => w.startsWith("tools: /what-you-own:")),
		).toHaveLength(1);
		expect(warned).toHaveLength(38);
	});

	it("are checked on Malaysia's day by default", () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		// 16:30 UTC on 1 January is 00:30 on 2 January in Malaysia: the PD's date has passed there.
		vi.setSystemTime(new Date("2027-01-01T16:30:00Z"));
		expect(start()).toEqual([PD_WARNING]);
		// A minute before Malaysia's midnight (still 1 January there), nothing has passed yet.
		vi.setSystemTime(new Date("2027-01-01T15:59:00Z"));
		expect(start()).toEqual([]);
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
					publisher: {
						en: "Ministry of Finance Malaysia",
						ms: "Kementerian Kewangan Malaysia",
					},
					title: {
						en: "Budget 2027 infographics",
						ms: "Infografik Belanjawan 2027",
					},
					href: "https://belanjawan.mof.gov.my/ms/2027/infografik",
					checked: "2026-12-09",
				},
			],
		});
		expect(budget?.text.en?.title).toBe(
			"What Budget 2027 means for your Petawang numbers",
		);
	});

	it("include Budget 2027 in Malay as Atif approved it, less the date line and the note to him (#166)", () => {
		const ms = budget?.text.ms;
		expect(ms?.title).toBe(
			"Belanjawan 2027: Apa yang berubah dalam kiraan gaji anda",
		);
		const draft = readFileSync(
			join(ARTICLES_DIR, "belanjawan-2027", "ms.md"),
			"utf8",
		);
		expect(draft).not.toMatch(/@Atif|Note for Atif|Dec 9, 2026/);
		// The same headings, tables and lists as the English, in the same order.
		const shape = (lang: "en" | "ms") =>
			budget?.text[lang]?.body.map((block) =>
				block.type === "heading" ? `h${block.level}` : block.type,
			);
		expect(shape("ms")).toEqual(shape("en"));
		// Every figure the English gives, the Malay gives too, and no other (the Malay may repeat one
		// more or less often).
		const figures = (lang: "en" | "ms") =>
			(
				readFileSync(
					join(ARTICLES_DIR, "belanjawan-2027", `${lang}.md`),
					"utf8",
				)
					.split("\n---\n")[1]
					.match(/\d[\d,.]*/g) ?? []
			)
				.map((n) => n.replace(/[.,]$/, ""))
				.filter((n, i, all) => all.indexOf(n) === i)
				.sort();
		expect(figures("ms")).toEqual(figures("en"));
	});

	it("each page shows its own language's text, sources and tags", () => {
		const [en, ms] = articlePages(articles);
		expect(en.body).toContain("Ministry of Finance Malaysia, ");
		expect(en.body).toContain(">Not in effect yet</li>");
		expect(ms.body).toContain(
			'Kementerian Kewangan Malaysia, <a class="text-interactive-primary underline decoration-1 underline-offset-4" href="https://belanjawan.mof.gov.my/ms/2027/infografik">Infografik Belanjawan 2027</a>, disemak 9 Disember 2026.',
		);
		expect(ms.body).toContain(">Belum berkuat kuasa</li>");
		expect(ms.body).toContain("Diterbitkan 9 Disember 2026");
		expect(ms.body).toContain('href="/ms/about">Atif</a>');
		expect(ms.body).not.toMatch(/Ministry|Budget 2027|Published/);
	});

	it("in Malay, use no word CONTEXT.md and brand.md avoid in Malay", () => {
		const avoided = documentedMalayAvoids(
			readFileSync(join(import.meta.dirname, "../CONTEXT.md"), "utf8"),
			readFileSync(join(import.meta.dirname, "../docs/brand.md"), "utf8"),
		);
		const ms = articlePages(articles).find((p) => p.lang === "ms");
		const text = `${ms?.title} ${ms?.description} ${ms?.body?.replace(/<[^>]+>/g, " ")}`;
		// Only these three, each in a sense the glossary's avoid lists don't mean, in the text Atif
		// approved (#166): "pendapatan" as taxable income ("pendapatan bercukai", "pendapatan
		// melebihi RM1 juta"), not gross salary; "cadangan Belanjawan", the Budget's proposals, not
		// advice; and "slip gaji", the reader's own payslip, not the breakdown. Any other is caught.
		expect(avoidedMalayWords(text, avoided)).toEqual([
			"cadangan",
			"pendapatan",
			"slip gaji",
		]);
	});

	it("never advise: no word the brand avoids, in any article's text", () => {
		for (const page of articlePages(articles)) {
			const text = `${page.title} ${page.description} ${page.body}`;
			expect(avoidedWords(text), page.id).toEqual([]);
		}
	});

	it('are exempt from the "2027 next to not law" check, which every other page keeps (spec #163)', () => {
		// The article discusses 2027 throughout, so the check would fail it. The check skips the
		// pages `isArticlePage` names, and runs on every other page the build writes
		// (tests/article-seo.test.ts).
		const pages = articlePages(articles);
		for (const page of pages) expect(unlawfulYear(page.body ?? "")).toBe(true);
		expect(sitePages(true, articles).filter((p) => p.body)).toEqual(pages);
		// Without the Malay pages, only the English one.
		expect(articlePages(articles, false).map((p) => p.id)).toEqual([
			pages[0].id,
		]);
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
			'<h1 class="hyphens-auto font-display text-title-lg wrap-break-word">What Budget 2027 means for your Petawang numbers</h1>',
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
