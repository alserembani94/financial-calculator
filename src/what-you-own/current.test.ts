// Keeping What you own current (#315): the rules in ./current.ts and the date rules in ./index.ts,
// as a page asks them. Months are "YYYY-MM"; money is whole sen.

import { describe, expect, it } from "vitest";
import {
	asksNewYear,
	isStale,
	maturedIn,
	paidInThisYear,
	STALE_MONTHS,
} from "./current";
import { maturityYears, yearsFor } from "./form-parts";
import {
	asAtProblem,
	depositMonthsProblem,
	type EpfItem,
	edited,
	FD_RATE_MAX,
	type Item,
	rateProblem,
	type ValueItem,
} from "./index";

const value = (more: Partial<ValueItem> = {}): ValueItem => ({
	id: 1,
	kind: "fd",
	name: "",
	asAt: "2026-12",
	value: 1_000_000,
	...more,
});
const epf = (more: Partial<EpfItem> = {}): EpfItem => ({
	id: 9,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: { persaraan: 0, sejahtera: 0, fleksibel: 0 },
	enteredOn: "2026-12-01",
	...more,
});

describe("Last updated (story 53; decision #282, 2)", () => {
	it("is Commitments' 6 months, by calendar months", () => {
		expect(STALE_MONTHS).toBe(6);
	});

	it("flags a value 6 months old or more, not one 5 months old", () => {
		expect(isStale("2026-07", "2026-12")).toBe(false);
		expect(isStale("2026-06", "2026-12")).toBe(true);
		expect(isStale("2025-12", "2026-12")).toBe(true);
		// Across a year's end.
		expect(isStale("2026-08", "2027-01")).toBe(false);
		expect(isStale("2026-07", "2027-01")).toBe(true);
		expect(isStale("2026-12", "2026-12")).toBe(false);
	});
});

describe("date rules (#315; decision #282, edge cases)", () => {
	it("rejects an 'as at' month after this one", () => {
		expect(asAtProblem("2027-01", "2026-12")).toBe("future");
		expect(asAtProblem("2026-12", "2026-12")).toBeNull();
		expect(asAtProblem("2020-01", "2026-12")).toBeNull();
	});

	it("rejects a deposit placed after this month, and one maturing in or before the month it was placed", () => {
		expect(depositMonthsProblem("2027-01", undefined, "2026-12")).toBe(
			"placed-future",
		);
		expect(depositMonthsProblem("2026-03", "2026-03", "2026-12")).toBe(
			"matures-before",
		);
		expect(depositMonthsProblem("2026-03", "2025-09", "2026-12")).toBe(
			"matures-before",
		);
		expect(depositMonthsProblem("2026-03", "2026-04", "2026-12")).toBeNull();
		// Each is optional: a maturity alone, past or ahead, needs no placed month.
		expect(depositMonthsProblem(undefined, "2025-01", "2026-12")).toBeNull();
		expect(depositMonthsProblem(undefined, "2030-01", "2026-12")).toBeNull();
		expect(depositMonthsProblem("2026-12", undefined, "2026-12")).toBeNull();
		expect(depositMonthsProblem(undefined, undefined, "2026-12")).toBeNull();
	});

	it("takes a deposit's rate from 0.00% to 15.00%, or none (#444)", () => {
		expect(rateProblem(null)).toBeNull();
		expect(rateProblem(0)).toBeNull();
		expect(rateProblem(385)).toBeNull();
		expect(rateProblem(FD_RATE_MAX)).toBeNull();
		expect(FD_RATE_MAX).toBe(1_500);
		expect(rateProblem(1_501)).toBe("rate");
		expect(rateProblem(5_000)).toBe("rate");
		expect(rateProblem(-1)).toBe("rate");
	});
});

describe("a matured fixed deposit (story 54; decision #282, 7)", () => {
	it("has matured once its maturity month has passed, not in it", () => {
		const fd = value({ maturity: "2026-11", rate: 385 });
		expect(maturedIn(fd, "2026-12")).toBe("2026-11");
		expect(maturedIn(fd, "2026-11")).toBeNull();
		expect(maturedIn(fd, "2026-10")).toBeNull();
	});

	it("says nothing without a maturity, or for EPF", () => {
		expect(maturedIn(value(), "2026-12")).toBeNull();
		expect(maturedIn(epf(), "2026-12")).toBeNull();
	});
});

describe("January's prompt for the new year's amounts (story 56)", () => {
	const sspn = value({
		kind: "sspn",
		paidThisYear: { year: 2026, amount: 300_000 },
	});

	it("asks in January for an item with only last year's amount", () => {
		expect(asksNewYear(sspn, "2027-01")).toBe(true);
		expect(
			asksNewYear(epf({ paidThisYear: { year: 2026, amount: 1 } }), "2027-01"),
		).toBe(true);
		// A taken-out figure alone counts too.
		expect(
			asksNewYear(
				value({
					kind: "sspn",
					takenOutThisYear: { year: 2026, amount: 50_000 },
				}),
				"2027-01",
			),
		).toBe(true);
	});

	it("asks only in January: not in December, nor from February", () => {
		expect(asksNewYear(sspn, "2026-12")).toBe(false);
		expect(asksNewYear(sspn, "2027-02")).toBe(false);
	});

	it("doesn't ask once this year's is given, nor for an item with none", () => {
		expect(
			asksNewYear(
				value({
					kind: "sspn",
					paidThisYear: { year: 2027, amount: 10_000 },
					takenOutThisYear: { year: 2026, amount: 50_000 },
				}),
				"2027-01",
			),
		).toBe(false);
		expect(asksNewYear(value({ kind: "prs" }), "2027-01")).toBe(false);
	});
});

describe("this year's amounts for the Tax relief page (story 23; decision #282, 6)", () => {
	const items: Item[] = [
		value({
			id: 1,
			kind: "sspn",
			paidThisYear: { year: 2026, amount: 300_000 },
		}),
		value({
			id: 2,
			kind: "sspn",
			paidThisYear: { year: 2026, amount: 200_000 },
			takenOutThisYear: { year: 2026, amount: 50_000 },
		}),
		value({
			id: 3,
			kind: "prs",
			paidThisYear: { year: 2026, amount: 250_000 },
		}),
		value({
			id: 4,
			kind: "prs",
			paidThisYear: { year: 2025, amount: 999_999 },
		}),
		epf({ paidThisYear: { year: 2026, amount: 1_200_000 } }),
		value({ id: 5, kind: "bank" }),
	];

	it("adds up each scheme's figures for this year, SSPN's paid in and taken out apart", () => {
		expect(paidInThisYear(items, "2026-12")).toEqual({
			sspn: { paidIn: 500_000, takenOut: 50_000 },
			prs: 250_000,
			epfVoluntary: 1_200_000,
		});
	});

	it("reads only this year's: another year's figure is left out", () => {
		expect(paidInThisYear(items, "2027-01")).toEqual({
			sspn: null,
			prs: null,
			epfVoluntary: null,
		});
		expect(paidInThisYear(items, "2025-06")).toEqual({
			sspn: null,
			prs: 999_999,
			epfVoluntary: null,
		});
	});

	it("tells nothing given from RM 0.00", () => {
		expect(paidInThisYear([], "2026-12")).toEqual({
			sspn: null,
			prs: null,
			epfVoluntary: null,
		});
		expect(
			paidInThisYear(
				[
					value({
						kind: "sspn",
						takenOutThisYear: { year: 2026, amount: 0 },
					}),
				],
				"2026-12",
			),
		).toEqual({
			sspn: { paidIn: 0, takenOut: 0 },
			prs: null,
			epfVoluntary: null,
		});
	});

	it("reads this month's year when none is given", () => {
		const year = new Date().getFullYear();
		expect(
			paidInThisYear([
				value({ kind: "prs", paidThisYear: { year, amount: 1 } }),
			]).prs,
		).toBe(1);
	});
});

describe("an edit takes off what the form no longer gives (#315)", () => {
	it("drops a deposit's rate and months, and an amount paid in, left out; keeps the rest", () => {
		const fd = value({ rate: 385, placed: "2026-03", maturity: "2027-03" });
		const { rate: _, ...entry } = fd;
		expect(edited(fd, { ...entry, maturity: "2027-06" })).toEqual({
			...entry,
			maturity: "2027-06",
		});
		const sspn = value({
			kind: "sspn",
			paidThisYear: { year: 2026, amount: 1 },
			takenOutThisYear: { year: 2026, amount: 2 },
		});
		const { id: _id, paidThisYear: _paid, ...rest } = sspn;
		expect(edited(sspn, rest)).toEqual({
			id: 1,
			kind: "sspn",
			name: "",
			asAt: "2026-12",
			value: 1_000_000,
			takenOutThisYear: { year: 2026, amount: 2 },
		});
	});
});

describe("the years a deposit's months offer (QA315-3)", () => {
	it("lists the maturity's years newest first, as the 'as at' and placed months do", () => {
		const asAt = yearsFor("2026-12");
		expect(asAt[0]).toBe(2026);
		expect(asAt).toEqual([...asAt].sort((a, b) => b - a));
		const maturity = maturityYears("2026-12");
		expect(maturity[0]).toBe(2036);
		expect(maturity.at(-1)).toBe(2017);
		expect(maturity).toEqual([...maturity].sort((a, b) => b - a));
	});

	it("keeps a saved maturity year outside them, in its place", () => {
		expect(maturityYears("2026-12", "2015-06").slice(-2)).toEqual([2017, 2015]);
		expect(maturityYears("2026-12", "2026-06")).toHaveLength(20);
	});
});
