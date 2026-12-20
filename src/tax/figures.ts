// The Tax relief page's figures for a year, from what's saved (#422): what the page reads (the
// salary shown, its own record) and what it works out from them (workOut, Limits used, donations).
// The page and Your map's Tax relief this year tile both call these, so the two can't disagree.

import {
	DEFAULT_OPTIONS,
	type Details,
	isComplete,
	type Year,
} from "#/breakdown";
import type { Line } from "#/commitments";
import type { Loaded as LoadedCommitments } from "#/commitments/storage";
import { type Shown, shownStatus } from "#/salary/shown";
import {
	type Donations,
	donationsIn,
	type FromSalary,
	fromSalary,
	type LimitUsed,
	limitsUsed,
	type SalaryOptions,
	type TaxYear,
	workOut,
	type ZakatYear,
	zakatFor,
} from "./calculate";
import {
	type AskedLine,
	askedLines,
	commitmentSources,
	type Source,
} from "./lines";
import {
	answersIn,
	entriesIn,
	keepMatching,
	loadTax,
	type PaidEntry,
	type TaxRecord,
	type YearRecord,
} from "./storage";

/** The saved salary the page reads: whole Details with the options its figures depend on. */
export interface SalaryShown {
	details: Details;
	options: SalaryOptions;
}

/**
 * The salary the page works from, read the way every page reads it (`shownDetails`), whole and
 * valid; null without one. A prefilled link's unsaved details first (#332), as Commitments reads
 * them (`shownTakeHome`): a status left out is single, married without the spouse isn't a status
 * yet (so no salary), and what the link left out is never filled from what's saved.
 */
export function salaryFrom({ saved, unsaved }: Shown): SalaryShown | null {
	if (unsaved) {
		const { salary, age, status, children, skbbk, zakat, wifeDeduction } =
			unsaved.values;
		const details = {
			salary,
			age,
			status: shownStatus(status),
			children: children ?? 0,
		};
		if (!isComplete(details)) return null;
		return {
			details,
			options: {
				skbbk: skbbk ?? DEFAULT_OPTIONS.skbbk,
				zakat: zakat ?? DEFAULT_OPTIONS.zakat,
				wifeDeduction: wifeDeduction ?? DEFAULT_OPTIONS.wifeDeduction,
			},
		};
	}
	if (saved.kind === "empty" || saved.saved === null) return null;
	const { salary, age, status, children, skbbk, zakat, wifeDeduction } =
		saved.saved;
	const details = { salary, age, status, children };
	if (!isComplete(details)) return null;
	return { details, options: { skbbk, zakat, wifeDeduction } };
}

/**
 * The page's own record as it opens, and as it's read again after Save or Discard: each year's
 * entries, kept apart (#327), and the answers about Commitments lines, with only those that still
 * name a saved line (#330). Matched against the saved list, never a link's lines showing in its
 * place (#332). Only when Commitments was read whole from what's kept: blocked, its list is this
 * tab's copy, and unreadable, a line can be missing that isn't gone, so nothing is dropped
 * (CR330-2). The rows still show only the answers that name a line (`askedLines`). `dropped` says
 * the page should keep the matched record; Your map only reads it.
 */
export function openRecord(saved: LoadedCommitments) {
	const read = loadTax();
	if (saved.blocked || saved.unreadable) return { ...read, dropped: false };
	const record = keepMatching(read.record, saved.lines);
	return { ...read, record, dropped: record !== read.record };
}

/** What `yearFigures` reads: the page's record, the lines shown and the salary shown, for a year. */
export interface YearInput {
	year: Year;
	/** The page's own record: the year's entries and its TP1 and zakat answers. */
	record: TaxRecord;
	/** The record the answers about lines come from: with a link's lines, their own (#332). */
	lineRecord: TaxRecord;
	/** The commitments shown: the saved ones, or a link's while they show. */
	lines: readonly Line[];
	salary: SalaryShown | null;
	/** The year is before this calendar year: a line's figure is for the whole year then. */
	earlier: boolean;
}

/** The year's figures, as the Tax relief page shows them. */
export interface YearFigures {
	entries: PaidEntry[];
	answers: Pick<YearRecord, "tp1" | "zakat">;
	asked: AskedLine[];
	/** The answered lines' figures for the year, counted beside the entries. */
	sources: Source[];
	from: FromSalary | null;
	zakat: ZakatYear | null;
	/** The result card's figures; null without a salary. */
	figures: TaxYear | null;
	/** Limits used: with a salary, `figures.limits`; without, with no EPF from a salary. */
	limits: LimitUsed[];
	donations: Donations;
}

/**
 * The year's figures from what's saved (the Tax relief page's, #326 to #332): the year's entries
 * and the answered Commitments lines' figures, against Salary's for the year, with the year's TP1
 * and zakat answers. Without a salary, Limits used still counts, with no EPF from a salary.
 */
export function yearFigures({
	year,
	record,
	lineRecord,
	lines,
	salary,
	earlier,
}: YearInput): YearFigures {
	const entries = entriesIn(record, year);
	const answers = answersIn(record, year);
	const asked = askedLines(lineRecord, year, lines, earlier);
	const sources = commitmentSources(asked);
	const counting = [...entries, ...sources];
	const from = salary ? fromSalary(salary.details, salary.options, year) : null;
	const zakat = from ? zakatFor(year, from.zakat, lines) : null;
	const figures = from
		? workOut(from, counting, {
				tp1: answers.tp1,
				zakat,
				zakatPaid: answers.zakat,
			})
		: null;
	return {
		entries,
		answers,
		asked,
		sources,
		from,
		zakat,
		figures,
		limits: figures ? figures.limits : limitsUsed(year, counting, 0),
		donations: figures ? figures.donations : donationsIn(year, counting, null),
	};
}

/**
 * The relief types in Limits used that still have room (decision #401): each with a limit (not a
 * yes-or-no relief's fixed amount) whose use is below it. Donations aren't relief types, so they're
 * never counted (approved bodies' 10% is a limit on a deduction, not a relief).
 */
export const withRoom = (limits: readonly LimitUsed[]): LimitUsed[] =>
	limits.filter((limit) => !limit.fixed && limit.used < limit.cap);
