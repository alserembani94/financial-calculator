// What EPF's form holds, checks and saves (#498), without the form: the screen's tests cover how
// it's shown.

import { describe, expect, it } from "vitest";
import {
	accountsTotal,
	type EpfTyped,
	epfEntry,
	epfFormFor,
	epfProblems,
	firstWrong,
	openingEpf,
	showsFrom55,
} from "./epf-form";
import type { EpfItem } from "./index";

const NOW = "2026-12";
const ITEM: EpfItem = {
	id: 1,
	kind: "epf",
	name: "",
	asAt: "2026-10",
	epf: { persaraan: 7_500_000, sejahtera: 1_500_000, fleksibel: 0 },
	enteredOn: "2026-10-04",
	monthly: 10_000,
	route: "topup",
	invest: { value: 200_000, asAt: "2026-09" },
	paidThisYear: { year: 2026, amount: 50_000 },
	ownRate: 500,
};

/** The form opened with an age saved with Salary's details, and what's typed over it. */
function opened(
	part: Partial<EpfTyped> = {},
	{ item, age = 30 }: { item?: EpfItem; age?: number | null } = {},
) {
	const form = epfFormFor(item, age, NOW);
	const typed = { ...openingEpf(form, "conventional"), ...part };
	const problems = epfProblems(form, typed, NOW);
	return {
		form,
		typed,
		problems,
		wrong: firstWrong(problems),
		entry: epfEntry(form, typed),
	};
}

describe("EPF's form on What you own (#498)", () => {
	it("opens an item as saved, and saves it back unchanged", () => {
		const { id: _, ...saved } = ITEM;
		const { typed, wrong, entry } = opened({}, { item: ITEM });
		expect(typed.accounts.fleksibel).toBeNull();
		expect(wrong).toBeUndefined();
		expect(entry).toEqual(saved);
	});

	it("moves the day entered only when an account changes", () => {
		const { typed } = opened({}, { item: ITEM });
		const accounts = { ...typed.accounts, sejahtera: 1 };
		expect(opened({ accounts }, { item: ITEM }).entry.enteredOn).not.toBe(
			ITEM.enteredOn,
		);
		expect(opened({ monthly: null }, { item: ITEM }).entry.enteredOn).toBe(
			ITEM.enteredOn,
		);
	});

	it("shows two accounts from 55, holding what the three held", () => {
		const { form, typed, entry } = opened({}, { item: ITEM, age: 55 });
		expect(showsFrom55(form, typed)).toBe(true);
		expect(accountsTotal(form, typed)).toBe(9_000_000);
		expect(entry.epf).toEqual({ akaun55: 9_000_000, emas: 0 });
	});

	it("asks the age when none is saved, and saves it with the item", () => {
		const none = { age: null };
		expect(opened({}, none).problems.age).toBe("ageRequired");
		expect(opened({ age: 27.5 }, none).problems.age).toBe("ageNotWhole");
		expect(opened({ age: 100 }, none).problems.age).toBe("ageRange");
		expect(opened({ age: 40 }, none).entry.age).toBe(40);
		expect(opened({ age: 40 }).entry).not.toHaveProperty("age");
	});

	it("checks only the accounts shown, and only a figure typed", () => {
		const { typed } = opened();
		const accounts = { ...typed.accounts, akaun55: -1, persaraan: 100 };
		expect(opened({ accounts }).wrong).toBeUndefined();
		expect(opened({ accounts }, { age: 60 }).wrong).toBe("akaun55");
		const moved: EpfItem = {
			...ITEM,
			epf: { akaun55: 1_200_000_000, emas: 0 },
		};
		expect(opened({}, { item: moved, age: 60 }).wrong).toBeUndefined();
		expect(
			opened(
				{ accounts: { ...typed.accounts, akaun55: 1_200_000_001 } },
				{ item: moved, age: 60 },
			).problems.akaun55,
		).toBe("too-large");
	});

	it("leaves an account below 0.00 out of the total", () => {
		const { typed } = opened();
		const accounts = { ...typed.accounts, persaraan: 100, sejahtera: -50 };
		const { form, typed: next, wrong } = opened({ accounts });
		expect(accountsTotal(form, next)).toBe(100);
		expect(wrong).toBe("sejahtera");
	});

	it("needs how a monthly amount is paid, and saves neither without an amount", () => {
		expect(opened({ monthly: 10_000 }).wrong).toBe("route");
		const none = opened({ monthly: 0, route: "topup" });
		expect(none.wrong).toBeUndefined();
		expect(none.entry).not.toHaveProperty("route");
	});

	it("checks i-Invest's month only once it has a value", () => {
		const investAsAt = { month: "01", year: "2027" };
		expect(opened({ investAsAt }).wrong).toBeUndefined();
		expect(opened({ investAsAt, invest: 100 }).wrong).toBe("investAsAt");
		expect(opened({ invest: -1 }).problems.invest).toBe("negative");
	});
});
