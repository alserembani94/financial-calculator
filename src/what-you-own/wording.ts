// What you own's English text (#307): every string from docs/research/what-you-own-copy.md, word
// for word (§2 the top, §5 the list, §9 the picker, §10 the forms and their errors, §14 storage),
// but for the few marked draft, which are in the copy's §17 for the owner's review. The figures come
// from ./calculate.ts; these only turn them into the lines people read. Every string is whole, for
// translation, with its Malay twin in ./wording.ms.ts.

import { formatRinggit, type Sen } from "#/design-system";
import { formatMonth, formatMonthName } from "#/site/language";
import { ITEMS_MAX, type Kind, type PickerGroup, VALUE_MAX } from "./index";
import { DECIMALS_MAX, formatPrice, formatQuantity } from "./units";

/** The page's top (copy §2). */
export const PAGE = {
	heading: "What you own",
	intro:
		"What you have in accounts, schemes and investments, and the things you own, against what you owe.",
	privacy:
		"What you enter stays on this device. Petawang doesn't send it anywhere.",
	add: "Add what you own",
	/**
	 * With nothing added. Draft (§17): copy §2's empty state starts with EPF, which can be added
	 * once EPF's own form is built (#311), when that line takes this one's place.
	 */
	empty: "Nothing added yet. Add a bank account or anything else you own.",
	/** In place of Add once the list is full (copy §5). */
	full: `You've added ${ITEMS_MAX} items, the most this page keeps. Remove one to add another.`,
	/** Under the list, while the browser keeps nothing (copy §14). */
	blocked:
		"This browser isn't saving details, so what you add here stays only while this tab is open.",
} as const;

/**
 * The figure at the top of the results: what the person owns, in total. Draft (§17): net worth,
 * with what's owed, takes its place with #312 (copy §3).
 */
export const HERO = {
	label: "Total of what you own",
} as const;

/** Each kind's name and line, as the picker shows them (copy §9). */
export const KINDS: Record<Kind, { name: string; line: string }> = {
	bank: { name: "Bank account", line: "Savings or current account" },
	fd: { name: "Fixed deposit", line: "Money placed for a fixed time" },
	epf: { name: "EPF", line: "Persaraan, Sejahtera and Fleksibel" },
	asnb: { name: "ASNB unit trust", line: "ASB, ASM and other ASNB funds" },
	th: { name: "Tabung Haji", line: "Savings with Lembaga Tabung Haji" },
	sspn: { name: "SSPN", line: "Education savings with PTPTN" },
	prs: { name: "PRS", line: "Private Retirement Scheme" },
	unittrust: { name: "Unit trust", line: "Other unit trust funds" },
	shares: {
		name: "Shares, ETFs or REITs",
		line: "On Bursa Malaysia or abroad",
	},
	gold: { name: "Gold", line: "Bars, coins or a gold account" },
	otherinvest: {
		name: "Other investment",
		line: "Anything not listed above",
	},
	property: { name: "Property", line: "House, flat or land" },
	vehicle: { name: "Vehicle", line: "Car or motorbike" },
	other: {
		name: "Other thing you own",
		line: "Jewellery, money lent and more",
	},
};

/** An item's name as the list shows it: the person's own, else its kind's. */
export const itemName = (kind: Kind, name: string) => name || KINDS[kind].name;

/** The picker's groups' headings (copy §9). */
export const GROUPS: Record<PickerGroup, string> = {
	money: "Money and schemes",
	investments: "Investments",
	things: "Things",
};

/** The list (copy §5). */
export const LIST = {
	heading: "What you own",
	edit: "Edit",
	/**
	 * The Edit button's name for screen readers, with the item's value, so two unnamed items of a
	 * kind are told apart (PM307-7). Draft (§17).
	 */
	editLabel: (name: string, value: Sen) =>
		`Edit ${name}, ${formatRinggit(value)}`,
	asAt: (month: string) => `As at ${formatMonth(month, "en")}`,
	/**
	 * A units item's line (copy §5): "1,250.5 units at RM 1.2345". One unit is "1 unit": draft (§18).
	 */
	units: (units: string, price: string) =>
		units === "1"
			? `1 unit at ${formatPrice(price)}`
			: `${formatQuantity(units)} units at ${formatPrice(price)}`,
	/** Gold's line (copy §5): "20 g at RM 512.40 a gram". */
	grams: (grams: string, price: string) =>
		`${formatQuantity(grams)} g at ${formatPrice(price)} a gram`,
} as const;

/** The picker (copy §9). */
export const PICKER = {
	title: "What do you want to add?",
	cancel: "Cancel",
} as const;

/** The form (copy §10.1 and §10.3). */
export const FORM = {
	/** The back button's name for screen readers: it shows an arrow only. Draft (§17). */
	back: "Back to the choices",
	name: "Name (optional)",
	nameHelp: "Anything that helps you tell it apart.",
	value: "Value",
	/** A thing's value (copy §10.1, "Value, things"), with its help. */
	valueThing: "What it would sell for today",
	valueThingHelp: "Your own estimate.",
	/** Units × price (copy §10.2, #310): gold's are grams and a price a gram. */
	units: "Units",
	grams: "Grams",
	priceUnit: "Price a unit",
	priceGram: "Price a gram",
	/**
	 * Draft (§18): a proposed change to approved §10.2, adding "in ringgit" (CR310-2), since shares
	 * can be bought abroad and a price in another currency would be read as ringgit.
	 */
	unitsHelp: `Up to ${DECIMALS_MAX} decimal places. Type the price you see today, in ringgit: Petawang doesn't look prices up.`,
	/** Units × price, as worked out while typing (copy §10.2). */
	total: "Total",
	asAt: "As at",
	asAtHelp: "The month this value was true. This month unless you change it.",
	/** The "as at" month's two choices. Draft (§17): the copy names only the whole field. */
	month: "Month",
	year: "Year",
	/** A month's name alone, "December", for the "as at" month's choice. */
	monthName: (month: number) => formatMonthName(month, "en"),
	save: "Save",
	cancel: "Cancel",
	remove: "Remove",
	/** Remove's name for screen readers, with the item's value, as Edit's. Draft (§17). */
	removeLabel: (name: string, value: Sen) =>
		`Remove ${name}, ${formatRinggit(value)}`,
	/** Remove asks inline first, as Commitments' and Tax relief's do. Draft (§17). */
	removeConfirm: (name: string) => `Remove ${name}?`,
	removeKeep: "Keep",
	errors: {
		empty: "Please enter the value, or remove this item.",
		zero: `Please enter an amount above ${formatRinggit(0)}, or remove this item.`,
		/** The amount typed, or units × price, as shown ("RM 100,000,000.01"). */
		"too-large": (typed: string) =>
			`${typed} is more than this page can keep (${formatRinggit(VALUE_MAX)} an item).`,
		future: "Please choose this month or earlier.",
		/** Units or a price that isn't a number, empty included (copy §10.3). */
		"not-number": "Please enter a number, such as 20 or 12.5.",
		decimals: `Please use up to ${DECIMALS_MAX} decimal places.`,
		/** Units or a price of 0 or below. Draft (§18): the copy names no error for it. */
		"not-above-zero": "Please enter a number above 0.",
		/**
		 * Units × price under half a sen, so RM 0.00 (PM310-2), under the price. Draft (§18): each
		 * number is above 0, so "an amount above RM 0.00" wouldn't say what's wrong.
		 */
		"total-zero": `The total is less than ${formatRinggit(1)}. Please check both numbers, or remove this item.`,
	},
	/**
	 * While adding there's no Remove, so the errors that offer it say what to do alone (CR307-14).
	 * Draft (§17).
	 */
	errorsAdding: {
		empty: "Please enter the value.",
		zero: `Please enter an amount above ${formatRinggit(0)}.`,
		/** Draft (§18). */
		"total-zero": `The total is less than ${formatRinggit(1)}. Please check both numbers.`,
	},
} as const;
