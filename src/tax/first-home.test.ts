// A first home's loan interest (#331, spec #305 stories 48-54, decided on #292 and #296): the
// estimate against a hand-worked amortisation, the price bands' limits (above RM750,000 counts
// nothing), the statement's figure over the estimate, the row with neither, and what it does to the
// married example's refund (RM1,007.00, ./lines.test.ts), worked by hand.

import { describe, expect, it } from "vitest";
import type { Line } from "#/commitments";
import { fromSalary, workOut } from "./calculate";
import {
	estimateFor,
	figuresShort,
	monthlyRate,
	yearInterest,
} from "./first-home";
import type { HousePrice } from "./ids";
import { askedLines, choicesFor, commitmentSources } from "./lines";
import {
	emptyRecord,
	type TaxRecord,
	withAnswer,
	withStatement,
} from "./storage";

describe("the estimate (#292.2)", () => {
	// RM400,000 owed, RM2,000 a month, 300 months (25 years) left.
	const P = 40_000_000;
	const M = 200_000;
	const n = 300;

	it("solves the monthly rate from the amount owed, instalment and months left", () => {
		const i = monthlyRate(P, M, n);
		expect(i).not.toBeNull();
		// The annuity at that rate is the instalment, to a thousandth of a sen.
		const instalment = (P * (i as number)) / (1 - (1 + (i as number)) ** -n);
		expect(instalment).toBeCloseTo(M, 3);
		// About 3.49% a year (0.2907% a month).
		expect((i as number) * 12 * 100).toBeCloseTo(3.4884, 3);
	});

	it("matches a hand-worked amortisation of the first 12 months: RM13,791.28", () => {
		const i = monthlyRate(P, M, n) as number;
		// By hand, month by month: interest on the balance, the rest of the instalment off it.
		// Month 1: RM400,000.00 × 0.29070% = RM1,162.79 of interest, RM837.21 off the balance.
		expect(P * i).toBeCloseTo(116_278.97, 1);
		let balance = P;
		let sum = 0;
		for (let month = 1; month <= 12; month++) {
			const interest = balance * i;
			sum += interest;
			balance -= M - interest;
		}
		// The same from the closed form: 12 instalments less what came off the balance, where the
		// balance after 12 months is P(1+i)^12 − M((1+i)^12 − 1)/i.
		const g = (1 + i) ** 12;
		const after = P * g - (M * (g - 1)) / i;
		expect(12 * M - (P - after)).toBeCloseTo(sum, 4);
		expect(yearInterest(P, M, n)).toBe(Math.round(sum));
		expect(yearInterest(P, M, n)).toBe(1_379_128);
	});

	it("counts only the months left when fewer than 12: every instalment less what was owed", () => {
		// RM10,000 owed, RM2,000 a month for 6 months: RM12,000 paid, RM2,000 of it interest.
		expect(yearInterest(1_000_000, 200_000, 6)).toBe(200_000);
	});

	it("gives none when no rate above 0 fits: instalments that only cover, or don't cover, what's owed", () => {
		expect(monthlyRate(P, 100_000, 300)).toBeNull();
		expect(yearInterest(P, 100_000, 300)).toBeNull();
		// 0%: RM400,000 over 200 months of RM2,000.
		expect(yearInterest(P, M, 200)).toBeNull();
		expect(yearInterest(0, M, n)).toBeNull();
		expect(yearInterest(P, 0, n)).toBeNull();
		expect(yearInterest(P, M, 0)).toBeNull();
	});

	it("stays steady at the edges: the largest loan, a rate near 0, one month left", () => {
		// RM10,000,000 owed, RM1,000,000 a month, 420 months: about 10% a month.
		const big = yearInterest(1_000_000_000, 100_000_000, 420);
		expect(big).not.toBeNull();
		expect(big as number).toBeGreaterThan(0);
		// Nearly every sen of a year's instalments is interest at that rate.
		expect(big as number).toBeLessThanOrEqual(12 * 100_000_000);
		expect(big as number).toBeGreaterThan(11 * 100_000_000);
		// RM1 more than what's owed over the loan: a tiny rate, and a little interest.
		const tiny = yearInterest(29_999_900, 100_000, 300);
		expect(tiny as number).toBeGreaterThan(0);
		expect(tiny as number).toBeLessThan(100);
		// One month left: the one instalment less what's owed.
		expect(yearInterest(100_000, 100_500, 1)).toBe(500);
	});

	it("comes from a house loan line's details, as entered; none without amount owed or months left", () => {
		const house = {
			kind: "house" as const,
			amount: M,
			owed: P,
			monthsLeft: n,
		};
		expect(estimateFor(house)).toBe(1_379_128);
		expect(estimateFor({ ...house, owed: undefined })).toBeNull();
		expect(estimateFor({ ...house, monthsLeft: undefined })).toBeNull();
	});
});

const line = (part: Partial<Line> & Pick<Line, "id" | "kind">): Line => ({
	amount: 10_000,
	name: "",
	enteredIn: "2026-12",
	...part,
});

const HOUSE = line({
	id: 1,
	kind: "house",
	name: "Rumah Kajang",
	amount: 200_000,
	owed: 40_000_000,
	monthsLeft: 300,
});
/** The house loan without its details on Commitments. */
const BARE = line({
	id: 1,
	kind: "house",
	name: "Rumah Kajang",
	amount: 200_000,
});

const firstHome = (
	price?: HousePrice,
	record: TaxRecord = emptyRecord(),
	of: Line = HOUSE,
) => withAnswer(record, of, "firstHomeLoanInterest", undefined, price);

describe("why there's no estimate (#437)", () => {
	const LINE = {
		kind: "house" as const,
		amount: 200_000,
		owed: 42_000_000,
		monthsLeft: 12,
	};

	it("the figures, when the monthly amount for every month left is no more than the amount owed", () => {
		expect(figuresShort(LINE)).toEqual({
			monthly: 200_000,
			months: 12,
			owed: 42_000_000,
		});
		expect(estimateFor(LINE)).toBeNull();
		// Exactly paid off: no rate above 0, so no estimate either.
		expect(figuresShort({ ...LINE, owed: 2_400_000 })).not.toBeNull();
		expect(estimateFor({ ...LINE, owed: 2_400_000 })).toBeNull();
	});

	it("none when there's an estimate: a sen less owed", () => {
		expect(figuresShort({ ...LINE, owed: 2_399_999 })).toBeNull();
		expect(estimateFor({ ...LINE, owed: 2_399_999 })).not.toBeNull();
	});

	it("none without the amount owed or months left: that's another reason", () => {
		expect(figuresShort({ ...LINE, owed: undefined })).toBeNull();
		expect(figuresShort({ ...LINE, monthsLeft: undefined })).toBeNull();
	});

	it("none when a figure isn't a positive number: that's not figures falling short (CR437-4)", () => {
		expect(figuresShort({ ...LINE, owed: 0 })).toBeNull();
		expect(figuresShort({ ...LINE, amount: 0 })).toBeNull();
		expect(figuresShort({ ...LINE, amount: 0, owed: 0 })).toBeNull();
		expect(figuresShort({ ...LINE, monthsLeft: 0 })).toBeNull();
	});

	it.each([
		[42_000_000, 12],
		[2_400_000, 12],
		[2_399_999, 12],
		[2_400_001, 12],
		[40_000_000, 300],
		[1, 1],
	])(
		"owed %j over %j months: short exactly when there's no rate (CR437-4)",
		(owed, monthsLeft) => {
			const line = { ...LINE, owed, monthsLeft };
			expect(figuresShort(line) !== null).toBe(
				monthlyRate(owed, LINE.amount, monthsLeft) === null,
			);
		},
	);

	it("counts a month as Commitments does: a yearly payment's twelfth", () => {
		expect(
			figuresShort({
				...LINE,
				often: "yearly",
				amount: 2_400_000,
				owed: 2_400_000,
			}),
		).toEqual({ monthly: 200_000, months: 12, owed: 2_400_000 });
	});
});

describe("a house loan's row (#331)", () => {
	it("offers a first home's loan interest, then Doesn't count", () => {
		expect(choicesFor("house", 2026).map((c) => c.key)).toEqual([
			"firstHomeLoanInterest",
			"none",
		]);
		expect(choicesFor("house", 2025).map((c) => c.key)).toEqual([
			"firstHomeLoanInterest",
			"none",
		]);
	});

	it("unanswered, or Doesn't count: nothing counts", () => {
		for (const record of [
			emptyRecord(),
			withAnswer(emptyRecord(), HOUSE, "none"),
		]) {
			const asked = askedLines(record, 2026, [HOUSE]);
			expect(asked).toHaveLength(1);
			expect(commitmentSources(asked)).toEqual([]);
		}
	});

	it("with no price band yet: the estimate is there, and nothing counts", () => {
		const [each] = askedLines(firstHome(), 2026, [HOUSE]);
		expect(each?.house).toEqual({
			price: null,
			cap: null,
			statement: null,
			estimate: 1_379_128,
			from: "estimate",
		});
		expect(commitmentSources(askedLines(firstHome(), 2026, [HOUSE]))).toEqual(
			[],
		);
	});

	it("up to RM500,000: the estimate counts, limited to RM7,000, marked as an estimate", () => {
		const sources = commitmentSources(
			askedLines(firstHome("low"), 2026, [HOUSE]),
		);
		expect(sources).toEqual([
			{
				id: 1,
				relief: "firstHomeLoanInterest",
				amount: 1_379_128,
				name: "Rumah Kajang",
				cap: 700_000,
				estimate: true,
				line: HOUSE,
			},
		]);
	});

	it("RM500,001 to RM750,000: limited to RM5,000", () => {
		const [source] = commitmentSources(
			askedLines(firstHome("mid"), 2026, [HOUSE]),
		);
		expect(source?.cap).toBe(500_000);
	});

	it("above RM750,000: nothing counts", () => {
		const asked = askedLines(firstHome("high"), 2026, [HOUSE]);
		expect(asked[0]?.house?.cap).toBeNull();
		expect(commitmentSources(asked)).toEqual([]);
	});

	it("the statement's figure counts in place of the estimate, for its year only", () => {
		const record = withStatement(firstHome("low"), 2026, HOUSE, 400_000);
		const [in2026] = askedLines(record, 2026, [HOUSE]);
		expect(in2026?.house?.from).toBe("statement");
		expect(in2026?.figure).toBe(400_000);
		const [source] = commitmentSources([in2026 as never]);
		expect(source?.amount).toBe(400_000);
		expect(source?.estimate).toBeUndefined();
		// 2025 has no statement: the estimate, while 2025 is this year.
		const [in2025] = askedLines(record, 2025, [HOUSE]);
		expect(in2025?.house?.from).toBe("estimate");
	});

	it("a year before this one has no estimate: only the statement's figure counts (CR331-1)", () => {
		const record = firstHome("low");
		const [earlier] = askedLines(record, 2025, [HOUSE], true);
		expect(earlier?.house).toMatchObject({ estimate: null, from: null });
		expect(earlier?.figure).toBe(0);
		expect(commitmentSources([earlier as never])).toEqual([]);
		const typed = withStatement(record, 2025, HOUSE, 300_000);
		const [fromStatement] = askedLines(typed, 2025, [HOUSE], true);
		expect(fromStatement?.house?.from).toBe("statement");
		expect(commitmentSources([fromStatement as never])[0]?.amount).toBe(
			300_000,
		);
	});

	it("with neither the statement nor the details: it says what's needed, and nothing counts", () => {
		const asked = askedLines(firstHome("low", emptyRecord(), BARE), 2026, [
			BARE,
		]);
		expect(asked[0]?.house).toMatchObject({
			estimate: null,
			statement: null,
			from: null,
		});
		expect(commitmentSources(asked)).toEqual([]);
		// The statement's figure alone is enough.
		const typed = withStatement(
			firstHome("low", emptyRecord(), BARE),
			2026,
			BARE,
			300_000,
		);
		expect(commitmentSources(askedLines(typed, 2026, [BARE]))[0]?.amount).toBe(
			300_000,
		);
	});
});

describe("the married example with a first home (#331): worked by hand", () => {
	// Married, spouse working, 1 child, RM6,000 a month, 32, for 2026, TP1 No, with only the house
	// loan: reliefs self 9,000 + child 2,000 + EPF 4,000 + SOCSO and EIS 350 = RM15,350, so
	// chargeable RM56,650, in the 11% band above RM50,000.
	const from = fromSalary(
		{
			salary: 600_000,
			otherPay: [],
			age: 32,
			status: "married-spouse-working",
			children: 1,
		},
		{ skbbk: true },
		2026,
	);
	const refundWith = (record: TaxRecord) =>
		workOut(from, commitmentSources(askedLines(record, 2026, [HOUSE])), {
			tp1: "no",
		});
	const base = refundWith(emptyRecord());

	it("up to RM500,000: the RM13,791.28 estimate counts RM7,000: RM6,650 of it at 11% and RM350 at 6%, RM752.50 off the tax", () => {
		const w = refundWith(firstHome("low"));
		expect(base.working.chargeable).toBe(5_665_000);
		expect(w.working.reliefs - base.working.reliefs).toBe(700_000);
		expect(w.working.chargeable).toBe(4_965_000);
		expect(base.taxAfter - w.taxAfter).toBe(75_250);
		expect(w.refund - base.refund).toBe(75_250);
		const limit = w.limits.find((l) => l.relief === "firstHomeLoanInterest");
		expect(limit).toMatchObject({ cap: 700_000, used: 700_000, over: 679_128 });
		expect(limit?.entries.map((e) => e.estimate)).toEqual([true]);
	});

	it("RM500,001 to RM750,000: RM5,000 counts, 11% of it, RM550.00, off the tax", () => {
		const w = refundWith(firstHome("mid"));
		expect(
			w.limits.find((l) => l.relief === "firstHomeLoanInterest"),
		).toMatchObject({
			cap: 500_000,
			used: 500_000,
		});
		expect(w.refund - base.refund).toBe(55_000);
	});

	it("above RM750,000: nothing", () => {
		const w = refundWith(firstHome("high"));
		expect(w.limits.some((l) => l.relief === "firstHomeLoanInterest")).toBe(
			false,
		);
		expect(w.refund).toBe(base.refund);
	});

	it("a statement figure under the limit counts whole: RM4,000.00, 11% of it, RM440.00, off the tax", () => {
		const w = refundWith(withStatement(firstHome("low"), 2026, HOUSE, 400_000));
		expect(
			w.limits.find((l) => l.relief === "firstHomeLoanInterest"),
		).toMatchObject({
			cap: 700_000,
			used: 400_000,
			over: 0,
		});
		expect(w.refund - base.refund).toBe(44_000);
	});

	it("with TP1 Yes it's in PCB already (TP1 item C16), so it adds nothing to a refund", () => {
		const record = firstHome("low");
		const sources = commitmentSources(askedLines(record, 2026, [HOUSE]));
		const yes = workOut(from, sources, { tp1: "yes" });
		expect(yes.added).toBe(700_000);
		expect(yes.refund).toBe(0);
	});
});
