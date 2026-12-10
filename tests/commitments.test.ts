// Seam 1 of Commitments (spec #205 "Testing Decisions"; #218): what a caller of the pure module
// gets back for simple lines. Worked examples, to the sen.

import { describe, expect, it } from "vitest";
import {
	amountProblem,
	cardMinimum,
	commitments,
	GROUP_OF,
	KINDS,
	kindsIn,
	LINK_KEY,
	type Line,
	monthlyAmount,
} from "../src/commitments";

let next = 1;
const line = (kind: Line["kind"], amount: number, name = ""): Line => ({
	id: next++,
	kind,
	amount,
	name,
	enteredIn: "2026-12",
});

describe("the kinds", () => {
	it("are ten, in two groups, loans and credit first", () => {
		expect(kindsIn("loans")).toEqual([
			"house",
			"car",
			"personal",
			"card",
			"bnpl",
			"ptptn",
			"otherLoan",
		]);
		expect(kindsIn("payments")).toEqual(["rent", "insurance", "otherPayment"]);
		expect(KINDS).toHaveLength(10);
	});

	it("each has the prefilled-link key decided on #193", () => {
		expect(KINDS.map((kind) => [kind, LINK_KEY[kind], GROUP_OF[kind]])).toEqual(
			[
				["house", "loan", "loans"],
				["car", "loan", "loans"],
				["personal", "loan", "loans"],
				["card", "card", "loans"],
				["bnpl", "bnpl", "loans"],
				["ptptn", "loan", "loans"],
				["otherLoan", "loan", "loans"],
				["rent", "pay", "payments"],
				["insurance", "pay", "payments"],
				["otherPayment", "pay", "payments"],
			],
		);
	});
});

describe("each line's monthly amount", () => {
	it("is the amount entered for an instalment or a payment", () => {
		for (const kind of KINDS.filter((k) => k !== "card"))
			expect(monthlyAmount(line(kind, 70_670)), kind).toBe(70_670);
	});

	it("is a card's minimum payment: 5% of what's owed, or RM 50.00 when that's higher", () => {
		// RM 1,000.00 owed is the turning point: 5% is exactly RM 50.00.
		expect(cardMinimum(100_000)).toBe(5_000);
		expect(cardMinimum(99_999)).toBe(5_000);
		expect(cardMinimum(100_001)).toBe(5_000);
		expect(cardMinimum(100_020)).toBe(5_001);
		expect(cardMinimum(300_000)).toBe(15_000);
		expect(monthlyAmount(line("card", 300_000))).toBe(15_000);
		expect(monthlyAmount(line("card", 20_000))).toBe(5_000);
	});

	it("rounds a card's 5% to the sen, halves up", () => {
		// 5% of RM 1,234.50 is RM 61.725.
		expect(cardMinimum(123_450)).toBe(6_173);
		// 5% of RM 1,234.49 is RM 61.7245.
		expect(cardMinimum(123_449)).toBe(6_172);
	});

	it("never counts more than a card's whole balance", () => {
		expect(cardMinimum(3_000)).toBe(3_000);
		expect(cardMinimum(5_000)).toBe(5_000);
	});
});

describe("the totals", () => {
	it("add each group's lines to the sen, in the order they were added", () => {
		const lines = [
			line("car", 70_670, "Myvi"),
			line("rent", 90_000, "Room in Setapak"),
			line("ptptn", 17_813),
			line("card", 300_000),
			line("insurance", 10_000),
		];
		const result = commitments(lines);
		expect(
			result.groups.loans.map(({ line, monthly }) => [line.kind, monthly]),
		).toEqual([
			["car", 70_670],
			["ptptn", 17_813],
			["card", 15_000],
		]);
		expect(
			result.groups.payments.map(({ line, monthly }) => [line.kind, monthly]),
		).toEqual([
			["rent", 90_000],
			["insurance", 10_000],
		]);
		expect(result.totals).toEqual({ loans: 103_483, payments: 100_000 });
		expect(result.total).toBe(203_483);
	});

	it("are zero with no lines, and need no salary", () => {
		expect(commitments([])).toEqual({
			groups: { loans: [], payments: [] },
			totals: { loans: 0, payments: 0 },
			total: 0,
		});
	});

	it("leave the lines given as they are", () => {
		const lines = Object.freeze([Object.freeze(line("house", 150_000))]);
		expect(commitments(lines).total).toBe(150_000);
	});
});

describe("an amount's check (copy §5.3)", () => {
	it.each([
		[null, "empty"],
		[0, "zero"],
		[1, null],
		[100_000_000, null],
		[100_000_001, "too-large"],
	] as const)("%s gives %s", (amount, problem) => {
		expect(amountProblem(amount)).toBe(problem);
	});
});
