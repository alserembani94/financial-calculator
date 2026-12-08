// The page language, from the route layout (#81, #105). The root route gives English to every
// page; `src/routes/ms/route.tsx` gives Malay to every page under /ms. Screens never pick a
// language by hand: they read their words with `useWords` and their links with `usePageHref`,
// which both take the language from here. Because the language reaches them through context, it
// is a reactive input, so the React Compiler can't keep one language's words cached in a mounted
// component (ADR-0008).

import { createContext, type ReactNode, use } from "react";
import { I18nProvider } from "react-aria-components";
import { type ByLang, type Lang, LOCALE, pageHref } from "./language";

/**
 * No default: a screen rendered outside a layout has no language, and `useLang` throws rather
 * than quietly showing English.
 */
const PageLang = createContext<Lang | null>(null);

/**
 * Gives everything under it a page language: for `useWords` and `usePageHref`, and for React
 * Aria's own formatting (`I18nProvider`, `en-MY` or `ms-MY`). A route layout renders it.
 */
export function PageLanguage({
	lang,
	children,
}: {
	lang: Lang;
	children: ReactNode;
}) {
	return (
		<PageLang value={lang}>
			<I18nProvider locale={LOCALE[lang]}>{children}</I18nProvider>
		</PageLang>
	);
}

/** The page's language, from the nearest route layout. */
export function useLang(): Lang {
	const lang = use(PageLang);
	if (lang === null)
		throw new Error("useLang: no PageLanguage above this component");
	return lang;
}

/**
 * A feature's words in the page's language: `useWords(SALARY_WORDS)`. `words` is the feature's
 * `ByLang` table (its `words.ts`), never one language's module.
 */
export function useWords<T>(words: ByLang<T>): T {
	return words[useLang()];
}

/** `pageHref` for the page's language: `/about` on an English page, `/ms/about` on a Malay one. */
export function usePageHref(): (path: string) => `/${string}` {
	const lang = useLang();
	return (path) => pageHref(lang, path);
}
