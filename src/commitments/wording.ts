// Commitments' words (#218, #219): every string from docs/research/commitments-copy.md (#198),
// sections 1, 2, 3, 4, 5, 6 and 11, word for word. The module returns figures and codes only
// (src/commitments/index.ts); this file turns them into the lines people read. Every string is
// whole, for translation, and checked against docs/brand.md. Later tickets add their sections
// here (DSR and NDI #220, the other forms #221, interest #222, keeping it current
// #223, CCRIS #226, learn more #227).

import { formatRinggit } from "#/design-system";
import {
	AMOUNT_MAX,
	CARD_MINIMUM_FLOOR,
	type Group,
	type Kind,
	type LeftAfter,
	LINES_MAX,
	type Part,
	type Sen,
} from "./index";

/** The page's top (copy §2). */
export const PAGE = {
	heading: "Your commitments",
	intro:
		"Your loans and other monthly payments, and what's left of your take-home after them.",
	privacy:
		"What you enter stays on this device. Petawang doesn't send it anywhere.",
	add: "Add a commitment",
	empty:
		"Nothing added yet. Add a loan, a card or a payment you make every month.",
	emptyCcris:
		"Not sure what you owe? Your CCRIS report from Bank Negara Malaysia lists the loans banks have on record. It's free on eCCRIS.",
	/** In place of Add once the list is full (copy §5.3). */
	full: `You've added ${LINES_MAX} lines, the most this list holds. Remove one to add another.`,
} as const;

/** Each kind's name, as the picker, the form's title and a line without a name give it (copy §4). */
export const KIND_NAMES: Record<Kind, string> = {
	house: "House loan",
	car: "Car or motorbike loan",
	personal: "Personal loan",
	card: "Credit card",
	bnpl: "Buy now, pay later",
	ptptn: "PTPTN or study loan",
	otherLoan: "Other loan",
	rent: "Rent",
	insurance: "Insurance or takaful",
	otherPayment: "Other regular payment",
};

/** A kind's name inside a sentence: "Add house loan", with an acronym kept ("PTPTN"). */
const inSentence = (name: string) =>
	/^\p{Lu}\p{Ll}/u.test(name)
		? name.charAt(0).toLowerCase() + name.slice(1)
		: name;

/** A line's name: the person's own, else its kind's. */
export const lineName = (kind: Kind, name: string) => name || KIND_NAMES[kind];

/** A line's name inside a sentence: the person's own as typed, else its kind's in small letters. */
const lineInSentence = (kind: Kind, name: string) =>
	name || inSentence(KIND_NAMES[kind]);

/** The picker: "Add a commitment" (copy §4). */
export const PICKER = {
	title: "Add a commitment",
	question: "What kind of commitment?",
	groups: {
		loans: {
			heading: "Loans and credit",
			note: "Counted in your debt service ratio (DSR).",
		},
		payments: {
			heading: "Other monthly payments",
			note: "Not counted in DSR.",
		},
	} satisfies Record<Group, { heading: string; note: string }>,
	/** One plain line under each kind's name. */
	examples: {
		house: "Home financing, a mortgage",
		car: "Hire purchase",
		personal: "Personal financing, a cash loan",
		card: "Including charge cards",
		bnpl: "Paying in instalments at checkout",
		ptptn: "Education loans and financing",
		otherLoan: "Cooperative, family or any other loan",
		rent: "A room, a house or a shop",
		insurance: "Life, medical, car",
		otherPayment: "Childcare, family support, subscriptions",
	} satisfies Record<Kind, string>,
	cancel: "Cancel",
} as const;

/** The form (copy §5). */
export const FORM = {
	title: {
		add: (kind: Kind) => `Add ${inSentence(KIND_NAMES[kind])}`,
		edit: (kind: Kind) => `Edit ${inSentence(KIND_NAMES[kind])}`,
	},
	/** The back button's name for screen readers: it shows an arrow only. */
	back: "Back to the kinds of commitment",
	/** The one required number, by kind (copy §5.2). */
	amount: {
		house: "Monthly instalment",
		car: "Monthly instalment",
		personal: "Monthly instalment",
		card: "Amount owed on your latest statement",
		bnpl: "Amount per payment",
		ptptn: "Monthly instalment",
		otherLoan: "Amount each month",
		rent: "Amount each month",
		insurance: "Amount",
		otherPayment: "Amount",
	} satisfies Record<Kind, string>,
	/** The line under the required number, for the kinds that have one (copy §5.2). */
	hint: {
		house: "The amount you pay each month, as on your statement.",
		card: `Counted as the minimum payment: 5% of what's owed or ${formatRinggit(CARD_MINIMUM_FLOOR)}, whichever is higher. This is an estimate. Easy payment plan instalments come on top.`,
		ptptn:
			"Your monthly repayment, including the 1% ujrah. If it's taken from your salary, enter the same amount.",
		otherPayment:
			"Fixed payments you've agreed to keep making. Day-to-day spending such as food and petrol isn't counted here.",
	} satisfies Partial<Record<Kind, string>>,
	/** Under the credit card's hint: where its 5% and RM 50.00 come from (copy §5.2). */
	cardSource: `Source: BNM, Credit Card and Credit Card-i policy document, 19 December 2025. The ${formatRinggit(CARD_MINIMUM_FLOOR)} comes from its worked example.`,
	name: "Name (optional)",
	nameHint: 'Only for you, such as "Myvi".',
	saveAdd: "Save commitment",
	saveEdit: "Save changes",
	cancel: "Cancel",
	remove: "Remove this commitment",
	removeConfirm: (kind: Kind, name: string) =>
		`Remove ${lineInSentence(kind, name)}?`,
	removeYes: "Remove",
	removeKeep: "Keep",
	kindFixed: "To change the kind, remove this one and add a new one.",
	/** The required number's errors (copy §5.3). */
	errors: {
		empty: "Please enter the amount",
		zero: `Please enter an amount above ${formatRinggit(0)}`,
		"too-large": `Please enter an amount up to ${formatRinggit(AMOUNT_MAX)}`,
	},
} as const;

/** The two lists (copy §6). */
export const LISTS = {
	titles: {
		loans: "Loans and credit",
		payments: "Other monthly payments",
	} satisfies Record<Group, string>,
	total: "Total a month",
	/** A line's edit button, for screen readers: it shows the line's name. */
	edit: (kind: Kind, name: string) => `Edit ${lineInSentence(kind, name)}`,
} as const;

/** A share in hundredths of a percent, to two decimals: 4951 is "49.51%", -1000 is "-10.00%". */
const percent = (bp: number) => `${(bp / 100).toFixed(2)}%`;

/**
 * The hero: what's left of take-home after every commitment (copy §3), and, from the page's top,
 * its line without a salary and the rules line (copy §2).
 */
export const HERO = {
	label: "Left after commitments a month",
	/** Under the figure. */
	from: (takeHome: Sen, total: Sen) =>
		`From ${formatRinggit(takeHome)} take-home, after ${formatRinggit(total)} of commitments`,
	/** When the commitments are more than take-home, by how much. */
	over: (over: Sen) =>
		`Your commitments are ${formatRinggit(over)} a month more than your take-home.`,
	/** The legend's rows, in the bar's order. */
	parts: {
		loans: "Loans and credit",
		payments: "Other monthly payments",
		left: "Left after these",
	} satisfies Record<Part, string>,
	/** A share as the legend shows it. */
	percent,
	/** A share as screen readers hear it in the legend. */
	share: (bp: number) => `${percent(bp)} of take-home`,
	/** The bar's text alternative: every figure. */
	bar: ({ takeHome, amounts, shares }: LeftAfter) =>
		`Of ${formatRinggit(takeHome)} take-home: loans and credit ${formatRinggit(amounts.loans)} (${percent(shares.loans)}), other monthly payments ${formatRinggit(amounts.payments)} (${percent(shares.payments)}), left after these ${formatRinggit(amounts.left)} (${percent(shares.left)}).`,
	/** Which year's rules gave the take-home (copy §2). */
	rules: (year: number) =>
		`Take-home uses ${year} rules, from your saved salary.`,
	/** No salary saved (copy §2). */
	noSalary: {
		title: "Add your salary to compare",
		line: "Your commitments are listed with their totals. Add your salary to see what's left after them.",
		link: "Add your salary",
	},
} as const;

/** Saving (copy §11). */
export const DEVICE = {
	saved: "Saved on this device.",
	blocked:
		"This browser isn't saving details, so your commitments last only while this tab is open.",
} as const;
