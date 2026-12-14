// Every page's title, in a module of its own (CR11-5). The page registry (pages.ts) builds each
// entry's `<title>` and `og:title` from here, and the root route sets the tab's title after an
// in-app navigation from here too (spec #27 §6.2), so the app's entry chunk carries these strings
// and not the registry's descriptions, cards and JSON-LD. It imports only the languages' module,
// which imports nothing, by a relative path: the build config reads it through pages.ts
// (seo-shells.ts).

import { type Lang, PREFIX } from "../site/language";

/** The site's name, as `og:site_name` and the end of every title. */
export const SITE_NAME = "Petawang";

/** Each page's title without the site name (its `og:title`), by registry id. */
export const OG_TITLES = {
	salary: "Salary take-home calculator for Malaysia",
	commitments: "Your commitments: loans and monthly payments",
	"tax-relief": "Tax relief",
	"what-you-own": "What you own",
	simulator: "Simulator: try a retirement age",
	map: "Your map: EPF retirement savings at 60",
	epf: "Employees Provident Fund (EPF) rates in Malaysia",
	socso: "Social Security (SOCSO) rates in Malaysia",
	eis: "Employment Insurance (EIS) rates in Malaysia",
	pcb: "Income tax (PCB) deductions in Malaysia",
	reliefs: "How tax relief works",
	ccris: "What is CCRIS?",
	interest: "How loan interest works",
	"savings-and-investments": "Kinds of savings and investments",
	"check-a-firm": "How to check a firm or scheme",
	articles: "Articles",
	about: "About Petawang and how it works things out",
	"not-found": "Page not found",
} as const;

export type TitledPage = keyof typeof OG_TITLES;

/**
 * Each Malay page's title without the site name (#113), by its English twin's registry id: written
 * as a Malaysian searches, "kadar caruman KWSP", and short enough that the whole `<title>` keeps to
 * 60 characters. /about's Malay page shows these as the pages' names too (src/about/wording.ms.ts).
 */
export const OG_TITLES_MS: { readonly [K in TitledPage]: string } = {
	salary: "Kalkulator gaji bersih untuk Malaysia",
	commitments: "Komitmen anda: pinjaman dan bayaran bulanan",
	"tax-relief": "Pelepasan cukai",
	"what-you-own": "Harta anda",
	simulator: "Simulator: cuba umur persaraan berbeza",
	map: "Peta anda: simpanan persaraan KWSP pada umur 60",
	epf: "Kadar caruman KWSP di Malaysia",
	socso: "Kadar caruman PERKESO di Malaysia",
	eis: "Kadar caruman SIP di Malaysia",
	pcb: "Potongan cukai pendapatan (PCB) di Malaysia",
	reliefs: "Memahami pelepasan cukai",
	ccris: "Apa itu CCRIS?",
	interest: "Cara faedah pinjaman dikira",
	"savings-and-investments": "Jenis simpanan dan pelaburan",
	"check-a-firm": "Cara menyemak syarikat atau skim",
	articles: "Artikel",
	about: "Tentang Petawang dan cara pengiraannya",
	"not-found": "Halaman tidak dijumpai",
};

/** A page's title without the site name, in its language. */
export function ogTitle(id: TitledPage, lang: Lang = "en"): string {
	return lang === "ms" ? OG_TITLES_MS[id] : OG_TITLES[id];
}

/** A page's `<title>`: its own title in its language, then the site's name. */
export function pageTitle(id: TitledPage, lang: Lang = "en"): string {
	return `${ogTitle(id, lang)} · ${SITE_NAME}`;
}

/** The longest a `<title>` may be: search results cut longer ones (spec #27 §6.1). */
export const TITLE_MAX = 60;

/**
 * An article's `<title>` (#168): its own title, then the site's name, as every page's, when the
 * two fit in `TITLE_MAX`; otherwise the article's title alone, so a search result shows the whole
 * title rather than a cut one. The head shell (article-seo.ts) and the page itself, after an
 * in-app navigation, both use this. A title that doesn't fit even alone fails the build there.
 */
export function articleTitle(title: string): string {
	const full = `${title} · ${SITE_NAME}`;
	return full.length <= TITLE_MAX ? full : title;
}

/** Whether an address is under /ms: a Malay page's, or a missing one that gets the Malay not-found page. */
const isMalay = (pathname: string) =>
	pathname === PREFIX.ms || pathname.startsWith(`${PREFIX.ms}/`);

/**
 * The titles of the pages with an address, by address. Every such page's path is `/<id>`, and its
 * Malay twin's `/ms/<id>` (#108), with its Malay title (#113).
 */
const BY_PATH: ReadonlyMap<string, string> = new Map(
	(Object.keys(OG_TITLES) as TitledPage[])
		.filter((id) => id !== "not-found")
		.flatMap((id) => [
			[`/${id}`, pageTitle(id)],
			[`${PREFIX.ms}/${id}`, pageTitle(id, "ms")],
		]),
);

/**
 * The title for an address, from the route that matched it (its id, as TanStack Router gives it).
 * An address that no route matches in full gets the not-found page's title. A route with no
 * title (the showcase, in development only, or a page with a parameter, which sets its own) gets
 * none, and the title is left alone. Under /ms,
 * the not-found title is the Malay one, as the host serves ms/404.html there. The registry
 * tests check this against every entry (src/seo/pages.test.ts).
 */
export function titleFor(
	pathname: string,
	routeId: string | undefined,
): string | undefined {
	// A layout's index route has a trailing slash in its id (`/showcase/`).
	const route = routeId?.replace(/(.)\/$/, "$1");
	// A route with a parameter (`/articles/$slug`) is one page per address: the page sets its
	// own title (an article's, from its record, #165), so this leaves the title alone.
	if (route?.includes("$")) return undefined;
	if (route !== pathname)
		return pageTitle("not-found", isMalay(pathname) ? "ms" : "en");
	return BY_PATH.get(pathname);
}
