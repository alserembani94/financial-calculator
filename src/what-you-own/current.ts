// Keeping What you own current (#315; spec #306, stories 53 to 56; decision #282, 2, 6, 7, 9): when
// an item's value is old enough to be worth checking, when a fixed deposit has matured, when the
// new year asks for new "paid in" amounts, and the year's amounts the Tax relief page can read.
// Pure: months in, answers out. A value is never grown to today (no backfill): these only say how
// old it is.

import { monthsBetween, STILL_SAME_MONTHS } from "#/commitments";
import type { Sen } from "#/design-system";
import { thisMonth } from "#/site/device-list";
import { type Item, isEpfItem, type YearAmount } from "./index";

/**
 * An item's value is worth checking once its "as at" month is this many months back or more: the
 * same rule as Commitments' "Still the same?" (decision #282, 2; `STILL_SAME_MONTHS`), by calendar
 * months, so June's value is flagged from December.
 */
export const STALE_MONTHS = STILL_SAME_MONTHS;

/** Whether a value "as at" `asAt` is old enough in `month` to say "Last updated … Worth checking." */
export const isStale = (asAt: string, month: string) =>
	monthsBetween(asAt, month) >= STALE_MONTHS;

/**
 * The month a fixed deposit matured, once it's passed: its maturity month, when that's before
 * `month`. It's then assumed renewed at the same rate (decision #282, 7). Null before then, or with
 * no maturity given. In its maturity month it hasn't passed yet: the day isn't kept.
 */
export function maturedIn(item: Item, month: string): string | null {
	if (isEpfItem(item) || !("maturity" in item) || item.maturity === undefined)
		return null;
	return item.maturity < month ? item.maturity : null;
}

/** An item's "paid in so far" and "taken out so far" figures, those it has. */
const figuresOf = (item: Item): YearAmount[] =>
	[
		"paidThisYear" in item ? item.paidThisYear : undefined,
		"takenOutThisYear" in item ? item.takenOutThisYear : undefined,
	].filter((figure) => figure !== undefined);

/**
 * In January, whether to ask for the new year's "paid in" amounts on an item (story 56, decision
 * #282, 6): it has a figure for an earlier year, and none for this one. Only in January: after
 * that, last year's figure stays, labelled with its year.
 */
export function asksNewYear(item: Item, month: string): boolean {
	if (!month.endsWith("-01")) return false;
	const year = Number(month.slice(0, 4));
	const figures = figuresOf(item);
	return (
		figures.some((figure) => figure.year < year) &&
		!figures.some((figure) => figure.year === year)
	);
}

/**
 * What the list says, for the Tax relief page (story 23; decision #282, 6): this year's amounts
 * paid in to SSPN, PRS and EPF as voluntary contributions, and taken out of SSPN, each added up
 * over the items that give one for this year; null for a scheme no item gives this year's figure
 * for, so a page can tell "nothing said" from RM 0.00. Figures for any other year are left out.
 */
export interface PaidIn {
	sspn: { paidIn: Sen; takenOut: Sen } | null;
	prs: Sen | null;
	epfVoluntary: Sen | null;
}

/**
 * This year's "paid in so far" amounts on What you own (#315), for the Tax relief page: only the
 * year of `month` (this month unless given) is read (decision #282, 6). Pure: pass the list as
 * `loadWhatYouOwn()` reads it.
 */
export function paidInThisYear(
	items: readonly Item[],
	month: string = thisMonth(),
): PaidIn {
	const year = Number(month.slice(0, 4));
	const thisYear = (figure: YearAmount | undefined) =>
		figure !== undefined && figure.year === year ? figure.amount : null;
	const add = (a: Sen | null, b: Sen | null) =>
		a === null ? b : b === null ? a : a + b;
	let sspnIn: Sen | null = null;
	let sspnOut: Sen | null = null;
	let prs: Sen | null = null;
	let epfVoluntary: Sen | null = null;
	for (const item of items) {
		const paid = thisYear(
			"paidThisYear" in item ? item.paidThisYear : undefined,
		);
		if (item.kind === "sspn") {
			sspnIn = add(sspnIn, paid);
			sspnOut = add(
				sspnOut,
				thisYear(
					"takenOutThisYear" in item ? item.takenOutThisYear : undefined,
				),
			);
		} else if (item.kind === "prs") prs = add(prs, paid);
		else if (item.kind === "epf") epfVoluntary = add(epfVoluntary, paid);
	}
	return {
		sspn:
			sspnIn === null && sspnOut === null
				? null
				: { paidIn: sspnIn ?? 0, takenOut: sspnOut ?? 0 },
		prs,
		epfVoluntary,
	};
}
