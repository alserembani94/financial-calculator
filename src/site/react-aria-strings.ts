// React Aria's own words, supplied by Petawang (#105, #107). React Aria reads its strings from
// two globals when they're set, the way its `LocalizedStringProvider` sets them with an inline
// script on a server-rendered page. An inline script would need the CSP to allow it, so the app's
// own bundle (same origin, `script-src 'self'`) sets them instead, before anything renders.
// React Aria reads the globals once, on the first component that needs a string, and keeps them
// for the page's life; the language switch loads a new page (#78), so that's always the right one.

import { type Lang, LOCALE } from "./language";

/** Where React Aria looks (`@internationalized/string`'s `LocalizedStringDictionary`). */
export const LOCALE_KEY = Symbol.for("react-aria.i18n.locale");
export const STRINGS_KEY = Symbol.for("react-aria.i18n.strings");

/** A package string table: each React Aria package's words, by key. */
export type PackageStrings = Record<string, Record<string, unknown>>;

/**
 * Gives React Aria the page language's locale and its words: `REACT_ARIA` from that language's
 * site wording (`SITE_WORDS[lang].REACT_ARIA`), as src/main.tsx passes it. Call it before the
 * first render. It imports no wording itself, so the unit setup can give the English table
 * without loading the Malay modules a test may mock.
 */
export function supplyReactAriaStrings(
	lang: Lang,
	strings: PackageStrings,
): void {
	const globals = window as unknown as Record<symbol, unknown>;
	globals[LOCALE_KEY] = LOCALE[lang];
	globals[STRINGS_KEY] = strings;
}
