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

/**
 * The warnings a result carries when the salary is under the minimum wage, which the Salary page
 * refuses but the tool still works out. Each says what is so, never what to do.
 */
export const WARNINGS = {
	/** `minimumWage` is the Minimum Wages Order 2025's monthly rate; `epfOn`, the wage EPF uses. */
	belowMinimumWage: (minimumWage: Sen, epfOn: Sen) =>
		`This salary is below the national minimum wage for full-time work, ${formatRinggit(minimumWage)} a month (Minimum Wages Order 2025). EPF is still worked out on ${formatRinggit(epfOn)}, and Petawang doesn't cover part-time pay, so these figures may not match your payslip.`,
	takeHomeBelowZero:
		"The deductions are more than the salary, so the take-home is below zero.",
	/** `from` is the lowest salary the Salary page takes. */
	noPageLink: (from: Sen) =>
		`Petawang's Salary page takes a salary from ${formatRinggit(from)}, so there's no link to this breakdown.`,
} as const;
