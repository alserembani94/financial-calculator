// The articles' own words, in English (spec #163, #160): an article page's and the list page's.
// The text of each article is in its own folder (content/articles/); these are the words around
// it. A sentence around a name or a link takes it as an element (`Child`) and returns the
// sentence's parts in this language's order.

import type { Child } from "./element";

/** Names joined as a list: "Atif", "Atif and Aisyah", "Atif, Aisyah and Ben". */
function names(list: readonly Child[], and: string): Child[] {
	return list.flatMap((name, i) =>
		i === 0 ? [name] : [i === list.length - 1 ? ` ${and} ` : ", ", name],
	);
}

const byline = (
	people: readonly Child[],
	coauthors: readonly Child[],
): Child[] => [
	"By ",
	...names(people, "and"),
	...(coauthors.length > 0
		? [", written with ", ...names(coauthors, "and")]
		: []),
];

const source = (publisher: string, title: Child, checked: string): Child[] => [
	`${publisher}, `,
	title,
	`. Checked ${checked}.`,
];

export const ARTICLE = {
	/** "By Atif, written with Claude (AI)" (#141, #160). */
	byline,
	/** An AI co-author's name: always with "(AI)" (#141). */
	ai: (name: string) => `${name} (AI)`,
	published: (date: string) => `Published ${date}`,
	/** Shown only when it differs from the published date. */
	updated: (date: string) => `Updated ${date}`,
	sources: "Sources",
	source,
	/** The name of a table's scrolling box, read by a screen reader (QA165-2). */
	table: "Table",
	/** The heading of the box at the top with the article's summary (#167). */
	inShort: "In short",
	/** The heading of the contents list, built from the body's headings (#167). */
	contents: "On this page",
	/** The heading over the links to Petawang's own pages, at the article's end (#167). */
	related: "Related pages in Petawang",
} as const;

/**
 * The list pages, `/articles` (#166): the latest article as a featured card, then every older
 * one, newest first (#167).
 */
export const LIST = {
	heading: "Articles",
	intro:
		"Plain-language pieces on money in Malaysia, and what they mean for your numbers in Petawang.",
	/** The featured card's label: the newest article (#167). */
	latest: "Latest",
	/** The link under each older article; a screen reader hears the article's title with it. */
	read: "Read the article",
} as const;
