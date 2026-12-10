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
	measures,
	monthlyAmount,
} from "../src/commitments";
import { BENCHMARKS, FSR_2024_H1 } from "../src/commitments/sources";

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
			measures: null,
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

// #220: BNM's two measures, both on take-home, and each one's signal (spec #205, #195).
describe("DSR and NDI", () => {
	// The prototype's worked example (#197): RM 1,154.83 of loans and credit, RM 1,000.00 of other
	// monthly payments, RM 4,268.20 take-home.
	const example = [
		line("car", 70_670, "Myvi"),
		line("ptptn", 17_813),
		line("card", 300_000),
		line("bnpl", 12_000),
		line("rent", 90_000, "Room in Setapak"),
		line("insurance", 10_000),
	];

	it("count loans and credit only, against take-home, to the sen", () => {
		expect(commitments(example, 426_820).measures).toEqual({
			loans: 115_483,
			takeHome: 426_820,
			// 115,483 ÷ 426,820 is 27.0566%.
			dsr: { basisPoints: 2706, side: "below" },
			// RM 4,268.20 less RM 1,154.83; rent and insurance aren't taken off.
			ndi: { sen: 311_337, side: "clear" },
		});
	});

	it("are null with no salary: the lists and totals still work", () => {
		expect(commitments(example).measures).toBeNull();
		expect(commitments(example, null).measures).toBeNull();
	});

	it("have no DSR or NDI with no loans and credit, only other monthly payments or nothing", () => {
		const none = { loans: 0, takeHome: 426_820, dsr: null, ndi: null };
		expect(commitments([], 426_820).measures).toEqual(none);
		expect(
			commitments([line("rent", 200_000), line("insurance", 10_000)], 426_820)
				.measures,
		).toEqual(none);
	});

	it("are null with a take-home of zero or less, which a salary can't give", () => {
		expect(measures(100_000, 0)).toBeNull();
		expect(measures(100_000, -1)).toBeNull();
		expect(measures(0, 0)).toBeNull();
	});

	it("take their lines from the BNM figures in the sources module", () => {
		expect(BENCHMARKS.dsrHigh).toEqual({
			basisPoints: 6000,
			source: FSR_2024_H1,
		});
		expect(BENCHMARKS.ndiLow).toEqual({ sen: 100_000, source: FSR_2024_H1 });
		expect(FSR_2024_H1.title).toEqual({
			en: "Financial Stability Review",
			ms: "Tinjauan Kestabilan Kewangan",
		});
	});

	describe("the DSR signal, at and around BNM's 60%", () => {
		const side = (loans: number, takeHome: number) =>
			measures(loans, takeHome)?.dsr;

		it("is below at exactly 60%, and above one hundredth over it", () => {
			expect(side(300_000, 500_000)).toEqual({
				basisPoints: 6000,
				side: "below",
			});
			expect(side(300_050, 500_000)).toEqual({
				basisPoints: 6001,
				side: "above",
			});
			expect(side(299_950, 500_000)).toEqual({
				basisPoints: 5999,
				side: "below",
			});
		});

		it("reads the DSR as shown: one that rounds to 60.00% isn't above it", () => {
			// 300,002 ÷ 500,000 is 60.0004%, shown as 60.00%.
			expect(side(300_002, 500_000)).toEqual({
				basisPoints: 6000,
				side: "below",
			});
			// 300,025 ÷ 500,000 is 60.005%, a half, which rounds up to 60.01%.
			expect(side(300_025, 500_000)).toEqual({
				basisPoints: 6001,
				side: "above",
			});
		});

		it("goes past 100% when loans and credit are more than take-home", () => {
			expect(side(600_000, 400_000)).toEqual({
				basisPoints: 15_000,
				side: "above",
			});
		});

		it("is below for the smallest loan", () => {
			expect(side(1, 500_000)).toEqual({ basisPoints: 0, side: "below" });
		});
	});

	describe("the NDI signal, at and around RM 1,000 and 60%", () => {
		const ndi = (loans: number, takeHome: number) =>
			measures(loans, takeHome)?.ndi;

		it("is the concern side under RM 1,000 with a DSR above 60%", () => {
			// RM 2,500.00 take-home, RM 1,600.01 of loans: 64.00%, NDI RM 899.99.
			expect(ndi(160_001, 250_000)).toEqual({ sen: 89_999, side: "concern" });
			// One sen under RM 1,000 with a DSR of 60.01%.
			expect(measures(150_049, 250_048)).toMatchObject({
				dsr: { basisPoints: 6001, side: "above" },
				ndi: { sen: 99_999, side: "concern" },
			});
		});

		it("is clear at exactly RM 1,000, even with a DSR above 60%", () => {
			// RM 2,500.00 take-home, RM 1,500.00 of loans: 60.00%, then RM 3,000.00 and RM 2,000.00: 66.67%.
			expect(ndi(150_000, 250_000)).toEqual({ sen: 100_000, side: "clear" });
			expect(measures(200_000, 300_000)).toMatchObject({
				dsr: { side: "above" },
				ndi: { sen: 100_000, side: "clear" },
			});
		});

		it("is neutral under RM 1,000 when DSR isn't above 60%", () => {
			// RM 1,500.00 take-home, RM 600.00 of loans: 40.00%, NDI RM 900.00.
			expect(ndi(60_000, 150_000)).toEqual({ sen: 90_000, side: "neutral" });
			// Exactly 60%: RM 1,500.00 and RM 900.00, NDI RM 600.00.
			expect(measures(90_000, 150_000)).toMatchObject({
				dsr: { basisPoints: 6000, side: "below" },
				ndi: { sen: 60_000, side: "neutral" },
			});
		});

		it("is clear over RM 1,000 whatever the DSR", () => {
			expect(ndi(800_000, 1_000_000)).toEqual({ sen: 200_000, side: "clear" });
			expect(ndi(100_000, 500_000)).toEqual({ sen: 400_000, side: "clear" });
		});

		it("goes below zero, on the concern side, when loans and credit are more than take-home", () => {
			expect(ndi(450_000, 400_000)).toEqual({ sen: -50_000, side: "concern" });
		});

		it("counts a card at its minimum payment", () => {
			// RM 3,000.00 owed counts RM 150.00.
			expect(
				commitments([line("card", 300_000)], 426_820).measures?.ndi?.sen,
			).toBe(411_820);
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
