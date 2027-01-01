// What a kind's form holds, checks and saves (#498), without the form: the screen's tests cover how
// it's shown.

import { describe, expect, it } from "vitest";
import {
	type CommitmentTyped,
	commitmentEntry,
	commitmentProblems,
	countedMonthly,
	firstWrong,
	flatOnBalance,
	openingTyped,
	owedOverPayments,
	statementMonths,
} from "./commitment-form";
import { KINDS, type Kind, type Line } from "./index";

/** A form opened for a kind, with what's typed over its defaults. */
function opened(kind: Kind, part: Partial<CommitmentTyped> = {}, line?: Line) {
	const typed = { ...openingTyped(line, "2026-12"), ...part };
	const problems = commitmentProblems(kind, typed);
	return {
		typed,
		problems,
		wrong: firstWrong(problems),
		entry: commitmentEntry(kind, typed, "2026-12"),
	};
}

const EVERYTHING: Partial<CommitmentTyped> = {
	amount: 50_000,
	name: "  Mine ",
	paymentsLeft: 6,
	purpose: "subscriptions",
	interest: "flat",
	flatRate: 300,
	agreementMonths: 84,
	monthsLeft: 40,
	owed: 1_000_000,
	contract: "islamic",
	lender: "cooperative",
};
const DETAILS = ["monthsLeft", "owed", "contract"];
const FLAT = ["interest", "flatRate", "agreementMonths"];
/** What each kind saves after its amount and name, with every field filled in. */
const FIELDS: Record<Kind, string[]> = {
	house: DETAILS,
	car: [...FLAT, ...DETAILS],
	personal: [...FLAT, ...DETAILS],
	ptptn: DETAILS,
	card: ["statement"],
	bnpl: ["often", "paymentsLeft"],
	otherLoan: [...DETAILS, "lender"],
	rent: [],
	insurance: ["often"],
	otherPayment: ["often", "purpose"],
};

describe("a kind's form on Commitments (#498)", () => {
	it.each(KINDS)("%s: empty, it stops at the amount", (kind) => {
		const { wrong, entry } = opened(kind);
		expect(wrong).toBe("amount");
		expect(entry).toBeNull();
	});

	it.each(KINDS)("%s: saves only its own kind's fields", (kind) => {
		const { wrong, entry } = opened(kind, EVERYTHING);
		expect(wrong).toBeUndefined();
		expect(entry).toMatchObject({ amount: 50_000, name: "Mine" });
		expect(Object.keys(entry ?? {}).slice(2)).toEqual(FIELDS[kind]);
	});

	it("leaves out a flat rate once interest is on the balance", () => {
		const { entry } = opened("car", { ...EVERYTHING, interest: "balance" });
		expect(Object.keys(entry ?? {}).slice(2)).toEqual(["interest", ...DETAILS]);
	});

	it("opens a line as saved, and saves it back unchanged", () => {
		const saved = {
			amount: 50_000,
			name: "Car",
			interest: "flat",
			flatRate: 300,
			agreementMonths: 84,
			monthsLeft: 40,
			owed: 1_000_000,
			contract: "islamic",
		} as const;
		const line: Line = { id: 1, kind: "car", enteredIn: "2026-12", ...saved };
		expect(opened("car", {}, line).entry).toEqual(saved);
	});

	it("offers a year of statement months, and an older one already saved", () => {
		expect(statementMonths("2026-12")).toHaveLength(12);
		expect(statementMonths("2026-12", "2024-01").at(-1)).toBe("2024-01");
		expect(statementMonths("2026-12", "2026-11")).toHaveLength(12);
	});

	it("stops at the fields in the form's order", () => {
		const all = {
			amount: 0,
			interest: "flat",
			flatRate: 0,
			agreementMonths: 0,
			monthsLeft: 0,
			owed: 0,
		} as const;
		const fixed: Partial<CommitmentTyped> = {};
		const order: [keyof CommitmentTyped, number][] = [
			["amount", 50_000],
			["flatRate", 300],
			["agreementMonths", 84],
			["monthsLeft", 40],
			["owed", 1_000_000],
		];
		for (const [field, value] of order) {
			expect(opened("car", { ...all, ...fixed }).wrong).toBe(field);
			Object.assign(fixed, { [field]: value });
		}
		expect(opened("car", { ...all, ...fixed }).wrong).toBeUndefined();
	});

	it("says months left can't be more than the agreement's (#437)", () => {
		const over = { ...EVERYTHING, monthsLeft: 85 };
		expect(opened("car", over).problems.monthsLeft).toBe("over-agreement");
		expect(
			opened("car", { ...over, interest: "balance" }).problems.monthsLeft,
		).toBeNull();
		expect(
			opened("car", { ...over, monthsLeft: 9_999 }).problems.monthsLeft,
		).toBe("range");
	});

	it("works out the lines under the fields only from numbers that can be saved", () => {
		const yearly = opened("insurance", { amount: 120_000, often: "yearly" });
		expect(countedMonthly("insurance", yearly.typed, yearly.problems)).toBe(
			10_000,
		);
		const none = opened("insurance", { amount: 0, often: "yearly" });
		expect(countedMonthly("insurance", none.typed, none.problems)).toBeNull();

		const noTerm = opened("car", { ...EVERYTHING, agreementMonths: null });
		expect(flatOnBalance("car", noTerm.typed, noTerm.problems)).toBe(
			"months-needed",
		);
		const badTerm = opened("car", { ...EVERYTHING, agreementMonths: 0 });
		expect(flatOnBalance("car", badTerm.typed, badTerm.problems)).toBeNull();

		const over = opened("car", { ...EVERYTHING, owed: 2_000_001 });
		expect(owedOverPayments("car", over.typed, over.problems)).toEqual({
			monthly: 50_000,
			monthsLeft: 40,
			owed: 2_000_001,
		});
		const even = opened("car", { ...EVERYTHING, owed: 2_000_000 });
		expect(owedOverPayments("car", even.typed, even.problems)).toBeNull();
	});
});
