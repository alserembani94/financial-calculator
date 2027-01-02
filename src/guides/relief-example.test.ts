// "How tax relief works" (#334): the figures the guide names, for each year with rules. Each is
// worked out from the year's rules, and checked here two ways: against the figures LHDN's rates
// give by hand (docs/research/tax-relief-lhdn-check.md confirmed RM2,490, RM2,380, RM660 and
// RM200 for 2026), and against the Tax relief page's own tax at the year's rates less its rebate.

import { describe, expect, it } from "vitest";
import { YEARS } from "#/breakdown";
import { annualTax } from "#/breakdown/rules";
import { taxAtRates } from "#/tax/calculate";
import {
	guideMoney,
	guideRate,
	RELIEF_EXAMPLE,
	reliefsGuideFigures,
	taxOnChargeable,
} from "./relief-example";

/**
 * 2025's rules and 2026's give the same for everything named. In 2027 the relief for oneself is
 * RM12,000, not RM9,000 (Act 890): 72,000 - 12,000 - 4,000 = 56,000, and 1,500 + 11% of 6,000 = 2,160.
 */
const EXPECTED = {
	lifeInsuranceCap: 300_000,
	epfCap: 400_000,
	donationShareBp: 1_000,
	rebate: 40_000,
	rebateUpTo: 3_500_000,
	salary: 600_000,
	amount: 100_000,
	rateBp: 1_100,
	lessByRelief: 11_000,
	lessByDonation: 11_000,
	lessByZakat: 100_000,
	edge: {
		from: 3_600_000,
		taxFrom: 66_000,
		to: 3_500_000,
		taxTo: 20_000,
		less: 46_000,
	},
};

describe("the guide's figures (#334)", () => {
	it.each([
		[2025, 5_900_000, 249_000, 900_000],
		[2026, 5_900_000, 249_000, 900_000],
		[2027, 5_600_000, 216_000, 1_200_000],
	] as const)(
		"under %i's rules: %i sen chargeable, %i sen tax, RM 110 less three ways but zakat's RM 1,000, and RM 660 to RM 200 at the line",
		(year, chargeable, tax, selfRelief) => {
			const f = reliefsGuideFigures(year);
			expect(f).toEqual({ year, ...EXPECTED, chargeable, tax });
			// RM72,000 less the self relief and EPF up to its limit (RM4,000).
			expect(f.chargeable).toBe(f.salary * 12 - selfRelief - f.epfCap);
		},
	);

	it.each(YEARS.map((year) => [year] as const))(
		"in %i, agree with the tax at the year's rates less the rebate",
		(year) => {
			const f = reliefsGuideFigures(year);
			// Above the rebate's line, Salary's tax is the tax at the year's rates.
			expect(f.tax).toBe(taxAtRates(year, f.chargeable));
			expect(f.tax - f.lessByRelief).toBe(
				taxAtRates(year, f.chargeable - f.amount),
			);
			// The RM1,000 is all in the top band: the band's rate on it.
			expect(f.lessByRelief).toBe((f.amount * f.rateBp) / 10_000);
			// A donation within its 10% comes off the same income, so it lowers the tax as much.
			expect(f.amount).toBeLessThanOrEqual(
				(f.salary * 12 * f.donationShareBp) / 10_000,
			);
			expect(f.lessByDonation).toBe(f.lessByRelief);
			// Zakat comes off the tax itself, all of it while the tax is larger.
			expect(f.lessByZakat).toBe(f.amount);
			// At the line the rebate comes off; just above it, it doesn't.
			expect(f.edge.taxFrom).toBe(taxAtRates(year, f.edge.from));
			expect(f.edge.taxTo).toBe(taxAtRates(year, f.edge.to) - f.rebate);
			expect(f.edge.to).toBe(f.rebateUpTo);
			expect(f.edge.less).toBe(f.edge.taxFrom - f.edge.taxTo);
		},
	);

	it("works out tax on a chargeable income as Salary's annualTax() does, for any sen", () => {
		for (const year of YEARS) {
			const { rebate, rebateUpTo } = reliefsGuideFigures(year);
			for (const P of [
				0, 500_001, 2_000_050, 3_500_000, 3_500_100, 3_600_001, 5_900_000,
				1_234_567,
			])
				expect(taxOnChargeable(year, P), `${year} ${P}`).toBe(
					P > rebateUpTo
						? taxAtRates(year, P)
						: Math.max(0, taxAtRates(year, P) - rebate),
				);
		}
		// The example's own salary, through annualTax() with its EPF, gives the same tax.
		const f = reliefsGuideFigures(2026);
		expect(taxOnChargeable(2026, f.chargeable)).toBe(f.tax);
		expect(
			annualTax({ salary: f.salary, employeeEpf: 66_000, year: 2026 }),
		).toBe(f.tax);
		expect(RELIEF_EXAMPLE).toEqual({
			salary: 600_000,
			age: 30,
			amount: 100_000,
		});
	});

	it("shows whole ringgit without sen, and keeps sen where there are any", () => {
		expect(guideMoney(249_000)).toBe("RM 2,490");
		expect(guideMoney(249_050)).toBe("RM 2,490.50");
		expect(guideRate(1_100)).toBe("11%");
		expect(guideRate(1_050)).toBe("10.50%");
	});
});
