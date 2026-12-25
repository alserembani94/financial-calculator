// The Simulator's working (#317; ADR-0011; spec #306 "Projection"): salary growth, contributions
// stopping at the retirement age or 75, after-60 rates, EPF at 55 and 60 when retiring earlier, the
// tiers only at 60, and the age that isn't above the retirement age.

import { describe, expect, it } from "vitest";
import { type Details, LATEST_YEAR } from "#/breakdown";
import { epf as epfRates } from "#/breakdown/rules";
import { projection } from "#/projection";
import { DIVIDEND_SCENARIOS, INFLATION_BP } from "#/projection/data";
import { itemPath, PROJECTION_MAX, projectItem } from "#/projection/item";
import { SCHEME_RECORDS } from "#/projection/schemes";
import type { EpfItem, Item } from "#/what-you-own/index";
import {
	entryProjection,
	epfYearly,
	type ProjectionSettings,
} from "#/what-you-own/projections";
import {
	contributionsByYear,
	GROWN_SALARY_MAX,
	partKey,
	reachedAt,
	SIMULATOR_DEFAULTS,
	type SimulatorInput,
	type SimulatorSettings,
	salaryIn,
	simulate,
} from "./project";

const RM = (ringgit: number) => Math.round(ringgit * 100);
const details = (salary: number, age = 30): Details => ({
	salary: RM(salary),
	otherPay: [],
	age,
	status: "single",
	children: 0,
});
const epf = (fields: Partial<EpfItem> = {}): EpfItem => ({
	id: 9,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	enteredOn: "2026-12-01",
	epf: { persaraan: RM(30_000), sejahtera: RM(10_000), fleksibel: RM(2_000) },
	...fields,
});
const bank: Item = {
	id: 1,
	kind: "bank",
	name: "",
	asAt: "2026-12",
	value: RM(10_000),
};
const house: Item = {
	id: 2,
	kind: "property",
	name: "",
	asAt: "2026-12",
	value: RM(500_000),
};
const input = (fields: Partial<SimulatorInput> = {}): SimulatorInput => ({
	items: [epf(), bank],
	age: 30,
	details: details(4_000),
	savings: "conventional",
	rulesYear: LATEST_YEAR,
	year: 2026,
	...fields,
});
const set = (fields: Partial<SimulatorSettings> = {}): SimulatorSettings => ({
	...SIMULATOR_DEFAULTS,
	...fields,
});
const projected = (i: SimulatorInput, s: SimulatorSettings) => {
	const result = simulate(i, s);
	if (result.state !== "projected") throw new Error(result.state);
	return result;
};

describe("defaults", () => {
	it("retire at 60, a salary increase at the inflation rate (owner, 2026-12-14), Petawang's average of DOSM's yearly rates", () => {
		expect(SIMULATOR_DEFAULTS).toEqual({
			retire: 60,
			raise: INFLATION_BP,
			inflation: INFLATION_BP,
			compare: null,
			off: [],
		});
	});
});

describe("salary growth, in today's money", () => {
	it("a rise equal to inflation keeps the salary as it is; none lets it fall by inflation", () => {
		expect(salaryIn(RM(4_000), 180, 180, 25)).toBe(RM(4_000));
		// 4,000 / 1.018 = 3,929.27 after a year.
		expect(salaryIn(RM(4_000), 0, 180, 1)).toBe(392_927);
		expect(salaryIn(RM(4_000), 500, 180, 0)).toBe(RM(4_000));
	});

	it("grows by (1 + rise) / (1 + inflation) a year, rounded to the sen once", () => {
		// 4,000 x (1.05 / 1.018)^10 = 5,450.99 (to the sen).
		expect(salaryIn(RM(4_000), 500, 180, 10)).toBe(545_099);
	});

	it("never passes the most a grown salary is taken as", () => {
		expect(salaryIn(RM(100_000), 2_000, 0, 85)).toBe(GROWN_SALARY_MAX);
	});

	it("EPF is worked out again each year from the grown salary: crossing RM5,000 by real growth changes the employer's rate", () => {
		const yearly = contributionsByYear(
			details(4_900),
			30,
			5,
			{ raise: 500, inflation: 180 },
			LATEST_YEAR,
		);
		yearly.forEach((amount, i) => {
			const salary = salaryIn(RM(4_900), 500, 180, i);
			const { employee, employer } = epfRates(salary, 30 + i, LATEST_YEAR);
			expect(amount).toBe((employee + employer) * 12);
		});
		// Year 0 at RM4,900 (employer 13%); year 1 above RM5,000 (employer 12%).
		const first = epfRates(RM(4_900), 30, LATEST_YEAR);
		const secondSalary = salaryIn(RM(4_900), 500, 180, 1);
		const second = epfRates(secondSalary, 31, LATEST_YEAR);
		expect(secondSalary).toBeGreaterThan(RM(5_000));
		expect(first.employer / RM(4_900)).toBeCloseTo(0.13, 2);
		expect(second.employer / secondSalary).toBeCloseTo(0.12, 2);
		expect(second.employer).toBeLessThan(first.employer);
	});

	it("a rise equal to inflation gives What you own's EPF projection exactly", () => {
		const s = set({ raise: INFLATION_BP });
		const result = projected(input({ items: [epf()] }), s);
		const settings: ProjectionSettings = {
			age: 30,
			ageFrom: "salary",
			retirementAge: 60,
			inflation: INFLATION_BP,
			savings: "conventional",
			details: details(4_000),
			rulesYear: LATEST_YEAR,
		};
		const own = entryProjection(epf(), settings, 30, epfYearly(settings, 30));
		if (own?.state !== "projected") throw new Error("not projected");
		expect(result.at).toEqual({
			low: own.projection.low.todaysMoney,
			median: own.projection.median.todaysMoney,
			high: own.projection.high.todaysMoney,
		});
	});

	it("a higher salary increase gives more at the retirement age", () => {
		const flat = projected(input(), set());
		const rising = projected(input(), set({ raise: 400 }));
		expect(rising.at.median).toBeGreaterThan(flat.at.median);
	});
});

describe("contributions stop at the retirement age or 75", () => {
	it("from 75 the rules give no EPF, whatever the salary", () => {
		const yearly = contributionsByYear(
			details(6_000, 70),
			70,
			10,
			{ raise: 0, inflation: 0 },
			LATEST_YEAR,
		);
		expect(yearly.slice(0, 5).every((amount) => amount > 0)).toBe(true);
		expect(yearly.slice(5)).toEqual([0, 0, 0, 0, 0]);
	});

	it("the voluntary contribution stops at 75 too, and EPF grows by dividends only after it", () => {
		const voluntary = epf({ monthly: RM(500), route: "simpan" });
		const result = projected(
			input({ items: [voluntary], details: null, age: 70 }),
			set({ retire: 80 }),
		);
		const range = DIVIDEND_SCENARIOS.conventional;
		const expected = itemPath(
			{
				now: RM(42_000),
				yearly: [...Array(5).fill(RM(6_000)), 0, 0, 0, 0, 0],
				rates: { basis: "record", range },
				years: 10,
				inflation: INFLATION_BP,
			},
			range.median,
		);
		expect(result.path.map((point) => point.median)).toEqual(expected);
		expect(result.stopsAt75).toBe(true);
	});

	it("says so only past 75, and only with EPF", () => {
		expect(projected(input(), set({ retire: 75 })).stopsAt75).toBe(false);
		expect(projected(input(), set({ retire: 76 })).stopsAt75).toBe(true);
		expect(
			projected(input({ items: [bank], details: null }), set({ retire: 90 }))
				.stopsAt75,
		).toBe(false);
	});

	it("contributions stop at an earlier retirement age: the path ends there", () => {
		const result = projected(input(), set({ retire: 45 }));
		expect(result.years).toBe(15);
		expect(result.path).toHaveLength(16);
		expect(result.path.at(-1)?.age).toBe(45);
	});
});

describe("after 60", () => {
	it("the employee pays 0% and the employer 4% (Part E)", () => {
		const yearly = contributionsByYear(
			details(5_000, 59),
			59,
			2,
			{ raise: 0, inflation: 0 },
			LATEST_YEAR,
		);
		const at60 = epfRates(RM(5_000), 60, LATEST_YEAR);
		expect(at60.employee).toBe(0);
		expect(at60.employer).toBe(RM(200));
		expect(yearly[1]).toBe(RM(200) * 12);
		expect(yearly[0]).toBeGreaterThan(yearly[1]);
	});
});

describe("retiring before 55", () => {
	it("shows EPF at 55 and 60, grown by dividends only, in the middle scenario", () => {
		const result = projected(input(), set({ retire: 50 }));
		const epfAt50 = result.epf?.at.median ?? 0;
		const range = DIVIDEND_SCENARIOS.conventional;
		const later = itemPath(
			{
				now: epfAt50,
				rates: { basis: "record", range },
				years: 10,
				inflation: INFLATION_BP,
			},
			range.median,
		);
		expect(result.epf?.later).toEqual({ at55: later[5], at60: later[10] });
		expect(later[10]).toBeGreaterThan(later[5]);
		expect(later[5]).toBeGreaterThan(epfAt50);
	});

	it("not from 55, and not without EPF", () => {
		expect(projected(input(), set({ retire: 55 })).epf?.later).toBeNull();
		expect(
			projected(input({ items: [bank], details: null }), set({ retire: 50 }))
				.epf,
		).toBeNull();
	});
});

describe("EPF's tiers", () => {
	it("only at retirement age 60, with EPF in", () => {
		expect(projected(input(), set({ retire: 60 })).tiers).not.toBeNull();
		expect(projected(input(), set({ retire: 59 })).tiers).toBeNull();
		expect(projected(input(), set({ retire: 61 })).tiers).toBeNull();
		expect(
			projected(input({ items: [bank], details: null }), set({ retire: 60 }))
				.tiers,
		).toBeNull();
	});

	it("are set against EPF retirement savings as Your map works them out, never the total (PM317-1, CR317-3)", () => {
		const s = set({ raise: 900, inflation: 300 });
		const result = projected(input(), s);
		// Your map's own projection: Akaun Persaraan only, on EPF's own assumptions, whatever the
		// Simulator's settings.
		const map = projection(details(4_000), RM(30_000), {
			savings: "conventional",
			year: 2026,
		});
		if (map.reason !== null) throw new Error(map.reason);
		expect(result.yourMap).toEqual({
			low: map.scenarios.low.todaysMoney,
			high: map.scenarios.high.todaysMoney,
		});
		// EPF on its own (every account) and the total are other figures.
		expect(result.yourMap?.high).toBeLessThan(result.epf?.at.high ?? 0);
		// None without a salary (Your map has nothing then), or away from 60.
		expect(projected(input({ details: null }), set()).yourMap).toBeNull();
		expect(projected(input(), set({ retire: 59 })).yourMap).toBeNull();
	});

	it("from 55, Your map's figure is Akaun 55 and Akaun Emas together", () => {
		const older = epf({ epf: { akaun55: RM(200_000), emas: RM(50_000) } });
		const result = projected(
			input({ items: [older], age: 56, details: details(4_000, 56) }),
			set(),
		);
		const map = projection(details(4_000, 56), RM(250_000), {
			savings: "conventional",
			year: 2026,
		});
		if (map.reason !== null) throw new Error(map.reason);
		expect(result.yourMap?.low).toBe(map.scenarios.low.todaysMoney);
	});

	it("Basic Savings is this year's figure", () => {
		expect(projected(input(), set()).tiers?.basic.year).toBe(2026);
	});
});

describe("the total", () => {
	it("adds every projected entry, year by year, in each scenario", () => {
		const result = projected(input({ items: [bank], details: null }), set());
		const bankOnly = projectItem({
			now: RM(10_000),
			rates: { basis: "record", range: SCHEME_RECORDS.bank.range },
			years: 30,
			inflation: INFLATION_BP,
		});
		expect(result.at).toEqual({
			low: bankOnly.low.todaysMoney,
			median: bankOnly.median.todaysMoney,
			high: bankOnly.high.todaysMoney,
		});
		const both = projected(input(), set());
		expect(both.at.median).toBe(
			(both.epf?.at.median ?? 0) + bankOnly.median.todaysMoney,
		);
		expect(both.path[0]).toEqual({
			age: 30,
			low: RM(52_000),
			median: RM(52_000),
			high: RM(52_000),
		});
		expect(both.count).toBe(2);
	});

	it("an own rate's three scenarios are the same", () => {
		const result = projected(
			input({
				items: [{ ...bank, ownRate: 300 } as Item],
				details: null,
			}),
			set(),
		);
		expect(result.at.low).toBe(result.at.median);
		expect(result.at.high).toBe(result.at.median);
	});

	it("gives ringgit of the retirement year too", () => {
		const result = projected(input(), set());
		expect(result.ringgitOfTheYear.median).toBeGreaterThan(result.at.median);
	});

	it("without a salary, EPF has no contributions from it, and other entries still project", () => {
		const result = projected(input({ details: null }), set());
		expect(result.epf?.withSalary).toBe(false);
		expect(result.count).toBe(2);
		expect(projected(input(), set()).epf?.withSalary).toBe(true);
	});
});

describe("no projection", () => {
	it("when the age isn't above the retirement age: never changed for the person", () => {
		expect(simulate(input({ age: 60 }), set({ retire: 60 }))).toEqual({
			state: "not-above",
			age: 60,
			retire: 60,
		});
		expect(simulate(input({ age: 62 }), set({ retire: 60 }))).toEqual({
			state: "not-above",
			age: 62,
			retire: 60,
		});
	});

	it("with no age", () => {
		expect(simulate(input({ age: null }), set())).toEqual({ state: "no-age" });
	});

	it("when nothing on What you own projects and no salary is saved: things, or a market item without a rate", () => {
		const unitTrust = {
			id: 3,
			kind: "unittrust",
			name: "",
			asAt: "2026-12",
			units: "100",
			price: "1",
		} as Item;
		expect(
			simulate(input({ items: [house, unitTrust], details: null }), set()),
		).toMatchObject({
			state: "nothing",
			age: 30,
			retire: 60,
			reason: "none",
			parts: [
				{ key: 2, state: "thing", included: false, at: null },
				{ key: 3, state: "needs-rate", included: false, at: null },
			],
		});
		expect(simulate(input({ items: [], details: null }), set()).state).toBe(
			"nothing",
		);
	});
});

describe("EPF from the salary alone (PM317-3)", () => {
	it("with a salary saved and no EPF entry, EPF starts from RM 0 and adds the salary's contributions", () => {
		const result = projected(input({ items: [bank, house] }), set());
		expect(result.epf?.fromZero).toBe(true);
		expect(result.epf?.withSalary).toBe(true);
		expect(result.epf?.path[0]).toBe(0);
		expect(result.count).toBe(1);
		expect(result.skipped).toBe(1);
		const range = DIVIDEND_SCENARIOS.conventional;
		const expected = itemPath(
			{
				now: 0,
				yearly: contributionsByYear(
					details(4_000),
					30,
					30,
					{ raise: INFLATION_BP, inflation: INFLATION_BP },
					LATEST_YEAR,
				),
				rates: { basis: "record", range },
				years: 30,
				inflation: INFLATION_BP,
			},
			range.median,
		);
		expect(result.epf?.path).toEqual(expected);
		// Your map has no figure without EPF savings: the tiers still mark 60.
		expect(result.tiers).not.toBeNull();
		expect(result.yourMap).toBeNull();
	});

	it("even with nothing on What you own", () => {
		const result = projected(input({ items: [] }), set());
		expect(result.count).toBe(0);
		expect(result.epf?.fromZero).toBe(true);
	});

	it("an EPF entry is never doubled by it", () => {
		const result = projected(input(), set());
		expect(result.epf?.fromZero).toBe(false);
		expect(result.count).toBe(2);
	});
});

describe("the cap (CR317-10)", () => {
	it("caps the total too, and says so when ringgit of the year passes the cap", () => {
		const huge = { ...bank, value: 90_000_000_000_000, ownRate: 1_000 } as Item;
		const result = projected(
			input({ items: [huge, { ...huge, id: 5 }], details: null }),
			set({ retire: 40 }),
		);
		expect(result.at.high).toBe(PROJECTION_MAX);
		expect(result.beyond).toBe(true);
		// Under the cap in today's money, past it in ringgit of the year.
		const near = {
			...bank,
			value: 60_000_000_000_000,
			ownRate: 2_000,
		} as Item;
		const later = projected(
			input({ items: [near], details: null }),
			set({ retire: 90, inflation: 2_000 }),
		);
		expect(later.at.high).toBeLessThan(PROJECTION_MAX);
		expect(later.ringgitOfTheYear.high).toBe(PROJECTION_MAX);
		expect(later.beyond).toBe(true);
		expect(projected(input(), set()).beyond).toBe(false);
	});
});

describe("What you own and the Simulator agree on EPF (CR317-1)", () => {
	it("at retirement age 80, with a voluntary amount, both stop it at 75", () => {
		const voluntary = epf({ monthly: RM(500), route: "simpan" });
		const s = set({ retire: 80, raise: INFLATION_BP });
		const result = projected(input({ items: [voluntary] }), s);
		const settings: ProjectionSettings = {
			age: 30,
			ageFrom: "salary",
			retirementAge: 80,
			inflation: INFLATION_BP,
			savings: "conventional",
			details: details(4_000),
			rulesYear: LATEST_YEAR,
		};
		const own = entryProjection(
			voluntary,
			settings,
			50,
			epfYearly(settings, 50),
		);
		if (own?.state !== "projected") throw new Error("not projected");
		expect(result.epf?.at).toEqual({
			low: own.projection.low.todaysMoney,
			median: own.projection.median.todaysMoney,
			high: own.projection.high.todaysMoney,
		});
	});
});

describe("include boxes (#318; #284, 7)", () => {
	it("an entry whose box is off leaves the total and the path, and is still listed with its own figure", () => {
		const all = projected(input({ details: null }), set());
		const noBank = projected(input({ details: null }), set({ off: [1] }));
		const bankOnly = projected(input({ items: [bank], details: null }), set());
		expect(noBank.path.map((point) => point.median)).toEqual(
			all.path.map((point, i) => point.median - bankOnly.path[i].median),
		);
		expect(noBank.at.median).toBe(all.at.median - bankOnly.at.median);
		expect(noBank.count).toBe(1);
		const listed = noBank.parts.find((part) => part.key === 1);
		expect(listed).toMatchObject({ state: "projected", included: false });
		expect(listed?.at).toEqual(bankOnly.at);
	});

	it("EPF's box off: EPF leaves the total, its dotted line and its tiers", () => {
		const result = projected(input(), set({ off: ["epf"] }));
		expect(result.epf).toBeNull();
		expect(result.tiers).toBeNull();
		expect(result.yourMap).toBeNull();
		expect(result.stopsAt75).toBe(false);
		expect(result.count).toBe(1);
		// EPF from the salary alone has the same box.
		const fromSalary = simulate(
			input({ items: [bank] }),
			set({ off: ["epf"] }),
		);
		expect(fromSalary.state).toBe("projected");
		if (fromSalary.state === "projected") expect(fromSalary.epf).toBeNull();
	});

	it("every box off: nothing in the total, with the list", () => {
		const result = simulate(input(), set({ off: ["epf", 1] }));
		expect(result).toMatchObject({ state: "nothing", reason: "off" });
		if (result.state === "nothing")
			expect(result.parts.map((part) => part.key)).toEqual(["epf", 1]);
	});

	it('a key for each entry: EPF\'s is "epf", from What you own or the salary', () => {
		expect(partKey(epf())).toBe("epf");
		expect(partKey(null)).toBe("epf");
		expect(partKey(bank)).toBe(1);
	});
});

describe("what-if figures (#318; #284, 9)", () => {
	it("an extra amount a month adds to the entry, as a monthly amount", () => {
		const withExtra = simulate(input({ items: [bank], details: null }), set(), {
			"1": { extra: RM(500) },
		});
		if (withExtra.state !== "projected") throw new Error(withExtra.state);
		const expected = projectItem({
			now: RM(10_000),
			monthly: RM(500),
			rates: { basis: "record", range: SCHEME_RECORDS.bank.range },
			years: 30,
			inflation: INFLATION_BP,
		});
		expect(withExtra.at.median).toBe(expected.median.todaysMoney);
		expect(withExtra.parts[0]).toMatchObject({ extra: RM(500) });
	});

	it("on EPF, the extra goes with the voluntary amount, so it stops at 75 too", () => {
		const s = set({ retire: 80 });
		const tried = simulate(input({ items: [epf({ monthly: RM(100) })] }), s, {
			epf: { extra: RM(400) },
		});
		const same = projected(input({ items: [epf({ monthly: RM(500) })] }), s);
		if (tried.state !== "projected") throw new Error(tried.state);
		expect(tried.at).toEqual(same.at);
		expect(tried.parts[0]).toMatchObject({ monthly: RM(100), extra: RM(400) });
	});

	it("on EPF, the extra and the voluntary amount together stay within the voluntary limit (CR318-7)", () => {
		const tried = simulate(
			input({ items: [epf({ monthly: RM(90_000) })] }),
			set(),
			{
				epf: { extra: RM(50_000) },
			},
		);
		const most = projected(
			input({ items: [epf({ monthly: RM(100_000) })] }),
			set(),
		);
		if (tried.state !== "projected") throw new Error(tried.state);
		expect(tried.at).toEqual(most.at);
		expect(tried.parts[0]).toMatchObject({ extra: RM(10_000) });
	});

	it("a what-if rate takes the place of the basis: one figure, said as a what-if", () => {
		const result = simulate(input({ items: [bank], details: null }), set(), {
			"1": { rate: 400 },
		});
		if (result.state !== "projected") throw new Error(result.state);
		expect(result.parts[0].basis).toEqual({ basis: "what-if", rate: 400 });
		expect(result.at.low).toBe(result.at.high);
		const expected = projectItem({
			now: RM(10_000),
			rates: { basis: "own", rate: 400 },
			years: 30,
			inflation: INFLATION_BP,
		});
		expect(result.at.median).toBe(expected.median.todaysMoney);
	});

	it("a what-if rate projects an entry waiting for a rate (#284, 7); a thing never projects", () => {
		const shares = {
			id: 5,
			kind: "shares",
			name: "",
			asAt: "2026-12",
			units: "100",
			price: "200",
		} as Item;
		const waiting = simulate(
			input({ items: [shares, house], details: null }),
			set(),
		);
		expect(waiting.state).toBe("nothing");
		const tried = simulate(
			input({ items: [shares, house], details: null }),
			set(),
			{ "5": { rate: 500 }, "2": { rate: 500 } },
		);
		expect(tried.state).toBe("projected");
		if (tried.state !== "projected") return;
		expect(tried.parts.map((part) => part.state)).toEqual([
			"projected",
			"thing",
		]);
		expect(tried.count).toBe(1);
	});

	it("never changes What you own's entries", () => {
		const items = [epf({ monthly: RM(100) }), { ...bank }];
		const frozen = JSON.stringify(items);
		simulate(input({ items }), set(), {
			epf: { extra: RM(400), rate: 100 },
			"1": { rate: 900 },
		});
		expect(JSON.stringify(items)).toBe(frozen);
	});
});

describe("the amount to compare with (#318; ADR-0011)", () => {
	const path = [
		{ age: 30, median: RM(50_000) },
		{ age: 31, median: RM(80_000) },
		{ age: 32, median: RM(100_000) },
	];
	it("the first age the middle scenario reaches it, and stays there", () => {
		expect(reachedAt(path, RM(80_000))).toBe(31);
		expect(reachedAt(path, RM(90_000))).toBe(32);
		// Already there at the first age, the values as typed: reached "now".
		expect(reachedAt(path, RM(10_000))).toBe(30);
	});
	it("none when it isn't reached by the end", () => {
		expect(reachedAt(path, RM(100_001))).toBeNull();
	});
	it("a path that rises past it and falls back under: the age it stays from, or none (CR318-1)", () => {
		const wave = [
			{ age: 30, median: RM(100_000) },
			{ age: 31, median: RM(80_000) },
			{ age: 32, median: RM(95_000) },
			{ age: 33, median: RM(90_000) },
		];
		expect(reachedAt(wave, RM(90_000))).toBe(32);
		expect(reachedAt(wave, RM(95_000))).toBeNull();
	});
	it("a falling total: never reached, though the first age is above it (CR318-1)", () => {
		// RM 100,000 in a bank at a what-if 0%: below inflation, it falls to about RM 59,000 at 60.
		const result = simulate(
			input({ items: [{ ...bank, value: RM(100_000) }], details: null }),
			set(),
			{ "1": { rate: 0 } },
		);
		if (result.state !== "projected") throw new Error(result.state);
		expect(result.at.median).toBeLessThan(RM(60_000));
		expect(reachedAt(result.path, RM(90_000))).toBeNull();
	});
	it("worked from the unrounded total: a fixed deposit of RM 10,000 at 3.85% reaches RM 15,000 at 51, not 49 (QA318-2)", () => {
		const fd = {
			id: 3,
			kind: "fd",
			name: "",
			asAt: "2026-12",
			value: RM(10_000),
			rate: 385,
			placed: "2026-03",
			maturity: "2027-03",
		} as Item;
		const result = simulate(input({ items: [fd], details: null }), set());
		if (result.state !== "projected") throw new Error(result.state);
		const at = (age: number) => result.path[age - 30].median;
		// QA's hand figures, x 1.0385 / 1.0177 a year: about RM 14,688, RM 14,988 and RM 15,294.
		// Rounded to RM1,000, 49's and 50's would read RM 15,000 (QA318-2).
		for (const [age, ringgit] of [
			[49, 14_688],
			[50, 14_988],
			[51, 15_294],
		] as const)
			expect(Math.abs(at(age) / 100 - ringgit), String(age)).toBeLessThan(2);
		expect(at(50)).toBeLessThan(RM(15_000));
		expect(at(51)).toBeGreaterThanOrEqual(RM(15_000));
		expect(reachedAt(result.path, RM(15_000))).toBe(51);
	});
});

describe("nothing works out what would reach an amount (CR318-6)", () => {
	it("exports only these: a later 'monthly needed' helper fails here", async () => {
		expect(Object.keys(await import("./project")).sort()).toEqual([
			"EPF_OUT_AGES",
			"GROWN_SALARY_MAX",
			"SIMULATOR_DEFAULTS",
			"TIERS_AGE",
			"contributionsByYear",
			"partKey",
			"reachedAt",
			"salaryIn",
			"simulate",
			"yourMapAt60",
		]);
	});
	it("a result holds only these figures, and each entry only these", () => {
		const result = projected(input(), set({ compare: RM(500_000) }));
		expect(Object.keys(result).sort()).toEqual([
			"age",
			"at",
			"beyond",
			"count",
			"epf",
			"inflation",
			"parts",
			"path",
			"retire",
			"ringgitOfTheYear",
			"skipped",
			"state",
			"stopsAt75",
			"tiers",
			"years",
			"yourMap",
		]);
		for (const part of result.parts)
			expect(Object.keys(part).sort()).toEqual([
				"at",
				"basis",
				"extra",
				"included",
				"item",
				"key",
				"monthly",
				"now",
				"state",
				// A fact about the figures used (#445), not an amount to reach.
				"yearCapped",
			]);
		expect(Object.keys(result.path[0]).sort()).toEqual([
			"age",
			"high",
			"low",
			"median",
		]);
	});
});
