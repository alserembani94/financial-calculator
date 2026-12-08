// The page languages and their formats (#105, #106). A page is in one language; wording modules
// take it so each language writes its own dates. Money needs no language: `formatRinggit` prints
// the same in en-MY and ms-MY (#76).

/** A page language: English or Malay. */
export type Lang = "en" | "ms";

/** Each language's code, for `Intl`, `<html lang>` and `I18nProvider` (#81). */
export const LOCALE: Record<Lang, string> = { en: "en-MY", ms: "ms-MY" };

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
