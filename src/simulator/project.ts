// The Simulator's working (#317; spec #306 stories 66 to 83, "Projection"; ADR-0011; decisions #278,
// #279, #280): every projectable What you own entry at one retirement age the person sets, added up
// year by year, in today's money, from src/projection/item.ts's year. Figures and codes only; the
// screen supplies every word. Money is whole sen and rates are whole basis points.
//
// - Retirement age: above the person's age, up to 100. When the age has reached it there's no
//   projection, and it's never changed for the person (ADR-0011).
// - Salary increase: the person's own yearly rise in ringgit, 0.00% to 20.00%. It's worked in today's
//   money: each year the salary is the saved one x ((1 + rise) / (1 + inflation))^year, rounded half
//   up to the sen, so a threshold such as RM5,000.00 is crossed only by real growth. EPF's
//   contributions are worked out again each year from that salary under the latest rules in law, at
//   that year's age: 0% from the employee and 4% from the employer from 60 (Part E), none from 75
//   (src/breakdown/rules.ts). All 12 months go into the accounts, as on What you own.
// - EPF's contributions, and its voluntary contribution a month, stop at the retirement age or at 75,
//   whichever comes first (decision #279, 14; ADR-0011).
// - Retiring before 55, EPF grows on by dividends only to 55 and to 60, when it can be taken out.
// - EPF's tiers at 60 (Basic, Adequate, Enhanced) come back only when the retirement age is 60.
// - No drawdown, no goal-seeking: it stops at the retirement age.
//
// Every entry that can be projected is in the total, each on its basis (What you own's: a published
// record's range, the person's own rate, a deposit's rate). Include boxes and what-if figures come
// with #318.

import type { Details, Sen, Year } from "#/breakdown";
import { EPF_STOPS_AT_AGE, epf } from "#/breakdown/rules";
import {
	inRinggitOfTheYear,
	type Savings,
	type Tiers,
	tiersFor,
} from "#/projection";
import { INFLATION_BP } from "#/projection/data";
import {
	type ItemInput,
	itemPath,
	PROJECTION_MAX,
	type Rates,
	RETIREMENT_AGE_DEFAULT,
} from "#/projection/item";
import { countedValue } from "#/what-you-own/calculate";
import type { Item } from "#/what-you-own/index";
import { isEpfItem } from "#/what-you-own/index";
import { basisOf, isProjectable, rangeFor } from "#/what-you-own/projections";
import { type SavedSimulator, SETTING_LIMITS } from "./storage";

/** The latest retirement age it takes: a typing guard (ADR-0011). */
export const RETIRE_MAX = SETTING_LIMITS.retire[1];
/** EPF can be taken out from these ages (ADR-0011): shown when retiring before 55. */
export const EPF_OUT_AGES = [55, 60] as const;
/** EPF's tiers are measured at this age only (ADR-0007, ADR-0011). */
export const TIERS_AGE = 60;

/**
 * What the person sets on the Simulator, as saved (./storage.ts): retirement age in whole years,
 * salary increase and inflation a year in basis points. The limits are `SETTING_LIMITS`: salary
 * increase 0.00% to 20.00% (decision #280, 4); inflation 0.00% to 20.00%, as the prototype (#284)
 * had it, which the spec doesn't set (copy §27, owner question).
 */
export type SimulatorSettings = SavedSimulator;

/**
 * Retirement age 60 (What you own's until it's changed), no salary increase, and Petawang's average
 * of DOSM's yearly rates for inflation (ADR-0011).
 */
export const SIMULATOR_DEFAULTS: Readonly<SimulatorSettings> = Object.freeze({
	retire: RETIREMENT_AGE_DEFAULT,
	raise: 0,
	inflation: INFLATION_BP,
});

/** What the working reads besides the settings. */
export interface SimulatorInput {
	/** What you own's items, as saved. */
	items: readonly Item[];
	/** The person's age, whole years; null with none saved. */
	age: number | null;
	/** Salary's saved details, for EPF's contributions; null with no salary saved. */
	details: Details | null;
	/** EPF's dividend record: Salary's saved option. */
	savings: Savings;
	/** The rules year every year's contributions follow: the latest in law. */
	rulesYear: Year;
	/** The calendar year now: picks Basic Savings at 60. */
	year: number;
}

/** The three scenarios' amounts. An own rate's three are the same. */
export interface Three {
	low: Sen;
	median: Sen;
	high: Sen;
}

/** One age on the total's path, in today's money. */
export interface SimulatedPoint extends Three {
	age: number;
}

/** EPF's own part, when What you own has EPF. */
export interface EpfPart {
	/** Whether contributions from a saved salary are in it. */
	withSalary: boolean;
	/** EPF alone at the retirement age, today's money. */
	at: Three;
	/**
	 * Retiring before 55: EPF in the middle scenario at 55 and at 60, grown by dividends only after
	 * the retirement age (ADR-0011). Null otherwise.
	 */
	later: { at55: Sen; at60: Sen } | null;
}

export type Simulation =
	/** No age saved on Salary or given on EPF's form: nothing can be projected. */
	| { state: "no-age" }
	/** The age has reached the retirement age: no projection until it's changed (ADR-0011). */
	| { state: "not-above"; age: number; retire: number }
	/** Nothing on What you own projects: nothing added, or only things, or entries waiting for a rate. */
	| { state: "nothing"; age: number; retire: number }
	| Simulated;

export interface Simulated {
	state: "projected";
	age: number;
	retire: number;
	/** Whole years to the retirement age. */
	years: number;
	inflation: number;
	/** From now (the values as typed) to the retirement age, one point a year. */
	path: SimulatedPoint[];
	/** The total at the retirement age: the path's last point. */
	at: Three;
	/** The same in ringgit of that year: for display only. */
	ringgitOfTheYear: Three;
	/** How many entries are in the total. */
	count: number;
	/** EPF's part; null when What you own has no EPF projected. */
	epf: EpfPart | null;
	/** EPF's tiers at 60: only when the retirement age is 60 and EPF is in (ADR-0011). */
	tiers: Tiers | null;
	/** True when the retirement age is past 75 and EPF is in: its contributions stopped at 75. */
	stopsAt75: boolean;
	/** True when a figure reached `PROJECTION_MAX` and stopped there. */
	beyond: boolean;
}

/** n / d to the nearest whole number, halves up, for n >= 0 and d > 0. */
const divHalfUp = (n: bigint, d: bigint) => (2n * n + d) / (2n * d);

/**
 * The most a grown salary is taken as: RM 1,000,000,000.00 a month. Far past any salary, it keeps
 * EPF's formula (salary x rate in basis points) inside safe whole numbers at 20% a year for 85 years.
 */
export const GROWN_SALARY_MAX: Sen = 100_000_000_000;

/**
 * The salary `years` from now in today's money: the saved salary grown by `raise` a year and
 * deflated by `inflation` a year, rounded half up to the sen once; at most `GROWN_SALARY_MAX`.
 */
export function salaryIn(
	salary: Sen,
	raise: number,
	inflation: number,
	years: number,
): Sen {
	const n = BigInt(years);
	const grown = divHalfUp(
		BigInt(salary) * (10_000n + BigInt(raise)) ** n,
		(10_000n + BigInt(inflation)) ** n,
	);
	return grown >= BigInt(GROWN_SALARY_MAX) ? GROWN_SALARY_MAX : Number(grown);
}

/**
 * EPF's contributions from the saved salary for each year from the person's age to the retirement
 * age, in today's money: employee and employer, 12 months, from the salary grown as `salaryIn`
 * says, at that year's age, under `rulesYear`. Nothing from 75 (the rules say so).
 */
export function contributionsByYear(
	details: Details,
	age: number,
	years: number,
	settings: Pick<SimulatorSettings, "raise" | "inflation">,
	rulesYear: Year,
): Sen[] {
	return Array.from({ length: years }, (_, i) => {
		const salary = salaryIn(
			details.salary,
			settings.raise,
			settings.inflation,
			i,
		);
		const { employee, employer } = epf(salary, age + i, rulesYear);
		return (employee + employer) * 12;
	});
}

/** An entry's paths at its three rates, or null when it isn't projected. */
interface Projected {
	item: Item;
	paths: Record<keyof Three, Sen[]>;
	rates: Rates;
	input: ItemInput;
}

const at = (paths: Record<keyof Three, Sen[]>, i: number): Three => ({
	low: paths.low[i],
	median: paths.median[i],
	high: paths.high[i],
});

/** Works out the Simulator's figures (see the top of this file). */
export function simulate(
	input: SimulatorInput,
	settings: SimulatorSettings,
): Simulation {
	const { items, age, details, savings, rulesYear, year } = input;
	const { retire, inflation } = settings;
	if (age === null || !Number.isInteger(age)) return { state: "no-age" };
	if (age >= retire) return { state: "not-above", age, retire };
	const years = retire - age;
	// EPF's contributions and voluntary amount stop at the retirement age or 75 (`years` covers the
	// first; the second is each year's age).
	const yearly =
		details === null
			? null
			: contributionsByYear(details, age, years, settings, rulesYear);

	const projected: Projected[] = [];
	for (const item of items) {
		if (!isProjectable(item.kind)) continue;
		const on = basisOf(item);
		if (on === null) continue;
		const rates: Rates =
			on.basis === "record"
				? { basis: "record", range: rangeFor(on.record, on.classB, savings) }
				: { basis: "own", rate: on.rate };
		const epfItem = isEpfItem(item) ? item : null;
		const voluntary = epfItem?.monthly ?? 0;
		const itemInput: ItemInput = {
			now: countedValue(item),
			yearly: epfItem
				? Array.from(
						{ length: years },
						(_, i) =>
							(yearly?.[i] ?? 0) +
							(age + i < EPF_STOPS_AT_AGE ? voluntary * 12 : 0),
					)
				: [],
			rates,
			years,
			inflation,
		};
		const [low, median, high] =
			rates.basis === "own"
				? [rates.rate, rates.rate, rates.rate]
				: [rates.range.lowest, rates.range.median, rates.range.highest];
		const medianPath = itemPath(itemInput, median);
		projected.push({
			item,
			rates,
			input: itemInput,
			paths: {
				low: low === median ? medianPath : itemPath(itemInput, low),
				median: medianPath,
				high: high === median ? medianPath : itemPath(itemInput, high),
			},
		});
	}
	if (projected.length === 0) return { state: "nothing", age, retire };

	const path: SimulatedPoint[] = Array.from({ length: years + 1 }, (_, i) => {
		const sum = (key: keyof Three) =>
			projected.reduce((total, each) => total + each.paths[key][i], 0);
		return {
			age: age + i,
			low: sum("low"),
			median: sum("median"),
			high: sum("high"),
		};
	});
	const last = path[years];
	const total: Three = { low: last.low, median: last.median, high: last.high };

	const epfEntry = projected.find((each) => isEpfItem(each.item)) ?? null;
	let epfPart: EpfPart | null = null;
	if (epfEntry) {
		const end = at(epfEntry.paths, years);
		// Dividends only after the retirement age, in the middle scenario, to 55 and 60.
		const later =
			retire < EPF_OUT_AGES[0]
				? (() => {
						const rate =
							epfEntry.rates.basis === "own"
								? epfEntry.rates.rate
								: epfEntry.rates.range.median;
						const on = itemPath(
							{
								now: end.median,
								rates: epfEntry.rates,
								years: EPF_OUT_AGES[1] - retire,
								inflation,
							},
							rate,
						);
						return {
							at55: on[EPF_OUT_AGES[0] - retire],
							at60: on[EPF_OUT_AGES[1] - retire],
						};
					})()
				: null;
		epfPart = { withSalary: yearly !== null, at: end, later };
	}

	const nominal = (amount: Sen) =>
		Math.min(PROJECTION_MAX, inRinggitOfTheYear(amount, inflation, years));
	return {
		state: "projected",
		age,
		retire,
		years,
		inflation,
		path,
		at: total,
		ringgitOfTheYear: {
			low: nominal(total.low),
			median: nominal(total.median),
			high: nominal(total.high),
		},
		count: projected.length,
		epf: epfPart,
		tiers: epfPart && retire === TIERS_AGE ? tiersFor(year) : null,
		stopsAt75: epfPart !== null && retire > EPF_STOPS_AT_AGE,
		beyond: projected.some((each) =>
			each.paths.high.some((amount) => amount >= PROJECTION_MAX),
		),
	};
}
