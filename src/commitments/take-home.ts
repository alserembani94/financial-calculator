// The take-home Commitments compares with (#219, spec #205 story 53): this year's, from the saved
// Salary details, read the way every page reads them (`shownDetails`), whatever year was last
// viewed on Salary.

import {
	type Breakdown,
	breakdown,
	DEFAULT_OPTIONS,
	type DetailsInput,
	isComplete,
	LATEST_YEAR,
	type Options,
	type Sen,
	withoutVarying,
	type Year,
} from "#/breakdown";
import { type Varying, varyingIn } from "#/salary/facts";
import { type Shown, shownDetails, shownStatus } from "#/salary/shown";
import {
	type Commitments,
	commitments,
	type LeftAfter,
	type Line,
	type Measures,
	measures,
	type SalaryPaid,
} from "./index";

/** A take-home a month, and the year whose rules gave it: the rules line names the year. */
export interface TakeHome {
	amount: Sen;
	year: Year;
	/** PCB a month from the same breakdown (#650), before any zakat through the employer lowers it. */
	pcb: Sen;
	/**
	 * Salary's zakat a month, under the same rules, when the saved zakat option is on (#190, #221);
	 * null when it's off. Salary shows it as information only; Commitments counts it once.
	 */
	zakat: Sen | null;
	/** The same for the year, as Salary shows it (#657): what's paid when it's once a year. */
	zakatYear: Sen | null;
	/**
	 * From a prefilled link's unsaved details, not the saved salary (#229): the rules line says so.
	 * Absent from the saved salary.
	 */
	fromLink?: true;
	/**
	 * Overtime or commission is in it (#568): which, and the take-home without them. Absent without
	 * either.
	 */
	varying?: { kinds: Varying; without: Sen };
}

/** A take-home, with the whole breakdown it came from (Your map's Take-home tile, #419). */
export interface Pay {
	takeHome: TakeHome;
	breakdown: Breakdown;
}

/**
 * The breakdown of these Details under the latest year's rules, with these Options' SKBBK, zakat
 * and wife's deduction, and the take-home it gives; null unless the Details are whole and valid.
 */
export function payOf(
	details: DetailsInput,
	options: Pick<Options, "skbbk" | "zakat" | "wifeDeduction">,
	fromLink = false,
): Pay | null {
	if (!isComplete(details)) return null;
	const year = LATEST_YEAR;
	const used: Options = {
		...DEFAULT_OPTIONS,
		year,
		skbbk: options.skbbk,
		zakat: options.zakat,
		wifeDeduction: options.wifeDeduction,
	};
	const result = breakdown(details, used);
	const kinds = varyingIn(details.otherPay);
	return {
		takeHome: {
			amount: result.takeHome,
			year,
			pcb: result.pcb.amount,
			zakat: result.zakat?.monthly ?? null,
			zakatYear: result.zakat?.annual ?? null,
			...(fromLink && { fromLink: true as const }),
			...(kinds && {
				varying: {
					kinds,
					without: breakdown(withoutVarying(details), used).takeHome,
				},
			}),
		},
		breakdown: result,
	};
}

/**
 * The take-home of these Details under the latest year's rules, with these Options' SKBBK, zakat
 * and wife's deduction; null unless the Details are whole and valid.
 */
export function takeHomeOf(
	details: DetailsInput,
	options: Pick<Options, "skbbk" | "zakat" | "wifeDeduction">,
	fromLink = false,
): TakeHome | null {
	return payOf(details, options, fromLink)?.takeHome ?? null;
}

/**
 * The take-home under the latest year's rules (the current year's: only years whose rules are law
 * can be picked), from the saved Details, with the saved SKBBK Option, which changes SOCSO. Zakat
 * never changes take-home; with the saved zakat Option on, its monthly figure comes too, worked out
 * with the saved wife's deduction, as Salary shows it. Null without whole, valid saved Details.
 * With storage blocked, this tab's copy of what's saved, as on Salary and Your map.
 * Unsaved details from a prefilled link aren't used: `shownTakeHome` takes them first.
 */
export function savedTakeHome(shown: Shown = shownDetails()): TakeHome | null {
	return savedPay(shown)?.takeHome ?? null;
}

/** `savedTakeHome` with its breakdown. */
function savedPay(shown: Shown): Pay | null {
	const { saved } = shown;
	if (saved.kind === "empty" || saved.saved === null) return null;
	const { salary, otherPay, age, status, children } = saved.saved;
	return payOf({ salary, otherPay, age, status, children }, saved.saved);
}

/**
 * The take-home of the Details a page shows (#229): a prefilled link's unsaved details when the tab
 * has them, as Salary shows them (a status left out is single, and married without the spouse
 * isn't a status yet, so none), with their Options, under the latest year's rules whatever year
 * the link asked for; otherwise the saved salary's (`savedTakeHome`). A link stands on its own:
 * what it left out is never filled from what's saved.
 */
export function shownTakeHome(shown: Shown = shownDetails()): TakeHome | null {
	return shownPay(shown)?.takeHome ?? null;
}

/**
 * `shownTakeHome` with the breakdown it came from, so a page showing the split (Your map's
 * Take-home tile, #419) shows Salary's own figures for the same Details.
 */
export function shownPay(shown: Shown = shownDetails()): Pay | null {
	const { unsaved } = shown;
	if (unsaved === null) return savedPay(shown);
	const { salary, age, status, children, skbbk, zakat, wifeDeduction } =
		unsaved.values;
	return payOf(
		{
			salary,
			otherPay: unsaved.otherPay ?? [],
			age,
			status: shownStatus(status),
			children: children ?? 0,
		},
		{
			skbbk: skbbk ?? DEFAULT_OPTIONS.skbbk,
			zakat: zakat ?? DEFAULT_OPTIONS.zakat,
			wifeDeduction: wifeDeduction ?? DEFAULT_OPTIONS.wifeDeduction,
		},
		true,
	);
}

/**
 * The lines against a take-home (#228, CR221-9): `commitments` with the take-home's amount and
 * Salary's zakat and PCB from the same `TakeHome`, the month the page counts in, and how Salary's
 * zakat is paid. Commitments, Salary's card, Your map and What you own all call this one, so no page
 * can leave one of them out and show other figures than the rest (PM223-7: without the month, ended
 * lines count; #654: without how it's paid, zakat PCB covers counts).
 * With a take-home, there's always what's left after the lines.
 */
export function commitmentsAgainst(
	lines: readonly Line[],
	takeHome: TakeHome,
	month: string,
	salaryPaid: SalaryPaid | null,
): Commitments & { leftAfter: LeftAfter };
export function commitmentsAgainst(
	lines: readonly Line[],
	takeHome: TakeHome | null,
	month: string,
	salaryPaid: SalaryPaid | null,
): Commitments;
export function commitmentsAgainst(
	lines: readonly Line[],
	takeHome: TakeHome | null,
	month: string,
	salaryPaid: SalaryPaid | null,
): Commitments {
	return commitments(
		lines,
		takeHome?.amount ?? null,
		takeHome?.zakat ?? null,
		month,
		salaryPaid,
		takeHome?.pcb ?? null,
		takeHome?.zakatYear ?? null,
	);
}

/**
 * DSR and NDI in a month without overtime and commission (#568), from the same loans; null when
 * neither is counted, or with nothing to measure.
 */
export function measuresWithout(
	usual: Measures | null,
	{ varying }: TakeHome,
): (Measures & { kinds: Varying }) | null {
	if (usual === null || varying === undefined) return null;
	const result = measures(usual.loans, varying.without);
	return result && { ...result, kinds: varying.kinds };
}
