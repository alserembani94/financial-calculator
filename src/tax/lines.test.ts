// Tax relief's Commitments lines (#330, spec #305 stories 36-47, decided on #291): which lines are
// asked and what each offers, the year's figure and its override, answers kept by line id + kind
// (+ purpose), and the answered lines counted under their reliefs beside what's added on the page.
// The married example's refund, RM1,007.00 (#297; RM1,007.40 before CR443-2), is worked by hand below.

import { describe, expect, it } from "vitest";
import { YEARS } from "#/breakdown";
import type { Line } from "#/commitments";
import { fromSalary, limitsUsed, workOut } from "./calculate";
import {
	askedAs,
	askedLines,
	choicesFor,
	commitmentSources,
	commitmentsYear,
	groupOf,
} from "./lines";
import { reliefsFor } from "./reliefs";
import {
	emptyRecord,
	keepMatching,
	type PaidEntry,
	type TaxRecord,
	withAnswer,
	withOverride,
} from "./storage";

const line = (part: Partial<Line> & Pick<Line, "id" | "kind">): Line => ({
	amount: 10_000,
	name: "",
	enteredIn: "2026-12",
	...part,
});

describe("which lines are asked (#291.3)", () => {
	it("asks insurance and other payments for childcare, family, subscriptions, utilities or something else", () => {
		expect(askedAs({ kind: "insurance" })).toBe("insurance");
		for (const purpose of [
			"childcare",
			"family",
			"subscriptions",
			"utilities",
		] as const)
			expect(askedAs({ kind: "otherPayment", purpose })).toBe(purpose);
		expect(askedAs({ kind: "otherPayment", purpose: "other" })).toBe("other");
		// An other payment saved without a purpose is asked as "Something else".
		expect(askedAs({ kind: "otherPayment" })).toBe("other");
	});

	it("asks a house loan as a first home's loan interest (#331)", () => {
		expect(groupOf({ kind: "house" })).toBe("house");
		expect(askedAs({ kind: "house" })).toBe("house");
	});

	it("never asks the lines with no relief, or zakat", () => {
		for (const kind of [
			"car",
			"personal",
			"card",
			"bnpl",
			"ptptn",
			"otherLoan",
			"rent",
		] as const) {
			expect(askedAs({ kind })).toBeNull();
			expect(groupOf({ kind })).toBe("noRelief");
		}
		for (const purpose of ["roadTax", "property"] as const)
			expect(groupOf({ kind: "otherPayment", purpose })).toBe("noRelief");
		expect(groupOf({ kind: "otherPayment", purpose: "zakat" })).toBe("zakat");
		expect(askedAs({ kind: "otherPayment", purpose: "zakat" })).toBeNull();
	});
});

describe("what Counts as offers (copy §6.2)", () => {
	const reliefs = (asked: Parameters<typeof choicesFor>[0]) =>
		choicesFor(asked, 2026).map((c) => c.key);

	it("insurance: life, medical or education, then Doesn't count", () => {
		expect(reliefs("insurance")).toEqual([
			"lifeInsurance",
			"educationMedicalInsurance",
			"none",
		]);
	});

	it("each purpose: its matching reliefs, then Doesn't count", () => {
		expect(reliefs("childcare")).toEqual(["childcare", "none"]);
		expect(reliefs("family")).toEqual(["parentsMedical", "none"]);
		expect(reliefs("subscriptions")).toEqual(["sports", "lifestyle", "none"]);
		expect(reliefs("utilities")).toEqual(["lifestyle", "none"]);
	});

	it("Something else: every main relief in the year's order, donations once for each choice, then Doesn't count (#293 decision 6)", () => {
		for (const year of YEARS) {
			const main = reliefsFor(year).filter((r) => r.tier === "main");
			expect(main).toHaveLength(12);
			const keys = choicesFor("other", year).map((c) => c.key);
			expect(keys).toEqual([
				...main.flatMap((r) =>
					r.id === "donations"
						? ["donations:approvedBody", "donations:government"]
						: [r.id],
				),
				"none",
			]);
		}
	});
});

describe("the year's figure (#291.5)", () => {
	it("is the amount times the payments in a year", () => {
		expect(commitmentsYear({ amount: 45_000 })).toBe(540_000);
		expect(commitmentsYear({ amount: 45_000, often: "monthly" })).toBe(540_000);
		expect(commitmentsYear({ amount: 120_000, often: "yearly" })).toBe(120_000);
		// RM600 every 6 months is RM1,200, not RM7,200 (#637).
		expect(commitmentsYear({ amount: 60_000, often: "halfYearly" })).toBe(
			120_000,
		);
		expect(commitmentsYear({ amount: 10_000, often: "quarterly" })).toBe(
			40_000,
		);
	});

	it("follows a changed amount on Commitments, and keeps the answer", () => {
		const before = line({ id: 1, kind: "insurance", amount: 25_000 });
		const record = withAnswer(emptyRecord(), before, "lifeInsurance");
		const after = { ...before, amount: 30_000 };
		const [shown] = askedLines(record, 2026, [after]);
		expect(shown?.answer?.countsAs).toBe("lifeInsurance");
		expect(shown?.figure).toBe(360_000);
	});

	it("uses the figure changed for a year, in that year only, and keeps it when Commitments changes", () => {
		const taska = line({
			id: 5,
			kind: "otherPayment",
			purpose: "childcare",
			amount: 45_000,
		});
		let record = withAnswer(emptyRecord(), taska, "childcare");
		record = withOverride(record, 2025, taska, 210_000);
		const in2025 = askedLines(record, 2025, [taska])[0];
		expect(in2025?.figure).toBe(210_000);
		expect(in2025?.fromCommitments).toBe(540_000);
		expect(askedLines(record, 2026, [taska])[0]?.figure).toBe(540_000);
		// Commitments' amount changes: 2025's own figure stays.
		const raised = { ...taska, amount: 50_000 };
		expect(askedLines(record, 2025, [raised])[0]?.figure).toBe(210_000);
		expect(askedLines(record, 2026, [raised])[0]?.figure).toBe(600_000);
		// Put back: the year follows Commitments again.
		record = withOverride(record, 2025, raised, null);
		expect(askedLines(record, 2025, [raised])[0]?.figure).toBe(600_000);
	});
});

describe("answers kept by line id + kind (+ purpose) (#291.2, #291.6)", () => {
	const life = line({ id: 3, kind: "insurance", name: "Life policy" });

	it("drops a removed line's answer and figures", () => {
		let record = withAnswer(emptyRecord(), life, "lifeInsurance");
		record = withOverride(record, 2026, life, 280_000);
		const kept = keepMatching(record, []);
		expect(kept.lines).toEqual([]);
		expect(kept.years[2026]?.overrides).toEqual([]);
	});

	it("drops the answer when the id comes back as another kind, and asks the new line", () => {
		let record = withAnswer(emptyRecord(), life, "lifeInsurance");
		record = withOverride(record, 2026, life, 280_000);
		// Commitments numbers a new line one above the largest: removing 3 and adding gives 3 again.
		const reused = line({ id: 3, kind: "otherPayment", purpose: "family" });
		const [shown] = askedLines(record, 2026, [reused]);
		expect(shown?.answer).toBeUndefined();
		expect(shown?.override).toBeNull();
		expect(commitmentSources(askedLines(record, 2026, [reused]))).toEqual([]);
		expect(keepMatching(record, [reused]).lines).toEqual([]);
	});

	it("drops the answer when an other payment's purpose changes", () => {
		const gym = line({
			id: 6,
			kind: "otherPayment",
			purpose: "subscriptions",
		});
		const record = withAnswer(emptyRecord(), gym, "sports");
		const now = { ...gym, purpose: "utilities" as const };
		expect(askedLines(record, 2026, [now])[0]?.answer).toBeUndefined();
		expect(keepMatching(record, [now]).lines).toEqual([]);
	});

	it("keeps the same record when every answer still names its line", () => {
		const record = withAnswer(emptyRecord(), life, "none");
		expect(keepMatching(record, [life])).toBe(record);
	});

	it("is saved once, not per year: the answer counts in every year", () => {
		const record = withAnswer(emptyRecord(), life, "lifeInsurance");
		for (const year of YEARS)
			expect(commitmentSources(askedLines(record, year, [life]))).toHaveLength(
				1,
			);
	});
});

describe("what counts (#291.4, #291.7)", () => {
	const life = line({ id: 3, kind: "insurance", amount: 25_000 });

	it("an unanswered line, or Doesn't count, counts nothing", () => {
		expect(commitmentSources(askedLines(emptyRecord(), 2026, [life]))).toEqual(
			[],
		);
		const none = withAnswer(emptyRecord(), life, "none");
		expect(commitmentSources(askedLines(none, 2026, [life]))).toEqual([]);
		// An unanswered childcare line too: the page never assumes.
		const taska = line({ id: 4, kind: "otherPayment", purpose: "childcare" });
		expect(commitmentSources(askedLines(emptyRecord(), 2026, [taska]))).toEqual(
			[],
		);
	});

	it("the same spending in both places: both count, both listed under the relief", () => {
		const record = withAnswer(emptyRecord(), life, "lifeInsurance");
		const added: PaidEntry = {
			id: 1,
			relief: "lifeInsurance",
			amount: 100_000,
			name: "Takaful",
		};
		const sources = commitmentSources(askedLines(record, 2026, [life]));
		const [row] = limitsUsed(2026, [added, ...sources], 400_000);
		expect(row?.relief).toBe("lifeInsurance");
		expect(row?.entries.map((e) => (e.line ? "commitments" : "here"))).toEqual([
			"here",
			"commitments",
		]);
		// RM1,000 + RM3,000 against RM3,000: RM1,000 above isn't counted.
		expect(row?.used).toBe(300_000);
		expect(row?.over).toBe(100_000);
	});

	it("Something else counted as a donation goes through the donations' limit", () => {
		const gift = line({
			id: 9,
			kind: "otherPayment",
			purpose: "other",
			amount: 10_000,
		});
		const record = withAnswer(emptyRecord(), gift, "donations", "approvedBody");
		const from = fromSalary(
			{ salary: 600_000, otherPay: [], age: 30, status: "single", children: 0 },
			{ skbbk: true },
			2026,
		);
		const figures = workOut(
			from,
			commitmentSources(askedLines(record, 2026, [gift])),
		);
		expect(figures.donations.approved).toBe(120_000);
		expect(figures.donations.approvedEntries[0]?.line?.id).toBe(9);
	});
});

describe("the married example (#297): refund RM1,007.00", () => {
	// Married, spouse working, 1 child, RM6,000 a month, 32, for 2026, TP1 No: the prototype's
	// example (tax-relief prototype patch, `?case=example`), with its Commitments lines answered as
	// it had them and the house loan left unanswered.
	const LINES: Line[] = [
		line({ id: 1, kind: "house", name: "Rumah Kajang", amount: 185_000 }),
		line({ id: 2, kind: "car", name: "Myvi", amount: 65_000 }),
		line({ id: 3, kind: "insurance", name: "Life policy", amount: 25_000 }),
		line({
			id: 4,
			kind: "insurance",
			name: "Car insurance",
			amount: 120_000,
			often: "yearly",
		}),
		line({
			id: 5,
			kind: "otherPayment",
			purpose: "childcare",
			name: "Taska",
			amount: 45_000,
		}),
		line({
			id: 6,
			kind: "otherPayment",
			purpose: "subscriptions",
			name: "Gym",
			amount: 15_000,
		}),
		line({ id: 7, kind: "ptptn", amount: 20_000 }),
	];
	const ENTRIES: PaidEntry[] = [
		{ id: 1, relief: "medical", amount: 80_000, name: "Dental" },
		{ id: 2, relief: "lifestyle", amount: 230_000, name: "Laptop" },
		{
			id: 3,
			relief: "donations",
			amount: 50_000,
			name: "",
			donation: "approvedBody",
		},
	];
	const answered = (): TaxRecord => {
		const at = (id: number) => LINES.find((l) => l.id === id) as Line;
		let record = emptyRecord();
		record = withAnswer(record, at(3), "lifeInsurance");
		record = withAnswer(record, at(4), "none");
		record = withAnswer(record, at(5), "childcare");
		record = withAnswer(record, at(6), "sports");
		return record;
	};

	it("works out by hand", () => {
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
		const asked = askedLines(answered(), 2026, LINES);
		// Asked: the house loan (#331, unanswered, so it counts nothing), the two insurance lines,
		// Taska and Gym; never the car or PTPTN.
		expect(asked.map((a) => a.line.id)).toEqual([1, 3, 4, 5, 6]);
		const sources = commitmentSources(asked);
		expect(sources.map((s) => [s.relief, s.amount])).toEqual([
			["lifeInsurance", 300_000],
			["childcare", 540_000],
			["sports", 180_000],
		]);
		const w = workOut(from, [...ENTRIES, ...sources], { tp1: "no" });
		// Income RM72,000 less the RM500 donation (within 10%): RM71,500.
		expect(w.working.totalIncome).toBe(7_150_000);
		// Reliefs: self 9,000 + child 2,000 + EPF 4,000 (RM660 × 12 above it) + SOCSO and EIS 350
		// (RM41.65 × 12 above it) + life 3,000 + childcare 3,000 (of 5,400) + sports 1,000 (of 1,800)
		// + medical 800 + lifestyle 2,300 = RM25,450.
		expect(w.working.reliefs).toBe(2_545_000);
		// Chargeable RM46,050: RM600 on the first RM35,000, 6% of RM11,050 is RM663: RM1,263.
		expect(w.working.chargeable).toBe(4_605_000);
		expect(w.taxAfter).toBe(126_300);
		// PCB RM189.16 a month, up to RM189.20 (#443); the 12 months as LHDN's method takes them come
		// to RM2,270.00, the year's tax (CR443-2); RM2,270.00 - RM1,263.00 = RM1,007.00.
		expect(from.pcb).toBe(18_920);
		expect(w.pcbYear).toBe(227_000);
		expect(w.refund).toBe(100_700);
		// Limits used lists each source under its relief.
		const childcare = w.limits.find((l) => l.relief === "childcare");
		expect(childcare?.entries.map((e) => e.line?.name)).toEqual(["Taska"]);
		expect(childcare?.over).toBe(240_000);
	});

	it("with nothing answered, the lines count nothing", () => {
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
		const sources = commitmentSources(askedLines(emptyRecord(), 2026, LINES));
		expect(sources).toEqual([]);
		expect(workOut(from, [...ENTRIES, ...sources]).refund).toBeLessThan(
			100_700,
		);
	});
});
