// Allowances, overtime and commission in the breakdown (#562). Which deduction counts what:
// docs/research/epf.md §3.3, socso.md §2.4, eis.md §2.1, pcb.md §3.14, zakat.md §2.1.
// Expected figures are worked out by hand from the published rates, or are a plain salary's of the
// same amount, which the scheme tests lock.

import { describe, expect, it } from "vitest";
import {
	type AllowanceKind,
	breakdown,
	DEFAULT_OPTIONS,
	type Details,
	type Options,
	type OtherPay,
	type VaryingKind,
	withoutVarying,
	YEARS,
} from "../src/breakdown";
import { rm } from "../src/breakdown/money";

const allowance = (
	kind: AllowanceKind,
	amount: number,
	epf: boolean,
	taxed: boolean,
): OtherPay => ({ id: 1, kind, amount: rm(amount), epf, taxed });
const varying = (kind: VaryingKind, amount: number): OtherPay => ({
	id: 2,
	kind,
	amount: rm(amount),
});
const details = (
	salary: number,
	otherPay: OtherPay[] = [],
	age = 30,
): Details => ({
	salary: rm(salary),
	otherPay,
	age,
	status: "single",
	children: 0,
});
const run = (
	salary: number,
	otherPay: OtherPay[] = [],
	age = 30,
	options: Partial<Options> = {},
) =>
	breakdown(details(salary, otherPay, age), {
		...DEFAULT_OPTIONS,
		// What each deduction counts is the same every year; the figures here are 2026's.
		year: 2026,
		...options,
	});

describe("Which deductions count each kind of pay", () => {
	it("counts commission in all of them, as if it were salary", () => {
		const r = run(5000, [varying("commission", 300)]);
		const { grossSalary, ...same } = run(5300);
		expect(r).toEqual({ ...same, grossSalary: rm(5000) });
		expect(grossSalary).toBe(rm(5300));
	});

	it("counts overtime in SOCSO, EIS and PCB, but not EPF", () => {
		const r = run(5000, [varying("overtime", 300)]);
		expect(r.pay).toEqual({
			total: rm(5300),
			epf: rm(5000),
			socsoEis: rm(5300),
			taxed: rm(5300),
		});
		expect(r.epf).toMatchObject({ employee: rm(550), employer: rm(650) });
		expect(r.socso).toEqual(run(5300).socso);
		expect(r.eis).toEqual(run(5300).eis);
		// 63,600 - 9,000 - 4,000 = 50,600: 1,500 + 11% of 600 = 1,566 a year.
		expect(r.pcb.amount).toBe(rm(130.5));
		expect(r.takeHome).toBe(rm(4543.4));
	});

	it.each<[boolean, boolean]>([
		[true, true],
		[true, false],
		[false, true],
		[false, false],
	])("follows an allowance's answers: EPF %s, taxed %s", (epf, taxed) => {
		const r = run(5000, [allowance("allowance", 300, epf, taxed)]);
		const counted = run(epf ? 5300 : 5000);
		expect(r.epf).toEqual(counted.epf);
		expect(r.socso).toEqual(counted.socso);
		expect(r.eis).toEqual(counted.eis);
		// The EPF relief is at its RM4,000 limit either way, so PCB turns on the taxed pay alone.
		expect(r.pcb.amount).toBe(taxed ? rm(130.5) : rm(110));
		expect(r.pay.total).toBe(rm(5300));
	});

	it("adds several kinds together, each in its own deductions", () => {
		expect(
			run(4000, [
				allowance("travel", 600, false, false),
				allowance("meal", 200, true, false),
				allowance("allowance", 100, false, true),
				varying("overtime", 50),
				varying("commission", 25),
			]).pay,
		).toEqual({
			total: rm(4975),
			epf: rm(4225),
			socsoEis: rm(4275),
			taxed: rm(4275),
		});
	});
});

describe("The tax-free part of an allowance", () => {
	it.each<[AllowanceKind, number, number]>([
		["travel", 499.99, 0],
		["travel", 500, 0],
		["travel", 500.01, 0.01],
		["travel", 800, 300],
		["childcare", 249.99, 0],
		["childcare", 250, 0],
		["childcare", 250.01, 0.01],
		["childcare", 400, 150],
		["meal", 900, 0],
		["parking", 900, 0],
		["allowance", 900, 0],
	])("%s of RM%d, not taxed: RM%d of it is", (kind, amount, taxed) => {
		for (const year of YEARS)
			expect(
				run(5000, [allowance(kind, amount, false, false)], 30, { year }).pay
					.taxed,
			).toBe(rm(5000) + rm(taxed));
	});

	it("taxes all of it when the payslip says it's taxed", () => {
		for (const kind of ["travel", "childcare"] as const)
			expect(run(5000, [allowance(kind, 200, false, true)]).pay.taxed).toBe(
				rm(5200),
			);
	});

	it("reaches take-home: RM800 of travel, with RM300 taxed and no EPF", () => {
		const r = run(5000, [allowance("travel", 800, false, false)]);
		// 5,800 - 550 EPF - 71.80 SOCSO and EIS on RM5,000 - 130.50 PCB.
		expect(r.takeHome).toBe(rm(5047.7));
	});
});

describe("Totals", () => {
	it("take-home and the employer's cost start from all the pay", () => {
		const r = run(5000, [
			allowance("meal", 200, true, false),
			varying("overtime", 300),
		]);
		expect(r.grossSalary).toBe(rm(5000));
		expect(r.takeHome).toBe(rm(5500) - r.totalDeductions);
		expect(r.employerCost).toBe(
			rm(5500) + r.epf.employer + r.socso.employer + r.eis.employer,
		);
	});

	it("PCB takes the EPF relief from the EPF paid, not from all the pay", () => {
		// EPF 330 x 12 = 3,960. 48,000 - 9,000 - 3,960 = 35,040: 600 + 6% of 40 = 602.40 a year.
		expect(run(3000, [varying("overtime", 1000)]).pcb.amount).toBe(rm(50.2));
	});
});

describe("Limits crossed by other pay", () => {
	it("SOCSO and EIS reach their ceiling with overtime", () => {
		const r = run(5900, [varying("overtime", 200)]);
		expect(r.socso.reasons).toEqual(["ceiling"]);
		expect(r.eis.reasons).toEqual(["ceiling"]);
		expect(run(5900, [allowance("travel", 200, false, true)]).socso).toEqual(
			run(5900).socso,
		);
	});

	it("EPF passes RM20,000 with commission, not with overtime", () => {
		const over = run(19_900, [varying("commission", 200)]);
		expect(over.epf).toEqual({
			employee: rm(2211),
			employer: rm(2412),
			reasons: ["above-20000"],
		});
		expect(run(19_900, [varying("overtime", 200)]).epf).toMatchObject({
			employee: rm(2189),
			reasons: [],
		});
	});

	it("from 60 only the employer pays EPF, on the pay EPF counts; from 75 nobody does", () => {
		const pay = [allowance("meal", 300, true, false), varying("overtime", 500)];
		expect(run(5000, pay, 60).epf).toMatchObject({
			employee: 0,
			employer: rm(212),
		});
		expect(run(5000, pay, 75).epf).toMatchObject({ employee: 0, employer: 0 });
	});
});

describe("Zakat", () => {
	it("counts all the pay, a tax-free allowance too", () => {
		// 4,200 x 12 = 50,400 - 12,000 - 3,960 EPF = 34,440, above the RM33,996 nisab; x 2.5%.
		const r = run(3000, [allowance("meal", 1200, false, false)], 30, {
			zakat: true,
		});
		expect(r.zakat).toMatchObject({
			counted: rm(34_440),
			annual: rm(861),
			monthly: rm(71.75),
		});
	});
});

describe("A month without overtime and commission", () => {
	it("leaves both out and keeps the allowances", () => {
		const meal = allowance("meal", 200, true, false);
		const all = details(5000, [
			meal,
			varying("overtime", 300),
			varying("commission", 400),
		]);
		expect(withoutVarying(all)).toEqual(details(5000, [meal]));
		expect(all.otherPay).toHaveLength(3);
	});
});
