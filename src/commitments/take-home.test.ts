import { describe, expect, it } from "vitest";
import { LATEST_YEAR } from "#/breakdown";
import type { Saved } from "#/salary/storage";
import { savedTakeHome } from "./take-home";

/** RM 5,000.00 at 30, single, SKBBK on: RM 4,268.20 take-home under the latest rules. */
const record: Saved = {
	salary: 500000,
	otherPay: [],
	age: 30,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-12-01",
	savingsNow: null,
	savingsType: "conventional",
};

describe("savedTakeHome with storage blocked (CR219-3)", () => {
	it("uses this tab's copy of the saved details", () => {
		expect(
			savedTakeHome({
				saved: { kind: "blocked", saved: record },
				unsaved: null,
			}),
		).toEqual({
			amount: 426820,
			year: LATEST_YEAR,
			// RM 47,000 chargeable: RM 600 + 6% of RM 12,000 = RM 1,320 a year.
			pcb: 11000,
			zakat: null,
			zakatYear: null,
		});
	});

	it("gives none when this tab has no copy", () => {
		expect(
			savedTakeHome({ saved: { kind: "blocked", saved: null }, unsaved: null }),
		).toBeNull();
	});
});

describe("savedTakeHome's zakat (CR221-4)", () => {
	const zakatOf = (saved: Partial<Saved>) =>
		savedTakeHome({
			saved: { kind: "saved", saved: { ...record, ...saved } },
			unsaved: null,
		})?.zakat;

	it("is Salary's monthly zakat with the option on", () => {
		// RM 60,000 − RM 6,600 EPF − RM 12,000 own allowance, at 2.5%: RM 1,035.00 a year (PPZ).
		expect(zakatOf({ zakat: true })).toBe(8_625);
	});

	it("takes the saved wife's deduction when married", () => {
		const married = {
			zakat: true,
			salary: 800_000,
			status: "married-spouse-not-working",
			children: 2,
		} as const;
		const without = zakatOf(married);
		const withWife = zakatOf({ ...married, wifeDeduction: true });
		// RM 96,000 − RM 10,560 − RM 12,000 − RM 5,000 − RM 4,000, at 2.5%, a twelfth: RM 134.25.
		expect(withWife).toBe(13_425);
		expect(without).toBeGreaterThan(13_425);
	});

	it("is 0 under the nisab, which Commitments doesn't show", () => {
		expect(zakatOf({ zakat: true, salary: 250_000 })).toBe(0);
	});

	it("is null with the option off", () => {
		expect(zakatOf({ zakat: false })).toBeNull();
	});
});
