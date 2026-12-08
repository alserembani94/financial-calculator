// The address the header's language switch links to (#109): the same page in the other language.
// Kept apart from the switch, with no React, so the build can read `MALAY_PREFIX` (seo-shells.ts).

import type { Lang } from "./language";

/** The other page language: the one the switch offers. */
export const OTHER: Record<Lang, Lang> = { en: "ms", ms: "en" };

/**
 * What a twin address never starts with after its one `/`: more slashes or backslashes, which a
 * browser would read as another site (`//host`, `/\\host`), or a control character or space before
 * them, which a browser's address parser drops (`/\t/host` is `//host`).
 */
// biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are what it cuts.
const LEADING = /^[\x00-\x20/\\]+/;

/**
 * `ms` at the start of a Malay page's address after its `/`, as a whole segment. Only the switch
 * uses it, so a build without the Malay pages checks its scripts don't have it (`checkNoMalay`).
 */
export const MALAY_PREFIX = /^ms(?=[/\\]|$)/;

/**
 * The same address in the other language: `/salary` and `/ms/salary`, `/` and `/ms`. `pathname`
 * is the address as the browser has it (encoded). Any address works, not only a page's, because
 * the not-found page shows the switch too: its twin is the other language's not-found page. The
 * result always starts with one `/` followed by a character that can't begin another site's
 * address (`LEADING`), and an English twin is never under /ms.
 */
export function twinHref(lang: Lang, pathname: string): string {
	const rest = pathname.replace(LEADING, "");
	// An English twin starts with `/ms`, so whatever follows stays on this site.
	if (lang === "en") return rest ? `/ms/${rest}` : "/ms";
	// The Malay page's address without `/ms`. What was after it is cut like the start of the address:
	// `/ms//host` and `/ms/\t/host` are typed not-found addresses too.
	const twin = `/${rest.replace(MALAY_PREFIX, "").replace(LEADING, "")}`;
	// The Malay not-found page at /ms/ms/…: its English twin would be a Malay address, so the
	// switch goes to the English home instead.
	return /^\/ms(?:[/?#]|$)/.test(twin) ? "/" : twin;
}
