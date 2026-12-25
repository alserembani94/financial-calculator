// What the forms for an earlier and a later salary hold, check and save (#578), with no React:
// ChangeSheet.tsx lays them out.

import { SALARY_MAX, SALARY_MIN, type Sen } from "#/breakdown";
import type { Month } from "./changes";
import { type Entry, SALARY_CHANGES_MAX } from "./storage";

export type EntryType = Entry["type"];

/** Next January or later, which the month list offers so the page can say where it goes. */
export const NEXT_YEAR = 13;

export interface Typed {
	pay: Sen | null;
	/** The last month of an earlier salary, or the first month of a later one. */
	month: Month | typeof NEXT_YEAR | null;
}

export const openingTyped = (entry?: Entry): Typed =>
	entry === undefined
		? { pay: null, month: null }
		: { pay: entry.pay, month: monthOf(entry) };

export const monthOf = (entry: Entry): Month =>
	entry.type === "earlier" ? entry.until : entry.from;

export type PayProblem = "empty" | "belowMinimum" | "tooLarge";

/** Why the amount can't be saved, or null. Only an earlier salary can be RM0, for no pay. */
export function payProblem(
	type: EntryType,
	pay: Sen | null,
): PayProblem | null {
	if (pay === null) return "empty";
	if (type === "earlier" && pay === 0) return null;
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
	const same = others.filter((other) => other.type === type);
	const opposite = others.filter((other) => other.type !== type).map(monthOf);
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

/** An entry from what was typed, once both checks pass; null before that. */
export function entryFromTyped(
	type: EntryType,
	{ pay, month }: Typed,
	others: readonly Entry[],
	id: number,
	edited?: Entry,
): Entry | null {
	if (
		pay === null ||
		month === null ||
		payProblem(type, pay) ||
		monthProblem(type, month, others)
	)
		return null;
	const { moved, keeps, extra } = edited ?? {
		moved: false,
		keeps: [],
		extra: null,
	};
	const job = { id, pay, moved, keeps, extra };
	return type === "earlier"
		? { type, until: month, ...job }
		: { type, from: month, ...job };
}

/** Whether another salary can be added. `unread` ones count: they're kept, unseen. */
export const isFull = (entries: readonly Entry[], unread: number) =>
	entries.length + unread >= SALARY_CHANGES_MAX;
