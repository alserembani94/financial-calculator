// Scheme records (spec #306, "Scheme records"; decision #278; ADR-0003 as amended 2026-12-12): the
// published yearly record each public scheme sets its own What you own entry's range from, worked
// out from the research data files in docs/research/data, as ./data.ts does EPF's dividend record.
// The files hold the yearly figures as published; the ranges and the latest declared rates are
// worked out here, so a new year in a file is all an update needs. Rates are whole basis points
// (hundredths of a percent; for ASNB, hundredths of a sen a unit, which is the same, as a unit is
// RM1.00).
//
// - ASNB: ASB's last 10 declared financial years, distribution plus bonus, never the special bonus
//   paid on a limited number of units (2017, 2020, 2022). Class B is paid after zakat: each year's
//   rate less 2.57%, rounded half up to the basis point (5.50 gives 5.36, as ASNB's pages show).
// - Tabung Haji: the profit distribution after zakat, 2019 onwards (before 2019 it was a hibah, a
//   different payout), at most the last 10 years.
// - SSPN: PTPTN's dividend, the last 10 years.
// - Bank savings: BNM's yearly average savings deposit rate at commercial banks (Table 2.1), the last
//   10 years.
//
// None of this is law and none of it is in /rules.json. Each file is imported whole, by top-level
// key, never with `?pick=` (the law-only bundle guard, answer-files.ts; tests/projection-data.test.ts).
// A record's range is shown only on its own entry, never beside another scheme's (#281, 6).

import {
	checkedOn as asnbCheckedOn,
	classB as asnbClassB,
	funds as asnbFunds,
	source as asnbSource,
} from "../../docs/research/data/asnb-distributions.json";
import {
	checkedOn as bnmCheckedOn,
	source as bnmSource,
	years as bnmYears,
} from "../../docs/research/data/bnm-deposit-rates.json";
import {
	checkedOn as sspnCheckedOn,
	source as sspnSource,
	years as sspnYears,
} from "../../docs/research/data/sspn-dividends.json";
import {
	checkedOn as thCheckedOn,
	source as thSource,
	years as thYears,
} from "../../docs/research/data/tabung-haji-profit.json";
import { bp, rangeOf, type Scenarios, type Span } from "./data";

/** The schemes with a published record of their own (decision #278, 1 and 5). EPF's is ./data.ts's. */
export const SCHEMES = ["asnb", "th", "sspn", "bank"] as const;
export type Scheme = (typeof SCHEMES)[number];

/** How many declared years a range is taken from, at most (decision #278, 2). */
export const RECORD_YEARS = 10;
/** Tabung Haji's record starts here: the first profit distribution after zakat (decision #278, 2). */
export const TH_FIRST_YEAR = 2019;

/** The publishers the scheme files name. Closed, so each language's name for one is checked. */
export const SCHEME_PUBLISHERS = [
	"PNB",
	"Tabung Haji",
	"PTPTN",
	"BNM",
] as const;
export type SchemePublisher = (typeof SCHEME_PUBLISHERS)[number];

function publisherOf(name: string): SchemePublisher {
	const found = SCHEME_PUBLISHERS.find((publisher) => publisher === name);
	if (!found)
		throw new Error(
			`scheme records: a file names an unknown publisher, ${name}`,
		);
	return found;
}

/** A rate a scheme declared for one year, and the day it was declared, when known. */
export interface Declared {
	year: number;
	/** Basis points: for ASNB, hundredths of a sen a unit. */
	rate: number;
	/** "2025-12-19". */
	declared: string;
}

/** One scheme's record as a projection reads it. */
export interface SchemeRecord {
	scheme: Scheme;
	/** The lowest, median and highest of the years in `years`. */
	range: Scenarios;
	/** The first and last year the range comes from. */
	years: Span;
	/** How many declared years the range comes from (Tabung Haji has fewer than 10). */
	count: number;
	/**
	 * The latest declared rate, for the scheme's own entry (#281, 6). None for bank savings: BNM's
	 * average isn't a rate anyone declared.
	 */
	latest: Declared | null;
	publisher: SchemePublisher;
	/** Where the figures were read. */
	href: string;
	/** The day they were last checked, YYYY-MM-DD. */
	checkedOn: string;
}

type YearRecord<T> = Readonly<Record<string, T>>;

/** The last `RECORD_YEARS` years of a record, from `from` on, in order, each with its rate. */
function lastYears<T>(
	record: YearRecord<T>,
	rateOf: (entry: T) => number | null,
	from = 0,
): [year: number, rate: number][] {
	const years = Object.keys(record)
		.map(Number)
		.filter((year) => Number.isInteger(year) && year >= from)
		.sort((a, b) => a - b)
		.flatMap((year): [number, number][] => {
			const rate = rateOf(record[String(year)]);
			return rate === null ? [] : [[year, rate]];
		});
	if (years.length === 0)
		throw new Error("scheme records: a record has no years");
	return years.slice(-RECORD_YEARS);
}

function recordOf(
	scheme: Scheme,
	years: [number, number][],
	latest: Declared | null,
	source: { publisher: string; url: string },
	checkedOn: string,
): SchemeRecord {
	return {
		scheme,
		range: rangeOf(years.map(([, rate]) => rate)),
		years: { from: years[0][0], to: years[years.length - 1][0] },
		count: years.length,
		latest,
		publisher: publisherOf(source.publisher),
		href: source.url,
		checkedOn,
	};
}

/** Class B's zakat deduction, in basis points: 2.57% is 257. */
export const CLASS_B_ZAKAT_BP = bp(asnbClassB.zakatPercent);

/**
 * A rate paid after zakat (Class B): the full rate less `CLASS_B_ZAKAT_BP` of it, rounded half up
 * to a whole basis point, in integers. 550 gives 536 (5.3587), 500 gives 487 (4.8715).
 */
export function afterZakat(
	rate: number,
	zakat: number = CLASS_B_ZAKAT_BP,
): number {
	if (!Number.isSafeInteger(rate) || rate < 0)
		throw new RangeError("afterZakat: a rate is whole basis points, 0 or more");
	return Math.floor((2 * rate * (10_000 - zakat) + 10_000) / 20_000);
}

interface AsbYear {
	distribution: number;
	bonus: number;
	declared?: string;
}

/** ASB's rate for a year: distribution plus bonus, never the special bonus. */
const asbRate = (entry: AsbYear) => bp(entry.distribution) + bp(entry.bonus);

const asbYears = lastYears<AsbYear>(asnbFunds.ASB.years, asbRate);

/** The latest year with a declared day, if it's the record's latest year. */
function latestOf(
	years: [number, number][],
	record: YearRecord<object>,
): Declared | null {
	const [year, rate] = years[years.length - 1];
	const entry = record[String(year)] as { declared?: unknown } | undefined;
	const declared = entry?.declared;
	return typeof declared === "string" ? { year, rate, declared } : null;
}

const rateOrNull = (entry: { rate?: number }) =>
	typeof entry.rate === "number" ? bp(entry.rate) : null;

const thLast = lastYears(thYears, rateOrNull, TH_FIRST_YEAR);
const sspnLast = lastYears(sspnYears, rateOrNull);
const bankLast = lastYears(
	bnmYears as YearRecord<{ conventional?: { savings?: number } }>,
	(entry) =>
		typeof entry.conventional?.savings === "number"
			? bp(entry.conventional.savings)
			: null,
);

/** Each scheme's record (decision #278). */
export const SCHEME_RECORDS: Readonly<Record<Scheme, SchemeRecord>> = {
	asnb: recordOf(
		"asnb",
		asbYears,
		latestOf(asbYears, asnbFunds.ASB.years),
		asnbSource,
		asnbCheckedOn,
	),
	th: recordOf("th", thLast, latestOf(thLast, thYears), thSource, thCheckedOn),
	sspn: recordOf(
		"sspn",
		sspnLast,
		latestOf(sspnLast, sspnYears),
		sspnSource,
		sspnCheckedOn,
	),
	bank: recordOf("bank", bankLast, null, bnmSource, bnmCheckedOn),
};

/** ASNB's range for Class B (paid after zakat): each year's rate after zakat, then the range. */
export const ASNB_CLASS_B_RANGE: Scenarios = rangeOf(
	asbYears.map(([, rate]) => afterZakat(rate)),
);

/**
 * The day the records were last checked, for "How it's worked out": the oldest of the four, so it
 * never says a record was checked later than it was (CR316-9).
 */
export const oldestChecked = (
	records: Readonly<Record<Scheme, SchemeRecord>> = SCHEME_RECORDS,
): string =>
	SCHEMES.map((scheme) => records[scheme].checkedOn).reduce((a, b) =>
		// biome-ignore lint/complexity/useMathMinMax: these are dates as text, which Math.min turns into NaN.
		b < a ? b : a,
	);
