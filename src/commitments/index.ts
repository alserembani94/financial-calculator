// Commitments (spec #205 "Calculation module", #218): the kinds of commitment, their two groups,
// and what each line counts a month, with each group's total. Pure: it returns figures and codes
// only, and the screen supplies every word. Money is whole sen throughout.
//
// #218 covers the simple lines: one required amount each, #219 what's left of take-home after
// them, with each part's share, and #220 DSR and NDI with their signals, against the benchmarks in
// ./sources, and #221 the card's statement month, BNPL every two weeks, yearly insurance and other
// payments, what an other payment is for, and Salary's zakat as one line. Later tickets add to
// this module, not beside it: #222 adds how interest is charged, the loan details and the flat-rate
// conversion, which never changes what a line counts; #223 counts lines with an end down by the
// calendar, leaves them out of the totals once they've ended, and gives the reminders.

// Relative, not `#/breakdown`: the calculation tests (tests/) import this module directly.
import type { Sen } from "../breakdown";
import { BENCHMARKS } from "./sources";

export type { Sen };

/**
 * The two groups (CONTEXT.md): loans and credit, the only ones counted in DSR and NDI, and other
 * monthly payments, which aren't.
 */
export const GROUPS = ["loans", "payments"] as const;
export type Group = (typeof GROUPS)[number];

/** The ten kinds, in the picker's order: loans and credit first, then other monthly payments. */
export const KINDS = [
	"house",
	"car",
	"personal",
	"card",
	"bnpl",
	"ptptn",
	"otherLoan",
	"rent",
	"insurance",
	"otherPayment",
] as const;
export type Kind = (typeof KINDS)[number];

export const isKind = (value: unknown): value is Kind =>
	typeof value === "string" && (KINDS as readonly string[]).includes(value);

/** Each kind's group. */
export const GROUP_OF: Record<Kind, Group> = {
	house: "loans",
	car: "loans",
	personal: "loans",
	card: "loans",
	bnpl: "loans",
	ptptn: "loans",
	otherLoan: "loans",
	rent: "payments",
	insurance: "payments",
	otherPayment: "payments",
};

/** The kinds in a group, in the picker's order. */
export const kindsIn = (group: Group): Kind[] =>
	KINDS.filter((kind) => GROUP_OF[kind] === group);

/**
 * Each kind's key in a prefilled link (#193, #206): `loan=<type>:<monthly>`, `card=<owed>`,
 * `bnpl=<monthly>`, `pay=<type>:<monthly>`. The form's amount field is named by it, so a field's
 * `name` is its link key; the type, for `loan` and `pay`, is the form's kind (`LINK_TYPE`), never
 * a field. The link reader is src/prefill/link.ts (#229).
 */
export const LINK_KEY: Record<Kind, "loan" | "card" | "bnpl" | "pay"> = {
	house: "loan",
	car: "loan",
	personal: "loan",
	card: "card",
	bnpl: "bnpl",
	ptptn: "loan",
	otherLoan: "loan",
	rent: "pay",
	insurance: "pay",
	otherPayment: "pay",
};

/**
 * The type a `loan` or `pay` value starts with in a prefilled link (#193): `loan=car:706.70`. Card
 * and BNPL have keys of their own, and no type.
 */
export const LINK_TYPE: Partial<Record<Kind, string>> = {
	house: "house",
	car: "car",
	personal: "personal",
	ptptn: "ptptn",
	otherLoan: "other",
	rent: "rent",
	insurance: "insurance",
	otherPayment: "other",
};

/** The most lines the list holds (spec #205, story 30). */
export const LINES_MAX = 20;

/** The smallest amount a line takes: anything above RM 0.00. */
export const AMOUNT_MIN: Sen = 1;
/** The largest amount a line takes: RM 1,000,000.00 (copy §5.3). */
export const AMOUNT_MAX: Sen = 100_000_000;
/**
 * The largest amount still owed a loan's details take: RM 10,000,000.00, above a monthly amount's
 * limit, as a house loan can owe more than RM 1,000,000.00 (PM222-3; draft, awaiting Atif). It's
 * never counted, so the limit only keeps what's typed sane.
 */
export const OWED_MAX: Sen = 1_000_000_000;

/** A card's minimum payment (owner decision on #192, from BNM's worked example): 5% of what's owed… */
export const CARD_MINIMUM_PERCENT = 5;
/** …or RM 50.00, whichever is higher. */
export const CARD_MINIMUM_FLOOR: Sen = 5_000;

/** How often a payment is made, for the kinds that ask (copy §5.2). */
export type Often =
	"monthly" | "fortnightly" | "quarterly" | "halfYearly" | "yearly";

/**
 * The months from one payment to the next (#637): what a month counts, and what a year comes to,
 * both follow it, so they can't disagree. Every two weeks isn't a whole number of months.
 */
const MONTHS_APART = {
	monthly: 1,
	quarterly: 3,
	halfYearly: 6,
	yearly: 12,
} as const satisfies Record<Exclude<Often, "fortnightly">, number>;

/** The months between payments; null for every two weeks. A line that doesn't say is monthly. */
export const monthsApart = (often: Often = "monthly"): number | null =>
	often === "fortnightly" ? null : MONTHS_APART[often];

/**
 * The kinds that ask how often, and their choices, the first being the default: BNPL monthly or
 * every two weeks; insurance and other regular payments every month, 3 months, 6 months or year
 * (spec #636). Every other kind is paid monthly.
 */
export const OFTEN_CHOICES: Partial<Record<Kind, readonly Often[]>> = {
	bnpl: ["monthly", "fortnightly"],
	insurance: ["monthly", "quarterly", "halfYearly", "yearly"],
	otherPayment: ["monthly", "quarterly", "halfYearly", "yearly"],
};

/** Whether `kind` can be paid `often`: monthly for every kind, the rest only where it's offered. */
export const oftenFits = (kind: Kind, often: unknown): often is Often =>
	often === "monthly" ||
	((OFTEN_CHOICES[kind] ?? []) as readonly unknown[]).includes(often);

/** Whether a payment made `often` can have a due month (#638): one not made every month. */
export const hasDueMonth = (often: Often | undefined) =>
	(monthsApart(often) ?? 1) > 1;

/** The months a payment made `often` can next be due in, from `month` on: one round of it (#638). */
export function dueMonths(often: Often, month: string): string[] {
	const apart = monthsApart(often) ?? 1;
	return apart === 1
		? []
		: Array.from({ length: apart }, (_, ahead) => addMonths(month, ahead));
}

/**
 * The next month a payment is due, `month` included, or null for none said (#638). It follows from
 * the one saved, whole rounds on once that's gone by, so nothing is saved again as months pass.
 */
export function nextDue(
	{ often, nextDue: saved }: Pick<Line, "often" | "nextDue">,
	month: string,
): string | null {
	if (!saved || !hasDueMonth(often)) return null;
	const apart = monthsApart(often) ?? 1;
	const gone = Math.max(0, monthsBetween(saved, month));
	return addMonths(saved, Math.ceil(gone / apart) * apart);
}

/** What an other regular payment is for (#190, copy §5.2), in the form's order. */
export const PURPOSES = [
	"zakat",
	"childcare",
	"family",
	"utilities",
	"subscriptions",
	"roadTax",
	"property",
	"other",
] as const;
export type Purpose = (typeof PURPOSES)[number];

export const isPurpose = (value: unknown): value is Purpose =>
	typeof value === "string" && (PURPOSES as readonly string[]).includes(value);

/**
 * What a zakat is for (#627, CONTEXT.md "Kind of zakat"), in the form's order. Zakat on an EPF
 * withdrawal and arrears aren't regular payments, so they're entered on Tax relief.
 */
export const ZAKAT_KINDS = [
	"pendapatan",
	"fitrah",
	"savings",
	"gold",
	"shares",
	"digital",
	"business",
	"other",
] as const;
export type ZakatKind = (typeof ZAKAT_KINDS)[number];

export const isZakatKind = (value: unknown): value is ZakatKind =>
	typeof value === "string" &&
	(ZAKAT_KINDS as readonly string[]).includes(value);

/**
 * How a zakat is paid (#626): through the employer, from salary or on Form TP1, so PCB is already
 * lower by it; or by the person, so it can come back when they file.
 */
export const ZAKAT_PAID = ["payroll", "self"] as const;
export type ZakatPaid = (typeof ZAKAT_PAID)[number];

export const isZakatPaid = (value: unknown): value is ZakatPaid =>
	(ZAKAT_PAID as readonly unknown[]).includes(value);

/** Whether a line is zakat: one part of the list's Zakat row, never a row of its own (#625). */
export const isZakat = ({ purpose }: Pick<Line, "purpose">) =>
	purpose === "zakat";

/** A BNPL plan's payments left: from 1 to 60 (copy §5.3). */
export const PAYMENTS_LEFT_MIN = 1;
export const PAYMENTS_LEFT_MAX = 60;

/** Why a BNPL plan's payments left can't be saved, or null when they can (copy §5.3). */
export const paymentsLeftProblem = (n: number | null): "range" | null =>
	n !== null &&
	Number.isSafeInteger(n) &&
	n >= PAYMENTS_LEFT_MIN &&
	n <= PAYMENTS_LEFT_MAX
		? null
		: "range";

/**
 * `count` months, from `month` ("2026-12") back, newest first: the statement months a card's form
 * offers. Calendar arithmetic on the "YYYY-MM" text, so no time zone can move a month.
 */
export function previousMonths(month: string, count: number): string[] {
	return Array.from({ length: count }, (_, back) => addMonths(month, -back));
}

/** A "YYYY-MM" month as a count of months, so months can be added and compared across years. */
const monthIndex = (month: string) => {
	const [year, monthOfYear] = month.split("-").map(Number);
	return year * 12 + monthOfYear - 1;
};

/** `month` ("2026-12") moved by `count` months, back when below zero: "2027-01" for 1. */
export function addMonths(month: string, count: number): string {
	const index = monthIndex(month) + count;
	return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

/** The months from `from` to `to`, by the calendar: 1 from "2026-12" to "2027-01", below zero back. */
export const monthsBetween = (from: string, to: string) =>
	monthIndex(to) - monthIndex(from);

/**
 * How a loan's interest is charged (#222, copy §5.2): on the balance, the rule for new car loans
 * since June 2026, or a flat rate, worked out once on the full amount. The first is the default;
 * the person's choice is kept as made, never switched for them.
 */
export const INTEREST_METHODS = ["balance", "flat"] as const;
export type Interest = (typeof INTEREST_METHODS)[number];

/** The kinds that ask how interest is charged: car and personal loans (#190, #222). */
export const INTEREST_KINDS = [
	"car",
	"personal",
] as const satisfies readonly Kind[];
export type InterestKind = (typeof INTEREST_KINDS)[number];

export const isInterestKind = (kind: Kind): kind is InterestKind =>
	(INTEREST_KINDS as readonly Kind[]).includes(kind);

export const isInterest = (value: unknown): value is Interest =>
	typeof value === "string" &&
	(INTEREST_METHODS as readonly string[]).includes(value);

/**
 * The kinds with "Add loan details (optional)" (#222, copy §5.1): the loans with a fixed
 * instalment. A card has its statement and BNPL its payments left instead (#221).
 */
export const DETAIL_KINDS: readonly Kind[] = [
	"house",
	"car",
	"personal",
	"ptptn",
	"otherLoan",
];

/** Islamic or conventional, in the form's order (copy §5.1). */
export const CONTRACTS = ["islamic", "conventional", "notSure"] as const;
export type Contract = (typeof CONTRACTS)[number];

export const isContract = (value: unknown): value is Contract =>
	typeof value === "string" && (CONTRACTS as readonly string[]).includes(value);

/** Who lends an other loan (#190, copy §5.2), in the form's order. */
export const LENDERS = [
	"cooperative",
	"moneylender",
	"family",
	"other",
] as const;
export type Lender = (typeof LENDERS)[number];

export const isLender = (value: unknown): value is Lender =>
	typeof value === "string" && (LENDERS as readonly string[]).includes(value);

/** A loan's months left, and the months in a flat-rate agreement: from 1 to 420, 35 years (copy §5.3). */
export const MONTHS_MIN = 1;
export const MONTHS_MAX = 420;

/** Why a number of months can't be saved, or null when it can (copy §5.3). */
export const monthsProblem = (n: number | null): "range" | null =>
	n !== null && Number.isSafeInteger(n) && n >= MONTHS_MIN && n <= MONTHS_MAX
		? null
		: "range";

/** A flat rate a year, in hundredths of a percent: from 0.01% to 30% (copy §5.3). */
export const FLAT_RATE_MIN = 1;
export const FLAT_RATE_MAX = 3_000;

/** Why a flat rate can't be saved, or null when it can (copy §5.3). */
export const flatRateProblem = (bp: number | null): "range" | null =>
	bp !== null &&
	Number.isSafeInteger(bp) &&
	bp >= FLAT_RATE_MIN &&
	bp <= FLAT_RATE_MAX
		? null
		: "range";

/**
 * A flat-rate loan's interest, to the sen, halves up: worked out once on the full amount, for the
 * whole loan (copy §5.2). `flatRate` is a year, in hundredths of a percent.
 */
export const flatInterest = (
	principal: Sen,
	flatRate: number,
	months: number,
) => Math.floor((principal * flatRate * months + 60_000) / 120_000);

/** A flat-rate loan's instalment: the amount and its interest, spread evenly, to the sen, halves up. */
export const flatInstalment = (
	principal: Sen,
	flatRate: number,
	months: number,
): Sen =>
	Math.floor(
		(2 * (principal + flatInterest(principal, flatRate, months)) + months) /
			(2 * months),
	);

/**
 * The yearly rate on the balance that a flat rate comes to over `months` (spec #205, "Flat rate"),
 * in hundredths of a percent, halves up: the monthly rate `i` whose annuity instalment on the same
 * amount equals the flat-rate one, times 12, as hire purchase's EIR is stated (BNM's Consumer
 * Guide on the Hire-Purchase (Amendment) Act 2026, cited for how the rate is stated only). It
 * doesn't depend on the amount, which cancels out: the instalment is
 * `(1 + flat × months / 12) / months` of it either way. Solved by halving the interval, which
 * always closes in, so the same inputs give the same answer everywhere.
 *
 * RM 50,000.00 over 7 years at 3.00% flat comes to about 5.57% (the copy's worked example, §5.2,
 * and the #225 guide page, §15; not BNM's).
 */
export function flatToBalanceRate(flatRate: number, months: number): number {
	const share = (1 + (flatRate / 10_000) * (months / 12)) / months;
	// The instalment's share of the amount at monthly rate i: i / (1 − (1 + i)^−months).
	// Never at i = 0: the halving's middle is always above 0.
	const annuity = (i: number) => i / (1 - (1 + i) ** -months);
	let low = 0;
	// A flat rate of at most 30% a year never comes to 10% a month on the balance.
	let high = 0.1;
	for (let step = 0; step < 100; step++) {
		const middle = (low + high) / 2;
		if (annuity(middle) < share) low = middle;
		else high = middle;
	}
	return Math.round(((low + high) / 2) * 12 * 10_000);
}

/**
 * The worked example in "What's the difference?" and the guide page (#225): RM 50,000.00 over 7
 * years at a 3.00% flat rate. Its interest, instalment and rate on the balance come from the
 * functions above, never typed in (copy, notes for the builder).
 */
export const FLAT_EXAMPLE = {
	principal: 5_000_000,
	years: 7,
	flatRate: 300,
} as const;

/** The worked example's figures: RM 10,500.00 of interest, RM 720.24 a month, about 5.57%. */
export function flatExample() {
	const { principal, years, flatRate } = FLAT_EXAMPLE;
	const months = years * 12;
	return {
		...FLAT_EXAMPLE,
		interest: flatInterest(principal, flatRate, months),
		instalment: flatInstalment(principal, flatRate, months),
		onBalance: flatToBalanceRate(flatRate, months),
	};
}

/** One commitment, as entered. */
export interface Line {
	/** Unique in the list, a whole number from 1: it names the line's row and fields. */
	id: number;
	kind: Kind;
	/**
	 * The one required number: what's paid a month, or for a credit card the amount owed on the
	 * latest statement. Whole sen, from `AMOUNT_MIN` to `AMOUNT_MAX`.
	 */
	amount: Sen;
	/** The person's own name for it, such as "Everyday car"; "" for none. */
	name: string;
	/** The month it was entered or last edited, "2026-12": #223 counts from it. */
	enteredIn: string;
	/**
	 * How often `amount` is paid, for the kinds in `OFTEN_CHOICES`; none is monthly, as every
	 * line saved before #221 is.
	 */
	often?: Often;
	/**
	 * A month it's due, "2027-02", for a payment made every 3, 6 or 12 months (#638): the next one when
	 * it was saved. Kept as picked; `nextDue` works out the next one from it. None when it wasn't said.
	 */
	nextDue?: string;
	/** A credit card's statement month, "2026-11" (copy §5.2); none on a card saved before #221. */
	statement?: string;
	/** A BNPL plan's payments left, from 1 to 60; none on a plan saved before #221 or from a link. */
	paymentsLeft?: number;
	/** What an other regular payment is for; none when it wasn't said. */
	purpose?: Purpose;
	/** Which zakat it is (#651); none on a line saved before, until the person chooses. */
	zakatKind?: ZakatKind;
	/** How a zakat is paid (#653); none until it's answered, and never on fitrah. Read by `paidOf`. */
	zakatPaid?: ZakatPaid;
	/**
	 * How a car or personal loan's interest is charged (#222), as the person chose; none on one
	 * saved before #222 or from a link, which the form shows as on the balance.
	 */
	interest?: Interest;
	/** A flat-rate loan's flat rate a year, in hundredths of a percent; only with `interest` flat. */
	flatRate?: number;
	/** The months in a flat-rate loan's agreement, from 1 to 420; only with `interest` flat. */
	agreementMonths?: number;
	/** A loan's months left (#222), from 1 to 420, for `DETAIL_KINDS`: #223 counts down from it. */
	monthsLeft?: number;
	/**
	 * The amount still owed on a loan, for `DETAIL_KINDS`. Never counted: the monthly amount is
	 * (copy §5.1, "You gave the monthly amount, so that's the one counted").
	 */
	owed?: Sen;
	/** Islamic or conventional, for `DETAIL_KINDS`; none when it wasn't said. */
	contract?: Contract;
	/** Who lends an other loan; none when it wasn't said. */
	lender?: Lender;
	/**
	 * The item on What you own this loan paid for (decision #282, 5; commitment-types.md §7a): a
	 * house loan's property, a car or motorbike loan's vehicle, by its id there. Only on
	 * `ASSET_KINDS`; none when it isn't linked. The link is kept on the loan alone: What you own sets
	 * it and takes it off (#314), and removing the loan takes it with it, so the item stays, unlinked.
	 * An id there is never given again (src/site/device-list.ts), so a link to a removed item never
	 * passes to a new one: it reads as no link.
	 */
	assetId?: number;
}

/** The loans that can be linked to what they paid for on What you own (#314): house and car. */
export const ASSET_KINDS = ["house", "car"] as const satisfies readonly Kind[];
export type AssetKind = (typeof ASSET_KINDS)[number];
export const isAssetKind = (kind: Kind): kind is AssetKind =>
	(ASSET_KINDS as readonly Kind[]).includes(kind);

/** Why an amount can't be saved, or null when it can (copy §5.3). */
export type AmountProblem = "empty" | "zero" | "too-large";

export function amountProblem(amount: Sen | null): AmountProblem | null {
	if (amount === null) return "empty";
	if (amount < AMOUNT_MIN) return "zero";
	if (amount > AMOUNT_MAX) return "too-large";
	return null;
}

/** Why an amount still owed can't be saved, or null when it can, once one is given (PM222-3). */
export function owedProblem(owed: Sen): "zero" | "owedTooLarge" | null {
	if (owed < AMOUNT_MIN) return "zero";
	if (owed > OWED_MAX) return "owedTooLarge";
	return null;
}

/**
 * A credit card's minimum payment: 5% of what's owed, to the sen with halves up, or RM 50.00,
 * whichever is higher (spec #205). Never more than what's owed: a balance under RM 50.00 is paid
 * in full.
 */
export function cardMinimum(owed: Sen): Sen {
	const share = Math.floor((owed * CARD_MINIMUM_PERCENT + 50) / 100);
	return Math.min(owed, Math.max(share, CARD_MINIMUM_FLOOR));
}

/** A payment made every two weeks, a month: 26 payments a year over 12 months, halves up. */
export const fortnightlyToMonthly = (amount: Sen): Sen =>
	Math.floor((amount * 26 + 6) / 12);

/** The months `payments` made every two weeks are paid in, this one included: 13 take 6 (#223). */
export const fortnightMonths = (payments: number) =>
	Math.ceil((payments * 6) / 13);

/**
 * A BNPL plan paid every two weeks, a month (#446): the average over a year
 * (`fortnightlyToMonthly`), or, given its payments left, what they come to spread over the months
 * they're paid in, halves up, whichever is lower. So 3 payments of RM 150.00 left, paid in 2
 * months, count RM 225.00 a month, not the year's average of RM 325.00.
 *
 * The spread is the lower whenever there are payments left, so it's returned as it is: the months
 * are ceil(left × 6 ÷ 13), never fewer than left × 6 ÷ 13, so amount × left ÷ months is at most
 * amount × 13 ÷ 6, the exact average, and rounding both halves up keeps that order. 13 left, in 6
 * months, count exactly the average. The test over 1 to 60 payments left holds it there.
 */
export function fortnightlyMonthly(amount: Sen, paymentsLeft?: number): Sen {
	// A plan with none left has nothing to spread: never a division by 0 months.
	if (paymentsLeft === undefined || paymentsLeft < 1)
		return fortnightlyToMonthly(amount);
	const months = fortnightMonths(paymentsLeft);
	return Math.floor((2 * amount * paymentsLeft + months) / (2 * months));
}

/** A payment made every `months` months, a month: its share, to the sen, halves up. */
export const spreadOver = (amount: Sen, months: number): Sen =>
	Math.floor((2 * amount + months) / (2 * months));

/**
 * What a line comes to in a year (#637): its amount times the payments in it, never the month's
 * rounded share × 12. Every two weeks is 26 payments, as in
 * `fortnightlyToMonthly`; a BNPL plan's end isn't counted here.
 */
export const yearAmount = (line: Pick<Line, "amount" | "often">): Sen =>
	line.often === "fortnightly"
		? line.amount * 26
		: line.amount * (12 / MONTHS_APART[line.often ?? "monthly"]);

/**
 * What a line counts a month, in sen. A BNPL plan paid every two weeks counts its payments left
 * over the months they take, when that's lower than the average (`fortnightlyMonthly`, #446).
 */
export function monthlyAmount(
	line: Pick<Line, "kind" | "amount" | "often" | "paymentsLeft">,
): Sen {
	if (line.kind === "card") return cardMinimum(line.amount);
	if (line.often === "fortnightly")
		return fortnightlyMonthly(
			line.amount,
			line.kind === "bnpl" ? line.paymentsLeft : undefined,
		);
	return spreadOver(line.amount, MONTHS_APART[line.often ?? "monthly"]);
}

/**
 * Where a line with an end stands in a month (#223, owner decision on #192): its last month, what's
 * left, and whether it has ended.
 */
export interface Countdown {
	/** The last month it's paid in, "2027-03". */
	lastMonth: string;
	/**
	 * Months left for a loan, or payments left for a BNPL plan, this month included: the figure as
	 * entered in the month it was entered, counted down by the calendar since. 0 once it's ended.
	 */
	left: number;
	/** Past its last month: it stops counting in the totals, and nothing is removed (#192.3). */
	ended: boolean;
}

/**
 * A line's countdown in `month` ("2026-12"), or null for a line with no end: a loan with months
 * left (`DETAIL_KINDS`), or a BNPL plan with payments left, counts down from the month it was
 * entered or last edited (spec #205, "Counting down"). Pure calendar arithmetic on the months:
 * the day of the month and the time zone never move it.
 *
 * What's left includes the month it was entered: 3 months left entered in December 2026 are
 * December, January and February, so the line ends in February 2027 and stops counting from March.
 * A BNPL plan paid every two weeks makes 26 payments a year, so `n` of them take `n × 6 ÷ 13`
 * months, rounded up, and it ends in the month its last one falls in. What's left is counted from
 * the months left, `r`: `r × 13 ÷ 6` payments, rounded down, and never more than entered. That
 * many payments take exactly `r` months again, so saving the line, which dates it to this month
 * with what's left, keeps its last month (#223, CR223-1).
 */
export function countdown(
	line: Pick<
		Line,
		"kind" | "enteredIn" | "monthsLeft" | "paymentsLeft" | "often"
	>,
	month: string,
): Countdown | null {
	const count =
		line.kind === "bnpl"
			? line.paymentsLeft
			: DETAIL_KINDS.includes(line.kind)
				? line.monthsLeft
				: undefined;
	if (count === undefined) return null;
	const fortnightly = line.kind === "bnpl" && line.often === "fortnightly";
	// The months it's paid in, the one entered included: 13 payments every two weeks take 6 months.
	const months = fortnightly ? fortnightMonths(count) : count;
	// Whole months since it was entered; never below 0, so a month ahead of today reads as today.
	const since = Math.max(0, monthsBetween(line.enteredIn, month));
	const ended = since >= months;
	return {
		lastMonth: addMonths(line.enteredIn, months - 1),
		left: ended
			? 0
			: fortnightly
				? Math.min(count, Math.floor(((months - since) * 13) / 6))
				: count - since,
		ended,
	};
}

/**
 * A line as it stands in `month`, for its edit form: months or payments left counted down to it, so
 * saving it again, which dates it to `month`, carries the countdown on. Once it's ended they're
 * left out: "Still paying" asks for them again, and the line counts again with no end until
 * they're given. A line with no end comes back as it is. Never changes `line`.
 */
export function lineAsOf(line: Line, month: string): Line {
	const now = countdown(line, month);
	if (now === null) return line;
	// A copy: `line` is the saved one, and stays as it is.
	const asOf = { ...line };
	const field = line.kind === "bnpl" ? "paymentsLeft" : "monthsLeft";
	if (now.ended) delete asOf[field];
	else asOf[field] = now.left;
	return asOf;
}

/** A line with no end is checked on after this many months (#192.5, copy §6). */
export const STILL_SAME_MONTHS = 6;
/** A card's statement is flagged once it's this many months old (#192.5, copy §6). */
export const STATEMENT_OLD_MONTHS = 2;

/**
 * A gentle note on a line, never advice (#192.5, copy §6): `stillSame` on a line with no end that
 * was entered or last edited `STILL_SAME_MONTHS` or more months ago; `statement` on a card whose
 * statement month is `STATEMENT_OLD_MONTHS` or more months old. A card with a statement month has
 * that note instead of the first, and a line with an end has neither: it counts down instead.
 */
export type Reminder =
	| { kind: "stillSame"; enteredIn: string }
	| { kind: "statement"; statement: string };

/** A line's reminder in `month`, or null for none. */
export function reminder(
	line: Pick<
		Line,
		"kind" | "enteredIn" | "monthsLeft" | "paymentsLeft" | "often" | "statement"
	>,
	month: string,
): Reminder | null {
	if (line.kind === "card" && line.statement !== undefined)
		return monthsBetween(line.statement, month) >= STATEMENT_OLD_MONTHS
			? { kind: "statement", statement: line.statement }
			: null;
	if (countdown(line, month) !== null) return null;
	return monthsBetween(line.enteredIn, month) >= STILL_SAME_MONTHS
		? { kind: "stillSame", enteredIn: line.enteredIn }
		: null;
}

/**
 * Whether the person's own zakat takes the place of Salary's: one is zakat pendapatan, or was saved
 * before kinds (#651), so it may be (#632).
 */
export const replacesSalary = (lines: readonly Line[]) =>
	lines.some(
		(line) =>
			isZakat(line) && (line.zakatKind ?? "pendapatan") === "pendapatan",
	);

/**
 * How a zakat is paid, if that's known (#626). Fitrah isn't asked: the person always pays it
 * themselves.
 */
export const paidOf = (line: Line): ZakatPaid | null =>
	line.zakatKind === "fitrah" ? "self" : (line.zakatPaid ?? null);

/** One zakat a person pays: a line's, or Salary's zakat pendapatan, which isn't a line. */
export interface Zakat {
	/** Its line; null for Salary's. */
	line: Line | null;
	/** How it's paid; null until it's answered. */
	paid: ZakatPaid | null;
	/** What it comes to a month while it's paid. */
	monthly: Sen;
	/** Salary's zakat paid once a year (#657): the year's amount, and a month it's due, if said. */
	yearly?: { amount: Sen; nextDue?: string };
}

/**
 * How Salary's zakat is paid: the answer alone while it's every month, or once a year with a month
 * it's due (#657). Only zakat the person pays can be yearly: an employer takes it from each pay.
 */
export type SalaryPaid = ZakatPaid | YearlyPaid;
export interface YearlyPaid {
	paid: "self";
	often: "yearly";
	/** As a line's `nextDue`. */
	nextDue?: string;
}

/** Who pays, whichever way that was kept; null until it's answered. */
export const whoPays = (paid: SalaryPaid | null): ZakatPaid | null =>
	paid !== null && typeof paid === "object" ? paid.paid : paid;

/**
 * The zakat that counts, the one rule for every page (#650): Commitments, Salary's card, Your map,
 * What you own and Tax relief. Every line that is zakat counts. Salary's zakat pendapatan counts
 * first, beside them, when its option is on, something is due (not RM 0, under the nisab) and none
 * of them replaces it (`replacesSalary`).
 */
export function eachZakat(
	lines: readonly Line[],
	salaryZakat: Sen | null,
	salaryPaid: SalaryPaid | null = null,
	/** Salary's zakat for the year, as Salary shows it: what's paid when it's once a year (#657). */
	salaryYear: Sen | null = null,
): Zakat[] {
	const own = lines.filter(isZakat).map((line) => ({
		line,
		paid: paidOf(line),
		monthly: monthlyAmount(line),
	}));
	return salaryZakat && !replacesSalary(lines)
		? [
				{
					line: null,
					paid: whoPays(salaryPaid),
					monthly: salaryZakat,
					...(salaryPaid !== null &&
						typeof salaryPaid === "object" && {
							yearly: {
								amount: salaryYear ?? salaryZakat * 12,
								nextDue: salaryPaid.nextDue,
							},
						}),
				},
				...own,
			]
		: own;
}

/** A zakat payment that isn't monthly, in the month it's next due (#657). */
export interface ZakatDue extends Zakat {
	/** What's paid that month: all of it, not a month's share. */
	amount: Sen;
	/** "2027-02". */
	due: string;
}

/** The zakat due next, `month` included: each one due in the earliest month, or none (#657). */
export function zakatDue(zakat: readonly Zakat[], month: string): ZakatDue[] {
	const all = zakat.flatMap((each) => {
		const { line, yearly } = each;
		const due = line
			? nextDue(line, month)
			: nextDue({ often: "yearly", nextDue: yearly?.nextDue }, month);
		const amount = line?.amount ?? yearly?.amount;
		return due !== null && amount !== undefined
			? [{ ...each, amount, due }]
			: [];
	});
	// "2027-02" sorts as text in the calendar's order.
	const first = all.map(({ due }) => due).sort()[0];
	return all.filter(({ due }) => due === first);
}

/** What a month's zakat comes to in Commitments (#630), and why it can be less than is paid. */
export interface ZakatMonth {
	/** What counts a month. */
	counted: Sen;
	/** The rest: lower PCB already covers it. */
	covered: Sen;
}

/**
 * What a month counts (#630): zakat the person pays, zakat not answered yet, and zakat through the
 * employer above PCB. Take-home has all of PCB taken off, and PCB is lower by that zakat, so up to
 * PCB it's already paid for. Every kind through the employer is added up first, as they share one
 * PCB. `pcb` is the one in the take-home, never the lower one Form TP1's reliefs give; null without
 * a salary, when what it covers isn't known and all of it counts.
 */
export function zakatMonth(
	zakat: readonly Zakat[],
	pcb: Sen | null,
): ZakatMonth {
	const sum = (some: readonly Zakat[]) =>
		some.reduce((total, { monthly }) => total + monthly, 0);
	const covered = Math.min(
		sum(zakat.filter(({ paid }) => paid === "payroll")),
		pcb ?? 0,
	);
	return { counted: sum(zakat) - covered, covered };
}

/**
 * A year's figure in each month, January first: December takes what the months leave, so RM1,000 a
 * year is RM83.33 a month and RM83.37 in December, never RM999.96 (#452).
 */
export function acrossYear(year: Sen): Sen[] {
	const monthly = spreadOver(year, 12);
	return Array.from({ length: 12 }, (_, month) =>
		month < 11 ? monthly : year - monthly * 11,
	);
}

/** A zakat with its year. */
export interface ZakatInYear extends Zakat {
	/** What's paid in each month of the year, January first: 0 once a line has ended. */
	byMonth: readonly Sen[];
	/** The months together. */
	year: Sen;
}

/**
 * Each zakat's months of `year`. A line counts a month's figure in each month it hasn't ended in
 * (`countdown`, the same rule as the totals). One paid every 3, 6 or 12 months, all year, counts
 * what it comes to in the year (#637, `acrossYear`), as Salary's does when it's paid once a year.
 */
export const zakatInYear = (
	zakat: readonly Zakat[],
	year: number,
): ZakatInYear[] =>
	zakat.map((each) => {
		const { line, monthly, yearly } = each;
		const ended = (month: number) =>
			line !== null &&
			(countdown(line, addMonths(`${year}-01`, month))?.ended ?? false);
		const whole = yearly
			? yearly.amount
			: line && hasDueMonth(line.often) && !ended(11)
				? yearAmount(line)
				: null;
		const byMonth =
			whole !== null
				? acrossYear(whole)
				: Array.from({ length: 12 }, (_, month) =>
						ended(month) ? 0 : monthly,
					);
		return { ...each, byMonth, year: byMonth.reduce((a, b) => a + b, 0) };
	});

/** A line with what it counts a month, where it stands in the month, and its reminder. */
export interface Counted {
	line: Line;
	/** What it counts a month while it counts; an ended line's is shown, but not in the totals. */
	monthly: Sen;
	/** Its countdown (#223), or null for a line with no end, or with no month given. */
	countdown: Countdown | null;
	/**
	 * Past its last month: left out of every total, the hero's and DSR's and NDI's too. The same as
	 * `countdown?.ended`, kept here so a line with no countdown reads as counting without a check.
	 */
	ended: boolean;
	/** Its reminder, or null for none, or with no month given. */
	reminder: Reminder | null;
	/** The next month it's due (`nextDue`, #638), or null for none said, or with no month given. */
	due: string | null;
}

/**
 * The three parts the hero splits take-home into (#219, copy §3): loans and credit, other monthly
 * payments, and what's left after these, in the bar's and the legend's order.
 */
export const PARTS = ["loans", "payments", "left"] as const;
export type Part = (typeof PARTS)[number];

/**
 * What's left of take-home after every commitment, a month (CONTEXT.md "Left after commitments").
 * It's arithmetic, so it has no signal.
 */
export interface LeftAfter {
	/** The take-home it's worked out from, a month. */
	takeHome: Sen;
	/** Each part a month: `left` is take-home less both groups, below zero when they're more. */
	amounts: Record<Part, Sen>;
	/**
	 * How much the commitments are above take-home, a month; 0 when they aren't (copy §3), or when
	 * there are none and only the deductions put take-home below zero.
	 */
	over: Sen;
	/**
	 * Each part as a share of take-home, in hundredths of a percent (4951 is 49.51%), each rounded
	 * on its own, halves away from zero. So the three may add up to a hundredth either side of
	 * 100.00%. Above take-home, loans and credit or other payments can pass 100.00%, and left's is
	 * below zero. Null when take-home isn't above zero: there's nothing to be a share of.
	 */
	shares: Record<Part, number> | null;
}

/** What `commitments` gives: each line counted, in its group, and the totals a month. */
export interface Commitments {
	/** Each group's lines, in the order they were added, with what each counts a month. */
	groups: Record<Group, Counted[]>;
	/**
	 * The list's one Zakat row (#625), under other monthly payments: each zakat that counts
	 * (`eachZakat`), what they count a month and what lower PCB covers (`zakatMonth`), and the next
	 * due (`zakatDue`, none without a month given). Null with none. The lines among them are in
	 * `groups.payments` too.
	 */
	zakat: ({ each: Zakat[]; due: ZakatDue[] } & ZakatMonth) | null;
	/** Each group's total a month; other monthly payments' includes the zakat that counts. */
	totals: Record<Group, Sen>;
	/** Both groups together, a month. */
	total: Sen;
	/** What's left of take-home after them, and the shares; null with no take-home (no salary). */
	leftAfter: LeftAfter | null;
	/** DSR and NDI with their signals (#220); null with no take-home, or one not above zero. */
	measures: Measures | null;
}

/**
 * `part` as a share of `whole` in hundredths of a percent, rounded halves away from zero, in
 * whole-number maths so no float drifts a share across a rounding line. 0 when `whole` isn't above
 * zero: there's nothing to be a share of.
 */
export function basisPoints(part: Sen, whole: Sen): number {
	if (whole <= 0) return 0;
	const size = Math.floor((Math.abs(part) * 20_000 + whole) / (2 * whole));
	return part < 0 && size > 0 ? -size : size;
}

/**
 * Each line's monthly amount, the lines in their groups, each group's total, and, given a
 * take-home a month, what's left after them with each part's share (#219). Given Salary's zakat a
 * month (#221), it's counted with other monthly payments as `eachZakat` says, and with PCB a month,
 * only the zakat that PCB doesn't cover (`zakatMonth`).
 * Given this month, "2026-12" (#223), each line with an end counts down to it (a BNPL plan paid
 * every two weeks counts the payments left this month, #446), a line past its
 * last month is left out of every total, and each line gets its reminder; with none, every line
 * counts, as entered.
 */
export function commitments(
	lines: readonly Line[],
	takeHome: Sen | null = null,
	salaryZakat: Sen | null = null,
	month: string | null = null,
	salaryPaid: SalaryPaid | null = null,
	pcb: Sen | null = null,
	salaryZakatYear: Sen | null = null,
): Commitments {
	const groups: Record<Group, Counted[]> = { loans: [], payments: [] };
	for (const line of lines) {
		const now = month === null ? null : countdown(line, month);
		groups[GROUP_OF[line.kind]].push({
			line,
			// A BNPL plan's payments left as they stand this month (#446); an ended line as entered.
			monthly: monthlyAmount(
				month !== null && now !== null && !now.ended
					? lineAsOf(line, month)
					: line,
			),
			countdown: now,
			ended: now?.ended ?? false,
			reminder: month === null ? null : reminder(line, month),
			due: month === null ? null : nextDue(line, month),
		});
	}
	const sum = (counted: Counted[]) =>
		counted.reduce(
			(total, { monthly, ended }) => (ended ? total : total + monthly),
			0,
		);
	const each = eachZakat(lines, salaryZakat, salaryPaid, salaryZakatYear);
	const zakat = zakatMonth(each, pcb);
	const totals = {
		loans: sum(groups.loans),
		payments:
			sum(groups.payments.filter(({ line }) => !isZakat(line))) + zakat.counted,
	};
	const total = totals.loans + totals.payments;
	return {
		groups,
		zakat:
			each.length > 0
				? { each, due: month === null ? [] : zakatDue(each, month), ...zakat }
				: null,
		totals,
		total,
		leftAfter: takeHome === null ? null : leftAfter(totals, takeHome),
		measures: takeHome === null ? null : measures(totals.loans, takeHome),
	};
}

function leftAfter(totals: Record<Group, Sen>, takeHome: Sen): LeftAfter {
	const left = takeHome - totals.loans - totals.payments;
	const amounts = { ...totals, left };
	return {
		takeHome,
		amounts,
		over: totals.loans + totals.payments > 0 ? Math.max(0, -left) : 0,
		shares:
			takeHome > 0
				? {
						loans: basisPoints(amounts.loans, takeHome),
						payments: basisPoints(amounts.payments, takeHome),
						left: basisPoints(amounts.left, takeHome),
					}
				: null,
	};
}

/**
 * Which side of BNM's 60% high-DSR line a DSR is on (spec #205, copy §8). "above" is the side BNM
 * marks for care.
 */
export type DsrSide = "above" | "below";

/**
 * Where NDI sits (#195, copy §9): `concern` when it's under RM 1,000 and DSR is above 60%, the
 * pair BNM's analysis flags; `neutral` when only NDI is under RM 1,000, which BNM didn't look at
 * alone; `clear` otherwise, outside the group BNM's analysis flags.
 */
export type NdiSide = "concern" | "neutral" | "clear";

/**
 * BNM's two measures (CONTEXT.md), both on take-home, the net income BNM and PIDM use (#195). Only
 * loans and credit count; other monthly payments don't.
 */
export interface Measures {
	/** Loans and credit a month. */
	loans: Sen;
	/** Take-home a month, above zero. */
	takeHome: Sen;
	/**
	 * DSR, loans and credit ÷ take-home, in hundredths of a percent (2706 is 27.06%), halves away
	 * from zero, as the hero's shares are; and its side. Null with no loans and credit: there's no
	 * DSR to show (copy §8, "Add a loan or card to see your DSR").
	 */
	dsr: { basisPoints: number; side: DsrSide } | null;
	/**
	 * NDI, take-home less loans and credit, below zero when they're more; and its side. Null with no
	 * loans and credit, as DSR.
	 */
	ndi: { sen: Sen; side: NdiSide } | null;
}

/**
 * DSR and NDI, and each one's signal (spec #205), from loans and credit and take-home a month.
 * Null when take-home isn't above zero, as with a salary of RM0: there's nothing to divide by.
 *
 * DSR's side is read from the DSR as shown, to the hundredth of a percent: one that rounds to
 * 60.00% is not above 60%, so the signal never contradicts the figure beside it. NDI's RM 1,000 is
 * to the sen: RM 1,000.00 exactly isn't under it.
 */
export function measures(loans: Sen, takeHome: Sen): Measures | null {
	if (takeHome <= 0) return null;
	if (loans <= 0) return { loans, takeHome, dsr: null, ndi: null };
	const dsr = basisPoints(loans, takeHome);
	const above = dsr > BENCHMARKS.dsrHigh.basisPoints;
	const ndi = takeHome - loans;
	const under = ndi < BENCHMARKS.ndiLow.sen;
	return {
		loans,
		takeHome,
		dsr: { basisPoints: dsr, side: above ? "above" : "below" },
		ndi: {
			sen: ndi,
			side: under ? (above ? "concern" : "neutral") : "clear",
		},
	};
}

/**
 * Where a kind of loan stands with CCRIS (#226, copy §7; source check rows 9, 10, 14 and 15): set
 * by the kind alone, never by anything about the person's own record, which Petawang never sees.
 * House, car, personal, card and PTPTN loans are the kind that lenders taking part report; buy now,
 * pay later may not be (bank plans are, other providers may report elsewhere); another loan depends
 * on who lends it. Other monthly payments aren't loans, so they have no tag.
 */
export const CCRIS_TAGS = ["shows", "mayNot", "depends"] as const;
export type CcrisTag = (typeof CCRIS_TAGS)[number];

export const CCRIS_TAG_OF: Record<Kind, CcrisTag | null> = {
	house: "shows",
	car: "shows",
	personal: "shows",
	card: "shows",
	bnpl: "mayNot",
	ptptn: "shows",
	otherLoan: "depends",
	rent: null,
	insurance: null,
	otherPayment: null,
};

/** The laptop card's groups (#226, copy §7), in its order: the three tags, then not part of CCRIS. */
export const CCRIS_GROUPS = [...CCRIS_TAGS, "notPart"] as const;
export type CcrisGroup = (typeof CCRIS_GROUPS)[number];

/**
 * The person's own lines by where their kind stands with CCRIS (#226): the phone's summary line
 * counts `kinds` of `loans`, and the laptop card lists `groups`. Only lines still counting: an
 * ended line isn't one of the person's loans any more, as it isn't in the totals (#223). Salary's
 * zakat isn't a line, so the screen adds it to "not part" itself.
 */
export interface CcrisKinds {
	/** Loans and credit of a kind that shows in CCRIS. */
	kinds: number;
	/** Every loan and credit line. */
	loans: number;
	groups: Record<CcrisGroup, Line[]>;
}

export function ccrisKinds(counted: readonly Counted[]): CcrisKinds {
	const groups: Record<CcrisGroup, Line[]> = {
		shows: [],
		mayNot: [],
		depends: [],
		notPart: [],
	};
	for (const { line, ended } of counted)
		if (!ended) groups[CCRIS_TAG_OF[line.kind] ?? "notPart"].push(line);
	return {
		kinds: groups.shows.length,
		loans: groups.shows.length + groups.mayNot.length + groups.depends.length,
		groups,
	};
}

/**
 * The answer to "Have you guaranteed a loan for someone else?" (#226, spec #205 story 57): stored
 * as yes or no only, never whose loan or how much; unanswered until the person answers.
 */
export const GUARANTOR_ANSWERS = ["yes", "no"] as const;
export type Guarantor = (typeof GUARANTOR_ANSWERS)[number];

export const isGuarantor = (value: unknown): value is Guarantor =>
	value === "yes" || value === "no";
