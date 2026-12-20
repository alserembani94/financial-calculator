// PCB / income tax, v1 method (annual tax / 12). Research: docs/research/pcb.md, formulas.md §4, v1-baseline.md §4.

import { describe, expect, it } from "vitest";
import { residentBrackets as brackets2025 } from "../docs/research/data/tax-ya2025.json";
import { residentBrackets as brackets2026 } from "../docs/research/data/tax-ya2026.json";
import { CONFIG, PCB_TABLE_1 } from "../src/breakdown/data";
import { PCB_MINIMUM, pcbPayable } from "../src/breakdown/rules";
import { calculator, type MaritalStatus, rm } from "./calculator";

// The year's tax brackets, which LHDN's table is built from. The app reads only the table.
const brackets = (rows: typeof brackets2026) =>
	rows.map((r) => ({
		from: rm(r.fromExclusive),
		rateBp: Math.round(r.rate * 10000),
		taxAtFrom: rm(r.taxAtLowerBound),
	}));
const RESIDENT_BRACKETS = {
	2025: brackets(brackets2025),
	2026: brackets(brackets2026),
};

const tax = (
	salary: number,
	status: MaritalStatus = "single",
	children = 0,
	extraRelief = 0,
) => {
	const employeeEpf = calculator.epf(rm(salary), 30).employee;
	return calculator.annualTax({
		salary: rm(salary),
		employeeEpf,
		year: 2026,
		status,
		children,
		extraRelief,
	});
};
const pcb = (salary: number, status: MaritalStatus = "single", children = 0) =>
	calculator.breakdown({
		salary: rm(salary),
		age: 30,
		year: 2026,
		status,
		children,
	}).pcb;

describe("PCB: LHDN's monthly table is built from the tax brackets", () => {
	for (const year of [2025, 2026] as const) {
		it(`${year}: M is a bracket's lower limit, R its rate, and B the tax at M less the rebate below RM35,000`, () => {
			const brackets = RESIDENT_BRACKETS[year];
			for (const row of PCB_TABLE_1[year]) {
				const b = brackets.find((x) => x.from === row.M);
				expect(b, `bracket starting at ${row.M}`).toBeDefined();
				if (!b) continue;
				const below = row.M < rm(35000);
				expect(row.rateBp).toBe(b.rateBp);
				expect(row.B[1]).toBe(b.taxAtFrom - (below ? rm(400) : 0));
				expect(row.B[3]).toBe(row.B[1]);
				expect(row.B[2]).toBe(b.taxAtFrom - (below ? rm(800) : 0));
			}
		});
	}

	it("the 2025 and 2026 tables are identical", () => {
		expect(PCB_TABLE_1[2025]).toEqual(PCB_TABLE_1[2026]);
		expect(RESIDENT_BRACKETS[2025]).toEqual(RESIDENT_BRACKETS[2026]);
	});

	it("each bracket's starting tax is the sum of the bands below it", () => {
		const brackets = RESIDENT_BRACKETS[2026];
		for (let i = 1; i < brackets.length; i++) {
			const prev = brackets[i - 1];
			const width = brackets[i].from - prev.from;
			expect(brackets[i].taxAtFrom).toBe(
				prev.taxAtFrom + (width * prev.rateBp) / 10000,
			);
		}
	});
});

describe("PCB: reliefs", () => {
	it("2025 and 2026: self RM9,000, EPF up to RM4,000, spouse RM4,000, child RM2,000", () => {
		for (const year of [2025, 2026] as const) {
			const c = CONFIG[year];
			expect([
				c.selfRelief,
				c.epfRelief,
				c.spouseRelief,
				c.childRelief,
			]).toEqual([rm(9000), rm(4000), rm(4000), rm(2000)]);
		}
	});

	it("EPF relief is capped at RM4,000 a year", () => {
		const r = (employeeEpf: number) =>
			calculator.reliefs({
				salary: 0,
				employeeEpf: rm(employeeEpf),
				year: 2026,
			});
		expect(r(220)).toBe(rm(9000 + 2640));
		expect(r(550)).toBe(rm(9000 + 4000));
	});

	it("children count only outside Category 1; spouse relief only in Category 2", () => {
		const r = (status: MaritalStatus, children: number) =>
			calculator.reliefs({
				salary: 0,
				employeeEpf: 0,
				year: 2026,
				status,
				children,
			});
		expect(r("single", 3)).toBe(rm(9000));
		expect(r("married-spouse-working", 2)).toBe(rm(13000));
		expect(r("divorced-or-widowed", 2)).toBe(rm(13000));
		expect(r("married-spouse-not-working", 2)).toBe(rm(17000));
	});

	it("the RM350 SOCSO + EIS relief is left out of v1 (V3): RM5,000 PCB is RM110.00, or RM108.25 with it", () => {
		expect(pcb(5000)).toBe(rm(110));
		expect(Math.round(tax(5000, "single", 0, rm(350)) / 12)).toBe(rm(108.25));
	});
});

describe("PCB: annual tax and the monthly figure", () => {
	it.each([
		[2000, "0", "0"],
		[3500, "20", "0"],
		[4000, "200", "16.70"],
		[4001, "600.72", "50.10"],
		[5000, "1320", "110.00"],
		[9000, "8450", "704.20"],
		[15000, "26150", "2179.20"],
		[25000, "56150", "4679.20"],
	])("single RM%s: tax RM%s a year, PCB RM%s a month", (salary, annual, monthly) => {
		expect(tax(salary)).toBe(rm(annual));
		expect(pcb(salary)).toBe(rm(monthly));
	});

	it("the row is chosen on the whole-ringgit part of P (P = 35,000.99 stays in the 3% row)", () => {
		// RM5,000 gives P = 47,000; extra relief moves P to the boundary.
		expect(tax(5000, "single", 0, rm(11999.01))).toBe(rm(200.02));
		expect(tax(5000, "single", 0, rm(11999))).toBe(rm(600.06));
	});

	it("the RM400 rebate ends at RM35,000 chargeable income: RM4,000 is the last salary with it", () => {
		expect(tax(4000)).toBe(rm(200));
		expect(tax(4001) - tax(4000)).toBe(rm(400.72));
	});
});

describe("PCB: LHDN's rounding and minimum (pcb.md §3.6, spec 2026 §E; #443)", () => {
	// A month's tax before rounding, × 12, gives the year's tax pcbPayable takes.
	const year = (month: string) => rm(month) * 12;
	it("cuts the month to the sen, then rounds up to the next 5 sen", () => {
		expect(pcbPayable(year("287.02"))).toBe(rm("287.05"));
		expect(pcbPayable(year("152.06"))).toBe(rm("152.10"));
		expect(pcbPayable(year("152.05"))).toBe(rm("152.05"));
		expect(pcbPayable(year("110.00"))).toBe(rm("110.00"));
		// RM200 a year is 16.666… a month: cut to 16.66, up to 16.70 (not 16.67 half up).
		expect(pcbPayable(rm(200))).toBe(rm("16.70"));
	});
	it("takes nothing under RM10 a month, tested before rounding: 9.97 is 0, 10.00 is 10.00", () => {
		expect(PCB_MINIMUM).toBe(rm(10));
		expect(pcbPayable(year("9.97"))).toBe(0);
		expect(pcbPayable(year("9.99") + 11)).toBe(0);
		expect(pcbPayable(year("10.00"))).toBe(rm(10));
		expect(pcbPayable(0)).toBe(0);
	});
	it("takes zakat off after the RM10 test, never below 0, and rounds once on what is left", () => {
		expect(pcbPayable(year("12.00"), rm(5))).toBe(rm(7));
		expect(pcbPayable(year("100.00"), rm("33.33"))).toBe(rm("66.70"));
		expect(pcbPayable(year("50.00"), rm(80))).toBe(0);
		expect(pcbPayable(year("9.97"), rm(5))).toBe(0);
	});
	it("in the breakdown: RM3,777 takes nothing (9.97 a month); RM3,778 takes RM10.00", () => {
		expect(pcb(3777)).toBe(0);
		expect(pcb(3778)).toBe(rm(10));
	});
});

describe("PCB: marital status and children (v1-baseline.md §6)", () => {
	const table: [number, string, string[], string[]][] = [
		[3500, "0", ["0", "0", "0", "0"], ["0", "0", "0", "0"]],
		[4000, "16.70", ["16.70", "11.70", "0", "0"], ["0", "0", "0", "0"]],
		[
			4500,
			"80.00",
			["80.00", "70.00", "60.00", "16.70"],
			["60.00", "0", "0", "0"],
		],
		[
			5000,
			"110.00",
			["110.00", "100.00", "90.00", "80.00"],
			["90.00", "80.00", "70.00", "60.00"],
		],
		[
			6000,
			"207.50",
			["207.50", "189.20", "170.85", "152.50"],
			["170.85", "152.50", "134.20", "120.00"],
		],
		[
			8000,
			"514.20",
			["514.20", "482.50", "450.85", "419.20"],
			["450.85", "419.20", "387.50", "355.85"],
		],
		[
			10000,
			"929.20",
			["929.20", "887.50", "845.85", "804.20"],
			["845.85", "804.20", "767.50", "735.85"],
		],
		[
			15000,
			"2179.20",
			["2179.20", "2137.50", "2095.85", "2054.20"],
			["2095.85", "2054.20", "2012.50", "1970.85"],
		],
	];
	it.each(table)("RM%s", (salary, single, working, notWorking) => {
		expect(pcb(salary)).toBe(rm(single));
		working.forEach((v, kids) => {
			expect(pcb(salary, "married-spouse-working", kids)).toBe(rm(v));
			expect(pcb(salary, "divorced-or-widowed", kids)).toBe(rm(v));
		});
		notWorking.forEach((v, kids) => {
			expect(pcb(salary, "married-spouse-not-working", kids)).toBe(rm(v));
		});
	});

	it("single ignores children; Category 3 with no children equals single", () => {
		for (const salary of [3500, 5000, 9000]) {
			expect(pcb(salary, "single", 3)).toBe(pcb(salary));
			expect(pcb(salary, "married-spouse-working", 0)).toBe(pcb(salary));
		}
	});

	const firstWithPcb = (status: MaritalStatus, kids: number) => {
		for (let s = 1700; s <= 30000; s++) if (pcb(s, status, kids) > 0) return s;
		return null;
	};
	it.each([
		["single", 0, 3778],
		["married-spouse-working", 1, 3945],
		["married-spouse-working", 2, 4112],
		["married-spouse-working", 3, 4278],
		["married-spouse-not-working", 0, 4334],
		["married-spouse-not-working", 1, 4501],
		["married-spouse-not-working", 2, 4667],
		["married-spouse-not-working", 3, 4834],
	] as [
		MaritalStatus,
		number,
		number,
	][])("%s with %s children: PCB starts at RM%s", (status, kids, start) => {
		expect(firstWithPcb(status, kids)).toBe(start);
	});
});
