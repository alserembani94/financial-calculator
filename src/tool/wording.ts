// The calculator tool's own words (#239): only what the Salary screen's wording doesn't already
// say. Everything else a result says (notes, each figure's basis, the zakat working, the sources)
// comes from the Salary screen's and the site's wording, so the tool and the page read the same.

import type { Sen } from "#/breakdown";
import {
	CARD_MINIMUM_FLOOR,
	fortnightMonths,
	type Line,
	monthsApart,
} from "#/commitments";
import { FORM, LISTS } from "#/commitments/wording";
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

/** Commitments' own words: only what the Commitments page's don't already say. */
export const COMMITMENTS = {
	/** Without a salary or a take-home, only the totals are worked out. */
	noSalary:
		"No salary was given, so these are the totals only. What's left, DSR and NDI are worked out from a take-home.",
	/** The person's own take-home, not one worked out: a link holds a salary, never a take-home. */
	takeHomeAsGiven:
		"This uses the take-home given, not one worked out from a salary. The link opens these commitments without it, so any take-home, DSR and NDI there come from the salary on that page.",
	/** `WARNINGS`, for an answer about commitments: the link opens them, not the salary's breakdown. */
	warnings: {
		...WARNINGS,
		belowMinimumWage: (minimumWage: Sen) =>
			`This salary is below the national minimum wage for full-time work, ${formatRinggit(minimumWage, { whole: true })} a month (Minimum Wages Order 2024). The take-home here is worked out on the pay given.`,
		noPageLink: (upTo: Sen) =>
			`Petawang's pages take a salary up to ${formatRinggit(upTo, { whole: true })}, so there's no link to these figures.`,
		linkSalaryOnly: () =>
			"The link opens these commitments with the salary alone, without the other pay, so the take-home, what's left, DSR and NDI differ from these.",
	},
	/** What the figures assume. */
	onlyListed:
		"Only the payments given are counted. Day-to-day spending such as food and petrol isn't.",
	/** How a line's monthly amount was worked out, when it isn't the amount given; else undefined. */
	basis: (
		{
			kind,
			amount,
			often,
			paymentsLeft,
		}: Pick<Line, "kind" | "amount" | "often" | "paymentsLeft">,
		monthly: Sen,
	): string | undefined => {
		// Under the floor, what's owed is the whole payment, not 5% or RM50.
		if (kind === "card" && amount < CARD_MINIMUM_FLOOR)
			return `The whole ${formatRinggit(amount)} owed, as it's under the ${formatRinggit(CARD_MINIMUM_FLOOR)} minimum. ${FORM.cardSource}`;
		if (kind === "card") return `${FORM.hint.card} ${FORM.cardSource}`;
		const apart = monthsApart(often);
		if (apart === 1) return undefined;
		if (apart === 12) return `${LISTS.facts.yearly(amount, monthly)}.`;
		if (apart !== null)
			return `${LISTS.facts.everyMonths(amount, apart, monthly)}.`;
		const months = fortnightMonths(paymentsLeft ?? 0);
		return paymentsLeft === undefined
			? `${formatRinggit(amount)} every two weeks, counted as ${formatRinggit(monthly)} a month: 26 payments a year, spread over 12 months.`
			: `${formatRinggit(amount)} every two weeks, ${LISTS.facts.bnpl(paymentsLeft)}, counted as ${formatRinggit(monthly)} a month for ${months === 1 ? "1 month" : `${months} months`}.`;
	},
} as const;

/** What you own's own words: only what the What you own page's don't already say. */
export const WHAT_YOU_OWN = {
	warnings: {
		owedNotGiven:
			"What's still owed on loans and cards wasn't given, so net worth here is only what's owned.",
		linkWithoutOwed:
			"The link opens what's owned, not what's owed, so net worth there differs. On Petawang, what's owed comes from the Commitments page.",
		/** From 55 a link to the page can't carry EPF without the salary's details too. */
		linkWithoutEpf:
			"The link leaves out EPF, so the figures there differ. Each account can be entered on the page.",
		noLinkEpf:
			"A link can't carry EPF from 55, so there's no link to these figures. Each account can be entered on Petawang's What you own page.",
	},
	/** What the figures assume. */
	valuesGiven:
		"Each value is the one given. Petawang doesn't look up prices or check values.",
} as const;
