// A property's or vehicle's share and its link to a loan on Commitments (#314): the share read as
// typed, without floating point, what it counts for (rounded to the sen once, half a sen up), and
// "Yours after the loan". Every figure worked by hand.

import { describe, expect, it } from "vitest";
import type { Line } from "#/commitments";
import {
	afterLoan,
	countedValue,
	itemGroups,
	linkedLoan,
	loanOwed,
	whatYouOwn,
} from "./calculate";
import {
	edited,
	isShareKind,
	SHARE_FULL,
	SHARE_KINDS,
	SHARE_MIN,
	VALUE_MAX,
	type ValueItem,
} from "./index";
import { measures } from "./measures";
import { formatShare, readShare, SHARE_DECIMALS_MAX } from "./units";

const thing = (more: Partial<ValueItem> = {}): ValueItem => ({
	id: 4,
	kind: "property",
	name: "",
	asAt: "2026-12",
	value: 90_000_000,
	...more,
});
const loan = (more: Partial<Line> = {}): Line => ({
	id: 1,
	kind: "house",
	amount: 185_000,
	name: "Rumah Kajang",
	enteredIn: "2026-12",
	owed: 38_200_000,
	assetId: 4,
	...more,
});

describe("readShare (#314)", () => {
	it("reads a whole share or one with up to 2 decimal places, in hundredths of a percent", () => {
		expect(SHARE_DECIMALS_MAX).toBe(2);
		expect(readShare("100")).toBe(SHARE_FULL);
		expect(readShare("50")).toBe(5000);
		expect(readShare("33.33")).toBe(3333);
		expect(readShare("12.5")).toBe(1250);
		expect(readShare(".5")).toBe(50);
		expect(readShare("0.01")).toBe(SHARE_MIN);
		// Spaces round it and a "%" after it are ignored; zeros past the 2nd place too.
		expect(readShare(" 50 % ")).toBe(5000);
		expect(readShare("50%")).toBe(5000);
		expect(readShare("12.500")).toBe(1250);
		expect(readShare("007")).toBe(700);
		expect(readShare("100.00")).toBe(SHARE_FULL);
	});

	it("says what's wrong: not a number, too many decimal places, 0% or above 100%", () => {
		for (const typed of ["", " ", "abc", "50,5", "1e2", "-", ".", "5 0", "%"])
			expect(readShare(typed), typed).toEqual({ problem: "not-number" });
		expect(readShare("33.333")).toEqual({ problem: "decimals" });
		expect(readShare("0.001")).toEqual({ problem: "decimals" });
		for (const typed of [
			"0",
			"0.00",
			"00",
			"100.01",
			"101",
			"1000",
			"99999999999999999999",
		])
			expect(readShare(typed), typed).toEqual({ problem: "range" });
		// A minus is not a number here: a share is never below 0.
		expect(readShare("-5")).toEqual({ problem: "not-number" });
	});

	it("shows a share as typed back, with no zeros after the point", () => {
		expect(formatShare(SHARE_FULL)).toBe("100");
		expect(formatShare(5000)).toBe("50");
		expect(formatShare(3333)).toBe("33.33");
		expect(formatShare(1250)).toBe("12.5");
		expect(formatShare(1)).toBe("0.01");
		expect(formatShare(10)).toBe("0.1");
		for (const share of [1, 99, 100, 101, 3333, 5000, 9999, SHARE_FULL])
			expect(readShare(formatShare(share))).toBe(share);
	});
});

describe("countedValue (#314)", () => {
	it("counts a property or vehicle with no share whole, and any other kind as its value", () => {
		expect(SHARE_KINDS).toEqual(["property", "vehicle"]);
		expect(isShareKind("bank")).toBe(false);
		expect(countedValue(thing())).toBe(90_000_000);
		expect(countedValue(thing({ kind: "bank", value: 123 }))).toBe(123);
	});

	it("counts the share of it, rounded to the sen once, half a sen up", () => {
		expect(countedValue(thing({ share: 5000 }))).toBe(45_000_000);
		// RM 900,000.00 × 33.33% = RM 299,970.00 exactly.
		expect(countedValue(thing({ share: 3333 }))).toBe(29_997_000);
		// RM 0.01 × 50% is half a sen: up, to RM 0.01.
		expect(countedValue(thing({ value: 1, share: 5000 }))).toBe(1);
		// RM 0.03 × 50% is 1.5 sen: 2 sen. RM 0.01 × 49.99% is under half a sen: 0.
		expect(countedValue(thing({ value: 3, share: 5000 }))).toBe(2);
		expect(countedValue(thing({ value: 1, share: 4999 }))).toBe(0);
		// The most an item takes at 99.99% and at 0.01%, exact: no floating-point step.
		expect(countedValue(thing({ value: VALUE_MAX, share: 9999 }))).toBe(
			9_999_000_000,
		);
		expect(countedValue(thing({ value: VALUE_MAX, share: 1 }))).toBe(1_000_000);
		expect(countedValue(thing({ value: 99_999, share: 1 }))).toBe(10);
	});

	it("is what net worth, the split and the measures count: the share, never the whole", () => {
		const items = [
			thing({ share: 5000 }),
			{ ...thing({ id: 5, kind: "bank", value: 1_000_000 }) },
		];
		expect(itemGroups(items[0])).toEqual([["things", 45_000_000]]);
		const result = whatYouOwn(items, { lines: [loan()] });
		expect(result.own).toBe(46_000_000);
		expect(result.groups.things).toBe(45_000_000);
		// The loan counts once, in what's owed, as before: the link never changes net worth.
		expect(result.owe).toBe(38_200_000);
		expect(result.net).toBe(7_800_000);
		// Financial assets leave property out, so the share doesn't move the ratios.
		expect(
			measures(result, items, { commitments: 185_000, takeHome: null, age: 30 })
				.ratios?.financialTenths,
		).toBe(0);
	});
});

describe("the loan link (#314)", () => {
	it("finds the item's loan by its id on the loan, of the item's own loan kind", () => {
		expect(linkedLoan(thing(), [loan()])?.id).toBe(1);
		// Another item's, or none.
		expect(linkedLoan(thing(), [loan({ assetId: 5 })])).toBeUndefined();
		expect(linkedLoan(thing(), [loan({ assetId: undefined })])).toBeUndefined();
		// A car loan with the property's id isn't the property's.
		expect(linkedLoan(thing(), [loan({ kind: "car" })])).toBeUndefined();
		expect(
			linkedLoan(thing({ kind: "vehicle" }), [loan({ kind: "car" })])?.id,
		).toBe(1);
		// Not a property or vehicle: no loan.
		expect(linkedLoan(thing({ kind: "other" }), [loan()])).toBeUndefined();
		// Two loans with its id (only a hand edit): the first added.
		expect(linkedLoan(thing(), [loan({ id: 3 }), loan({ id: 2 })])?.id).toBe(3);
	});

	it("takes what's still owed off the share's value, below zero when more is owed", () => {
		expect(afterLoan(thing(), loan(), "2026-12")).toEqual({
			owed: 38_200_000,
			after: 51_800_000,
		});
		expect(afterLoan(thing({ share: 5000 }), loan(), "2026-12")).toEqual({
			owed: 38_200_000,
			after: 6_800_000,
		});
		expect(
			afterLoan(thing({ value: 30_000_000 }), loan(), "2026-12").after,
		).toBe(-8_200_000);
	});

	it("has nothing to take off with no amount owed given, and owes nothing once the loan has ended", () => {
		expect(afterLoan(thing(), loan({ owed: undefined }), "2026-12")).toEqual({
			owed: null,
			after: null,
		});
		// 3 months left from October 2026: October to December, ended from January.
		const ending = loan({ enteredIn: "2026-10", monthsLeft: 3 });
		expect(loanOwed(ending, "2026-12")).toBe(38_200_000);
		expect(afterLoan(thing(), ending, "2027-01")).toEqual({
			owed: 0,
			after: 90_000_000,
		});
	});
});

describe("an edit of a property's share (#314)", () => {
	it("takes the form's share, and drops one taken back to 100%", () => {
		const shared = thing({ share: 5000 });
		expect(
			edited(shared, {
				kind: "property",
				name: "",
				asAt: "2026-12",
				value: 90_000_000,
				share: 2500,
			}),
		).toEqual(thing({ share: 2500 }));
		const whole = edited(shared, {
			kind: "property",
			name: "",
			asAt: "2026-12",
			value: 90_000_000,
		});
		expect(whole).toEqual(thing());
		expect("share" in whole).toBe(false);
		// The item it was given is left as it was.
		expect(shared.share).toBe(5000);
	});
});
