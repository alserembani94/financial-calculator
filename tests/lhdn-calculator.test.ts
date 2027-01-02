// The app's PCB against LHDN's own calculators: the 2024 one at calcpcb.hasil.gov.my, and for other
// pay and changing pay the 2026 one at calcpcbplus.hasil.gov.my (#564, #577). Their results are kept
// in docs/research/data/pcb-verification-cases.json. The golden cases come from a script that
// shares the app's tables and reading of the rules, so only these would catch a rule misread in both.
// LHDN's table and formula are the same in 2024, 2025 and 2026 (docs/research/pcb.md §3). 2027's
// table is new: its check is the worked example in LHDN's own 2027 specification.

import { describe, expect, it } from "vitest";
import {
	lhdnCalculator2024,
	lhdnCalculator2026,
	lhdnCalculator2026ChangingPay,
	official,
} from "../docs/research/data/pcb-verification-cases.json";
import type { OtherPay } from "../src/breakdown";
import { pcbMonths, pcbPayable } from "../src/breakdown/rules";
import { NO_CHANGES, type PayChanges } from "../src/pay-changes/changes";
import { workOutYear } from "../src/pay-changes/year";
import { calculator, type MaritalStatus, rm } from "./calculator";

/** LHDN's figures for one of its cases, in sen. */
function lhdn(id: string) {
	const found = [
		...lhdnCalculator2024.selected,
		...lhdnCalculator2026.selected,
	].find((row) => row.id === id);
	if (!found) throw new Error(`No LHDN case ${id}`);
	const sen = (figure: string) => rm(figure.replaceAll(",", ""));
	return { yearlyTax: sen(found.yearlyTax), payable: sen(found.payable) };
}

/** The years whose table and reliefs are the ones these results were taken under. 2027's are new (Act 890). */
const SAME_TABLE = [2025, 2026] as const;

const SPOUSE_WORKING = "married-spouse-working";
const SPOUSE_NOT_WORKING = "married-spouse-not-working";

/**
 * The cases Salary can work out: a monthly salary with EPF at 11%, and nothing else that month.
 * Left out of this list: bonus months, the cases typed into the middle of LHDN's working, and c11,
 * whose marital status wasn't recorded.
 */
const CASES: [string, number, MaritalStatus, number][] = [
	["c01", 3000, "single", 0],
	["c12", 4000, "single", 0],
	["t-s11-3778", 3778, "single", 0],
	["c02", 5000, "single", 0],
	["c03", 10_000, "single", 0],
	["c04", 8000, SPOUSE_NOT_WORKING, 2],
	["t-c2-4334", 4334, SPOUSE_NOT_WORKING, 0],
	["t-c2k2-4667", 4667, SPOUSE_NOT_WORKING, 2],
	["c05", 8000, SPOUSE_WORKING, 2],
	["c05b", 8000, SPOUSE_WORKING, 0],
];

describe.each(SAME_TABLE)(
	"PCB for %s, as LHDN's calculator gives it",
	(year) => {
		const app = (salary: number, status: MaritalStatus, children: number) =>
			calculator.breakdown({
				salary: rm(salary),
				age: 30,
				year,
				status,
				children,
			});

		it.each(CASES)(
			"%s: RM%s, %s, children: %s",
			(id, salary, status, children) => {
				const expected = lhdn(id);
				const { annualTax, pcb } = app(salary, status, children);
				expect(pcb).toBe(expected.payable);
				// LHDN spreads the RM4,000 EPF relief over 12 months and cuts each to the sen, so its year can
				// be a few sen of income, and a sen of tax, above the app's.
				expect(Math.abs(annualTax - expected.yearlyTax)).toBeLessThanOrEqual(1);
			},
		);

		it("RM3,777 single: LHDN takes nothing in January, as the month is under RM10; the app shows the year's average instead (#443)", () => {
			const { annualTax, pcb } = app(3777, "single", 0);
			const january = lhdn("t-s11-3777");
			expect(january.payable).toBe(0);
			expect(pcbMonths(annualTax)[0]).toBe(january.payable);
			expect(pcb).toBe(pcbPayable(annualTax));
			expect(pcb).toBe(rm(10));
		});
	},
);

/** Cases Salary has no field for, through the rules it and Tax relief share. All single. */
const RULE_CASES: [
	string,
	{ salary: number; epf: number; zakat?: number; relief?: number },
][] = [
	["c07", { salary: 5000, epf: 0 }],
	["t-s0-3444", { salary: 3444, epf: 0 }],
	["t-s0-3445", { salary: 3445, epf: 0 }],
	["c10", { salary: 5000, epf: 550, relief: 2500 }],
	["c06a", { salary: 5000, epf: 550, zakat: 50 }],
	["c06b", { salary: 5000, epf: 550, zakat: 150 }],
	["z-110-z5033", { salary: 5000, epf: 550, zakat: 50.33 }],
];

describe.each(SAME_TABLE)(
	"The month's PCB for %s with no EPF, reliefs through payroll or zakat, as LHDN's calculator gives it",
	(year) => {
		it.each(RULE_CASES)(
			"%s: %o",
			(id, { salary, epf, zakat = 0, relief = 0 }) => {
				const tax = calculator.annualTax({
					salary: rm(salary),
					employeeEpf: rm(epf),
					year,
					status: "single",
					children: 0,
					extraRelief: rm(relief),
				});
				const january = pcbMonths(tax, Array(12).fill(rm(zakat)))[0];
				expect(january).toBe(lhdn(id).payable);
			},
		);
	},
);

const allowance = (
	kind: "travel" | "childcare" | "allowance",
	amount: number,
	{ epf, taxed = false }: { epf: boolean; taxed?: boolean },
): OtherPay => ({ id: 1, kind, amount: rm(amount), epf, taxed });
const varying = (
	kind: "overtime" | "commission",
	amount: number,
): OtherPay => ({ id: 1, kind, amount: rm(amount) });

/**
 * Other pay, in LHDN's 2026 calculator (#564). Its page asks for the taxed part of an allowance, so
 * these prove what happens to that part; the tax-free limits come from LHDN's published rules.
 */
const OTHER_PAY_CASES: [string, number, OtherPay[]][] = [
	["ot", 5000, [varying("overtime", 800)]],
	["ot-low", 2800, [varying("overtime", 1200)]],
	[
		"allowance-epf",
		5000,
		[allowance("allowance", 400, { epf: true, taxed: true })],
	],
	[
		"allowance-no-epf",
		5000,
		[allowance("allowance", 400, { epf: false, taxed: true })],
	],
	["travel", 5000, [allowance("travel", 700, { epf: false })]],
	[
		"travel-childcare",
		5000,
		[
			allowance("travel", 700, { epf: false }),
			allowance("childcare", 400, { epf: true }),
		],
	],
	["commission", 5000, [varying("commission", 1200)]],
	[
		"all-married-2-children",
		6000,
		[
			varying("overtime", 650),
			varying("commission", 900),
			allowance("allowance", 300, { epf: true, taxed: true }),
			allowance("travel", 800, { epf: false }),
			allowance("childcare", 450, { epf: false }),
		],
	],
];

describe("PCB with other pay in 2026, as LHDN's calculator gives it (#564)", () => {
	it.each(OTHER_PAY_CASES)("%s", (id, salary, otherPay) => {
		const married = id === "all-married-2-children";
		const { annualTax, pcb, epf } = calculator.breakdown({
			salary: rm(salary),
			otherPay,
			age: 30,
			year: 2026,
			status: married ? SPOUSE_NOT_WORKING : "single",
			children: married ? 2 : 0,
		});
		const typed = lhdnCalculator2026.selected.find((row) => row.id === id);
		// The EPF typed into LHDN's page has to be the app's, or the two aren't the same case.
		expect(epf.employee).toBe(rm(typed?.inputs.e ?? 0));
		const expected = lhdn(id);
		expect(pcb).toBe(expected.payable);
		// LHDN's year can be a sen above the app's, as in the cases above.
		expect(Math.abs(annualTax - expected.yearlyTax)).toBeLessThanOrEqual(1);
	});
});

const from = (month: number, pay: number, moved = false): PayChanges => ({
	...NO_CHANGES,
	later: [{ id: 1, pay: rm(pay), from: month, moved, keeps: [], extra: null }],
});
const withBonus = (
	month: number,
	amount: number,
	changes = NO_CHANGES,
): PayChanges => ({
	...changes,
	once: [{ id: 2, kind: "bonus", amount: rm(amount), month }],
});

const CHANGING_PAY_CASES: [string, number, PayChanges][] = [
	["raise", 5000, from(7, 6000)],
	["raise-and-bonus", 5000, withBonus(7, 6000, from(7, 6000))],
	["new-employer-with-tp3", 5000, from(7, 15_000, true)],
	["new-employer-without-tp3", 5000, from(7, 15_000, true)],
	["bonus-low-pay", 3000, withBonus(3, 9000)],
	["married-raise-and-bonus", 6000, withBonus(4, 7500, from(4, 7500))],
];

describe("PCB in a year where pay changes, as LHDN gives it (#577)", () => {
	it.each(CHANGING_PAY_CASES)("%s", (id, salary, changes) => {
		const found = lhdnCalculator2026ChangingPay.selected.find(
			(row) => row.id === id,
		);
		if (!found) throw new Error(`No LHDN case ${id}`);
		const { inputs, payable } = found;
		const married = id.startsWith("married");
		const year = workOutYear(
			{
				salary: rm(salary),
				otherPay: [],
				age: 30,
				status: married ? SPOUSE_NOT_WORKING : "single",
				children: married ? 2 : 0,
			},
			changes,
			{ year: 2026, skbbk: true },
		);
		const months = id.endsWith("without-tp3")
			? year.withoutTp3?.months
			: year.months;
		const before = year.months.slice(0, inputs.month - 1);
		// What was typed as the year so far has to be the app's, or the two aren't the same case.
		if (inputs.prior) {
			const sum = (key: "taxed" | "epf" | "pcb") =>
				before.reduce((total, month) => total + month[key], 0);
			expect([sum("taxed"), sum("epf"), sum("pcb")]).toEqual([
				rm(inputs.prior.a),
				rm(inputs.prior.h),
				rm(inputs.prior.j),
			]);
		}
		expect(months?.[inputs.month - 1].pcb).toBe(rm(payable));
	});

	it("2027: RM95.00 a month in LHDN's own example, RM5,500, married, wife working, 3 children", () => {
		// "Example of calculation", LHDN's PCB specification for 2027, pages 51 and 52. Its later months
		// have reliefs given to the employer, which Pay changes doesn't ask for.
		const { months } = workOutYear(
			{
				salary: rm(5500),
				otherPay: [],
				age: 30,
				status: SPOUSE_WORKING,
				children: 3,
			},
			NO_CHANGES,
			{ year: 2027, skbbk: true },
		);
		expect(months.slice(0, 2).map((month) => month.pcb)).toEqual([
			rm(95),
			rm(95),
		]);
	});

	it("rounds the month's PCB and the bonus's up once, together (docs/research/pcb.md §3.8)", () => {
		const { months } = workOutYear(
			{
				salary: rm(10_000),
				otherPay: [],
				age: 30,
				status: "single",
				children: 0,
			},
			withBonus(1, 10_000),
			{ year: 2026, skbbk: true },
		);
		expect(months[0].pcb).toBe(rm(3429.25));
	});

	it("LHDN's published year with a bonus in October and a raise in November, without EPF", () => {
		const published = official.find((c) => c.id === "lhdn-slides-2023-actual");
		if (!published) throw new Error("No LHDN example");
		// From 60 no EPF is taken from the employee, as in LHDN's example. Its tax table is 2026's.
		const { months } = workOutYear(
			{
				salary: rm(3500),
				otherPay: [],
				age: 60,
				status: "single",
				children: 0,
			},
			withBonus(10, 10_000, from(11, 4000)),
			{ year: 2026, skbbk: true },
		);
		expect(months.map((month) => month.pcb)).toEqual(
			(published.expected as number[]).map(rm),
		);
	});
});
