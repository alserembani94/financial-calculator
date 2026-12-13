// The retirement projection's data (spec #85, ADR-0007), worked out from the research data files
// in docs/research/data: EPF's dividend record (#58), DOSM's CPI (#59) and EPF's Basic Savings at
// 60 (#60). The files hold the yearly figures as published; the scenarios and the inflation rate
// are worked out here, so a new year in a file is all an update needs. Rates are whole basis
// points and money is whole sen. None of this is law, so none of it is in /rules.json.
//
// Each file is imported whole, by top-level key: never with `?pick=`, and none has a year in its
// file name. The law-only bundle guard (answer-files.ts) reads a year key after the latest
// calculator year under a pick (basicByYearRM.2027), or a later year in a file name, as "not law",
// and fails the build. Basic Savings 2027 to 2030 is EPF's published benchmark schedule, approved
// by MOF, not a proposal and not law; each year's figure is used only in its own year
// (basicSavingsFor), and tests/projection-data.test.ts pins the guard's verdict on these files.

import {
	annualInflationPercent,
	checkedOn as cpiCheckedOn,
	source as cpiSource,
	coversYears as cpiYears,
} from "../../docs/research/data/dosm-cpi.json";
import {
	adequateRM,
	basicByYearRM,
	checkedOn as basicCheckedOn,
	source as basicSource,
	coversYears as basicYears,
	enhancedRM,
} from "../../docs/research/data/epf-basic-savings-at-60.json";
import {
	checkedOn as dividendCheckedOn,
	years as dividendRecord,
	source as dividendSource,
	coversYears as dividendYears,
} from "../../docs/research/data/epf-dividends.json";
import type { Sen } from "../breakdown";

/** One dividend scenario's three rates, in basis points. */
export interface Scenarios {
	lowest: number;
	median: number;
	highest: number;
}

export type Savings = "conventional" | "syariah";

/** The years a data file covers (its `coversYears`), first and last included. */
export interface Span {
	from: number;
	to: number;
}

/** A percentage as published (5.70, -1.2) to whole basis points, to the nearest (4.35 is 435). */
export const bp = (percent: number) => Math.round(percent * 100);

/** Whole ringgit as published to sen. */
const sen = (ringgit: number): Sen => Math.round(ringgit * 100);

/** The years of a span as the files' keys; a file without `coversYears` fails here, by name. */
function inSpan(span: Span | undefined): string[] {
	if (!Number.isInteger(span?.from) || !Number.isInteger(span?.to))
		throw new Error("projection data: a file has no coversYears {from, to}");
	const { from, to } = span as Span;
	return Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
}

type DividendRecord = Readonly<
	Record<string, Partial<Record<Savings, number | null>>>
>;

/**
 * The years in the span with a declared rate for these savings, in order, each with its rate as
 * published. Years outside the span are ignored, and years in it with no rate (Syariah 2016) are
 * skipped. Fails if the span holds none. The scenarios and the years they name both come from
 * here, so they can't disagree (CR90-5).
 */
function declared(
	record: DividendRecord,
	savings: Savings,
	span: Span,
): [year: number, rate: number][] {
	const years = inSpan(span).flatMap((year): [number, number][] => {
		const rate = record[year]?.[savings];
		return typeof rate === "number" ? [[Number(year), rate]] : [];
	});
	if (years.length === 0)
		throw new Error(`projection data: no ${savings} dividend in the span`);
	return years;
}

/**
 * The lowest, median and highest of the rates declared in the span (`declared`), in
 * basis points. An odd count's median is the middle rate; an even count's is the mean
 * of the middle two, rounded half up to a whole basis point (575 and 610 give 593).
 */
export function scenarios(
	record: DividendRecord,
	savings: Savings,
	span: Span,
): Scenarios {
	return rangeOf(declared(record, savings, span).map(([, rate]) => bp(rate)));
}

/**
 * The lowest, median and highest of some rates in basis points: an odd count's median is the middle
 * rate, an even count's the mean of the middle two, rounded half up to a whole basis point (575 and
 * 610 give 593). EPF's scenarios and every scheme record's range (./schemes.ts) come from here, so
 * they follow one rule. Fails with no rates.
 */
export function rangeOf(rates: readonly number[]): Scenarios {
	if (rates.length === 0) throw new Error("projection data: no rates");
	const sorted = [...rates].sort((a, b) => a - b);
	const mid = sorted.length / 2;
	const median = Number.isInteger(mid)
		? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
		: sorted[Math.floor(mid)];
	return { lowest: sorted[0], median, highest: sorted[sorted.length - 1] };
}

/**
 * The compound (geometric) average of the yearly rates in the span, rounded half up to a whole
 * basis point. Years outside the span are ignored; a year in it with no rate fails.
 */
export function compoundAverage(
	record: Readonly<Record<string, { rate: number }>>,
	span: Span,
): number {
	const years = inSpan(span);
	const growth = years.reduce((product, year) => {
		const entry = record[year];
		if (!entry) throw new Error(`projection data: no CPI rate for ${year}`);
		return product * (1 + bp(entry.rate) / 10_000);
	}, 1);
	return Math.round((growth ** (1 / years.length) - 1) * 10_000);
}

/** The three dividend scenarios for each kind of savings, from the years the record covers. */
export const DIVIDEND_SCENARIOS: Readonly<Record<Savings, Scenarios>> = {
	conventional: scenarios(dividendRecord, "conventional", dividendYears),
	syariah: scenarios(dividendRecord, "syariah", dividendYears),
};

/**
 * The first and last year in the span with a declared rate: the years the scenarios come from.
 * Syariah savings began in 2017, so their years start there. Fails if the span holds none.
 */
export function declaredYears(
	record: DividendRecord,
	savings: Savings,
	span: Span,
): Span {
	const years = declared(record, savings, span);
	return { from: years[0][0], to: years[years.length - 1][0] };
}

/** The years each kind of savings' scenarios come from (conventional 2016-2025, Syariah 2017-2025). */
export const DIVIDEND_YEARS: Readonly<Record<Savings, Span>> = {
	conventional: declaredYears(dividendRecord, "conventional", dividendYears),
	syariah: declaredYears(dividendRecord, "syariah", dividendYears),
};

/** Inflation: DOSM headline CPI, compound average of the years it covers, in basis points. */
export const INFLATION_BP = compoundAverage(annualInflationPercent, cpiYears);

/**
 * EPF's Basic Savings at 60, by the calendar year it applies in. Only the published years have a
 * figure; use `basicSavingsFor` for any other year.
 */
export const BASIC_SAVINGS_AT_60: Readonly<Partial<Record<number, Sen>>> =
	Object.fromEntries(
		Object.entries(basicByYearRM).map(([year, ringgit]) => [
			Number(year),
			sen(ringgit),
		]),
	);

/** A Basic Savings figure and the year it was published for. */
export interface BasicSavings {
	amount: Sen;
	/** The year the figure applies in: the year asked for, or the last published year. */
	year: number;
	/** True after the last published year: the figure is the latest published one, labelled so. */
	latestPublished: boolean;
}

const PUBLISHED_YEARS = Object.keys(BASIC_SAVINGS_AT_60)
	.map(Number)
	.sort((a, b) => a - b);

/**
 * Basic Savings at 60 in a calendar year: that year's figure, or after the last published year the
 * latest published figure, with its year (spec #85 Data upkeep). Before the first published year
 * there is no figure, and it throws.
 */
export function basicSavingsFor(year: number): BasicSavings {
	const last = PUBLISHED_YEARS[PUBLISHED_YEARS.length - 1];
	const published = year > last ? last : year;
	const amount = BASIC_SAVINGS_AT_60[published];
	if (amount === undefined)
		throw new Error(`projection data: no Basic Savings at 60 for ${year}`);
	return { amount, year: published, latestPublished: year > last };
}

/** EPF's Adequate Savings at 60. */
export const ADEQUATE_AT_60: Sen = sen(adequateRM);

/** EPF's Enhanced Savings at 60. */
export const ENHANCED_AT_60: Sen = sen(enhancedRM);

/** EPF's last published Basic Savings at 60 (2030 in the release), which the figure rises to. */
export const LAST_PUBLISHED_BASIC_SAVINGS: BasicSavings = basicSavingsFor(
	PUBLISHED_YEARS[PUBLISHED_YEARS.length - 1],
);

/**
 * The data files' publishers, as the files record them. Closed, so each language's name for a
 * publisher is a complete record that `tsc` checks (CR112-1); a file naming another one fails here.
 */
export const PUBLISHERS = ["EPF", "DOSM"] as const;
export type Publisher = (typeof PUBLISHERS)[number];

function publisherOf(name: string): Publisher {
	const found = PUBLISHERS.find((publisher) => publisher === name);
	if (!found)
		throw new Error(
			`projection data: a file names an unknown publisher, ${name}`,
		);
	return found;
}

/** Where one data file's figures come from, as the file records it, and the years it covers. */
export interface DataSource {
	publisher: Publisher;
	/** The page the figures were read from. */
	href: string;
	/** The day they were last checked, as YYYY-MM-DD. */
	checkedOn: string;
	coversYears: Span;
}

const dataSource = (
	source: { publisher: string; url: string },
	checkedOn: string,
	coversYears: Span,
): DataSource => ({
	publisher: publisherOf(source.publisher),
	href: source.url,
	checkedOn,
	coversYears,
});

/** The three files' sources, for the screen's source notes (#64 W6, #70). */
export const DATA_SOURCES = {
	dividends: dataSource(dividendSource, dividendCheckedOn, dividendYears),
	basicSavings: dataSource(basicSource, basicCheckedOn, basicYears),
	prices: dataSource(cpiSource, cpiCheckedOn, cpiYears),
} as const;
