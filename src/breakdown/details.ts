// The person's Details and Options: what they are, their limits and the ages the rules turn on.
// Kept apart from index.ts and rules.ts, which need the rule tables: every page's header and every
// saved record ask whether the Details are complete, and none of them needs a table for it (#497).

import type { Sen } from "./money";
import { LATEST_YEAR, type Year } from "./years";

export type MaritalStatus =
	| "single"
	| "married-spouse-not-working"
	| "married-spouse-working"
	| "divorced-or-widowed";

export const CATEGORY: Record<MaritalStatus, 1 | 2 | 3> = {
	single: 1,
	"married-spouse-not-working": 2,
	"married-spouse-working": 3,
	"divorced-or-widowed": 3,
};

/** EIS starts at this age. */
export const EIS_FROM_AGE = 18;
/** From this age: no employee EPF (employer 4%), SOCSO employment injury only, no EIS. */
export const AGE_60 = 60;
/**
 * SOCSO's second category also covers someone who first joined at this age or older, with no
 * contribution payable before it (Act 4, First Schedule; docs/research/socso.md §2.2). The
 * calculator doesn't ask when someone joined, so it uses the first category below AGE_60.
 */
export const SOCSO_SECOND_CATEGORY_IF_JOINED_FROM_AGE = 55;
/** EPF stops entirely at this age. */
export const EPF_STOPS_AT_AGE = 75;
/**
 * From this age EPF holds retirement savings in Akaun 55 and Akaun Emas, and every contribution
 * counts toward them; before it, Akaun Persaraan gets 75% (#61).
 */
export const EPF_ACCOUNTS_CHANGE_AT_AGE = 55;

/** Whether a value (say, one restored from storage) is a known marital status. */
export function isMaritalStatus(value: unknown): value is MaritalStatus {
	return typeof value === "string" && Object.hasOwn(CATEGORY, value);
}

/** Allowances an employer pays every month. "allowance" is any that isn't one of the others. */
export type AllowanceKind =
	"travel" | "meal" | "parking" | "childcare" | "allowance";
/** Pay that can differ each month, entered as a usual month's. */
export type VaryingKind = "overtime" | "commission";
export type OtherPayKind = AllowanceKind | VaryingKind;

/**
 * What someone usually gets every month on top of their salary (#561). For an allowance the payslip
 * answers two questions, because employers differ: whether EPF is taken from it, which SOCSO and
 * EIS follow, and whether it's taxed. Overtime and commission have one treatment for everyone.
 */
export type OtherPay =
	| {
			id: number;
			kind: AllowanceKind;
			amount: Sen;
			epf: boolean;
			taxed: boolean;
			/** The person's own name for it; only "allowance" has one. */
			name?: string;
	  }
	| { id: number; kind: VaryingKind; amount: Sen };

/** Whether this pay can differ each month. */
export const varies = (pay: OtherPay): boolean =>
	pay.kind === "overtime" || pay.kind === "commission";

/** Facts about the person. */
export interface Details {
	/** Basic monthly pay, without other pay. */
	salary: Sen;
	/** Required, so every place that builds Details says what it does with it (#561). */
	otherPay: readonly OtherPay[];
	/** Whole years, applied to the whole year. */
	age: number;
	status: MaritalStatus;
	/** Children under 18. Counted as 0 for Single. */
	children: number;
}

/** Choices about how the breakdown is worked out. */
export interface Options {
	year: Year;
	/** Include LINDUNG 24 Jam (SKBBK) in SOCSO. No effect before 2026. */
	skbbk: boolean;
	/** Add the zakat working. Information only: it never changes the take-home. */
	zakat: boolean;
	/** PPZ's deduction for a wife. Used only while married. */
	wifeDeduction: boolean;
}

export const DEFAULT_OPTIONS: Readonly<Options> = Object.freeze({
	year: LATEST_YEAR,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
});

/** Details as typed, or restored from storage: salary and age may be missing, status unchecked. */
export interface DetailsInput {
	salary: Sen | null;
	/** Checked where it's read or entered, so never a reason a breakdown can't be worked out. */
	otherPay: readonly OtherPay[];
	age: number | null;
	status: string;
	children: number;
}

export type DetailsError =
	| "status-unknown"
	| "salary-required"
	| "salary-negative"
	| "salary-over-max"
	| "salary-format"
	| "age-required"
	| "age-not-whole"
	| "age-out-of-range"
	| "children-out-of-range";

/**
 * The highest salary, in sen. The lowest is RM0: someone can be without pay, and a salary below the
 * minimum wage is worked out with a warning rather than refused (Atif, 2026-12-26, in place of spec
 * #13 §2). The deductions are on the pay itself (#595).
 */
export const SALARY_MAX: Sen = 10_000_000;
export const AGE_MIN = 15;
export const AGE_MAX = 99;
export const CHILDREN_MAX = 20;
/** The most one other pay amount can be: the salary's own most (#561). */
export const OTHER_PAY_MAX: Sen = SALARY_MAX;
/** The most allowances of the "allowance" kind; there's one line for each other kind (#561). */
export const OTHER_ALLOWANCES_MAX = 5;
/** How many of each kind of other pay there can be. */
export const OTHER_PAY_KIND_MAX: Readonly<Record<OtherPayKind, number>> = {
	travel: 1,
	meal: 1,
	parking: 1,
	childcare: 1,
	allowance: OTHER_ALLOWANCES_MAX,
	overtime: 1,
	commission: 1,
};

/**
 * Checks Details as typed (or restored from storage). An empty list means they can be passed to
 * `breakdown`. Children aren't checked for Single, where they're hidden and counted as 0.
 */
export function checkDetails(d: DetailsInput): DetailsError[] {
	const errors: DetailsError[] = [];
	const { status } = d;
	const known = isMaritalStatus(status);
	if (!known) errors.push("status-unknown");
	if (d.salary === null) errors.push("salary-required");
	else if (!Number.isInteger(d.salary)) errors.push("salary-format");
	else if (d.salary < 0) errors.push("salary-negative");
	else if (d.salary > SALARY_MAX) errors.push("salary-over-max");
	if (d.age === null) errors.push("age-required");
	else if (!Number.isInteger(d.age)) errors.push("age-not-whole");
	else if (d.age < AGE_MIN || d.age > AGE_MAX) errors.push("age-out-of-range");
	const childrenCount = !known || CATEGORY[status] !== 1;
	if (
		childrenCount &&
		(!Number.isInteger(d.children) ||
			d.children < 0 ||
			d.children > CHILDREN_MAX)
	)
		errors.push("children-out-of-range");
	return errors;
}

/** Narrows Details as typed to Details, when they pass `checkDetails`. */
export function isComplete(d: DetailsInput): d is Details {
	return checkDetails(d).length === 0;
}
