// PROTOTYPE (#63), throwaway. Rough projection for the layout prototype only: floats, rounded
// for display. The real one is specified in #62 (whole sen, basis points, golden cases).
import { breakdown, DEFAULT_OPTIONS, type Sen } from "#/breakdown";

export const INFLATION = 0.0177; // DOSM CPI 2016-2025, compound (#59)
export const SCENARIOS = {
	conventional: [0.052, 0.059, 0.069],
	syariah: [0.0475, 0.0565, 0.064],
} as const; // EPF dividends, lowest/median/highest of 10 declared years (#58)
export const TIERS = { basic: 27_000_000, adequate: 65_000_000, enhanced: 130_000_000 }; // sen, 2026 (#60)

export interface ScenarioResult {
	rate: number;
	today: Sen;
	future: Sen;
	parts: { savings: Sen; you: Sen; employer: Sen; dividends: Sen };
	/** Balance in today's money at each age from now to 60: path[0] is now. */
	path: Sen[];
}

export function project(
	salary: Sen,
	age: number,
	savingsNow: Sen,
	kind: keyof typeof SCENARIOS,
): ScenarioResult[] {
	return SCENARIOS[kind].map((d) => {
		let bal = savingsNow;
		let you = 0;
		let employer = 0;
		const path: number[] = [savingsNow];
		for (let a = age; a < 60; a++) {
			const b = breakdown(
				{ salary, age: a, status: "single", children: 0 },
				DEFAULT_OPTIONS,
			);
			const share = a < 55 ? 0.75 : 1;
			const y = b.epf.employee * 12 * share;
			const e = b.epf.employer * 12 * share;
			you += y;
			employer += e;
			bal = (bal * (1 + d) + (y + e) * (1 + d / 2)) / (1 + INFLATION);
			path.push(Math.round(bal));
		}
		const n = 60 - age;
		return {
			rate: d,
			today: Math.round(bal),
			future: Math.round(bal * (1 + INFLATION) ** n),
			parts: {
				savings: savingsNow,
				you: Math.round(you),
				employer: Math.round(employer),
				dividends: Math.round(bal - savingsNow - you - employer),
			},
			path,
		};
	});
}

export type Side = "above-all" | "below-all" | "depends";
export const sideOf = (r: ScenarioResult[]): Side =>
	r.every((x) => x.today >= TIERS.basic)
		? "above-all"
		: r.every((x) => x.today < TIERS.basic)
			? "below-all"
			: "depends";

/** EPF's Basic Savings by age in 2026, sen (HLAM FAQ, secondary; our data file). 60 is KWSP's. */
export const BASIC_BY_AGE: Record<number, Sen> = {
	30: 2_630_000, 35: 4_700_000, 40: 7_400_000, 45: 10_800_000, 50: 15_000_000, 55: 20_300_000, 60: 27_000_000,
};
