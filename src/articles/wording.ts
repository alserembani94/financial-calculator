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
} as const;

/** The list pages, `/articles` (#166): every article, newest first, in a plain layout until #167. */
export const LIST = {
	heading: "Articles",
	intro:
		"Plain-language pieces on money in Malaysia, and what they mean for your numbers in Petawang.",
} as const;
