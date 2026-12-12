// The Tax relief working-out, from Salary only (#326, test seam 1 of #297): golden cases worked by
// hand, and the rules the page stands on. Prior art: Salary's breakdown tests.

import { describe, expect, it } from "vitest";
import { breakdown, DEFAULT_OPTIONS, type Details, YEARS } from "#/breakdown";
import { CONFIG } from "#/breakdown/data";
import {
	fromSalary,
	limitsUsed,
	type SalaryOptions,
	socsoEisCap,
	workOut,
} from "./calculate";
import { reliefFor } from "./reliefs";
import type { PaidEntry } from "./storage";

const OPTIONS: SalaryOptions = { skbbk: true };
const single = (salary: number, age = 30): Details => ({
	salary,
	age,
	status: "single",
	children: 0,
});

describe("the SOCSO and EIS relief's limit", () => {
	it("is RM350 in each year, read from the year file (#325)", () => {
		for (const year of YEARS)
			expect(socsoEisCap(year), String(year)).toBe(35_000);
	});
});

describe("with nothing entered", () => {
	// From 60 there's no employee SOCSO or EIS, so nothing at all is added to Salary's reliefs.
	for (const year of YEARS)
		for (const details of [
			single(600_000, 62),
			{ ...single(1_200_000, 65), status: "married-spouse-not-working" },
			{
				...single(450_000, 61),
				status: "married-spouse-working",
				children: 3,
			},
		] as Details[])
			it(`${year}, ${details.status}, RM${details.salary / 100}: tax after reliefs is Salary's tax exactly`, () => {
				const salary = breakdown(details, { ...DEFAULT_OPTIONS, year });
				const from = fromSalary(details, OPTIONS, year);
				expect(from.socsoEis).toBe(0);
				expect(workOut(from).taxAfter).toBe(salary.pcb.annualTax);
			});

	it("for anyone, without the SOCSO and EIS relief: Salary's tax exactly", () => {
		for (const year of YEARS)
			for (let salary = 170_000; salary <= 3_000_000; salary += 37_311) {
				const details = { ...single(salary), children: 2 };
				for (const status of [
					"single",
					"married-spouse-not-working",
					"married-spouse-working",
					"divorced-or-widowed",
				] as const) {
					const d = { ...details, status };
					const from = { ...fromSalary(d, OPTIONS, year), socsoEis: 0 };
					expect(workOut(from).taxAfter).toBe(
						breakdown(d, { ...DEFAULT_OPTIONS, year }).pcb.annualTax,
					);
				}
			}
	});
});

describe("golden cases, worked by hand (#297)", () => {
	it("RM6,000 a month, single, 2026: RM2,490 before SOCSO and EIS; RM2,451.50 with them", () => {
		const from = fromSalary(single(600_000), OPTIONS, 2026);
		// RM72,000 less EPF RM4,000 (capped) and yourself RM9,000: RM59,000 chargeable.
		// RM1,500 on the first RM50,000, then 11% of RM9,000: RM2,490.
		expect(workOut({ ...from, socsoEis: 0 }).taxAfter).toBe(249_000);
		const year = workOut(from);
		// SOCSO (without LINDUNG 24 Jam) and EIS pass RM350, so RM350 more relief: 11% of it, RM38.50.
		expect(year.counted.socsoEis).toEqual({ used: 35_000, cap: 35_000 });
		expect(year.taxAfter).toBe(245_150);
		// Salary's PCB, RM207.50 a month × 12.
		expect(from.pcb).toBe(20_750);
		expect(year.pcbYear).toBe(249_000);
		expect(year.refund).toBe(3_850);
		expect(year.counted).toEqual({
			self: 900_000,
			spouse: null,
			children: null,
			epf: { used: 400_000, cap: 400_000 },
			socsoEis: { used: 35_000, cap: 35_000 },
			total: 1_335_000,
		});
	});

	it("a married couple with a spouse at home and two children: every row Salary counts", () => {
		const details: Details = {
			salary: 800_000,
			age: 40,
			status: "married-spouse-not-working",
			children: 2,
		};
		const year = workOut(fromSalary(details, OPTIONS, 2026));
		expect(year.counted).toEqual({
			self: 900_000,
			spouse: 400_000,
			children: { count: 2, each: 200_000, total: 400_000 },
			epf: { used: 400_000, cap: 400_000 },
			socsoEis: { used: 35_000, cap: 35_000 },
			total: 2_135_000,
		});
	});
});

describe("SOCSO and EIS (#294)", () => {
	it("are capped at RM350 a year, and below it count in full", () => {
		// RM2,000 a month: SOCSO RM9.75 (2025's table) and EIS RM3.90, RM163.80 a year.
		const low = fromSalary(single(200_000), OPTIONS, 2025);
		expect(low.socsoEis * 12).toBeLessThan(35_000);
		expect(workOut(low).counted.socsoEis).toEqual({
			used: low.socsoEis * 12,
			cap: 35_000,
		});
		for (const salary of [500_000, 600_000, 1_000_000, 2_000_000]) {
			const high = fromSalary(single(salary), OPTIONS, 2026);
			expect(high.socsoEis * 12).toBeGreaterThan(35_000);
			expect(workOut(high).counted.socsoEis.used).toBe(35_000);
		}
	});

	it("leave out the LINDUNG 24 Jam (SKBBK) part, whether or not Salary includes it", () => {
		const details = single(300_000);
		const withSkbbk = breakdown(details, { ...DEFAULT_OPTIONS, year: 2026 });
		expect(withSkbbk.socso.skbbk).toBeGreaterThan(0);
		const on = fromSalary(details, OPTIONS, 2026);
		const off = fromSalary(details, { ...OPTIONS, skbbk: false }, 2026);
		expect(on.socsoEis).toBe(
			withSkbbk.socso.employee - withSkbbk.socso.skbbk + withSkbbk.eis.employee,
		);
		expect(on.socsoEis).toBe(off.socsoEis);
	});

	it("count in tax after reliefs, at the person's top rate", () => {
		// RM4,500 a month in 2025: RM41,000 chargeable, in the 6% band, so RM x of relief saves 6% of it.
		const from = fromSalary(single(450_000), OPTIONS, 2025);
		const relief = workOut(from).counted.socsoEis.used;
		const without = workOut({ ...from, socsoEis: 0 }).taxAfter;
		expect(without - workOut(from).taxAfter).toBe(
			Math.floor((relief * 600) / 10_000),
		);
	});
});

describe("the possible refund", () => {
	it("is never below 0, even where Salary's monthly rounding puts PCB × 12 under the tax", () => {
		let found = 0;
		for (const year of YEARS)
			for (let salary = 300_000; salary <= 2_000_000; salary += 1_003) {
				// From 60: no SOCSO or EIS relief, so only the rounding is left.
				const from = fromSalary(single(salary, 62), OPTIONS, year);
				const result = workOut(from);
				expect(result.refund).toBeGreaterThanOrEqual(0);
				if (result.pcbYear < result.taxAfter) {
					found++;
					expect(result.refund).toBe(0);
				}
			}
		// The sweep did reach the case it's about.
		expect(found).toBeGreaterThan(0);
	});

	it("is 0 with no tax at all", () => {
		const result = workOut(fromSalary(single(170_000), OPTIONS, 2026));
		expect(result).toMatchObject({ pcbYear: 0, taxAfter: 0, refund: 0 });
	});
});

// --- What was paid in the year (#327) --------------------------------------------------------

const paid = (
	relief: PaidEntry["relief"],
	amount: number,
	id = 1,
	name = "",
): PaidEntry => ({ id, relief, amount, name });

describe("what was paid in the year (#327)", () => {
	it("golden: RM6,000 single, 2026, RM7,000 of insurance: RM1,720 before SOCSO and EIS, RM1,681.50 with them", () => {
		const from = fromSalary(single(600_000), OPTIONS, 2026);
		const insurance = [
			paid("lifeInsurance", 300_000, 1),
			paid("educationMedicalInsurance", 400_000, 2),
		];
		// RM59,000 less RM7,000: RM52,000 chargeable. RM1,500 on the first RM50,000, then 11% of
		// RM2,000: RM1,720 (#297's golden, worked before the SOCSO and EIS relief).
		expect(workOut({ ...from, socsoEis: 0 }, insurance).taxAfter).toBe(172_000);
		// With the RM350 SOCSO and EIS relief too: RM51,650, so 11% of RM1,650 on top: RM1,681.50.
		const year = workOut(from, insurance);
		expect(year.taxAfter).toBe(168_150);
		expect(year.added).toBe(700_000);
		expect(year.refund).toBe(249_000 - 168_150);
		// What Salary already counts is unchanged by what's entered.
		expect(year.counted.total).toBe(1_335_000);
		expect(year.limits).toEqual([
			{
				relief: "lifeInsurance",
				cap: 300_000,
				used: 300_000,
				over: 0,
				fromSalary: 0,
				entries: [insurance[0]],
				spilled: 0,
				sharedCap: null,
			},
			{
				relief: "educationMedicalInsurance",
				cap: 400_000,
				used: 400_000,
				over: 0,
				fromSalary: 0,
				entries: [insurance[1]],
				spilled: 0,
				sharedCap: null,
			},
		]);
	});

	it("each relief counts up to its limit: above it is kept, but only the limit counts", () => {
		const from = { ...fromSalary(single(600_000), OPTIONS, 2026), socsoEis: 0 };
		// Sports RM1,000 a year: RM1,800 in two entries.
		const sports = [paid("sports", 100_000, 1), paid("sports", 80_000, 2)];
		const year = workOut(from, sports);
		expect(year.limits).toEqual([
			expect.objectContaining({
				relief: "sports",
				cap: 100_000,
				used: 100_000,
				over: 80_000,
				entries: sports,
			}),
		]);
		expect(year.added).toBe(100_000);
		// The same tax as RM1,000 entered exactly.
		expect(year.taxAfter).toBe(
			workOut(from, [paid("sports", 100_000)]).taxAfter,
		);
		// RM58,000 chargeable: RM1,500 + 11% of RM8,000.
		expect(year.taxAfter).toBe(238_000);
	});

	it("every main amount tile counts against its own limit from the year file, in the list's order", () => {
		const caps: Record<string, number> = {
			medical: 1_000_000,
			parentsMedical: 800_000,
			educationSelf: 700_000,
			lifestyle: 250_000,
			sports: 100_000,
			childcare: 300_000,
			lifeInsurance: 300_000,
			educationMedicalInsurance: 400_000,
			sspn: 800_000,
			prsDeferredAnnuity: 300_000,
		};
		for (const year of YEARS) {
			const entries = Object.keys(caps).map((id, i) =>
				paid(id as PaidEntry["relief"], 5_000_000, i + 1),
			);
			const limits = limitsUsed(year, entries, 0);
			expect(limits.map((l) => l.relief)).toEqual(Object.keys(caps));
			for (const l of limits) {
				expect(l.cap, `${year} ${l.relief}`).toBe(caps[l.relief]);
				expect(l.used).toBe(l.cap);
				expect(l.over).toBe(5_000_000 - l.cap);
			}
		}
	});

	it("an entry that isn't an amount relief that year counts nothing (donations come with #329)", () => {
		const from = fromSalary(single(600_000), OPTIONS, 2025);
		const year = workOut(from, [
			paid("tourismAdmission", 100_000, 1), // 2026 only
			{ ...paid("donations", 100_000, 2), donation: "approvedBody" },
			paid("disabledSelf", 100_000, 3), // a yes or no
		]);
		expect(year.limits).toEqual([]);
		expect(year.added).toBe(0);
		expect(year.taxAfter).toBe(workOut(from).taxAfter);
	});
});

describe("s.49: voluntary EPF shares the EPF relief, then life insurance's (#297.1)", () => {
	it("with the salary's EPF already at RM4,000, voluntary EPF all goes into life insurance's RM3,000", () => {
		// RM6,000 a month: EPF RM7,920 a year, so the EPF relief's RM4,000 is full.
		const from = { ...fromSalary(single(600_000), OPTIONS, 2026), socsoEis: 0 };
		const voluntary = paid("voluntaryEpf", 200_000);
		const year = workOut(from, [voluntary]);
		expect(year.limits).toEqual([
			{
				relief: "lifeInsurance",
				cap: 300_000,
				used: 200_000,
				over: 0,
				fromSalary: 0,
				entries: [],
				spilled: 200_000,
				sharedCap: 700_000,
			},
			{
				relief: "voluntaryEpf",
				cap: 400_000,
				used: 400_000,
				over: 0,
				fromSalary: 400_000,
				entries: [voluntary],
				spilled: 0,
				sharedCap: 700_000,
			},
		]);
		expect(year.added).toBe(200_000);
		// RM57,000 chargeable: RM1,500 + 11% of RM7,000.
		expect(year.taxAfter).toBe(227_000);
	});

	it("with life insurance entered too, the two share RM3,000, and above it isn't counted", () => {
		const from = { ...fromSalary(single(600_000), OPTIONS, 2026), socsoEis: 0 };
		const year = workOut(from, [
			paid("voluntaryEpf", 200_000, 1),
			paid("lifeInsurance", 200_000, 2),
		]);
		const life = year.limits.find((l) => l.relief === "lifeInsurance");
		expect(life).toMatchObject({
			used: 300_000,
			over: 100_000,
			spilled: 200_000,
			sharedCap: 700_000,
		});
		expect(year.added).toBe(300_000);
		// Never more than the RM7,000 the two limits make together.
		expect(year.counted.epf.used + year.added).toBe(700_000);
		expect(year.taxAfter).toBe(
			workOut(from, [paid("lifeInsurance", 300_000)]).taxAfter,
		);
	});

	it("with the salary's EPF under RM4,000, voluntary EPF fills the EPF relief first, then spills", () => {
		// RM2,000 a month: the salary's EPF uses part of the RM4,000.
		const from = { ...fromSalary(single(200_000), OPTIONS, 2026), socsoEis: 0 };
		const epf = from.employeeEpf * 12;
		expect(epf).toBeLessThan(400_000);
		const room = 400_000 - epf;
		const year = workOut(from, [paid("voluntaryEpf", room + 64_000)]);
		expect(year.limits.find((l) => l.relief === "voluntaryEpf")).toMatchObject({
			used: 400_000,
			fromSalary: epf,
		});
		expect(year.limits.find((l) => l.relief === "lifeInsurance")).toMatchObject(
			{
				used: 64_000,
				spilled: 64_000,
			},
		);
		expect(year.added).toBe(room + 64_000);
	});

	it("voluntary EPF within the room left counts in full, with nothing spilled", () => {
		const from = { ...fromSalary(single(200_000), OPTIONS, 2025), socsoEis: 0 };
		const year = workOut(from, [paid("voluntaryEpf", 50_000)]);
		expect(year.limits).toEqual([
			expect.objectContaining({
				relief: "voluntaryEpf",
				used: from.employeeEpf * 12 + 50_000,
				sharedCap: null,
			}),
		]);
		expect(year.added).toBe(50_000);
	});

	it("without a salary, voluntary EPF has the whole RM4,000, then life insurance's RM3,000, then no more", () => {
		const limits = limitsUsed(2026, [paid("voluntaryEpf", 800_000)], 0);
		expect(limits).toEqual([
			expect.objectContaining({
				relief: "lifeInsurance",
				used: 300_000,
				over: 100_000,
				spilled: 400_000,
			}),
			expect.objectContaining({
				relief: "voluntaryEpf",
				used: 400_000,
				fromSalary: 0,
			}),
		]);
	});
});

// CR327-3: the EPF relief's limit is read twice, by Salary (CONFIG's `epfRelief`, for the salary's
// EPF) and by the year file's `epf` row (voluntary EPF's room). A data update to one alone would
// count EPF twice or lose it, so each year ties the two.
describe("the EPF relief's limit, one figure in each year", () => {
	for (const year of YEARS)
		it(`${year}: voluntary EPF's limit is Salary's EPF relief, and it overflows into life insurance's`, () => {
			const epf = reliefFor(year, "voluntaryEpf");
			expect(epf?.cap).toBe(CONFIG[year].epfRelief);
			expect(epf?.overflow?.into).toBe("lifeInsurance");
			expect(epf?.overflow?.cap).toBe(reliefFor(year, "lifeInsurance")?.cap);
		});
});
