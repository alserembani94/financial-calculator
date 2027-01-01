// The Tax relief page's figures for a year, from what's saved (#422): what the page reads (the
// salary shown, its own record) and what it works out from them (workOut, Limits used, donations).
// The page and Your map's Tax relief this year tile both call these, so the two can't disagree.

import {
	DEFAULT_OPTIONS,
	type Details,
	isComplete,
	type Year,
} from "#/breakdown";
import { type Line, replacesSalary, type ZakatPaid } from "#/commitments";
import type { Loaded as LoadedCommitments } from "#/commitments/storage";
import { type Shown, shownDetails, shownStatus } from "#/salary/shown";
import type { Item } from "#/what-you-own";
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
import type { ReliefId } from "./ids";
import {
	type AskedLine,
	askedLines,
	commitmentSources,
	type Source,
} from "./lines";
import {
	countedEntries,
	type OwnRow,
	ownRows,
	ownSources,
	setAsideReliefs,
} from "./own";
import {
	answersIn,
	entriesIn,
	keepMatching,
	loadTax,
	overrideFor,
	type PaidEntry,
	type TaxRecord,
	withSalaryZakatYears,
	type YearRecord,
	type YesNo,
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
			otherPay: unsaved.otherPay ?? [],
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
	const {
		salary,
		otherPay,
		age,
		status,
		children,
		skbbk,
		zakat,
		wifeDeduction,
	} = saved.saved;
	const details = { salary, otherPay, age, status, children };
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
 * the page should keep the matched record; Your map only reads it. The years' own figures for
 * Salary's zakat go with it too (#655): once its option is off in the saved salary, or a zakat
 * pendapatan typed in Commitments takes its place.
 */
export function openRecord(saved: LoadedCommitments) {
	const read = loadTax();
	if (saved.blocked || saved.unreadable) return { ...read, dropped: false };
	const matched = keepMatching(read.record, saved.lines);
	const { saved: salary } = shownDetails();
	const salaryZakatGone =
		replacesSalary(saved.lines) ||
		salary.kind === "empty" ||
		(salary.kind === "saved" && !salary.saved.zakat);
	const record = salaryZakatGone ? withSalaryZakatYears(matched, {}) : matched;
	return { ...read, record, dropped: record !== read.record };
}

/** What `yearFigures` reads: the page's record, the lines shown and the salary shown, for a year. */
export interface YearInput {
	year: Year;
	/** The page's own record: the year's entries, its TP1 answer and its figure for Salary's zakat. */
	record: TaxRecord;
	/** The record the answers about lines come from: with a link's lines, their own (#332). */
	lineRecord: TaxRecord;
	/** The commitments shown: the saved ones, or a link's while they show. */
	lines: readonly Line[];
	salary: SalaryShown | null;
	/** How Salary's zakat is paid (#653), a link's own answer while its details show; null for none. */
	salaryPaid: ZakatPaid | null;
	/** The year is before this calendar year: a line's figure is for the whole year then. */
	earlier: boolean;
	/** What you own's list as shown: the saved one, or a link's while it shows (#320, #439). */
	ownItems: readonly Item[];
	/** SSPN's "For your own child?": a link's answer while its What you own part shows, else saved. */
	ownChild: YesNo | undefined;
}

/** The year's figures, as the Tax relief page shows them. */
export interface YearFigures {
	entries: PaidEntry[];
	/** Everything that counts for the year, from every source: Pay changes counts it too (#584). */
	counting: readonly Source[];
	answers: Pick<YearRecord, "tp1">;
	asked: AskedLine[];
	/** The answered lines' figures for the year, counted beside the entries. */
	sources: Source[];
	/** What you own's figures for the year (#439), each a row of "From What you own". */
	own: OwnRow[];
	/** The reliefs What you own's figures count for: an entry or line for one is listed, not counted. */
	setAside: ReliefId[];
	from: FromSalary | null;
	zakat: ZakatYear | null;
	/** The result card's figures; null without a salary. */
	figures: TaxYear | null;
	/** Limits used: with a salary, `figures.limits`; without, with no EPF from a salary. */
	limits: LimitUsed[];
	donations: Donations;
}

/**
 * The year's figures from what's saved (the Tax relief page's, #326 to #332): the year's entries,
 * the answered Commitments lines' figures and What you own's figures for the year (#439), against
 * Salary's for the year, with the year's TP1 answer. Where a What you own figure counts,
 * an entry typed for the same relief, or a line answered as it, stays listed but isn't counted
 * (Atif: never both; CR439-1). Without a salary, Limits used still counts, with no EPF from a
 * salary.
 */
export function yearFigures({
	year,
	record,
	lineRecord,
	lines,
	salary,
	salaryPaid,
	earlier,
	ownItems,
	ownChild,
}: YearInput): YearFigures {
	const entries = entriesIn(record, year);
	const answers = answersIn(record, year);
	const asked = askedLines(lineRecord, year, lines, earlier);
	const own = ownRows(ownItems, year, ownChild);
	const setAside = setAsideReliefs(own);
	const sources = countedEntries(commitmentSources(asked), setAside);
	const counting = [
		...countedEntries(entries, setAside),
		...sources,
		...ownSources(own),
	];
	const from = salary ? fromSalary(salary.details, salary.options, year) : null;
	const zakat = from
		? zakatFor(year, from.zakat, lines, salaryPaid, (line) =>
				line
					? overrideFor(lineRecord, year, line)?.amount
					: record.years[year]?.salaryZakat,
			)
		: null;
	const figures = from
		? workOut(from, counting, { tp1: answers.tp1, zakat })
		: null;
	return {
		entries,
		counting,
		answers,
		asked,
		sources,
		own,
		setAside,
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
