// What you own's amounts for Tax relief (#439; spec #305, story 23; #306's producer,
// ../what-you-own/current.ts `paidInThisYear`): SSPN, PRS and voluntary EPF paid in the chosen
// year, each filed under its relief. Pure: the list and the answer in, rows and sources out.

import type { Sen, Year } from "#/breakdown";
import { paidInThisYear } from "#/what-you-own/current";
import type { Item } from "#/what-you-own/index";
import type { ReliefId } from "./ids";
import type { Source } from "./lines";
import type { PaidEntry, YesNo } from "./storage";

/** The schemes What you own gives a year's "paid in" for, in the order the block lists them. */
export const OWN_SCHEMES = ["sspn", "prs", "epfVoluntary"] as const;
export type OwnScheme = (typeof OWN_SCHEMES)[number];

/** Where each scheme counts: PRS under PRS and deferred annuity's, voluntary EPF under its own. */
export const OWN_RELIEF: Record<OwnScheme, ReliefId> = {
	sspn: "sspn",
	prs: "prsDeferredAnnuity",
	epfVoluntary: "voluntaryEpf",
};

/** One row of "From What you own": a scheme with a figure for the year. */
export interface OwnRow {
	scheme: OwnScheme;
	relief: ReliefId;
	/** What counts toward the relief: SSPN's paid in less taken out, never below 0. */
	figure: Sen;
	/** SSPN's two figures, as What you own has them; none for the others. */
	sspn?: { paidIn: Sen; takenOut: Sen };
	/**
	 * The figure counts: SSPN's only once "For your own child?" is answered yes (Atif, #439);
	 * the others always.
	 */
	counts: boolean;
	/**
	 * SSPN only: withdrawals bring the figure to RM 0. Withdrawals for the child's higher
	 * education don't reduce the relief, so the figure doesn't count and an amount typed for
	 * SSPN counts instead (Atif, 2026-12-21).
	 */
	withdrawnToZero?: boolean;
}

/**
 * The schemes with a figure for `year` on What you own, each as a row: only figures labelled
 * with that year are read, so the block shows only when the chosen year matches (#439). A scheme
 * no item gives the year's figure for has no row.
 */
export function ownRows(
	items: readonly Item[],
	year: Year,
	ownChild: YesNo | undefined,
): OwnRow[] {
	const paid = paidInThisYear(items, `${year}-01`);
	const rows: OwnRow[] = [];
	if (paid.sspn) {
		const figure = Math.max(0, paid.sspn.paidIn - paid.sspn.takenOut);
		const withdrawnToZero = figure === 0 && paid.sspn.takenOut > 0;
		rows.push({
			scheme: "sspn",
			relief: OWN_RELIEF.sspn,
			figure,
			sspn: paid.sspn,
			counts: ownChild === "yes" && !withdrawnToZero,
			withdrawnToZero,
		});
	}
	if (paid.prs !== null)
		rows.push({
			scheme: "prs",
			relief: OWN_RELIEF.prs,
			figure: paid.prs,
			counts: true,
		});
	if (paid.epfVoluntary !== null)
		rows.push({
			scheme: "epfVoluntary",
			relief: OWN_RELIEF.epfVoluntary,
			figure: paid.epfVoluntary,
			counts: true,
		});
	return rows;
}

/** The rows that count, as sources the working-out counts, each under its relief. */
export const ownSources = (rows: readonly OwnRow[]): Source[] =>
	rows.flatMap((row, i): Source[] =>
		row.counts
			? [
					{
						// Never an entry's id: those start at 1.
						id: -(i + 1),
						relief: row.relief,
						amount: row.figure,
						name: "",
						own: row.scheme,
					},
				]
			: [],
	);

/**
 * The reliefs What you own's figure counts for, where an entry typed for the same relief stays
 * listed but isn't counted (Atif, #439: What you own's figure counts, never both).
 */
export const setAsideReliefs = (rows: readonly OwnRow[]): ReliefId[] =>
	rows.flatMap((row) => (row.counts ? [row.relief] : []));

/**
 * The entries, or Commitments lines' sources, that count: those for a relief What you own's figure
 * counts for are set aside (CR439-1).
 */
export const countedEntries = <T extends PaidEntry>(
	entries: readonly T[],
	setAside: readonly ReliefId[],
): T[] => entries.filter((entry) => !setAside.includes(entry.relief));
