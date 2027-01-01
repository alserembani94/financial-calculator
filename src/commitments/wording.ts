// Commitments' words (#218, #219, #220, #221): every string from docs/research/commitments-copy.md
// (#198), sections 1, 2, 3, 4, 5, 6, 8, 9 and 11, word for word, but for the few marked draft or not in
// the copy. #222 adds the interest choice and the loan details (§5.1, §5.2, §5.3, §6), #223 the
// countdown, ended lines, reminders and Remove all (§6) and the blocked note's draft (§11). The module returns figures and codes only (src/commitments/index.ts); this file turns
// them into the lines people read. Every string is whole, for translation, and checked against
// docs/brand.md. Later tickets add their sections here (interest #222, keeping it current #223,
// CCRIS #226, learn more #227, Salary and Your map #228, copy §12).

import type { ReactNode } from "react";
import { formatBasisPoints, formatRinggit } from "#/design-system/lib/money";
import { NAME_MAX } from "#/site/device-list";
import { formatDate, formatMonth } from "#/site/language";
import type { LinkSentence } from "#/site/link-sentence";
import { HIGH, LOW, PIDM_FROM, PIDM_TO, wholeRinggit } from "./benchmark-text";
import {
	AMOUNT_MAX,
	CARD_MINIMUM_FLOOR,
	type CcrisGroup,
	type CcrisTag,
	type Contract,
	FLAT_RATE_MAX,
	FLAT_RATE_MIN,
	flatExample,
	type Group,
	type Guarantor,
	type Interest,
	type Kind,
	type LeftAfter,
	type Lender,
	LINES_MAX,
	MONTHS_MAX,
	MONTHS_MIN,
	OWED_MAX,
	PAYMENTS_LEFT_MAX,
	PAYMENTS_LEFT_MIN,
	type Part,
	type Purpose,
	type Sen,
	type ZakatKind,
} from "./index";
import { BENCHMARKS, FSR_2024_H1, type LearnMoreId, PIDM_DSR } from "./sources";

/** A share in hundredths of a percent: 4951 is "49.51%". */
const percent = formatBasisPoints;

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
	/** Under the lists, from 2 lines, with its inline question (#223, copy §6). */
	removeAll: "Remove all commitments",
	removeAllConfirm: (count: number) =>
		`Remove all ${count} commitments? This can't be undone.`,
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

/** A name's hint: only for the person, an example, and the most it keeps (#437). */
const nameHint = (example: string) =>
	`Only for you, such as "${example}". Up to ${NAME_MAX} characters.`;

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
	/** A credit card's statement month, and each month it offers, as "December 2026" (copy §5.2). */
	statement: "Statement month",
	month: (month: string) => formatMonth(month, "en"),
	/** A BNPL plan's payments left (copy §5.2). */
	paymentsLeft: "Payments left",
	/**
	 * How often, for BNPL and for insurance and other regular payments, with each one's choices
	 * (copy §5.2). The label isn't in the copy's columns: its "Field" column names it.
	 */
	often: {
		label: "How often",
		bnpl: { monthly: "Monthly", fortnightly: "Every two weeks" },
		byMonths: {
			monthly: "Every month",
			quarterly: "Every 3 months",
			halfYearly: "Every 6 months",
			yearly: "Every year",
		},
	},
	/** The next month it's due, for a payment that isn't monthly (#638). */
	due: {
		label: "Next month it's due (optional)",
		none: "Not set",
		/** Under it: the one after the month picked, and how it goes on. */
		after: (month: string, apart: number) =>
			apart === 12
				? "Then the same month every year."
				: `Then ${formatMonth(month, "en")}, and every ${apart} months after that.`,
	},
	/** Under how often, when it isn't monthly: what the line counts a month (copy §5.2). */
	countedAs: (monthly: Sen) => `Counted as ${formatRinggit(monthly)} a month.`,
	/** What an other regular payment is for (#190, copy §5.2), in the module's order. */
	purpose: {
		label: "What it's for",
		/** Cukai pintu is known by its Malay name, and nobody looks for it under "charges" (#637). */
		hint: 'Cukai pintu, cukai tanah and maintenance fees go under "Property charges".',
		names: {
			zakat: "Zakat paid directly",
			childcare: "Childcare or school fees",
			family: "Family support",
			utilities: "Utilities and phone",
			subscriptions: "Subscriptions",
			roadTax: "Road tax",
			property: "Property charges",
			other: "Something else",
		} satisfies Record<Purpose, string>,
	},
	/** How a car or personal loan's interest is charged (#222, copy §5.2). */
	interest: {
		label: "How is interest charged?",
		names: {
			balance: "On the balance",
			flat: "Flat rate",
		} satisfies Record<Interest, string>,
		/** Each option's plain line, by kind. */
		lines: {
			car: {
				balance:
					"Interest only on what you still owe, so it shrinks as you pay. The rule for new car loans since June 2026.",
				flat: "Interest worked out once on the full amount, for the whole loan. Most car loans signed before June 2026.",
			},
			personal: {
				balance:
					"Interest only on what you still owe, so it shrinks as you pay. Banks can't offer flat-rate personal loans from January 2027.",
				flat: "Interest worked out once on the full amount, for the whole loan. Common in older loans, and with cooperatives and moneylenders.",
			},
		} satisfies Record<"car" | "personal", Record<Interest, string>>,
		/** A car loan on the balance: older agreements were usually flat rate. Never switched for them. */
		olderCar:
			"Loans signed before June 2026 were usually flat rate. Your agreement or Product Disclosure Sheet says which.",
		difference: "What's the difference?",
		/** The worked example, every figure from the module's `flatExample` (copy, notes). */
		example: (() => {
			const { principal, years, flatRate, interest, onBalance } = flatExample();
			return `On ${formatRinggit(principal)} over ${years} years, a ${percent(flatRate)} flat rate charges ${formatRinggit(interest)} of interest. That's about ${percent(onBalance)} a year on the balance. If you pay off early, a flat-rate loan gives a rebate worked out by the Rule of 78, so you save less than on the balance.`;
		})(),
		guide: "Read how loan interest works",
		flatRate: "Flat rate a year (optional)",
		/**
		 * The months a flat rate is spread over: the conversion needs the whole term. Written from
		 * the months-left hint's "the months in the agreement". Draft, #222 owner question 1 (copy §5.2).
		 */
		agreementMonths: "Months in the agreement (optional)",
		onBalance: (bp: number) =>
			`That's about ${percent(bp)} a year on the balance.`,
		/** In `onBalance`'s place while a flat rate is given without its months (#453). Draft. */
		monthsNeeded:
			"Enter the months in the agreement to see that rate a year on the balance.",
	},
	/** "Add loan details (optional)" (#222, copy §5.1, §5.2). */
	details: {
		toggle: "Add loan details (optional)",
		note: "With these, the line counts down to its last month.",
		monthsLeft: "Months left",
		monthsLeftHint:
			"On your latest statement, or the months in the agreement minus the months paid.",
		owed: "Amount still owed (optional)",
		/** With an amount still owed: the monthly amount is the one counted. */
		bothGiven: "You gave the monthly amount, so that's the one counted.",
		/**
		 * The amount owed is more than the monthly amount for every month left (#437): a note, not an
		 * error, as a loan with a balloon, step-up or interest-only part can show this. Draft.
		 */
		owedOverPayments: (monthly: Sen, months: number, owed: Sen) =>
			`${formatRinggit(monthly)} a month for ${months === 1 ? "1 month" : `${months} months`} comes to ${formatRinggit(monthly * months)}, less than the ${formatRinggit(owed)} still owed. A loan with a larger final payment, or payments that change, can look like this. If yours doesn't, check the months left and the amount owed.`,
		contract: {
			label: "Islamic or conventional? (optional)",
			names: {
				islamic: "Islamic",
				conventional: "Conventional",
				notSure: "Not sure",
			} satisfies Record<Contract, string>,
		},
		lender: {
			label: "Who lends (optional)",
			names: {
				cooperative: "A cooperative",
				moneylender: "A licensed moneylender",
				family: "Family or friends",
				other: "Other",
			} satisfies Record<Lender, string>,
		},
	},
	name: "Name (optional)",
	/** Under the name, by kind (#437): an example with no brand or product in it, and the limit. Draft. */
	nameHint: {
		house: nameHint("Family home"),
		car: nameHint("Everyday car"),
		personal: nameHint("Home renovation"),
		card: nameHint("Groceries card"),
		bnpl: nameHint("New phone"),
		ptptn: nameHint("Degree loan"),
		otherLoan: nameHint("Cooperative loan"),
		rent: nameHint("Room near work"),
		insurance: nameHint("Medical card"),
		otherPayment: nameHint("Gym membership"),
	} satisfies Record<Kind, string>,
	saveAdd: "Save commitment",
	saveEdit: "Save changes",
	cancel: "Cancel",
	remove: "Remove this commitment",
	removeConfirm: (kind: Kind, name: string) =>
		`Remove ${lineInSentence(kind, name)}?`,
	/**
	 * Under the question, what goes with the line and what stays (#437), only the parts that apply:
	 * its Tax relief answer, and the item on What you own it's linked to. Draft.
	 */
	removeGoes: {
		tax: "Its answer on Tax relief goes with it.",
		/** The linked item: its own name, else its kind's. */
		own: (kind: "property" | "vehicle", name: string) =>
			name
				? `"${name}" stays on What you own, no longer linked.`
				: kind === "property"
					? "The property stays on What you own, no longer linked."
					: "The vehicle stays on What you own, no longer linked.",
	},
	removeYes: "Remove",
	removeKeep: "Keep",
	kindFixed: "To change the kind, remove this one and add a new one.",
	/** The required number's errors (copy §5.3). */
	errors: {
		empty: "Please enter the amount",
		zero: `Please enter an amount above ${formatRinggit(0)}`,
		"too-large": `Please enter an amount up to ${formatRinggit(AMOUNT_MAX)}`,
		/** "Whole number" since a decimal point can be typed (#436, CR436-2). Draft. */
		paymentsLeft: `Please enter a whole number of payments left, from ${PAYMENTS_LEFT_MIN} to ${PAYMENTS_LEFT_MAX}`,
		/** As payments left's (#436, CR436-2). Draft. */
		monthsLeft: `Please enter a whole number of months left, from ${MONTHS_MIN} to ${MONTHS_MAX}`,
		flatRate: `Please enter a rate from ${FLAT_RATE_MIN / 100}% to ${FLAT_RATE_MAX / 100}%`,
		/** As months left's, for the months in the agreement. Draft, #222 owner question 1 (copy §5.3). */
		agreementMonths: `Please enter the months in the agreement as a whole number, from ${MONTHS_MIN} to ${MONTHS_MAX}`,
		/** Months left above the months in the agreement, both given (#437). Draft. */
		monthsOverAgreement: (agreement: number) =>
			`Please enter months left up to ${agreement}, the months in the agreement`,
		/** The amount still owed's own limit, as the amount's (copy §5.3). Draft, awaiting Atif (PM222-3). */
		owedTooLarge: `Please enter an amount owed up to ${formatRinggit(OWED_MAX)}`,
	},
} as const;

/** What a payment that isn't monthly counts a month, after its amount; "" for no share shown (#638). */
const countedShare = (monthly: Sen | null) =>
	monthly === null ? "" : `, counted as ${formatRinggit(monthly)} a month`;

/** The two lists (copy §6). */
export const LISTS = {
	titles: {
		loans: "Loans and credit",
		payments: "Other monthly payments",
	} satisfies Record<Group, string>,
	total: "Total a month",
	/** A line's edit button, for screen readers: it shows the line's name. */
	edit: (kind: Kind, name: string) => `Edit ${lineInSentence(kind, name)}`,
	/** The short fact under a line's name (copy §6), for the kinds that have one. */
	facts: {
		/**
		 * A card: what its minimum is 5% of, and its statement's month, which a card saved before
		 * #221 doesn't have. The "·" stays on the line before it at any width.
		 */
		card: (owed: Sen, statement: string | undefined) =>
			`Minimum: 5% of ${formatRinggit(owed)}${statement ? `\u00a0· Statement, ${formatMonth(statement, "en")}` : ""}`,
		/** A BNPL plan's payments left. "1 payment left" isn't in the copy: its plural is. */
		bnpl: (left: number) =>
			left === 1 ? "1 payment left" : `${left} payments left`,
		/** Every 3, 6 or 12 months (#637). No share a month when its due month shows instead (#638). */
		everyMonths: (amount: Sen, months: number, monthly: Sen | null) =>
			`${formatRinggit(amount)} ${months === 12 ? "a year" : `every ${months} months`}${countedShare(monthly)}`,
		/** The next month it's due, and in that month (#638). */
		nextDue: (month: string) => `Next in ${formatMonth(month, "en")}`,
		dueNow: "Due this month",
		/** A flat-rate loan's rate (#222). */
		flatRate: (bp: number) => `Flat rate ${percent(bp)}`,
		/** A loan with months left: its last month, as counted down (#223). */
		ends: (month: string) => `Ends ${formatMonth(month, "en")}`,
	},
	/**
	 * A line past its last month (#223, copy §6): left out of the totals, kept until the person
	 * removes it, or says they're still paying, which opens its form.
	 */
	ended: {
		line: (month: string) => `Scheduled to end in ${formatMonth(month, "en")}`,
		note: "Not counted in the totals since then.",
		remove: "Remove",
		stillPaying: "Still paying",
	},
	/** Gentle notes, never advice (#223, copy §6). */
	reminders: {
		/** A line with no end, entered or last edited 6 months ago or more. */
		stillSame: (month: string) =>
			`Entered in ${formatMonth(month, "en")}. Still the same?`,
		/** A card's statement, 2 months old or more. */
		statement: (month: string) =>
			`Statement from ${formatMonth(month, "en")}. A newer one may show a different amount.`,
	},
} as const;

/**
 * Zakat (#651): its choice in the picker, its one row, and the sheet with each kind. Approved in
 * docs/research/zakat-copy.md; the lines it doesn't have are marked as drafts.
 */
export const ZAKAT = {
	/** The choice, and the row. */
	name: "Zakat",
	hint: "Fitrah, savings, gold and other kinds you pay",
	title: "Zakat you pay",
	intro:
		"Add each kind you pay regularly. Zakat you pay once goes on Tax relief.",
	add: "Add zakat",
	/** The back button's name for screen readers, from a kind to the sheet's list. Draft. */
	back: "Back to zakat you pay",
	/** The same, from a zakat's form to the kinds. Draft. */
	backToKinds: "Back to the kinds of zakat",
	counted: "Counted a month",
	year: "Zakat for the year",
	/** Salary's zakat in the list. */
	fromSalary: "From your salary breakdown",
	noneDue: "None due, below the nisab",
	change: "Change in Salary",
	typeOwn: "Type my own amount",
	/** Typed zakat pendapatan (#652): in the sheet, and in its form before it's saved. */
	insteadOf: (monthly: Sen) =>
		`Used instead of Salary's ${formatRinggit(monthly)}`,
	replaces: (monthly: Sen) =>
		`This replaces ${formatRinggit(monthly)} a month from your salary breakdown.`,
	/** With "Show zakat" off in Salary, or no salary saved. */
	estimate: "Salary can estimate this for you",
	backToSalary: "Use Salary's figure",
	/** When more than one of the person's own would go. More than two is a draft: not in the copy. */
	backToSalaryConfirm: (count: number) =>
		`Remove ${count === 2 ? "both" : `all ${count}`} amounts you typed and use Salary's figure?`,
	keepOwn: "Keep mine",
	/** How each is paid (#653), here and on Tax relief. Fitrah isn't asked. */
	paid: {
		question: "How is it paid?",
		payroll: "Through my employer (from my salary or Form TP1)",
		self: "I pay it myself",
		error: "Please choose how it's paid",
		/** Under the row, and under each one not answered. */
		missing: "Choose how it's paid. Until then, all of it is counted here.",
	},
	/** What lower PCB covers (#654): under the row, all of it or the part left out, and in the sheet. */
	covered: {
		all: (covered: Sen) => `${formatRinggit(covered)} is covered by lower PCB`,
		more: (covered: Sen) =>
			`${formatRinggit(covered)} more is covered by lower PCB`,
		total: "Covered by lower PCB",
		/** With zakat through the employer and no salary, so it all counts. */
		noSalary: "Add your salary to see how much lower PCB covers.",
	},
	/** A line saved before kinds. */
	chooseKind: "Choose which kind this is",
	which: "Which kind of zakat?",
	kinds: {
		pendapatan: "Income (pendapatan)",
		fitrah: "Fitrah",
		savings: "Savings (wang simpanan)",
		gold: "Gold (emas)",
		shares: "Shares and investments (saham)",
		digital: "Digital assets (aset digital)",
		business: "Business (perniagaan)",
		other: "Other zakat",
	} satisfies Record<ZakatKind, string>,
	/** A kind in the row's due line, under the names above (#657). Drafts, but for savings. */
	short: {
		pendapatan: "Income",
		fitrah: "Fitrah",
		savings: "Savings",
		gold: "Gold",
		shares: "Shares and investments",
		digital: "Digital assets",
		business: "Business",
		other: "Other zakat",
	} satisfies Record<ZakatKind, string>,
	/** Under the row: the next zakat that isn't monthly, or what's due this month (#657). */
	due: {
		next: (name: string, month: string) =>
			`Next: ${name}, ${formatMonth(month, "en")}`,
		now: (name: string, amount: Sen) =>
			`Due this month: ${name}, ${formatRinggit(amount)}`,
	},
	/** By a yearly zakat's due month (#657). */
	islamic:
		"If you follow the Islamic calendar, check this month each year, as it comes about 11 days earlier.",
	/** A kind on its own in a sentence, as in "Due this month". Drafts, but for savings. */
	inSentence: {
		pendapatan: "Zakat on income",
		fitrah: "Zakat fitrah",
		savings: "Zakat on savings",
		gold: "Zakat on gold",
		shares: "Zakat on shares and investments",
		digital: "Zakat on digital assets",
		business: "Zakat on business",
		other: "Other zakat",
	} satisfies Record<ZakatKind, string>,
	otherHint:
		"Such as silver, crops or livestock. Sedekah, wakaf, fidyah and kaffarah aren't zakat, so they don't go here.",
	/** Draft: an example for its own name. */
	nameHint: nameHint("For my parents"),
	/** A saved line given a kind other than zakat pendapatan: Salary's counts again. */
	salaryCounts: (monthly: Sen) =>
		`Zakat from your salary breakdown, ${formatRinggit(monthly)} a month, will count as well.`,
} as const;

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
	/** In a month a payment that isn't monthly is due (#639): its amount, and the share counted. */
	due: (name: string, amount: Sen, monthly: Sen) =>
		`Due this month: ${name}, ${formatRinggit(amount)}. Counted above as ${formatRinggit(monthly)} a month.`,
	/** Several due in the month, added up. */
	dueMany: (count: number, amount: Sen, monthly: Sen) =>
		`Due this month: ${count} payments, ${formatRinggit(amount)} in all. Counted above as ${formatRinggit(monthly)} a month.`,
	/** Zakat through the employer that lower PCB covers, due this month (#657). */
	dueCovered: (name: string, amount: Sen) =>
		`Due this month: ${name}, ${formatRinggit(amount)}. Lower PCB covers some or all of this.`,
	/** Several, with that zakat among them. */
	dueManyCovered: (count: number, amount: Sen) =>
		`Due this month: ${count} payments, ${formatRinggit(amount)} in all. Lower PCB covers some or all of the zakat.`,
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
		shares === null
			? `${formatRinggit(takeHome)} take-home: loans and credit ${formatRinggit(amounts.loans)}, other monthly payments ${formatRinggit(amounts.payments)}, left after these ${formatRinggit(amounts.left)}.`
			: `Of ${formatRinggit(takeHome)} take-home: loans and credit ${formatRinggit(amounts.loans)} (${percent(shares.loans)}), other monthly payments ${formatRinggit(amounts.payments)} (${percent(shares.payments)}), left after these ${formatRinggit(amounts.left)} (${percent(shares.left)}).`,
	/** In DSR's and NDI's place when take-home is RM0 or less: there's nothing to measure against. */
	noMeasures: "DSR and NDI need a take-home above RM0.",
	/** Which year's rules gave the take-home (copy §2). */
	rules: (year: number) =>
		`Take-home uses ${year} rules, from your saved salary.`,
	/**
	 * The same, when the salary is a prefilled link's, not saved yet (#229). Draft, written from the
	 * meaning: not in the copy.
	 */
	rulesFromLink: (year: number) =>
		`Take-home uses ${year} rules, from the salary in the link.`,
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
	/**
	 * After the blocked line: the language link loads the other page whole, so this tab's copy
	 * doesn't go with it (QA218-3). Not in the copy: draft, written from the meaning.
	 */
	blockedLanguage: "Changing the language reloads the page, so they'd be lost.",
} as const;

/**
 * After a new house or car loan is saved (#314, spec #306 story 22): the offer to add what it paid
 * for to What you own, with the loan linked. The question is What you own's copy §10.2; the rest are
 * drafts (what-you-own-copy.md §23).
 */
export const ASSET_OFFER = {
	question: {
		property: "Add this property to What you own?",
		vehicle: "Add this vehicle to What you own?",
	} satisfies Record<"property" | "vehicle", string>,
	/** The value is asked there, never taken from the loan (commitment-types.md §7a). Draft. */
	help: "You enter its value there, as your own estimate. Once it's saved, this loan stays here, linked to it.",
	/** A link to What you own's form, with the loan linked. Draft. */
	add: "Add on What you own",
	/** Closes the offer. Draft. */
	close: "Close",
} as const;

const { belanjawanku } = BENCHMARKS;
/** The FSR issue, as its source notes name it after "BNM, ". */
const FSR = `${FSR_2024_H1.title.en}, ${FSR_2024_H1.issue.en}`;

/** "How this is worked out", the title over each card's working (copy §8). */
const WORKING_TITLE = "How this is worked out";

/** DSR's line under the figure, its scale's tick and its shaded band (copy §8). */
const dsrFigure = (bp: number) =>
	`${percent(bp)} of your take-home goes to loans and credit.`;
const DSR_MARKER = `BNM ${HIGH}`;
const DSR_BAND = `PIDM ${PIDM_FROM} to ${PIDM_TO}`;

/** The debt service ratio card (copy §8). */
export const DSR = {
	title: "Debt service ratio (DSR)",
	/** DSR as the card's figure shows it: "27.06%". */
	percent,
	/** The line under the figure. */
	figure: dsrFigure,
	signal: {
		below: `Below BNM's ${HIGH} high-DSR line`,
		above: `Above BNM's ${HIGH} high-DSR line`,
	},
	/** What BNM means, under the signal, on the side it marks for care. */
	above: `BNM's stress tests found borrowers with a DSR above ${HIGH} up to 5.5 times more likely to default in a severe downturn.`,
	/** The scale's tick, and its shaded band. */
	marker: DSR_MARKER,
	band: DSR_BAND,
	/** The scale's text alternative: every figure on it, from the lines above (CR220-4). */
	scale: (bp: number) => `${dsrFigure(bp)} ${DSR_MARKER}. ${DSR_BAND}.`,
	pidm: `PIDM, Malaysia's deposit insurer, calls a DSR of ${PIDM_FROM} to ${PIDM_TO} "advisable". It isn't a lending limit: lenders set their own.`,
	ccris: "Lenders usually work this out from the loans in your CCRIS report.",
	workingTitle: WORKING_TITLE,
	working: (loans: Sen, takeHome: Sen) =>
		`Loans and credit a month (${formatRinggit(loans)}) divided by take-home (${formatRinggit(takeHome)}). Take-home is your pay after EPF, SOCSO, EIS and PCB, as BNM and PIDM both use net income. Other monthly payments aren't counted.`,
	/**
	 * The sources' titles, each in a source note after its publisher, linked, with its checked date
	 * (`SourceNote`, PM220-2).
	 */
	sources: {
		fsr: `${FSR}, box "${FSR_2024_H1.box}"`,
		pidm: `"${PIDM_DSR.title.en}"`,
	},
	/** With no loans and credit. */
	none: "Add a loan or card to see your DSR.",
} as const;

/** The net disposable income card (copy §9). */
export const NDI = {
	title: "Net disposable income (NDI)",
	figure: (ndi: Sen) =>
		`${formatRinggit(ndi)} a month left after loans and credit.`,
	/**
	 * In place of `figure` when loans and credit are more than take-home, by how much, as the hero
	 * says it. Draft, awaiting Atif's approval (PM220-1).
	 */
	over: (over: Sen) =>
		`Your loans and credit are ${formatRinggit(over)} a month more than your take-home.`,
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
	/**
	 * BNM's remark, as the copy has it, then whose figure it is (#448), in the source's own scope
	 * (BNM: "for single individuals"; CR448-1): one person's, never a household's, and no household
	 * figure is given (ADR-0001). The sentences after the range are drafts.
	 */
	belanjawanku: `BNM also notes that ${LOW} is well below what EPF's Belanjawanku (${belanjawanku.year}) guides a single person in a major city to spend: ${wholeRinggit(belanjawanku.low)} to ${wholeRinggit(belanjawanku.high)} a month. Those amounts are for one person, not a household. Belanjawanku has figures for other households too.`,
	lenders:
		"Lenders set their own minimum NDI. That's their practice, not a benchmark.",
	/** The source's title, in a source note after its publisher (`SourceNote`, PM220-2). */
	source: FSR,
} as const;

/**
 * CCRIS in the list (#226, copy §7 and §7.1): each loan's tag by its kind, with its one line; the
 * phone's summary line; the laptop's "What lenders can see in CCRIS" card; the guarantor question;
 * and the "What is CCRIS?" explainer. Every line is about a kind of loan, never about the person's
 * own record, which Petawang never sees (spec #205, story 59).
 */
export const CCRIS = {
	tags: {
		shows: "Shows in CCRIS",
		mayNot: "May not show in CCRIS",
		depends: "Depends on the lender",
	} satisfies Record<CcrisTag, string>,
	/** Each tag's one line, shown when the tag is pressed. */
	tagLines: {
		shows:
			"Lenders that take part in CCRIS report this kind of loan, with 12 months of repayments.",
		mayNot:
			"Plans from banks are reported. Other providers may report to private credit bureaus only.",
		depends:
			"Some cooperative loans show in CCRIS, depending on who funds them. Loans from family don't.",
	} satisfies Record<CcrisTag, string>,
	/**
	 * Phones, under the loans list: how many of the person's loans are the kind that shows. With one
	 * loan, its own sentence (draft, awaiting Atif: PM226-1): "1 of your 1 loans" reads badly.
	 */
	summary: (kinds: number, loans: number) =>
		loans === 1
			? kinds === 1
				? "Your 1 loan or credit line is the kind lenders see in your CCRIS report, with the last 12 months of repayments."
				: "Your 1 loan or credit line isn't a kind that always shows in your CCRIS report."
			: `${kinds} of your ${loans} loans and credit are the kind lenders see in your CCRIS report, with the last 12 months of repayments.`,
	/** After the summary, linked to eCCRIS whole. */
	check: "Check it free on eCCRIS.",
	guarantor: {
		question: "Have you guaranteed a loan for someone else?",
		/** The two answers. Not in the copy: draft, awaiting Atif (#226). */
		answers: { yes: "Yes", no: "No" } satisfies Record<Guarantor, string>,
		yes: "A loan you guarantee shows in your CCRIS report too, though you don't pay it. It isn't counted here.",
	},
	/** Laptops, in a row of its own under the lists. */
	card: {
		title: "What lenders can see in CCRIS",
		subtitle: "By kind of loan. Petawang doesn't see your report.",
		groups: {
			shows: "Shows in CCRIS, with 12 months of repayments",
			mayNot: "May not show",
			depends: "Depends on the lender",
			notPart: "Not part of CCRIS",
		} satisfies Record<CcrisGroup, string>,
		notPartNote: "Rent, insurance and other payments aren't loans.",
		/**
		 * A line in a group: its kind, then the person's own name in brackets, or the kind alone
		 * (mockup `ccris-desktop-en.png`; draft, awaiting Atif: PM226-2).
		 */
		line: (kind: Kind, name: string) =>
			name ? `${KIND_NAMES[kind]} (${name})` : KIND_NAMES[kind],
		link: "Check your own report free on eCCRIS",
	},
	/**
	 * "What is CCRIS?" (copy §7.1): the link that opens it, then, after the guide's own first two
	 * paragraphs (`CCRIS.whatItIs.text` in src/guides/wording.ts), the rest of the explainer.
	 */
	explainer: {
		open: "What is CCRIS?",
		lines: [
			"Lenders look at it when someone applies for a loan or a credit card.",
			"Anyone can see their own report for free on eCCRIS, Bank Negara Malaysia's website.",
			"A wrong entry is corrected by the lender that reported it.",
			"Petawang never sees your report. It only shows which kinds of loan usually appear there.",
		],
		guide: "Read the full guide",
		close: "Close",
	},
} as const;

/** Each body's line in "Where to learn more" (copy §10, #227). */
const LEARN_MORE_LINES = {
	akpk: "AKPK, set up by Bank Negara Malaysia, offers free counselling on managing money and debt.",
	eccris:
		"eCCRIS, from Bank Negara Malaysia, shows your own CCRIS report for free.",
	pidm: "PIDM's financial literacy pages explain loans, cards and DSR.",
	bnmlink:
		"BNMLINK takes questions and complaints about banks and other financial service providers.",
	/**
	 * Draft, awaiting Atif (#227): the copy's "Ombudsman for Financial Services (OFS)" became the
	 * Financial Markets Ombudsman Service (FMOS) on 1 January 2025 (research S67), as BNM's
	 * Complaints or Appeals page names it. Only the name changes.
	 */
	ombudsman:
		"The Financial Markets Ombudsman Service (FMOS) settles disputes with banks and insurers, for free.",
} satisfies Record<LearnMoreId, string>;

/**
 * "Where to learn more" (copy §10, #227): always the last card, whatever the figures,
 * so it never reads as a reply to them. Each line says what a public body offers, never what anyone
 * should do (ADR-0001). The whole line is its link (`LEARN_MORE` in ./sources.ts).
 */
export const LEARN_MORE = {
	title: "Where to learn more",
	lines: LEARN_MORE_LINES,
	/** Under the links, with `LEARN_MORE.checkedOn`. */
	checked: (iso: string) => `Links checked ${formatDate(iso, "en")}.`,
};

/**
 * The way to Tax relief (#333, copy §14 `commitments.toTaxRelief`): one line at the page's foot, not
 * one on each line, so no line reads as a hint to claim (ADR-0001).
 */
export const TO_TAX_RELIEF: LinkSentence = [
	"Some of these may count for tax relief. See ",
	"Tax relief",
	".",
];

/**
 * Salary's card (copy §12, #228), near "What this adds up to by 60": with saved commitments, where
 * the take-home goes and what's left, with the way to Commitments; without, what Commitments adds.
 * The sentences take their amounts in their places, so each figure can carry its data (#233). Typed,
 * not generic, so every language's has the same type (`Words`, CR106-1).
 */
export const ON_SALARY = {
	title: "Your commitments",
	/** With commitments: loans and credit, other monthly payments and what's left, a month. */
	figures: (
		loans: ReactNode,
		payments: ReactNode,
		left: ReactNode,
	): ReactNode[] => [
		loans,
		" a month goes to loans and credit and ",
		payments,
		" to other monthly payments, leaving ",
		left,
		".",
	],
	/**
	 * The same, up to what's left: when the commitments are more than take-home, `HERO.over` follows
	 * it in place of "leaving" a figure below zero. Not in the copy: draft, the copy's sentence cut
	 * short (#228).
	 */
	totals: (loans: ReactNode, payments: ReactNode): ReactNode[] => [
		loans,
		" a month goes to loans and credit and ",
		payments,
		" to other monthly payments.",
	],
	link: "See your commitments",
	/** With none saved. */
	none: "Add your commitments to see what's left after them.",
	/** With none saved: the way to Commitments. */
	add: "Add your commitments",
};
