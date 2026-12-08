// The language a person chose with the header's switch (#109, #82 R2). Kept in this browser's
// local storage only, like the theme, and never sent anywhere (ADR-0002). Only `/` reads it: the
// page the build writes there sends a person to their language's Salary page. Every other
// address opens in its own language whatever is saved, so a shared link reads the same for
// everyone.

import type { Lang } from "./language";

/** Where the choice is kept: one key, named like the site's other keys (`petawang-theme`). */
export const LANGUAGE_KEY = "petawang-language";

/**
 * Keeps the language chosen with the switch. Storage can be blocked or full: the switch still
 * opens the other language's page, and `/` then goes to English, as for a first visit.
 */
export function saveLanguage(lang: Lang, storage?: Pick<Storage, "setItem">) {
	try {
		(storage ?? localStorage).setItem(LANGUAGE_KEY, lang);
	} catch {
		// Not kept: nothing else depends on it.
	}
}

/**
 * Where `/` sends a person: the Malay Salary page when the saved choice is Malay, and the English
 * one for anything else (nothing saved, English, a value this site never writes, or storage that
 * throws). `read` returns the saved value.
 *
 * The build writes this function's own text into the script it serves at `/home.js`
 * (seo-shells.ts, `homeScript`), so it must stay self-contained: no imports, no names from
 * outside it, only syntax every browser that runs the app can parse.
 */
export function homeAddress(read: () => string | null): string {
	try {
		return read() === "ms" ? "/ms/salary" : "/salary";
	} catch {
		return "/salary";
	}
}
