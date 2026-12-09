// How the articles describe themselves to search engines and look when shared (#168; spec #163,
// "SEO and sharing"; research: docs/research/article-structured-data.md). Build only: the
// article pages' entries (articles.ts) take their title, share card and JSON-LD from here, and
// the list pages get their `CollectionPage` and their date. The twin scheme (canonical, hreflang,
// sitemap) is the registry's, unchanged: an article's two entries are `article-<slug>` and
// `ms-article-<slug>`, so `languageVersions` pairs them as it pairs every page.

import { WHO, type Who } from "./src/about/who.ts";
import {
	type Article,
	type ArticleText,
	articlePath,
	inLang,
} from "./src/articles/article.ts";
import { AUTHORS, type AuthorId, authorName } from "./src/articles/authors.ts";
import {
	absolute,
	type GraphLang,
	type JsonLd,
	LICENSE,
	MALAY_TAGLINE,
	type OgText,
	OWN_CARD,
	type PageEntry,
	PUBLISHER,
	pageGraph,
	WEBSITE_ID,
} from "./src/seo/pages.ts";
import { articleTitle, ogTitle, TITLE_MAX } from "./src/seo/titles.ts";
import { type Lang, LOCALE, pageHref } from "./src/site/language.ts";

/** An article page's registry id: `article-<slug>`, and its Malay twin's `ms-article-<slug>`. */
const ARTICLE_ID = /^(?:ms-)?article-/;

/**
 * Whether an entry is an article's page. The "2027 next to not law" wording check skips these
 * (spec #163): an article about a Budget discusses 2027 throughout, under its "Not in effect yet"
 * tag. Every other page keeps the check.
 */
export function isArticlePage(entry: Pick<PageEntry, "id">): boolean {
	return ARTICLE_ID.test(entry.id);
}

/**
 * A day as the start of that day in Malaysia (`2026-12-09T00:00:00+08:00`): the time zone Google
 * asks for, and a date that never reads as the day before in UTC (research §3.2).
 */
export function malaysiaTime(day: string): string {
	return `${day}T00:00:00+08:00`;
}

/** The day an article's text in a language last changed: its update there, or its publication. */
export function modifiedIn(article: Article, lang: Lang): string {
	return article.updated[lang] ?? article.published;
}

/**
 * The author who is also the site's publisher (#161, question 5): the owner, whose About page the
 * byline links. While `WHO` names a person as the publisher, their author node is the publisher's
 * own node, by its `@id`, so a search engine sees one person as both.
 */
const OWNER: AuthorId = "atif";

/**
 * An article's authors as JSON-LD, humans only (#141): an AI co-author is shown on the page with
 * "(AI)" but is never an `author` here. Throws when no human is left, which fails the build.
 */
export function authorNodes(
	authors: readonly AuthorId[],
	lang: Lang,
	who: Who | null = WHO,
): JsonLd[] {
	const nodes = authors.flatMap((id): JsonLd[] => {
		const author = AUTHORS[id];
		if (author.ai) return [];
		if (id === OWNER && who?.publisher?.type === "Person") return [PUBLISHER];
		const href: string | undefined = author.href;
		return [
			{
				"@type": "Person",
				name: authorName(id, lang),
				...(href === undefined
					? {}
					: {
							url: href.startsWith("/") ? absolute(pageHref(lang, href)) : href,
						}),
			},
		];
	});
	if (nodes.length === 0)
		throw new Error(
			`article-seo: no human author left for the JSON-LD (authors: ${authors.join(", ")})`,
		);
	return nodes;
}

/**
 * An article page's graph in a language (spec #163): the site, its publisher, and the page as an
 * `Article` with only what the page shows. `image` is the page's own card, whose address the build
 * puts in at `OWN_CARD`.
 */
export function articleJsonLd(
	article: Article,
	lang: Lang,
	graph: GraphLang,
	who: Who | null = WHO,
): JsonLd {
	const local = inLang(article, lang);
	if (!local)
		throw new Error(`article-seo: ${article.slug} has no ${lang} part`);
	const url = absolute(pageHref(lang, articlePath(article.slug)));
	return pageGraph(
		{
			"@type": "Article",
			"@id": `${url}#article`,
			url,
			headline: local.text.title,
			description: local.text.description,
			inLanguage: LOCALE[lang],
			datePublished: malaysiaTime(article.published),
			dateModified: malaysiaTime(modifiedIn(article, lang)),
			author: authorNodes(article.authors, lang, who),
			publisher: PUBLISHER,
			image: [
				{
					"@type": "ImageObject",
					url: OWN_CARD,
					width: 1200,
					height: 630,
				},
			],
			// The sources as the page lists them, in its language, shaped as the education pages'.
			citation: local.sources.map((source) => ({
				"@type": "WebPage",
				name: source.title,
				url: source.href,
				publisher: { "@type": "Organization", name: source.publisher },
				lastReviewed: source.checked,
			})),
			// CC BY 4.0, as the education text (#161, question 2).
			license: LICENSE,
			isPartOf: { "@id": WEBSITE_ID },
		},
		who,
		graph,
	);
}

/**
 * An article's share card in a language (spec #163): the "Articles" / "Artikel" label as the
 * card's name, its card line and alt text, and the Malay tagline on a Malay card; or its own
 * image, with the same alt text, when it has one.
 */
export function articleCard(article: Article, lang: Lang): OgText {
	const text = article.text[lang] as ArticleText;
	return {
		title: text.title,
		name: ogTitle("articles", lang),
		line: text.cardLine,
		alt: text.cardAlt,
		...(lang === "ms" ? { tagline: MALAY_TAGLINE } : {}),
		...(article.card === undefined ? {} : { image: article.card }),
	};
}

/**
 * The SEO part of an article page's entry: its `<title>` (`articleTitle`), its card and its
 * JSON-LD. Throws when the title is too long even without the site name.
 */
export function articleSeo(
	article: Article,
	lang: Lang,
	malay: boolean,
	who: Who | null = WHO,
): Pick<PageEntry, "title" | "og" | "jsonLd"> {
	const text = article.text[lang] as ArticleText;
	const title = articleTitle(text.title);
	if (title.length > TITLE_MAX)
		throw new Error(
			`article-seo: ${article.slug}'s ${lang} title is ${title.length} characters, over ${TITLE_MAX}: shorten it`,
		);
	return {
		title,
		og: articleCard(article, lang),
		jsonLd: articleJsonLd(article, lang, { lang, both: malay }, who),
	};
}

/**
 * The list pages' entries with what comes from the articles (spec #163): their `dateModified`, the
 * latest of any article's in the list page's language, so the sitemap's `lastmod` moves when an
 * article is added or updated; and their graph, a `CollectionPage` with no `ItemList` (Google
 * gives article lists no rich result, research §2.2). Every other entry is returned as it is.
 */
export function withListPages(
	pages: readonly PageEntry[],
	articles: readonly Article[],
	malay: boolean,
	who: Who | null = WHO,
): PageEntry[] {
	return pages.map((page) => {
		if (page.id !== "articles" && page.id !== "ms-articles") return page;
		const lang = page.lang ?? "en";
		const url = absolute(pageHref(lang, "/articles"));
		const latest = articles
			.map((article) => modifiedIn(article, lang))
			.sort()
			.at(-1);
		return {
			...page,
			...(latest === undefined ? {} : { dateModified: latest }),
			jsonLd: pageGraph(
				{
					"@type": "CollectionPage",
					"@id": `${url}#page`,
					url,
					name: ogTitle("articles", lang),
					description: page.description,
					inLanguage: LOCALE[lang],
					...(latest === undefined
						? {}
						: { dateModified: malaysiaTime(latest) }),
					publisher: PUBLISHER,
					isPartOf: { "@id": WEBSITE_ID },
				},
				who,
				{ lang, both: malay },
			),
		};
	});
}
