import { describe, expect, it } from "vitest";
import { LATEST_YEAR } from "#/breakdown";
import type { Saved } from "#/salary/storage";
import { savedTakeHome } from "./take-home";

/** RM 5,000.00 at 30, single, SKBBK on: RM 4,268.20 take-home under the latest rules. */
const record: Saved = {
	salary: 500000,
	age: 30,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-12-01",
	savingsNow: null,
	savingsType: "conventional",
};

describe("savedTakeHome with storage blocked (CR219-3)", () => {
	it("uses this tab's copy of the saved details", () => {
		expect(
			savedTakeHome({
				saved: { kind: "blocked", saved: record },
				unsaved: null,
			}),
		).toEqual({ amount: 426820, year: LATEST_YEAR, zakat: null });
	});

	it("gives none when this tab has no copy", () => {
		expect(
			savedTakeHome({ saved: { kind: "blocked", saved: null }, unsaved: null }),
		).toBeNull();
	});
});
