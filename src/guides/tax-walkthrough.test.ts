// "One year's tax, step by step" (spec #370, #371): the walkthrough's figures, held to the year's
// rules. Pinned for 2026; every step's sums add up; the slices are checked against the year files'
// rows worked out here on their own; with no bonus the answer is Tax relief's `workOut()`; the
// bonus PCB shortcut is RM660, as LHDN's method gives (#359); and every claim the copy makes holds
// for every year Petawang has.

import { describe, expect, it } from "vitest";
import { annualTax, epf, pcbMonths } from "#/breakdown/rules";
import { YEARS } from "#/breakdown/years";
import { fromSalary, workOut, zakatFor } from "#/tax/calculate";
import { residentBrackets as brackets2025 } from "../../docs/research/data/tax-ya2025.json";
import { residentBrackets as brackets2026 } from "../../docs/research/data/tax-ya2026.json";
import { residentBrackets as brackets2027 } from "../../docs/research/data/tax-ya2027.json";
import {
	bonusPcbByShortcut,
	slicesOf,
	TAX_WALKTHROUGH_EXAMPLE,
	walkthroughFigures,
} from "./tax-walkthrough";
import * as en from "./wording";
import * as ms from "./wording.ms";

const RAW = {
	2025: brackets2025,
	2026: brackets2026,
	2027: brackets2027,
} as const;

describe("the walkthrough's figures (#371)", () => {
	it("are, for 2026: RM78,000 of income, RM60,650 chargeable, RM2,671.50 at the rates, RM2,071.50 for the year, RM3,150 of PCB and a RM1,078.50 refund", () => {
		const f = walkthroughFigures(2026);
		expect(f).toMatchObject({
			salaryYear: 7_200_000,
			bonus: 600_000,
			income: 7_800_000,
			donation: 100_000,
			afterDonations: 7_700_000,
			reliefs: {
				self: 900_000,
				epf: 400_000,
				socsoEis: 35_000,
				lifeInsurance: 300_000,
				total: 1_635_000,
			},
			chargeable: 6_065_000,
			taxAtRates: 267_150,
			rebate: { amount: 40_000, upTo: 3_500_000, taken: 0 },
			zakat: 60_000,
			taxForYear: 207_150,
			pcbMonth: 20_750,
			pcbOnSalary: 249_000,
			pcbOnBonus: 66_000,
			pcbForYear: 315_000,
			refund: 107_850,
			balance: 0,
			shares: { pcbBp: 404, taxAtRatesBp: 343, taxForYearBp: 266 },
		});
		expect(f.slices.map((s) => [s.width, s.rateBp, s.tax])).toEqual([
			[500_000, 0, 0],
			[1_500_000, 100, 15_000],
			[1_500_000, 300, 45_000],
			[1_500_000, 600, 90_000],
			[1_065_000, 1_100, 117_150],
		]);
	});

	it.each(YEARS)("add up at every step, in %i", (year) => {
		const f = walkthroughFigures(year);
		expect(f.income).toBe(f.salaryYear + f.bonus);
		expect(f.salaryYear).toBe(f.salary * 12);
		expect(f.afterDonations).toBe(f.income - f.donation);
		const { self, epf, socsoEis, lindung, lifeInsurance, total } = f.reliefs;
		expect(total).toBe(self + epf + socsoEis + lindung + lifeInsurance);
		expect(f.chargeable).toBe(f.afterDonations - total);
		expect(f.slices.reduce((sum, s) => sum + s.width, 0)).toBe(f.chargeable);
		expect(f.slices.reduce((sum, s) => sum + s.tax, 0)).toBe(f.taxAtRates);
		expect(f.slices.at(-1)?.taxSoFar).toBe(f.taxAtRates);
		expect(f.taxForYear).toBe(f.taxAtRates - f.rebate.taken - f.zakat);
		// The 12 deductions LHDN's method makes (CR443-4); at this salary, 12 even months.
		expect(f.pcbOnSalary).toBe(f.pcbMonth * 12);
		expect(f.pcbForYear).toBe(f.pcbOnSalary + f.pcbOnBonus);
		expect(f.refund - f.balance).toBe(f.pcbForYear - f.taxForYear);
	});

	it.each(YEARS)(
		"cut any chargeable income into the year file's bands as the rows give them, in %i",
		(year) => {
			const raw = RAW[year];
			for (let ringgit = 0; ringgit <= 2_100_000; ringgit += 1_237) {
				const P = ringgit * 100;
				const slices = slicesOf(year, P);
				// Worked out here from the year file alone: each band's part of P at its own rate.
				const expected = raw
					.map((b, i) => {
						const top = Math.min(
							P,
							(raw[i + 1]?.fromExclusive ?? Infinity) * 100,
						);
						const width = Math.max(0, top - b.fromExclusive * 100);
						return { width, tax: Math.round(width * b.rate) };
					})
					.filter((s) => s.width > 0);
				expect(
					slices.map((s) => [s.width, s.tax]),
					`RM${ringgit}`,
				).toEqual(expected.map((s) => [s.width, s.tax]));
				expect(
					slices.every((s, k) => k === 0 || s.from > slices[k - 1].from),
				).toBe(true);
			}
		},
	);

	it.each(YEARS)(
		"with no bonus, give the tax Tax relief's workOut() gives, in %i",
		(year) => {
			const example = { ...TAX_WALKTHROUGH_EXAMPLE, bonus: 0 };
			const f = walkthroughFigures(year, example);
			const salary = fromSalary(
				{
					salary: example.salary,
					otherPay: [],
					age: example.age,
					status: "single",
					children: 0,
				},
				// The walkthrough's SOCSO counts LINDUNG 24 Jam from 2027, its first whole year.
				{ skbbk: year > 2026 },
				year,
			);
			const zakat = zakatFor(2026, null, [
				{
					id: 1,
					kind: "otherPayment",
					purpose: "zakat",
					often: "yearly",
					amount: example.zakat,
					zakatPaid: "self",
					name: "",
					enteredIn: "2026-01",
				},
			]);
			const worked = workOut(
				salary,
				[
					{
						id: 1,
						relief: "lifeInsurance",
						amount: example.lifeInsurance,
						name: "",
					},
					{
						id: 2,
						relief: "donations",
						amount: example.donation,
						name: "",
						donation: "approvedBody",
					},
				],
				{ zakat },
			);
			expect(f.chargeable).toBe(worked.working.chargeable);
			expect(f.taxAtRates).toBe(worked.working.taxAtRates);
			expect(f.taxForYear).toBe(worked.taxAfter);
			expect(f.pcbForYear).toBe(worked.pcbYear);
			expect(f.refund).toBe(worked.refund);
		},
	);

	it("put PCB on the RM6,000 bonus at RM660, as LHDN's method gives (#359)", () => {
		expect(walkthroughFigures(2026).pcbOnBonus).toBe(66_000);
		// The bonus month's payslip in the research: RM207.50 + RM660 = RM867.50.
		const f = walkthroughFigures(2026);
		expect(f.pcbMonth + f.pcbOnBonus).toBe(86_750);
	});

	it("use the bonus PCB shortcut only where it matches LHDN's method, with the rebate as PCB counts it", () => {
		expect(TAX_WALKTHROUGH_EXAMPLE.salary).toBeGreaterThan(401_000);
		const none = { withoutBonus: 0, withBonus: 0 };
		expect(bonusPcbByShortcut(2026, 7_200_000, 0, none)).toBe(0);
		// RM24,000 a year less the RM9,000 self relief: RM15,000, tax RM100, after the RM400 rebate
		// RM0. A RM10,000 bonus brings it to RM25,000: RM300 at the rates, still under the rebate's
		// line, so RM0 too.
		expect(bonusPcbByShortcut(2026, 2_400_000, 1_000_000, none)).toBe(0);
		// A RM30,000 bonus brings it to RM45,000: RM1,200, above the line, so no rebate.
		expect(bonusPcbByShortcut(2026, 2_400_000, 3_000_000, none)).toBe(120_000);
	});

	it("hold each relief, the donation and zakat to their limits, for an example past them", () => {
		const past = walkthroughFigures(2026, {
			...TAX_WALKTHROUGH_EXAMPLE,
			lifeInsurance: 500_000,
			donation: 2_000_000,
			zakat: 5_000_000,
		});
		// Life insurance up to its RM3,000; the donation up to 10% of RM72,000 of salary, as Tax relief
		// counts it; zakat only as far as the tax goes, so nothing is owed and all PCB comes back.
		expect(past.reliefs.lifeInsurance).toBe(past.reliefs.lifeInsuranceCap);
		expect(past.reliefs.lifeInsuranceCap).toBe(300_000);
		expect(past.donation).toBe(720_000);
		expect(past.afterDonations).toBe(past.income - 720_000);
		expect(past.zakat).toBe(past.taxAtRates - past.rebate.taken);
		expect(past.taxForYear).toBe(0);
		expect(past.refund).toBe(past.pcbForYear);
		expect(past.donationShareBp).toBe(1_000);
	});

	it("count salary and bonus EPF together under the EPF limit", () => {
		// RM6,000 a month: 11% is RM660 a month, RM7,920 a year with RM660 more on the bonus, well over
		// the RM4,000 limit, so the relief is the limit.
		const f = walkthroughFigures(2026);
		expect(f.reliefs.epf).toBe(f.reliefs.epfCap);
		// A salary whose EPF alone stays under the limit, but not with the bonus's.
		const low = walkthroughFigures(2026, {
			...TAX_WALKTHROUGH_EXAMPLE,
			salary: 300_000,
			bonus: 600_000,
		});
		const salaryOnly = walkthroughFigures(2026, {
			...TAX_WALKTHROUGH_EXAMPLE,
			salary: 300_000,
			bonus: 0,
		});
		expect(salaryOnly.reliefs.epf).toBe(33_000 * 12);
		expect(low.reliefs.epf).toBe(400_000);
	});
});

describe("the walkthrough's sentences (#371) stay true", () => {
	it.each(YEARS)("for the example under %i rules", (year) => {
		const f = walkthroughFigures(year);
		// "The RM400 rebate doesn't apply here": chargeable income is above its line.
		expect(f.chargeable).toBeGreaterThan(f.rebate.upTo);
		expect(f.rebate.taken).toBe(0);
		// "The difference is a refund": PCB is more than the year's tax.
		expect(f.refund).toBeGreaterThan(0);
		expect(f.balance).toBe(0);
		// The donation is under its limit, so all of it comes off.
		expect(f.donation).toBe(TAX_WALKTHROUGH_EXAMPLE.donation);
		// Life insurance is at its limit; zakat is all taken off the tax.
		expect(f.reliefs.lifeInsurance).toBe(TAX_WALKTHROUGH_EXAMPLE.lifeInsurance);
		expect(f.zakat).toBe(TAX_WALKTHROUGH_EXAMPLE.zakat);
		// "The first … is taxed at 0%, so it adds no tax": the first slice is the 0% band.
		expect(f.slices[0]).toMatchObject({ rateBp: 0, tax: 0 });
		// "The last … is the only part taxed at …": the top slice is the only one at its rate.
		const top = f.slices.at(-1);
		expect(f.slices.filter((s) => s.rateBp === top?.rateBp)).toHaveLength(1);
		// "PCB counted only relief for yourself and for EPF": Salary's PCB for the year is the tax
		// with only those reliefs, to within the round-up to 5 sen that the 12 months even out.
		const onlyPcbs = annualTax({
			salary: f.salary,
			employeeEpf: epf(f.salary, TAX_WALKTHROUGH_EXAMPLE.age).employee,
			year,
		});
		expect(f.pcbOnSalary - onlyPcbs).toBeGreaterThanOrEqual(0);
		expect(f.pcbOnSalary - onlyPcbs).toBeLessThanOrEqual(4);
	});

	it("PCB on salary is the 12 deductions LHDN's method makes, not the month × 12 (CR443-4)", () => {
		// RM7,000: RM324.17 a month, up to RM324.20; × 12 would be over the year's tax.
		const f = walkthroughFigures(2026, {
			...TAX_WALKTHROUGH_EXAMPLE,
			salary: 700_000,
		});
		const tax = annualTax({
			salary: f.salary,
			employeeEpf: epf(f.salary, TAX_WALKTHROUGH_EXAMPLE.age).employee,
			year: 2026,
		});
		expect(f.pcbMonth).toBe(32_420);
		expect(f.pcbOnSalary).toBe(
			pcbMonths(tax).reduce((total, month) => total + month, 0),
		);
		expect(f.pcbOnSalary).not.toBe(f.pcbMonth * 12);
		expect(f.pcbOnSalary - tax).toBeLessThanOrEqual(4);
	});

	it("are in both languages, one step per slice, with the step count from the figures", () => {
		const f = walkthroughFigures(2026);
		for (const words of [en, ms]) {
			const { steps } = words.RELIEFS.walk;
			expect(steps).toHaveLength(4 + f.slices.length + 3);
			expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length);
			// Every step's last sums line is its total, but the bands' list of rates.
			for (const step of steps)
				expect(step.sums.filter((l) => l.total).length, step.id).toBe(
					step.id === "bands" ? 0 : 1,
				);
		}
	});
});
