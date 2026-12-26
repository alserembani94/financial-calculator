// What the forms for an allowance in part of the year (#581), and for pay in one month (#582), hold,
// check and save, with no React: OtherForms.tsx lays them out.

import type { AllowanceKind, Details, Sen } from "#/breakdown";
import {
	type OtherPayTyped,
	openingTyped,
	otherPayProblem,
	withPay,
} from "#/salary/other-pay-form";
import type { Allowance, Month, OneMonthPay, Today } from "./changes";
import {
	CHANGES_MAX,
	changesFrom,
	clash,
	type Entry,
	isSalaryEntry,
	isStartOf,
	mostOnce,
	SALARY_CHANGES_MAX,
} from "./storage";

export type OnceKind = OneMonthPay["kind"];

/** The kinds of change in the picker's order: salaries and none, then a bonus, allowances, and the rest. */
export const KINDS = [
	"earlier",
	"later",
	"unpaid",
	"bonus",
	"part",
	"start",
	"overtime",
	"commission",
] as const;
export type Kind = (typeof KINDS)[number];

export const kindOf = (entry: Entry): Kind =>
	entry.type === "once" ? entry.kind : entry.type;

/** Salary's allowances that have no first month here yet, but for the entry being edited. */
export const canStart = (
	{ otherPay }: Pick<Details, "otherPay">,
	others: readonly Entry[],
) =>
	otherPay.filter(
		(pay): pay is Allowance =>
			"epf" in pay &&
			!others.some((other) => other.type === "start" && isStartOf(other, pay)),
	);

/** Whether nothing more can be added. `unread` ones count: they're kept, unseen. */
export const isFull = (entries: readonly Entry[], unread: number) =>
	entries.length + unread >= CHANGES_MAX;

export const salariesFull = (entries: readonly Entry[]) =>
	entries.filter(isSalaryEntry).length >= SALARY_CHANGES_MAX;

/** The kinds that can still be added. */
export const kindsLeft = (
	entries: readonly Entry[],
	unread: number,
	today: Today,
): Kind[] =>
	isFull(entries, unread)
		? []
		: KINDS.filter((kind) => {
				if (kind === "earlier" || kind === "later")
					return !salariesFull(entries);
				// Without pay in any month, there's nothing for the others to change (#596).
				if (!hasPay(entries, today) && !salariesFull(entries)) return false;
				return kind !== "start" || canStart(today, entries).length > 0;
			});

export interface PartTyped extends OtherPayTyped {
	from: Month | null;
	to: Month | null;
}

export const openingPart = (
	kind: AllowanceKind,
	entry?: Extract<Entry, { type: "part" }>,
): PartTyped => ({
	...openingTyped(kind, entry?.item),
	from: entry?.from ?? null,
	to: entry?.to ?? null,
});

export type MonthsProblem = "empty" | "backwards" | "wholeYear";

/** Why the last of some months can't be saved, or null. They can't be all twelve. */
export function monthsProblem({
	from,
	to,
}: FirstAndLast): MonthsProblem | null {
	if (to === null) return "empty";
	if (from === null) return null;
	if (to < from) return "backwards";
	return to - from === 11 ? "wholeYear" : null;
}

export function partFromTyped(
	kind: AllowanceKind,
	typed: PartTyped,
	id: number,
): Entry | null {
	const { from, to } = typed;
	if (
		otherPayProblem(typed.amount) ||
		from === null ||
		to === null ||
		monthsProblem(typed)
	)
		return null;
	const [item] = withPay([], kind, typed);
	return "epf" in item ? { type: "part", id, item, from, to } : null;
}

/** Two kinds of change that ask for a first and a last month. */
export type FirstAndLast = Pick<PartTyped, "from" | "to">;

export type UnpaidProblem =
	| MonthsProblem
	| "taken"
	/** They're a salary of RM0's, so they have no pay already (#596). */
	| "noPay";

/** Why the last month without pay can't be saved with the others, or null (#593). */
export function unpaidProblem(
	{ from, to }: FirstAndLast,
	others: readonly Entry[],
	today: Today,
): UnpaidProblem | null {
	const wrong = monthsProblem({ from, to });
	if (wrong || from === null || to === null) return wrong;
	const gap: Entry = { type: "unpaid", id: 0, from, to };
	if (others.some((other) => clash(gap, other))) return "taken";
	const months = Array.from({ length: to - from + 1 }, (_, i) => from + i);
	if (months.some((month) => isUnpaid(month, others, today))) return "noPay";
	return hasPay([...others, gap], today) ? null : "wholeYear";
}

export function unpaidFromTyped(
	typed: FirstAndLast,
	others: readonly Entry[],
	id: number,
	today: Today,
): Entry | null {
	const { from, to } = typed;
	return from === null || to === null || unpaidProblem(typed, others, today)
		? null
		: { type: "unpaid", id, from, to };
}

export type OnceProblem = "empty" | "zero" | "tooLarge" | "bonusTooLarge";

/** Why the month's amount can't be saved, or null. Overtime and commission can be RM0: none came. */
export function onceProblem(
	kind: OnceKind,
	amount: Sen | null,
): OnceProblem | null {
	if (amount === null) return "empty";
	if (amount < 0 || (kind === "bonus" && amount === 0)) return "zero";
	if (amount <= mostOnce(kind)) return null;
	return kind === "bonus" ? "bonusTooLarge" : "tooLarge";
}

export type OnceMonthProblem = "empty" | "taken" | "unpaid";

/** Why the month can't be saved with the other changes, or null. */
export function onceMonthProblem(
	kind: OnceKind,
	month: Month | null,
	others: readonly Entry[],
	today: Today,
): OnceMonthProblem | null {
	if (month === null) return "empty";
	if (isUnpaid(month, others, today)) return "unpaid";
	return kind !== "bonus" &&
		others.some(
			(other) =>
				other.type === "once" && other.kind === kind && other.month === month,
		)
		? "taken"
		: null;
}

/** A month without pay counts nothing else that's entered in it (year.ts). */
export const isUnpaid = (
	month: Month,
	entries: readonly Entry[],
	today: Today,
) =>
	changesFrom(entries, today).unpaid.some(
		({ from, to }) => from <= month && month <= to,
	);

/** Whether any month of the year has pay. */
export const hasPay = (entries: readonly Entry[], today: Today) =>
	Array.from({ length: 12 }, (_, i) => i + 1).some(
		(month) => !isUnpaid(month, entries, today),
	);
