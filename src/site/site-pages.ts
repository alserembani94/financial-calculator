import {
	Briefcase,
	FileSearch,
	HeartPulse,
	Info,
	type LucideIcon,
	Newspaper,
	Percent,
	PiggyBank,
	Receipt,
	ShieldCheck,
} from "lucide-react";
import type { FileRoutesByTo } from "#/routeTree.gen";
import type { GuideId, SchemeId } from "#/seo/pages";

/**
 * A page the header's navigation lists, on laptop and in the phone's Menu drawer. Not-found isn't
 * one: it marks nothing.
 */
export type SitePage =
	| "salary"
	| "commitments"
	| "map"
	| "articles"
	| "about"
	| SchemeId
	| GuideId;

/** An English page's address in the route tree (RE120-1): a page that doesn't exist won't compile. */
type PagePath = Exclude<keyof FileRoutesByTo, `/ms${string}` | "/showcase">;

/**
 * Each page's English address; `usePageHref` gives it in the page's language. "articles" is the
 * list page, `/articles`, and marks an article's own page too: it's in that section (#166).
 */
export const sitePath = (page: SitePage): PagePath => `/${page}`;

/**
 * Each deduction page's icon, as in the #119 prototype (variant E): in the laptop dropdown and in
 * the drawer's "Guides: Deductions" group alike.
 */
export const SCHEME_ICONS: Record<SchemeId, LucideIcon> = {
	epf: ShieldCheck,
	socso: HeartPulse,
	eis: Briefcase,
	pcb: Receipt,
};

/**
 * Each guide's icon (#224, #225, #308): in the More panel and the drawer's Guides groups alike, as
 * the deduction pages have theirs.
 */
export const GUIDE_ICONS: Record<GuideId, LucideIcon> = {
	ccris: FileSearch,
	interest: Percent,
	"savings-and-investments": PiggyBank,
};

/**
 * The secondary pages, with their icons: in the laptop header's More dropdown, and as the last
 * tiles in the drawer (#142, #166).
 */
export const SECONDARY_PAGES: readonly {
	page: "articles" | "about";
	icon: LucideIcon;
}[] = [
	{ page: "articles", icon: Newspaper },
	{ page: "about", icon: Info },
];
