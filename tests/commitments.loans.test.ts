// Loans on Commitments (#222, #223, #226): how interest is charged, the flat-rate conversion,
// counting down to the last payment, and what CCRIS shows for each kind.

import { describe, expect, it } from "vitest";
import {
	addMonths,
	CCRIS_GROUPS,
	CCRIS_TAG_OF,
	CCRIS_TAGS,
	CONTRACTS,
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
	GROUP_OF,
	GUARANTOR_ANSWERS,
	INTEREST_KINDS,
	INTEREST_METHODS,
	isContract,
	isGuarantor,
	isInterest,
	isLender,
	KINDS,
	LENDERS,
	type Line,
	lineAsOf,
	MONTHS_MAX,
	MONTHS_MIN,
	monthlyAmount,
	monthsBetween,
	monthsProblem,
	reminder,
	STATEMENT_OLD_MONTHS,
	STILL_SAME_MONTHS,
} from "../src/commitments";
import { line } from "./commitments-setup";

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
				due: null,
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
			due: null,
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
