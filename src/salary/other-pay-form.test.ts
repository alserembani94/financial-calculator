// What the "Add other pay" form offers, checks and saves (#567, #569).

import { describe, expect, it } from "vitest";
import type { OtherPay, OtherPayKind } from "#/breakdown";
import { taxFreeLimit } from "./facts";
import {
	kindsLeft,
	openingTyped,
	otherPayProblem,
	withPay,
} from "./other-pay-form";

const other = (id: number): OtherPay => ({
	id,
	kind: "allowance",
	amount: 10_000,
	epf: true,
	taxed: true,
});
const meal: OtherPay = {
	id: 1,
	kind: "meal",
	amount: 20_000,
	epf: true,
	taxed: false,
};

describe("the kinds still offered", () => {
	it("are all seven at first, in the picker's order", () => {
		expect(kindsLeft([])).toEqual([
			"travel",
			"meal",
			"parking",
			"childcare",
			"allowance",
			"overtime",
			"commission",
		]);
	});

	it("leave out a kind once there's one, and other allowances once there are five", () => {
		expect(kindsLeft([meal])).not.toContain("meal");
		expect(kindsLeft([1, 2, 3, 4].map(other))).toContain("allowance");
		expect(kindsLeft([1, 2, 3, 4, 5].map(other))).not.toContain("allowance");
	});
});

describe("the form's starting answers", () => {
	// Spec #561's table: the answers most payslips give.
	it.each<[OtherPayKind, boolean, boolean]>([
		["travel", false, true],
		["meal", true, false],
		["parking", true, false],
		["childcare", true, false],
		["allowance", true, true],
	])("%s: EPF %s, taxed %s", (kind, epf, taxed) => {
		expect(openingTyped(kind)).toEqual({ amount: null, name: "", epf, taxed });
	});

	it("are the pay's own when it's edited", () => {
		const overtime: OtherPay = { id: 1, kind: "overtime", amount: 5_000 };
		expect(openingTyped("overtime", overtime).amount).toBe(5_000);
		const item = { ...other(1), epf: false, name: "Shift" } as OtherPay;
		expect(openingTyped("allowance", item)).toEqual({
			amount: 10_000,
			epf: false,
			taxed: true,
			name: "Shift",
		});
	});
});

it.each([
	[null, "empty"],
	[0, "zero"],
	[1, null],
	[10_000_000, null],
	[10_000_001, "tooLarge"],
])("an amount of %s sen: %s", (amount, problem) => {
	expect(otherPayProblem(amount)).toBe(problem);
});

describe("the list after Save", () => {
	const typed = { amount: 30_000, epf: true, taxed: true, name: "  Shift " };

	it("has a new pay at its end, under an id not in use", () => {
		// 2 is the id of a removed one Pay changes still names (#580).
		expect(
			withPay([meal], "allowance", typed, undefined, new Set([2])).at(-1)?.id,
		).toBe(3);
		expect(withPay([meal, other(3)], "allowance", typed)).toEqual([
			meal,
			other(3),
			{ ...other(2), amount: 30_000, name: "Shift" },
		]);
	});

	it("has an edited pay in its place, and drops a name taken out", () => {
		const named = { ...other(1), name: "Shift" } as OtherPay;
		expect(
			withPay([named, other(2)], "allowance", { ...typed, name: " " }, 1),
		).toEqual([{ ...other(1), amount: 30_000 }, other(2)]);
	});

	it("keeps no answers for overtime, and no name for a kind that has its own", () => {
		expect(withPay([], "overtime", typed)).toEqual([
			{ id: 1, kind: "overtime", amount: 30_000 },
		]);
		expect(withPay([], "meal", typed)).toEqual([
			{ id: 1, kind: "meal", amount: 30_000, epf: true, taxed: true },
		]);
	});
});

it("gives LHDN's monthly limit for travel and childcare, and none for a meal", () => {
	expect(taxFreeLimit("travel", 2026)).toBe(50_000);
	expect(taxFreeLimit("childcare", 2026)).toBe(25_000);
	expect(taxFreeLimit("meal", 2026)).toBeNull();
});
