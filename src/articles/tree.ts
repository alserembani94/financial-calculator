// An article page's text as an element tree (ADR-0009), in its final layout (#167; prototype #142,
// article B with C's contents): the article's own column, with the h1, the update note, "In
// short", the body and the related pages, then its details: the tags, the byline, the dates, "On
// this page" and the sources. On laptops the details are a panel beside the column; narrower, they
// follow it in one column, in the same order, but for "On this page", which comes after "In short"
// there, before the body, so it's of use on a phone (owner-questions Q13). The build writes the tree
// into the page's shell as HTML and the app draws the same tree, so the text a crawler reads is the
// text a reader sees, with the same classes.

import { formatDate, type Lang, pageHref } from "../site/language";
import { SITE_WORDS } from "../site/words";
import type { LocalArticle, RelatedPage } from "./article";
import { AUTHORS, authorName } from "./authors";
import type { Child, El } from "./element";
import type { Block, Inline } from "./markdown";
import { TAGS } from "./tags";
import { ARTICLE_WORDS } from "./words";

/**
 * The page's `<main>`, in the app and in the shell, so the text starts in the same place. As wide
 * as the header from `lg`, where an article has its side panel and the list its cards.
 */
export const MAIN_CLASS =
	"mx-auto w-full max-w-2xl px-(--gutter-page) py-6 lg:max-w-6xl";
/** The wrapper around the app's header, `<main>` and footer, as on every page. */
export const PAGE_CLASS = "flex min-h-full flex-col";

/**
 * The room the app's header takes, held in an article's shell until the app draws its header
 * there, so the text doesn't jump down when it does (CR165-1): `SiteHeader`'s border, then its
 * row, holding the header's own words hidden. The row wraps where the header's does, as it's the
 * same words in the same fonts and sizes, whatever the browser's font metrics or text size.
 */
export const HEADER_SPACE_CLASS = "border-b border-line-neutral";
/** The header's row: its width, padding and gaps (`SiteHeader`), hidden (`visibility: hidden`). */
const HEADER_ROW_CLASS =
	"invisible mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-2 gap-y-2 px-(--gutter-page) py-3 lg:max-w-6xl";
/** The wordmark's link, its logo, its mark's 32px and its word, as `Wordmark` at `medium`. */
const WORDMARK_CLASS = {
	link: "inline-flex min-h-11 items-center",
	logo: "inline-flex items-center gap-2",
	mark: "size-8 shrink-0",
	word: "font-display font-semibold leading-none text-title-md-fit",
};
/** The row's end below `lg`: Add details and Menu, as `SiteHeader` and `SiteMenu` size them. */
const HEADER_END_CLASS = "flex items-center gap-2 lg:gap-4";
/** Add details: `buttonStyles` at `secondary`, with `SiteHeader`'s sizing. */
const ADD_DETAILS_CLASS =
	"inline-flex h-11 min-h-11 items-center justify-center gap-2 border px-3 text-body font-semibold lg:me-1 lg:px-4";
/** Menu: `SiteMenu`'s icon-only button, 44px square, reaching into the gutter. */
const MENU_CLASS = "inline-flex min-h-11 min-w-11 min-[20rem]:-me-2 lg:hidden";

/**
 * The h1 of an article and of the list pages, as About's: a word too long for the line breaks
 * rather than overflow.
 */
export const H1_CLASS =
	"hyphens-auto font-display text-title-lg wrap-break-word";

/** A tag's label, on an article page and in the list pages. */
export const TAG_CLASS =
	"rounded-chip bg-surface-neutral px-2 py-0.5 text-small";

/** A link's classes in the shell; the app draws links with the design system's `Link`. */
export const LINK_CLASS =
	"text-interactive-primary underline decoration-1 underline-offset-4";

/**
 * The ids of the "On this page" headings, which name the contents' navigation: the one above the
 * body, below `lg`, and the one in the side panel, from `lg`. Each place hides the other's from
 * everyone (`display: none`), so a screen reader and the tab order meet the contents only once.
 */
export const CONTENTS_ID = "on-this-page";
export const PANEL_CONTENTS_ID = "on-this-page-panel";

const el = (
	tag: string,
	className: string | undefined,
	children: Child[],
	attrs?: Record<string, string>,
): El => ({
	tag,
	...(className ? { className } : {}),
	...(attrs ? { attrs } : {}),
	children,
});

/** A link: to a page on this site in the page's language, to a part of this page, or elsewhere. */
function link(href: string, children: Child[], lang: Lang): El {
	const to = href.startsWith("/") ? pageHref(lang, href) : href;
	return el("a", LINK_CLASS, children, { href: to });
}

function inline(nodes: readonly Inline[], lang: Lang): Child[] {
	return nodes.map((node) => {
		if (typeof node === "string") return node;
		if (node.type === "strong")
			return el("strong", "font-semibold", inline(node.children, lang));
		return link(node.href, inline(node.children, lang), lang);
	});
}

/** Inline text without its marks: a heading's words in the contents list. */
function plain(nodes: readonly Inline[]): string {
	return nodes
		.map((node) => (typeof node === "string" ? node : plain(node.children)))
		.join("");
}

/** One entry of "On this page": a heading of the body, and the id it's linked by. */
export interface ContentsEntry {
	id: string;
	text: string;
}

/**
 * "On this page" (#167, prototype #142 C): each h2 of the body, in order, with an id made from its
 * words, so a link to a section reads as what it is (`#whats-changing`). Lower case, letters and
 * digits joined by hyphens, accents and apostrophes dropped; a heading with none is "section"; a
 * repeat takes "-2", "-3". Never `CONTENTS_ID` or `PANEL_CONTENTS_ID`, which the contents' own
 * headings have.
 */
export function contents(body: readonly Block[]): ContentsEntry[] {
	const used = new Set([CONTENTS_ID, PANEL_CONTENTS_ID]);
	return body.flatMap((node) => {
		if (node.type !== "heading" || node.level !== 2) return [];
		const text = plain(node.children);
		const base =
			text
				.normalize("NFKD")
				.replace(/\p{M}/gu, "")
				.toLowerCase()
				.replace(/['’]/g, "")
				.replace(/[^a-z0-9]+/g, "-")
				.replace(/^-|-$/g, "") || "section";
		let id = base;
		for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
		used.add(id);
		return [{ id, text }];
	});
}

const cell = "px-3 py-2 text-start align-top";

function block(node: Block, lang: Lang, ids: ReadonlyMap<Block, string>): El {
	switch (node.type) {
		case "heading": {
			if (node.level === 3)
				return el("h3", "text-body font-semibold", inline(node.children, lang));
			const id = ids.get(node);
			// Space above it when "On this page" scrolls to it.
			return el(
				"h2",
				"mt-4 scroll-mt-4 text-title-sm",
				inline(node.children, lang),
				id ? { id } : undefined,
			);
		}
		case "paragraph":
			return el("p", "text-body", inline(node.children, lang));
		case "list":
			return el(
				node.ordered ? "ol" : "ul",
				`flex flex-col gap-1 ps-5 text-body ${node.ordered ? "list-decimal" : "list-disc"}`,
				node.items.map((item) => el("li", undefined, inline(item, lang))),
			);
		case "table":
			// Scrolls on its own when it's wider than the page (320px, 200% text), so the page never
			// scrolls sideways (QA165-1). A named region in the tab order, so a keyboard can scroll it
			// too (axe's scrollable-region-focusable, QA165-2).
			return el(
				"div",
				"overflow-x-auto rounded-card border border-line-neutral outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
				[
					el("table", "w-full border-collapse text-small", [
						el("thead", "bg-surface-neutral text-content-secondary", [
							el(
								"tr",
								undefined,
								node.head.map((head) =>
									el("th", `${cell} font-semibold`, inline(head, lang), {
										scope: "col",
									}),
								),
							),
						]),
						el(
							"tbody",
							"divide-y divide-line-neutral",
							node.rows.map((row) =>
								el(
									"tr",
									undefined,
									row.map((value) => el("td", cell, inline(value, lang))),
								),
							),
						),
					]),
				],
				{
					role: "region",
					"aria-label": ARTICLE_WORDS[lang].ARTICLE.table,
					tabindex: "0",
				},
			);
		case "image":
			return el("img", "h-auto max-w-full rounded-card", [], {
				src: node.src,
				alt: node.alt,
			});
	}
}

/**
 * The byline (#141, #167): "By Atif, written with Claude (AI)". The people first, then any AI
 * co-author, always with "(AI)". Each name with a page links to it: Atif to About in the page's
 * language, Claude to Anthropic's page on Claude.
 */
export function byline(authors: LocalArticle["authors"], lang: Lang): Child[] {
	const words = ARTICLE_WORDS[lang].ARTICLE;
	const name = (id: (typeof authors)[number]): Child => {
		const author = AUTHORS[id];
		const text = author.ai
			? words.ai(authorName(id, lang))
			: authorName(id, lang);
		return author.href ? link(author.href, [text], lang) : text;
	};
	const people = authors.filter((id) => !AUTHORS[id].ai);
	const ais = authors.filter((id) => AUTHORS[id].ai);
	return words.byline(people.map(name), ais.map(name));
}

/** A related page's name, as the header and the footer name it. */
function pageName(page: RelatedPage, lang: Lang): string {
	const { NAV, FOOTER } = SITE_WORDS[lang];
	return page === "salary" || page === "map" ? NAV[page] : FOOTER.links[page];
}

/** A heading in the details: quieter than the body's headings, as the details are. */
const DETAIL_HEADING = "text-body font-semibold";

/**
 * An article's whole text in its language, as the `<article>` inside the page's `<main>`: its
 * column, then its details (see the top of this file).
 */
export function articleTree(article: LocalArticle): El {
	const { lang, text } = article;
	const words = ARTICLE_WORDS[lang].ARTICLE;
	const { NAV } = SITE_WORDS[lang];
	const updated = article.updated[lang];
	const sections = contents(text.body);
	const headings = text.body.filter(
		(node) => node.type === "heading" && node.level === 2,
	);
	const ids = new Map(headings.map((node, i) => [node, sections[i].id]));
	const quiet = "text-small text-content-secondary";
	const related = article.related ?? [];
	// "On this page" (prototype #142 C), drawn twice, as no one element can be both above the
	// body on a phone and inside the side panel on a laptop: each shows only where it belongs.
	const contentsNav = (className: string, id: string): El[] =>
		sections.length > 0
			? [
					el(
						"nav",
						className,
						[
							el("h2", DETAIL_HEADING, [words.contents], { id }),
							el(
								"ol",
								"flex flex-col gap-2 text-small",
								sections.map((section) =>
									el("li", undefined, [
										link(`#${section.id}`, [section.text], lang),
									]),
								),
							),
						],
						{ "aria-labelledby": id },
					),
				]
			: [];

	const column = el(
		"div",
		"flex min-w-0 flex-col gap-4 lg:max-w-3xl lg:flex-1",
		[
			el("header", "flex flex-col gap-4", [
				// A long word breaks (hyphenated in the page's language) rather than push the page
				// sideways: "Belanjawan" alone is wider than 320px with 200% text (#166).
				el("h1", H1_CLASS, [text.title]),
				// The update note, when there is one, straight under the title (spec #163, story 11).
				...(article.note
					? [
							el(
								"p",
								"rounded-card bg-surface-neutral p-(--padding-inset) text-body",
								[article.note],
								{ role: "note" },
							),
						]
					: []),
				// "In short": the point before the detail (spec #163, story 5).
				...(text.summary
					? [
							el(
								"section",
								"flex flex-col gap-2 rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card)",
								[
									el("h2", "text-small font-semibold text-content-secondary", [
										words.inShort,
									]),
									el("p", "text-body", [text.summary]),
								],
							),
						]
					: []),
			]),
			// Below `lg`: after "In short", before the body (owner-questions Q13).
			...contentsNav("flex flex-col gap-2 lg:hidden", CONTENTS_ID),
			...text.body.map((node) => block(node, lang, ids)),
			// Petawang's own pages the article touches, at its end (#167).
			...(related.length > 0
				? [
						el("section", "mt-4 flex flex-col gap-3", [
							el("h2", "text-title-sm", [words.related]),
							el(
								"ul",
								"flex flex-col gap-3",
								related.map((page) =>
									el("li", "flex flex-col items-start gap-1", [
										link(`/${page}`, [pageName(page, lang)], lang),
										el("span", quiet, [NAV.lines[page]]),
									]),
								),
							),
						]),
					]
				: []),
		],
	);

	const details = el(
		"div",
		"flex flex-col gap-6 border-t border-line-neutral pt-6 lg:w-72 lg:shrink-0 lg:border-t-0 lg:pt-2",
		[
			el(
				"ul",
				"flex flex-wrap gap-2",
				article.tags.map((tag) => el("li", TAG_CLASS, [TAGS[tag][lang]])),
			),
			el("div", "flex flex-col gap-1", [
				el("p", quiet, byline(article.authors, lang)),
				el("p", quiet, [words.published(formatDate(article.published, lang))]),
				// The updated date only when it differs from the published one (#141).
				...(updated && updated !== article.published
					? [el("p", quiet, [words.updated(formatDate(updated, lang))])]
					: []),
			]),
			// From `lg`, in the panel: after the dates, before the sources.
			...contentsNav("hidden flex-col gap-2 lg:flex", PANEL_CONTENTS_ID),
			el("section", "flex flex-col gap-2", [
				el("h2", DETAIL_HEADING, [words.sources]),
				el(
					"ul",
					"flex flex-col gap-2 text-small",
					article.sources.map((source) =>
						el(
							"li",
							undefined,
							words.source(
								source.publisher,
								link(source.href, [source.title], lang),
								formatDate(source.checked, lang),
							),
						),
					),
				),
			]),
		],
	);

	return el(
		"article",
		"flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between lg:gap-12",
		[column, details],
	);
}

/**
 * An article page's static text for its shell (ADR-0009): the page's wrapper as the app draws it,
 * with the header's room held, hidden, for the app's header (CR165-1), then `<main>` holding the
 * article's tree.
 */
export function articleShell(article: LocalArticle): El {
	return el("div", PAGE_CLASS, [
		el(
			"div",
			HEADER_SPACE_CLASS,
			[
				el("div", HEADER_ROW_CLASS, [
					el("span", WORDMARK_CLASS.link, [
						el("span", WORDMARK_CLASS.logo, [
							el("span", WORDMARK_CLASS.mark, []),
							el("span", WORDMARK_CLASS.word, ["petawang"]),
						]),
					]),
					el("div", HEADER_END_CLASS, [
						el("span", ADD_DETAILS_CLASS, [SITE_WORDS[article.lang].NAV.add]),
						el("span", MENU_CLASS, []),
					]),
				]),
			],
			{ "aria-hidden": "true" },
		),
		el("main", MAIN_CLASS, [articleTree(article)]),
	]);
}
