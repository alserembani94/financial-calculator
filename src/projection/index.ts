// The retirement projection (spec #85 "Calculation module", #62; ADR-0007): from the Details and
// EPF retirement savings now, EPF retirement savings at 60 in three dividend scenarios, in today's
// money. It returns figures and codes only; the screen supplies every word, and rounds to RM1,000.
//
// Money is whole sen and rates are whole basis points. Each year, at each age from now to 59:
//   balance = (balance x (10000 + d) + contributions x (10000 + d/2)) / (10000 + i),
// worked in integers and rounded half up to the sen once, at the end of the year. The year's own
// contributions earn half a year's dividend. Contributions come from the breakdown at that age,
// with today's salary and the latest rules year in law: EPF employee + employer x 12, of which 75%
// is counted before 55 (Akaun Persaraan) and 100% from 55 (Akaun 55 and Akaun Emas).
//
// Age is whole years (Details): someone aged 30 is projected for 30 whole years, the first of them
// starting now. The current calendar year isn't split; it picks only Basic Savings at 60.

import {
	breakdown,
	DEFAULT_OPTIONS,
	type Details,
	isYear,
	LATEST_YEAR,
	type Sen,
	type Year,
} from "../breakdown";
import { EPF_ACCOUNTS_CHANGE_AT_AGE } from "../breakdown/rules";
import {
	ADEQUATE_AT_60,
	BASIC_SAVINGS_AT_60,
	type BasicSavings,
	basicSavingsFor,
	DIVIDEND_SCENARIOS,
	ENHANCED_AT_60,
	INFLATION_BP,
	type Savings,
	type Scenarios,
} from "./data";

export {
	DATA_SOURCES,
	DIVIDEND_YEARS,
	LAST_PUBLISHED_BASIC_SAVINGS,
	type Publisher,
} from "./data";
export type { BasicSavings, Savings, Scenarios };

/**
 * The most EPF retirement savings now that Petawang takes: RM5,000,000.00 (#61). Here, not in the
 * salary storage module, so the calculator tool's core imports nothing browser-only (#237).
 */
export const SAVINGS_NOW_MAX: Sen = 500_000_000;

/** Retirement age, fixed (ADR-0007). */
export const RETIREMENT_AGE = 60;
/** From this age every contribution is counted (Akaun 55 and Akaun Emas); before it, 75%. */
export const ALL_COUNTED_FROM_AGE = EPF_ACCOUNTS_CHANGE_AT_AGE;

/** The first year EPF published Basic Savings at 60 for. A clock set earlier uses its figure. */
const FIRST_BASIC_SAVINGS_YEAR = Math.min(
	...Object.keys(BASIC_SAVINGS_AT_60).map(Number),
);

export type NoProjectionReason = "age-60-or-over" | "no-savings";
export type ScenarioName = "low" | "median" | "high";
/** Where the three amounts at 60 sit against Basic Savings at 60. Reaching it counts as above. */
export type Side = "above-all" | "below-all" | "depends";

/** EPF's tiers at 60. */
export interface Tiers {
	basic: BasicSavings;
	adequate: Sen;
	enhanced: Sen;
}

/** What the projection assumes. Each defaults to the bundled data; tests pass their own. */
export interface Assumptions {
	/** Dividend rates in basis points. Default: EPF's record for the chosen savings. */
	dividends: Scenarios;
	/** Inflation in basis points. Default: DOSM CPI, compound average. */
	inflation: number;
	/** Default: Basic Savings at 60 for `year`, Adequate and Enhanced. */
	tiers: Tiers;
}

export interface ProjectionOptions {
	/** Conventional or Syariah: picks the dividend record. */
	savings: Savings;
	/**
	 * The calendar year now, which picks Basic Savings at 60. The caller reads the clock. A year
	 * before the first published one uses the first published figure; `tiers.basic.year` says
	 * which year's figure was used.
	 */
	year: number;
	/** The rules year for every year's contributions. Default: the latest year in law. */
	rulesYear?: Year;
	/** Replaces any of the bundled assumptions. */
	assumptions?: Partial<Assumptions>;
}

export interface Parts {
	/** Savings now as entered. Their growth is in `dividends`. */
	savingsNow: Sen;
	/** Employee contributions counted, in today's money (the salary keeps today's buying power). */
	employee: Sen;
	/** Employer contributions counted, in today's money. */
	employer: Sen;
	/**
	 * Every dividend above inflation to 60, on savings now and on the contributions: the
	 * remainder, so the four parts add up to `todaysMoney` exactly.
	 */
	dividends: Sen;
}

export interface Scenario {
	/** The dividend rate, in basis points. */
	dividend: number;
	/** EPF retirement savings at 60, in today's money. */
	todaysMoney: Sen;
	/** The same in ringgit of the year the person turns 60: for display only. */
	ringgitOfTheYear: Sen;
	/** They add up to `todaysMoney`. */
	parts: Parts;
	/** In today's money, from now (savings now) to 60, one entry per age. */
	path: { age: number; amount: Sen }[];
}

export interface Projected {
	reason: null;
	/** Whole years to 60. */
	years: number;
	rulesYear: Year;
	/** Inflation used, in basis points. */
	inflation: number;
	scenarios: Record<ScenarioName, Scenario>;
	side: Side;
	tiers: Tiers;
}

export interface NoProjection {
	reason: NoProjectionReason;
}

export type Projection = Projected | NoProjection;

/**
 * EPF's tiers at 60 in a calendar year: that year's Basic Savings at 60 (a year before the first
 * published one uses the first figure), Adequate and Enhanced. Your map's, and the Simulator's at
 * retirement age 60 (ADR-0011).
 */
export function tiersFor(year: number): Tiers {
	return {
		basic: basicSavingsFor(Math.max(year, FIRST_BASIC_SAVINGS_YEAR)),
		adequate: ADEQUATE_AT_60,
		enhanced: ENHANCED_AT_60,
	};
}

/** n / d to the nearest whole number, halves up, for n >= 0 and d > 0. */
const divHalfUp = (n: bigint, d: bigint) => (2n * n + d) / (2n * d);

/**
 * One year in today's money: the dividend on the balance, half a year's dividend on the year's
 * contributions, less inflation. Doubled throughout, so an odd dividend's half stays whole.
 */
export function yearOn(
	balance: Sen,
	contributions: Sen,
	dividend: number,
	inflation: number,
): Sen {
	const d = BigInt(dividend);
	const grown =
		BigInt(balance) * (20000n + 2n * d) + BigInt(contributions) * (20000n + d);
	return Number(divHalfUp(grown, 2n * (10000n + BigInt(inflation))));
}

/** Today's money in ringgit of the year, `years` from now: x (1 + inflation)^years, to the sen. */
export function inRinggitOfTheYear(
	amount: Sen,
	inflation: number,
	years: number,
): Sen {
	const n = BigInt(years);
	return Number(
		divHalfUp(BigInt(amount) * (10000n + BigInt(inflation)) ** n, 10000n ** n),
	);
}

/** What a projected amount is shown to: RM1,000 (Your map's W1; the Simulator's, PM317-5). */
export const SHOWN_TO: Sen = 100_000;

/**
 * A projected amount as shown (W1): to the nearest RM1,000, halves up. With `basic` (Basic Savings
 * at 60, where Your map's signal is worked out on the exact amount, CR87-4), never across it: an
 * amount below it that would round up to it or past it is shown rounded down instead, so the
 * figure and the signal always agree. Basic Savings is a whole RM1,000 (a data test checks), so an
 * amount at or above it never rounds below it. Your map's and the Simulator's (#317), so a figure
 * both show reads the same on each.
 */
export function shownAmount(amount: Sen, basic?: Sen): Sen {
	const nearest = Math.floor((amount + SHOWN_TO / 2) / SHOWN_TO) * SHOWN_TO;
	if (basic !== undefined && amount < basic && nearest >= basic)
		return Math.floor(amount / SHOWN_TO) * SHOWN_TO;
	return nearest;
}

/** The EPF counted to retirement savings in the year at this age, from the breakdown. */
function contributionsAt(details: Details, age: number, rulesYear: Year) {
	// 75% of 12 months is 9: whole sen, with no rounding.
	return epfContributionsAt(
		details,
		age,
		rulesYear,
		age < ALL_COUNTED_FROM_AGE ? 9 : 12,
	);
}

/**
 * EPF's employee and employer contributions for `months` months of the year at this age, from the
 * breakdown under `rulesYear`'s rules, with these Details' salary: whole sen. What you own's EPF
 * entry (./item.ts) counts all 12 months, into every account.
 */
export function epfContributionsAt(
	details: Details,
	age: number,
	rulesYear: Year,
	months: number,
) {
	const { epf } = breakdown(
		{ ...details, age },
		{ ...DEFAULT_OPTIONS, year: rulesYear },
	);
	return { employee: epf.employee * months, employer: epf.employer * months };
}

function sideOf(amounts: Sen[], basic: Sen): Side {
	if (amounts.every((amount) => amount >= basic)) return "above-all";
	if (amounts.every((amount) => amount < basic)) return "below-all";
	return "depends";
}

/**
 * Projects EPF retirement savings to 60. No projection from 60, or without savings now (0 is a
 * balance). Expects Details that pass `checkDetails`, and savings now in whole sen.
 */
export function projection(
	details: Details,
	savingsNow: Sen | null,
	options: ProjectionOptions,
): Projection {
	if (!Number.isInteger(details.age))
		throw new RangeError("projection: age must be whole years");
	if (!Number.isInteger(options.year))
		throw new RangeError("projection: the calendar year must be a whole year");
	const rulesYear = options.rulesYear ?? LATEST_YEAR;
	if (!isYear(rulesYear))
		throw new RangeError(`projection: no rules for ${rulesYear}`);
	if (details.age >= RETIREMENT_AGE) return { reason: "age-60-or-over" };
	if (savingsNow === null) return { reason: "no-savings" };
	if (!Number.isSafeInteger(savingsNow) || savingsNow < 0)
		throw new RangeError(
			"projection: savings now must be whole sen, 0 or more",
		);

	const dividends =
		options.assumptions?.dividends ?? DIVIDEND_SCENARIOS[options.savings];
	const inflation = options.assumptions?.inflation ?? INFLATION_BP;
	const tiers = options.assumptions?.tiers ?? tiersFor(options.year);
	const years = RETIREMENT_AGE - details.age;
	const yearly = Array.from({ length: years }, (_, i) =>
		contributionsAt(details, details.age + i, rulesYear),
	);
	const employee = yearly.reduce((sum, y) => sum + y.employee, 0);
	const employer = yearly.reduce((sum, y) => sum + y.employer, 0);

	const scenario = (dividend: number): Scenario => {
		const path = [{ age: details.age, amount: savingsNow }];
		let balance = savingsNow;
		yearly.forEach((y, i) => {
			balance = yearOn(balance, y.employee + y.employer, dividend, inflation);
			path.push({ age: details.age + i + 1, amount: balance });
		});
		return {
			dividend,
			todaysMoney: balance,
			ringgitOfTheYear: inRinggitOfTheYear(balance, inflation, years),
			parts: {
				savingsNow,
				employee,
				employer,
				dividends: balance - savingsNow - employee - employer,
			},
			path,
		};
	};
	const scenarios = {
		low: scenario(dividends.lowest),
		median: scenario(dividends.median),
		high: scenario(dividends.highest),
	};
	return {
		reason: null,
		years,
		rulesYear,
		inflation,
		scenarios,
		side: sideOf(
			[scenarios.low, scenarios.median, scenarios.high].map(
				(s) => s.todaysMoney,
			),
			tiers.basic.amount,
		),
		tiers,
	};
}
