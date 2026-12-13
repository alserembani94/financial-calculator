// One What you own entry projected to the retirement age (spec #306, "Projection", stories 61 to 65;
// decision #278; ADR-0003 as amended 2026-12-12). It extends the retirement projection (./index.ts,
// ADR-0007) rather than starting a second engine: the same year, in today's money, in integers.
//
// Money is whole sen and rates are whole basis points. Each whole year from now to the retirement
// age:
//   balance = (balance x (10000 + r) + added x (10000 + r/2)) / (10000 + i),
// worked in integers (BigInt) and rounded half up to the sen once, at the end of the year (`yearOn`).
// `added` is the year's contributions in today's money: 12 x the monthly amount, plus what else the
// caller adds for that year (EPF's from the salary). The year's own contributions earn half a year's
// rate, as EPF's do. `r` is the rate, `i` inflation: working in today's money takes inflation off
// every year, so a rate below inflation shrinks the balance.
//
// A range (published record) runs three times, at its lowest, median and highest rate; the person's
// own rate runs once, and its three outcomes are the same. Each outcome is also given in ringgit of
// the year the person reaches the retirement age, for display only (ADR-0003: today's money and the
// nominal amount).
//
// The value now is the one typed, at its own "as at" month: never grown to today (decision #282, 9).
// The first year starts now.
//
// A figure past `PROJECTION_MAX` (RM 1,000,000,000,000.00) stops there and says so (`beyond`): 50
// entries at that much still add up to a safe integer, so no total can lose a sen to floating point.

import type { Sen } from "../breakdown";
import type { Scenarios } from "./data";

/** The most a projected figure shows: RM 1,000,000,000,000.00. Past it, `beyond` is true. */
export const PROJECTION_MAX: Sen = 100_000_000_000_000;

/** The retirement age What you own projects to until the Simulator changes it (ADR-0011). */
export const RETIREMENT_AGE_DEFAULT = 60;

/** A published record's range, or the person's own rate (decision #278, 6 and 7). */
export type Rates =
	| { basis: "record"; range: Scenarios }
	| { basis: "own"; rate: number };

export interface ItemInput {
	/** The value now, as typed: whole sen, 0 or more. */
	now: Sen;
	/** Added each month, in today's money; 0 or none for nothing. */
	monthly?: Sen;
	/**
	 * Added in each year besides the monthly amount, in today's money: one entry per year, from the
	 * first. EPF's contributions from the salary. Missing years add nothing.
	 */
	yearly?: readonly Sen[];
	rates: Rates;
	/** Whole years to the retirement age, 0 or more. */
	years: number;
	/** Inflation, basis points, above -100%. */
	inflation: number;
}

export interface Outcome {
	/** The rate used, basis points. */
	rate: number;
	/** At the retirement age, in today's money. */
	todaysMoney: Sen;
	/** The same in ringgit of that year: for display only. */
	ringgitOfTheYear: Sen;
	/** True when either figure reached `PROJECTION_MAX` and stopped there. */
	beyond: boolean;
}

export interface ItemProjection {
	years: number;
	inflation: number;
	basis: Rates["basis"];
	low: Outcome;
	median: Outcome;
	high: Outcome;
	/**
	 * A positive rate below inflation (decision #278, 13): the person's own rate, or the record's
	 * highest, is above 0% and below the inflation used, so in today's money the value falls.
	 */
	belowInflation: boolean;
}

/** n / d to the nearest whole number, halves up, for n >= 0 and d > 0. */
const divHalfUp = (n: bigint, d: bigint) => (2n * n + d) / (2n * d);

const CAP = BigInt(PROJECTION_MAX);

/**
 * True when a positive rate is below inflation: the line "In today's money this falls" (copy
 * §10.3). A rate of 0% or less falls too, but no line explains it (decision #278, 13).
 */
export function belowInflation(rates: Rates, inflation: number): boolean {
	const top = rates.basis === "own" ? rates.rate : rates.range.highest;
	return top > 0 && top < inflation;
}

/**
 * Whole years from `age` to `retirementAge`, or null with no age, or when the age has reached it:
 * then nothing is projected (ADR-0011).
 */
export function yearsTo(
	age: number | null,
	retirementAge: number,
): number | null {
	if (age === null || !Number.isInteger(age)) return null;
	return age < retirementAge ? retirementAge - age : null;
}

function outcome(input: ItemInput, rate: number): Outcome {
	const { now, monthly = 0, yearly = [], years, inflation } = input;
	const r = BigInt(rate);
	const i = BigInt(inflation);
	let balance = BigInt(now);
	let beyond = false;
	for (let year = 0; year < years && !beyond; year++) {
		const added = BigInt(monthly) * 12n + BigInt(yearly[year] ?? 0);
		const grown = balance * (20000n + 2n * r) + added * (20000n + r);
		balance = divHalfUp(grown, 2n * (10000n + i));
		if (balance >= CAP) {
			balance = CAP;
			beyond = true;
		}
	}
	let nominal = CAP;
	if (!beyond) {
		const n = BigInt(years);
		nominal = divHalfUp(balance * (10000n + i) ** n, 10000n ** n);
		if (nominal >= CAP) {
			nominal = CAP;
			beyond = true;
		}
	}
	return {
		rate,
		todaysMoney: Number(balance),
		ringgitOfTheYear: Number(nominal),
		beyond,
	};
}

/** Projects one entry to the retirement age, in today's money (see the top of this file). */
export function projectItem(input: ItemInput): ItemProjection {
	const { now, monthly = 0, yearly = [], years, inflation, rates } = input;
	if (!Number.isSafeInteger(now) || now < 0)
		throw new RangeError("projectItem: the value now is whole sen, 0 or more");
	if (!Number.isSafeInteger(monthly) || monthly < 0)
		throw new RangeError(
			"projectItem: a monthly amount is whole sen, 0 or more",
		);
	if (yearly.some((sen) => !Number.isSafeInteger(sen) || sen < 0))
		throw new RangeError(
			"projectItem: a year's amount is whole sen, 0 or more",
		);
	if (!Number.isInteger(years) || years < 0)
		throw new RangeError("projectItem: years are whole, 0 or more");
	if (!Number.isInteger(inflation) || inflation <= -10_000)
		throw new RangeError(
			"projectItem: inflation is whole basis points, above -100%",
		);
	const all =
		rates.basis === "own"
			? [rates.rate]
			: [rates.range.lowest, rates.range.median, rates.range.highest];
	if (all.some((rate) => !Number.isInteger(rate) || rate <= -10_000))
		throw new RangeError(
			"projectItem: a rate is whole basis points, above -100%",
		);
	// One run for the person's own rate: its three outcomes are the same.
	const one = rates.basis === "own" ? outcome(input, rates.rate) : null;
	const [low, median, high] = one
		? [one, one, one]
		: all.map((rate) => outcome(input, rate));
	return {
		years,
		inflation,
		basis: rates.basis,
		low,
		median,
		high,
		belowInflation: belowInflation(rates, inflation),
	};
}
