// What you own's English text (#307): every string from docs/research/what-you-own-copy.md, word
// for word (§2 the top, §3 net worth, §4 the split, §5 the list, §6 what you owe, §9 the picker,
// §10 the forms and their errors, §14 storage), but for the few marked draft, which are in the
// copy's §17 to §19 for the owner's review; §20 says how #312 uses §3, §4 and §6. The figures come
// from ./calculate.ts; these only turn them into the lines people read. Every string is whole, for
// translation, with its Malay twin in ./wording.ms.ts.

import {
	formatBasisPoints,
	formatRinggit,
	type Sen,
} from "#/design-system/lib/money";
import { ASNB_FIXED_PRICE, PIDM_LIMIT } from "#/guides/savings-sources";
import { SHOWN_TO } from "#/projection";
import type { Span } from "#/projection/data";
import { PROJECTION_MAX } from "#/projection/item";
import { CLASS_B_ZAKAT_BP, type Scheme } from "#/projection/schemes";
import { VARYING } from "#/salary/wording";
import { NAME_MAX } from "#/site/device-list";
import { formatDate, formatMonth, formatMonthName } from "#/site/language";
import type { AccessGroup } from "./calculate";
import {
	EPF_ACCOUNT_MAX,
	VOLUNTARY_MAX,
	VOLUNTARY_YEAR_LIMIT,
	type VoluntaryRoute,
} from "./epf";
import {
	FD_RATE_MAX,
	FD_RATE_MIN,
	ITEMS_MAX,
	type Kind,
	type PickerGroup,
	type ShareKind,
	VALUE_MAX,
} from "./index";
import { formatTenths } from "./measures";
import type { AgeFrom, RecordName } from "./projections";
import { FSR_2025_H2 } from "./sources";
import {
	DECIMALS_MAX,
	formatPrice,
	formatQuantity,
	formatShare,
	SHARE_DECIMALS_MAX,
} from "./units";

/** The page's top (copy §2). */
export const PAGE = {
	heading: "What you own",
	intro:
		"What you have in accounts, schemes and investments, and the things you own, against what you owe.",
	privacy:
		"What you enter stays on this device. Petawang doesn't send it anywhere.",
	add: "Add what you own",
	/** With nothing added, EPF listed as not entered (copy §2; it replaces §17's draft, #311). */
	empty: "Start with EPF, then add a bank account or anything else you own.",
	/** In place of Add once the list is full (copy §5). */
	full: `You've added ${ITEMS_MAX} items, the most this page keeps. Remove one to add another.`,
	/** Under the list, while the browser keeps nothing (copy §14). */
	blocked:
		"This browser isn't saving details, so what you add here stays only while this tab is open.",
	/**
	 * After the blocked line, as Commitments' (QA218-3): the language link loads the other page
	 * whole, so this tab's copy doesn't go with it. Draft (§24, #315).
	 */
	blockedLanguage:
		"Changing the language reloads the page, so it would be lost.",
} as const;

/** The net worth card at the top of the results (copy §3, #312). */
export const HERO = {
	label: "Net worth",
	/** How it's made, under the figure. */
	ownOwe: (own: Sen, owe: Sen) =>
		`What you own ${formatRinggit(own)}, minus what you owe ${formatRinggit(owe)}`,
	withoutEpf: "Without EPF",
	/** Below zero: said plainly, with no colour (#276, 7). */
	negative: "You owe more than you've listed as owned.",
	/** Loans on Commitments with no amount owed given, left out of what you owe (#276, 5). */
	uncounted: (count: number) =>
		count === 1
			? "1 loan without an amount owed isn't counted."
			: `${count} loans without an amount owed aren't counted.`,
	/** The link after it, to Commitments. */
	addOn: (count: number) =>
		count === 1 ? "Add it on Commitments" : "Add them on Commitments",
	/** With a salary saved: the waterfall's last line, this month (copy §3, §15 Q6; #313). */
	left: "Left after saving and investing, this month",
} as const;

/** The access groups' names and notes (copy §4), in the bar's order. */
export const ACCESS: Record<AccessGroup, { name: string; note: string }> = {
	now: {
		name: "Available now",
		note: "Money you could take out or sell within days.",
	},
	set: {
		name: "Set purposes or later",
		note: "Can be used for set purposes, such as housing or education, or after a wait.",
	},
	locked: {
		name: "Locked until 55 or 60",
		note: "Can't be taken out until 55 or 60, except in cases the scheme sets.",
	},
	things: {
		name: "Property and things",
		note: "Worth what you could sell them for, at your own estimate.",
	},
};

/** The split by when the money can be used (copy §4, #312). */
export const SPLIT = {
	heading: "By when you can use it",
	/** A group's share of what's owned, as the legend shows it: "12.34%". */
	percent: formatBasisPoints,
	/** The bar's text alternative: every group's figure and share. */
	bar: (
		own: Sen,
		groups: Record<AccessGroup, Sen>,
		shares: Record<AccessGroup, number>,
	) =>
		`Of ${formatRinggit(own)} you own: available now ${formatRinggit(groups.now)} (${formatBasisPoints(shares.now)}), set purposes or later ${formatRinggit(groups.set)} (${formatBasisPoints(shares.set)}), locked until 55 or 60 ${formatRinggit(groups.locked)} (${formatBasisPoints(shares.locked)}), property and things ${formatRinggit(groups.things)} (${formatBasisPoints(shares.things)}).`,
} as const;

/** What you owe, read from Commitments (copy §6, #312). */
export const OWE = {
	heading: "What you owe",
	/** A loan with no amount still owed given, in place of its amount. */
	notGiven: "Amount owed not given",
	/** The link under the list, when every line is counted. */
	change: "Change these on Commitments",
	/** No loan or card on Commitments. */
	none: "Nothing owed is listed. Loans and cards you add on Commitments show here.",
} as const;

/** The BNM issue, as the households line names it (copy §7). */
const FSR = `${FSR_2025_H2.title.en}, ${FSR_2025_H2.issue.en}`;

/**
 * The three comparison cards (copy §7, #313, #524): months covered, the ratios beside Malaysian
 * households', and the month from take-home to what's left after saving and investing. Arithmetic
 * and dated references only: no signal (#281, 1). Drafts are in the copy's §22.
 */
export const MEASURES = {
	monthsLabel: "Months of commitments covered",
	/** "4.6 months"; "0.0 months" with nothing available now (#281, 12). */
	months: (tenths: number) => `${formatTenths(tenths)} months`,
	/** Only the arithmetic (#281, 4; no AKPK line, owner 2026-12-12). */
	monthsWorking: (available: Sen, commitments: Sen) =>
		`Available now ${formatRinggit(available)} ÷ commitments ${formatRinggit(commitments)} a month.`,
	/**
	 * With no commitments a month: none listed, or every listed line ended. No figure. Draft (§22,
	 * CR313-5).
	 */
	noCommitments:
		"No commitments count this month on Commitments, so there are no months to count.",
	householdsHeading: "Beside Malaysian households overall",
	yours: "Yours",
	households: "Households",
	financial: "Financial assets to debt",
	liquid: "Liquid financial assets to debt",
	/** Financial assets to debt, as BNM says it: "2.1 times". Draft (§22). */
	times: (tenths: number) => `${formatTenths(tenths)} times`,
	/** Liquid financial assets to debt, as BNM's table gives it: "131.3%". */
	percent: (tenths: number) => `${formatTenths(tenths)}%`,
	/**
	 * In the ratios' place while a loan has no amount owed (#438): no balance is worked out from a
	 * loan's details (#276, 5), so the ratios would be too high. Followed by `HERO.addOn`'s link.
	 */
	notShown: (count: number) =>
		count === 1
			? "Not shown: 1 loan has no amount owed."
			: `Not shown: ${count} loans have no amount owed.`,
	householdsSource: `Households: Bank Negara Malaysia, ${FSR} (${formatDate(FSR_2025_H2.dated, "en")}). A reference, not a target.`,
	/** When the households' figures are at, and that BNM may revise them. Draft (§22, PM313-4). */
	householdsAsAt:
		"Households' figures are for the end of 2025. They're early figures, which BNM may revise.",
	/** The source note's title after "BNM, ", linked: the table both figures are in. Draft (§22). */
	sourceTitle: `${FSR}, Annex Table A.1`,
	takeHome: "Take-⁠home pay",
	commitments: "Commitments",
	/**
	 * Saving and investing, with its share of take-home: "(11.71% of take-home)". A word joiner
	 * after the hyphen keeps "take-home" whole on one line (QA313-6), as the Malay's doubled words.
	 */
	saving: (share: number | null) =>
		share === null
			? "Saving and investing"
			: `Saving and investing (${formatBasisPoints(share)} of take-\u2060home)`,
	left: "Left after saving and investing",
	/** Below zero, said plainly, with no colour (#281, 10). */
	negative: "Your commitments and saving add up to more than your take-⁠home.",
	/** With no salary saved, in the waterfall's place (#281, 11). */
	noSalary: "Add your salary to see this against your take-⁠home.",
	noSalaryLink: "Add your salary",
} as const;

/** "How it's worked out" (copy §8, #313): where each figure on the page comes from. */
export const WORKING = {
	heading: "How it's worked out",
	values:
		"Each value is the one you typed, at its own date. Petawang doesn't grow it to today or look up prices.",
	/** The second sentence is a draft (#446, PM446-1): BNPL's figure is worked out, not typed. */
	owe: "What you owe comes from Commitments: the amount still owed on each loan and card. For buy now, pay later, it's the payments left times the amount per payment.",
	epf: "EPF is split by account: Fleksibel is available now, Sejahtera is for set purposes, Persaraan is locked until 55.",
	/** From 55 (#312's split). Draft (§22). */
	epf55:
		"From 55, Akaun 55 is available now and Akaun Emas is locked until 60.",
	prs: "PRS is split 70% locked until 55 and 30% for set purposes, as the scheme keeps it.",
	/** Draft (§22). */
	months:
		"Months of commitments covered is what's available now divided by your commitments a month, as Commitments adds them up. It's only the arithmetic.",
	/** Draft (§22). */
	financial:
		"Financial assets are everything you've listed except property, vehicles and other things, EPF included. Each ratio is those assets divided by what you owe.",
	liquid:
		'"Liquid", as Bank Negara Malaysia counts it: deposits, unit trusts and shares. Not EPF.',
	/** Why "Liquid" isn't "Available now" (CR313-3, PM313-2). Draft (§22). */
	liquidNotNow:
		'"Liquid" isn\'t the same as "Available now": fixed deposits count as liquid, and Tabung Haji, SSPN, PRS, gold and other investments count as financial assets but not as liquid ones.',
	/** What the households' figures are (PM313-1). Draft (§22). */
	households:
		"Households' figures are for all Malaysian households added together, including those with no loans. They aren't a typical household.",
	/** Only EPF takes a monthly amount for now (PM313-3, CR313-7). Draft (§22). */
	saving:
		"Saving and investing is the total of the monthly amounts you've given on what you own. For now, only EPF's voluntary contribution has a monthly amount.",
	/** Draft (§22). */
	takeHome:
		"Take-⁠home is this year's, from the salary you saved on Salary. Commitments are the total a month on Commitments.",
	/** From a prefilled link's unsaved salary (#229, CR313-1). Draft (§22). */
	takeHomeFromLink:
		"Take-⁠home is this year's, from the salary in the link you opened. Commitments are the total a month on Commitments.",
	/**
	 * A share, and "Yours after the loan", which is for display only: net worth counts the loan
	 * once, in what you owe (#314). Draft (§23).
	 */
	shares:
		'A property or vehicle you own with someone counts for your share of it. "Yours after the loan" is your share less what\'s still owed on the loan linked to it. Net worth counts that loan once, in what you owe.',
	/** Draft (§22, PM313-4). */
	rounding:
		"Months and ratios are rounded to the nearest tenth, with 0.05 rounding up. Saving's share of take-⁠home is rounded to two decimal places.",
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
	/** The table's columns (#525, spec #521), "Edit" for screen readers alone. */
	columns: {
		item: "Item",
		asAt: "As at",
		now: "Now",
		at: (age: number) => `At ${age}, in today's money`,
		/** In place of `at` for the things group, which isn't projected. */
		afterLoan: "Yours after the loan",
	},
	/** The month, under "As at". */
	month: (month: string) => formatMonth(month, "en"),
	/** Under "Yours after the loan", for a thing with no loan. Draft (#525). */
	noLoan: "No loan to take off",
	/** There, while Commitments holds a line this build can't read. Draft (#525). */
	loanUnread: "Loan can't be read here",
	/** There, for one whose loan has no amount owed, which `afterLoanNotGiven` explains. Draft. */
	owedNotGiven: "Amount owed not given",
	/** Under the figure there: what's still owed on the loan (#314). */
	owed: (owed: Sen) => `(owed ${formatRinggit(owed)})`,
	/** In the row's notes once its month is 6 months old or more (copy §5, #315). */
	stale: (month: string) =>
		`Last updated ${formatMonth(month, "en")}. Worth checking.`,
	/** A fixed deposit's rate (#315). Draft (§24). */
	rate: (bp: number) => `${formatBasisPoints(bp)} a year`,
	/** A fixed deposit's maturity, before it's passed (#315). Draft (§24). */
	matures: (month: string) => `Matures in ${formatMonth(month, "en")}`,
	/** Once it's passed (copy §5, decision #282, 7): the month, as the date isn't kept. */
	matured: (month: string) =>
		`Matured on ${formatMonth(month, "en")}; assumed renewed at the same rate`,
	/** SSPN's or PRS's amount paid in, with its year (#315). Draft (§24), from §10.1's field. */
	paidIn: (year: number, amount: Sen) =>
		`Paid in so far in ${year}: ${formatRinggit(amount)}`,
	/** SSPN's amount taken out, with its year (#315). Draft (§24), from §10.2's field. */
	takenOut: (year: number, amount: Sen) =>
		`Taken out so far in ${year}: ${formatRinggit(amount)}`,
	/** EPF's voluntary contributions paid in, with their year (#315). Draft (§24). */
	paidInEpf: (year: number, amount: Sen) =>
		`Voluntary contributions paid in so far in ${year}: ${formatRinggit(amount)}`,
	/** In January, on an item with only an earlier year's amount (copy §14, story 56). */
	newYear: (year: number) =>
		`It's a new year: add what you've paid in for ${year}.`,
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
	/** EPF's accounts under 55 (copy §5). */
	epfAccounts: (persaraan: Sen, sejahtera: Sen, fleksibel: Sen) =>
		`Persaraan ${formatRinggit(persaraan)} · Sejahtera ${formatRinggit(sejahtera)} · Fleksibel ${formatRinggit(fleksibel)}`,
	/** EPF's accounts from 55. Draft (§19), as copy §5's line under 55. */
	epfAccounts55: (akaun55: Sen, emas: Sen) =>
		`Akaun 55 ${formatRinggit(akaun55)} · Akaun Emas ${formatRinggit(emas)}`,
	/** EPF before anything is entered (copy §5). */
	notEntered: "Not entered yet",
	/** Edit's name for screen readers on EPF not entered yet. Draft (§19), as `editLabel`. */
	editNotEntered: (name: string) => `Edit ${name}, not entered yet`,
	/** The voluntary contribution (copy §5's monthly line, with its route: draft, §19). */
	voluntary: (amount: Sen, route: VoluntaryRoute) =>
		`Adding ${formatRinggit(amount)} a month through ${ROUTE_NAME[route]}`,
	/** i-Invest units, on their own line outside the EPF total (#279, 7). Draft (§19). */
	invest: (value: Sen, month: string) =>
		`Also i\u2060-\u2060Invest units: ${formatRinggit(value)}, as at ${formatMonth(month, "en")}. Not in the EPF total.`,
	/**
	 * A property or vehicle owned with someone (#314): the share, and the whole value it's a share
	 * of. The row's figure is the share's value. Draft (§23).
	 */
	share: (share: number, value: Sen) =>
		`Your share: ${formatShare(share)}% of ${formatRinggit(value)}`,
	/**
	 * Linked to a loan with no amount owed given, so nothing to take off, and where to give it (#314,
	 * PM314-3). Draft (§23).
	 */
	afterLoanNotGiven:
		"Linked to a loan on Commitments. Add its amount owed there to see what's yours after the loan.",
} as const;

/** The voluntary routes' names: KWSP's own, the same in every language. */
const ROUTE_NAME: Record<VoluntaryRoute, string> = {
	topup: "i\u2060-\u2060Topup",
	simpan: "i\u2060-\u2060Simpan",
};

/** EPF's form (copy §10.2; #279's resolution; drafts in §19). */
export const EPF = {
	/**
	 * Which dividend record EPF's projections use (#90): moved here from Your map's EPF field when
	 * that field went (#421), as EPF is entered here. Kept with Salary's saved details.
	 */
	dividends: {
		label: "Dividends for",
		conventional: "Conventional savings",
		syariah: "Syariah savings",
	},
	intro:
		"As your KWSP app shows them. Your map projects Akaun Persaraan to 60 from this figure.",
	/** From 55, when the form shows Akaun 55 and Akaun Emas (PM311-1). Draft (§19). */
	intro55:
		"As your KWSP app shows them. Your map projects Akaun 55 and Akaun Emas, added together, to 60.",
	persaraan: "Akaun Persaraan",
	sejahtera: "Akaun Sejahtera",
	fleksibel: "Akaun Fleksibel",
	akaun55: "Akaun 55",
	emas: "Akaun Emas",
	/** Blank, as a new item's accounts open (#436, PM436-1). Draft. */
	note: "EPF always stays on the list. If an account is empty, leave it blank.",
	/** Asked when no age was saved with Salary's details (story 27). */
	age: "Your age",
	ageHelp: "EPF's accounts change at 55, so the form needs it.",
	monthly: "Voluntary contribution a month (optional)",
	monthlyHelp:
		"Only what you add yourself, on top of your salary's EPF, which comes from Salary.",
	/** How the voluntary contribution is paid (#279, 4). Draft (§19). */
	route: "How it's paid",
	routes: {
		topup: "i\u2060-\u2060Topup, through your employer's payroll",
		simpan: "i\u2060-\u2060Simpan, paid by you",
	} satisfies Record<VoluntaryRoute, string>,
	/**
	 * i-Simpan past EPF's yearly limit: a fact, never a block (#279, 6). Draft (§19). Not for
	 * i-Topup, which doesn't count towards it (owner's hand check, item 7).
	 */
	yearLimit: (yearly: Sen) =>
		`That's ${formatRinggit(yearly)} a year. EPF's limit for voluntary contributions such as i\u2060-\u2060Simpan is ${formatRinggit(VOLUNTARY_YEAR_LIMIT)} a year.`,
	/**
	 * i-Invest units (#279, 7; owner's hand check, item 4). Draft (§19): a value, not a number of
	 * units (QA's Malay notes).
	 */
	invest: "Value of i\u2060-\u2060Invest units (optional)",
	/**
	 * Under 55: i-Invest moves money out of Akaun Persaraan (KWSP's i-Invest page, research
	 * epf-account-rules-for-projection.md §2). Draft (§19; CR311-7).
	 */
	investHelp:
		"What the units you bought through i\u2060-\u2060Invest are worth. That money left Akaun Persaraan, so it isn't in the accounts above or the EPF total.",
	/**
	 * From 55: which account i-Invest draws on then has no KWSP source yet (fund managers' FAQs
	 * only), so the line doesn't say. Draft (§19; CR311-7).
	 */
	investHelp55:
		"What the units you bought through i\u2060-\u2060Invest are worth. They aren't in the accounts above or the EPF total.",
	/** The i-Invest units' own month. Draft (§19). */
	investAsAt: "i\u2060-\u2060Invest units as at",
	/**
	 * Voluntary contributions paid in this year (#315). Draft (§24): copy §10.1's "Paid in so far in
	 * {year} (optional)", naming what's paid in, since the form also holds the accounts.
	 */
	paidIn: (year: number) =>
		`Voluntary contributions paid in so far in ${year} (optional)`,
	/** Saved under 55, and the age is now 55 or more (#279, 12, word for word). */
	moved:
		"At 55 KWSP moved your three accounts into Akaun 55. Update these from i\u2060-\u2060Akaun.",
	/**
	 * One figure from 55, carried into Akaun 55 (#279, 2): a link's `epf`, or Your map's old field,
	 * gone since #421, so it no longer names Your map (CR423-5).
	 */
	combined:
		"This is one figure for Akaun 55 and Akaun Emas together, as it was given. If you know each account's balance, enter them on their own.",
	errors: {
		/** Copy §10.3, quoting the amount typed. */
		account: (typed: string) =>
			`${typed} is more than this page can keep (${formatRinggit(EPF_ACCOUNT_MAX)} an account).`,
		/** Draft (§19), as §10.3's. */
		monthly: (typed: string) =>
			`${typed} is more than this page can keep (${formatRinggit(VOLUNTARY_MAX)} a month).`,
		/** Draft (§19). */
		route: "Please choose how it's paid.",
		/** Salary's age errors, word for word. */
		ageRequired: "Enter your age",
		ageRange: "Enter an age from 15 to 99",
		ageNotWhole: "Enter your age in whole years",
	},
} as const;

/** The picker (copy §9). */
export const PICKER = {
	title: "What do you want to add?",
	cancel: "Cancel",
	/**
	 * Each tile's note button (#309). Screen readers hear the kind's name after it, "What is this?
	 * Bank account", so the name starts with the words shown (WCAG 2.5.3, CR309-1).
	 */
	note: "What is this?",
	/** The last line of every note: the guide /savings-and-investments. */
	guides: "More in the Savings and investments guides",
} as const;

/**
 * Each kind's "What is this?" note (copy §9, #309), plain facts that agree with the guide's (§16).
 * The figures are the guide's own, from its sources. Drafts, for the owner's review: PRS says when
 * there's no penalty, as the guide does. Property's "If it has a loan on Commitments, link it." is §9's,
 * left out by #309 until a loan could be linked, and back with #314 (copy §23); vehicle's is the same
 * sentence, a draft (the owner's Q3, §23). A kind's register, where it has one, is
 * the guide's own "Where to check" line, its words and its link (`REGISTERS`).
 */
export const NOTES: Record<Kind, string> = {
	bank: `Money in a savings or current account. You can take it out any day. PIDM protects deposits up to ${formatRinggit(PIDM_LIMIT.amount)} per depositor at each member bank.`,
	fd: "Money placed with a bank for a fixed time at a fixed rate. Taking it out early can cost some of the interest or profit.",
	epf: "Your EPF savings, by account, as the KWSP app shows them. Your salary's contributions are worked out from Salary.",
	asnb: `Units in a fund run by Amanah Saham Nasional Berhad. Fixed-price funds stay at ${formatRinggit(ASNB_FIXED_PRICE.amount)} a unit and pay a yearly distribution.`,
	th: "Savings with Lembaga Tabung Haji, which pays a yearly profit. Part may be kept for the hajj.",
	sspn: "Savings for a child's higher education, run by PTPTN. It pays a yearly dividend, and what you put in can count for tax relief.",
	prs: "A voluntary retirement fund. 70% stays until 55; 30% can be taken out once a year, from a year after joining, with an 8% tax penalty, or without one for housing or healthcare. What you put in can count for tax relief.",
	unittrust:
		"Units in a fund that pools many people's money. Its price goes up and down with what the fund holds.",
	shares:
		"A part of a company, a fund or a property trust, bought and sold on a stock exchange. The price changes every trading day.",
	gold: "Gold you hold, or gold kept for you in an account. Enter the grams and today's price a gram as you see it.",
	otherinvest:
		"An investment not in this list, such as crypto or a share in a private business.",
	property:
		"A home or land you own, at your own estimate of what it would sell for today. If it has a loan on Commitments, link it.",
	vehicle:
		"A car or motorbike you own, at your own estimate of what it would sell for today. If it has a loan on Commitments, link it.",
	other: "Something else you could sell, or money someone owes you.",
};

/** The form (copy §10.1 and §10.3). */
export const FORM = {
	/** The back button's name for screen readers: it shows an arrow only. Draft (§17). */
	back: "Back to the choices",
	name: "Name (optional)",
	/** With the most a name keeps (#437). */
	nameHelp: `Anything that helps you tell it apart. Up to ${NAME_MAX} characters.`,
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
	/** A property's or vehicle's share (copy §10.2, #314). */
	share: "Your share",
	/** Copy §10.2's help, with how it's typed: draft (§23). */
	shareHelp: `If you own it with someone, the part that's yours, in percent, up to ${SHARE_DECIMALS_MAX} decimal places.`,
	/** The share's value, as worked out while typing, under 100%. Draft (§23). */
	shareValue: "Your share's value",
	/** The loan link (copy §10.2, #314). */
	loanQuestion: "Is there a loan on it?",
	noLoan: "No loan",
	/** A loan to link, by its name as Commitments gives it (copy §10.2). */
	loanOption: (name: string, owed: Sen) =>
		`${name} (owed ${formatRinggit(owed)})`,
	/** A loan with no amount owed given. Draft (§23), as §6's "Amount owed not given". */
	loanOptionNotGiven: (name: string) => `${name} (amount owed not given)`,
	/** No loan of the kind on Commitments to link. Draft (§23). */
	noLoans: {
		property: "To link a house loan, add it on Commitments first.",
		vehicle: "To link a car or motorbike loan, add it on Commitments first.",
	} satisfies Record<ShareKind, string>,
	/**
	 * In the loan choice's place while Commitments' record holds a line this build can't read, so no
	 * link would be kept (CR314-4). Draft (§23).
	 */
	loansUnreadable:
		"Commitments holds something this version of Petawang can't read, so a loan can't be linked just now.",
	/**
	 * In the loan choice's place while the list is a prefilled link's, unsaved (#320): its entries
	 * aren't kept, so no loan can be linked to them. Draft (§30).
	 */
	loansFromLink:
		"This list came from a link and isn't saved yet. Save it first, then link a loan here.",
	/** The form's own "Yours after the loan" (copy §5's line). */
	afterLoan: "Yours after the loan",
	/** A fixed deposit's rate (copy §10.2, #315), with "(optional)" as the other optional fields: draft (§24). */
	rate: "Rate a year (optional)",
	/** The month it was placed (#315). Draft (§24): §10.3's "after the deposit was placed" names it. */
	placed: "Placed in (optional)",
	/** The month it matures (copy §10.2), with "(optional)": draft (§24). */
	matures: "Matures on (optional)",
	/**
	 * Under the maturity. Draft (§24, PM315-4): copy §10.2's "FD matured note" said only "You can
	 * change it.", which could mean the rate, the month or the assumption; this says what the month
	 * is for and what can be changed.
	 */
	maturedNote:
		"The month the deposit matures. After that, Petawang assumes it's renewed at the same rate. You can change the rate or this month at any time.",
	/** An optional month's first choice: none given (#315). Draft (§24). */
	notGiven: "Not given",
	/** SSPN's and PRS's amount paid in this year (copy §10.1), and SSPN's taken out (§10.2). */
	paidIn: (year: number) => `Paid in so far in ${year} (optional)`,
	takenOut: (year: number) => `Taken out so far in ${year} (optional)`,
	/**
	 * The amounts' help, once on a form (QA315-2). Copy §10.1's "Used on the Tax relief page." isn't
	 * true yet: the Tax relief page doesn't read them until a later ticket wires it (spec #305, out
	 * of scope). Draft (§24, PM315-2): only what it does now, with no promise of what comes later.
	 */
	paidInHelp: "Kept with its year.",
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
		/**
		 * An amount below 0.00 where 0.00 is allowed: EPF's accounts and amounts, a year's amount
		 * paid in or taken out (#436). The fields keep a minus sign as typed. Draft.
		 */
		negative: `Please enter an amount of ${formatRinggit(0)} or more.`,
		/** The amount typed, or units × price, as shown ("RM 100,000,000.01"). */
		"too-large": (typed: string) =>
			`${typed} is more than this page can keep (${formatRinggit(VALUE_MAX)} an item).`,
		/**
		 * A year's amount paid in or taken out over the most it takes (QA315-4): the limit is for the
		 * amount, not an item's value. Draft (§24).
		 */
		"year-too-large": (typed: string) =>
			`${typed} is more than this page can keep (${formatRinggit(VALUE_MAX)}).`,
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
		/** A share that isn't a number (#314). Draft (§23), as §10.3's for units. */
		"share-not-number": "Please enter a number, such as 50 or 33.33.",
		/** Draft (§23). */
		"share-decimals": `Please use up to ${SHARE_DECIMALS_MAX} decimal places.`,
		/** 0% or above 100% (#314). Draft (§23). */
		"share-range": "Please enter a share above 0% and up to 100%.",
		/**
		 * A deposit's rate above 15.00% (#315, #444): spec #306 gives deposits "0.00% or more"; the
		 * 15.00% cap is the owner's (§24, owner question 4). The field takes no minus sign, so §10.3's
		 * "0.00% or more" error can't show. Draft, naming the range.
		 */
		rate: `Please enter a rate from ${formatBasisPoints(FD_RATE_MIN)} to ${formatBasisPoints(FD_RATE_MAX)} a year.`,
		/** Copy §10.3, "Matures before start". */
		"matures-before": "Please choose a date after the deposit was placed.",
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

/** A rate in hundredths of a sen a unit, as ASNB declares it: "5.75 sen a unit". */
const senAUnit = (hundredths: number) =>
	`${Math.floor(hundredths / 100)}.${String(hundredths % 100).padStart(2, "0")}`;

/** A range's years, "2016 to 2025". */
const yearsSpan = (years: Span) => `${years.from} to ${years.to}`;

/**
 * A projection rounded to RM1,000 (W1, #438), with "about": one that rounds below RM1,000 reads
 * "less than RM 1,000", never "about RM 0" (CR438-1, QA438-1). Draft.
 */
const about = (sen: Sen) =>
	sen < SHOWN_TO
		? `less than ${formatRinggit(SHOWN_TO, { whole: true })}`
		: `about ${formatRinggit(sen, { whole: true })}`;

/** A rounded range: one figure when both ends round alike, never "RM 5,000 to RM 5,000" (CR438-1). */
const aboutRange = (low: Sen, high: Sen) =>
	low === high
		? about(low)
		: low < SHOWN_TO
			? `${about(low)} to ${about(high)}`
			: `about ${formatRinggit(low, { whole: true })} to ${formatRinggit(high, { whole: true })}`;

/** A phrase standing alone in a cell, so it opens with a capital. */
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Inflation to one decimal, "1.8%", as Your map's working showed it until #421 (DOSM publishes one
 * decimal, dosm-cpi-average.md). The arithmetic keeps the basis points (CR316-5).
 */
const inflationShown = (bp: number) =>
	`${(Math.round(bp / 10) / 10).toFixed(1)}%`;

/**
 * Projections on What you own (copy §5, §8, §10.1 to §10.3; #316). The approved strings are word for
 * word; the rest are drafts in the copy's §25. Each entry's figures come from ./projections.ts; each
 * scheme's rate shows on its own entry only, never beside another's (#281, 6).
 */
export const PROJECTION = {
	/**
	 * The table's figure at the retirement age (#525), under a heading that says the age and "in
	 * today's money": a range, since ADR-0003 asks for one. A range whose ends round alike is one
	 * figure, so an empty bank account reads "Less than RM 1,000" (#450). Drafts (#521).
	 */
	range: (low: Sen, high: Sen) => sentence(aboutRange(low, high)),
	/** Past the most a figure shows, with `beyondNote` in the row's notes. Drafts (#525). */
	beyond: `More than ${formatRinggit(PROJECTION_MAX, { whole: true })}`,
	beyondNote: "The projection is past what this page works out.",
	/** What the figure rests on, in the row's notes (#525): a published record, with its `basis`. */
	onRecord: (basis: string) => `Projected on ${basis}`,
	/** The person's own rate. */
	onOwn: (rate: number) =>
		`Projected at your rate of ${formatBasisPoints(rate)} a year`,
	/** A fixed deposit at its own rate, renewed at it once it matures (decision #278, 4). */
	onDeposit: (rate: number) =>
		`Projected at the deposit's rate of ${formatBasisPoints(rate)} a year, renewed at it`,
	/** In place of a figure with no age saved, or it's reached; the note under the table says more (#525). Drafts. */
	needsAge: "Needs your age",
	reached: "Retirement age reached",
	/** What a range rests on, after "on". Drafts (§25), from §13's bases, with the years. */
	basis: (record: RecordName, classB: boolean, years: Span) =>
		record === "epf"
			? `EPF's dividends, ${yearsSpan(years)}`
			: record === "asnb"
				? classB
					? `ASB's distributions and bonuses less ${formatBasisPoints(CLASS_B_ZAKAT_BP)} zakat (Class B), ${yearsSpan(years)}`
					: `ASB's distributions and bonuses, ${yearsSpan(years)}`
				: record === "th"
					? `Tabung Haji's profit distributions, ${yearsSpan(years)}`
					: record === "sspn"
						? `SSPN's dividends, ${yearsSpan(years)}`
						: `commercial banks' average conventional savings rate (BNM), ${yearsSpan(years)}`,
	/** Without a rate (copy §5); a fixed deposit's without its rate is a draft (§25). */
	needsRate: (age: number) => `Add your own rate to see it at ${age}`,
	needsDepositRate: (age: number) =>
		`Add the deposit's rate to see it at ${age}`,
	/**
	 * The scheme's latest declared rate, on its own entry only (copy §5, #281, 6). On a Class B
	 * entry, ASB's says it's before zakat (draft, §25; QA316-3): ASNB declares the full rate.
	 */
	latest: (
		scheme: Scheme,
		rate: number,
		year: number,
		declared: string,
		classB: boolean,
	) =>
		scheme === "asnb"
			? classB
				? `ASB's distribution and bonus for ${year} was ${senAUnit(rate)} sen a unit before zakat (PNB, ${formatDate(declared, "en")})`
				: `ASB's distribution and bonus for ${year} was ${senAUnit(rate)} sen a unit (PNB, ${formatDate(declared, "en")})`
			: scheme === "th"
				? `Tabung Haji's profit distribution for ${year} was ${formatBasisPoints(rate)} (Tabung Haji, ${formatDate(declared, "en")})`
				: `SSPN's dividend for ${year} was ${formatBasisPoints(rate)} (PTPTN, ${formatDate(declared, "en")})`,
	/** A positive rate below inflation (copy §10.3, decision #278, 13). */
	below: (rate: number, inflation: number) =>
		`In today's money this falls, because ${formatBasisPoints(rate)} is below the inflation figure used (${inflationShown(inflation)}).`,
	/** A record whose highest rate is below inflation. Draft (§25). */
	belowRecord: (rate: number, inflation: number) =>
		`In today's money this falls, because even the record's highest rate, ${formatBasisPoints(rate)}, is below the inflation figure used (${inflationShown(inflation)}).`,
	/**
	 * EPF's voluntary amount by any route but i-Topup past EPF's yearly limit: the projection counts
	 * it only up to the limit, in the years before 75 (#445). The entry isn't blocked. Draft.
	 */
	epfYearCap: `In this projection, voluntary contributions are counted only up to EPF's yearly limit of ${formatRinggit(VOLUNTARY_YEAR_LIMIT)}.`,
	/** EPF Konvensional below its legal minimum (copy §10.3, decision #278, 10). */
	epfMinimum:
		"EPF Konvensional savings have a legal minimum dividend of 2.50% a year.",
	/** EPF without a salary saved. Draft (§25). */
	epfNoSalary:
		"Without a salary saved, this leaves out the EPF contributions from your salary.",
	/** EPF with commission in the pay it counts (#568). */
	epfCommission: VARYING.epf,
	/** EPF with i-Invest units entered: they're outside the EPF total, with no rate (#438). Draft. */
	epfInvest: "i\u2060-\u2060Invest units aren't in this projection.",
	/** Under the list (copy §5). */
	uses: (age: number) => `Projections use retirement age ${age}.`,
	/**
	 * After `uses` or `ageReached`: where the retirement age comes from, linked (CR317-8; ADR-0011:
	 * it's never changed for the person). Draft (§27).
	 */
	changeAge: "Change the retirement age on the Simulator",
	/** After it, what "in today's money" means (draft, §25; PM316-1). */
	todaysMoney: (inflation: number) =>
		`Amounts in today's money are what they would buy now, with prices rising ${inflationShown(inflation)} a year.`,
	/** Without an age saved, in its place. Draft (§25). */
	noAge: "Projections need the age saved with your salary.",
	/** The link after it: MEASURES.noSalaryLink's words. */
	noAgeLink: "Add your salary",
	/**
	 * The age has reached or passed the retirement age: Salary's saved one, or, without one, the age
	 * given in EPF's form (CR316-7). Drafts (§25).
	 */
	ageReached: (age: number, retire: number, from: AgeFrom) =>
		from === "salary"
			? `Your age saved on Salary (${age}) has reached or passed the retirement age used (${retire}), so nothing is projected.`
			: `The age given in EPF's form (${age}) has reached or passed the retirement age used (${retire}), so nothing is projected.`,
	/** "How it's worked out" (copy §8's last line, held back by #313, and drafts in §25). */
	working: {
		/** Copy §8. */
		/** Copy §8, changed in #316's review (PM316-3, CR316-8): Tabung Haji has 7 years. */
		projections:
			"Projections are in today's money, using the scheme's own record, up to its last 10 published years, or your own rate.",
		/** Draft (§25): Petawang's average, never called a DOSM figure (source check row 26). */
		inflation: (rate: number, years: Span) =>
			`Today's money takes off inflation of ${inflationShown(rate)} a year: Petawang's average of DOSM's yearly inflation rates from ${yearsSpan(years)}.`,
		/** Draft (§25). */
		range:
			"A record's range runs from its lowest year's rate to its highest's. Past rates don't promise the same in future.",
		/** Draft (§25): the value now is as typed; only the projection grows it (PM316-3). */
		year: (retire: number) =>
			`Today's value is the one you typed. The projection grows it a whole year at a time to ${retire}, rounded to the sen each year. A year's monthly amounts earn half a year's rate.`,
		/** Draft (§25): Class B's range is worked out, not published (CR316-3). */
		classB: `Class B: ASNB hasn't published ASB's rates after zakat, so each year of ASB's declared rates is taken less zakat of ${formatBasisPoints(CLASS_B_ZAKAT_BP)}, as ASNB deducts it.`,
		/** Draft (§25): the bank record is conventional only (CR316-4); Table 2.2's is lower. */
		bank: (years: Span) =>
			`A bank account uses commercial banks' average conventional savings rate. BNM's average savings rate in Islamic banking was lower in every year from ${yearsSpan(years)}.`,
		/** Draft (§25). */
		epf: (retire: number) =>
			`EPF counts all its accounts and your voluntary contribution. With a salary saved, it adds the contributions from it each year under today's rules, with your salary kept at today's buying power and nothing taken out before ${retire}. Your map's EPF figure at 60 counts Akaun Persaraan only, while this page counts every EPF account, so the two differ.`,
		/** Draft (§25): the oldest of the records' days (CR316-9). */
		checked: (day: string) =>
			`The schemes' records were last checked on ${formatDate(day, "en")}.`,
	},
	/** The form (copy §10.1, §10.2, §10.3). */
	form: {
		ownRate: "Your rate a year (optional)",
		/** No public record (copy §10.1). */
		ownRateHelp:
			"Petawang doesn't suggest one. Without it, this isn't projected.",
		/** With a record. Draft (§25): §10.1's "{scheme}'s own last 10 years", with each record's own years. */
		ownRateHelpRecord: (basis: string) => `Leave empty to use ${basis}.`,
		/** Copy §10.1. */
		backToRecord: "Use the published record",
		/** Copy §10.2. */
		classB: "Class B, paid after zakat?",
		classBHelp:
			"Some ASNB accounts receive their distribution after zakat is deducted.",
		/** Drafts (§25). */
		yes: "Yes",
		no: "No",
		/** Copy §10.3, for market items. */
		rateMarket: "Please enter a rate from −50.00% to 50.00% a year.",
		/** Deposits and schemes: §24's draft, the same 15.00% cap as a fixed deposit's (#444). */
		rateScheme: `Please enter a rate from ${formatBasisPoints(0)} to ${formatBasisPoints(FD_RATE_MAX)} a year.`,
	},
} as const;
