// The Salary screen's values that hold in every language: the order of a choice list, which
// statuses count as married, which errors wait for the field to be left, and a gap in ringgit that
// each language's sentence names. They sit apart from the words (wording.ts), so a screen reads
// its words through `useWords` and these straight from here (#108).

import {
	type AllowanceKind,
	type Breakdown,
	type Details,
	type DetailsError,
	type MaritalStatus,
	OTHER_PAY_MAX,
	type OtherPay,
	taxedPart,
	type VaryingKind,
	varies,
	type Year,
} from "#/breakdown";
import { EPF_STOPS_AT_AGE } from "#/breakdown/details";
import type { Sen } from "#/design-system";

/** The order the marital status options appear in. */
export const STATUSES: readonly MaritalStatus[] = [
	"single",
	"married-spouse-working",
	"married-spouse-not-working",
	"divorced-or-widowed",
];

export const isMarried = (status: MaritalStatus) =>
	status === "married-spouse-working" ||
	status === "married-spouse-not-working";

/** Whether a field's error is a "required" one, which shows only after leaving the field. */
export const isRequiredError = (errors: DetailsError[]) =>
	errors.includes("salary-required") || errors.includes("age-required");

/** The most a payslip's EPF can differ from the Third Schedule's rounding: a language-free fact, passed to each language's sentence. */
export const EPF_ROUNDING_GAP: Sen = 100;

/**
 * A part of the pay as a percentage, to one decimal place; 0 of no pay. A take-home below zero
 * rounds by its size, as the bar's labels do: Math.round alone takes a negative half the other way.
 */
export function sharePercent(part: Sen, whole: Sen) {
	const share =
		whole === 0 ? 0 : Math.round(Math.abs(part / whole) * 1000) / 10;
	return part < 0 && share > 0 ? -share : share;
}

/** Whether allowances, overtime or commission are in this breakdown (#566). */
export const hasOtherPay = (b: Breakdown) => b.pay.total !== b.grossSalary;

/**
 * How an other pay's tax reads: all of it is taxed, none is, or what's above its tax-free limit is
 * (then the limit).
 */
export function taxTreatment(
	pay: OtherPay,
	year: Year,
): "taxed" | "not-taxed" | Sen {
	const part = taxedPart(pay, year);
	if (part === 0) return "not-taxed";
	return part === pay.amount ? "taxed" : pay.amount - part;
}

/** How much a month of this kind isn't taxed when the answer is no: null when none of it is. */
export function taxFreeLimit(kind: AllowanceKind, year: Year): Sen | null {
	const treatment = taxTreatment(
		{ id: 1, kind, amount: OTHER_PAY_MAX, epf: false, taxed: false },
		year,
	);
	return typeof treatment === "number" ? treatment : null;
}

/** Which pay that can differ each month is counted: overtime, commission or both (#568). */
export type Varying = VaryingKind | "both";

/** The pay in this list that can differ each month, or null with none of it. */
export function varyingIn(otherPay: readonly OtherPay[]): Varying | null {
	const kinds = new Set(otherPay.filter(varies).map(({ kind }) => kind));
	if (kinds.size === 0) return null;
	if (kinds.size === 2) return "both";
	return kinds.has("overtime") ? "overtime" : "commission";
}

/**
 * Whether an EPF estimate from these Details counts commission: not from 75, when EPF stops. EPF
 * isn't taken from overtime.
 */
export const countsCommission = ({
	otherPay,
	age,
}: Pick<Details, "otherPay" | "age">) =>
	age < EPF_STOPS_AT_AGE && otherPay.some(({ kind }) => kind === "commission");
