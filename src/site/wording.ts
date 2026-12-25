// The site's own words (#106): what every page shares (the footer, the Change display panel), the
// not-found page, and each source's title as the screens show it. Every string is here, and each
// sentence is one whole string or one function, so another language can order its own.

import type { ReactNode } from "react";
import type { SourceId, Year } from "#/breakdown";
import type { DeductionGuideId, GuideId, SchemeId } from "#/seo/page-ids";
import { dotList, formatDate } from "./language";

/** "a, b, c and d": names in an English list, with what goes between them. */
function andList(items: readonly ReactNode[]): ReactNode[] {
	return items.flatMap((item, i) =>
		i === 0 ? [item] : [i === items.length - 1 ? " and " : ", ", item],
	);
}

/**
 * The footer's words. Each deduction page's link names its scheme as the Salary screen's rows do.
 * Its Guides line lists both groups of the Guides (#224, brand.md), as the header's More and the
 * drawer do: "Guides", then a line for each group.
 */
export const FOOTER = {
	/** The Guides line's label, and its navigation's name (copy §1, "Footer line"). */
	nav: "Guides",
	links: {
		epf: "EPF",
		socso: "SOCSO",
		eis: "EIS",
		pcb: "PCB",
		/**
		 * "How tax relief works" (#334), last in the Deductions line, named by its subject (copy §1,
		 * `footer.deductions`, draft).
		 */
		reliefs: "tax relief",
	} satisfies Record<SchemeId | DeductionGuideId, string>,
	/**
	 * The Deductions group's line, as words and the links in their places: "Deductions: EPF, SOCSO,
	 * EIS, PCB and tax relief." (#334). `links` come in the footer's order: the schemes, then the
	 * Deductions guides. Typed, not generic, so every
	 * language's line has the same type (`Words`, CR106-1).
	 */
	deductions: (links: readonly ReactNode[]): ReactNode[] => [
		"Deductions: ",
		...andList(links),
		".",
	],
	/**
	 * The Loans and credit group's line: "Loans and credit: What is CCRIS? · How loan interest
	 * works" (#224, #225). The guides' names are titles, one a question, so a middle dot keeps them
	 * apart rather than "and" (draft, owner to confirm), and no full stop ends the line.
	 */
	loans: (links: readonly ReactNode[]): ReactNode[] => [
		"Loans and credit: ",
		...dotList(links),
	],
	/**
	 * The Savings and investments group's line (#308, copy §1 "Footer line"): "Savings and
	 * investments: Kinds of savings and investments", its guides kept apart as the loans line's are.
	 */
	savings: (links: readonly ReactNode[]): ReactNode[] => [
		"Savings and investments: ",
		...dotList(links),
	],
	/** The link to /about (#39), on every page with this footer. */
	about: "About Petawang and how it works things out",
	/**
	 * The brand's footer disclaimer, word for word (docs/brand.md, "Standard wording"). Its one
	 * home (#110): /rules.json gives the same sentence as its `notAdvice`.
	 */
	disclaimer:
		"Petawang gives estimates based on public rules and benchmarks, to help you understand your money. It isn't financial advice, and it only knows what you enter. Check important figures with the official source.",
} as const;

/** The words of the header's display settings (#22). */
export const DISPLAY = {
	/** The header button: a verb, as every button's label is (docs/brand.md). */
	button: "Change display",
	/** The panel's title, and its name for screen readers. */
	title: "Display",
	appearance: "Appearance",
	motion: "Motion",
	/** The appearance choices (`ThemeSwitcher`). */
	themes: { device: "Same as device", light: "Light", dark: "Dark" },
	/** The motion choices (`MotionSwitcher`). */
	motions: {
		device: "Same as device",
		reduced: "Less motion",
		full: "Full motion",
	},
	/**
	 * The same choices in the compact switchers on laptop and wider (#121): one short word each,
	 * after an icon. The word is the option's whole name, read after the group's ("Motion").
	 */
	short: {
		themes: { device: "Device", light: "Light", dark: "Dark" },
		motions: { device: "Device", reduced: "Less", full: "Full" },
	},
} as const;

/**
 * The header's navigation (#119 E): on laptop and wider Salary, Tools, Your map and More (#289,
 * #324), and Edit details (or Add details) off the Salary page (#121); below that, the same link
 * and a Menu button opening a drawer with the same pages, the language link and the display
 * choices (#122).
 */
export const NAV = {
	/** The navigation landmark's name for screen readers, in the header and in the drawer. */
	name: "Pages",
	/** The icon-only button that opens the drawer (its name for screen readers), and the drawer's title. */
	menu: "Menu",
	salary: "Salary",
	/**
	 * The laptop header's menu of tools (#289, #324), between Salary and Your map, and the drawer's
	 * heading over them: the pages that work from your Salary, such as Commitments.
	 */
	tools: "Tools",
	/** The first tool, under Tools (#586). */
	"pay-changes": "Pay changes",
	/** A tool, under Tools (#218, then #324): its card's name. */
	commitments: "Commitments",
	/** A tool, under Tools (#326, copy §1). */
	"tax-relief": "Tax relief",
	/** A tool, under Tools (#307, what-you-own copy §1). */
	"what-you-own": "What you own",
	/** A tool, under Tools (#317, what-you-own copy §1). */
	simulator: "Simulator",
	map: "Your map",
	articles: "Articles",
	about: "About",
	/**
	 * The laptop header's one dropdown button (#217, map #189), over the Guides and Petawang's own
	 * pages: short, as the header is one row.
	 */
	more: "More",
	/**
	 * The More panel's section headings (#217): each names a column, and screen readers announce it
	 * as the group's name. The drawer heads its groups with the same words (#224).
	 */
	guidesDeductions: "Guides: Deductions",
	guidesLoans: "Guides: Loans and credit",
	/** The Savings and investments guides' section (#308, copy §1 "More: new guides section"). */
	guidesSavings: "Guides: Savings and investments",
	petawang: "Petawang",
	/** The Deductions guide's name (#334, copy §1 `more.guide.reliefs`), in More and the drawer. */
	reliefs: "How tax relief works",
	/** The Loans and credit guides' names (#224, #225, copy §1). */
	ccris: "What is CCRIS?",
	interest: "How loan interest works",
	/** The Savings and investments guide's name (#308, #301). */
	"savings-and-investments": "Kinds of savings and investments",
	/** The second Savings and investments guide's name (#321, draft). */
	"check-a-firm": "How to check a firm or scheme",
	/**
	 * "Your EPF accounts", a section of the EPF page, as the Guides list it (#321, draft), under
	 * Deductions and under Savings and investments: its h2's words.
	 */
	"epf-accounts": "Your EPF accounts",
	/**
	 * One line under each page's name: what it shows or explains. The pages' lines are under their
	 * names in the drawer's tiles; the tools' on their cards in Tools (#324); the Guides', Articles'
	 * and About's in More.
	 */
	lines: {
		salary: "Your take-home pay, line by line",
		"pay-changes": "What a raise, a bonus or a new job does to your pay",
		commitments: "Loans and other monthly payments against your take-home",
		"tax-relief": "Your tax reliefs against each limit, and a possible refund",
		"what-you-own":
			"Savings, investments and things you own, against what you owe",
		simulator: "Try a retirement age and your own figures",
		map: "Your figures from the other pages, on one screen",
		articles: "What's changing, and how it affects your numbers",
		about: "How Petawang works things out",
		ccris: "Bank Negara Malaysia's record of loans",
		interest: "On the balance or flat rate",
		/** Draft (#308). */
		"savings-and-investments": "What each kind is, and who oversees it",
		/** Drafts (#321). */
		"check-a-firm": "The public registers, and what each tells you",
		"epf-accounts": "Persaraan, Sejahtera and Fleksibel, and from 55",
		epf: "Retirement savings: your share and your employer's",
		socso: "Cover for injury at work and for disability",
		eis: "Cover if you lose your job",
		pcb: "Income tax taken from each month's pay",
		reliefs: "Relief, rebate and donation, and when each is claimed",
	} satisfies Record<
		| "salary"
		| "pay-changes"
		| "commitments"
		| "tax-relief"
		| "what-you-own"
		| "simulator"
		| "map"
		| "articles"
		| "about"
		| GuideId
		// A section the Guides list (`GUIDE_SECTIONS`, #321).
		| "epf-accounts"
		| SchemeId,
		string
	>,
	/** The drawer's heading over the language link (#109), in a build with the Malay pages. */
	language: "Language",
	/** Read after the current page's name in the dropdown: "EPF (this page)". */
	thisPage: "(this page)",
	/** Read after the dropdown's button while the page shown is one of its pages. */
	hasThisPage: "This page is in this list",
	/**
	 * Read after a page's name in the dropdown when the page shown is in its section but isn't
	 * that page: "Articles (this section)" on an article (#167, PM166-1).
	 */
	thisSection: "(this section)",
	/** Read after the dropdown's button while the page shown is in one of its pages' sections. */
	hasThisSection: "This page's section is in this list",
	/**
	 * Off the Salary page, once complete details are saved on this device: goes to Salary with the
	 * details form open. Salary's own button's words.
	 */
	edit: "Edit details",
	/** Off the Salary page, until complete details are saved on this device: goes to the same form. */
	add: "Add details",
} as const;

/**
 * What every reading page (the education pages and the Guides) shares around its own words
 * (`ReadingPage.tsx`): its sources' heading and its updated line. Each page's licence line is its
 * own, as it names what the page shares.
 */
export const READING = {
	sources: "Sources",
	updated: (iso: string) => `Page updated ${formatDate(iso, "en")}.`,
} as const;

/**
 * The words the design system's components show or give screen readers, which each caller passes
 * (#107): the components have no words of their own, so a page in another language can't show
 * English through them.
 */
export const CONTROLS = {
	/** A dialog's close button, and a term's explanation as a sheet on phones (`Dialog`, `TermHint`). */
	close: "Close",
	/** A button's spinner while its action runs (`Button`'s `pendingLabel`). */
	pending: "Working on it",
	/** A choice list's text until something is picked (`Select`'s `placeholder`). */
	choose: "Choose one",
	/** Read after a link that opens in a new tab (`Link` and `SourceNote`'s `newTabLabel`). */
	newTab: "(opens in a new tab)",
	/** The stepper buttons of a number field, named with the field's label: "Increase Children under 18". */
	increase: (field: string) => `Increase ${field}`,
	decrease: (field: string) => `Decrease ${field}`,
	/** A source line: "Source: EPF, …. Checked 6 November 2026." (`SourceNote`). */
	source: "Source",
	checked: "Checked",
	/** A share that isn't zero but rounds to 0%, given the smallest share shown: "under 0.1%" (`BreakdownBar`). */
	underShare: (smallest: string) => `under ${smallest}`,
} as const;

/**
 * React Aria's own words for the parts of it Petawang uses, in the shape of its package string
 * tables (`window[Symbol.for("react-aria.i18n.strings")]`, set by `src/site/react-aria-strings.ts`).
 * React Aria then reads these rather than the tables it bundles, which have no Malay (ADR-0008).
 * It throws on a package that isn't here, so a component that brings a new one fails its tests
 * until the package's words are added.
 */
export const REACT_ARIA = {
	/** A `Select`'s text before a choice, when a caller gives none (every caller does, from `CONTROLS`). */
	"react-aria-components": { selectPlaceholder: CONTROLS.choose },
	/** The visually hidden button that closes a popover or dialog, for screen readers. */
	"@react-aria/overlays": { dismiss: "Dismiss" },
	/**
	 * A `Select`'s trigger opens its list as a menu does. React Aria reads this only for a menu
	 * opened by a long press, which no Petawang control is, but it needs the package's words.
	 */
	"@react-aria/menu": {
		longPressMessage: "Long press or press Alt + ArrowDown to open menu",
	},
	/** What a number field's stepper reads out when it's empty. */
	"@react-aria/spinbutton": { Empty: "Empty" },
	/**
	 * A number field with a stepper: what screen readers call it, and its buttons' names when a
	 * caller gives none (every caller does, from `CONTROLS`).
	 */
	"@react-aria/numberfield": {
		numberField: "Number field",
		increase: ({ fieldLabel }: { fieldLabel: string }) =>
			CONTROLS.increase(fieldLabel),
		decrease: ({ fieldLabel }: { fieldLabel: string }) =>
			CONTROLS.decrease(fieldLabel),
	},
} as const;

/** The not-found page's words (`docs/brand.md`): the fact, then where the salary breakdown is. */
export const NOT_FOUND = {
	heading: "Page not found",
	message: "The address you followed has no page.",
	link: "Go to the Salary page",
} as const;

/**
 * What a page that fails shows (#496): what to do, that nothing saved is lost, and clearing it as the
 * last thing to try, since a saved record may be what fails. "Clear saved details" is Salary's own.
 */
export const ERROR_PAGE = {
	heading: "This page stopped working",
	message:
		"Please reload the page to try again. What you've saved on this device hasn't changed.",
	reload: "Reload the page",
	again:
		"If it happens again, clear your saved details. You'll need to enter them again.",
} as const;

/** The page at `/` (#109). Its script sends a person on at once; without scripts, it shows this. */
export const HOME = {
	/** A link to the English Salary page, beside the switch's link to the Malay one. */
	link: NOT_FOUND.link,
} as const;

/**
 * Each language's name, written in that language, for the language switch (#78, #109): "Bahasa
 * Melayu" on an English page, "English" on a Malay one, so someone who can't read the page's
 * language can still find their own. These are names, not translations: the Malay module has the
 * same. `short` is what the laptop header shows (#217), with `name` for screen readers; the
 * drawer, with room, shows `name`.
 */
export const LANGUAGE_NAMES = {
	en: { name: "English", short: "EN" },
	ms: { name: "Bahasa Melayu", short: "BM" },
} as const;

/**
 * Each source's title as the screens show it, by source id. `src/breakdown/sources.ts` keeps its
 * own English titles for /rules.json, which stays English; a test keeps the two the same here.
 */
const SOURCE_TITLES: Record<SourceId, (year: Year) => string> = {
	epf: () => "Third Schedule contribution rates, from 1 October 2025",
	perkeso: () => "SOCSO (Act 4) and EIS (Act 800) contribution tables",
	lhdn: (year) => `PCB specification for ${year}`,
	ppz: () => "Zakat on income, and the nisab for each year",
};

/** A source's title, as shown on screen, for the year whose rules are shown. */
export const sourceTitle = (id: SourceId, year: Year) =>
	SOURCE_TITLES[id](year);

/**
 * Each source's publisher as the screens name it, by source id: the acronym a reader of this
 * language knows (#110). `src/breakdown/sources.ts` keeps its own for /rules.json; a test keeps the
 * two the same here.
 */
const SOURCE_PUBLISHERS: Record<SourceId, string> = {
	epf: "EPF",
	perkeso: "PERKESO",
	lhdn: "LHDN",
	ppz: "PPZ",
};

/** A source's publisher, as shown on screen: "EPF" in "Source: EPF, …". */
export const sourcePublisher = (id: SourceId) => SOURCE_PUBLISHERS[id];
