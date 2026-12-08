// The site's own words (#106): what every page shares (the footer, the Change display panel), the
// not-found page, and each source's title as the screens show it. Every string is here, and each
// sentence is one whole string or one function, so another language can order its own.

import type { ReactNode } from "react";
import type { SourceId, Year } from "#/breakdown";
import { DISCLAIMER } from "#/seo/brand";
import type { SchemeId } from "#/seo/pages";

/** "a, b, c and d": names in an English list, with what goes between them. */
function andList(items: readonly ReactNode[]): ReactNode[] {
	return items.flatMap((item, i) =>
		i === 0 ? [item] : [i === items.length - 1 ? " and " : ", ", item],
	);
}

/** The footer's words. Each link names its scheme as the Salary screen's rows do. */
export const FOOTER = {
	nav: "How each deduction works",
	links: {
		epf: "EPF",
		socso: "SOCSO",
		eis: "EIS",
		pcb: "PCB",
	} satisfies Record<SchemeId, string>,
	/**
	 * The line linking each scheme's page, as words and the links in their places: "How each
	 * deduction works: EPF, SOCSO, EIS and PCB." `links` come in the footer's scheme order.
	 * Typed, not generic, so every language's line has the same type (`Words`, CR106-1).
	 */
	line: (links: readonly ReactNode[]): ReactNode[] => [
		"How each deduction works: ",
		...andList(links),
		".",
	],
	/** The link to /about (#39), on every page with this footer. */
	about: "About Petawang and how it works things out",
	/** The brand's disclaimer, word for word (`src/seo/brand.ts`). */
	disclaimer: DISCLAIMER,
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
 * The header's navigation on laptop and wider (#119 E, #121): the main pages, the deduction pages
 * in a "How deductions work" dropdown, and Edit details (or Add your details) off the Salary page.
 */
export const NAV = {
	/** The navigation landmark's name for screen readers. */
	name: "Pages",
	salary: "Salary",
	map: "Your map",
	about: "About",
	/** The dropdown's button, which also names its list. */
	deductions: "How deductions work",
	/** One line under each deduction page's name in the dropdown: what the page explains. */
	lines: {
		epf: "Retirement savings: your share and your employer's",
		socso: "Cover for injury at work and for disability",
		eis: "Cover if you lose your job",
		pcb: "Income tax taken from each month's pay",
	} satisfies Record<SchemeId, string>,
	/** Read after the current page's name in the dropdown: "EPF (this page)". */
	thisPage: "(this page)",
	/** Read after the dropdown's button while the page shown is one of its pages. */
	hasThisPage: "This page is in this list",
	/**
	 * Off the Salary page, once complete details are saved on this device: goes to Salary with the
	 * details form open. Salary's own button's words.
	 */
	edit: "Edit details",
	/** Off the Salary page, until complete details are saved on this device: goes to the same form. */
	add: "Add your details",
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

/** The page at `/` (#109). Its script sends a person on at once; without scripts, it shows this. */
export const HOME = {
	/** A link to the English Salary page, beside the switch's link to the Malay one. */
	link: NOT_FOUND.link,
} as const;

/**
 * Each language's name, written in that language, for the language switch (#78, #109): "Bahasa
 * Melayu" on an English page, "English" on a Malay one, so someone who can't read the page's
 * language can still find their own. `short` is what a phone shows; the name stays the link's
 * name for screen readers. These are names, not translations: the Malay module has the same.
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
