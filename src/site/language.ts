// The page languages and their formats (#105, #106). A page is in one language; wording modules
// take it so each language writes its own dates. Money needs no language: `formatRinggit` prints
// the same in en-MY and ms-MY (#76).

/** A page language: English or Malay. */
export type Lang = "en" | "ms";

/** Each language's code, for `Intl`, `<html lang>` and `I18nProvider` (#81). */
export const LOCALE: Record<Lang, string> = { en: "en-MY", ms: "ms-MY" };

/**
 * Names kept apart by a middle dot, "a · b", the same in every language: for titles in a list,
 * where "and" would read as part of a title that ends in "?" (#225).
 */
export function dotList<T>(items: readonly T[]): (T | string)[] {
	return items.flatMap((item, i) => (i === 0 ? [item] : [" · ", item]));
}

/**
 * A YYYY-MM-DD day written out in the page's language: "7 December 2026", or "7 Disember 2026"
 * in Malay. Read as a calendar day in UTC, so the device's time zone can't move it a day.
 */
export function formatDate(iso: string, lang: Lang): string {
	return new Intl.DateTimeFormat(LOCALE[lang], {
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	}).format(new Date(`${iso}T00:00:00Z`));
}

/**
 * A YYYY-MM month written out in the page's language: "December 2026", or "Disember 2026" in
 * Malay. Read in UTC, as `formatDate` is.
 */
export function formatMonth(month: string, lang: Lang): string {
	return new Intl.DateTimeFormat(LOCALE[lang], {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	}).format(new Date(`${month}-01T00:00:00Z`));
}

/** A month's name alone, 1 for January, in the page's language: "December", or "Disember". */
export function formatMonthName(month: number, lang: Lang): string {
	return new Intl.DateTimeFormat(LOCALE[lang], {
		month: "long",
		timeZone: "UTC",
	}).format(new Date(Date.UTC(2026, month - 1, 1)));
}

/** Where a phone has no room for the full name (#578): "Dec", or "Dis". */
const SHORT_MONTHS: Record<Lang, readonly string[]> = {
	en: "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "),
	ms: "Jan Feb Mac Apr Mei Jun Jul Ogos Sep Okt Nov Dis".split(" "),
};
export const shortMonthName = (month: number, lang: Lang): string =>
	SHORT_MONTHS[lang][month - 1];

/** Each language's address prefix: English pages sit at the root, Malay ones under `/ms` (#105). */
export const PREFIX: Record<Lang, string> = { en: "", ms: "/ms" };

/**
 * A page's address in a language, from its English address: `/about` is `/ms/about` on a Malay
 * page (#81). In-app links to pages go through this (`usePageHref`), so a Malay page never links
 * to an English one by accident. `/` is the language's home: `/` or `/ms`, which each send on to
 * their Salary page. Files that stay English (`/rules.json`, `/llms.txt`) aren't pages: link them
 * as they are.
 *
 * Throws on a path that isn't a site address (no leading `/`, or `//` or `/\` to another host, as
 * browsers read a backslash as a slash) or is already under a language prefix, rather than
 * writing an address that leads nowhere.
 */
export function pageHref(lang: Lang, path: string): `/${string}` {
	if (!path.startsWith("/") || /^\/[/\\]/.test(path))
		throw new Error(`pageHref: not a site address: ${path}`);
	if (/^\/ms(?:[/?#]|$)/.test(path))
		throw new Error(`pageHref: already in a language: ${path}`);
	const prefix = PREFIX[lang];
	// Starts with "/" either way: the path does, checked above, and a prefix does.
	return (path === "/" && prefix ? prefix : `${prefix}${path}`) as `/${string}`;
}

/** Whether an address is under /ms: a Malay page's, or a missing one that gets the Malay not-found page. */
export const isMalayPath = (pathname: string) =>
	pathname === PREFIX.ms || pathname.startsWith(`${PREFIX.ms}/`);

/**
 * The page language from `<html lang>`, which the page's shell writes (`ms-MY` or `en-MY`).
 * Anything else, such as the development server's page, is English.
 */
export function langOfCode(code: string): Lang {
	return code === LOCALE.ms ? "ms" : "en";
}

/**
 * A language's version of a wording module's type: every string widened to `string`, keeping
 * functions, arrays and nesting. A function's return is widened only where it is a string (its
 * literal returns: `outOfDate`'s three sentences), not walked into: a function that returns
 * React nodes or an object of sentences keeps its return type. The English modules are
 * written `as const`, so their own type holds each English string as a literal that no other
 * language could match; a Malay module is typed `Words<typeof English>` instead (CR106-1).
 *
 * A generic function loses its type parameter here, so a function that must stay generic gets an
 * explicit, non-generic type in the English module (`FOOTER.line`).
 */
export type Words<T> = T extends string
	? string
	: T extends (...args: infer A) => infer R
		? (...args: A) => R extends string ? string : R
		: T extends object
			? { readonly [K in keyof T]: Words<T[K]> }
			: T;

/** Something in every page language: a feature's words, one module per language (`words.ts`). */
export type ByLang<T> = { readonly [L in Lang]: T };
