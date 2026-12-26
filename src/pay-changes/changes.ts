// What was different about someone's pay in one calendar year (spec #575), entered on Pay changes.
// Salary holds today's pay; nothing here changes it. Amounts are whole sen.

import type { Details, OtherPay, Sen } from "#/breakdown";

/** A calendar month, 1 for January to 12 for December. */
export type Month = number;

/** What another employer pays. Read only when `moved`. */
interface Job {
	/** The ids of Salary's allowances the person gets there too. */
	keeps: readonly number[];
	/** One amount for any other allowances there, counted for EPF and tax; null without any. */
	extra: Sen | null;
}

/** Today's salary among the year's: the entries' own ids start at 1. */
export const TODAY = 0;

/** What's on Salary, which the changes are set against. */
export type Today = Pick<Details, "salary" | "otherPay">;

/**
 * Whether Salary has no pay at all, which is someone without a job (Atif, #596). RM0 with allowances
 * or commission is still pay, as Salary has it.
 */
export const noPay = ({ salary, otherPay }: Today) =>
	salary === 0 && otherPay.length === 0;

/** A salary from earlier in the year. Its first month follows from the one before it. */
export interface EarlierSalary extends Job {
	id: number;
	pay: Sen;
	/** The last month of it. */
	until: Month;
	/** A new employer came next, so `keeps` and `extra` are about this salary's employer. */
	moved: boolean;
}

/** A salary that starts later in the year than today's. */
export interface LaterSalary extends Job {
	id: number;
	pay: Sen;
	from: Month;
	/** It comes with a new employer. */
	moved: boolean;
}

/** Other pay with its two answers, about EPF and tax: not overtime or commission. */
export type Allowance = Extract<OtherPay, { epf: boolean }>;

/** An allowance for part of the year. */
export interface PartYearAllowance {
	id: number;
	item: Allowance;
	from: Month;
	to: Month;
}

/** Months with no pay at all: no job, or unpaid leave. The salary around them goes on after. */
export interface UnpaidMonths {
	id: number;
	from: Month;
	to: Month;
}

/** Pay in one month only. Overtime and commission are the month's whole amount, not an addition. */
export interface OneMonthPay {
	id: number;
	kind: "bonus" | "overtime" | "commission";
	amount: Sen;
	month: Month;
}

/**
 * The year's changes. An id is used once across the five lists, since a result names a change by it,
 * except that a salary of RM0 is in `unpaid` too (#593), once for each stretch of its months, and today's is there as `TODAY` (#596).
 * `keeps` and `starts` hold Salary's own ids.
 */
export interface PayChanges {
	past: readonly EarlierSalary[];
	later: readonly LaterSalary[];
	parts: readonly PartYearAllowance[];
	once: readonly OneMonthPay[];
	unpaid: readonly UnpaidMonths[];
	/** The first month of one of Salary's allowances, by its id, when it wasn't January. */
	starts: Readonly<Record<number, Month>>;
}

export const NO_CHANGES: PayChanges = Object.freeze({
	past: [],
	later: [],
	parts: [],
	once: [],
	unpaid: [],
	starts: {},
});
