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

/** With no other pay sent. With some, the Salary screen's own lines say what's counted (#566). */
export const SALARY_ONLY =
	"No allowances, overtime or commission, and no bonus.";

/**
 * The warnings a result carries when it's still worked out but something about it is worth knowing:
 * a salary under the minimum wage, one over the Salary page's limit,
 * a link that can't carry everything, or a detail that was left out. Each says what is so, never
 * what to do.
 */
export const WARNINGS = {
	/**
	 * `minimumWage` is the Minimum Wages Order 2024's monthly rate (P.U.(A) 376/2024, in force from
	 * 1 February 2025).
	 */
	belowMinimumWage: (minimumWage: Sen) =>
		`This salary is below the national minimum wage for full-time work, ${formatRinggit(minimumWage, { whole: true })} a month (Minimum Wages Order 2024). The deductions here are worked out on the pay given.`,
	/** `upTo` is the highest salary the Salary page takes. */
	noPageLink: (upTo: Sen) =>
		`Petawang's Salary page takes a salary up to ${formatRinggit(upTo, { whole: true })}, so there's no link to this breakdown.`,
	/** A prefilled link holds the salary only (#565). `upTo` is the most the page takes for each. */
	linkSalaryOnly: (upTo: Sen) =>
		`The link opens this salary without the other pay, so its figures differ from these. On the Salary page, other pay can be added under the salary, up to ${formatRinggit(upTo, { whole: true })} each.`,
	/** `spouse: "working"` with a status other than married: the breakdown is the same without it. */
	spouseIgnored:
		"Whether a spouse works only counts for someone who's married, so it was left out.",
} as const;
