// The site's own words (#106): what every page shares (the footer, the Change display panel), the
// not-found page, and each source's title as the screens show it. Every string is here, and each
// sentence is one whole string or one function, so another language can order its own.

import type { SourceId, Year } from "#/breakdown";
import type { SchemeId } from "#/seo/pages";

/** "a, b, c and d": names in an English list, with what goes between them. */
function andList<T>(items: readonly T[]): (string | T)[] {
	return items.flatMap((item, i) =>
		i === 0 ? [item] : [i === items.length - 1 ? " and " : ", ", item],
	);
}

/** The footer's words. Each link names its scheme as the Salary screen's rows do. */
export const FOOTER = {
	nav: "How each deduction works",
	links: {
		epf: "EPF",
		socso: "SOCSO",
		eis: "EIS",
		pcb: "PCB",
	} satisfies Record<SchemeId, string>,
	/**
	 * The line linking each scheme's page, as words and the links in their places: "How each
	 * deduction works: EPF, SOCSO, EIS and PCB." `links` come in the footer's scheme order.
	 */
	line: <T>(links: readonly T[]): (string | T)[] => [
		"How each deduction works: ",
		...andList(links),
		".",
	],
	/** The link to /about (#39), on every page with this footer. */
	about: "About Petawang and how it works things out",
} as const;

/** The words of the header's display settings (#22). */
export const DISPLAY = {
	/** The header button: a verb, as every button's label is (docs/brand.md). */
	button: "Change display",
	/** The panel's title, and its name for screen readers. */
	title: "Display",
	appearance: "Appearance",
	motion: "Motion",
} as const;

/** The not-found page's words (`docs/brand.md`): the fact, then where the salary breakdown is. */
export const NOT_FOUND = {
	heading: "Page not found",
	message: "The address you followed has no page.",
	link: "Go to the Salary page",
} as const;

/**
 * Each source's title as the screens show it, by source id. `src/breakdown/sources.ts` keeps its
 * own English titles for /rules.json, which stays English; a test keeps the two the same here.
 */
const SOURCE_TITLES: Record<SourceId, (year: Year) => string> = {
	epf: () => "Third Schedule contribution rates, from 1 October 2025",
	perkeso: () => "SOCSO (Act 4) and EIS (Act 800) contribution tables",
	lhdn: (year) => `PCB specification for ${year}`,
	ppz: () => "Zakat on income, and the nisab for each year",
};

/** A source's title, as shown on screen, for the year whose rules are shown. */
export const sourceTitle = (id: SourceId, year: Year) =>
	SOURCE_TITLES[id](year);
