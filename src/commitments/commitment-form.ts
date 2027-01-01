// What a kind's form on Commitments holds, checks and saves (#498), with no React:
// ./CommitmentForm.tsx lays it out and moves focus. A new kind's field needs its value in
// `CommitmentTyped`, its check in `commitmentProblems` and its saved form in `commitmentEntry`.

import type { Sen } from "#/design-system";
import { cleanName } from "#/site/device-list";
import {
	type AmountProblem,
	amountProblem,
	type Contract,
	DETAIL_KINDS,
	dueMonths,
	flatRateProblem,
	flatToBalanceRate,
	type Interest,
	isInterestKind,
	type Kind,
	type Lender,
	type Line,
	monthlyAmount,
	monthsProblem,
	nextDue,
	OFTEN_CHOICES,
	type Often,
	owedProblem,
	type Purpose,
	paymentsLeftProblem,
	previousMonths,
} from "./index";

/** What the form hands back on Save: the details its kind asks for, and no others. */
export type CommitmentEntry = Omit<Line, "id" | "kind" | "enteredIn">;

/** Everything the form's fields hold. A field the kind doesn't show keeps its starting value. */
export interface CommitmentTyped {
	amount: Sen | null;
	name: string;
	often: Often;
	/** The next month it's due, as last picked (#638): `duePicked` says whether it counts. */
	nextDue: string | null;
	/** A credit card's statement month. */
	statement: string;
	/** A BNPL plan's payments left. */
	paymentsLeft: number | null;
	purpose: Purpose | null;
	/** How interest is charged (#222): on the balance unless the person chose otherwise. */
	interest: Interest;
	flatRate: number | null;
	agreementMonths: number | null;
	/** The loan details (#222). */
	monthsLeft: number | null;
	owed: Sen | null;
	contract: Contract | null;
	lender: Lender | null;
}

/** What the fields hold as the form opens: the line's, or the defaults while adding. */
export const openingTyped = (
	line: Line | undefined,
	/** This month: a new card's statement, and where a due month is counted from. */
	month: string,
): CommitmentTyped => ({
	amount: line?.amount ?? null,
	name: line?.name ?? "",
	often: line?.often ?? "monthly",
	nextDue: line ? nextDue(line, month) : null,
	statement: line?.statement ?? month,
	paymentsLeft: line?.paymentsLeft ?? null,
	purpose: line?.purpose ?? null,
	interest: line?.interest ?? "balance",
	flatRate: line?.flatRate ?? null,
	agreementMonths: line?.agreementMonths ?? null,
	monthsLeft: line?.monthsLeft ?? null,
	owed: line?.owed ?? null,
	contract: line?.contract ?? null,
	lender: line?.lender ?? null,
});

/** How many months back a card's statement month goes, this one included. */
const STATEMENT_MONTHS = 12;

/** The months a statement can be from: the last year's, and an older one already saved. */
export function statementMonths(now: string, saved?: string): string[] {
	const recent = previousMonths(now, STATEMENT_MONTHS);
	return saved && !recent.includes(saved) ? [...recent, saved] : recent;
}

/** Whether a line has any of the loan details, which then start open. */
export const hasLoanDetails = (line: Line | undefined) =>
	line?.monthsLeft !== undefined ||
	line?.owed !== undefined ||
	line?.contract !== undefined ||
	line?.lender !== undefined;

/** Whether the kind asks for the loan details (#222). */
export const asksDetails = (kind: Kind) => DETAIL_KINDS.includes(kind);

const isFlat = (kind: Kind, { interest }: CommitmentTyped) =>
	isInterestKind(kind) && interest === "flat";

/** The fields a save can stop at, in the form's order: the first that's wrong takes focus. */
const FIELD_ORDER = [
	"amount",
	"paymentsLeft",
	"flatRate",
	"agreementMonths",
	"monthsLeft",
	"owed",
] as const;
export type CommitmentField = (typeof FIELD_ORDER)[number];

/** What's wrong with each field, null for nothing. A field the kind doesn't show is never wrong. */
export interface CommitmentProblems {
	amount: AmountProblem | null;
	paymentsLeft: "range" | null;
	flatRate: "range" | null;
	agreementMonths: "range" | null;
	/** "over-agreement": what's left of an agreement can't be more than the whole of it (#437). */
	monthsLeft: "range" | "over-agreement" | null;
	owed: ReturnType<typeof owedProblem>;
}

export function commitmentProblems(
	kind: Kind,
	typed: CommitmentTyped,
): CommitmentProblems {
	const { flatRate, agreementMonths, monthsLeft, owed } = typed;
	const flat = isFlat(kind, typed);
	const details = asksDetails(kind);
	// The optional numbers are checked only once given.
	const termProblem =
		flat && agreementMonths !== null ? monthsProblem(agreementMonths) : null;
	const leftProblem =
		details && monthsLeft !== null ? monthsProblem(monthsLeft) : null;
	const overAgreement =
		flat &&
		termProblem === null &&
		monthsLeft !== null &&
		agreementMonths !== null &&
		monthsLeft > agreementMonths;
	return {
		amount: amountProblem(typed.amount),
		paymentsLeft:
			kind === "bnpl" ? paymentsLeftProblem(typed.paymentsLeft) : null,
		flatRate: flat && flatRate !== null ? flatRateProblem(flatRate) : null,
		agreementMonths: termProblem,
		monthsLeft: leftProblem ?? (overAgreement ? "over-agreement" : null),
		owed: details && owed !== null ? owedProblem(owed) : null,
	};
}

/** The first field that's wrong, in the form's order; undefined when it can be saved. */
export const firstWrong = (
	problems: CommitmentProblems,
): CommitmentField | undefined =>
	FIELD_ORDER.find((field) => problems[field] !== null);

/**
 * The due month picked, while how often it's paid still offers it (#638); null for none. Trying
 * another how often and coming back brings it back, as an arrow key on the choices does both.
 */
export const duePicked = (
	{ often, nextDue }: Pick<CommitmentTyped, "often" | "nextDue">,
	month: string,
): string | null =>
	nextDue !== null && dueMonths(often, month).includes(nextDue)
		? nextDue
		: null;

/** The line the form saves: its kind's own details, those that were given, and no other kind's. */
export function commitmentEntry(
	kind: Kind,
	typed: CommitmentTyped,
	/** This month, the one the form opened in. */
	month: string,
): CommitmentEntry | null {
	const { amount, often, statement, paymentsLeft, purpose, interest } = typed;
	if (amount === null) return null;
	const due = duePicked(typed, month);
	return {
		amount,
		name: cleanName(typed.name),
		...(OFTEN_CHOICES[kind] && { often }),
		...(due && { nextDue: due }),
		...(kind === "card" && { statement }),
		...(kind === "bnpl" && paymentsLeft !== null && { paymentsLeft }),
		...(kind === "otherPayment" && purpose && { purpose }),
		...(isInterestKind(kind) && { interest }),
		...(isFlat(kind, typed) && flatRateFields(typed)),
		...(asksDetails(kind) && detailFields(typed)),
		...(kind === "otherLoan" && typed.lender && { lender: typed.lender }),
	};
}

const flatRateFields = ({ flatRate, agreementMonths }: CommitmentTyped) => ({
	...(flatRate !== null && { flatRate }),
	...(agreementMonths !== null && { agreementMonths }),
});

const detailFields = ({ monthsLeft, owed, contract }: CommitmentTyped) => ({
	...(monthsLeft !== null && { monthsLeft }),
	...(owed !== null && { owed }),
	...(contract && { contract }),
});

/**
 * What a payment that isn't monthly counts a month, as it's typed: a BNPL plan's with its payments
 * left, once they can be saved (#446). Null while it's monthly or the amount can't be saved.
 */
export function countedMonthly(
	kind: Kind,
	{ amount, often, paymentsLeft }: CommitmentTyped,
	problems: CommitmentProblems,
): Sen | null {
	if (often === "monthly" || amount === null || problems.amount !== null)
		return null;
	return monthlyAmount({
		kind,
		amount,
		often,
		paymentsLeft:
			problems.paymentsLeft === null ? (paymentsLeft ?? undefined) : undefined,
	});
}

/**
 * About how much a flat rate is a year on the balance, once the rate and its months can be saved;
 * "months-needed" for a rate with no months yet (#453).
 */
export function flatOnBalance(
	kind: Kind,
	typed: CommitmentTyped,
	problems: CommitmentProblems,
): number | "months-needed" | null {
	const { flatRate, agreementMonths } = typed;
	if (!isFlat(kind, typed) || flatRate === null || problems.flatRate !== null)
		return null;
	if (agreementMonths === null) return "months-needed";
	return problems.agreementMonths === null
		? flatToBalanceRate(flatRate, agreementMonths)
		: null;
}

/**
 * More owed than the monthly amount pays in the months left (#437), each figure only once it can be
 * saved. For a note, never a block: a balloon, step-up or interest-only loan can show this.
 */
export function owedOverPayments(
	kind: Kind,
	{ amount, often, monthsLeft, owed }: CommitmentTyped,
	problems: CommitmentProblems,
): { monthly: Sen; monthsLeft: number; owed: Sen } | null {
	if (!asksDetails(kind) || amount === null || problems.amount !== null)
		return null;
	if (owed === null || problems.owed !== null) return null;
	// Months left over the agreement's still count here: the number itself can be saved.
	if (monthsLeft === null || problems.monthsLeft === "range") return null;
	const monthly = monthlyAmount({ kind, amount, often });
	return owed > monthly * monthsLeft ? { monthly, monthsLeft, owed } : null;
}
