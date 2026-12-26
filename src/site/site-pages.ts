import {
	Briefcase,
	CalendarRange,
	Coins,
	FileSearch,
	HandCoins,
	HeartPulse,
	Info,
	Layers,
	type LucideIcon,
	Newspaper,
	Percent,
	PiggyBank,
	Receipt,
	ReceiptText,
	SearchCheck,
	ShieldCheck,
	SlidersHorizontal,
	Wallet,
} from "lucide-react";
import { EPF_ACCOUNTS_ID } from "#/education/section-ids";
import type { FileRoutesByTo } from "#/routeTree.gen";
import {
	type GuideId,
	LOAN_GUIDES,
	SAVINGS_GUIDES,
	type SchemeId,
} from "#/seo/page-ids";

/**
 * A page the header's navigation lists, on laptop and in the phone's Menu drawer. Not-found isn't
 * one: it marks nothing.
 */
export type SitePage =
	| "salary"
	| "commitments"
	| "tax-relief"
	| "what-you-own"
	| "simulator"
	| "pay-changes"
	| "map"
	| "articles"
	| "about"
	| SchemeId
	| GuideId;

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
 * Each guide's icon (#224, #225, #308, #334): in the More panel and the drawer's Guides groups alike, as
 * the deduction pages have theirs. How tax relief works (#334), after the deduction pages under
 * "Guides: Deductions", has coins in a hand, for what comes off the tax, apart from PCB's receipt
 * and the Tax relief tool's receipt with lines.
 */
export const GUIDE_ICONS: Record<GuideId, LucideIcon> = {
	reliefs: HandCoins,
	ccris: FileSearch,
	interest: Percent,
	"savings-and-investments": PiggyBank,
	// A magnifier with a tick (#321): checking a firm against a register.
	"check-a-firm": SearchCheck,
};

/**
 * A section of a page that the Guides list as if it were a page (#321, #301's resolution): "Your
 * EPF accounts" on the EPF page, under both "Guides: Deductions" (after EPF) and "Guides: Savings
 * and investments" (last), in the More panel, the drawer and the footer's Savings line. Its link
 * goes to the section's h2 (`/epf#your-epf-accounts`). It's never marked as the page shown: the
 * page is EPF's, which is.
 */
export const GUIDE_SECTIONS = {
	// Layers (#321): the accounts, one above another. EPF's own icon is the shield.
	"epf-accounts": { page: "epf", id: EPF_ACCOUNTS_ID, icon: Layers },
} as const satisfies Record<
	string,
	{ page: SitePage; id: string; icon: LucideIcon }
>;
export type GuideSection = keyof typeof GUIDE_SECTIONS;

/** A guide section's English address, with its fragment: `/epf#your-epf-accounts`. */
export const sectionPath = (section: GuideSection): `/${string}` => {
	const { page, id } = GUIDE_SECTIONS[section];
	return `${sitePath(page)}#${id}`;
};

/** The guide sections listed under "Guides: Deductions", after EPF (#321). */
export const DEDUCTION_SECTIONS = [
	"epf-accounts",
] as const satisfies readonly GuideSection[];

/**
 * The guides' groups (#224, #308), in order: each is a column of the laptop More panel and a group
 * of the drawer, under its heading (`NAV[heading]`), and a line of the footer's Guides
 * (`FOOTER[footer]`), its guides then its sections (`GUIDE_SECTIONS`, #321). A new group of guides
 * is one entry here, with its words in both wording files.
 */
export const GUIDE_GROUPS = [
	{
		guides: LOAN_GUIDES,
		sections: [],
		heading: "guidesLoans",
		footer: "loans",
	},
	{
		guides: SAVINGS_GUIDES,
		sections: ["epf-accounts"],
		heading: "guidesSavings",
		footer: "savings",
	},
] as const satisfies readonly {
	guides: readonly GuideId[];
	sections: readonly GuideSection[];
	heading: string;
	footer: string;
}[];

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
 * cards on laptop, three to a row (#586), and as the drawer's "Tools" group, each with its icon
 * (lucide, #289). A tool's card is its line here, with its name and line in `NAV` and `NAV.lines`.
 */
export const TOOL_PAGES = [
	// Pay changes first (#586): it's the tool closest to Salary. A calendar with a stretch of it
	// marked, for months that were different.
	{ page: "pay-changes", icon: CalendarRange },
	{ page: "commitments", icon: Wallet },
	// Lucide has no receipt with a percent sign (#289's wish): a receipt with lines of text, which the
	// PCB guide's plain receipt doesn't use (#326).
	{ page: "tax-relief", icon: ReceiptText },
	// Coins for What you own (#307): the money and things a person has. Lucide's piggy bank is the
	// savings guide's.
	{ page: "what-you-own", icon: Coins },
	// Sliders for the Simulator (#317): settings the person moves to try their own figures. Lucide's
	// chart lines would read as history or a forecast.
	{ page: "simulator", icon: SlidersHorizontal },
] as const satisfies readonly { page: SitePage; icon: LucideIcon }[];

/** A page under Tools. */
export type ToolPage = (typeof TOOL_PAGES)[number]["page"];
