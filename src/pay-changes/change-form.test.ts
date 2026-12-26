import { describe, expect, it } from "vitest";
import {
	entryFromTyped,
	monthProblem,
	NEXT_YEAR,
	noPayProblem,
	payProblem,
} from "./change-form";
import type { Entry } from "./storage";

const details = {
	salary: 600_000,
	otherPay: [],
	age: 30,
	status: "single",
	children: 0,
} as const;
const job = { moved: false, keeps: [], extra: null };
const earlier = (id: number, until: number): Entry => ({
	type: "earlier",
	id,
	pay: 500_000,
	until,
	...job,
});
const later = (id: number, from: number): Entry => ({
	type: "later",
	id,
	pay: 700_000,
	from,
	...job,
});

describe("the amount (#578)", () => {
	it("is RM0, or from RM1,700 to RM100,000 (#593)", () => {
		expect(payProblem(0)).toBeNull();
		expect(payProblem(169_999)).toBe("belowMinimum");
		expect(payProblem(170_000)).toBeNull();
		expect(payProblem(10_000_000)).toBeNull();
		expect(payProblem(10_000_001)).toBe("tooLarge");
		expect(payProblem(-1)).toBe("belowMinimum");
		expect(payProblem(null)).toBe("empty");
	});
});

describe("the month (#578)", () => {
	it("ends an earlier salary by November, before a new salary starts", () => {
		expect(monthProblem("earlier", 11, [])).toBeNull();
		expect(monthProblem("earlier", 12, [])).toEqual({ why: "december" });
		expect(monthProblem("earlier", 9, [later(1, 10)])).toBeNull();
		expect(monthProblem("earlier", 10, [later(1, 10)])).toEqual({
			why: "overlaps",
			month: 10,
		});
	});

	it("starts a new salary from the month after the last earlier one", () => {
		const others = [earlier(1, 3), earlier(2, 6)];
		expect(monthProblem("later", 7, others)).toBeNull();
		expect(monthProblem("later", 6, others)).toEqual({
			why: "overlaps",
			month: 6,
		});
		expect(monthProblem("later", 12, [])).toBeNull();
		expect(monthProblem("later", 1, [])).toEqual({ why: "january" });
		expect(monthProblem("later", NEXT_YEAR, [])).toEqual({ why: "nextYear" });
	});

	it("can't be one another salary of the same kind has", () => {
		expect(monthProblem("earlier", 6, [earlier(1, 6)])).toEqual({
			why: "taken",
		});
		expect(monthProblem("later", 6, [later(1, 6)])).toEqual({ why: "taken" });
		// An earlier salary can go in among the others.
		expect(monthProblem("earlier", 3, [earlier(1, 6)])).toBeNull();
	});

	it("is needed", () => {
		expect(monthProblem("later", null, [])).toEqual({ why: "empty" });
	});
});

describe("a saved salary (#578, #580)", () => {
	const typed = { pay: 500_000, month: 5, moved: true, keeps: [4], extra: 0 };

	it("isn't made while the amount, the month or the other allowances' amount is wrong", () => {
		const others = [earlier(1, 6)];
		const make = (part: object) =>
			entryFromTyped("earlier", { ...typed, ...part }, others, 2, details);
		expect(make({ pay: 1 })).toBeNull();
		expect(make({ month: 6 })).toBeNull();
		expect(make({ extra: 10_000_001 })).toBeNull();
		expect(make({ extra: 10_000_000 })).toMatchObject({ extra: 10_000_000 });
	});

	it("keeps what the other employer pays only when the person moved", () => {
		const { pay: _, month: until, ...job } = typed;
		expect(entryFromTyped("earlier", typed, [], 1, details)).toEqual({
			type: "earlier",
			id: 1,
			pay: 500_000,
			until,
			...job,
			extra: null,
		});
		expect(
			entryFromTyped("later", { ...typed, moved: false }, [], 1, details),
		).toMatchObject({ moved: false, keeps: [], extra: null });
	});

	it("saves RM0 as months without pay, for the months that salary would have (#593)", () => {
		const make = (type: "earlier" | "later", month: number, others: Entry[]) =>
			entryFromTyped(type, { ...typed, pay: 0, month }, others, 3, details);
		const others = [earlier(1, 3), later(2, 10)];
		// The other employer isn't asked about, so what was typed for it doesn't matter.
		expect(make("earlier", 6, others)).toEqual({
			type: "unpaid",
			id: 3,
			from: 4,
			to: 6,
		});
		expect(make("later", 8, others)).toMatchObject({ from: 8, to: 9 });
		const taken: Entry = { type: "unpaid", id: 4, from: 5, to: 5 };
		expect(make("earlier", 6, [...others, taken])).toBeNull();
		expect(
			noPayProblem(
				"earlier",
				{ pay: 0, month: 6 },
				[...others, taken],
				details,
			),
		).toBe("taken");
	});
});
