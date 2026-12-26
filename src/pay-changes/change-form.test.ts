import { describe, expect, it } from "vitest";
import {
	entryFromTyped,
	monthProblem,
	NEXT_YEAR,
	payProblem,
} from "./change-form";
import type { Entry } from "./storage";

const job = { moved: false, keeps: [], extra: null };
const today = { salary: 600_000, otherPay: [] };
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
	it("is from RM0 to RM100,000 (#593, #596)", () => {
		expect(payProblem(0)).toBeNull();
		expect(payProblem(1)).toBeNull();
		expect(payProblem(10_000_000)).toBeNull();
		expect(payProblem(10_000_001)).toBe("tooLarge");
		expect(payProblem(-1)).toBe("negative");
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
			entryFromTyped("earlier", { ...typed, ...part }, others, 2, today);
		expect(make({ pay: -1 })).toBeNull();
		expect(make({ month: 6 })).toBeNull();
		expect(make({ extra: 10_000_001 })).toBeNull();
		expect(make({ extra: -1 })).toBeNull();
		expect(make({ extra: 10_000_000 })).toMatchObject({ extra: 10_000_000 });
	});

	it("keeps what the other employer pays only when the person moved", () => {
		const { pay: _, month: until, ...job } = typed;
		expect(entryFromTyped("earlier", typed, [], 1, today)).toEqual({
			type: "earlier",
			id: 1,
			pay: 500_000,
			until,
			...job,
			extra: null,
		});
		expect(
			entryFromTyped("later", { ...typed, moved: false }, [], 1, today),
		).toMatchObject({ moved: false, keeps: [], extra: null });
	});

	it("can be RM0, but not in a year that then has no pay (#593)", () => {
		const make = (others: Entry[], onSalary = today) =>
			entryFromTyped(
				"later",
				{ ...typed, pay: 0, month: 7, extra: 5_000 },
				others,
				2,
				onSalary,
			);
		expect(make([])).toEqual({
			type: "later",
			id: 2,
			from: 7,
			pay: 0,
			moved: true,
			keeps: typed.keeps,
			extra: 5_000,
		});
		const start: Entry = { type: "unpaid", id: 1, from: 1, to: 6 };
		expect(make([start])).toBeNull();
		expect(make([{ ...start, to: 5 }])).not.toBeNull();
		// RM0 on Salary too, before it: no month has pay unless another salary does (#596).
		const jobless = { ...today, salary: 0 };
		expect(make([], jobless)).toBeNull();
		expect(make([earlier(1, 3)], jobless)).not.toBeNull();
	});
});
