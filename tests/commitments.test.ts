// Seam 1 of Commitments (spec #205 "Testing Decisions"; #218): what a caller of the pure module
// gets back for simple lines. Worked examples, to the sen.

import { describe, expect, it } from "vitest";
import {
	amountProblem,
	basisPoints,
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
			leftAfter: null,
		});
	});

	it("leave the lines given as they are", () => {
		const lines = Object.freeze([Object.freeze(line("house", 150_000))]);
		expect(commitments(lines).total).toBe(150_000);
	});
});

// #219: what's left of take-home after every commitment, and each part's share of take-home.
describe("what's left after commitments", () => {
	// The prototype's worked example (#197): RM 4,268.20 take-home.
	const example = [
		line("car", 70_670, "Myvi"),
		line("ptptn", 17_813),
		line("card", 300_000),
		line("bnpl", 12_000),
		line("rent", 90_000, "Room in Setapak"),
		line("insurance", 10_000),
	];

	it("is take-home less both groups, to the sen, with each part's share", () => {
		expect(commitments(example, 426_820).leftAfter).toEqual({
			takeHome: 426_820,
			amounts: { loans: 115_483, payments: 100_000, left: 211_337 },
			over: 0,
			// 27.0566%, 23.4291% and 49.5143% of take-home.
			shares: { loans: 2706, payments: 2343, left: 4951 },
		});
	});

	it("is null with no take-home: the lists and totals still work without a salary", () => {
		const result = commitments(example);
		expect(result.leftAfter).toBeNull();
		expect(result.total).toBe(215_483);
		expect(commitments(example, null).leftAfter).toBeNull();
	});

	it("is all of take-home with no lines", () => {
		expect(commitments([], 426_820).leftAfter).toEqual({
			takeHome: 426_820,
			amounts: { loans: 0, payments: 0, left: 426_820 },
			over: 0,
			shares: { loans: 0, payments: 0, left: 10_000 },
		});
	});

	it("is RM 0.00, and nothing over, when commitments take exactly take-home", () => {
		const result = commitments(
			[line("house", 200_000), line("rent", 100_000)],
			300_000,
		).leftAfter;
		expect(result?.amounts.left).toBe(0);
		expect(result?.over).toBe(0);
		expect(result?.shares).toEqual({ loans: 6667, payments: 3333, left: 0 });
	});

	it("goes below zero when commitments are more than take-home, and says by how much", () => {
		const result = commitments(
			[line("house", 250_000), line("rent", 80_000)],
			300_000,
		).leftAfter;
		expect(result?.amounts).toEqual({
			loans: 250_000,
			payments: 80_000,
			left: -30_000,
		});
		expect(result?.over).toBe(30_000);
		// Of take-home: 83.33%, 26.67% and -10.00%.
		expect(result?.shares).toEqual({
			loans: 8333,
			payments: 2667,
			left: -1000,
		});
	});

	it("is over by one sen at one sen over", () => {
		const result = commitments([line("personal", 300_001)], 300_000).leftAfter;
		expect(result?.amounts.left).toBe(-1);
		expect(result?.over).toBe(1);
		expect(result?.shares.loans).toBe(10_000);
	});

	it("counts a card at its minimum payment, not what's owed", () => {
		const result = commitments([line("card", 300_000)], 426_820).leftAfter;
		expect(result?.amounts).toEqual({
			loans: 15_000,
			payments: 0,
			left: 411_820,
		});
	});
});

describe("a share in hundredths of a percent", () => {
	it("rounds halves away from zero, in whole numbers", () => {
		// 10 sen of RM 2,000.00 is 0.005%; 30 sen is 0.015%.
		expect(basisPoints(10, 200_000)).toBe(1);
		expect(basisPoints(30, 200_000)).toBe(2);
		expect(basisPoints(-10, 200_000)).toBe(-1);
		expect(basisPoints(-30, 200_000)).toBe(-2);
		// Just under a half rounds down: 10 sen of RM 2,000.01 is 0.004999…%, and never -0.
		expect(basisPoints(10, 200_001)).toBe(0);
		expect(Object.is(basisPoints(-10, 200_001), 0)).toBe(true);
	});

	it("is exact where floating point would drift", () => {
		// 0.1 + 0.2 of a whole: 30.00%, not 30.000000000000004%.
		expect(basisPoints(10_000 + 20_000, 100_000)).toBe(3000);
		// 20 lines at the largest amount against the smallest take-home stays a safe integer.
		expect(basisPoints(20 * 100_000_000, 1)).toBe(20 * 100_000_000 * 10_000);
	});

	it("is 0 of nothing", () => {
		expect(basisPoints(5_000, 0)).toBe(0);
		expect(basisPoints(0, 426_820)).toBe(0);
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
