// Tax relief: a first-home loan's interest for the year, estimated (#331, spec #305 "First-home
// interest estimate", decided on #292.2). Used only when the person hasn't typed the figure from
// the bank's yearly statement, and always shown as an estimate that points to the statement. Pure;
// money is whole sen.
//
// The method, in two steps, from the loan's details on Commitments, all as entered together:
//
// 1. The monthly rate `i` is solved from the amount owed `P`, the monthly instalment `M` and the
//    months left `n`, as a loan paid off in equal instalments on the balance (an annuity):
//    M = P × i ÷ (1 − (1 + i)^−n). The instalment grows with the rate, so halving the interval
//    between 0 and M ÷ P (where the instalment is already above M) always closes in on the one
//    rate, and the same inputs give the same answer everywhere. With M × n at or below P there's
//    no positive rate (no interest, or the figures don't fit together), so there's no estimate.
// 2. The year's interest is 12 months of it, starting from the amount owed (fewer when fewer
//    months are left): each month's interest is the balance × i, and the balance falls by the
//    instalment less that interest. Kept in fractions of a sen until the sum, then to the sen,
//    halves up.
//
// The 12 months run from when the amount owed was entered, not January to December: Commitments
// keeps one amount owed, as of the month it was entered, and nothing about the months before it,
// so counting back to January could count months before the loan began. The bank's statement is
// the real figure, and the page says so.

import type { Sen } from "#/breakdown";
import { type Line, monthlyAmount } from "#/commitments";

/** The months of interest an estimate counts: a year's. */
export const ESTIMATE_MONTHS = 12;

/**
 * Whether `monthly` a month for `months` months comes to more than `owed`, so there's a rate above
 * 0 to find; null when a figure isn't a positive number. `monthlyRate` and `figuresShort` both ask
 * this, so the estimate and the reason there's none can't drift apart (CR437-4).
 */
function paysMoreThanOwed(
	owed: Sen,
	monthly: Sen,
	months: number,
): boolean | null {
	if (
		!(owed > 0) ||
		!(monthly > 0) ||
		!Number.isSafeInteger(months) ||
		months < 1
	)
		return null;
	return monthly * months > owed;
}

/**
 * The monthly rate, as a fraction (0.005 is 0.5% a month), at which `monthly` a month for `months`
 * months pays off `owed` exactly; null when there's none above 0 (`monthly × months <= owed`) or a
 * figure isn't a positive number.
 */
export function monthlyRate(
	owed: Sen,
	monthly: Sen,
	months: number,
): number | null {
	if (paysMoreThanOwed(owed, monthly, months) !== true) return null;
	// The instalment on `owed` at monthly rate i; always above `owed × i`, so above `monthly` at
	// i = monthly ÷ owed. Never at i = 0: the halving's middle is always above 0.
	const instalment = (i: number) => (owed * i) / (1 - (1 + i) ** -months);
	let low = 0;
	let high = monthly / owed;
	for (let step = 0; step < 200; step++) {
		const middle = (low + high) / 2;
		if (middle === low || middle === high) break;
		if (instalment(middle) < monthly) low = middle;
		else high = middle;
	}
	return (low + high) / 2;
}

/**
 * The interest over the first `ESTIMATE_MONTHS` months (fewer if the loan ends sooner) of a loan of
 * `owed` paid `monthly` a month for `months` months, to the sen; null where `monthlyRate` is.
 */
export function yearInterest(
	owed: Sen,
	monthly: Sen,
	months: number,
): Sen | null {
	const i = monthlyRate(owed, monthly, months);
	if (i === null) return null;
	let balance = owed;
	let total = 0;
	for (let month = 0; month < Math.min(ESTIMATE_MONTHS, months); month++) {
		const interest = balance * i;
		total += interest;
		balance = balance + interest - monthly;
		if (balance <= 0) break;
	}
	return Math.round(total);
}

/**
 * A house loan line's estimated interest for a year, from its amount owed, what Commitments counts
 * a month and its months left, as entered; null when it hasn't all three, or they give no rate.
 */
export function estimateFor(
	line: Pick<Line, "kind" | "amount" | "often" | "owed" | "monthsLeft">,
): Sen | null {
	if (line.owed === undefined || line.monthsLeft === undefined) return null;
	return yearInterest(line.owed, monthlyAmount(line), line.monthsLeft);
}

/**
 * Why a house loan line with an amount owed and months left has no estimate, when it's that its
 * figures don't fit together (#437): the monthly amount for every month left comes to no more than
 * the amount owed, so there's no rate above 0. The figures, for the page to say so; null otherwise.
 */
export function figuresShort(
	line: Pick<Line, "kind" | "amount" | "often" | "owed" | "monthsLeft">,
): { monthly: Sen; months: number; owed: Sen } | null {
	if (line.owed === undefined || line.monthsLeft === undefined) return null;
	const monthly = monthlyAmount(line);
	return paysMoreThanOwed(line.owed, monthly, line.monthsLeft) === false
		? { monthly, months: line.monthsLeft, owed: line.owed }
		: null;
}
