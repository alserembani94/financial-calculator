import {
	Briefcase,
	HeartPulse,
	type LucideIcon,
	Receipt,
	ShieldCheck,
} from "lucide-react";
import type { FileRoutesByTo } from "#/routeTree.gen";
import type { SchemeId } from "#/seo/pages";

/**
 * A page the header's navigation lists, on laptop and in the phone's Menu drawer. Not-found isn't
 * one: it marks nothing.
 */
export type SitePage = "salary" | "map" | "about" | SchemeId;

/** An English page's address in the route tree (RE120-1): a page that doesn't exist won't compile. */
type PagePath = Exclude<keyof FileRoutesByTo, `/ms${string}` | "/showcase">;

/** Each page's English address; `usePageHref` gives it in the page's language. */
export const sitePath = (page: SitePage): PagePath => `/${page}`;

/**
 * Each deduction page's icon, as in the #119 prototype (variant E): in the laptop dropdown and in
 * the drawer's "How deductions work" group alike.
 */
export const SCHEME_ICONS: Record<SchemeId, LucideIcon> = {
	epf: ShieldCheck,
	socso: HeartPulse,
	eis: Briefcase,
	pcb: Receipt,
};
