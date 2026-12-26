import { describe, expect, it } from "vitest";
import type { Details, OtherPay } from "#/breakdown";
import {
	canStart,
	kindsLeft,
	monthsProblem,
	onceMonthProblem,
	onceProblem,
	openingPart,
	partFromTyped,
	unpaidFromTyped,
	unpaidProblem,
} from "./other-form";
import type { Entry } from "./storage";
import { later } from "./test/page";

const travel: OtherPay = {
	id: 1,
	kind: "travel",
	amount: 50_000,
	epf: false,
	taxed: false,
};
const details = (otherPay: OtherPay[] = []): Details => ({
	salary: 600_000,
	otherPay,
	age: 30,
	status: "single",
	children: 0,
});
const today = { salary: 600_000, otherPay: [] };
const unpaid: Entry = {
	type: "unpaid",
	id: 1,
	from: 1,
	to: 3,
};
const once = (
	id: number,
	kind: "bonus" | "overtime",
	month: number,
): Entry => ({
	type: "once",
	id,
	kind,
	amount: 100_000,
	month,
});
const start: Entry = { type: "start", id: 9, item: 1, kind: "travel", from: 5 };

describe("the kinds that can be added", () => {
	const all = [
		"earlier",
		"later",
		"unpaid",
		"bonus",
		"part",
		"overtime",
		"commission",
	];

	it("offer an allowance's first month only while Salary has one without it (#581)", () => {
		expect(kindsLeft([], 0, details())).toEqual(all);
		expect(kindsLeft([], 0, details([travel]))).toContain("start");
		expect(kindsLeft([start], 0, details([travel]))).toEqual(all);
		// Overtime is a usual month's: there's no first month to ask for.
		expect(
			canStart(details([{ id: 2, kind: "overtime", amount: 1 }]), []),
		).toEqual([]);
	});

	it("are only salaries until there's pay to change (#596)", () => {
		const jobless = { ...details(), salary: 0 };
		expect(kindsLeft([], 0, jobless)).toEqual(["earlier", "later"]);
		expect(kindsLeft([later(1, 0, 8)], 0, jobless)).toHaveLength(2);
		expect(kindsLeft([later(1, 700_000, 8)], 0, jobless)).toEqual(all);
		expect(kindsLeft([], 0, { ...jobless, otherPay: [travel] })).toContain(
			"bonus",
		);
	});

	it("drop the salaries at 6 of them, and everything at 20 changes", () => {
		const salaries = Array.from({ length: 6 }, (_, i) => ({
			type: "earlier" as const,
			id: i + 1,
			pay: 500_000,
			until: i + 1,
			moved: false,
			keeps: [],
			extra: null,
		}));
		expect(kindsLeft(salaries, 0, details())).toEqual(all.slice(2));
		expect(kindsLeft(salaries, 13, details())).not.toEqual([]);
		// Ones this build can't read are kept, so they count.
		expect(kindsLeft(salaries, 14, details())).toEqual([]);
	});
});

describe("an allowance for part of the year (#581)", () => {
	it("opens on the answers most payslips give for its kind", () => {
		expect(openingPart("meal")).toMatchObject({
			amount: null,
			epf: true,
			taxed: false,
			from: null,
			to: null,
		});
	});

	it("needs months in order, and not all twelve", () => {
		expect(monthsProblem({ from: 3, to: null })).toBe("empty");
		expect(monthsProblem({ from: 3, to: 2 })).toBe("backwards");
		expect(monthsProblem({ from: 3, to: 3 })).toBeNull();
		expect(monthsProblem({ from: 1, to: 12 })).toBe("wholeYear");
		expect(monthsProblem({ from: 1, to: 11 })).toBeNull();
	});

	it("is saved once its amount and both months are right", () => {
		const typed = { ...openingPart("meal"), amount: 15_000, from: 8, to: 10 };
		expect(partFromTyped("meal", typed, 4)).toEqual({
			type: "part",
			id: 4,
			from: 8,
			to: 10,
			item: { id: 1, kind: "meal", amount: 15_000, epf: true, taxed: false },
		});
		expect(partFromTyped("meal", { ...typed, amount: 0 }, 4)).toBeNull();
		expect(partFromTyped("meal", { ...typed, from: null }, 4)).toBeNull();
	});
});

describe("months without pay (#593)", () => {
	const problem = (from: number | null, to: number | null, others = [unpaid]) =>
		unpaidProblem({ from, to }, others, today);

	it("can be any others, while one month of the year keeps its pay", () => {
		expect(problem(4, 11)).toBeNull();
		expect(problem(4, 12)).toBe("wholeYear");
		expect(problem(5, 12)).toBeNull();
		expect(problem(1, 12, [])).toBe("wholeYear");
		expect(problem(3, 5)).toBe("taken");
		expect(problem(6, 5)).toBe("backwards");
		expect(problem(6, null)).toBe("empty");
	});

	it("are saved once both months are right", () => {
		expect(unpaidFromTyped({ from: 10, to: 12 }, [unpaid], 4, today)).toEqual({
			type: "unpaid",
			id: 4,
			from: 10,
			to: 12,
		});
		expect(unpaidFromTyped({ from: 3, to: 4 }, [unpaid], 4, today)).toBeNull();
		expect(unpaidFromTyped({ from: null, to: 4 }, [], 4, today)).toBeNull();
	});
});

describe("pay in one month (#582)", () => {
	it("can be RM0 for overtime and commission, never for a bonus", () => {
		expect(onceProblem("overtime", 0)).toBeNull();
		expect(onceProblem("bonus", 0)).toBe("zero");
		expect(onceProblem("commission", null)).toBe("empty");
		expect(onceProblem("commission", 10_000_001)).toBe("tooLarge");
		expect(onceProblem("bonus", 100_000_000)).toBeNull();
		expect(onceProblem("bonus", 100_000_001)).toBe("bonusTooLarge");
	});

	it("has one overtime a month, and any number of bonuses", () => {
		const others = [once(1, "overtime", 5), once(2, "bonus", 5)];
		const problem = (kind: "bonus" | "overtime" | "commission") =>
			onceMonthProblem(kind, 5, others, today);
		expect(problem("overtime")).toBe("taken");
		expect(problem("commission")).toBeNull();
		expect(problem("bonus")).toBeNull();
		expect(onceMonthProblem("overtime", 6, others, today)).toBeNull();
	});

	it("can't go in a month without pay, where nothing would count it", () => {
		expect(onceMonthProblem("bonus", 3, [unpaid], today)).toBe("unpaid");
		expect(onceMonthProblem("bonus", 4, [unpaid], today)).toBeNull();
		const noJob: Entry = {
			type: "later",
			id: 8,
			pay: 0,
			from: 9,
			moved: false,
			keeps: [],
			extra: null,
		};
		expect(onceMonthProblem("bonus", 9, [noJob], today)).toBe("unpaid");
		// Nor can they be added a second time as months without pay.
		expect(unpaidProblem({ from: 8, to: 9 }, [noJob], today)).toBe("noPay");
		expect(unpaidProblem({ from: 7, to: 8 }, [noJob], today)).toBeNull();
		expect(onceMonthProblem("bonus", null, [], today)).toBe("empty");
	});
});
