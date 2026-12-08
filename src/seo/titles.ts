// Every page's title, in a module of its own (CR11-5). The page registry (pages.ts) builds each
// entry's `<title>` and `og:title` from here, and the root route sets the tab's title after an
// in-app navigation from here too (spec #27 §6.2), so the app's entry chunk carries these strings
// and not the registry's descriptions, cards and JSON-LD. It imports nothing: the build config
// reads it through pages.ts (seo-shells.ts).

/** The site's name, as `og:site_name` and the end of every title. */
export const SITE_NAME = "Petawang";

/** Each page's title without the site name (its `og:title`), by registry id. */
export const OG_TITLES = {
	salary: "Salary take-home calculator for Malaysia",
	map: "Your map: EPF retirement savings at 60",
	epf: "Employees Provident Fund (EPF) rates in Malaysia",
	socso: "Social Security (SOCSO) rates in Malaysia",
	eis: "Employment Insurance (EIS) rates in Malaysia",
	pcb: "Income tax (PCB) deductions in Malaysia",
	about: "About Petawang and how it works things out",
	"not-found": "Page not found",
} as const;

export type TitledPage = keyof typeof OG_TITLES;

/** A page's `<title>`: its own title, then the site's name. */
export function pageTitle(id: TitledPage): string {
	return `${OG_TITLES[id]} · ${SITE_NAME}`;
}

/**
 * The titles of the pages with an address, by address. Every such page's path is `/<id>`, and its
 * Malay twin's `/ms/<id>` (#108), whose title is the English one until the Malay titles come (#113).
 */
const BY_PATH: ReadonlyMap<string, string> = new Map(
	(Object.keys(OG_TITLES) as TitledPage[])
		.filter((id) => id !== "not-found")
		.flatMap((id) => [
			[`/${id}`, pageTitle(id)],
			[`/ms/${id}`, pageTitle(id)],
		]),
);

/**
 * The title for an address, from the route that matched it (its id, as TanStack Router gives it).
 * An address that no route matches in full gets the not-found page's title. A route with no
 * title (the showcase, in development only) gets none, and the title is left alone. The registry
 * tests check this against every entry (src/seo/pages.test.ts).
 */
export function titleFor(
	pathname: string,
	routeId: string | undefined,
): string | undefined {
	// A layout's index route has a trailing slash in its id (`/showcase/`).
	const route = routeId?.replace(/(.)\/$/, "$1");
	if (route !== pathname) return pageTitle("not-found");
	return BY_PATH.get(pathname);
}
