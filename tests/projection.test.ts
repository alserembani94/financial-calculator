// Seam 1 of the retirement projection (spec #85 "Testing Decisions"): what a caller of
// projection() gets back. Golden cases come from docs/research/data/projection-golden.py; the rest are
// properties. "Now" (the calendar year) and the rules year are passed in, never read from the
// clock or the calculator's latest year, so a new year or new rules don't break these tests.

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { type Details, LATEST_YEAR, type Year } from "../src/breakdown";
import { projection, type Savings } from "../src/projection";
import { rm } from "./calculator";
import golden from "./fixtures/projection-golden.json";

const details = (age: number, salary = 5000): Details => ({
	salary: rm(salary),
	otherPay: [],
	age,
	status: "single",
	children: 0,
});
const NOW = { savings: "conventional", year: 2026, rulesYear: 2026 } as const;

describe("when there's nothing to project", () => {
	it.each([60, 61, 75])("age %i gives age-60-or-over", (age) => {
		expect(projection(details(age), rm(45000), NOW)).toEqual({
			reason: "age-60-or-over",
		});
	});

	it("no savings entered gives no-savings: there's no projection without a balance", () => {
		expect(projection(details(30), null, NOW)).toEqual({
			reason: "no-savings",
		});
	});

	it("from 60, age-60-or-over comes first, whether or not a balance is entered", () => {
		expect(projection(details(60), null, NOW)).toEqual({
			reason: "age-60-or-over",
		});
	});
});

describe("a worked example: 59, RM5,000 a month, RM45,000 now, conventional, in 2026", () => {
	// One year to 60. EPF on RM5,000 is RM550 + RM650 a month, all of it counted from 55:
	// RM14,400 in the year. Low: (45,000.00 x 1.0520 + 14,400.00 x 1.0260) / 1.0177 = 61,034.0965.
	const p = projection(details(59), rm(45000), NOW);

	it("is one year, from 59 to 60, under 2026's rules", () => {
		expect(p).toMatchObject({ reason: null, years: 1, rulesYear: 2026 });
	});

	it("gives each scenario's amount at 60 in today's money, its parts and its path", () => {
		expect(p.reason === null && p.scenarios.low).toEqual({
			dividend: 520,
			todaysMoney: rm("61034.10"),
			ringgitOfTheYear: rm("62114.40"),
			parts: {
				savingsNow: rm(45000),
				employee: rm(6600),
				employer: rm(7800),
				dividends: rm("1634.10"),
			},
			path: [
				{ age: 59, amount: rm(45000) },
				{ age: 60, amount: rm("61034.10") },
			],
		});
	});

	it("gives the median and high scenarios from the same contributions", () => {
		if (p.reason !== null) throw new Error(p.reason);
		const { median, high } = p.scenarios;
		expect([
			median.dividend,
			median.todaysMoney,
			median.ringgitOfTheYear,
		]).toEqual([590, rm("61393.14"), rm("62479.80")]);
		expect([high.dividend, high.todaysMoney, high.ringgitOfTheYear]).toEqual([
			690,
			rm("61906.06"),
			rm("63001.80"),
		]);
	});

	it("compares with 2026's Basic Savings at 60, and gives the tiers and inflation used", () => {
		expect(p).toMatchObject({
			side: "below-all",
			inflation: 177,
			tiers: {
				basic: { amount: rm(270000), year: 2026, latestPublished: false },
				adequate: rm(650000),
				enhanced: rm(1300000),
			},
		});
	});
});

describe("golden cases from the research script (docs/research/data/projection-golden.py)", () => {
	const cases = golden.cases as {
		age: number;
		salary: number;
		savingsNow: number;
		savings: Savings;
		expected: unknown;
	}[];

	it("covers ages 30, 54, 55, 57 and 59, savings of 0 and RM45,000, both savings and a salary under the minimum wage", () => {
		expect(new Set(cases.map((c) => c.age))).toEqual(
			new Set([30, 54, 55, 57, 59]),
		);
		expect(new Set(cases.map((c) => c.savingsNow))).toEqual(
			new Set([0, rm(45000)]),
		);
		expect(new Set(cases.map((c) => c.savings))).toEqual(
			new Set(["conventional", "syariah"]),
		);
		expect(cases.some((c) => c.salary < rm(1700))).toBe(true);
		expect(cases).toHaveLength(60);
	});

	it.each(
		cases.map((c) => [
			`${c.age}, RM${c.salary / 100}, RM${c.savingsNow / 100} now, ${c.savings}`,
			c,
		]),
	)("%s matches to the sen", (_, c) => {
		const got = projection(
			{
				salary: c.salary,
				otherPay: [],
				age: c.age,
				status: "single",
				children: 0,
			},
			c.savingsNow,
			{
				savings: c.savings,
				year: golden.year,
				rulesYear: golden.rulesYear as Year,
			},
		);
		expect(got).toEqual(c.expected);
	});

	it("the committed fixture is what the script writes today", () => {
		const script = fileURLToPath(
			new URL("../docs/research/data/projection-golden.py", import.meta.url),
		);
		expect(
			execFileSync("python3", ["-I", script, "--check"], { encoding: "utf8" }),
		).toContain("PASS");
	});
});

/** A projection that must exist, for the property tests below. */
function projected(...args: Parameters<typeof projection>) {
	const p = projection(...args);
	if (p.reason !== null) throw new Error(`no projection: ${p.reason}`);
	return p;
}
const all = (p: ReturnType<typeof projected>) => [
	p.scenarios.low,
	p.scenarios.median,
	p.scenarios.high,
];
const AGES = [15, 18, 30, 45, 54, 55, 56, 59];
const SALARIES = [1500, 1700, 5000, 5000.01, 12345, 25000.5, 100000];

describe("properties", () => {
	it("a higher dividend gives more at every age after now, for both savings", () => {
		for (const savings of ["conventional", "syariah"] as const)
			for (const age of AGES) {
				const p = projected(details(age), rm(45000), { ...NOW, savings });
				const [low, median, high] = all(p);
				expect(low.dividend).toBeLessThan(median.dividend);
				expect(median.dividend).toBeLessThan(high.dividend);
				for (let i = 1; i < low.path.length; i++) {
					expect(low.path[i].amount).toBeLessThan(median.path[i].amount);
					expect(median.path[i].amount).toBeLessThan(high.path[i].amount);
				}
			}
	});

	it("one basis point more dividend never gives less", () => {
		for (const age of AGES)
			for (const savingsNow of [0, rm(45000)]) {
				const p = projected(details(age), savingsNow, {
					...NOW,
					assumptions: {
						dividends: { lowest: 589, median: 590, highest: 591 },
					},
				});
				const [low, median, high] = all(p).map((s) => s.todaysMoney);
				expect(low).toBeLessThanOrEqual(median);
				expect(median).toBeLessThanOrEqual(high);
			}
	});

	it("0 savings now works: the path starts at 0 and the parts hold no savings", () => {
		const p = projected(details(30), 0, NOW);
		for (const s of all(p)) {
			expect(s.path[0]).toEqual({ age: 30, amount: 0 });
			expect(s.parts.savingsNow).toBe(0);
			expect(s.todaysMoney).toBeGreaterThan(0);
		}
	});

	it("the path runs from now to 60, one entry a year, and ends at the amount at 60", () => {
		for (const age of AGES) {
			const p = projected(details(age), rm(45000), NOW);
			expect(p.years).toBe(60 - age);
			for (const s of all(p)) {
				expect(s.path.map((x) => x.age)).toEqual(
					Array.from({ length: 61 - age }, (_, i) => age + i),
				);
				expect(s.path[0].amount).toBe(rm(45000));
				expect(s.path.at(-1)?.amount).toBe(s.todaysMoney);
			}
		}
	});

	it("the parts add up to the amount at 60, in whole sen", () => {
		for (const age of AGES)
			for (const salary of SALARIES)
				for (const s of all(projected(details(age, salary), rm(45000), NOW))) {
					const { savingsNow, employee, employer, dividends } = s.parts;
					expect(savingsNow + employee + employer + dividends).toBe(
						s.todaysMoney,
					);
					for (const x of [s.todaysMoney, s.ringgitOfTheYear, dividends])
						expect(Number.isSafeInteger(x)).toBe(true);
				}
	});

	it("from 55 every contribution counts; before 55, 75% of it (RM550 + RM650 a month on RM5,000)", () => {
		// From 55: 5 years x 12 months. At 54: one year of 9 months (75% of 12) first.
		const from55 = projected(details(55), 0, NOW).scenarios.median.parts;
		expect([from55.employee, from55.employer]).toEqual([
			rm(5 * 12 * 550),
			rm(5 * 12 * 650),
		]);
		const at54 = projected(details(54), 0, NOW).scenarios.median.parts;
		expect([at54.employee, at54.employer]).toEqual([
			rm(9 * 550 + 5 * 12 * 550),
			rm(9 * 650 + 5 * 12 * 650),
		]);
		const at30 = projected(details(30), 0, NOW).scenarios.median.parts;
		expect(at30.employee).toBe(rm(25 * 9 * 550 + 5 * 12 * 550));
	});

	it("with no dividend and no inflation, the amount at 60 is savings now plus the contributions", () => {
		const p = projected(details(54), rm(45000), {
			...NOW,
			assumptions: {
				dividends: { lowest: 0, median: 0, highest: 0 },
				inflation: 0,
			},
		});
		expect(p.scenarios.low.todaysMoney).toBe(
			rm(45000 + 9 * 1200 + 5 * 12 * 1200),
		);
		expect(p.scenarios.low.parts.dividends).toBe(0);
		expect(p.scenarios.low.ringgitOfTheYear).toBe(p.scenarios.low.todaysMoney);
	});

	it("the year's own contributions earn half a year's dividend", () => {
		// 59, RM5,000: RM14,400 in the year. At 10% with no inflation it earns 5%: RM15,120.
		const p = projected(details(59), 0, {
			...NOW,
			assumptions: {
				dividends: { lowest: 1000, median: 1000, highest: 1000 },
				inflation: 0,
			},
		});
		expect(p.scenarios.low.todaysMoney).toBe(rm(15120));
	});

	it("rounds half up to the sen once a year", () => {
		// RM1.00 at 0.50% is 100.5 sen: 101 sen half up, where half-to-even or down gives 100.
		// RM10 a month pays no EPF, so only the balance grows.
		const half = (age: number) =>
			projected(details(age, 10), 100, {
				...NOW,
				assumptions: {
					dividends: { lowest: 50, median: 50, highest: 50 },
					inflation: 0,
				},
			}).scenarios.low;
		expect(half(59).todaysMoney).toBe(101);
		// Once a year, not at the end: 100 -> 101 (100.5) -> 102 (101.505) -> 103 (102.51).
		expect(half(57).path.map((x) => x.amount)).toEqual([100, 101, 102, 103]);
	});

	it("inflation is taken out each year: today's money is never more than ringgit of the year", () => {
		for (const age of AGES)
			for (const s of all(projected(details(age), rm(45000), NOW))) {
				expect(s.todaysMoney).toBeLessThan(s.ringgitOfTheYear);
			}
		// RM45,000 for 1 year, no dividend, 1.77% inflation: 45,000 / 1.0177 = 44,217.35.
		const p = projected(details(59, 10), rm(45000), {
			...NOW,
			assumptions: { dividends: { lowest: 0, median: 0, highest: 0 } },
		});
		expect(p.scenarios.low.todaysMoney).toBe(rm("44217.35"));
		// And back: 44,217.35 x 1.0177 = 44,999.9971, which is RM45,000.00.
		expect(p.scenarios.low.ringgitOfTheYear).toBe(rm(45000));
	});

	it("ringgit of the year compounds inflation over the years to 60", () => {
		// 30 years at 1.77%: 45,000 x 1.0177^30 = 76,173.8199..., worked with fractions.
		const p = projected(details(30, 10), rm(45000), {
			...NOW,
			assumptions: { dividends: { lowest: 177, median: 177, highest: 177 } },
		});
		// A dividend equal to inflation keeps the balance flat in today's money.
		expect(p.scenarios.low.todaysMoney).toBe(rm(45000));
		expect(p.scenarios.low.ringgitOfTheYear).toBe(rm("76173.82"));
	});
});

describe("the side against Basic Savings at 60", () => {
	// 30, RM5,000, RM45,000 now: about RM691,000 to RM952,000 (the prototype's example).
	const base = projected(details(30), rm(45000), NOW);
	const [low, median, high] = all(base).map((s) => s.todaysMoney);
	const sideWith = (basic: number) =>
		projected(details(30), rm(45000), {
			...NOW,
			assumptions: {
				tiers: {
					...base.tiers,
					basic: { amount: basic, year: 2026, latestPublished: false },
				},
			},
		}).side;

	it("is above-all when every scenario reaches it; reaching it exactly counts as above", () => {
		expect(base.side).toBe("above-all");
		expect(sideWith(low)).toBe("above-all");
	});

	it("is depends when it falls between the low and the high scenario", () => {
		expect(sideWith(low + 1)).toBe("depends");
		expect(sideWith(median)).toBe("depends");
		expect(sideWith(high)).toBe("depends");
	});

	it("is below-all when every scenario is short of it", () => {
		expect(sideWith(high + 1)).toBe("below-all");
		expect(projected(details(59), rm(45000), NOW).side).toBe("below-all");
	});

	it("uses the Basic Savings for the calendar year given, and the latest published after 2030", () => {
		const tiersIn = (year: number) =>
			projected(details(30), rm(45000), { ...NOW, year }).tiers;
		expect(tiersIn(2030).basic).toEqual({
			amount: rm(390000),
			year: 2030,
			latestPublished: false,
		});
		expect(tiersIn(2028).basic).toEqual({
			amount: rm(330000),
			year: 2028,
			latestPublished: false,
		});
		expect(tiersIn(2031)).toEqual({
			basic: { amount: rm(390000), year: 2030, latestPublished: true },
			adequate: rm(650000),
			enhanced: rm(1300000),
		});
	});

	it("uses the first published figure, 2026's, when the clock says an earlier year, and says so", () => {
		for (const year of [2025, 2019]) {
			const p = projected(details(30), rm(45000), { ...NOW, year });
			expect(p.tiers.basic).toEqual({
				amount: rm(270000),
				year: 2026,
				latestPublished: false,
			});
			expect(p).toEqual(projected(details(30), rm(45000), NOW));
		}
	});

	it("refuses a calendar year that isn't whole", () => {
		expect(() =>
			projection(details(30), rm(45000), { ...NOW, year: 2026.5 }),
		).toThrow(RangeError);
		expect(() =>
			projection(details(30), rm(45000), { ...NOW, year: 2025.5 }),
		).toThrow(/calendar year/);
	});

	it("follows the calendar year's figure: the same projection is above-all in 2026 and depends in 2027", () => {
		// 54, RM5,000, RM170,000 now, conventional: about RM298,000 to RM323,000 at 60.
		const inYear = (year: number) =>
			projected(details(54), rm(170000), { ...NOW, year });
		expect(inYear(2026).side).toBe("above-all");
		const p = inYear(2027);
		expect(p.tiers.basic.amount).toBe(rm(300000));
		expect(p.scenarios.low.todaysMoney).toBeLessThan(rm(300000));
		expect(p.scenarios.high.todaysMoney).toBeGreaterThanOrEqual(rm(300000));
		expect(p.side).toBe("depends");
	});
});

describe("the rules and the savings", () => {
	it("uses the latest rules year in law unless one is given", () => {
		const { rulesYear: _, ...noRules } = NOW;
		const p = projected(details(30), rm(45000), noRules);
		expect(p.rulesYear).toBe(LATEST_YEAR);
		expect(p).toEqual(
			projection(details(30), rm(45000), { ...NOW, rulesYear: LATEST_YEAR }),
		);
	});

	it("returns the rules year, inflation and years it used, not the defaults", () => {
		const p = projected(details(30), rm(45000), {
			...NOW,
			rulesYear: 2025,
			assumptions: { inflation: 0 },
		});
		expect([p.rulesYear, p.inflation, p.years]).toEqual([2025, 0, 30]);
		expect(projected(details(57), rm(45000), NOW).years).toBe(3);
	});

	it("refuses a rules year it has no rules for, by name", () => {
		expect(() =>
			projection(details(30), rm(45000), {
				...NOW,
				rulesYear: 2027 as Year,
			}),
		).toThrow(/no rules for 2027/);
		expect(() =>
			projection(details(60), rm(45000), {
				...NOW,
				rulesYear: 2027 as Year,
			}),
		).toThrow(/no rules for 2027/);
	});

	it("Syariah uses the Syariah dividend record", () => {
		const p = projected(details(30), rm(45000), { ...NOW, savings: "syariah" });
		expect(all(p).map((s) => s.dividend)).toEqual([475, 565, 640]);
	});

	it("refuses an age that isn't whole years, before anything else", () => {
		for (const age of [30.5, 59.5]) {
			expect(() => projection(details(age), rm(45000), NOW)).toThrow(
				RangeError,
			);
			expect(() => projection(details(age), null, NOW)).toThrow(/whole years/);
		}
	});

	it("refuses savings now that aren't whole sen, 0 or more", () => {
		for (const bad of [-1, 0.5, Number.NaN])
			expect(() => projection(details(30), bad, NOW)).toThrow(RangeError);
	});
});
