import { describe, expect, it } from "vitest";
import { oldSalary } from "./salary-changed";
import type { Entry } from "./storage";
import { earlier, later } from "./test/page";

const typed = {
	pay: 600_000,
	month: null,
	moved: false,
	keeps: [],
	extra: null,
};
const old = (entries: readonly Entry[]) => oldSalary(entries, 600_000, 650_000);

describe("the salary Salary had before (#585)", () => {
	it("asks for its last month", () => {
		expect(old([earlier(1, 500_000, 3), later(2, 700_000, 10)])).toEqual({
			typed,
		});
	});

	it("takes its month and its employer from the planned salary that came true", () => {
		const plan = { ...later(2, 650_000, 8), moved: true } as Entry;
		expect(old([earlier(1, 500_000, 3), plan, later(3, 700_000, 10)])).toEqual({
			plan,
			typed: { ...typed, month: 7, moved: true },
		});
	});

	it("leaves the plans before a later match, which say what was paid in between", () => {
		expect(old([later(3, 650_000, 10), later(2, 620_000, 8)])).toEqual({
			typed,
		});
	});

	it("asks for the month when another salary already runs right up to the plan", () => {
		expect(
			old([earlier(1, 500_000, 7), later(2, 650_000, 8)]).typed.month,
		).toBeNull();
	});
});
