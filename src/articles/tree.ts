// An article page's text as an element tree (ADR-0009): the h1, the byline, the dates, the tags,
// the body and the sources, in a plain layout (the final one comes with #167). The build writes
// it into the page's shell as HTML and the app draws the same tree, so the text a crawler reads
// is the text a reader sees, with the same classes.

import { formatDate, type Lang, pageHref } from "../site/language";
import type { LocalArticle } from "./article";
import { AUTHORS, authorName } from "./authors";
import type { Child, El } from "./element";
import type { Block, Inline } from "./markdown";
import { TAGS } from "./tags";
import { ARTICLE_WORDS } from "./words";

/** The page's `<main>`, in the app and in the shell, so the text starts in the same place. */
export const MAIN_CLASS =
	"mx-auto w-full max-w-2xl px-(--gutter-page) py-6 lg:max-w-3xl";
/** The wrapper around the app's header, `<main>` and footer, as on every page. */
export const PAGE_CLASS = "flex min-h-full flex-col";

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

/** A link: to a page on this site in the page's language, or to another site as it is. */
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

const cell = "px-3 py-2 text-start align-top";

function block(node: Block, lang: Lang): El {
	switch (node.type) {
		case "heading":
			return node.level === 2
				? el("h2", "mt-4 text-title-sm", inline(node.children, lang))
				: el("h3", "text-body font-semibold", inline(node.children, lang));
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

/** The byline: the people first, then any AI co-author, each with "(AI)" (#141). */
function byline(article: LocalArticle): Child[] {
	const { lang } = article;
	const words = ARTICLE_WORDS[lang].ARTICLE;
	const name = (id: (typeof article.authors)[number]): Child => {
		const author = AUTHORS[id];
		const text = author.ai
			? words.ai(authorName(id, lang))
			: authorName(id, lang);
		return author.href ? link(author.href, [text], lang) : text;
	};
	const people = article.authors.filter((id) => !AUTHORS[id].ai);
	const ais = article.authors.filter((id) => AUTHORS[id].ai);
	return words.byline(people.map(name), ais.map(name));
}

/** An article's whole text in its language, as the `<article>` inside the page's `<main>`. */
export function articleTree(article: LocalArticle): El {
	const { lang, text } = article;
	const words = ARTICLE_WORDS[lang].ARTICLE;
	const updated = article.updated[lang];
	const quiet = "text-small text-content-secondary";
	return el("article", "flex flex-col gap-4", [
		el("header", "flex flex-col gap-2", [
			// A long word breaks (hyphenated in the page's language) rather than push the page sideways:
			// "Belanjawan" alone is wider than 320px with 200% text (#166).
			el("h1", H1_CLASS, [text.title]),
			el("p", quiet, byline(article)),
			el("p", quiet, [words.published(formatDate(article.published, lang))]),
			// The updated date only when it differs from the published one (#141).
			...(updated && updated !== article.published
				? [el("p", quiet, [words.updated(formatDate(updated, lang))])]
				: []),
			el(
				"ul",
				"flex flex-wrap gap-2",
				article.tags.map((tag) => el("li", TAG_CLASS, [TAGS[tag][lang]])),
			),
		]),
		...text.body.map((node) => block(node, lang)),
		el("section", "mt-4 flex flex-col gap-2", [
			el("h2", "text-title-sm", [words.sources]),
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
	]);
}
