// The Tax relief working-out, from Salary only (#326, test seam 1 of #297): golden cases worked by
// hand, and the rules the page stands on. Prior art: Salary's breakdown tests.

import { describe, expect, it } from "vitest";
import { breakdown, DEFAULT_OPTIONS, type Details, YEARS } from "#/breakdown";
import { CONFIG } from "#/breakdown/data";
import { CATEGORY } from "#/breakdown/rules";
import type { Line } from "#/commitments";
import {
	countsIn,
	donationsIn,
	fromSalary,
	inYear,
	limitsUsed,
	placeIn,
	type SalaryOptions,
	socsoEisCap,
	taxAtRates,
	workOut,
	zakatFor,
	zakatWorking,
} from "./calculate";
import { RELIEF_LISTS, reliefFor, type YearReliefs } from "./reliefs";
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
		// Salary's PCB, RM207.50 a month; the 12 months come to RM2,490.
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

/** A limit row's parts that only #328's reliefs set: no kinds, not a yes, nothing shared. */
const PLAIN = {
	fixed: false,
	fromSalaryOf: null,
	notApplied: false,
	subLimits: [],
} as const;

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
				...PLAIN,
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
				...PLAIN,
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

	it("an entry that isn't a relief that year counts nothing in the limits (donations count apart, #329)", () => {
		const from = fromSalary(single(600_000), OPTIONS, 2025);
		const year = workOut(from, [
			paid("tourismAdmission", 100_000, 1), // 2026 only
		]);
		expect(year.limits).toEqual([]);
		expect(year.added).toBe(0);
		expect(year.taxAfter).toBe(workOut(from).taxAfter);
		const withDonation = workOut(from, [
			{ ...paid("donations", 100_000, 2), donation: "approvedBody" },
		]);
		expect(withDonation.limits).toEqual([]);
		expect(withDonation.added).toBe(0);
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
				...PLAIN,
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
				...PLAIN,
				fromSalaryOf: "epf",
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

// --- #329: donations, TP1 and zakat ------------------------------------------------------------

const donation = (
	amount: number,
	choice: "approvedBody" | "government",
	id = 1,
): PaidEntry => ({
	id,
	relief: "donations",
	amount,
	name: "",
	donation: choice,
});

/** A Commitments line with a purpose, as Commitments saves it. */
const line = (
	amount: number,
	purpose: Line["purpose"],
	often?: Line["often"],
	id = 1,
): Line => ({
	id,
	kind: "otherPayment",
	amount,
	name: "",
	enteredIn: "2026-01",
	purpose,
	...(often && { often }),
});

describe("donations (#329)", () => {
	it("golden: RM6,000 single, 2026, SOCSO and EIS, RM3,000 life insurance and RM1,000 to an approved body: RM2,011.50", () => {
		const from = fromSalary(single(600_000), OPTIONS, 2026);
		const year = workOut(from, [
			paid("lifeInsurance", 300_000, 1),
			donation(100_000, "approvedBody", 2),
		]);
		// RM72,000 less RM1,000 donated: RM71,000. Less RM9,000 + RM4,000 + RM350 + RM3,000 of
		// reliefs: RM54,650. RM1,500 + 11% of RM4,650 = RM2,011.50.
		expect(year.taxAfter).toBe(201_150);
		expect(year.refund).toBe(249_000 - 201_150);
		expect(year.working).toEqual({
			salaryYear: 7_200_000,
			donations: 100_000,
			totalIncome: 7_100_000,
			reliefs: 1_635_000,
			chargeable: 5_465_000,
			taxAtRates: 201_150,
			rebates: 0,
			rebateParts: { personal: null, zakat: false },
		});
		// A donation is never a relief: it isn't in Limits used's reliefs, and adds nothing to them.
		expect(year.limits.map((l) => l.relief)).toEqual(["lifeInsurance"]);
		expect(year.added).toBe(300_000);
	});

	it("the RM35,000 edge: RM36,000 chargeable is RM660; RM1,000 donated brings it to RM35,000 and RM200", () => {
		// At 62 there's no employee EPF, SOCSO or EIS: RM3,750 × 12 less RM9,000 is RM36,000.
		const from = fromSalary(single(375_000, 62), OPTIONS, 2026);
		expect(from.employeeEpf + from.socsoEis).toBe(0);
		const before = workOut(from);
		expect(before.working.chargeable).toBe(3_600_000);
		expect(before.taxAfter).toBe(66_000);
		expect(before.working.rebates).toBe(0);
		for (const choice of ["approvedBody", "government"] as const) {
			const after = workOut(from, [donation(100_000, choice)]);
			expect(after.working.chargeable, choice).toBe(3_500_000);
			// RM150 + 3% of RM15,000 = RM600 at the year's rates, less the RM400 rebate: RM200.
			expect(after.working.taxAtRates, choice).toBe(60_000);
			expect(after.working.rebates, choice).toBe(40_000);
			expect(after.taxAfter, choice).toBe(20_000);
			expect(after.refund, choice).toBe(66_000 - 20_000);
		}
	});

	it("to approved bodies: up to 10% of the salary for the year; above it isn't counted", () => {
		const from = fromSalary(single(600_000), OPTIONS, 2026);
		const d = donationsIn(2026, [donation(800_000, "approvedBody")], 600_000);
		expect(d).toMatchObject({
			approved: 800_000,
			approvedCap: 720_000,
			approvedUsed: 720_000,
			government: 0,
			counted: 720_000,
		});
		// The same tax as RM7,200 given: the RM800 above the limit counts nothing.
		expect(workOut(from, [donation(800_000, "approvedBody")]).taxAfter).toBe(
			workOut(from, [donation(720_000, "approvedBody")]).taxAfter,
		);
		expect(
			workOut(from, [donation(720_000, "approvedBody")]).taxAfter,
		).toBeLessThan(workOut(from, [donation(719_000, "approvedBody")]).taxAfter);
		// Two entries share the one limit.
		expect(
			donationsIn(
				2025,
				[
					donation(500_000, "approvedBody", 1),
					donation(500_000, "approvedBody", 2),
				],
				600_000,
			).approvedUsed,
		).toBe(720_000);
	});

	it("to the government: no limit, all of it counts, beside the approved bodies' 10%", () => {
		const d = donationsIn(
			2026,
			[
				donation(900_000, "approvedBody", 1),
				donation(5_000_000, "government", 2),
			],
			600_000,
		);
		expect(d.approvedUsed).toBe(720_000);
		expect(d.government).toBe(5_000_000);
		expect(d.counted).toBe(5_720_000);
		const from = fromSalary(single(600_000), OPTIONS, 2026);
		// RM72,000 less RM57,200 donated, less RM13,350 of reliefs: RM1,450 chargeable, no tax.
		const year = workOut(from, [...d.approvedEntries, ...d.governmentEntries]);
		expect(year.working.chargeable).toBe(145_000);
		expect(year.taxAfter).toBe(0);
		expect(year.refund).toBe(249_000);
	});

	it("chargeable income never shows below 0, and the tax is 0 there", () => {
		const from = fromSalary(single(600_000), OPTIONS, 2026);
		const year = workOut(from, [donation(10_000_000, "government")]);
		expect(year.working.totalIncome).toBe(-2_800_000);
		expect(year.working.chargeable).toBe(0);
		expect(year.working.taxAtRates).toBe(0);
		expect(year.taxAfter).toBe(0);
	});

	it("without a salary: what's entered shows, its limit is unknown, and nothing counts", () => {
		const d = donationsIn(
			2026,
			[donation(100_000, "approvedBody", 1), donation(50_000, "government", 2)],
			null,
		);
		expect(d).toMatchObject({
			approved: 100_000,
			approvedCap: null,
			approvedUsed: 0,
			government: 50_000,
		});
	});

	it("an entry with no choice counts nothing", () => {
		const from = fromSalary(single(600_000), OPTIONS, 2026);
		expect(workOut(from, [paid("donations", 100_000)]).taxAfter).toBe(
			workOut(from).taxAfter,
		);
	});
});

describe("tax at the year's rates and the RM400 rebate, in How this is worked out (#329)", () => {
	it("less the rebate is Salary's tax exactly, for every status, year and salary; the rebate is RM400, RM800 with a spouse at home, only up to RM35,000", () => {
		for (const year of YEARS)
			for (let salary = 100_000; salary <= 2_000_000; salary += 7_919)
				for (const status of [
					"single",
					"married-spouse-not-working",
					"married-spouse-working",
					"divorced-or-widowed",
				] as const) {
					const from = fromSalary(
						{ salary, age: 30, status, children: 1 },
						OPTIONS,
						year,
					);
					const { working, taxAfter } = workOut(from);
					const label = `${year} ${status} ${salary}`;
					expect(working.taxAtRates - working.rebates, label).toBe(taxAfter);
					const full = CATEGORY[status] === 2 ? 80_000 : 40_000;
					expect(working.rebates, label).toBe(
						working.chargeable <= 3_500_000
							? Math.min(full, working.taxAtRates)
							: 0,
					);
				}
	});

	it("names the rebates in the row only when they take something off (CR329-4)", () => {
		const parts = (status: Details["status"], salary: number, extra = {}) =>
			workOut(
				fromSalary({ ...single(salary), status }, OPTIONS, 2026),
				[],
				extra,
			).working.rebateParts;
		// RM6,000 single: RM54,650 chargeable, above RM35,000: no RM400.
		expect(parts("single", 600_000)).toEqual({ personal: null, zakat: false });
		// RM3,500 single: under RM35,000, so the RM400; a spouse at home, the RM800.
		expect(parts("single", 350_000)).toEqual({
			personal: "self",
			zakat: false,
		});
		expect(parts("married-spouse-not-working", 350_000)).toEqual({
			personal: "withSpouse",
			zakat: false,
		});
		// No tax at all: nothing to take off.
		expect(parts("single", 100_000)).toEqual({ personal: null, zakat: false });
		// Zakat, once answered, above RM35,000: zakat alone.
		const withZakat = fromSalary(
			single(600_000),
			{ ...OPTIONS, zakat: true },
			2026,
		);
		const zakat = zakatFor(2026, withZakat.zakat, []);
		expect(
			workOut(withZakat, [], { zakat, zakatPaid: "self" }).working.rebateParts,
		).toEqual({ personal: null, zakat: true });
		expect(workOut(withZakat, [], { zakat }).working.rebateParts).toEqual({
			personal: null,
			zakat: false,
		});
	});

	it("reads the year file's brackets: RM5,000 is free, RM20,000 is RM150, RM50,000 is RM1,500", () => {
		for (const year of YEARS) {
			expect(taxAtRates(year, 500_000)).toBe(0);
			expect(taxAtRates(year, 2_000_000)).toBe(15_000);
			expect(taxAtRates(year, 5_000_000)).toBe(150_000);
			expect(taxAtRates(year, 5_100_000)).toBe(161_000);
			expect(taxAtRates(year, -100)).toBe(0);
		}
	});
});

describe("Form TP1 (#329, #297.4)", () => {
	const from = fromSalary(single(600_000), OPTIONS, 2026);
	const entries = [
		paid("lifeInsurance", 300_000, 1),
		donation(100_000, "approvedBody", 2),
	];

	it("golden: TP1 Yes puts every relief but donations, and SOCSO and EIS, in PCB, so the refund is the donation's RM110", () => {
		const year = workOut(from, entries, { tp1: "yes" });
		// RM72,000 less RM16,350: RM55,650, RM2,121.50 a year; ÷ 12 is RM176.79, up to the next
		// 5 sen (#443): RM176.80. The 12 months even out to RM2,121.50 (CR443-2).
		expect(year.pcb).toBe(17_680);
		expect(year.pcbYear).toBe(212_150);
		expect(year.taxAfter).toBe(201_150);
		expect(year.refund).toBe(11_000);
		expect(year.tp1).toBe(true);
	});

	it("TP1 Yes with nothing but donations entered: PCB counts SOCSO and EIS, so only the donation is left", () => {
		const year = workOut(from, [donation(100_000, "approvedBody")], {
			tp1: "yes",
		});
		// RM2,451.50 ÷ 12 = RM204.29, up to RM204.30; the 12 months come to RM2,451.50 (CR443-2);
		// tax RM2,341.50.
		expect(year.pcbYear).toBe(245_150);
		expect(year.taxAfter).toBe(234_150);
		expect(year.refund).toBe(11_000);
	});

	it("TP1 Yes with nothing to file for: no refund, not even from PCB's rounding (CR443-2)", () => {
		const year = workOut(from, [paid("lifeInsurance", 300_000)], {
			tp1: "yes",
		});
		// RM204.29 a month rounded up to RM204.30 (#443), but the last two months take RM204.25, as
		// LHDN's method evens the year out: no refund from rounding alone.
		expect(year.refund).toBe(0);
	});

	it("No, Not sure and unanswered are all PCB as Salary works it", () => {
		const none = workOut(from, entries);
		expect(none.pcbYear).toBe(249_000);
		expect(none.tp1).toBe(false);
		for (const tp1 of ["no", "notSure"] as const)
			expect(workOut(from, entries, { tp1 })).toEqual(none);
	});

	it("says where PCB a month comes from: Salary's, unless TP1 is Yes (CR329-3)", () => {
		expect(workOut(from).pcbFrom).toBe("salary");
		expect(workOut(from, entries).pcbFrom).toBe("salary");
		expect(workOut(from, entries, { tp1: "no" }).pcbFrom).toBe("salary");
		expect(workOut(from, entries, { tp1: "yes" }).pcbFrom).toBe("tp1");
		expect(workOut(from, [], { tp1: "yes" }).pcbFrom).toBe("tp1");
	});

	it("PCB is worked out as Salary's: its tax ÷ 12, up to the next 5 sen, × 12 (#443)", () => {
		// With nothing entered and TP1 Yes, PCB counts SOCSO and EIS: RM2,451.50 ÷ 12 = RM204.29,
		// up to RM204.30.
		expect(workOut(from, [], { tp1: "yes" }).pcb).toBe(20_430);
	});
});

describe("zakat, a rebate counted once (#329, #297.3)", () => {
	const withZakat = fromSalary(
		single(600_000),
		{ ...OPTIONS, zakat: true },
		2026,
	);

	it("Salary's zakat a month comes from its zakat option, as Commitments counts it", () => {
		expect(withZakat.zakat).toBe(10_850);
		expect(fromSalary(single(600_000), OPTIONS, 2026).zakat).toBeNull();
		// Under the nisab, there's none.
		expect(
			fromSalary(single(200_000), { ...OPTIONS, zakat: true }, 2026).zakat,
		).toBeNull();
	});

	it("counted once: a Commitments zakat line replaces Salary's, never both", () => {
		expect(zakatFor(2026, 10_850, [])).toEqual({
			from: "salary",
			monthly: 10_850,
			byMonth: Array(12).fill(10_850),
			year: 130_200,
		});
		const own = [line(12_000, "zakat")];
		expect(zakatFor(2026, 10_850, own)).toEqual({
			from: "commitments",
			monthly: 12_000,
			byMonth: Array(12).fill(12_000),
			year: 144_000,
		});
		expect(zakatFor(2026, null, own)).toEqual(zakatFor(2026, 10_850, own));
		// Other lines aren't zakat.
		expect(zakatFor(2026, null, [line(12_000, "family")])).toBeNull();
		expect(zakatFor(2026, null, [])).toBeNull();
		// A yearly line counts what Commitments counts a month, × 12; two lines add up.
		expect(
			zakatFor(2026, null, [
				line(150_000, "zakat", "yearly", 1),
				line(5_000, "zakat", undefined, 2),
			]),
		).toEqual({
			from: "commitments",
			monthly: 12_500 + 5_000,
			byMonth: Array(12).fill(17_500),
			year: 210_000,
		});
		// And with both, the tax counts the line's, never Salary's too.
		const year = workOut(withZakat, [], {
			zakat: zakatFor(2026, withZakat.zakat, own),
			zakatPaid: "self",
		});
		expect(year.zakatRebate).toBe(144_000);
		expect(year.taxAfter).toBe(245_150 - 144_000);
	});

	it("shows its working as a month's figure × the months paid, only when each month paid is the same (#452)", () => {
		// Salary's RM1,210.50 a year is RM100.88 a month here, × 12 = RM1,210.56.
		const salary = zakatFor(2026, 10_088, []);
		expect(salary?.year).toBe(121_056);
		expect(salary && zakatWorking(salary)).toEqual({
			monthly: 10_088,
			months: 12,
		});
		const of = (byMonth: number[]) =>
			zakatWorking({
				from: "commitments",
				monthly: Math.max(...byMonth),
				byMonth,
				year: byMonth.reduce((a, b) => a + b, 0),
			});
		// A line that ended in June: six months.
		expect(of([...Array(6).fill(5_000), ...Array(6).fill(0)])).toEqual({
			monthly: 5_000,
			months: 6,
		});
		// Two lines, one ended: the months differ, so no single figure × months.
		expect(of([...Array(6).fill(15_000), ...Array(6).fill(5_000)])).toBeNull();
		expect(of([5_000, ...Array(11).fill(15_000)])).toBeNull();
		expect(of(Array(12).fill(0))).toBeNull();
	});

	it("a yearly line paid all year counts its yearly amount, shown as a year with no × 12 (Atif, 2026-12-21)", () => {
		const yearly = zakatFor(2026, null, [
			{
				id: 1,
				kind: "otherPayment",
				purpose: "zakat",
				amount: 100_000,
				often: "yearly",
				name: "Zakat",
				enteredIn: "2026-01",
			},
		]);
		expect(yearly?.year).toBe(100_000);
		expect(yearly?.monthly).toBe(8_333);
		expect(yearly?.byMonth.at(-1)).toBe(8_337);
		expect(yearly && zakatWorking(yearly)).toEqual({ yearly: 100_000 });
	});

	it("not answered: it counts nothing, so the refund isn't overstated", () => {
		const year = workOut(withZakat, [], {
			zakat: zakatFor(2026, withZakat.zakat, []),
		});
		expect(year.zakat).toEqual({
			from: "salary",
			monthly: 10_850,
			byMonth: Array(12).fill(10_850),
			year: 130_200,
			paid: null,
		});
		expect(year.zakatRebate).toBe(0);
		expect(year.pcbYear).toBe(249_000);
		expect(year.taxAfter).toBe(245_150);
		expect(year.refund).toBe(3_850);
	});

	it("through payroll: PCB is already lower by it, so the refund is SOCSO and EIS's RM38.50 alone (PM326-1)", () => {
		const year = workOut(withZakat, [], {
			zakat: zakatFor(2026, withZakat.zakat, []),
			zakatPaid: "payroll",
		});
		// (RM207.50 − RM108.50) × 12 = RM1,188; RM2,451.50 − RM1,302 = RM1,149.50.
		expect(year.pcbYear).toBe(118_800);
		expect(year.zakatInPcb).toBe(130_200);
		expect(year.taxAfter).toBe(114_950);
		expect(year.refund).toBe(3_850);
		expect(year.working.rebates).toBe(130_200);
	});

	it("paid myself: the tax after reliefs is lower by it, so it comes back: RM1,340.50", () => {
		const year = workOut(withZakat, [], {
			zakat: zakatFor(2026, withZakat.zakat, []),
			zakatPaid: "self",
		});
		expect(year.pcbYear).toBe(249_000);
		expect(year.zakatInPcb).toBe(0);
		expect(year.taxAfter).toBe(114_950);
		expect(year.refund).toBe(134_050);
	});

	it("with TP1 Yes: payroll zakat still adds nothing; zakat paid myself still comes back", () => {
		const zakat = zakatFor(2026, withZakat.zakat, []);
		const tp1 = workOut(withZakat, [], { tp1: "yes" });
		const payroll = workOut(withZakat, [], {
			tp1: "yes",
			zakat,
			zakatPaid: "payroll",
		});
		// The month's zakat comes off before the round-up: RM204.29 − RM108.50, up to RM95.80; the
		// months even out to RM2,451.50 less the year's RM1,302 (CR443-2).
		expect(payroll.pcbYear).toBe(245_150 - 130_200);
		expect(payroll.refund).toBe(tp1.refund);
		const self = workOut(withZakat, [], {
			tp1: "yes",
			zakat,
			zakatPaid: "self",
		});
		// TP1's PCB comes to the tax exactly, so nothing back without zakat (CR443-2); with it, the
		// year's zakat.
		expect(tp1.refund).toBe(0);
		expect(self.refund).toBe(tp1.pcbYear - (tp1.taxAfter - 130_200));
	});

	it("says when zakat alone brings the tax to RM 0 (#439): at the tax before it or above, never below, unanswered or with no tax", () => {
		// The single RM6,000 example's tax before zakat is RM2,451.50 (above).
		const ofYear = (year: number) => ({
			from: "commitments" as const,
			monthly: 0,
			byMonth: Array(12).fill(0),
			year,
		});
		const covers = (year: number, zakatPaid?: "self" | "payroll") =>
			workOut(withZakat, [], { zakat: ofYear(year), zakatPaid }).zakatCoversTax;
		expect(covers(245_150, "self")).toBe(true);
		expect(covers(245_151, "payroll")).toBe(true);
		expect(covers(245_149, "self")).toBe(false);
		expect(covers(245_150)).toBe(false);
		expect(workOut(withZakat, []).zakatCoversTax).toBe(false);
		// No tax before zakat: zakat isn't why it's RM 0.
		const none = fromSalary(single(150_000), OPTIONS, 2026);
		expect(
			workOut(none, [], { zakat: ofYear(10_000), zakatPaid: "self" })
				.zakatCoversTax,
		).toBe(false);
	});

	it("floors: zakat above the tax brings it to 0, not below; zakat above PCB brings PCB to 0; the refund is never negative", () => {
		// RM3,000 single: PCB RM13.33 a month. A RM500 zakat line a month is far above both.
		const low = fromSalary(single(300_000), OPTIONS, 2026);
		const zakat = zakatFor(2026, null, [line(50_000, "zakat")]);
		for (const zakatPaid of ["payroll", "self"] as const) {
			const year = workOut(low, [], { zakat, zakatPaid });
			expect(year.taxAfter, zakatPaid).toBe(0);
			expect(year.refund, zakatPaid).toBeGreaterThanOrEqual(0);
			expect(year.working.rebates, zakatPaid).toBe(year.working.taxAtRates);
		}
		const payroll = workOut(low, [], { zakat, zakatPaid: "payroll" });
		expect(payroll.pcbYear).toBe(0);
		expect(payroll.refund).toBe(0);
		// Paid myself, the refund is at most the PCB taken: never the zakat above the tax.
		const self = workOut(low, [], { zakat, zakatPaid: "self" });
		expect(self.refund).toBe(self.pcbYear);
	});

	it("one figure for the year however it's paid: a yearly RM1,000 line is RM1,000 both ways, RM83.33 a month and the rest in December (QA329-2; Atif, 2026-12-21)", () => {
		const zakat = zakatFor(2026, null, [line(100_000, "zakat", "yearly")]);
		expect(zakat?.year).toBe(100_000);
		const payroll = workOut(withZakat, [], { zakat, zakatPaid: "payroll" });
		const self = workOut(withZakat, [], { zakat, zakatPaid: "self" });
		expect(payroll.zakatRebate).toBe(100_000);
		expect(self.zakatRebate).toBe(100_000);
		expect(payroll.zakatInPcb).toBe(100_000);
		expect(payroll.taxAfter).toBe(self.taxAfter);
		// Payroll takes RM83.33 a month off PCB and RM83.37 in December, each month rounded up to
		// 5 sen (#443), and the months even out (CR443-2): RM2,490 less RM1,000.
		expect(payroll.pcbYear).toBe(149_000);
	});

	it("zakat declared on Form TP1 is the employer's answer: PCB already takes it, so it isn't refunded (CR329-1)", () => {
		// Paid straight to the zakat body, RM108.50 a month, and put on Form TP1 (D1(a)).
		const zakat = zakatFor(2026, null, [line(10_850, "zakat")]);
		const declared = workOut(fromSalary(single(600_000), OPTIONS, 2026), [], {
			tp1: "yes",
			zakat,
			zakatPaid: "payroll",
		});
		const tp1Only = workOut(fromSalary(single(600_000), OPTIONS, 2026), [], {
			tp1: "yes",
		});
		expect(declared.refund).toBe(tp1Only.refund);
		expect(declared.refund).toBeLessThan(130_200);
	});

	it("a Commitments zakat line counts only the months of the year it hasn't ended in, by Commitments' rule (CR329-7)", () => {
		// Zakat lines are other regular payments, which have no end today; a line with an end
		// (#223's countdown) stops counting once it has ended, as in Commitments' totals.
		const ending: Line = {
			id: 1,
			kind: "personal",
			amount: 10_000,
			name: "",
			enteredIn: "2026-10",
			monthsLeft: 2,
			purpose: "zakat",
		};
		const in2026 = zakatFor(2026, null, [ending]);
		expect(in2026?.byMonth).toEqual([
			...Array(9).fill(10_000),
			10_000,
			10_000,
			0,
		]);
		expect(in2026?.year).toBe(110_000);
		// Entered October 2025 with 2 months left, it ended after November 2025: none in 2026.
		const ended = { ...ending, enteredIn: "2025-10" };
		expect(zakatFor(2026, null, [ended])).toBeNull();
		// Through payroll, only the months it's paid lower PCB.
		const year = workOut(withZakat, [], {
			zakat: zakatFor(2026, null, [{ ...ending, monthsLeft: 1 }]),
			zakatPaid: "payroll",
		});
		expect(year.pcbYear).toBe(20_750 * 12 - 10_000 * 10);
		expect(year.zakatInPcb).toBe(100_000);
	});

	it("the refund is never below 0, whatever is answered", () => {
		for (let salary = 170_000; salary <= 3_000_000; salary += 53_117) {
			const from = fromSalary(
				single(salary),
				{ ...OPTIONS, zakat: true },
				2026,
			);
			const zakat = zakatFor(2026, from.zakat, []);
			for (const tp1 of ["yes", "no"] as const)
				for (const zakatPaid of ["payroll", "self", undefined] as const) {
					const year = workOut(from, [paid("lifeInsurance", 300_000)], {
						tp1,
						zakat,
						zakatPaid,
					});
					expect(year.refund).toBeGreaterThanOrEqual(0);
					expect(year.taxAfter).toBeGreaterThanOrEqual(0);
					expect(year.pcbYear).toBeGreaterThanOrEqual(0);
				}
		}
	});
});

describe("other reliefs, sub-limits and year changes (#328)", () => {
	const kindOf = (
		relief: PaidEntry["relief"],
		kind: NonNullable<PaidEntry["kind"]>,
		amount: number,
		id: number,
	): PaidEntry => ({ ...paid(relief, amount, id), kind });
	const plain2026 = () => ({
		...fromSalary(single(600_000), OPTIONS, 2026),
		socsoEis: 0,
	});

	it("golden: medical with dental above its RM1,000 sub-limit: RM10,000 counts, RM1,440 tax", () => {
		const entries = [
			kindOf("medical", "dental", 150_000, 1),
			kindOf("medical", "vaccination", 80_000, 2),
			kindOf("medical", "seriousDisease", 900_000, 3),
		];
		const year = workOut(plain2026(), entries);
		// Dental counts RM1,000 of RM1,500; with the rest, RM10,800 against the RM10,000 limit.
		expect(year.limits).toEqual([
			expect.objectContaining({
				relief: "medical",
				cap: 1_000_000,
				used: 1_000_000,
				over: 50_000 + 80_000,
				subLimits: [
					{ kind: "vaccination", cap: 100_000, used: 80_000, over: 0 },
					{ kind: "dental", cap: 100_000, used: 100_000, over: 50_000 },
				],
			}),
		]);
		// RM49,000 chargeable: RM600 on the first RM35,000, then 6% of RM14,000.
		expect(year.taxAfter).toBe(144_000);
	});

	it("each sub-limit is the year file's: check-ups, parents' check-ups, up-skilling, a child's learning disability", () => {
		for (const year of YEARS) {
			const limits = limitsUsed(
				year,
				[
					kindOf("medical", "checkupMentalHealthTests", 300_000, 1),
					kindOf("medical", "learningDisabilityChild", 5_000_000, 2),
					kindOf("parentsMedical", "parentsFullCheckupVaccination", 150_000, 3),
					kindOf("educationSelf", "upskilling", 250_000, 4),
					kindOf("educationSelf", "coursePostgraduate", 600_000, 5),
				],
				0,
			);
			const sub = (relief: string, kind: string) =>
				limits
					.find((l) => l.relief === relief)
					?.subLimits.find((s) => s.kind === kind);
			expect(sub("medical", "checkupMentalHealthTests")?.used).toBe(100_000);
			expect(sub("medical", "learningDisabilityChild")?.cap).toBe(
				year === 2025 ? 600_000 : 1_000_000,
			);
			expect(sub("parentsMedical", "parentsFullCheckupVaccination")).toEqual({
				kind: "parentsFullCheckupVaccination",
				cap: 100_000,
				used: 100_000,
				over: 50_000,
			});
			expect(sub("educationSelf", "upskilling")?.used).toBe(200_000);
			// RM2,000 of up-skilling and RM6,000 of a master's: RM7,000, the relief's own limit.
			const course = limits.find((l) => l.relief === "educationSelf");
			expect(course?.used).toBe(700_000);
			expect(course?.over).toBe(850_000 - 700_000);
			// The medical relief: RM1,000 of check-ups and the learning disability's sub-limit,
			// up to RM10,000 in all.
			expect(limits.find((l) => l.relief === "medical")?.used).toBe(
				year === 2025 ? 700_000 : 1_000_000,
			);
		}
	});

	it("an entry saved before kinds were asked counts against its relief's own limit", () => {
		const limits = limitsUsed(2026, [paid("medical", 1_200_000)], 0);
		expect(limits[0]).toMatchObject({ used: 1_000_000, subLimits: [] });
	});

	it("registered disabled (OKU), yes: RM7,000 once, however often answered; in PCB, so no refund from it", () => {
		const from = plain2026();
		const year = workOut(from, [
			paid("disabledSelf", 700_000, 1),
			paid("disabledSelf", 700_000, 2),
		]);
		expect(year.limits).toEqual([
			expect.objectContaining({
				relief: "disabledSelf",
				cap: 700_000,
				used: 700_000,
				over: 0,
				fixed: true,
			}),
		]);
		// RM52,000 chargeable: RM1,500 + 11% of RM2,000.
		expect(year.taxAfter).toBe(172_000);
		// Salary doesn't ask, so its PCB leaves it out; payroll counts it once the employer knows
		// (Du), without Form TP1. Counted in PCB here, so it never makes a refund on its own.
		expect(from.pcb).toBe(20_750);
		expect(year.pcbFrom).toBe("withoutTp1");
		expect(year.pcb).toBe(14_335);
		// Nothing back from the relief, nor from PCB's round-up to 5 sen (CR443-2).
		expect(year.refund).toBe(0);
	});

	it("a disabled spouse: RM6,000 only where spouse relief applies (a spouse at home)", () => {
		const at = (status: Details["status"]) =>
			workOut(
				{
					...fromSalary({ ...single(600_000), status }, OPTIONS, 2026),
					socsoEis: 0,
				},
				[paid("disabledSpouse", 600_000)],
			);
		const home = at("married-spouse-not-working");
		expect(home.limits[0]).toMatchObject({ used: 600_000, notApplied: false });
		expect(home.added).toBe(600_000);
		for (const status of [
			"single",
			"married-spouse-working",
			"divorced-or-widowed",
		] as const) {
			const none = at(status);
			expect(none.limits[0], status).toMatchObject({
				used: 0,
				notApplied: true,
				fixed: true,
			});
			expect(none.added).toBe(0);
			expect(none.pcbFrom).toBe("salary");
		}
		// Without a salary the page can't tell: listed as answered.
		expect(
			limitsUsed(2026, [paid("disabledSpouse", 600_000)], 0)[0],
		).toMatchObject({ used: 600_000, notApplied: false });
	});

	it("alimony shares the spouse relief's RM4,000 (s.47(3)): a spouse at home already uses it", () => {
		const alimony = paid("alimony", 300_000);
		const single2026 = workOut(plain2026(), [alimony]);
		expect(single2026.limits[0]).toMatchObject({
			relief: "alimony",
			cap: 400_000,
			used: 300_000,
			fromSalary: 0,
			fromSalaryOf: null,
		});
		// RM56,000 chargeable: RM1,500 + 11% of RM6,000.
		expect(single2026.taxAfter).toBe(216_000);
		expect(limitsUsed(2026, [paid("alimony", 500_000)], 0)[0]).toMatchObject({
			used: 400_000,
			over: 100_000,
		});
		const married = {
			...fromSalary(
				{ ...single(600_000), status: "married-spouse-not-working" },
				OPTIONS,
				2026,
			),
			socsoEis: 0,
		};
		const both = workOut(married, [alimony]);
		expect(both.limits[0]).toMatchObject({
			used: 400_000,
			over: 300_000,
			fromSalary: 400_000,
			fromSalaryOf: "spouse",
		});
		expect(both.added).toBe(0);
		expect(both.taxAfter).toBe(workOut(married).taxAfter);
	});

	it("alimony earns the spouse rebate at RM35,000 of chargeable income or less, outside category 2 (s.6A(2)(c), CR328-3)", () => {
		const at = (status: Details["status"], alimony: number, year = 2026) =>
			workOut(
				{
					...fromSalary(
						{ ...single(425_000), status },
						OPTIONS,
						year as (typeof YEARS)[number],
					),
					socsoEis: 0,
				},
				[paid("alimony", alimony)],
			);
		for (const year of YEARS) {
			// RM51,000 less RM9,000 yourself, RM4,000 EPF and RM3,000 alimony: RM35,000 exactly.
			// RM600 at rates, less the RM400 (yourself), less alimony's RM400, as far as the tax goes.
			const edge = at("single", 300_000, year);
			expect(edge.working.chargeable, String(year)).toBe(3_500_000);
			expect(edge.working.taxAtRates).toBe(60_000);
			expect(edge.alimonyRebate).toBe(20_000);
			expect(edge.taxAfter).toBe(0);
			expect(edge.working.rebates).toBe(60_000);
			expect(edge.working.rebateParts.personal).toBe("withSpouse");
			// Not in PCB: Salary's table has it for a spouse at home only.
			expect(edge.refund).toBe(edge.pcbYear);
			expect(at("divorced-or-widowed", 300_000, year).alimonyRebate).toBe(
				20_000,
			);
			// RM1 above RM35,000: no rebate at all.
			const above = at("single", 299_900, year);
			expect(above.working.chargeable).toBe(3_500_100);
			expect(above.alimonyRebate).toBe(0);
			expect(above.working.rebateParts.personal).toBeNull();
			// A spouse at home: one spouse rebate, already in Salary's table; alimony adds nothing.
			const home = at("married-spouse-not-working", 300_000, year);
			expect(home.alimonyRebate).toBe(0);
		}
		// Without alimony, nothing changes.
		const none = workOut({
			...fromSalary(single(425_000), OPTIONS, 2026),
			socsoEis: 0,
		});
		expect(none.alimonyRebate).toBe(0);
	});

	it("the OKU note follows the relief, not TP1: it has no TP1 item, so it's in PCB only once the employer knows (CR328-2)", () => {
		const from = plain2026();
		const oku = [paid("disabledSelf", 700_000)];
		expect(workOut(from, oku).disabledInPcb).toBe(true);
		const tp1 = workOut(from, oku, { tp1: "yes" });
		expect(tp1.pcbFrom).toBe("tp1");
		expect(tp1.disabledInPcb).toBe(true);
		expect(workOut(from, [], { tp1: "yes" }).disabledInPcb).toBe(false);
		// A disabled spouse that counts nothing (single) isn't in PCB either.
		expect(workOut(from, [paid("disabledSpouse", 600_000)]).disabledInPcb).toBe(
			false,
		);
	});

	it("tourist attractions are a relief in 2026 only: under 2025 they count nothing", () => {
		const tourism = paid("tourismAdmission", 50_000);
		expect(countsIn(2025, tourism)).toBe(false);
		expect(countsIn(2026, tourism)).toBe(true);
		expect(limitsUsed(2025, [tourism], 0)).toEqual([]);
		expect(limitsUsed(2026, [tourism], 0)[0]).toMatchObject({ used: 50_000 });
	});

	it("a kind a relief doesn't have that year isn't a relief there", () => {
		expect(countsIn(2026, { relief: "medical", kind: "upskilling" })).toBe(
			false,
		);
		expect(countsIn(2026, { relief: "medical", kind: "dental" })).toBe(true);
	});

	it("a kind that moved counts under its new relief (a list of its own: no year has a move yet)", () => {
		for (const year of YEARS) expect(RELIEF_LISTS[year].kindMoves).toEqual({});
		const real = RELIEF_LISTS[2026];
		const upskilling = reliefFor(2026, "educationSelf")?.kinds.find(
			(k) => k.id === "upskilling",
		);
		if (!upskilling) throw new Error("No up-skilling kind");
		const moved: YearReliefs = {
			...real,
			reliefs: real.reliefs.map((r) =>
				r.id === "lifestyle"
					? { ...r, kinds: [upskilling] }
					: r.id === "educationSelf"
						? { ...r, kinds: r.kinds.filter((k) => k.id !== "upskilling") }
						: r,
			),
			kindMoves: { upskilling: "lifestyle" },
		};
		const course = kindOf("educationSelf", "upskilling", 100_000, 1);
		expect(placeIn(moved, course)).toBe("lifestyle");
		const counted = inYear(2026, [course], moved);
		expect(counted).toEqual([{ ...course, relief: "lifestyle" }]);
		// The entry itself isn't changed.
		expect(course.relief).toBe("educationSelf");
		// Without the move, that list has no such kind under the course fees: not a relief.
		expect(placeIn({ ...moved, kindMoves: {} }, course)).toBeNull();
	});
});
