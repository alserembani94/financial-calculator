// The Tax relief working-out after the reliefs (#329): donations, the tax at each rate, the
// rebates (RM400 and zakat) and what goes on Form TP1, worked by hand.

import { describe, expect, it } from "vitest";
import { type Details, YEARS } from "#/breakdown";
import { CATEGORY } from "#/breakdown/rules";
import type { Line } from "#/commitments";
import {
	donationsIn,
	fromSalary,
	taxAtRates,
	workOut,
	zakatFor,
} from "./calculate";
import { donation, OPTIONS, paid, single } from "./test/calculate-setup";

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
						{ salary, otherPay: [], age: 30, status, children: 1 },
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
		for (const [paid, counts] of [
			["self", true],
			[null, false],
		] as const)
			expect(
				workOut(withZakat, [], {
					zakat: zakatFor(2026, withZakat.zakat, [], paid),
				}).working.rebateParts,
			).toEqual({ personal: null, zakat: counts });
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

describe("zakat, a rebate counted once (#329, #653)", () => {
	// RM6,000 single: PCB RM207.50 a month on RM2,490 of tax; RM2,451.50 once SOCSO and EIS count,
	// so RM38.50 comes back with no zakat. Salary's zakat is RM108.50 a month, RM1,302 a year.
	const withZakat = fromSalary(
		single(600_000),
		{ ...OPTIONS, zakat: true },
		2026,
	);
	const zakatLine = (
		amount: number,
		more: Partial<Line> = {},
		id = 1,
	): Line => ({ ...line(amount, "zakat", undefined, id), ...more });

	it("Salary's zakat a month comes from its zakat option, as Commitments counts it", () => {
		expect(withZakat.zakat).toBe(10_850);
		expect(fromSalary(single(600_000), OPTIONS, 2026).zakat).toBeNull();
		// Under the nisab, there's none.
		expect(
			fromSalary(single(200_000), { ...OPTIONS, zakat: true }, 2026).zakat,
		).toBeNull();
	});

	it("splits the year by how each is paid, with each one's own year", () => {
		const split = zakatFor(
			2026,
			10_850,
			[
				zakatLine(150_000, {
					zakatKind: "savings",
					often: "yearly",
					zakatPaid: "self",
				}),
				zakatLine(12_000, { zakatKind: "fitrah", often: "yearly" }, 2),
				zakatLine(5_000, { zakatKind: "gold" }, 3),
				// Not zakat.
				line(99_900, "family", undefined, 4),
			],
			"payroll",
		);
		expect(split?.each.map(({ line, year }) => [line?.id, year])).toEqual([
			[undefined, 130_200],
			[1, 150_000],
			[2, 12_000],
			[3, 60_000],
		]);
		expect(split).toMatchObject({
			payroll: 130_200,
			payrollByMonth: Array(12).fill(10_850),
			self: 162_000,
			unanswered: 60_000,
			year: 352_200,
		});
		expect(zakatFor(2026, null, [line(12_000, "family")])).toBeNull();
	});

	it("counts a payment that isn't monthly to the sen, December taking what the months leave (#637)", () => {
		// RM100 every 3 months: RM33.33 a month, RM400 a year, so December takes RM33.37.
		const zakat = zakatFor(2026, null, [
			zakatLine(10_000, { often: "quarterly", zakatPaid: "payroll" }),
		]);
		expect(zakat?.payroll).toBe(40_000);
		expect(zakat?.payrollByMonth).toEqual([...Array(11).fill(3_333), 3_337]);
	});

	// RM7,000 single: RM84,000 less RM9,000 and RM4,000 of EPF is RM71,000, and RM350 of SOCSO and
	// EIS makes RM70,650: RM3,700 + 19% of RM650 = RM3,823.50, which Form TP1 puts in PCB too.
	// Salary's zakat is RM130.75 a month, RM1,569 a year; savings zakat RM1,200 a year.
	describe("the worked examples (#633): only what the person pays comes back", () => {
		const from = fromSalary(single(700_000), { ...OPTIONS, zakat: true }, 2026);
		it.each([
			["Salary's through the employer", "payroll", "self", 276_900, 120_000],
			["both through the employer", "payroll", "payroll", 276_900, 0],
			["both themselves", "self", "self", 276_900, 276_900],
			["Salary's not answered", null, "self", 120_000, 120_000],
		] as const)("%s", (_, salaryPaid, zakatPaid, rebate, refund) => {
			const savings = zakatLine(120_000, {
				zakatKind: "savings",
				often: "yearly",
				zakatPaid,
			});
			const zakat = zakatFor(2026, from.zakat, [savings], salaryPaid);
			const tp1 = workOut(from, [], { tp1: "yes", zakat });
			expect(tp1.taxAfter).toBe(382_350 - rebate);
			expect(tp1.refund).toBe(refund);
			// Without Form TP1, PCB is on RM71,000 (RM3,890), so RM66.50 more comes back.
			expect(workOut(from, [], { zakat }).refund).toBe(refund + 6_650);
		});
	});

	it("a refund of under 10 sen is rounding, so none; 10 sen is one (#653)", () => {
		const refund = (amount: number, more: Partial<Line>) =>
			workOut(fromSalary(single(700_000), OPTIONS, 2026), [], {
				tp1: "yes",
				zakat: zakatFor(2026, null, [zakatLine(amount, more)]),
			});
		// RM100.01 a month: RM3,823.50 less RM1,200.12 is RM2,623.38 of tax, and PCB, in steps of
		// 5 sen, comes to RM2,623.40.
		const rounded = refund(10_001, { zakatPaid: "payroll" });
		expect(rounded.pcbYear - rounded.taxAfter).toBe(2);
		expect(rounded.refund).toBe(0);
		expect(refund(9, { zakatPaid: "self", often: "yearly" }).refund).toBe(0);
		expect(refund(10, { zakatPaid: "self", often: "yearly" }).refund).toBe(10);
	});

	it("says when zakat alone brings the tax to RM 0 (#439), and when it's more than the tax (#631)", () => {
		const of = (amount: number, zakatPaid?: Line["zakatPaid"]) => {
			const zakat = zakatFor(2026, null, [
				zakatLine(amount, { often: "yearly", zakatPaid }),
			]);
			const year = workOut(withZakat, [], { zakat });
			return [year.zakatCoversTax, year.zakatOverTax];
		};
		expect(of(245_149, "self")).toEqual([false, false]);
		expect(of(245_150, "self")).toEqual([true, false]);
		expect(of(245_151, "payroll")).toEqual([true, true]);
		// Unanswered, it counts nothing.
		expect(of(245_151)).toEqual([false, false]);
		// No tax before zakat: zakat isn't why it's RM 0, and all of it is extra.
		const none = workOut(fromSalary(single(150_000), OPTIONS, 2026), [], {
			zakat: zakatFor(2026, null, [zakatLine(1_000, { zakatPaid: "self" })]),
		});
		expect([none.zakatCoversTax, none.zakatOverTax]).toEqual([false, true]);
	});

	it("floors: zakat above the tax brings it to 0, not below; zakat above PCB brings PCB to 0", () => {
		// RM3,000 single: PCB RM13.33 a month. A RM500 zakat line a month is far above both.
		const low = fromSalary(single(300_000), OPTIONS, 2026);
		const of = (zakatPaid: Line["zakatPaid"]) =>
			workOut(low, [], {
				zakat: zakatFor(2026, null, [zakatLine(50_000, { zakatPaid })]),
			});
		const payroll = of("payroll");
		expect([payroll.pcbYear, payroll.taxAfter, payroll.refund]).toEqual([
			0, 0, 0,
		]);
		// Paid by the person, the refund is at most the PCB taken: never the zakat above the tax.
		const self = of("self");
		expect(self.taxAfter).toBe(0);
		expect(self.refund).toBe(self.pcbYear);
		expect(self.working.rebates).toBe(self.working.taxAtRates);
	});

	it("counts only the months of the year it hasn't ended in, by Commitments' rule (CR329-7)", () => {
		// Zakat lines are other regular payments, which have no end today; a line with an end
		// (#223's countdown) stops counting once it has ended, as in Commitments' totals.
		const ending: Line = {
			...zakatLine(10_000, { zakatPaid: "payroll" }),
			kind: "personal",
			enteredIn: "2026-10",
			monthsLeft: 1,
		};
		const zakat = zakatFor(2026, null, [ending]);
		expect(zakat?.payrollByMonth).toEqual([...Array(10).fill(10_000), 0, 0]);
		// Only the months it's paid lower PCB.
		expect(workOut(withZakat, [], { zakat }).pcbYear).toBe(
			20_750 * 12 - 10_000 * 10,
		);
		expect(
			zakatFor(2026, null, [{ ...ending, enteredIn: "2025-10" }]),
		).toBeNull();
	});

	it("the refund is never below 0, whatever is answered", () => {
		for (let salary = 170_000; salary <= 3_000_000; salary += 53_117) {
			const from = fromSalary(
				single(salary),
				{ ...OPTIONS, zakat: true },
				2026,
			);
			for (const tp1 of ["yes", "no"] as const)
				for (const paidBy of ["payroll", "self", null] as const) {
					const year = workOut(from, [paid("lifeInsurance", 300_000)], {
						tp1,
						zakat: zakatFor(2026, from.zakat, [], paidBy),
					});
					expect(year.refund).toBeGreaterThanOrEqual(0);
					expect(year.taxAfter).toBeGreaterThanOrEqual(0);
					expect(year.pcbYear).toBeGreaterThanOrEqual(0);
				}
		}
	});
});
