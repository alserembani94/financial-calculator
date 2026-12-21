// Seam 1 of Commitments (spec #205 "Testing Decisions"; #218): what a caller of the pure module
// gets back for simple lines. Worked examples, to the sen.

import { describe, expect, it } from "vitest";
import {
	addMonths,
	amountProblem,
	basisPoints,
	CCRIS_GROUPS,
	CCRIS_TAG_OF,
	CCRIS_TAGS,
	CONTRACTS,
	cardMinimum,
	ccrisKinds,
	commitments,
	countdown,
	DETAIL_KINDS,
	FLAT_EXAMPLE,
	FLAT_RATE_MAX,
	FLAT_RATE_MIN,
	flatExample,
	flatInstalment,
	flatInterest,
	flatRateProblem,
	flatToBalanceRate,
	fortnightlyMonthly,
	fortnightlyToMonthly,
	GROUP_OF,
	GUARANTOR_ANSWERS,
	INTEREST_KINDS,
	INTEREST_METHODS,
	isContract,
	isGuarantor,
	isInterest,
	isLender,
	isPurpose,
	KINDS,
	kindsIn,
	LENDERS,
	LINK_KEY,
	type Line,
	lineAsOf,
	MONTHS_MAX,
	MONTHS_MIN,
	measures,
	monthlyAmount,
	monthsBetween,
	monthsProblem,
	OFTEN_CHOICES,
	oftenFits,
	PAYMENTS_LEFT_MAX,
	PAYMENTS_LEFT_MIN,
	PURPOSES,
	paymentsLeftProblem,
	previousMonths,
	reminder,
	STATEMENT_OLD_MONTHS,
	STILL_SAME_MONTHS,
	salaryZakatCounted,
	yearlyToMonthly,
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
			zakat: null,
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

// #221: how often a payment is made, a card's statement month, a BNPL plan's payments left, what
// an other payment is for, and Salary's zakat counted once.
describe("how often a payment is made (#221)", () => {
	const often = (
		kind: Line["kind"],
		amount: number,
		every: Line["often"],
	): Line => ({ ...line(kind, amount), often: every });

	it("is asked for BNPL, monthly or every two weeks, and insurance and other payments, monthly or yearly", () => {
		expect(OFTEN_CHOICES).toEqual({
			bnpl: ["monthly", "fortnightly"],
			insurance: ["monthly", "yearly"],
			otherPayment: ["monthly", "yearly"],
		});
		// Monthly fits every kind; the rest only where they're offered.
		expect(KINDS.every((kind) => oftenFits(kind, "monthly"))).toBe(true);
		expect(oftenFits("bnpl", "fortnightly")).toBe(true);
		expect(oftenFits("bnpl", "yearly")).toBe(false);
		expect(oftenFits("insurance", "fortnightly")).toBe(false);
		expect(oftenFits("rent", "yearly")).toBe(false);
		expect(oftenFits("card", "fortnightly")).toBe(false);
		expect(oftenFits("otherPayment", "weekly")).toBe(false);
	});

	it("turns a BNPL payment every two weeks into a month: 26 payments a year over 12", () => {
		// RM 120.00 every two weeks is RM 3,120.00 a year, RM 260.00 a month.
		expect(fortnightlyToMonthly(12_000)).toBe(26_000);
		expect(monthlyAmount(often("bnpl", 12_000, "fortnightly"))).toBe(26_000);
		// RM 100.00: RM 216.666… a month, rounded up to RM 216.67; RM 100.01: RM 216.688…, up.
		expect(fortnightlyToMonthly(10_000)).toBe(21_667);
		expect(fortnightlyToMonthly(10_001)).toBe(21_669);
		// Halves go up: 1 sen every two weeks is 26/12 = 2.1666… sen; 6 sen is exactly 13.
		expect(fortnightlyToMonthly(1)).toBe(2);
		expect(fortnightlyToMonthly(6)).toBe(13);
		// 3 sen is 6.5 sen a month: up to 7.
		expect(fortnightlyToMonthly(3)).toBe(7);
		// The largest amount still counts to the sen.
		expect(fortnightlyToMonthly(100_000_000)).toBe(216_666_667);
		// Monthly is the amount entered, as is a plan saved before #221 with no frequency.
		expect(monthlyAmount(often("bnpl", 12_000, "monthly"))).toBe(12_000);
		expect(monthlyAmount(line("bnpl", 12_000))).toBe(12_000);
	});

	it("divides a yearly payment by 12, to the sen, halves up", () => {
		// RM 1,200.00 a year is RM 100.00 a month.
		expect(yearlyToMonthly(120_000)).toBe(10_000);
		expect(monthlyAmount(often("insurance", 120_000, "yearly"))).toBe(10_000);
		expect(monthlyAmount(often("otherPayment", 120_000, "yearly"))).toBe(
			10_000,
		);
		// RM 1,000.00 a year is RM 83.333…; RM 1,000.06 is RM 83.338…, so RM 83.34.
		expect(yearlyToMonthly(100_000)).toBe(8_333);
		expect(yearlyToMonthly(100_006)).toBe(8_334);
		expect(yearlyToMonthly(100_005)).toBe(8_334);
		expect(yearlyToMonthly(100_004)).toBe(8_334);
		expect(yearlyToMonthly(100_002)).toBe(8_334);
		expect(yearlyToMonthly(100_001)).toBe(8_333);
		// 6 sen a year is half a sen a month: up to 1. 5 sen is under half: 0.
		expect(yearlyToMonthly(6)).toBe(1);
		expect(yearlyToMonthly(5)).toBe(0);
		expect(monthlyAmount(often("insurance", 120_000, "monthly"))).toBe(120_000);
	});

	it("counts the converted amounts in the totals and what's left", () => {
		const result = commitments(
			[
				often("bnpl", 12_000, "fortnightly"),
				often("insurance", 120_000, "yearly"),
				often("otherPayment", 60_000, "yearly"),
			],
			426_820,
		);
		expect(result.totals).toEqual({ loans: 26_000, payments: 15_000 });
		expect(result.leftAfter?.amounts.left).toBe(426_820 - 41_000);
		expect(result.measures?.dsr?.basisPoints).toBe(609);
	});

	it("counts a BNPL plan every two weeks by its payments left when that's lower than the average (#446)", () => {
		// 3 × RM 150.00 left take 2 months: RM 225.00 a month, not the average's RM 325.00.
		expect(fortnightlyToMonthly(15_000)).toBe(32_500);
		expect(fortnightlyMonthly(15_000, 3)).toBe(22_500);
		// 1 left: 1 month, RM 150.00.
		expect(fortnightlyMonthly(15_000, 1)).toBe(15_000);
		// 13 left take 6 months: exactly the average. 26 left take 12: the average again.
		expect(fortnightlyMonthly(12_000, 13)).toBe(26_000);
		expect(fortnightlyMonthly(12_000, 26)).toBe(26_000);
		// Never above the average: 60 left take 28 months, 7,200.00 ÷ 28 = 257.14 < 260.00.
		expect(fortnightlyMonthly(12_000, 60)).toBe(25_714);
		for (let left = 1; left <= 60; left++)
			expect(
				fortnightlyMonthly(10_001, left),
				String(left),
			).toBeLessThanOrEqual(fortnightlyToMonthly(10_001));
		// Halves up: 1 sen × 3 over 2 months is 1.5 sen, 2.
		expect(fortnightlyMonthly(1, 3)).toBe(2);
		// None given, or none left: the average.
		expect(fortnightlyMonthly(15_000)).toBe(32_500);
		expect(fortnightlyMonthly(15_000, 0)).toBe(32_500);
		// Only a plan's: monthlyAmount passes BNPL's payments left, and a monthly plan is as entered.
		expect(
			monthlyAmount({
				...often("bnpl", 15_000, "fortnightly"),
				paymentsLeft: 3,
			}),
		).toBe(22_500);
		expect(
			monthlyAmount({ ...often("bnpl", 15_000, "monthly"), paymentsLeft: 3 }),
		).toBe(15_000);
	});

	it("moves DSR and what's left with a plan's payments left as they count down (#446)", () => {
		// 13 × RM 120.00 every two weeks from November: 6 months, the average, RM 260.00.
		const plan: Line = {
			...often("bnpl", 12_000, "fortnightly"),
			paymentsLeft: 13,
			enteredIn: "2026-11",
		};
		expect(commitments([plan], 426_820).totals.loans).toBe(26_000);
		const november = commitments([plan], 426_820, null, "2026-11");
		expect(november.totals.loans).toBe(26_000);
		expect(november.measures?.dsr?.basisPoints).toBe(609);
		// December: 10 left, in 5 months, RM 240.00. 24,000 ÷ 426,820 = 5.62%.
		const december = commitments([plan], 426_820, null, "2026-12");
		expect(december.totals.loans).toBe(24_000);
		expect(december.leftAfter?.amounts.left).toBe(426_820 - 24_000);
		expect(december.measures?.dsr?.basisPoints).toBe(562);
		// Ended after April: out of the totals.
		expect(commitments([plan], 426_820, null, "2027-05").totals.loans).toBe(0);
	});
});

describe("a card's statement month (#221)", () => {
	it("offers this month and the 11 before it, newest first, across a year's end", () => {
		expect(previousMonths("2026-12", 12)).toEqual([
			"2026-12",
			"2026-11",
			"2026-10",
			"2026-09",
			"2026-08",
			"2026-07",
			"2026-06",
			"2026-05",
			"2026-04",
			"2026-03",
			"2026-02",
			"2026-01",
		]);
		expect(previousMonths("2027-02", 4)).toEqual([
			"2027-02",
			"2027-01",
			"2026-12",
			"2026-11",
		]);
	});

	it("doesn't change what a card counts", () => {
		const card: Line = { ...line("card", 300_000), statement: "2026-11" };
		expect(monthlyAmount(card)).toBe(15_000);
	});
});

describe("a BNPL plan's payments left (#221)", () => {
	it("is a whole number from 1 to 60", () => {
		expect([PAYMENTS_LEFT_MIN, PAYMENTS_LEFT_MAX]).toEqual([1, 60]);
		expect(paymentsLeftProblem(1)).toBeNull();
		expect(paymentsLeftProblem(60)).toBeNull();
		expect(paymentsLeftProblem(0)).toBe("range");
		expect(paymentsLeftProblem(61)).toBe("range");
		expect(paymentsLeftProblem(2.5)).toBe("range");
		expect(paymentsLeftProblem(null)).toBe("range");
	});
});

describe("what an other payment is for, and Salary's zakat (#190, #221)", () => {
	it("is one of the eight in #190's order", () => {
		expect(PURPOSES).toEqual([
			"zakat",
			"childcare",
			"family",
			"utilities",
			"subscriptions",
			"roadTax",
			"property",
			"other",
		]);
		expect(isPurpose("roadTax")).toBe(true);
		expect(isPurpose("food")).toBe(false);
	});

	it("counts Salary's zakat once, as an other monthly payment, never in DSR", () => {
		const lines = [line("car", 70_670), line("rent", 90_000)];
		const result = commitments(lines, 426_820, 7_500);
		expect(result.zakat).toBe(7_500);
		expect(result.totals).toEqual({ loans: 70_670, payments: 97_500 });
		expect(result.total).toBe(168_170);
		expect(result.leftAfter?.amounts.left).toBe(426_820 - 168_170);
		// Not a line: the lines given are the lines counted.
		expect(result.groups.payments.map(({ line }) => line.kind)).toEqual([
			"rent",
		]);
		// Loans and credit only in DSR and NDI.
		expect(result.measures?.ndi?.sen).toBe(426_820 - 70_670);
		expect(result.measures?.dsr?.basisPoints).toBe(
			commitments(lines, 426_820).measures?.dsr?.basisPoints,
		);
	});

	it("counts Salary's zakat with no lines, and none when it's under the nisab (PM221-1)", () => {
		expect(commitments([], 426_820, 7_500).totals.payments).toBe(7_500);
		// RM 0.00: nothing is due, so no line, and zakat paid directly can be chosen.
		expect(salaryZakatCounted([], 0)).toBeNull();
		const under = commitments([line("rent", 90_000)], 426_820, 0);
		expect(under.zakat).toBeNull();
		expect(under.totals.payments).toBe(90_000);
	});

	it("doesn't count Salary's zakat when a line is zakat paid directly: never twice", () => {
		const direct = {
			...line("otherPayment", 10_000),
			purpose: "zakat" as const,
		};
		expect(salaryZakatCounted([direct], 7_500)).toBeNull();
		const result = commitments([direct], 426_820, 7_500);
		expect(result.zakat).toBeNull();
		expect(result.totals.payments).toBe(10_000);
		// Another purpose leaves it counted.
		const family = {
			...line("otherPayment", 10_000),
			purpose: "family" as const,
		};
		expect(commitments([family], 426_820, 7_500).totals.payments).toBe(17_500);
	});

	it("has none with the option off", () => {
		expect(salaryZakatCounted([], null)).toBeNull();
		expect(commitments([line("rent", 90_000)], 426_820).zakat).toBeNull();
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

describe("how interest is charged, and the flat-rate conversion (#222)", () => {
	it("asks car and personal loans, on the balance first; details are for the loans with an instalment", () => {
		expect(INTEREST_KINDS).toEqual(["car", "personal"]);
		expect(INTEREST_METHODS).toEqual(["balance", "flat"]);
		expect(DETAIL_KINDS).toEqual([
			"house",
			"car",
			"personal",
			"ptptn",
			"otherLoan",
		]);
		expect(CONTRACTS).toEqual(["islamic", "conventional", "notSure"]);
		expect(LENDERS).toEqual(["cooperative", "moneylender", "family", "other"]);
		expect([isInterest("flat"), isInterest("Flat"), isInterest(null)]).toEqual([
			true,
			false,
			false,
		]);
		expect([isContract("notSure"), isContract("sure")]).toEqual([true, false]);
		expect([isLender("family"), isLender("bank")]).toEqual([true, false]);
	});

	it("works the guide's example out, never typed in: RM 50,000.00, 7 years, 3% flat", () => {
		expect(FLAT_EXAMPLE).toEqual({
			principal: 5_000_000,
			years: 7,
			flatRate: 300,
		});
		expect(flatExample()).toEqual({
			principal: 5_000_000,
			years: 7,
			flatRate: 300,
			// RM 50,000.00 × 3% × 7 years.
			interest: 1_050_000,
			// RM 60,500.00 over 84 months: RM 720.238…, to the sen.
			instalment: 72_024,
			// About 5.57% a year on the balance.
			onBalance: 557,
		});
	});

	it("gives a flat-rate loan's interest and instalment to the sen, halves up", () => {
		// commitments-calculation.md §6: RM 20,000.00 at 6% flat over 5 years is RM 433.33 a month.
		expect(flatInterest(2_000_000, 600, 60)).toBe(600_000);
		expect(flatInstalment(2_000_000, 600, 60)).toBe(43_333);
		// Half a sen of interest rounds up: RM 100.00 × 0.01% × 6 months is 0.5 sen.
		expect(flatInterest(10_000, 1, 6)).toBe(1);
		expect(flatInterest(10_000, 1, 5)).toBe(0);
		// RM 1.00 at no interest over 3 months: 33.33… sen, to 33.
		expect(flatInstalment(100, 1, 3)).toBe(33);
	});

	it("converts a flat rate to the yearly rate on the balance", () => {
		// The textbook case: 10% flat over a year is about 17.97% on the balance.
		expect(flatToBalanceRate(1_000, 12)).toBe(1_797);
		expect(flatToBalanceRate(600, 60)).toBe(1_085);
		expect(flatToBalanceRate(300, 84)).toBe(557);
		expect(flatToBalanceRate(300, 84)).toBe(flatExample().onBalance);
	});

	it("whatever the amount, a level instalment at the rate on the balance is the flat-rate instalment (CR222-3)", () => {
		// Checked by the annuity formula, not the halving: at the converted rate, give or take its
		// half a hundredth of a percent, a loan on the balance pays the flat-rate instalment, give
		// or take that instalment's own half a sen.
		const level = (principal: number, bp: number, months: number) => {
			const i = bp / 120_000;
			return (principal * i) / (1 - (1 + i) ** -months);
		};
		for (const principal of [100_000, 2_000_000, 5_000_000, 100_000_000])
			for (const [flatRate, months] of [
				[300, 84],
				[1_000, 12],
				[600, 60],
				[250, 420],
				[3_000, 2],
			]) {
				const rate = flatToBalanceRate(flatRate, months);
				const flat = flatInstalment(principal, flatRate, months);
				const label = `${principal} sen, ${flatRate} bp, ${months} months`;
				expect(
					level(principal, rate - 0.5, months) - 0.5,
					label,
				).toBeLessThanOrEqual(flat);
				expect(
					level(principal, rate + 0.5, months) + 0.5,
					label,
				).toBeGreaterThanOrEqual(flat);
			}
	});

	it("at the bounds: one month is the flat rate itself; 0.01% to 30%, 1 to 420 months", () => {
		expect(flatToBalanceRate(FLAT_RATE_MIN, 1)).toBe(1);
		expect(flatToBalanceRate(FLAT_RATE_MAX, 1)).toBe(3_000);
		expect(flatToBalanceRate(FLAT_RATE_MIN, MONTHS_MAX)).toBe(2);
		expect(flatToBalanceRate(FLAT_RATE_MAX, MONTHS_MAX)).toBe(3_286);
		// On the balance is never below the flat rate, and a higher flat rate never comes to less.
		let last = 0;
		for (let bp = FLAT_RATE_MIN; bp <= FLAT_RATE_MAX; bp += 37) {
			const rate = flatToBalanceRate(bp, 84);
			expect(rate).toBeGreaterThanOrEqual(bp);
			expect(rate).toBeGreaterThanOrEqual(last);
			last = rate;
		}
	});

	it("checks a flat rate from 0.01% to 30%, and months from 1 to 420 (copy §5.3)", () => {
		expect(
			[null, 0, 1, 2.5, 3_000, 3_001, Number.NaN].map(flatRateProblem),
		).toEqual(["range", "range", null, "range", null, "range", "range"]);
		expect([MONTHS_MIN, MONTHS_MAX]).toEqual([1, 420]);
		expect(
			[null, 0, 1, 12.5, 420, 421, Number.POSITIVE_INFINITY].map(monthsProblem),
		).toEqual(["range", "range", null, "range", null, "range", "range"]);
	});

	it("never changes what a line counts: the monthly amount entered is the one counted", () => {
		const line = {
			kind: "car" as const,
			amount: 72_024,
			interest: "flat" as const,
			flatRate: 300,
			agreementMonths: 84,
			monthsLeft: 40,
			owed: 2_880_960,
		};
		expect(monthlyAmount(line)).toBe(72_024);
	});
});

// #223: lines with an end count down by the calendar from the month they were entered, and stop
// counting after their last month; lines with no end, and cards' statements, get a reminder.
describe("counting down and ending (#223)", () => {
	const loan = (
		monthsLeft: number,
		enteredIn: string,
		more: Partial<Line> = {},
	) => ({
		...line("car", 70_670),
		monthsLeft,
		enteredIn,
		...more,
	});
	const bnpl = (
		paymentsLeft: number,
		enteredIn: string,
		often: "monthly" | "fortnightly" = "monthly",
	): Line => ({
		...line("bnpl", 12_000),
		paymentsLeft,
		often,
		enteredIn,
	});

	it("count months by the calendar, across years, either way", () => {
		expect(monthsBetween("2026-12", "2026-12")).toBe(0);
		expect(monthsBetween("2026-12", "2027-01")).toBe(1);
		expect(monthsBetween("2026-01", "2027-12")).toBe(23);
		expect(monthsBetween("2027-01", "2026-12")).toBe(-1);
		expect(addMonths("2026-12", 1)).toBe("2027-01");
		expect(addMonths("2027-01", -1)).toBe("2026-12");
		expect(addMonths("2026-11", 14)).toBe("2028-01");
		expect(addMonths("2026-03", 0)).toBe("2026-03");
	});

	it("include the month entered: 3 months left in December end in February, and stop counting in March", () => {
		const entered = loan(3, "2026-12");
		expect(countdown(entered, "2026-12")).toEqual({
			lastMonth: "2027-02",
			left: 3,
			ended: false,
		});
		expect(countdown(entered, "2027-01")).toEqual({
			lastMonth: "2027-02",
			left: 2,
			ended: false,
		});
		// Exactly at the end: its last month still counts.
		expect(countdown(entered, "2027-02")).toEqual({
			lastMonth: "2027-02",
			left: 1,
			ended: false,
		});
		// One month past: it's ended, and nothing's left.
		expect(countdown(entered, "2027-03")).toEqual({
			lastMonth: "2027-02",
			left: 0,
			ended: true,
		});
		// Long past, it stays ended.
		expect(countdown(entered, "2031-07")).toMatchObject({
			left: 0,
			ended: true,
		});
	});

	it("end a single month left in the month entered", () => {
		expect(countdown(loan(1, "2026-12"), "2026-12")).toEqual({
			lastMonth: "2026-12",
			left: 1,
			ended: false,
		});
		expect(countdown(loan(1, "2026-12"), "2027-01")?.ended).toBe(true);
	});

	it("count the longest loan, 420 months, to its last month 35 years on", () => {
		const longest = loan(420, "2026-12");
		expect(countdown(longest, "2026-12")?.lastMonth).toBe("2061-11");
		expect(countdown(longest, "2061-11")).toMatchObject({
			left: 1,
			ended: false,
		});
		expect(countdown(longest, "2061-12")?.ended).toBe(true);
	});

	it("count down every loan kind with details, and no line without an end", () => {
		for (const kind of DETAIL_KINDS)
			expect(
				countdown({ ...line(kind, 10_000), monthsLeft: 2 }, "2026-12"),
			).toMatchObject({ lastMonth: "2027-01" });
		expect(countdown(line("car", 70_670), "2026-12")).toBeNull();
		expect(countdown(line("bnpl", 12_000), "2026-12")).toBeNull();
		// Months left on a kind without loan details count for nothing.
		expect(
			countdown({ ...line("rent", 90_000), monthsLeft: 2 }, "2026-12"),
		).toBeNull();
		expect(
			countdown({ ...line("card", 90_000), monthsLeft: 2 }, "2026-12"),
		).toBeNull();
	});

	it("never count up for a month before the one entered", () => {
		expect(countdown(loan(3, "2026-12"), "2026-10")).toEqual({
			lastMonth: "2027-02",
			left: 3,
			ended: false,
		});
	});

	it("count a monthly BNPL plan's payments down a month at a time", () => {
		const plan = bnpl(3, "2026-11");
		expect(countdown(plan, "2026-11")).toEqual({
			lastMonth: "2027-01",
			left: 3,
			ended: false,
		});
		expect(countdown(plan, "2026-12")?.left).toBe(2);
		expect(countdown(plan, "2027-01")?.left).toBe(1);
		expect(countdown(plan, "2027-02")).toEqual({
			lastMonth: "2027-01",
			left: 0,
			ended: true,
		});
	});

	it("count a plan paid every two weeks at 26 payments a year", () => {
		// 6 payments every two weeks: 12 weeks, in 3 calendar months.
		const plan = bnpl(6, "2026-12", "fortnightly");
		expect(countdown(plan, "2026-12")).toEqual({
			lastMonth: "2027-02",
			left: 6,
			ended: false,
		});
		// A month on: 26 ÷ 12 = 2.17 payments made, 2 whole ones.
		expect(countdown(plan, "2027-01")?.left).toBe(4);
		// Two months on: 4.33 made, so 2 left, in its last month.
		expect(countdown(plan, "2027-02")).toEqual({
			lastMonth: "2027-02",
			left: 2,
			ended: false,
		});
		expect(countdown(plan, "2027-03")?.ended).toBe(true);
		// One payment left ends in the month entered; 13 take 6 months, 26 a whole year.
		expect(
			countdown(bnpl(1, "2026-12", "fortnightly"), "2026-12")?.lastMonth,
		).toBe("2026-12");
		expect(
			countdown(bnpl(13, "2026-12", "fortnightly"), "2026-12")?.lastMonth,
		).toBe("2027-05");
		expect(
			countdown(bnpl(26, "2026-12", "fortnightly"), "2026-12")?.lastMonth,
		).toBe("2027-11");
	});

	it("never show a plan with none left before it's ended, for every count and month", () => {
		for (const often of ["monthly", "fortnightly"] as const)
			for (let left = 1; left <= 60; left++)
				for (let since = 0; since <= 40; since++) {
					const now = countdown(
						bnpl(left, "2026-12", often),
						addMonths("2026-12", since),
					);
					expect(now?.ended).toBe((now?.left ?? 0) === 0);
				}
	});

	it("keep a line's last month when it's saved again in any month, however often (CR223-1)", () => {
		// Saving dates a line to the month with what `lineAsOf` shows left. Re-saved once in any
		// month, or every month in turn, it must end in the same month as entered.
		const lines = [
			...(["monthly", "fortnightly"] as const).flatMap((often) =>
				Array.from({ length: 60 }, (_, i) => bnpl(i + 1, "2026-12", often)),
			),
			...Array.from({ length: 420 }, (_, i) => loan(i + 1, "2026-12")),
		];
		// 4 years of months, more than 3, from the month entered.
		const months = Array.from({ length: 48 }, (_, k) =>
			addMonths("2026-12", k),
		);
		let checked = 0;
		for (const saved of lines) {
			const last = countdown(saved, "2026-12")?.lastMonth;
			let chained = saved;
			for (const month of months) {
				const now = countdown(saved, month);
				if (now?.ended) break;
				// Saved once, now, from the line as entered.
				const once = { ...lineAsOf(saved, month), enteredIn: month };
				// Saved now after being saved every month before.
				chained = { ...lineAsOf(chained, month), enteredIn: month };
				if (countdown(once, month)?.lastMonth !== last)
					throw new Error(`${JSON.stringify(saved)} saved in ${month}`);
				if (countdown(chained, month)?.lastMonth !== last)
					throw new Error(`${JSON.stringify(saved)} saved to ${month}`);
				checked++;
			}
		}
		// Every count of both plans and every loan was checked in at least its first month.
		expect(checked).toBeGreaterThan(lines.length);
	});

	it("leave an ended line out of every total, and keep it in its list", () => {
		const ended = loan(2, "2026-10");
		const counting = { ...line("rent", 90_000), enteredIn: "2026-12" };
		const result = commitments([ended, counting], 400_000, null, "2026-12");
		expect(result.groups.loans).toEqual([
			{
				line: ended,
				monthly: 70_670,
				countdown: { lastMonth: "2026-11", left: 0, ended: true },
				ended: true,
				reminder: null,
			},
		]);
		expect(result.totals).toEqual({ loans: 0, payments: 90_000 });
		expect(result.total).toBe(90_000);
		expect(result.leftAfter?.amounts.left).toBe(310_000);
		// No loans and credit left counting: no DSR or NDI to show.
		expect(result.measures?.dsr).toBeNull();
		// A month before, in its last month, it counts.
		const before = commitments([ended, counting], 400_000, null, "2026-11");
		expect(before.totals.loans).toBe(70_670);
		expect(before.measures?.dsr?.basisPoints).toBe(1767);
	});

	it("count every line, as entered, when no month is given", () => {
		const result = commitments([loan(2, "2020-01")]);
		expect(result.totals.loans).toBe(70_670);
		expect(result.groups.loans[0]).toMatchObject({
			countdown: null,
			ended: false,
			reminder: null,
		});
	});

	it("bring a line to the month for its form, without changing the saved one", () => {
		const saved = loan(3, "2026-12", { owed: 1_000_000 });
		const copy = structuredClone(saved);
		expect(lineAsOf(saved, "2027-01")).toEqual({ ...saved, monthsLeft: 2 });
		// Ended: months left are asked again ("Still paying"); the other details stay.
		const ended = lineAsOf(saved, "2027-03");
		expect(ended).toEqual({ ...saved, monthsLeft: undefined });
		expect("monthsLeft" in ended).toBe(false);
		expect(saved).toEqual(copy);
		const plan = bnpl(6, "2026-12", "fortnightly");
		expect(lineAsOf(plan, "2027-01")).toEqual({ ...plan, paymentsLeft: 4 });
		expect("paymentsLeft" in lineAsOf(plan, "2027-03")).toBe(false);
		// No end: as it is.
		const rent = line("rent", 90_000);
		expect(lineAsOf(rent, "2030-01")).toBe(rent);
	});

	it("check on a line with no end from 6 months after it was entered, not before", () => {
		const rent = { ...line("rent", 90_000), enteredIn: "2026-06" };
		expect(STILL_SAME_MONTHS).toBe(6);
		expect(reminder(rent, "2026-11")).toBeNull();
		expect(reminder(rent, "2026-12")).toEqual({
			kind: "stillSame",
			enteredIn: "2026-06",
		});
		expect(reminder(rent, "2028-01")?.kind).toBe("stillSame");
		// Across the year: entered in September, checked on from March.
		const car = { ...line("car", 70_670), enteredIn: "2026-09" };
		expect(reminder(car, "2027-02")).toBeNull();
		expect(reminder(car, "2027-03")?.kind).toBe("stillSame");
	});

	it("never check on a line with an end, which counts down instead, ended or not", () => {
		expect(reminder(loan(60, "2026-01"), "2026-12")).toBeNull();
		expect(reminder(loan(2, "2026-01"), "2026-12")).toBeNull();
		expect(reminder(bnpl(3, "2026-01"), "2026-12")).toBeNull();
	});

	it("flag a card's statement from 2 months old, in place of the 6-month check", () => {
		expect(STATEMENT_OLD_MONTHS).toBe(2);
		const card = (statement: string, enteredIn = "2026-12"): Line => ({
			...line("card", 300_000),
			statement,
			enteredIn,
		});
		expect(reminder(card("2026-12"), "2026-12")).toBeNull();
		expect(reminder(card("2026-11"), "2026-12")).toBeNull();
		expect(reminder(card("2026-10"), "2026-12")).toEqual({
			kind: "statement",
			statement: "2026-10",
		});
		// Across the year.
		expect(reminder(card("2026-12"), "2027-01")).toBeNull();
		expect(reminder(card("2026-12"), "2027-02")?.kind).toBe("statement");
		// Entered long ago with a recent statement: no 6-month check.
		expect(reminder(card("2026-11", "2026-01"), "2026-12")).toBeNull();
		// A card saved before #221 has no statement month: the 6-month check, as any line.
		expect(
			reminder({ ...line("card", 300_000), enteredIn: "2026-06" }, "2026-12"),
		).toEqual({ kind: "stillSame", enteredIn: "2026-06" });
	});

	it("give each counted line its reminder", () => {
		const rent = { ...line("rent", 90_000), enteredIn: "2026-01" };
		const result = commitments([rent], null, null, "2026-12");
		expect(result.groups.payments[0].reminder).toEqual({
			kind: "stillSame",
			enteredIn: "2026-01",
		});
		// A reminder never changes what's counted.
		expect(result.totals.payments).toBe(90_000);
	});
});

// #226: where each kind of loan stands with CCRIS, set by its kind alone, and the person's own
// lines grouped by it. Nothing here reads, or could read, the person's own report.
describe("CCRIS by kind of loan (#226)", () => {
	it("tags every loan and credit kind, and no other monthly payment", () => {
		expect(CCRIS_TAG_OF).toEqual({
			house: "shows",
			car: "shows",
			personal: "shows",
			card: "shows",
			bnpl: "mayNot",
			ptptn: "shows",
			otherLoan: "depends",
			rent: null,
			insurance: null,
			otherPayment: null,
		});
		for (const kind of KINDS)
			expect(CCRIS_TAG_OF[kind] === null).toBe(GROUP_OF[kind] === "payments");
		expect(CCRIS_GROUPS).toEqual([...CCRIS_TAGS, "notPart"]);
	});

	it("groups by the kind alone: who lends, the contract or a name never moves a line", () => {
		const other = (more: Partial<Line>) => ({
			...line("otherLoan", 10_000),
			...more,
		});
		const counted = commitments(
			[
				other({ lender: "family" }),
				other({ lender: "cooperative" }),
				other({ lender: "moneylender", contract: "islamic", name: "Pak Mat" }),
				{ ...line("bnpl", 5_000), often: "fortnightly" as const },
				{
					...line("personal", 30_000),
					lender: undefined,
					contract: "conventional" as const,
				},
			],
			null,
			null,
			"2026-12",
		);
		const { groups } = ccrisKinds([
			...counted.groups.loans,
			...counted.groups.payments,
		]);
		expect(groups.depends.map(({ lender }) => lender)).toEqual([
			"family",
			"cooperative",
			"moneylender",
		]);
		expect(groups.mayNot.map(({ kind }) => kind)).toEqual(["bnpl"]);
		expect(groups.shows.map(({ kind }) => kind)).toEqual(["personal"]);
	});

	it("counts the kinds that show of every loan and credit line, with other payments apart", () => {
		const lines = [
			line("car", 70_670, "Myvi"),
			line("ptptn", 17_813),
			line("card", 15_000),
			line("bnpl", 12_000),
			line("rent", 90_000),
			line("insurance", 10_000),
		];
		const counted = commitments(lines, null, null, "2026-12");
		const kinds = ccrisKinds([
			...counted.groups.loans,
			...counted.groups.payments,
		]);
		expect(kinds.kinds).toBe(3);
		expect(kinds.loans).toBe(4);
		expect(kinds.groups.shows.map(({ name, kind }) => name || kind)).toEqual([
			"Myvi",
			"ptptn",
			"card",
		]);
		expect(kinds.groups.notPart.map(({ kind }) => kind)).toEqual([
			"rent",
			"insurance",
		]);
	});

	it("leaves an ended line out, as the totals do (#223)", () => {
		const ended = {
			...line("car", 70_670),
			monthsLeft: 1,
			enteredIn: "2026-10",
		};
		const counted = commitments(
			[ended, line("house", 150_000)],
			null,
			null,
			"2026-12",
		);
		expect(counted.groups.loans[0].ended).toBe(true);
		const kinds = ccrisKinds(counted.groups.loans);
		expect(kinds).toMatchObject({ kinds: 1, loans: 1 });
		expect(kinds.groups.shows.map(({ kind }) => kind)).toEqual(["house"]);
	});

	it("counts nothing with no lines", () => {
		expect(ccrisKinds([])).toEqual({
			kinds: 0,
			loans: 0,
			groups: { shows: [], mayNot: [], depends: [], notPart: [] },
		});
	});

	it("keeps the guarantor answer to yes or no", () => {
		expect(GUARANTOR_ANSWERS).toEqual(["yes", "no"]);
		expect(["yes", "no"].every(isGuarantor)).toBe(true);
		for (const other of ["Yes", "", true, false, 1, null, undefined, {}])
			expect(isGuarantor(other)).toBe(false);
	});
});
