// The app's interface on top of the rules (spec #13 §7): totals, reason codes, the zakat working
// and checkDetails. The figures themselves are locked by the other files and the golden cases.

import { describe, expect, it } from "vitest";
import {
	type Breakdown,
	breakdown,
	checkDetails,
	DEFAULT_OPTIONS,
	type Details,
	type DetailsInput,
	isComplete,
	isMaritalStatus,
	LATEST_YEAR,
	type Options,
	YEARS,
	yearFacts,
} from "../src/breakdown";
import { rm } from "../src/breakdown/money";

const details = (salary: number, more: Partial<Details> = {}): Details => ({
	salary: rm(salary),
	otherPay: [],
	age: 30,
	status: "single",
	children: 0,
	...more,
});
const run = (
	salary: number,
	more: Partial<Details> = {},
	opts: Partial<Options> = {},
): Breakdown =>
	breakdown(details(salary, more), { ...DEFAULT_OPTIONS, ...opts });

describe("Years and defaults", () => {
	it("offers 2025 to 2027, defaulting to the latest", () => {
		expect(YEARS).toEqual([2025, 2026, 2027]);
		expect(LATEST_YEAR).toBe(2027);
		expect(DEFAULT_OPTIONS).toEqual({
			year: 2027,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
		});
	});

	it("the defaults can't be changed by a caller", () => {
		expect(Object.isFrozen(DEFAULT_OPTIONS)).toBe(true);
	});

	it("gives each year's facts for the screen's wording", () => {
		expect(yearFacts(2025)).toEqual({
			minimumWage: rm(1700),
			epfRoundsUpAbove: rm(20000),
			socsoCeiling: rm(6000),
			eisCeiling: rm(6000),
			hasSkbbk: false,
			skbbkBegan: false,
		});
		// LINDUNG 24 Jam began in June 2026, so only 2026 has months without it.
		expect(yearFacts(2026)).toMatchObject({ hasSkbbk: true, skbbkBegan: true });
		expect(yearFacts(2027)).toMatchObject({
			minimumWage: rm(1700),
			hasSkbbk: true,
			skbbkBegan: false,
		});
	});
});

describe("Totals", () => {
	it("gross salary, total deductions and take-home add up", () => {
		for (const salary of [1000, 1700, 5000, 6000.01, 20000.01, 100000]) {
			for (const age of [17, 30, 60, 75]) {
				const r = run(salary, { age });
				expect(r.grossSalary).toBe(rm(salary));
				expect(r.totalDeductions).toBe(
					r.epf.employee + r.socso.employee + r.eis.employee + r.pcb.amount,
				);
				expect(r.takeHome).toBe(r.grossSalary - r.totalDeductions);
			}
		}
	});

	// Atif's own figures for pay under the minimum wage (#595).
	it("below the minimum wage, the deductions are on the pay itself", () => {
		expect(run(1500).takeHome).toBe(rm(1314));
		expect(run(100).takeHome).toBe(rm(87.75));
	});

	it("RM5,000, age 30, single, 2026: the spec's worked figures", () => {
		const r = run(5000, {}, { year: 2026 });
		expect([r.totalDeductions, r.takeHome, r.intoEpf, r.employerCost]).toEqual([
			rm(731.8),
			rm(4268.2),
			rm(1200),
			rm(5746.55),
		]);
	});

	// By hand, from Act 890 and P.U.(A) 436/2026: 60,000 - 12,000 - 4,000 = 44,000 chargeable,
	// so 600 + 6% of 9,000 = 1,140 a year, RM95 a month. 2026's RM9,000 relief gave RM110.
	it("RM5,000, age 30, single, 2027: RM15 a month less tax than 2026", () => {
		const r = run(5000, {}, { year: 2027 });
		expect([r.pcb.annualTax, r.pcb.amount, r.takeHome]).toEqual([
			rm(1140),
			rm(95),
			rm(4283.2),
		]);
	});

	// 180,000 - 12,000 - 4,000 = 164,000: 9,100 to 100,000, 24% of 50,000, 25% of 14,000.
	it("RM15,000, age 30, single, 2027: the new 18%, 24% and 25% rates", () => {
		const r = run(15000, {}, { year: 2027 });
		expect([r.pcb.annualTax, r.pcb.amount]).toEqual([rm(24600), rm(2050)]);
	});
});

describe("Reason codes", () => {
	it("EPF", () => {
		expect(run(5000).epf.reasons).toEqual([]);
		expect(run(1700).epf.reasons).toEqual([]);
		expect(run(20000).epf.reasons).toEqual([]);
		expect(run(20000.01).epf.reasons).toEqual(["above-20000"]);
		expect(run(5000, { age: 60 }).epf.reasons).toEqual(["age-60"]);
		expect(run(30000, { age: 60 }).epf.reasons).toEqual([
			"age-60",
			"above-20000",
		]);
		expect(run(5000, { age: 75 }).epf.reasons).toEqual(["age-75"]);
	});

	it("EPF lists the age reason first, so the screen's age line wins (spec §4.3)", () => {
		expect(run(25000, { age: 60 }).epf.reasons[0]).toBe("age-60");
	});

	it("SOCSO stops rising above RM6,000, and is employment injury only from 60", () => {
		for (const year of YEARS) {
			expect(run(6000, {}, { year }).socso.reasons).toEqual([]);
			expect(run(6000.01, {}, { year }).socso.reasons).toEqual(["ceiling"]);
		}
		expect(run(5000, { age: 60 }).socso.reasons).toEqual(["age-60"]);
		expect(run(9000, { age: 60 }).socso.reasons).toEqual(["ceiling", "age-60"]);
	});

	it("EIS: under 18, from 60, above RM6,000", () => {
		expect(run(5000).eis.reasons).toEqual([]);
		expect(run(5000, { age: 17 }).eis).toEqual({
			employee: 0,
			employer: 0,
			reasons: ["under-18"],
		});
		expect(run(9000, { age: 60 }).eis.reasons).toEqual(["age-60"]);
		for (const year of YEARS) {
			expect(run(6000, {}, { year }).eis.reasons).toEqual([]);
			expect(run(6000.01, {}, { year }).eis.reasons).toEqual(["ceiling"]);
		}
	});

	it("PCB is 'none' only when it's RM0", () => {
		expect(run(2000).pcb).toMatchObject({ amount: 0, reasons: ["none"] });
		expect(run(5000).pcb.reasons).toEqual([]);
	});
});

describe("LINDUNG 24 Jam (SKBBK) inside SOCSO", () => {
	it("is the difference SKBBK makes to the employee's share, and 0 when not counted", () => {
		const withIt = run(5000);
		const without = run(5000, {}, { skbbk: false });
		expect(withIt.socso.skbbk).toBe(
			withIt.socso.employee - without.socso.employee,
		);
		expect(withIt.socso.skbbk).toBeGreaterThan(0);
		expect(without.socso.skbbk).toBe(0);
		expect(run(5000, {}, { year: 2025 }).socso.skbbk).toBe(0);
	});
});

describe("Zakat working", () => {
	it("is only there when zakat is on, and never changes the take-home", () => {
		expect(run(8000).zakat).toBeUndefined();
		expect(run(8000, {}, { zakat: true }).takeHome).toBe(run(8000).takeHome);
	});

	it("RM3,000, single, 2026: RM20,040 counted, below the RM33,996 nisab (spec §4.5)", () => {
		const z = run(3000, {}, { zakat: true }).zakat;
		expect(z).toMatchObject({
			counted: rm(20040),
			nisab: rm(33996),
			annual: 0,
			monthly: 0,
			reasons: ["below-nisab"],
		});
	});

	it("RM8,000, single, 2026: 2.5% of what's counted", () => {
		const z = run(8000, {}, { zakat: true }).zakat;
		expect(z).toMatchObject({
			counted: rm(73440),
			annual: rm(1836),
			monthly: rm(153),
			reasons: [],
		});
	});

	it("counts children only when not Single, and the wife deduction only when married", () => {
		const on = { zakat: true, wifeDeduction: true };
		const single = run(8000, { children: 2 }, on).zakat;
		expect(single?.counted).toBe(run(8000, {}, { zakat: true }).zakat?.counted);
		const married = run(
			8000,
			{ status: "married-spouse-not-working", children: 2 },
			on,
		).zakat;
		expect(married?.counted).toBe(
			(single?.counted ?? 0) - rm(2000) * 2 - rm(5000),
		);
		const divorced = run(
			8000,
			{ status: "divorced-or-widowed", children: 2 },
			on,
		).zakat;
		expect(divorced?.counted).toBe((single?.counted ?? 0) - rm(2000) * 2);
	});
});

describe("checkDetails", () => {
	const ok: DetailsInput = {
		salary: rm(5000),
		otherPay: [],
		age: 30,
		status: "single",
		children: 0,
	};
	const check = (more: Partial<DetailsInput>) =>
		checkDetails({ ...ok, ...more });

	it("accepts the limits", () => {
		expect(check({})).toEqual([]);
		expect(check({ salary: 0 })).toEqual([]);
		expect(check({ salary: rm(100000) })).toEqual([]);
		expect(check({ age: 15 })).toEqual([]);
		expect(check({ age: 99 })).toEqual([]);
		expect(check({ children: 20 })).toEqual([]);
		expect(isComplete(ok)).toBe(true);
	});

	it("returns an error code for each problem", () => {
		expect(check({ salary: null })).toEqual(["salary-required"]);
		expect(check({ salary: -1 })).toEqual(["salary-negative"]);
		expect(check({ salary: rm(100000) + 1 })).toEqual(["salary-over-max"]);
		expect(check({ salary: 100.5 })).toEqual(["salary-format"]);
		expect(check({ age: null })).toEqual(["age-required"]);
		expect(check({ age: 30.5 })).toEqual(["age-not-whole"]);
		expect(check({ age: 14 })).toEqual(["age-out-of-range"]);
		expect(check({ age: 100 })).toEqual(["age-out-of-range"]);
		const married = { status: "married-spouse-not-working" } as const;
		expect(check({ ...married, children: 21 })).toEqual([
			"children-out-of-range",
		]);
		expect(check({ ...married, children: -1 })).toEqual([
			"children-out-of-range",
		]);
		expect(check({ ...married, children: 1.5 })).toEqual([
			"children-out-of-range",
		]);
		expect(check({ salary: null, age: null })).toEqual([
			"salary-required",
			"age-required",
		]);
		expect(isComplete({ ...ok, age: null })).toBe(false);
	});

	it("rejects a marital status it doesn't know, such as one restored from storage", () => {
		for (const status of ["foo", "__proto__", "constructor", "toString", ""]) {
			const d: DetailsInput = { ...ok, status };
			expect(checkDetails(d)).toEqual(["status-unknown"]);
			expect(isComplete(d)).toBe(false);
			expect(isMaritalStatus(status)).toBe(false);
		}
		expect(isMaritalStatus("single")).toBe(true);
	});

	it("doesn't check children for Single, where they're hidden and counted as 0", () => {
		expect(check({ children: 21 })).toEqual([]);
		expect(check({ status: "married-spouse-working", children: 21 })).toEqual([
			"children-out-of-range",
		]);
	});
});
