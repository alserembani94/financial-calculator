// The calculator tool's own words (#239): only what the Salary screen's wording doesn't already
// say. Everything else a result says (notes, each figure's basis, the zakat working, the sources)
// comes from the Salary screen's and the site's wording, so the tool and the page read the same.

import type { Sen } from "#/breakdown";
import { formatRinggit } from "#/design-system/lib/money";

/** A note for a `year` before the earliest Petawang has: the latest rules are used instead. */
export const YEAR_NOTE = {
	/** A later year gets the Salary screen's own note instead (`notes`, id "calendar"). */
	earlier: (asked: number, used: number) =>
		`${asked}'s rules aren't in Petawang, so this uses ${used}'s rules.`,
} as const;

/** The tool counts the salary alone, where the Salary page can add other pay (#561, #567). */
export const SALARY_ONLY = "No allowances or overtime, and no bonus.";

/**
 * The warnings a result carries when it's still worked out but something about it is worth knowing:
 * a salary the Salary page refuses (under the minimum wage, or over its limit), or a detail that
 * was left out. Each says what is so, never what to do.
 */
export const WARNINGS = {
	/**
	 * `minimumWage` is the Minimum Wages Order 2024's monthly rate (P.U.(A) 376/2024, in force from
	 * 1 February 2025). `epfOn` is the wage EPF is worked out on, given only when EPF really is worked
	 * out on the minimum wage (the `wage-floor` reason): not from age 75, where there's no EPF.
	 */
	belowMinimumWage: (minimumWage: Sen, epfOn: Sen | null) =>
		`This salary is below the national minimum wage for full-time work, ${formatRinggit(minimumWage, { whole: true })} a month (Minimum Wages Order 2024).${epfOn === null ? "" : ` EPF is still worked out on ${formatRinggit(epfOn, { whole: true })}.`} Petawang doesn't cover part-time pay, so these figures may not match your payslip.`,
	takeHomeBelowZero:
		"The deductions are more than the salary, so the take-home is below zero.",
	/** One warning, "no-page-link", in two wordings: below the page's lowest salary, or above its highest. */
	noPageLink: {
		/** `from` is the lowest salary the Salary page takes. */
		from: (from: Sen) =>
			`Petawang's Salary page takes a salary from ${formatRinggit(from, { whole: true })}, so there's no link to this breakdown.`,
		/** `upTo` is the highest salary the Salary page takes. */
		upTo: (upTo: Sen) =>
			`Petawang's Salary page takes a salary up to ${formatRinggit(upTo, { whole: true })}, so there's no link to this breakdown.`,
	},
	/** `spouse: "working"` with a status other than married: the breakdown is the same without it. */
	spouseIgnored:
		"Whether a spouse works only counts for someone who's married, so it was left out.",
} as const;
