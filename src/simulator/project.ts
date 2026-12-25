// The Simulator's working (#317; spec #306 stories 66 to 83, "Projection"; ADR-0011; decisions #278,
// #279, #280): every projectable What you own entry at one retirement age the person sets, added up
// year by year, in today's money, from src/projection/item.ts's year. Figures and codes only; the
// screen supplies every word. Money is whole sen and rates are whole basis points.
//
// - Retirement age: above the person's age, up to 100. When the age has reached it there's no
//   projection, and it's never changed for the person (ADR-0011).
// - Salary increase: the person's own yearly rise in ringgit, 0.00% to 20.00%. It's worked in today's
//   money: each year the pay EPF counts (the saved salary, with any
//   allowances and commission it counts, #561) is the saved one x ((1 + rise) / (1 + inflation))^year, rounded half
//   up to the sen, so a threshold such as RM5,000.00 is crossed only by real growth. EPF's
//   contributions are worked out again each year from that salary under the latest rules in law, at
//   that year's age: 0% from the employee and 4% from the employer from 60 (Part E), none from 75
//   (src/breakdown/rules.ts). All 12 months go into the accounts, as on What you own.
// - EPF's contributions, and its voluntary contribution a month, stop at the retirement age or at 75,
//   whichever comes first (decision #279, 14; ADR-0011), through src/projection/item.ts's
//   `epfAdditions`, which What you own's EPF entry uses too (CR317-1).
// - With a salary saved and no EPF entry on What you own, EPF is projected from the salary alone,
//   starting from RM 0, and the page says so (PM317-3; owner question 5).
// - Retiring before 55, EPF grows on by dividends only to 55 and to 60, when it can be taken out.
// - EPF's tiers at 60 (Basic, Adequate, Enhanced) come back only when the retirement age is 60,
//   marked at 60 beside EPF's own line, never across the total (PM317-1). What's set against them
//   is EPF retirement savings as Your map works them out (CONTEXT.md; ADR-0007): Your map's own
//   `projection`, from the same Akaun Persaraan figure (`retirementSavings`), so the two pages
//   never give two figures for it.
// - No drawdown, no goal-seeking: it stops at the retirement age.
//
// Every entry that can be projected is in the total, each on its basis (What you own's: a published
// record's range, the person's own rate, a deposit's rate), unless its include box is off (#318;
// #284, 7): then it's left out of the total, the chart and EPF's lines, and still listed with its
// own figure. What-if figures (#318; #284, 9; ADR-0011) change an entry here only: an extra amount a
// month (for EPF, added to its voluntary contribution, so it stops at 75 too) and a rate, which
// takes the place of the entry's basis and projects an entry waiting for a rate. They are passed in,
// never read from or written to storage. Things (property, vehicles, other things) are listed, never
// projected.

import { countedPay, type Details, type Sen, type Year } from "#/breakdown";
import { EPF_STOPS_AT_AGE, epf } from "#/breakdown/rules";
import {
	inRinggitOfTheYear,
	projection,
	type Savings,
	type Tiers,
	tiersFor,
} from "#/projection";
import { INFLATION_BP } from "#/projection/data";
import {
	epfAdditions,
	type ItemInput,
	itemPath,
	PROJECTION_MAX,
	type Rates,
	RETIREMENT_AGE_DEFAULT,
} from "#/projection/item";
import { countsCommission } from "#/salary/facts";
import { countedValue } from "#/what-you-own/calculate";
import {
	accountsAt,
	pastYearLimit,
	retirementSavings,
	voluntaryYearCap,
} from "#/what-you-own/epf";
import type { EpfItem, Item } from "#/what-you-own/index";
import { isEpfItem } from "#/what-you-own/index";
import {
	type Basis,
	basisOf,
	isProjectable,
	rangeFor,
} from "#/what-you-own/projections";
import { extraMax } from "./limits";
import type { PartKey, SavedSimulator } from "./storage";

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
 * Retirement age 60 (What you own's until it's changed), a salary increase at the inflation rate,
 * so the salary keeps today's buying power and EPF matches What you own until the person changes
 * it (owner, 2026-12-14), and Petawang's average of DOSM's yearly rates for inflation (ADR-0011).
 */
export const SIMULATOR_DEFAULTS: Readonly<SimulatorSettings> = Object.freeze({
	retire: RETIREMENT_AGE_DEFAULT,
	raise: INFLATION_BP,
	inflation: INFLATION_BP,
	compare: null,
	off: Object.freeze([]) as readonly PartKey[],
});

/** An entry's include box's key: its id, or "epf" for EPF, What you own's entry or the salary's. */
export const partKey = (item: Item | null): PartKey =>
	item === null || isEpfItem(item) ? "epf" : item.id;

/**
 * One entry's what-if figures (#318): tried here only, never saved anywhere (ADR-0011). Either may
 * be left out.
 */
export interface WhatIf {
	/**
	 * Added each month on top of What you own's figures, whole sen, 0 to `extraMax`: RM 100,000.00,
	 * or for EPF what's left of it after the voluntary amount.
	 */
	extra?: Sen;
	/** A rate a year in place of the entry's basis, basis points, within the entry's own-rate limits. */
	rate?: number;
}

/** The what-if figures by `String(partKey)`. */
export type WhatIfs = Readonly<Record<string, WhatIf>>;

/** What an entry is projected on here: What you own's basis, or a what-if rate. */
export type PartBasis = Basis | { basis: "what-if"; rate: number };

/** One line of the list of what's in the total (#318; copy §13). */
export interface Part {
	key: PartKey;
	/** What you own's entry; null for EPF from the salary alone. */
	item: Item | null;
	/**
	 * Projected; waiting for a rate (a market item without the person's rate, or a deposit
	 * without its own); or a thing, which is never projected.
	 */
	state: "projected" | "needs-rate" | "thing";
	/** Projected with its include box on: in the total and the chart. */
	included: boolean;
	/** What it's projected on; null unless projected. */
	basis: PartBasis | null;
	/** Its value now, as What you own counts it. */
	now: Sen;
	/** What you own's amount a month (EPF's voluntary contribution); 0 for none. */
	monthly: Sen;
	/** The what-if extra a month; 0 for none. */
	extra: Sen;
	/**
	 * EPF only: whether its voluntary amount and extra, by any route but i-Topup, were counted only
	 * up to EPF's yearly limit (#445).
	 */
	yearCapped: boolean;
	/** At the retirement age, today's money, included or not; null unless projected. */
	at: Three | null;
}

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

/** EPF's own part: What you own's EPF entry, or, without one, EPF from the salary alone. */
export interface EpfPart {
	/** Whether contributions from a saved salary are in it. */
	withSalary: boolean;
	/** Whether those contributions count commission, which can change each month (#568). */
	withCommission: boolean;
	/**
	 * True when What you own has no EPF entry: EPF is projected from the salary alone, starting from
	 * RM 0 (PM317-3).
	 */
	fromZero: boolean;
	/** EPF alone, every account, in the middle scenario, from now to the retirement age: the dotted line. */
	path: Sen[];
	/** EPF alone at the retirement age, every account, today's money. */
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
	/**
	 * Nothing in the total: nothing on What you own projects (nothing added, or only things, or
	 * entries waiting for a rate), or every include box is off (`off`).
	 */
	| {
			state: "nothing";
			age: number;
			retire: number;
			reason: "none" | "off";
			parts: Part[];
	  }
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
	/** How many of What you own's entries are in the total. */
	count: number;
	/** Every entry, in What you own's order, then EPF from the salary alone (#318). */
	parts: Part[];
	/** EPF's part; null when What you own has no EPF projected. */
	epf: EpfPart | null;
	/** EPF's tiers at 60: only when the retirement age is 60 and EPF is in (ADR-0011). */
	tiers: Tiers | null;
	/**
	 * With the tiers: EPF retirement savings at 60 as Your map works them out (Akaun Persaraan, on
	 * EPF's own assumptions, ADR-0007), low and high, exact. Null without a salary saved or an EPF
	 * entry, as Your map then has no figure.
	 */
	yourMap: { low: Sen; high: Sen } | null;
	/** What you own's entries that aren't projected: things, and entries waiting for a rate. */
	skipped: number;
	/** True when the retirement age is past 75 and EPF is in: its contributions stopped at 75. */
	stopsAt75: boolean;
	/**
	 * True when a figure reached `PROJECTION_MAX` and stopped there: an entry's, the total's (capped
	 * too), or the total in ringgit of the year (CR317-10, as What you own's CR316-1).
	 */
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
	// The pay EPF counts, so the increase applies to allowances and commission too (#561).
	const counted = countedPay(details, rulesYear).epf;
	return Array.from({ length: years }, (_, i) => {
		const salary = salaryIn(counted, settings.raise, settings.inflation, i);
		const { employee, employer } = epf(salary, age + i, rulesYear);
		return (employee + employer) * 12;
	});
}

/** An entry's paths at its three rates. `item` is null for EPF from the salary alone. */
interface Projected {
	item: Item | null;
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
	whatIfs: WhatIfs = {},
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

	const run = (item: Item | null, rates: Rates, itemInput: ItemInput) => {
		const [low, median, high] =
			rates.basis === "own"
				? [rates.rate, rates.rate, rates.rate]
				: [rates.range.lowest, rates.range.median, rates.range.highest];
		const medianPath = itemPath(itemInput, median);
		return {
			item,
			rates,
			input: itemInput,
			paths: {
				low: low === median ? medianPath : itemPath(itemInput, low),
				median: medianPath,
				high: high === median ? medianPath : itemPath(itemInput, high),
			},
		};
	};

	const off = new Set<PartKey>(settings.off);
	const projected: Projected[] = [];
	const parts: Part[] = [];
	let skipped = 0;
	// Projects one entry, on its basis or its what-if rate, and lists it.
	const add = (item: Item | null, on: Basis | null) => {
		const key = partKey(item);
		const whatIf = whatIfs[String(key)] ?? {};
		const now = item === null ? 0 : countedValue(item);
		const epfItem = item !== null && isEpfItem(item) ? item : null;
		const monthly = epfItem?.monthly ?? 0;
		// EPF's extra and its voluntary amount together stay within the voluntary limit (CR318-7).
		const extra = Math.min(whatIf.extra ?? 0, extraMax(key, monthly));
		const base = { key, item, now, monthly, extra, yearCapped: false };
		if (item !== null && !isProjectable(item.kind)) {
			skipped++;
			parts.push({
				...base,
				state: "thing",
				included: false,
				basis: null,
				at: null,
			});
			return;
		}
		const basis: PartBasis | null =
			whatIf.rate !== undefined ? { basis: "what-if", rate: whatIf.rate } : on;
		if (basis === null) {
			skipped++;
			parts.push({
				...base,
				state: "needs-rate",
				included: false,
				basis: null,
				at: null,
			});
			return;
		}
		const rates: Rates =
			basis.basis === "record"
				? {
						basis: "record",
						range: rangeFor(basis.record, basis.classB, savings),
					}
				: { basis: "own", rate: basis.rate };
		const isEpf = key === "epf";
		// EPF's extra goes with its voluntary amount, by its route: any but i-Topup counts up to EPF's
		// yearly limit, as the limit line on the entry says (#445; CR318-7).
		const route = epfItem?.route;
		const entry = run(item, rates, {
			now,
			// EPF's extra goes with its voluntary amount, so it stops at 75 too.
			yearly: isEpf
				? epfAdditions(
						yearly,
						monthly + extra,
						age,
						years,
						voluntaryYearCap(route),
					)
				: [],
			monthly: isEpf ? 0 : extra,
			rates,
			years,
			inflation,
		});
		const included = !off.has(key);
		parts.push({
			...base,
			state: "projected",
			included,
			basis,
			at: at(entry.paths, years),
			yearCapped:
				isEpf &&
				pastYearLimit(monthly + extra, route) &&
				age < EPF_STOPS_AT_AGE,
		});
		if (included) projected.push(entry);
	};
	for (const item of items)
		add(item, isProjectable(item.kind) ? basisOf(item) : null);
	const epfItem = items.find(isEpfItem) ?? null;
	// No EPF entry, but a salary saved: EPF from the salary alone, from RM 0 (PM317-3).
	if (epfItem === null && yearly !== null)
		add(null, { basis: "record", record: "epf", classB: false });
	const count = projected.filter((each) => each.item !== null).length;
	if (projected.length === 0)
		return {
			state: "nothing",
			age,
			retire,
			reason: parts.some((part) => part.state === "projected") ? "off" : "none",
			parts,
		};

	// The total is capped as each entry is, so it never shows past what the page works out.
	const path: SimulatedPoint[] = Array.from({ length: years + 1 }, (_, i) => {
		const sum = (key: keyof Three) =>
			Math.min(
				PROJECTION_MAX,
				projected.reduce((total, each) => total + each.paths[key][i], 0),
			);
		return {
			age: age + i,
			low: sum("low"),
			median: sum("median"),
			high: sum("high"),
		};
	});
	const last = path[years];
	const total: Three = { low: last.low, median: last.median, high: last.high };

	const epfEntry =
		projected.find((each) => partKey(each.item) === "epf") ?? null;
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
		epfPart = {
			withSalary: yearly !== null,
			withCommission: details !== null && countsCommission(details),
			fromZero: epfEntry.item === null,
			path: epfEntry.paths.median,
			at: end,
			later,
		};
	}

	const tiers = epfPart && retire === TIERS_AGE ? tiersFor(year) : null;
	const nominal = (amount: Sen) =>
		Math.min(PROJECTION_MAX, inRinggitOfTheYear(amount, inflation, years));
	const ringgitOfTheYear: Three = {
		low: nominal(total.low),
		median: nominal(total.median),
		high: nominal(total.high),
	};
	return {
		state: "projected",
		age,
		retire,
		years,
		inflation,
		path,
		at: total,
		ringgitOfTheYear,
		count,
		parts,
		skipped,
		epf: epfPart,
		tiers,
		yourMap:
			tiers && epfItem && details
				? yourMapAt60(epfItem, details, age, savings, year, rulesYear)
				: null,
		stopsAt75: epfPart !== null && retire > EPF_STOPS_AT_AGE,
		beyond:
			projected.some((each) =>
				each.paths.high.some((amount) => amount >= PROJECTION_MAX),
			) ||
			path.some((point) => point.high >= PROJECTION_MAX) ||
			ringgitOfTheYear.high >= PROJECTION_MAX,
	};
}

/**
 * EPF retirement savings at 60 as Your map works them out (ADR-0007): Your map's `projection`, from
 * the EPF entry's Akaun Persaraan (Akaun 55 and Akaun Emas from 55), as Your map reads it
 * (`accountsAt`, `retirementSavings`), on EPF's own assumptions: the salary at today's buying power
 * and DOSM's average inflation, whatever the Simulator's settings. Null when Your map has none.
 */
export function yourMapAt60(
	item: EpfItem,
	details: Details,
	age: number,
	savings: Savings,
	year: number,
	rulesYear: Year,
): { low: Sen; high: Sen } | null {
	const { accounts } = accountsAt(item.epf, age, item.combined);
	const result = projection({ ...details, age }, retirementSavings(accounts), {
		savings,
		year,
		rulesYear,
	});
	if (result.reason !== null) return null;
	return {
		low: result.scenarios.low.todaysMoney,
		high: result.scenarios.high.todaysMoney,
	};
}

/**
 * The first age from which the middle scenario stays at or above the amount to compare with, through
 * the end of `path`, or null when it ends below it (#318; ADR-0011; copy §12; CR318-1). A path that
 * rises past the amount and falls back under it by the end isn't counted: the age agrees with the
 * figure at the retirement age beside it. `path` is the total unrounded (QA318-2), so an amount
 * within RM500 above a figure isn't counted as reached because the figure shows rounded up to it.
 * The first age is the values as typed: an amount already reached then is reached "now". Nothing
 * here works out what would reach it.
 */
export function reachedAt(
	path: readonly { age: number; median: Sen }[],
	compare: Sen,
): number | null {
	const last = path.at(-1);
	if (last === undefined || last.median < compare) return null;
	let from = path.length - 1;
	while (from > 0 && path[from - 1].median >= compare) from--;
	return path[from].age;
}
