// Commitments' words (#218, #219, #220): every string from docs/research/commitments-copy.md
// (#198), sections 1, 2, 3, 4, 5, 6, 8, 9 and 11, word for word. The module returns figures and codes only
// (src/commitments/index.ts); this file turns them into the lines people read. Every string is
// whole, for translation, and checked against docs/brand.md. Later tickets add their sections
// here (DSR and NDI #220, the other forms #221, interest #222, keeping it current
// #223, CCRIS #226, learn more #227).

import { formatBasisPoints, formatRinggit } from "#/design-system";
import { formatDate } from "#/site/language";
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
import { BENCHMARKS, FSR_2024_H1, PIDM_DSR } from "./sources";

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

/** A share in hundredths of a percent: 4951 is "49.51%". */
const percent = formatBasisPoints;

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

/** A benchmark's whole percent, from hundredths: 6000 is "60%". */
const wholePercent = (bp: number) => `${bp / 100}%`;
/** A benchmark's whole ringgit: "RM 1,000". */
const wholeRinggit = (sen: Sen) => formatRinggit(sen, { whole: true });

const { dsrHigh, ndiLow, pidmAdvisable, belanjawanku } = BENCHMARKS;
const HIGH = wholePercent(dsrHigh.basisPoints);
const LOW = wholeRinggit(ndiLow.sen);
const PIDM_FROM = wholePercent(pidmAdvisable.from);
const PIDM_TO = wholePercent(pidmAdvisable.to);
const FSR = `${FSR_2024_H1.publisher}, ${FSR_2024_H1.title.en}, ${FSR_2024_H1.issue.en}`;
const checked = (iso: string) => `checked ${formatDate(iso, "en")}`;

/** "How this is worked out", the title over each card's working (copy §8). */
const WORKING_TITLE = "How this is worked out";

/** The debt service ratio card (copy §8). */
export const DSR = {
	title: "Debt service ratio (DSR)",
	/** DSR as the card's figure shows it: "27.06%". */
	percent,
	/** The line under the figure. */
	figure: (bp: number) =>
		`${percent(bp)} of your take-home goes to loans and credit.`,
	signal: {
		below: `Below BNM's ${HIGH} high-DSR line`,
		above: `Above BNM's ${HIGH} high-DSR line`,
	},
	/** What BNM means, under the signal, on the side it marks for care. */
	above: `BNM's stress tests found borrowers with a DSR above ${HIGH} up to 5.5 times more likely to default in a severe downturn.`,
	/** The scale's tick, and its shaded band. */
	marker: `BNM ${HIGH}`,
	band: `PIDM ${PIDM_FROM} to ${PIDM_TO}`,
	/** The scale's text alternative: every figure on it. */
	scale: (bp: number) =>
		`${percent(bp)} of your take-home goes to loans and credit. BNM ${HIGH}. PIDM ${PIDM_FROM} to ${PIDM_TO}.`,
	pidm: `PIDM, Malaysia's deposit insurer, calls a DSR of ${PIDM_FROM} to ${PIDM_TO} "advisable". It isn't a lending limit: lenders set their own.`,
	ccris: "Lenders usually work this out from the loans in your CCRIS report.",
	workingTitle: WORKING_TITLE,
	working: (loans: Sen, takeHome: Sen) =>
		`Loans and credit a month (${formatRinggit(loans)}) divided by take-home (${formatRinggit(takeHome)}). Take-home is your pay after EPF, SOCSO, EIS and PCB, as BNM and PIDM both use net income. Other monthly payments aren't counted.`,
	sources: `Sources: ${FSR}, box "${FSR_2024_H1.box}", ${checked(FSR_2024_H1.checkedOn)}. ${PIDM_DSR.publisher}, "${PIDM_DSR.title.en}", ${checked(PIDM_DSR.checkedOn)}.`,
	/** With no loans and credit. */
	none: "Add a loan or card to see your DSR.",
} as const;

/** The net disposable income card (copy §9). */
export const NDI = {
	title: "Net disposable income (NDI)",
	/** NDI as the card's figure shows it. */
	amount: (ndi: Sen) => formatRinggit(ndi),
	figure: (ndi: Sen) =>
		`${formatRinggit(ndi)} a month left after loans and credit.`,
	signal: {
		clear: "Outside the group BNM's analysis flags",
		concern: `Under ${LOW} with a DSR above ${HIGH}, the pair BNM's analysis flags`,
		/** NDI under RM 1,000 with a DSR that isn't above 60%: no concern (#195). */
		neutral: `BNM's analysis looked at NDI under ${LOW} together with a DSR above ${HIGH}.`,
	},
	/** What BNM means, under the signal, on the concern side. */
	concern:
		"In BNM's analysis, loans held by borrowers with both were more likely to fall into arrears or need repayment help within 12 months.",
	workingTitle: WORKING_TITLE,
	working: (takeHome: Sen, loans: Sen) =>
		`Take-home (${formatRinggit(takeHome)}) minus loans and credit a month (${formatRinggit(loans)}). It's Bank Negara Malaysia's measure, so other monthly payments such as rent aren't taken off. That's what "Left after commitments" does.`,
	belanjawanku: `BNM also notes that ${LOW} is well below what EPF's Belanjawanku (${belanjawanku.year}) guides a single person in a major city to spend: ${wholeRinggit(belanjawanku.low)} to ${wholeRinggit(belanjawanku.high)} a month.`,
	lenders:
		"Lenders set their own minimum NDI. That's their practice, not a benchmark.",
	source: `Source: ${FSR}, ${checked(FSR_2024_H1.checkedOn)}.`,
} as const;
