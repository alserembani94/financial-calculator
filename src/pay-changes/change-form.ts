// What the form for an earlier or a later salary holds, checks and saves (#578, #580), with no React:
// SalaryForm.tsx lays it out. The other changes' forms are ./other-form.ts's.

import { SALARY_MAX, type Sen } from "#/breakdown";
import type { Month, Today } from "./changes";
import { hasPay } from "./other-form";
import type { Entry } from "./storage";
import { isSalaryEntry, type SalaryEntry } from "./storage";

export type EntryType = SalaryEntry["type"];

/** Next January or later, which the month list offers so the page can say where it goes. */
export const NEXT_YEAR = 13;

export interface Typed {
	pay: Sen | null;
	/** The last month of an earlier salary, or the first month of a later one. */
	month: Month | typeof NEXT_YEAR | null;
	/** It's with another employer than the salary beside it. */
	moved: boolean;
	/** Salary's allowances the person gets at that employer too, and one amount for any others. */
	keeps: readonly number[];
	extra: Sen | null;
}

/** Ticks start empty: another employer's allowances are its own until the person says otherwise. */
export const openingTyped = (entry?: SalaryEntry): Typed =>
	entry === undefined
		? { pay: null, month: null, moved: false, keeps: [], extra: null }
		: {
				pay: entry.pay,
				month: monthOf(entry),
				moved: entry.moved,
				keeps: entry.keeps,
				extra: entry.extra,
			};

export const monthOf = (entry: SalaryEntry): Month =>
	entry.type === "earlier" ? entry.until : entry.from;

export type PayProblem = "empty" | "negative" | "tooLarge";

/**
 * Why the amount can't be saved, or null. RM0 can: it's a time without a job (#593). So can one below
 * the minimum wage, which the list warns about as Salary does (#596).
 */
export function payProblem(pay: Sen | null): PayProblem | null {
	if (pay === null) return "empty";
	if (pay < 0) return "negative";
	return pay > SALARY_MAX ? "tooLarge" : null;
}

export type MonthProblem =
	| {
			why:
				| "empty"
				| "taken"
				| "december"
				| "january"
				| "nextYear"
				/** With this salary of RM0, the year would have no pay at all (#593). */
				| "noPay";
	  }
	/** It runs into the other kind of salary, which `month` belongs to. */
	| { why: "overlaps"; month: Month };

/** Why the month can't be saved with the other entries, or null. */
export function monthProblem(
	type: EntryType,
	month: Typed["month"],
	others: readonly Entry[],
): MonthProblem | null {
	if (month === null) return { why: "empty" };
	const salaries = others.filter(isSalaryEntry);
	const same = salaries.filter((other) => other.type === type);
	const opposite = salaries.filter((other) => other.type !== type).map(monthOf);
	if (type === "earlier" && month >= 12) return { why: "december" };
	if (month === NEXT_YEAR) return { why: "nextYear" };
	if (same.some((other) => monthOf(other) === month)) return { why: "taken" };
	if (type === "earlier") {
		const next = Math.min(...opposite);
		return next <= month ? { why: "overlaps", month: next } : null;
	}
	const last = Math.max(0, ...opposite);
	if (month <= last) return { why: "overlaps", month: last };
	return month === 1 ? { why: "january" } : null;
}

/** Why the other allowances' one amount can't be saved, or null: it's optional, and RM0 is none. */
export const extraProblem = (extra: Sen | null) =>
	extra === null ? null : payProblem(extra);

/** An entry from what was typed, once every check passes; null before that. */
export function entryFromTyped(
	type: EntryType,
	{ pay, month, moved, keeps, extra }: Typed,
	others: readonly Entry[],
	id: number,
	today: Today,
): SalaryEntry | null {
	if (
		pay === null ||
		month === null ||
		payProblem(pay) ||
		monthProblem(type, month, others) ||
		(moved && extraProblem(extra))
	)
		return null;
	const job = moved
		? { id, pay, moved, keeps, extra: extra || null }
		: { id, pay, moved, keeps: [], extra: null };
	const entry: SalaryEntry =
		type === "earlier"
			? { type, until: month, ...job }
			: { type, from: month, ...job };
	return hasPay([...others, entry], today) ? entry : null;
}
