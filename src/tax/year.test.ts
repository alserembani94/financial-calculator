// Which year the Tax relief page opens on (#290), on fixed dates.

import { describe, expect, it } from "vitest";
import { LATEST_YEAR } from "#/breakdown";
import { openingYear } from "./year";

/** A local date: the page reads the device's own calendar. */
const on = (year: number, month: number, day: number) =>
	new Date(year, month - 1, day, 12);

describe("the year the page opens on", () => {
	it("from 1 January to 30 April: the year before, with the filing line", () => {
		for (const day of [on(2026, 1, 1), on(2026, 2, 28), on(2026, 4, 30)])
			expect(openingYear(day)).toEqual({ year: 2025, filing: 2025 });
		// The first minute of the year, and the last of April.
		expect(openingYear(new Date(2026, 0, 1, 0, 0))).toEqual({
			year: 2025,
			filing: 2025,
		});
		expect(openingYear(new Date(2026, 3, 30, 23, 59))).toEqual({
			year: 2025,
			filing: 2025,
		});
	});

	it("from 1 May: the latest year, with no filing line", () => {
		for (const day of [
			on(2026, 5, 1),
			new Date(2026, 4, 1, 0, 0),
			on(2026, 12, 12),
			on(2026, 12, 31),
		])
			expect(openingYear(day)).toEqual({ year: LATEST_YEAR, filing: null });
	});

	it("in 2027's filing season: 2026, whose rules are law", () => {
		expect(openingYear(on(2027, 2, 15))).toEqual({ year: 2026, filing: 2026 });
	});

	it("never a year whose rules Petawang doesn't have", () => {
		// 2027's season after the latest year's: 2028's filing year isn't offered.
		expect(openingYear(on(2029, 3, 1))).toEqual({
			year: LATEST_YEAR,
			filing: null,
		});
		// Before the first year: 2024 isn't offered either.
		expect(openingYear(on(2025, 3, 1))).toEqual({
			year: LATEST_YEAR,
			filing: null,
		});
	});
});
