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

/** A take-home a month, and the year whose rules gave it: the rules line names the year. */
export interface TakeHome {
	amount: Sen;
	year: Year;
}

/**
 * The take-home under the latest year's rules (the current year's: only years whose rules are law
 * can be picked), from the saved Details, with the saved SKBBK Option, which changes SOCSO. Zakat
 * never changes take-home. Null without whole, valid saved Details. With storage blocked, this
 * tab's copy of what's saved, as on Salary and Your map.
 *
 * Unsaved details from a prefilled link aren't used: the copy says "from your saved salary", and
 * this page has no band yet to say the figures came from a link (#229 brings commitment links).
 */
export function savedTakeHome(shown: Shown = shownDetails()): TakeHome | null {
	const { saved } = shown;
	if (saved.kind === "empty" || saved.saved === null) return null;
	const { salary, age, status, children, skbbk } = saved.saved;
	const details = { salary, age, status, children };
	if (!isComplete(details)) return null;
	const year = LATEST_YEAR;
	return {
		amount: breakdown(details, { ...DEFAULT_OPTIONS, year, skbbk }).takeHome,
		year,
	};
}
