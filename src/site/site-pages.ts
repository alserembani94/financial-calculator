import {
	Briefcase,
	FileSearch,
	HandCoins,
	HeartPulse,
	Info,
	type LucideIcon,
	Newspaper,
	Percent,
	Receipt,
	ReceiptText,
	ShieldCheck,
	Wallet,
} from "lucide-react";
import type { FileRoutesByTo } from "#/routeTree.gen";
import type { DeductionGuideId, LoanGuideId, SchemeId } from "#/seo/pages";

/**
 * A page the header's navigation lists, on laptop and in the phone's Menu drawer. Not-found isn't
 * one: it marks nothing.
 */
export type SitePage =
	| "salary"
	| "commitments"
	| "tax-relief"
	| "map"
	| "articles"
	| "about"
	| SchemeId
	| DeductionGuideId
	| LoanGuideId;

/** An English page's address in the route tree (RE120-1): a page that doesn't exist won't compile. */
export type PagePath = Exclude<
	keyof FileRoutesByTo,
	`/ms${string}` | "/showcase"
>;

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
 * Each Deductions guide's icon (#334), after the deduction pages' in More and in the drawer's
 * "Guides: Deductions" group: coins in a hand, for what comes off the tax, apart from PCB's
 * receipt and the Tax relief tool's receipt with lines.
 */
export const DEDUCTION_GUIDE_ICONS: Record<DeductionGuideId, LucideIcon> = {
	reliefs: HandCoins,
};

/**
 * Each Loans and credit guide's icon (#224, #225): in the More panel and the drawer's "Guides: Loans and
 * credit" group alike, as the deduction pages have theirs.
 */
export const LOAN_GUIDE_ICONS: Record<LoanGuideId, LucideIcon> = {
	ccris: FileSearch,
	interest: Percent,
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

/**
 * The tools (#289, #324): the pages that work from your Salary, under the header's Tools menu, as
 * one row of cards on laptop and as the drawer's "Tools" group, each with its icon (lucide, #289).
 * A tool's card is its line here, with its name and line in `NAV` and `NAV.lines`: Tax relief,
 * What you own and the Simulator join as they ship, four at most (the panel's row has four places).
 */
export const TOOL_PAGES = [
	{ page: "commitments", icon: Wallet },
	// Lucide has no receipt with a percent sign (#289's wish): a receipt with lines of text, which the
	// PCB guide's plain receipt doesn't use (#326).
	{ page: "tax-relief", icon: ReceiptText },
] as const satisfies readonly { page: SitePage; icon: LucideIcon }[];

/** A page under Tools. */
export type ToolPage = (typeof TOOL_PAGES)[number]["page"];
