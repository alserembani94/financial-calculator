// PCB / income tax, v1 method (annual tax / 12). Research: docs/research/pcb.md, formulas.md §4, v1-baseline.md §4.

import { describe, expect, it } from "vitest";
import { residentBrackets as brackets2025 } from "../docs/research/data/tax-ya2025.json";
import { residentBrackets as brackets2026 } from "../docs/research/data/tax-ya2026.json";
import { breakdown, DEFAULT_OPTIONS } from "../src/breakdown";
import { CONFIG, PCB_TABLE_1 } from "../src/breakdown/data";
import { PCB_MINIMUM, pcbMonths, pcbPayable } from "../src/breakdown/rules";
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
		[3500, "20", "1.70"],
		[4000, "200", "16.70"],
		[4001, "600.72", "50.10"],
		[5000, "1320", "110.00"],
		[9000, "8450", "704.20"],
		[15000, "26150", "2179.20"],
		[25000, "56150", "4679.20"],
	])(
		"single RM%s: tax RM%s a year, PCB RM%s a month",
		(salary, annual, monthly) => {
			expect(tax(salary)).toBe(rm(annual));
			expect(pcb(salary)).toBe(rm(monthly));
		},
	);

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
	it("keeps an average month under RM10, rounded up: the months after take it in (CR443-1)", () => {
		expect(PCB_MINIMUM).toBe(rm(10));
		expect(pcbPayable(year("9.97"))).toBe(rm(10));
		expect(pcbPayable(year("1.66"))).toBe(rm("1.70"));
		expect(pcbPayable(11)).toBe(0);
		expect(pcbPayable(0)).toBe(0);
	});
	it("in the breakdown: RM3,777 averages 9.97 a month, shown as 10.00 with the under-RM10 reason; RM3,778 is 10.00", () => {
		const b = (salary: number) =>
			calculator.breakdown({ salary: rm(salary), age: 30, year: 2026 });
		expect(pcb(3777)).toBe(rm(10));
		expect(pcb(3778)).toBe(rm(10));
		const reasons = (salary: number) =>
			breakdown(
				{
					salary: rm(salary),
					otherPay: [],
					age: 30,
					status: "single",
					children: 0,
				},
				{ ...DEFAULT_OPTIONS, year: 2026 },
			).pcb.reasons;
		expect(reasons(3777)).toEqual(["under-minimum"]);
		expect(reasons(3778)).toEqual([]);
		const raw = (salary: number) => b(salary).annualTax;
		expect(Math.floor(raw(3777) / 12)).toBe(rm("9.97"));
		expect(Math.floor(raw(3778) / 12)).toBe(rm(10));
	});
});

describe("PCB: the 12 months as LHDN's method deducts them (pcb.md §3.2 steps 5–8; CR443-2)", () => {
	const total = (months: number[]) => months.reduce((a, m) => a + m, 0);
	const year = (month: string) => rm(month) * 12;
	it("adds up to the year's tax, or up to 4 sen over, where the months are RM10 or more", () => {
		// RM2,121.50: 10 months of 176.80, then 176.75 twice, as each month evens out the rest.
		expect(pcbMonths(rm("2121.50"))).toEqual([
			...Array(10).fill(rm("176.80")),
			rm("176.75"),
			rm("176.75"),
		]);
		for (let tax = rm(120); tax <= rm(20000); tax += 997) {
			const over = total(pcbMonths(tax)) - tax;
			expect(over, `tax ${tax}`).toBeGreaterThanOrEqual(0);
			expect(over, `tax ${tax}`).toBeLessThanOrEqual(4);
		}
	});
	it("takes nothing in a month under RM10, tested before rounding, so the low bands pay later (pcb.md §3.11)", () => {
		// RM3,500 single: RM20 a year: nothing January to October, then RM10.00 twice.
		expect(pcbMonths(rm(20))).toEqual([...Array(10).fill(0), rm(10), rm(10)]);
		expect(pcbMonths(tax(3500))).toEqual([
			...Array(10).fill(0),
			rm(10),
			rm(10),
		]);
		// RM3,700: nothing for 3 months, then 10.20–10.25 from April, RM92.00 in the year.
		const at3700 = pcbMonths(tax(3700));
		expect(at3700.slice(0, 3)).toEqual([0, 0, 0]);
		expect(at3700[3]).toBeGreaterThanOrEqual(rm("10.20"));
		expect(total(at3700)).toBe(rm(92));
		// 9.97 a month is under RM10 until the months left are few enough.
		expect(pcbMonths(year("9.97"))[0]).toBe(0);
		expect(pcbMonths(year("10.00"))).toEqual(Array(12).fill(rm(10)));
		// A year's tax under RM10 is never deducted.
		expect(total(pcbMonths(rm("9.99")))).toBe(0);
		expect(pcbMonths(0)).toEqual(Array(12).fill(0));
	});
	it("takes payroll zakat off after the RM10 test, never below 0, and rounds once on what is left (spec §E.5)", () => {
		const flat = (zakat: number) => Array(12).fill(zakat);
		// RM12 a month, RM5 of zakat: 7.00 is still deducted, as its month passed the RM10 test.
		expect(pcbMonths(year("12.00"), flat(rm(5)))[0]).toBe(rm(7));
		// 100.00 − 33.33 = 66.67, up to 66.70.
		expect(pcbMonths(year("100.00"), flat(rm("33.33")))[0]).toBe(rm("66.70"));
		// Zakat above the month: nothing, never below 0.
		expect(pcbMonths(year("50.00"), flat(rm(80)))).toEqual(flat(0));
		// Under RM10 before zakat: nothing, whatever the zakat.
		expect(pcbMonths(year("9.97"), flat(rm(5)))[0]).toBe(0);
		// The year: the tax less the year's zakat, to within the round-up.
		const months = pcbMonths(rm(2490), flat(rm("83.33")));
		expect(
			total(months) - (rm(2490) - rm("83.33") * 12),
		).toBeGreaterThanOrEqual(0);
		expect(total(months) - (rm(2490) - rm("83.33") * 12)).toBeLessThanOrEqual(
			4,
		);
	});
	it("takes each month's zakat as it is paid: a month without it is a month in full", () => {
		const zakat = [...Array(10).fill(rm(100)), 0, 0];
		const months = pcbMonths(rm(2490), zakat);
		expect(months[0]).toBe(rm("107.50"));
		expect(total(months)).toBe(rm(2490) - rm(1000));
	});
});

describe("PCB: marital status and children (v1-baseline.md §6)", () => {
	const table: [number, string, string[], string[]][] = [
		[3500, "1.70", ["1.70", "0", "0", "0"], ["0", "0", "0", "0"]],
		[4000, "16.70", ["16.70", "11.70", "6.70", "1.70"], ["0", "0", "0", "0"]],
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
		["single", 0, 3445],
		["married-spouse-working", 1, 3612],
		["married-spouse-working", 2, 3779],
		["married-spouse-working", 3, 3945],
		["married-spouse-not-working", 0, 4334],
		["married-spouse-not-working", 1, 4501],
		["married-spouse-not-working", 2, 4667],
		["married-spouse-not-working", 3, 4834],
	] as [MaritalStatus, number, number][])(
		"%s with %s children: PCB starts at RM%s",
		(status, kids, start) => {
			expect(firstWithPcb(status, kids)).toBe(start);
		},
	);
});
