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
	zakatWorking,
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
		// Another kind counts beside Salary's (#651): RM1,302.00 + RM120.00 a year.
		const fitrah = {
			...line(12_000, "zakat", "yearly"),
			zakatKind: "fitrah" as const,
		};
		expect(zakatFor(2026, 10_850, [fitrah])).toMatchObject({
			monthly: 11_850,
			year: 142_200,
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
		expect(yearly && zakatWorking(yearly)).toEqual({ yearly: 100_000 });
	});

	it("a line every 3 or 6 months counts the payments in the year, to the sen (#637)", () => {
		// RM100 every 3 months: RM33.33 a month, RM400 a year, so December takes RM33.37.
		const quarterly = line(10_000, "zakat", "quarterly", 1);
		const zakat = zakatFor(2026, null, [quarterly]);
		expect(zakat).toMatchObject({ monthly: 3_333, year: 40_000, yearly: true });
		expect(zakat?.byMonth.at(-1)).toBe(3_337);
		// With RM200 every 6 months: RM400 more, still with no × 12 to show.
		const both = zakatFor(2026, null, [
			quarterly,
			line(20_000, "zakat", "halfYearly", 2),
		]);
		expect(both && zakatWorking(both)).toEqual({ yearly: 80_000 });
		// Beside a monthly line, it isn't all from amounts for the year.
		const mixed = zakatFor(2026, null, [
			quarterly,
			line(5_000, "zakat", undefined, 2),
		]);
		expect(mixed?.year).toBe(100_000);
		expect(mixed).not.toHaveProperty("yearly");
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
		// RM1,200 a year, ended in June: six months' share, with no whole year in December.
		const half = zakatFor(2026, null, [
			{
				...ending,
				amount: 120_000,
				often: "yearly",
				enteredIn: "2026-01",
				monthsLeft: 6,
			},
		]);
		expect(half?.year).toBe(60_000);
		expect(half).not.toHaveProperty("yearly");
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
