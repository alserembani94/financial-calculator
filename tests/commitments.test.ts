// Seam 1 of Commitments (spec #205 "Testing Decisions"; #218): what a caller of the pure module
// gets back for simple lines. Worked examples, to the sen.
// What's left, DSR and NDI are in commitments.measures.test.ts; interest, end dates and CCRIS in
// commitments.loans.test.ts.

import { describe, expect, it } from "vitest";
import {
	addMonths,
	amountProblem,
	cardMinimum,
	commitments,
	dueMonths,
	eachZakat,
	fortnightlyMonthly,
	fortnightlyToMonthly,
	GROUP_OF,
	isPurpose,
	KINDS,
	kindsIn,
	LINK_KEY,
	type Line,
	monthlyAmount,
	nextDue,
	OFTEN_CHOICES,
	oftenFits,
	PAYMENTS_LEFT_MAX,
	PAYMENTS_LEFT_MIN,
	PURPOSES,
	paymentsLeftProblem,
	previousMonths,
	yearAmount,
	ZAKAT_KINDS,
	zakatDue,
	zakatInYear,
} from "../src/commitments";
import { line } from "./commitments-setup";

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

	it("is asked for BNPL, monthly or every two weeks, and insurance and other payments, every month, 3 months, 6 months or year (#637)", () => {
		expect(OFTEN_CHOICES).toEqual({
			bnpl: ["monthly", "fortnightly"],
			insurance: ["monthly", "quarterly", "halfYearly", "yearly"],
			otherPayment: ["monthly", "quarterly", "halfYearly", "yearly"],
		});
		// Monthly fits every kind; the rest only where they're offered.
		expect(KINDS.every((kind) => oftenFits(kind, "monthly"))).toBe(true);
		expect(oftenFits("bnpl", "fortnightly")).toBe(true);
		expect(oftenFits("bnpl", "yearly")).toBe(false);
		expect(oftenFits("insurance", "fortnightly")).toBe(false);
		expect(oftenFits("rent", "yearly")).toBe(false);
		expect(oftenFits("rent", "halfYearly")).toBe(false);
		expect(oftenFits("bnpl", "quarterly")).toBe(false);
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
		expect(monthlyAmount(often("insurance", 120_000, "yearly"))).toBe(10_000);
		expect(monthlyAmount(often("otherPayment", 120_000, "yearly"))).toBe(
			10_000,
		);
		const month = (amount: number) =>
			monthlyAmount(often("insurance", amount, "yearly"));
		// RM 1,000.00 a year is RM 83.333…; RM 1,000.06 is RM 83.338…, so RM 83.34.
		expect(month(100_000)).toBe(8_333);
		expect(month(100_006)).toBe(8_334);
		expect(month(100_002)).toBe(8_334);
		expect(month(100_001)).toBe(8_333);
		// 6 sen a year is half a sen a month: up to 1. 5 sen is under half: 0.
		expect(month(6)).toBe(1);
		expect(month(5)).toBe(0);
		expect(monthlyAmount(often("insurance", 120_000, "monthly"))).toBe(120_000);
	});

	it.each([
		// RM 450.00 every 3 months is RM 150.00 a month; 100 sen is 33.33…; 101 is 33.67, up.
		["quarterly", 45_000, 15_000],
		["quarterly", 100, 33],
		["quarterly", 101, 34],
		// RM 300.00 every 6 months is RM 50.00 a month; 3 sen is half a sen, up; 2 sen is under.
		["halfYearly", 30_000, 5_000],
		["halfYearly", 3, 1],
		["halfYearly", 2, 0],
		["halfYearly", 100_000_000, 16_666_667],
	] as const)(
		"counts a %s payment of %i sen as %i sen a month (#637)",
		(every, amount, month) => {
			expect(monthlyAmount(often("insurance", amount, every))).toBe(month);
		},
	);

	it("comes to its amount times the payments in a year, never the month's share × 12 (#637)", () => {
		const year = (every: Line["often"]) =>
			yearAmount({ amount: 10_000, often: every });
		expect(year(undefined)).toBe(120_000);
		expect(year("monthly")).toBe(120_000);
		// The share is RM 33.33, which × 12 would be RM 399.96.
		expect(year("quarterly")).toBe(40_000);
		expect(year("halfYearly")).toBe(20_000);
		expect(year("yearly")).toBe(10_000);
		expect(year("fortnightly")).toBe(260_000);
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

describe("the next month a payment is due (#638)", () => {
	const due = (every: Line["often"], month: string) =>
		nextDue({ often: every, nextDue: "2027-02" }, month);

	it.each([
		// Before the month picked, in it, and the month after it.
		["quarterly", "2026-12", "2027-02"],
		["quarterly", "2027-02", "2027-02"],
		["quarterly", "2027-03", "2027-05"],
		["halfYearly", "2026-09", "2027-02"],
		["halfYearly", "2027-03", "2027-08"],
		["halfYearly", "2027-08", "2027-08"],
		["yearly", "2027-02", "2027-02"],
		["yearly", "2027-03", "2028-02"],
		// Across a year's end, and several rounds on.
		["quarterly", "2027-12", "2028-02"],
		["halfYearly", "2029-09", "2030-02"],
		["yearly", "2031-01", "2031-02"],
	] as const)(
		"%s, picked as February 2027, seen in %s: %s",
		(every, month, next) => {
			expect(due(every, month)).toBe(next);
		},
	);

	it("is the same round for round whichever of its months was saved", () => {
		for (const every of ["quarterly", "halfYearly", "yearly"] as const) {
			const months = dueMonths(every, "2026-11");
			for (const saved of months)
				expect(nextDue({ often: every, nextDue: saved }, "2026-11")).toBe(
					saved,
				);
			// Further on than one round, as when the clock goes back a month: still the one picked.
			const later = addMonths("2026-11", months.length);
			expect(nextDue({ often: every, nextDue: later }, "2026-11")).toBe(later);
		}
	});

	it("is none without one, or on a payment made every month or two weeks", () => {
		expect(nextDue({ often: "yearly" }, "2027-02")).toBeNull();
		expect(due("monthly", "2027-02")).toBeNull();
		expect(due("fortnightly", "2027-02")).toBeNull();
		expect(due(undefined, "2027-02")).toBeNull();
	});

	it("offers this month and the rest of one round", () => {
		expect(dueMonths("quarterly", "2026-12")).toEqual([
			"2026-12",
			"2027-01",
			"2027-02",
		]);
		expect(dueMonths("halfYearly", "2026-12")).toHaveLength(6);
		expect(dueMonths("yearly", "2026-12").at(-1)).toBe("2027-11");
		expect(dueMonths("monthly", "2026-12")).toEqual([]);
	});

	it("changes no total", () => {
		const insurance: Line = {
			...line("insurance", 120_000),
			often: "yearly",
			nextDue: "2026-12",
		};
		const { totals } = commitments([insurance], null, null, "2026-12");
		expect(totals.payments).toBe(10_000);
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
		expect(result.zakat?.counted).toBe(7_500);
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
		expect(eachZakat([], 0)).toEqual([]);
		const under = commitments([line("rent", 90_000)], 426_820, 0);
		expect(under.zakat).toBeNull();
		expect(under.totals.payments).toBe(90_000);
	});

	it("doesn't count Salary's zakat when a line is zakat paid directly: never twice", () => {
		const direct = {
			...line("otherPayment", 10_000),
			purpose: "zakat" as const,
		};
		expect(eachZakat([direct], 7_500)).toEqual([
			{ line: direct, paid: null, monthly: 10_000 },
		]);
		const result = commitments([direct], 426_820, 7_500);
		expect(result.zakat?.counted).toBe(10_000);
		expect(result.totals.payments).toBe(10_000);
		// Another purpose leaves it counted.
		const family = {
			...line("otherPayment", 10_000),
			purpose: "family" as const,
		};
		expect(commitments([family], 426_820, 7_500).totals.payments).toBe(17_500);
	});

	it("counts Salary's beside every kind but zakat pendapatan, and the same kind each time (#651)", () => {
		const of = (zakatKind: Line["zakatKind"]): Line => ({
			...line("otherPayment", 10_000),
			purpose: "zakat",
			zakatKind,
		});
		const counted = (...kinds: Line["zakatKind"][]) =>
			commitments(kinds.map(of), 426_820, 7_500).zakat?.counted;
		for (const kind of ZAKAT_KINDS)
			expect([kind, counted(kind)]).toEqual([
				kind,
				kind === "pendapatan" ? 10_000 : 17_500,
			]);
		expect(counted("fitrah", "fitrah")).toBe(27_500);
		expect(counted("fitrah", "pendapatan")).toBe(20_000);
		// No kind yet, beside one that has: Salary's still stays out (#632).
		expect(counted("fitrah", undefined)).toBe(20_000);
	});

	// The examples on #633: single, RM7,000 a month in 2026, so PCB is RM324.20 a month and Salary's
	// zakat RM130.75, with savings zakat of RM1,200 a year, RM100 a month.
	it.each([
		["employer, and the person", "payroll", "self", 10_000, 13_075],
		["employer, both", "payroll", "payroll", 0, 23_075],
		["the person, both", "self", "self", 23_075, 0],
		["not answered, and the person", null, "self", 23_075, 0],
	] as const)(
		"counts only the zakat PCB doesn't cover (#654): %s",
		(_, salary, savings, counted, covered) => {
			const lines: Line[] = [
				{
					...line("otherPayment", 120_000),
					purpose: "zakat",
					zakatKind: "savings",
					often: "yearly",
					zakatPaid: savings,
				},
			];
			const result = commitments(lines, 581_950, 13_075, null, salary, 32_420);
			expect(result.zakat).toMatchObject({ counted, covered });
			expect(result.totals.payments).toBe(counted);
			expect(result.leftAfter?.amounts.left).toBe(581_950 - counted);
		},
	);

	it("adds up every kind through the employer before PCB covers them, once; without a salary it all counts (#654)", () => {
		const gold: Line = {
			...line("otherPayment", 15_000),
			purpose: "zakat",
			zakatKind: "gold",
			zakatPaid: "payroll",
		};
		const of = (pcb: number | null) =>
			commitments([gold], null, 10_850, null, "payroll", pcb).zakat;
		// RM108.50 + RM150.00 is RM258.50; PCB covers RM207.50 of it.
		expect(of(20_750)).toMatchObject({ counted: 5_100, covered: 20_750 });
		expect(of(0)).toMatchObject({ counted: 25_850, covered: 0 });
		expect(of(null)).toMatchObject({ counted: 25_850, covered: 0 });
	});

	it("gives each zakat its months of a year, which add up to what's paid (#650)", () => {
		const zakat = (amount: number, often?: Line["often"]): Line => ({
			...line("otherPayment", amount),
			purpose: "zakat",
			...(often && { often }),
		});
		const [salaries] = zakatInYear(
			eachZakat([], 8_848, { paid: "self", often: "yearly" }, 106_170),
			2026,
		);
		// Salary's, once a year (#657): its own yearly figure, not 12 of the month's RM88.48.
		expect(salaries).toMatchObject({
			paid: "self",
			monthly: 8_848,
			year: 106_170,
		});
		const [monthly, yearly, tiny] = zakatInYear(
			eachZakat(
				[zakat(12_000), zakat(100_000, "yearly"), zakat(5, "yearly")],
				7_500,
			),
			2026,
		);
		expect(monthly).toMatchObject({ monthly: 12_000, year: 144_000 });
		// RM1,000 a year: RM83.33 a month, and RM83.37 in December.
		expect(yearly.byMonth).toEqual([...Array(11).fill(8_333), 8_337]);
		expect(yearly.year).toBe(100_000);
		// Five sen a year is nothing a month, and still five sen for the year.
		expect(tiny).toMatchObject({ monthly: 0, year: 5 });
		// Salary's, with no line: the same every month.
		const [salary] = zakatInYear(eachZakat([], 10_088), 2026);
		expect(salary).toMatchObject({ line: null, year: 121_056 });
	});

	it("has none with the option off", () => {
		expect(eachZakat([], null)).toEqual([]);
		expect(commitments([line("rent", 90_000)], 426_820).zakat).toBeNull();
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

describe("the zakat due next (#657)", () => {
	const zakat = (id: number, often: Line["often"], nextDue?: string): Line => ({
		...line("otherPayment", 120_000),
		id,
		purpose: "zakat",
		zakatKind: "savings",
		often,
		nextDue,
	});
	const due = (
		lines: Line[],
		salaryPaid: Parameters<typeof eachZakat>[2] = null,
	) =>
		zakatDue(eachZakat(lines, 8_848, salaryPaid, 106_170), "2026-12").map(
			(each) => [each.line?.id ?? "salary", each.amount, each.due],
		);

	it("is the earliest, in full, past a year's end, and each one due in that month", () => {
		expect(
			due([
				zakat(1, "yearly", "2027-02"),
				zakat(2, "yearly", "2027-10"),
				// Gone by in September, so its next is three months on.
				zakat(3, "quarterly", "2026-10"),
			]),
		).toEqual([[3, 120_000, "2027-01"]]);
		expect(
			due([zakat(1, "yearly", "2026-12"), zakat(2, "halfYearly", "2026-06")]),
		).toEqual([
			[1, 120_000, "2026-12"],
			[2, 120_000, "2026-12"],
		]);
	});

	it("is none for one paid every month, or with no month said", () => {
		expect(due([zakat(1, "monthly", "2026-12"), zakat(2, "yearly")])).toEqual(
			[],
		);
		expect(due([], { paid: "self", often: "yearly" })).toEqual([]);
	});

	it("includes Salary's, once a year: what's paid is its yearly figure", () => {
		expect(
			due([zakat(1, "yearly", "2027-06")], {
				paid: "self",
				often: "yearly",
				nextDue: "2025-03",
			}),
		).toEqual([["salary", 106_170, "2027-03"]]);
	});
});
