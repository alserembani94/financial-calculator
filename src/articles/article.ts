// An article's validated record (spec #163, "Article content and registry"): what the loader
// (articles.ts) gives the build and the app, once every article has passed its checks.

import type { Lang } from "../site/language";
import type { AuthorId } from "./authors";
import type { Block } from "./markdown";
import type { TagId } from "./tags";

/**
 * A source the article rests on (#141), as a page in one language shows it: who published it,
 * its title and link, and when we checked it.
 */
export interface ArticleSource {
	publisher: string;
	title: string;
	href: `https://${string}`;
	/** The day Petawang last checked it, YYYY-MM-DD. */
	checked: string;
}

/**
 * A name or a title in the shared part: one string when every language writes it the same, or
 * one per language when the publisher names it in each (#166: MOF's own Malay name on a Malay
 * page, as brand.md's Malay voice has a name "as published").
 */
export type ByLangText = string | Readonly<Record<Lang, string>>;

/** A source as the shared part holds it: its publisher and title in every language. */
export interface SharedSource
	extends Omit<ArticleSource, "publisher" | "title"> {
	publisher: ByLangText;
	title: ByLangText;
}

/** A shared name or title in one language. */
export function textIn(text: ByLangText, lang: Lang): string {
	return typeof text === "string" ? text : text[lang];
}

/** One language's part of an article. */
export interface ArticleText {
	/** The page's h1 and its title before the site name. */
	title: string;
	/** The meta description. */
	description: string;
	/** The share card's line, at most `CARD_LINE_MAX` characters. */
	cardLine: string;
	/** The share card's alt text. */
	cardAlt: string;
	/** The body, parsed from its Markdown (src/articles/markdown.ts). */
	body: Block[];
}

/** The shared part, written once for every language. */
export interface ArticleShared {
	/** The day it was first published, YYYY-MM-DD. */
	published: string;
	/** The day each language's text last changed, when it has changed since `published`. */
	updated: Partial<Record<Lang, string>>;
	tags: TagId[];
	/** One or more, at least one a person (#141). */
	authors: AuthorId[];
	/** At least one (#141). */
	sources: SharedSource[];
	/** Required while the "Not in effect yet" tag is on (#144); a build after it warns. */
	checkAgainBy?: string;
}

/** A validated article: its slug, its shared part and a part per language. */
export interface Article extends ArticleShared {
	/** The folder's name and the article's address in every language: `/articles/<slug>`. */
	slug: string;
	text: Partial<Record<Lang, ArticleText>>;
	/**
	 * Its own share card, a 1200×630 PNG (`card.png` in its folder, spec #163), shown instead of
	 * the card drawn from its card line in every language (#168). For the build only: an article's
	 * page never loads it.
	 */
	card?: Uint8Array;
}

/** An article in one language: what its page shows. */
export interface LocalArticle extends Omit<ArticleShared, "sources"> {
	slug: string;
	lang: Lang;
	text: ArticleText;
	/** Its sources, named in this language. */
	sources: ArticleSource[];
}

/** What a list page shows of an article (#166): no body, so the list loads no article's text. */
export interface ArticleSummary {
	slug: string;
	published: string;
	tags: TagId[];
	text: Record<Lang, { title: string; description: string }>;
}

/** The longest a share card's line may be (spec #27 §5.1). */
export const CARD_LINE_MAX = 60;

/** The languages every article must have: a missing part fails the build (#166). */
export const REQUIRED_LANGS: readonly Lang[] = ["en", "ms"];

/** An article's address in English: `/articles/<slug>`. */
export function articlePath(slug: string): `/${string}` {
	return `/articles/${slug}`;
}

/** An article in one of its languages, or none when it has no part in that language. */
export function inLang(article: Article, lang: Lang): LocalArticle | undefined {
	const text = article.text[lang];
	if (!text) return undefined;
	const { text: _all, card: _card, sources, ...shared } = article;
	return {
		...shared,
		lang,
		text,
		sources: sources.map((source) => ({
			...source,
			publisher: textIn(source.publisher, lang),
			title: textIn(source.title, lang),
		})),
	};
}
