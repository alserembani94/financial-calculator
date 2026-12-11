// The take-home Commitments compares with (#219, spec #205 story 53): this year's, from the saved
// Salary details, read the way every page reads them (`shownDetails`), whatever year was last
// viewed on Salary.

import {
	breakdown,
	DEFAULT_OPTIONS,
	isComplete,
	LATEST_YEAR,
	type Sen,
	type Year,
} from "#/breakdown";
import { type Shown, shownDetails } from "#/salary/shown";
import {
	type Commitments,
	commitments,
	type LeftAfter,
	type Line,
} from "./index";

/** A take-home a month, and the year whose rules gave it: the rules line names the year. */
export interface TakeHome {
	amount: Sen;
	year: Year;
	/**
	 * Salary's zakat a month, under the same rules, when the saved zakat option is on (#190, #221);
	 * null when it's off. Salary shows it as information only; Commitments counts it once.
	 */
	zakat: Sen | null;
}

/**
 * The take-home under the latest year's rules (the current year's: only years whose rules are law
 * can be picked), from the saved Details, with the saved SKBBK Option, which changes SOCSO. Zakat
 * never changes take-home; with the saved zakat Option on, its monthly figure comes too, worked out
 * with the saved wife's deduction, as Salary shows it. Null without whole, valid saved Details.
 * With storage blocked, this tab's copy of what's saved, as on Salary and Your map.
 *
 * Unsaved details from a prefilled link aren't used: the copy says "from your saved salary", and
 * this page has no band yet to say the figures came from a link (#229 brings commitment links).
 */
export function savedTakeHome(shown: Shown = shownDetails()): TakeHome | null {
	const { saved } = shown;
	if (saved.kind === "empty" || saved.saved === null) return null;
	const { salary, age, status, children, skbbk, zakat, wifeDeduction } =
		saved.saved;
	const details = { salary, age, status, children };
	if (!isComplete(details)) return null;
	const year = LATEST_YEAR;
	const result = breakdown(details, {
		...DEFAULT_OPTIONS,
		year,
		skbbk,
		zakat,
		wifeDeduction,
	});
	return {
		amount: result.takeHome,
		year,
		zakat: result.zakat?.monthly ?? null,
	};
}

/**
 * The lines against a take-home (#228, CR221-9): `commitments` with the take-home's amount and
 * Salary's zakat from the same `TakeHome`, and the month the page counts in. Commitments, Salary's
 * card and Your map's DSR and NDI all call this one, so no page can leave Salary's zakat or the
 * month out and show other figures than the rest (PM223-7: without the month, ended lines count).
 * With a take-home, there's always what's left after the lines.
 */
export function commitmentsAgainst(
	lines: readonly Line[],
	takeHome: TakeHome,
	month: string,
): Commitments & { leftAfter: LeftAfter };
export function commitmentsAgainst(
	lines: readonly Line[],
	takeHome: TakeHome | null,
	month: string,
): Commitments;
export function commitmentsAgainst(
	lines: readonly Line[],
	takeHome: TakeHome | null,
	month: string,
): Commitments {
	return commitments(
		lines,
		takeHome?.amount ?? null,
		takeHome?.zakat ?? null,
		month,
	);
}
