/**
 * The page registry: the one source for every page's SEO text (spec #27 §6.1).
 *
 * How a page gets SEO: add an entry to `pagesFor`. From #30 on, the build reads this registry
 * and does the rest: the page's head shell, its sitemap line, its share card and its `llms.txt`
 * line (spec #27 §6). Once it does, nothing else writes a title, a description or a meta tag.
 *
 * - The site origin is written once, in `ORIGIN`. A move to another domain changes that line.
 * - A year in any string comes from `LATEST_YEAR`, never typed, so a new year of rules updates
 *   the text with it. Each string is still one whole sentence, for translation (`docs/brand.md`).
 * - The unit tests hold every entry to the limits: title and description length, the card's
 *   name and line length, the words `docs/brand.md` avoids, and the shape of paths and files.
 */

// A relative path, not `#/breakdown`: the build config reads this file too (seo-shells.ts).
import { LATEST_YEAR } from "../breakdown/years";

/** The site's origin, the only place it is written. */
export const ORIGIN = "https://finance.alserembani.com";

/** The site's name, as `og:site_name` and the end of every title. */
export const SITE_NAME = "Petawang";

/** The licence of the rules data and the education text (docs/licence.md): CC BY 4.0. */
export const LICENSE = "https://creativecommons.org/licenses/by/4.0/";
/** The attribution CC BY 4.0 asks for: the site name and its host. */
export const ATTRIBUTION = `${SITE_NAME}, ${new URL(ORIGIN).host}`;

/** The pages' language, matching `I18nProvider locale="en-MY"`. */
export const LANGUAGE = "en-MY";

/** The text on a share card's picture (spec #27 §5.1). */
export interface Card {
	/** The page's name, in sentence case. At most 24 characters. None on the default card. */
	name?: string;
	/** The headline. At most 60 characters on a page's own card. */
	line: string;
	/** The line under the headline on a page that describes rules: "Using 2026 rules." */
	rules?: string;
	/** `og:image:alt` and `twitter:image:alt`. */
	alt: string;
}

/** A page's share strings. Without `line` and `alt`, the page shows the site default card. */
export interface OgText extends Partial<Card> {
	/** `og:title`: the title without the site name, as chat apps cut long titles. */
	title: string;
}

/** One page's SEO text. */
export interface PageEntry {
	id: string;
	/** The page's address. None for the not-found page, which has no stable address. */
	path?: string;
	/** The head shell's file in `dist/`. */
	file: string;
	/** `<title>`, ending with the site name. At most 60 characters. */
	title: string;
	/** The meta description and `og:description`. At most 155 characters. */
	description: string;
	og: OgText;
	/** The page's JSON-LD, if any. */
	jsonLd?: JsonLd;
	/** `<meta name="robots">`. None means index, follow. */
	robots?: "noindex";
	/** The date the page's rules or text last changed (YYYY-MM-DD), never the build date. */
	dateModified?: string;
}

/** A JSON-LD document: plain data, serialised by the build. */
export type JsonLd = { [key: string]: JsonValue };
type JsonValue = string | number | boolean | null | JsonValue[] | JsonLd;

/** The shape of a page's path: it joins the origin in the canonical and the sitemap (#30, #32). */
export const SAFE_PATH = /^\/[a-z0-9/-]*$/;

/** A real calendar day as YYYY-MM-DD, the sitemap's `lastmod` format (#32). */
export function isRealDay(date: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
	const day = new Date(`${date}T00:00:00Z`);
	// 2026-02-30 parses as 2 March, so the day must come back unchanged.
	return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(date);
}

/** An absolute address on this site. */
export function absolute(path: string): string {
	return `${ORIGIN}${path}`;
}

/** The site default card: the brand's one line, no page name (spec #27 §5.3). */
export const DEFAULT_CARD: Card = {
	line: "Petawang maps your money using Malaysia's public rules and benchmarks.",
	alt: "Petawang: your money, mapped. Petawang maps your money using Malaysia's public rules and benchmarks.",
};

const WEBSITE_ID = `${ORIGIN}/#website`;
const SALARY_PATH = "/salary";

/** The Salary page's graph: the site and the calculator (spec #27 §4.1). */
function salaryJsonLd(description: string): JsonLd {
	const url = absolute(SALARY_PATH);
	return {
		"@context": "https://schema.org",
		"@graph": [
			{
				"@type": "WebSite",
				"@id": WEBSITE_ID,
				url: absolute("/"),
				name: SITE_NAME,
				inLanguage: LANGUAGE,
			},
			{
				"@type": "WebApplication",
				"@id": `${url}#app`,
				name: "Petawang salary take-home calculator",
				url,
				description,
				applicationCategory: "FinanceApplication",
				operatingSystem: "Any",
				browserRequirements: "Requires JavaScript.",
				isAccessibleForFree: true,
				inLanguage: LANGUAGE,
				isPartOf: { "@id": WEBSITE_ID },
			},
		],
	};
}

/**
 * Every page's entry, with the year's strings for `year`. Use `PAGES`; the tests call this with
 * another year to show that only the year's strings change.
 */
export function pagesFor(year: number = LATEST_YEAR): PageEntry[] {
	const salaryDescription = `See where a monthly salary goes in Malaysia: EPF, SOCSO, EIS, PCB, take-home and what your employer pays, using ${year} rules. Your money, mapped.`;
	return [
		{
			id: "salary",
			path: SALARY_PATH,
			file: "salary.html",
			title: "Salary take-home calculator for Malaysia · Petawang",
			description: salaryDescription,
			og: {
				title: "Salary take-home calculator for Malaysia",
				name: "Salary",
				line: "See where each ringgit goes, from EPF to income tax.",
				rules: `Using ${year} rules.`,
				alt: `Petawang: salary take-home calculator for Malaysia. See where each ringgit goes, from EPF to income tax, using ${year} rules.`,
			},
			jsonLd: salaryJsonLd(salaryDescription),
		},
		{
			id: "not-found",
			file: "404.html",
			title: "Page not found · Petawang",
			description:
				"The address you followed has no page. The salary breakdown is on Petawang's Salary page.",
			og: { title: "Page not found" },
			robots: "noindex",
		},
	];
}

/** Every page's entry, for the latest year whose rules are law. */
export const PAGES: readonly PageEntry[] = pagesFor();

/** A page's canonical address, or none for a page without a path. */
export function canonical(entry: PageEntry): string | undefined {
	return entry.path === undefined ? undefined : absolute(entry.path);
}

/** The card a page shows: its own, or the site default. */
export function cardFor(entry: PageEntry): Card {
	const { name, line, rules, alt } = entry.og;
	return line !== undefined && alt !== undefined
		? { name, line, rules, alt }
		: DEFAULT_CARD;
}
