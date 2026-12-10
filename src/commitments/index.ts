// Commitments (spec #205 "Calculation module", #218): the kinds of commitment, their two groups,
// and what each line counts a month, with each group's total. Pure: it returns figures and codes
// only, and the screen supplies every word. Money is whole sen throughout.
//
// #218 covers the simple lines: one required amount each. Later tickets add to this module, not
// beside it: take-home, what's left and the shares (#219), DSR and NDI with their signals (#220),
// BNPL every two weeks and yearly insurance (#221), the flat-rate conversion (#222), and counting
// down by the calendar (#223).

// Relative, not `#/breakdown`: the calculation tests (tests/) import this module directly.
import type { Sen } from "../breakdown";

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
 * Each kind's key in a prefilled link (#193, #206): `loan=<kind>:<monthly>`, `card=<owed>`,
 * `bnpl=<monthly>`, `pay=<kind>:<monthly>`. The form's amount field is named by it, so a field's
 * `name` is its link key. The link reader itself is #229.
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

/** The most lines the list holds (spec #205, story 30). */
export const LINES_MAX = 20;

/** The smallest amount a line takes: anything above RM 0.00. */
export const AMOUNT_MIN: Sen = 1;
/** The largest amount a line takes: RM 1,000,000.00 (copy §5.3). */
export const AMOUNT_MAX: Sen = 100_000_000;

/** A card's minimum payment (owner decision on #192, from BNM's worked example): 5% of what's owed… */
export const CARD_MINIMUM_PERCENT = 5;
/** …or RM 50.00, whichever is higher. */
export const CARD_MINIMUM_FLOOR: Sen = 5_000;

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
	/** The person's own name for it, such as "Myvi"; "" for none. */
	name: string;
	/** The month it was entered or last edited, "2026-12": #223 counts from it. */
	enteredIn: string;
}

/** Why an amount can't be saved, or null when it can (copy §5.3). */
export type AmountProblem = "empty" | "zero" | "too-large";

export function amountProblem(amount: Sen | null): AmountProblem | null {
	if (amount === null) return "empty";
	if (amount < AMOUNT_MIN) return "zero";
	if (amount > AMOUNT_MAX) return "too-large";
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

/** What a line counts a month, in sen. */
export function monthlyAmount(line: Pick<Line, "kind" | "amount">): Sen {
	return line.kind === "card" ? cardMinimum(line.amount) : line.amount;
}

/** A line with what it counts a month. */
export interface Counted {
	line: Line;
	monthly: Sen;
}

/** What `commitments` gives: each line counted, in its group, and the totals a month. */
export interface Commitments {
	/** Each group's lines, in the order they were added, with what each counts a month. */
	groups: Record<Group, Counted[]>;
	/** Each group's total a month. */
	totals: Record<Group, Sen>;
	/** Both groups together, a month. */
	total: Sen;
}

/** Each line's monthly amount, the lines in their groups, and each group's total. */
export function commitments(lines: readonly Line[]): Commitments {
	const groups: Record<Group, Counted[]> = { loans: [], payments: [] };
	for (const line of lines)
		groups[GROUP_OF[line.kind]].push({ line, monthly: monthlyAmount(line) });
	const sum = (counted: Counted[]) =>
		counted.reduce((total, { monthly }) => total + monthly, 0);
	const totals = { loans: sum(groups.loans), payments: sum(groups.payments) };
	return { groups, totals, total: totals.loans + totals.payments };
}
