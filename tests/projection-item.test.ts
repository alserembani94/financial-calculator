// One What you own entry projected to the retirement age (#316; spec #306 "Projection"; decision
// #278): ranges from a published record, the person's own rate, below inflation, no age and 0
// years, and the cap that keeps 50 entries at RM 100,000,000.00 each safe integers.

import { describe, expect, it } from "vitest";
import {
	belowInflation,
	PROJECTION_MAX,
	projectItem,
	RETIREMENT_AGE_DEFAULT,
	yearsTo,
} from "../src/projection/item";

const RM = (ringgit: number) => Math.round(ringgit * 100);
const range = (lowest: number, median: number, highest: number) => ({
	basis: "record" as const,
	range: { lowest, median, highest },
});
const own = (rate: number) => ({ basis: "own" as const, rate });

describe("one year", () => {
	it("grows the value by the rate, less inflation, to the sen", () => {
		const p = projectItem({
			now: RM(1000),
			rates: own(500),
			years: 1,
			inflation: 0,
		});
		expect(p.median.todaysMoney).toBe(RM(1050));
		// 1,050 / 1.02 = 1,029.4117..., to the sen.
		expect(
			projectItem({ now: RM(1000), rates: own(500), years: 1, inflation: 200 })
				.median.todaysMoney,
		).toBe(RM(1029.41));
	});

	it("gives the year's monthly amounts half a year's rate", () => {
		// 12 x RM 100 = RM 1,200, at 2.5%: RM 1,230; with RM 1,000 at 5%: RM 2,280.
		const p = projectItem({
			now: RM(1000),
			monthly: RM(100),
			rates: own(500),
			years: 1,
			inflation: 0,
		});
		expect(p.median.todaysMoney).toBe(RM(2280));
	});

	it("takes a market item's rate below zero, down to -50%", () => {
		const p = projectItem({
			now: RM(10_000),
			rates: own(-5000),
			years: 1,
			inflation: 0,
		});
		expect(p.median.todaysMoney).toBe(RM(5000));
		expect(p.belowInflation).toBe(false);
	});
});

describe("a published record's range", () => {
	it("runs at the lowest, median and highest rate, in today's money and in ringgit of the year", () => {
		// Checked by hand, the same integer working in Python: 10 years, RM 10,000 now, RM 100 a
		// month, 5.63% and inflation 1.77%.
		const p = projectItem({
			now: RM(10_000),
			monthly: RM(100),
			rates: range(425, 563, 725),
			years: 10,
			inflation: 177,
		});
		expect(p.basis).toBe("record");
		expect(p.median.rate).toBe(563);
		expect(p.median.todaysMoney).toBe(2_892_649);
		expect(p.median.ringgitOfTheYear).toBe(3_447_414);
		expect(p.low.todaysMoney).toBeLessThan(p.median.todaysMoney);
		expect(p.high.todaysMoney).toBeGreaterThan(p.median.todaysMoney);
		expect([p.low.rate, p.high.rate]).toEqual([425, 725]);
		expect(p.belowInflation).toBe(false);
	});

	it("adds a year's own amounts (EPF's from the salary) to the year they're for", () => {
		const base = { now: 0, rates: own(0), years: 3, inflation: 0 };
		expect(
			projectItem({ ...base, yearly: [RM(100), RM(200)] }).median.todaysMoney,
		).toBe(RM(300));
	});
});

describe("the person's own rate", () => {
	it("is one figure: low, median and high are the same", () => {
		const p = projectItem({
			now: RM(5000),
			rates: own(800),
			years: 20,
			inflation: 177,
		});
		expect(p.basis).toBe("own");
		expect(p.low).toEqual(p.median);
		expect(p.high).toEqual(p.median);
		expect(p.median.rate).toBe(800);
	});
});

describe("below inflation", () => {
	it("is a positive rate under the inflation used: the person's, or the record's highest", () => {
		expect(belowInflation(own(100), 177)).toBe(true);
		expect(belowInflation(own(177), 177)).toBe(false);
		expect(belowInflation(own(0), 177)).toBe(false);
		expect(belowInflation(own(-300), 177)).toBe(false);
		expect(belowInflation(range(54, 91, 104), 177)).toBe(true);
		expect(belowInflation(range(54, 91, 300), 177)).toBe(false);
	});

	it("shrinks in today's money and says so", () => {
		const p = projectItem({
			now: RM(10_000),
			rates: range(54, 91, 104),
			years: 30,
			inflation: 177,
		});
		expect(p.belowInflation).toBe(true);
		expect(p.high.todaysMoney).toBeLessThan(RM(10_000));
		// In ringgit of that year it still grows.
		expect(p.high.ringgitOfTheYear).toBeGreaterThan(RM(10_000));
	});
});

describe("years to the retirement age", () => {
	it("is 60 until the Simulator changes it", () => {
		expect(RETIREMENT_AGE_DEFAULT).toBe(60);
	});

	it("needs an age below the retirement age", () => {
		expect(yearsTo(null, 60)).toBeNull();
		expect(yearsTo(60, 60)).toBeNull();
		expect(yearsTo(72, 60)).toBeNull();
		expect(yearsTo(59, 60)).toBe(1);
		expect(yearsTo(30, 60)).toBe(30);
	});

	it("at 0 years is the value as typed", () => {
		const p = projectItem({
			now: RM(1234.56),
			monthly: RM(100),
			rates: own(500),
			years: 0,
			inflation: 177,
		});
		expect(p.median.todaysMoney).toBe(RM(1234.56));
		expect(p.median.ringgitOfTheYear).toBe(RM(1234.56));
	});
});

describe("the largest figures", () => {
	it("stop at RM 1,000,000,000,000.00 and say so, so 50 entries at RM 100,000,000.00 add up to a safe integer", () => {
		const p = projectItem({
			now: RM(100_000_000),
			monthly: RM(100_000),
			rates: own(5000),
			years: 45,
			inflation: 0,
		});
		expect(p.median.beyondToday).toBe(true);
		expect(p.median.beyondNominal).toBe(true);
		expect(p.median.todaysMoney).toBe(PROJECTION_MAX);
		expect(p.median.ringgitOfTheYear).toBe(PROJECTION_MAX);
		const total = Array.from({ length: 50 }, () => p.median.todaysMoney).reduce(
			(a, b) => a + b,
		);
		expect(Number.isSafeInteger(total)).toBe(true);
	});

	it("in ringgit of the year stops there too, while today's money stays exact", () => {
		const p = projectItem({
			now: RM(100_000_000),
			rates: own(0),
			years: 85,
			inflation: 5000,
		});
		expect(p.median.beyondToday).toBe(false);
		expect(p.median.beyondNominal).toBe(true);
		expect(p.median.ringgitOfTheYear).toBe(PROJECTION_MAX);
		expect(Number.isSafeInteger(p.median.todaysMoney)).toBe(true);
	});

	it("flags only ringgit of the year when only it passes the cap, keeping today's money (CR316-1)", () => {
		// RM 100,000,000.00 at 50.00% a year for 23 years (age 37), inflation 1.77%: today's money is
		// under RM 1 trillion, ringgit of 2049 is past it.
		const p = projectItem({
			now: RM(100_000_000),
			rates: own(5000),
			years: 23,
			inflation: 177,
		});
		expect(p.median.beyondToday).toBe(false);
		expect(p.median.todaysMoney).toBe(74_962_514_244_115);
		expect(p.median.beyondNominal).toBe(true);
		expect(p.median.ringgitOfTheYear).toBe(PROJECTION_MAX);
	});

	it("below the cap every figure is a safe integer and not beyond", () => {
		const p = projectItem({
			now: RM(100_000_000),
			rates: range(0, 500, 5000),
			years: 5,
			inflation: 177,
		});
		for (const o of [p.low, p.median, p.high]) {
			expect(Number.isSafeInteger(o.todaysMoney)).toBe(true);
			expect(o.beyondToday).toBe(false);
			expect(o.beyondNominal).toBe(false);
		}
	});
});

describe("what it refuses", () => {
	const ok = { now: 0, rates: own(0), years: 1, inflation: 0 };
	it("throws on money that isn't whole sen, or below zero, and on bad years, rates or inflation", () => {
		expect(() => projectItem({ ...ok, now: 1.5 })).toThrow(RangeError);
		expect(() => projectItem({ ...ok, now: -1 })).toThrow(RangeError);
		expect(() => projectItem({ ...ok, monthly: -1 })).toThrow(RangeError);
		expect(() => projectItem({ ...ok, yearly: [0.5] })).toThrow(RangeError);
		expect(() => projectItem({ ...ok, years: -1 })).toThrow(RangeError);
		expect(() => projectItem({ ...ok, years: 1.5 })).toThrow(RangeError);
		expect(() => projectItem({ ...ok, rates: own(-10_000) })).toThrow(
			RangeError,
		);
		expect(() => projectItem({ ...ok, inflation: -10_000 })).toThrow(
			RangeError,
		);
	});
});
