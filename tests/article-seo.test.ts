// How the articles describe themselves to search engines and look when shared (#168; spec #163,
// "SEO and sharing"): their registry entries in both languages, their titles, their `Article`
// JSON-LD (humans only), their own share cards, the list pages' `CollectionPage`, the sitemap, and
// the "2027 next to not law" wording check, which skips article pages and keeps every other page.
// The last part builds the shells with the real plugin and reads the HTML it writes.

import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
	articleCard,
	articleJsonLd,
	articleSeo,
	authorNodes,
	isArticlePage,
	malaysiaTime,
	withListPages,
} from "../article-seo.ts";
import {
	ARTICLES_DIR,
	articlePages,
	checkArticles,
	loadArticles,
	pngSize,
	type RawArticle,
	sitePages,
} from "../articles.ts";
import { svgPng } from "../og-cards.ts";
import {
	hostRedirects,
	routePaths,
	type ShellSources,
	seoShells,
	withCardUrl,
	writeCards,
} from "../seo-shells.ts";
import { WHO } from "../src/about/who.ts";
import {
	type Article,
	type ArticleText,
	inLang,
} from "../src/articles/article.ts";
import { escapeRegExp } from "../src/escape-reg-exp.ts";
import {
	builtPages,
	cardFor,
	DEFAULT_CARD,
	type JsonLd,
	LICENSE,
	MALAY_TAGLINE,
	ORIGIN,
	OWN_CARD,
	type PageEntry,
	PUBLISHER_ID,
} from "../src/seo/pages.ts";
import { articleTitle, TITLE_MAX } from "../src/seo/titles.ts";
import { unlawfulYear } from "../src/seo/wording-check.ts";

const { articles } = loadArticles(ARTICLES_DIR, "2026-12-09");
const [article] = articles;
const SLUG = "belanjawan-2027";
const EN_TITLE = "What Budget 2027 means for your Petawang numbers";
const MS_TITLE = "Belanjawan 2027: Apa yang berubah dalam kiraan gaji anda";
const BUILT = sitePages(true, articles);
const byId = (id: string) => BUILT.find((p) => p.id === id) as PageEntry;
/** Every article page and both list pages, in both languages. */
const ARTICLE_IDS = articles.flatMap((a) => [
	`article-${a.slug}`,
	`ms-article-${a.slug}`,
]);
const SEO_IDS = [...ARTICLE_IDS, "articles", "ms-articles"];

type Node = Record<string, unknown>;
const graph = (jsonLd: JsonLd | undefined) =>
	(jsonLd?.["@graph"] ?? []) as Node[];
const nodeOf = (jsonLd: JsonLd | undefined, type: string) =>
	graph(jsonLd).filter((n) => n["@type"] === type);

/** Every string in a value: its fields, nested. */
function strings(value: unknown): string[] {
	if (typeof value === "string") return [value];
	if (value === null || typeof value !== "object") return [];
	return Object.values(value).flatMap(strings);
}

/** An article with its fields changed: for dates and authors the one real article doesn't have. */
const variant = (changes: Partial<Article>): Article => ({
	...article,
	...changes,
});

describe("the article pages' registry entries", () => {
	it("are one per article and language, as twins: article-<slug> and ms-article-<slug>", () => {
		const pages = BUILT.filter(isArticlePage);
		expect(pages.map((p) => [p.id, p.lang, p.path, p.file])).toEqual([
			[
				`article-${SLUG}`,
				undefined,
				`/articles/${SLUG}`,
				`articles/${SLUG}.html`,
			],
			[
				`ms-article-${SLUG}`,
				"ms",
				`/ms/articles/${SLUG}`,
				`ms/articles/${SLUG}.html`,
			],
		]);
		// Without the Malay pages: the English one only, and no list twin.
		const english = sitePages(false, articles);
		expect(english.filter(isArticlePage).map((p) => p.id)).toEqual([
			`article-${SLUG}`,
		]);
		expect(english.some((p) => p.lang === "ms")).toBe(false);
	});

	it("date each language by its own update, or the publication (sitemap's lastmod)", () => {
		const updated = variant({ updated: { ms: "2027-01-10" } });
		const [en, ms] = articlePages([updated]);
		expect(en.dateModified).toBe("2026-12-09");
		expect(ms.dateModified).toBe("2027-01-10");
	});

	it("keep the list pages in the registry, with the latest article's date in each language", () => {
		const older = variant({
			slug: "older",
			published: "2026-11-01",
			updated: { en: "2026-12-20" },
		});
		const [en, ms] = withListPages(
			builtPages(true),
			[article, older],
			true,
		).filter((p) => p.id.endsWith("articles"));
		expect([en.id, ms.id]).toEqual(["articles", "ms-articles"]);
		expect(en.dateModified).toBe("2026-12-20");
		expect(ms.dateModified).toBe("2026-12-09");
		expect(byId("articles").dateModified).toBe(article.published);
	});
});

describe("an article's title", () => {
	it("is its own title then the site's name, or its own title alone when both don't fit in 60", () => {
		expect(byId(`article-${SLUG}`).title).toBe(`${EN_TITLE} · Petawang`);
		// 56 characters alone, 67 with " · Petawang" (PM166-3).
		expect(`${MS_TITLE} · Petawang`.length).toBeGreaterThan(TITLE_MAX);
		expect(byId(`ms-article-${SLUG}`).title).toBe(MS_TITLE);
		expect(articleTitle("x".repeat(49))).toBe(`${"x".repeat(49)} · Petawang`);
		expect(articleTitle("x".repeat(50))).toBe("x".repeat(50));
		for (const id of SEO_IDS)
			expect(byId(id).title.length, id).toBeLessThanOrEqual(TITLE_MAX);
	});

	it("fails the build when it is over 60 characters even alone", () => {
		const long = variant({
			text: {
				...article.text,
				en: { ...(article.text.en as ArticleText), title: "x".repeat(61) },
			},
		});
		expect(() => articleSeo(long, "en", true)).toThrow(
			"article-seo: belanjawan-2027's en title is 61 characters, over 60: shorten it",
		);
	});
});

describe("an article's JSON-LD (spec #163)", () => {
	for (const [lang, id, title, locale] of [
		["en", `article-${SLUG}`, EN_TITLE, "en-MY"],
		["ms", `ms-article-${SLUG}`, MS_TITLE, "ms-MY"],
	] as const)
		it(`is an Article in the site's graph, in ${locale}`, () => {
			const page = byId(id);
			const local = inLang(article, lang);
			const url = `${ORIGIN}${page.path}`;
			expect(graph(page.jsonLd).map((n) => n["@type"])).toEqual([
				"WebSite",
				"Person",
				"Article",
			]);
			const [node] = nodeOf(page.jsonLd, "Article");
			expect(node).toEqual({
				"@type": "Article",
				"@id": `${url}#article`,
				url,
				headline: title,
				description: page.description,
				inLanguage: locale,
				datePublished: "2026-12-09T00:00:00+08:00",
				dateModified: "2026-12-09T00:00:00+08:00",
				author: [{ "@id": PUBLISHER_ID }],
				publisher: { "@id": PUBLISHER_ID },
				image: [
					{ "@type": "ImageObject", url: OWN_CARD, width: 1200, height: 630 },
				],
				citation: local?.sources.map((source) => ({
					"@type": "WebPage",
					name: source.title,
					url: source.href,
					publisher: { "@type": "Organization", name: source.publisher },
					lastReviewed: source.checked,
				})),
				license: LICENSE,
				isPartOf: { "@id": `${ORIGIN}/#website` },
			});
			// The site names both languages, as on every page of a build with the Malay pages.
			expect(nodeOf(page.jsonLd, "WebSite")[0].inLanguage).toEqual([
				"en-MY",
				"ms-MY",
			]);
		});

	it("is never a BlogPosting, and names no AI: Claude is in the byline, never the JSON-LD", () => {
		for (const id of ARTICLE_IDS) {
			const text = JSON.stringify(byId(id).jsonLd);
			expect(text).not.toContain("BlogPosting");
			expect(text).not.toMatch(/Claude|anthropic/i);
		}
		// The article's authors are Atif and Claude.
		expect(article.authors).toEqual(["atif", "claude"]);
	});

	it("names Atif by the publisher's own node, and only while the publisher is a person", () => {
		expect(WHO?.publisher?.type).toBe("Person");
		expect(authorNodes(["atif", "claude"], "en")).toEqual([
			{ "@id": PUBLISHER_ID },
		]);
		// With no person named as the publisher, Atif is a person of his own, linked to About.
		expect(authorNodes(["atif"], "ms", null)).toEqual([
			{ "@type": "Person", name: "Atif", url: `${ORIGIN}/ms/about` },
		]);
	});

	it("fails the build when no human author is left", () => {
		expect(() => authorNodes(["claude"], "en")).toThrow(
			"article-seo: no human author left for the JSON-LD (authors: claude)",
		);
		expect(() =>
			articleJsonLd(variant({ authors: ["claude"] }), "en", {
				lang: "en",
				both: true,
			}),
		).toThrow(/no human author/);
	});

	it("dates each language at +08:00, with its own update", () => {
		expect(malaysiaTime("2027-01-10")).toBe("2027-01-10T00:00:00+08:00");
		const updated = variant({ updated: { ms: "2027-01-10" } });
		const both = { lang: "ms", both: true } as const;
		const [ms] = nodeOf(articleJsonLd(updated, "ms", both), "Article");
		const [en] = nodeOf(
			articleJsonLd(updated, "en", { ...both, lang: "en" }),
			"Article",
		);
		expect([en.datePublished, en.dateModified]).toEqual([
			"2026-12-09T00:00:00+08:00",
			"2026-12-09T00:00:00+08:00",
		]);
		expect([ms.datePublished, ms.dateModified]).toEqual([
			"2026-12-09T00:00:00+08:00",
			"2027-01-10T00:00:00+08:00",
		]);
	});

	it("gets its card's address in the shell, and only a page with its own card may name it", () => {
		const page = byId(`article-${SLUG}`);
		const url = `${ORIGIN}/og/x.12345678.png`;
		const ld = withCardUrl(page, url);
		expect(JSON.stringify(ld)).not.toContain(OWN_CARD);
		expect(nodeOf(ld, "Article")[0].image).toEqual([
			{ "@type": "ImageObject", url, width: 1200, height: 630 },
		]);
		// Every other page's JSON-LD is the registry's, untouched.
		expect(withCardUrl(byId("salary"), url)).toBe(byId("salary").jsonLd);
		const defaulted = { ...page, og: { title: page.og.title } };
		expect(cardFor(defaulted)).toBe(DEFAULT_CARD);
		expect(() => withCardUrl(defaulted, url)).toThrow(
			"seo-shells: article-belanjawan-2027's JSON-LD names its own card, but it shows the default card",
		);
	});
});

describe("the list pages' JSON-LD", () => {
	for (const [id, name, locale, path] of [
		["articles", "Articles", "en-MY", "/articles"],
		["ms-articles", "Artikel", "ms-MY", "/ms/articles"],
	] as const)
		it(`is a CollectionPage with no ItemList: ${path}`, () => {
			const page = byId(id);
			const url = `${ORIGIN}${path}`;
			expect(graph(page.jsonLd).map((n) => n["@type"])).toEqual([
				"WebSite",
				"Person",
				"CollectionPage",
			]);
			expect(nodeOf(page.jsonLd, "CollectionPage")[0]).toEqual({
				"@type": "CollectionPage",
				"@id": `${url}#page`,
				url,
				name,
				description: page.description,
				inLanguage: locale,
				dateModified: "2026-12-09T00:00:00+08:00",
				publisher: { "@id": PUBLISHER_ID },
				isPartOf: { "@id": `${ORIGIN}/#website` },
			});
			expect(JSON.stringify(page.jsonLd)).not.toMatch(
				/ItemList|itemListElement/,
			);
		});
});

describe("an article's share card", () => {
	it('carries "Articles" / "Artikel", its card line and its alt text, with the Malay tagline in Malay', () => {
		for (const [id, lang, name] of [
			[`article-${SLUG}`, "en", "Articles"],
			[`ms-article-${SLUG}`, "ms", "Artikel"],
		] as const) {
			const text = article.text[lang];
			const card = cardFor(byId(id));
			expect(card).toEqual({
				name,
				line: text?.cardLine,
				rules: undefined,
				alt: text?.cardAlt,
				...(lang === "ms" ? { tagline: MALAY_TAGLINE } : {}),
			});
			expect(card.name?.length).toBeLessThanOrEqual(24);
			expect(card.line.length).toBeLessThanOrEqual(60);
		}
	});

	it("is the article's own image instead, when its folder has card.png", async () => {
		const png = await svgPng(
			'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#123b3b"/></svg>',
		);
		expect(pngSize(png)).toEqual({ width: 1200, height: 630 });
		const raw = (card?: Uint8Array): RawArticle => ({
			slug: SLUG,
			shared: readFileSync(join(ARTICLES_DIR, SLUG, "article.json"), "utf8"),
			parts: {
				en: readFileSync(join(ARTICLES_DIR, SLUG, "en.md"), "utf8"),
				ms: readFileSync(join(ARTICLES_DIR, SLUG, "ms.md"), "utf8"),
			},
			others: [],
			...(card ? { card } : {}),
		});
		const [own] = checkArticles([raw(png)], "2026-12-09").articles;
		expect(own.card).toBe(png);
		// Never in what the article's page loads.
		expect(inLang(own, "en")).not.toHaveProperty("card");
		expect(articleCard(own, "ms").image).toBe(png);
		// A picture of another size, or not a PNG, fails the build.
		const small = await svgPng(
			'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"></svg>',
		);
		expect(() => checkArticles([raw(small)], "2026-12-09")).toThrow(
			"- belanjawan-2027: card.png must be a 1200×630 PNG, not 800×600",
		);
		expect(() =>
			checkArticles([raw(new TextEncoder().encode("GIF89a"))], "2026-12-09"),
		).toThrow(/- belanjawan-2027: card\.png must be a 1200×630 PNG$/);
		// The build writes its bytes as the page's card, in each language.
		const dir = mkdtempSync(join(tmpdir(), "own-card-"));
		try {
			const pages = articlePages([own]);
			const images = await writeCards(dir, pages);
			for (const [page, image] of images) {
				const file = image.url.replace(`${ORIGIN}/`, "");
				expect(file).toMatch(new RegExp(`^og/${page.id}\\.[0-9a-f]{8}\\.png$`));
				expect(readFileSync(join(dir, file)).equals(png)).toBe(true);
				expect(image.alt).toBe(page.og.alt);
			}
		} finally {
			rmSync(dir, { recursive: true });
		}
	});
});

describe('the "2027 next to not law" wording check (spec #163)', () => {
	it("skips the article pages, which discuss 2027 throughout", () => {
		const skipped = BUILT.filter(isArticlePage);
		expect(skipped.map((p) => p.id)).toEqual(ARTICLE_IDS);
		// Without the skip, every article page would fail it.
		for (const page of skipped)
			expect(strings({ ...page, card: cardFor(page) }).some(unlawfulYear)).toBe(
				true,
			);
	});

	it("still applies to every other page the build writes, the list pages included", () => {
		const others = BUILT.filter((p) => !isArticlePage(p));
		expect(others.map((p) => p.id)).toEqual(
			expect.arrayContaining([
				"salary",
				"pcb",
				"articles",
				"ms-articles",
				"ms-pcb",
				"not-found",
			]),
		);
		expect(others).toHaveLength(BUILT.length - ARTICLE_IDS.length);
		for (const page of others)
			for (const text of strings({ ...page, card: cardFor(page) }))
				expect(unlawfulYear(text), `${page.id}: ${text}`).toBe(false);
	});

	it("catches a 2027 on any page that isn't an article's, an id merely holding 'article' included", () => {
		expect(isArticlePage({ id: "articles" })).toBe(false);
		expect(isArticlePage({ id: "ms-articles" })).toBe(false);
		expect(isArticlePage({ id: "pcb" })).toBe(false);
		expect(isArticlePage({ id: "about-article-x" })).toBe(false);
		expect(isArticlePage({ id: "ms-article-x" })).toBe(true);
		expect(unlawfulYear("Using 2027 rules.")).toBe(true);
	});
});

describe("the built shells of the article and list pages", () => {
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
	let dir: string;
	let out: string;
	const read = (file: string) => readFileSync(join(out, file), "utf8");

	beforeAll(async () => {
		dir = mkdtempSync(join(tmpdir(), "article-seo-"));
		out = join(dir, "dist");
		mkdirSync(out);
		const repo = join(import.meta.dirname, "..");
		// The committed route tree, less the showcase, which a production build leaves out.
		const routes = routePaths(
			readFileSync(join(repo, "src/routeTree.gen.ts"), "utf8"),
		).filter((path) => !/^\/showcase(?:\/|$)/.test(path));
		const sources: ShellSources = {
			routeTree: join(dir, "routeTree.gen.ts"),
			redirects: join(dir, "_redirects"),
			publicDir: join(dir, "public"),
			malay: true,
		};
		mkdirSync(sources.publicDir);
		writeFileSync(
			sources.routeTree,
			`  fullPaths:\n${routes.map((r) => `    | '${r}'`).join("\n")}\n  fileRoutesByTo: X\n`,
		);
		const redirects = readFileSync(join(repo, "public/_redirects"), "utf8");
		writeFileSync(sources.redirects, redirects);
		writeFileSync(join(out, "_redirects"), redirects);
		writeFileSync(join(out, "_headers"), "");
		const plugin = seoShells(sources, BUILT);
		const bundle = { "index.html": { type: "asset", source: TEMPLATE } };
		type Hook = (options: { dir?: string }, bundle: object) => Promise<void>;
		await (plugin.generateBundle as Hook)({ dir: out }, bundle);
		await (plugin.writeBundle as Hook)({ dir: out }, bundle);
		expect(hostRedirects(redirects, true)).toBe(read("_redirects"));
	}, 120_000);
	afterAll(() => rmSync(dir, { recursive: true }));

	/** A shell's one tag of a kind: fails when there are none or several. */
	const one = (html: string, pattern: RegExp) => {
		const found = [...html.matchAll(new RegExp(pattern, "g"))];
		expect(found, String(pattern)).toHaveLength(1);
		return found[0][1];
	};
	const meta = (html: string, key: string) =>
		one(
			html,
			new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`),
		).replaceAll("&#39;", "'");
	const decode = (text: string) =>
		text
			.replaceAll("&quot;", '"')
			.replaceAll("&lt;", "<")
			.replaceAll("&gt;", ">")
			.replaceAll("&amp;", "&");

	for (const id of SEO_IDS)
		it(`${id}: its head names its title, canonical, twins, card and JSON-LD`, () => {
			const page = byId(id);
			const html = read(page.file);
			const english = id.replace(/^ms-/, "");
			const twinPath = (lang: "en" | "ms") =>
				`${ORIGIN}${lang === "ms" ? "/ms" : ""}${byId(english).path}`;
			expect(html).toContain(
				`<html lang="${page.lang === "ms" ? "ms-MY" : "en-MY"}">`,
			);
			expect(decode(one(html, /<title>([^<]*)<\/title>/))).toBe(page.title);
			expect(decode(meta(html, "description"))).toBe(page.description);
			expect(one(html, /<link rel="canonical" href="([^"]*)"/)).toBe(
				`${ORIGIN}${page.path}`,
			);
			// The twin scheme, unchanged: both versions and x-default, the English one.
			expect(
				[
					...html.matchAll(
						/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)" \/>/g,
					),
				].map(([, lang, href]) => [lang, href]),
			).toEqual([
				["en-MY", twinPath("en")],
				["ms-MY", twinPath("ms")],
				["x-default", twinPath("en")],
			]);
			expect(meta(html, "og:type")).toBe("website");
			expect(meta(html, "og:url")).toBe(`${ORIGIN}${page.path}`);
			expect(decode(meta(html, "og:title"))).toBe(page.og.title);
			expect(meta(html, "twitter:card")).toBe("summary_large_image");
			const image = meta(html, "og:image");
			const alt = decode(meta(html, "og:image:alt"));
			expect(decode(meta(html, "twitter:image:alt"))).toBe(alt);
			expect(alt).toBe(cardFor(page).alt);
			const ld = JSON.parse(
				one(html, /<script type="application\/ld\+json">(.*?)<\/script>/s),
			);
			if (isArticlePage(page)) {
				// Its own card, named in its head and in its JSON-LD.
				expect(image).toMatch(
					new RegExp(`^${escapeRegExp(ORIGIN)}/og/${id}\\.[0-9a-f]{8}\\.png$`),
				);
				expect(alt).toBe(page.og.alt);
				expect(nodeOf(ld, "Article")[0].image).toEqual([
					{ "@type": "ImageObject", url: image, width: 1200, height: 630 },
				]);
				expect(ld).toEqual(withCardUrl(page, image));
				const authors = nodeOf(ld, "Article")[0].author as Node[];
				expect(authors.length).toBeGreaterThan(0);
				expect(JSON.stringify(authors)).not.toMatch(/Claude/);
			} else {
				// The list pages keep their language's default card.
				expect(image).toMatch(
					new RegExp(
						`^${escapeRegExp(ORIGIN)}/og/${page.lang === "ms" ? "ms-" : ""}default\\.[0-9a-f]{8}\\.png$`,
					),
				);
				expect(ld).toEqual(page.jsonLd);
				expect(nodeOf(ld, "CollectionPage")).toHaveLength(1);
			}
			// Its card is a file of the build, 1200×630.
			const card = readFileSync(join(out, image.replace(`${ORIGIN}/`, "")));
			expect(pngSize(card)).toEqual({ width: 1200, height: 630 });
		});

	it("writes one card per article and language, and none still naming the placeholder", () => {
		const cards = readdirSync(join(out, "og"));
		for (const id of ARTICLE_IDS)
			expect(
				cards.filter((file) => file.startsWith(`${id}.`)),
				id,
			).toHaveLength(1);
		for (const page of BUILT)
			expect(read(page.file), page.file).not.toContain(OWN_CARD);
	});

	it("lists every article and list page in the sitemap, with its own date", () => {
		const sitemap = read("sitemap.xml");
		for (const id of SEO_IDS) {
			const page = byId(id);
			expect(sitemap, id).toContain(
				`<loc>${ORIGIN}${page.path}</loc>\n    <lastmod>${page.dateModified}</lastmod>`,
			);
		}
		expect(sitemap).not.toContain("xhtml:link");
	});

	it('keeps "2027" next to "not law" in every built shell but the articles\'', () => {
		for (const page of BUILT) {
			if (!existsSync(join(out, page.file))) throw new Error(page.file);
			// What a reader or a crawler reads: the text, the attributes' values and the JSON-LD.
			const text = decode(
				read(page.file)
					.replace(/<script type="module"[^>]*><\/script>/g, "")
					.replace(/<[^>]*?(?:content|href)="([^"]*)"[^>]*>/g, " $1 ")
					.replace(/<[^>]+>/g, " "),
			);
			expect(unlawfulYear(text), page.file).toBe(isArticlePage(page));
		}
	});
});
