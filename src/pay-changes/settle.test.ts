// The refund or the tax left to pay for a year where pay changes (#584). How each relief counts is
// Tax relief's (src/tax/calculate.*.test.ts).

import { describe, expect, it } from "vitest";
import type { Details } from "#/breakdown";
import { fromSalary, workOut } from "#/tax/calculate";
import type { Source } from "#/tax/lines";
import { NO_CHANGES } from "./changes";
import { settle } from "./settle";

const options = { year: 2026, skbbk: true } as const;
const details: Details = {
	salary: 600_000,
	otherPay: [],
	age: 30,
	status: "single",
	children: 0,
};
const lifestyle: Source = {
	id: 1,
	relief: "lifestyle",
	amount: 250_000,
} as Source;
/** RM5,000 to June, then RM6,000. */
const raise = {
	...NO_CHANGES,
	past: [
		{ id: 1, pay: 500_000, until: 6, moved: false, keeps: [], extra: null },
	],
};

describe("the year's refund (#584)", () => {
	it("is worked out on the 12 months, less every relief", () => {
		const { pcb, tax, back } = settle(details, raise, options, {
			counting: [lifestyle],
			answers: {},
		});
		// RM66,000 less RM4,000 of EPF, RM9,000, RM2,500 and RM350 is RM50,150: RM1,500 + 11% of
		// RM150.
		expect(tax).toBe(151_650);
		expect(back).toBe(pcb - tax);
		// With only PCB's own reliefs the tax is RM1,830, and PCB comes to it within its rounding.
		expect(Math.abs(pcb - 183_000)).toBeLessThanOrEqual(60);
	});

	it("2027: counts LINDUNG 24 Jam up to its own RM150, apart from SOCSO and EIS", () => {
		const { tax } = settle(
			details,
			raise,
			{ year: 2027, skbbk: true },
			{ counting: [lifestyle], answers: {} },
		);
		// RM66,000 less RM4,000 of EPF, RM12,000, RM2,500, RM350 and RM150 is RM47,000: RM600 + 6% of
		// RM12,000.
		expect(tax).toBe(132_000);
	});

	it("puts the reliefs in PCB when Form TP1 is answered yes, so little is left to refund", () => {
		const { back, reliefsInPcb } = settle(details, raise, options, {
			counting: [lifestyle],
			answers: { tp1: "yes" },
		});
		expect(reliefsInPcb).toBe("tp1");
		expect(Math.abs(back)).toBeLessThanOrEqual(60);
	});

	it("is Tax relief's own in a year without changes, Form TP1 or not", () => {
		for (const tp1 of ["yes", "no"] as const) {
			const answers = { tp1 };
			const here = settle(details, NO_CHANGES, options, {
				counting: [lifestyle],
				answers,
			});
			const there = workOut(
				fromSalary(details, { skbbk: true }, 2026),
				[lifestyle],
				answers,
			);
			expect(here).toMatchObject({ pcb: there.pcbYear, tax: there.taxAfter });
		}
	});
});
