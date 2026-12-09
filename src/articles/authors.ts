// The fixed list of article authors (spec #163, #141): an article names one or more of them, and
// the loader fails the build on any other, or on an article with no human author (articles.ts).

import type { Lang } from "../site/language";

export interface Author {
	/** The name as the byline shows it. */
	name: string;
	/** The name in Malay, when it differs. */
	nameMs?: string;
	/** A page on this site (`/about`, given in the page's language) or a public profile. */
	href?: `/${string}` | `https://${string}`;
	/** An AI co-author: always shown with "(AI)", and never in the JSON-LD `author` (#141). */
	ai: boolean;
}

export const AUTHORS = {
	atif: { name: "Atif", href: "/about", ai: false },
	claude: {
		name: "Claude",
		href: "https://www.anthropic.com/claude",
		ai: true,
	},
} as const satisfies Record<string, Author>;

export type AuthorId = keyof typeof AUTHORS;

export function isAuthor(id: string): id is AuthorId {
	return Object.hasOwn(AUTHORS, id);
}

/** An author's name in a page language. */
export function authorName(id: AuthorId, lang: Lang): string {
	const author: Author = AUTHORS[id];
	return (lang === "ms" ? author.nameMs : undefined) ?? author.name;
}
