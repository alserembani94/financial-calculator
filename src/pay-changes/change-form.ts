// What the form for an earlier or a later salary holds, checks and saves (#578, #580), with no React:
// SalaryForm.tsx lays it out. The other changes' forms are ./other-form.ts's.

import {
	type Details,
	OTHER_PAY_MAX,
	SALARY_MAX,
	SALARY_MIN,
	type Sen,
} from "#/breakdown";
import type { Month } from "./changes";
import {
	type UnpaidProblem,
	unpaidFromTyped,
	unpaidProblem,
} from "./other-form";
import {
	changesFrom,
	type Entry,
	isSalaryEntry,
	type SalaryEntry,
} from "./storage";
import { stretches } from "./year";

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

export type PayProblem = "empty" | "belowMinimum" | "tooLarge";

/** Why the amount can't be saved, or null. RM0 can: it's saved as months without pay (#593). */
export function payProblem(pay: Sen | null): PayProblem | null {
	if (pay === null) return "empty";
	if (pay === 0) return null;
	if (pay < SALARY_MIN) return "belowMinimum";
	return pay > SALARY_MAX ? "tooLarge" : null;
}

export type MonthProblem =
	| { why: "empty" | "taken" | "december" | "january" | "nextYear" }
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

/** The year with one more salary in it, and that salary's own months, if any are left for it. */
export function withSalary(
	type: EntryType,
	month: Month,
	others: readonly Entry[],
	details: Details,
	{ id, pay }: { id: number; pay: Sen } = { id: -1, pay: 0 },
) {
	const job = { id, pay, moved: false, keeps: [], extra: null };
	const changes = changesFrom([
		...others,
		type === "earlier"
			? { type, until: month, ...job }
			: { type, from: month, ...job },
	]);
	const list = stretches(details, changes);
	return { changes, list, own: list.find((each) => each.id === id) };
}

/** Why a salary of RM0 can't be saved as months without pay, or null (#593). */
export function noPayProblem(
	type: EntryType,
	{ pay, month }: Pick<Typed, "pay" | "month">,
	others: readonly Entry[],
	details: Details,
): UnpaidProblem | null {
	if (pay !== 0 || month === null || monthProblem(type, month, others))
		return null;
	const { own } = withSalary(type, month, others, details);
	return own ? unpaidProblem(own, others) : null;
}

/** Whether the other allowances' one amount can be saved: it's optional, and RM0 is none. */
export const extraTooLarge = (extra: Sen | null) =>
	extra !== null && extra > OTHER_PAY_MAX;

/** An entry from what was typed, once every check passes; null before that. */
export function entryFromTyped(
	type: EntryType,
	{ pay, month, moved, keeps, extra }: Typed,
	others: readonly Entry[],
	id: number,
	details: Details,
): Entry | null {
	if (
		pay === null ||
		month === null ||
		payProblem(pay) ||
		monthProblem(type, month, others)
	)
		return null;
	if (pay === 0) {
		const { own } = withSalary(type, month, others, details);
		return own ? unpaidFromTyped(own, others, id) : null;
	}
	if (moved && extraTooLarge(extra)) return null;
	const job = moved
		? { id, pay, moved, keeps, extra: extra || null }
		: { id, pay, moved, keeps: [], extra: null };
	return type === "earlier"
		? { type, until: month, ...job }
		: { type, from: month, ...job };
}
