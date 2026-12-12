// Units × price (#310): decimal strings read without floating point, and only their product
// rounded to the sen, once, half up. Every figure worked by hand.

import { describe, expect, it } from "vitest";
import { formatRinggit } from "#/design-system";
import { itemValue, whatYouOwn } from "./calculate";
import type { UnitsItem } from "./index";
import {
	DECIMALS_MAX,
	formatPrice,
	formatQuantity,
	formatSen,
	isDecimal,
	productProblem,
	productSen,
	readDecimal,
	readUnits,
	unitsValue,
} from "./units";

/** A number that reads, for the product's tests. */
const num = (text: string) => {
	const read = readDecimal(text);
	if (!isDecimal(read)) throw new Error(`${text} doesn't read`);
	return read;
};

describe("readDecimal (#310)", () => {
	it("takes up to 4 decimal places, kept as text and in ten-thousandths", () => {
		expect(DECIMALS_MAX).toBe(4);
		expect(readDecimal("20")).toEqual({ text: "20", scaled: 200_000n });
		expect(readDecimal("12.5")).toEqual({ text: "12.5", scaled: 125_000n });
		expect(readDecimal("0.0001")).toEqual({ text: "0.0001", scaled: 1n });
		expect(readDecimal("9999999.9999")).toEqual({
			text: "9999999.9999",
			scaled: 99_999_999_999n,
		});
		expect(readDecimal("1.2345")).toEqual({ text: "1.2345", scaled: 12_345n });
	});

	it("says more than 4 decimal places, but ignores zeros after the 4th", () => {
		expect(readDecimal("0.00001")).toEqual({ problem: "decimals" });
		expect(readDecimal("1.23456")).toEqual({ problem: "decimals" });
		expect(readDecimal("512.400000")).toEqual({
			text: "512.4",
			scaled: 5_124_000n,
		});
		expect(readDecimal("1.00000")).toEqual({ text: "1", scaled: 10_000n });
	});

	it("keeps a number without commas, leading zeros or trailing decimal zeros", () => {
		expect(readDecimal("007.50")).toEqual({ text: "7.5", scaled: 75_000n });
		expect(readDecimal("12,500.25")).toEqual({
			text: "12500.25",
			scaled: 125_002_500n,
		});
		expect(readDecimal("1,234,567")).toMatchObject({ text: "1234567" });
		expect(readDecimal(" .5 ")).toEqual({ text: "0.5", scaled: 5_000n });
		expect(readDecimal("5.")).toEqual({ text: "5", scaled: 50_000n });
		expect(readDecimal("0.035")).toEqual({ text: "0.035", scaled: 350n });
	});

	it("says what isn't a number: empty, letters, a lone point, commas out of place, two points", () => {
		for (const typed of [
			"",
			"   ",
			".",
			"abc",
			"12a",
			"1,23",
			"12,34.5",
			"1.2.3",
			"1e3",
			"0x10",
			"Infinity",
			"NaN",
			"--5",
			"+5",
			"١٢",
			"RM 5",
		])
			expect(readDecimal(typed), typed).toEqual({ problem: "not-number" });
	});

	it("says 0 and anything below it isn't above 0", () => {
		for (const typed of ["0", "0.0000", "000", "-5", "−5", "- 0.5", "-0"])
			expect(readDecimal(typed), typed).toEqual({
				problem: "not-above-zero",
			});
	});

	it("takes RM before a price only", () => {
		expect(readDecimal("RM 3.50", { ringgit: true })).toEqual({
			text: "3.5",
			scaled: 35_000n,
		});
		expect(readDecimal("rm3.5", { ringgit: true })).toMatchObject({
			text: "3.5",
		});
		expect(readDecimal("RM", { ringgit: true })).toEqual({
			problem: "not-number",
		});
		expect(readDecimal("RM 3.50")).toEqual({ problem: "not-number" });
	});

	it("reads a number of any length exactly, never through a floating-point number", () => {
		expect(readDecimal("12345678901234567890.1234")).toEqual({
			text: "12345678901234567890.1234",
			scaled: 123_456_789_012_345_678_901_234n,
		});
	});
});

describe("the product, rounded to the sen once, half up (#310)", () => {
	it("is exact where floating point isn't: 0.1 × 0.3 is RM 0.03, and 3 units at RM 0.10 is RM 0.30", () => {
		// 0.1 * 3 in floating point is 0.30000000000000004.
		expect(productSen(num("3"), num("0.1"))).toBe(30n);
		expect(productSen(num("0.1"), num("0.3"))).toBe(3n);
		// Half a sen exactly, where floating point falls just under it: 1.005 * 100 is
		// 100.49999999999999, and 0.285 * 100 is 28.499999999999996. Both round up here.
		expect(productSen(num("1"), num("1.005"))).toBe(101n);
		expect(productSen(num("0.285"), num("1"))).toBe(29n);
	});

	it("rounds half a sen up, and anything below it down", () => {
		// 1 × RM 0.005 = half a sen: up to 1 sen.
		expect(productSen(num("1"), num("0.005"))).toBe(1n);
		// 1 × RM 0.0049 = 0.49 sen: down to 0.
		expect(productSen(num("1"), num("0.0049"))).toBe(0n);
		// 3 × RM 0.005 = RM 0.015, 1.5 sen: up to 2.
		expect(productSen(num("3"), num("0.005"))).toBe(2n);
		// 1.0001 × RM 0.5 = RM 0.50005: 50.005 sen, down to 50.
		expect(productSen(num("1.0001"), num("0.5"))).toBe(50n);
		// 0.0001 × 0.0001 = RM 0.00000001: 0 sen.
		expect(productSen(num("0.0001"), num("0.0001"))).toBe(0n);
		// 2.5 × RM 0.0101 = RM 0.02525, 2.525 sen: up to 3. Rounding the price first, to RM 0.01,
		// would give 2.5 × 1 sen instead: only the product rounds.
		expect(productSen(num("2.5"), num("0.0101"))).toBe(3n);
		// 4,268.2 g at RM 512.4567 = RM 2,187,267.68694: 218,726,768.694 sen, up.
		expect(productSen(num("4268.2"), num("512.4567"))).toBe(218_726_769n);
		// 7 × RM 0.0005 = RM 0.0035: 0.35 sen, down; 15 × RM 0.0005 = 0.75 sen, up.
		expect(productSen(num("7"), num("0.0005"))).toBe(0n);
		expect(productSen(num("15"), num("0.0005"))).toBe(1n);
		// Exactly half a sen over: 0.25 × RM 0.10 = 2.5 sen, up to 3; 0.0001 × RM 50 = 0.5 sen, up
		// to 1. Just under: 2.25 × RM 0.01 = 2.25 sen, down to 2; 0.0001 × RM 49.9999 = 0.499999 sen,
		// down to 0. Just over: 0.5 × RM 0.0101 = 0.505 sen, up to 1.
		expect(productSen(num("0.25"), num("0.1"))).toBe(3n);
		expect(productSen(num("0.0001"), num("50"))).toBe(1n);
		expect(productSen(num("2.25"), num("0.01"))).toBe(2n);
		expect(productSen(num("0.0001"), num("49.9999"))).toBe(0n);
		expect(productSen(num("0.5"), num("0.0101"))).toBe(1n);
	});

	it("is exact at the largest values: 9,999,999.9999 × 9,999,999.9999", () => {
		// 99,999,999,999 × 99,999,999,999 = 9,999,999,999,800,000,000,001 in 10^-8 ringgit, which
		// is 9,999,999,999,800,000.000001 sen: down to 9,999,999,999,800,000.
		expect(productSen(num("9999999.9999"), num("9999999.9999"))).toBe(
			9_999_999_999_800_000n,
		);
		expect(
			productSen(num("9999999.9999"), num("9999999.9999")) >
				BigInt(Number.MAX_SAFE_INTEGER),
		).toBe(true);
	});

	it("is an item's value above RM 0.00 and up to RM 100,000,000.00", () => {
		expect(productProblem(0n)).toBe("zero");
		expect(productProblem(1n)).toBeNull();
		expect(productProblem(10_000_000_000n)).toBeNull();
		expect(productProblem(10_000_000_001n)).toBe("too-large");
		// 9,999,999.9999 × RM 10 = RM 99,999,999.999: rounds up to exactly the most an item takes.
		expect(unitsValue("9999999.9999", "10")).toBe(10_000_000_000);
		// One ten-thousandth more on the price is RM 100,000,000.999…: past it.
		expect(unitsValue("9999999.9999", "10.0001")).toBeNull();
		// The least: 1 unit at RM 0.005 rounds up to 1 sen; at RM 0.0049 it's nothing.
		expect(unitsValue("1", "0.005")).toBe(1);
		expect(unitsValue("1", "0.0049")).toBeNull();
		expect(unitsValue("0.0001", "100")).toBe(1);
	});

	it("reads units and a price as typed, with what's wrong with each, and their product", () => {
		expect(readUnits("1,000", "RM 1.2345")).toEqual({
			units: { text: "1000", scaled: 10_000_000n },
			price: { text: "1.2345", scaled: 12_345n },
			sen: 123_450n,
			total: null,
		});
		expect(readUnits("", "0")).toEqual({
			units: { problem: "not-number" },
			price: { problem: "not-above-zero" },
			sen: null,
			total: null,
		});
		expect(readUnits("1.00001", "2")).toMatchObject({
			units: { problem: "decimals" },
			sen: null,
		});
		expect(readUnits("100000000", "1.01")).toMatchObject({
			sen: 10_100_000_000n,
			total: "too-large",
		});
		expect(readUnits("1", "0.001")).toMatchObject({ sen: 0n, total: "zero" });
		// Units take no "RM".
		expect(readUnits("RM 5", "1").units).toEqual({ problem: "not-number" });
	});

	it("is the item's value in the total: whole sen, exact", () => {
		const gold: UnitsItem = {
			id: 1,
			kind: "gold",
			name: "",
			asAt: "2026-12",
			units: "20",
			price: "512.4",
		};
		const fund: UnitsItem = {
			...gold,
			id: 2,
			kind: "unittrust",
			units: "1250.5",
			price: "0.7321",
		};
		// 20 × 512.40 = RM 10,248.00; 1,250.5 × 0.7321 = RM 915.49105, down to RM 915.49.
		expect(itemValue(gold)).toBe(1_024_800);
		expect(itemValue(fund)).toBe(91_549);
		expect(
			whatYouOwn([
				gold,
				fund,
				{ id: 3, kind: "bank", name: "", asAt: "2026-12", value: 1 },
			]),
		).toEqual({ own: 1_116_350 });
	});
});

describe("showing units, prices and products (#310, copy §5)", () => {
	it("groups units as typed, with their decimals", () => {
		expect(formatQuantity("20")).toBe("20");
		expect(formatQuantity("1250.5")).toBe("1,250.5");
		expect(formatQuantity("1234567.1234")).toBe("1,234,567.1234");
		expect(formatQuantity("0.0001")).toBe("0.0001");
		expect(formatQuantity("100")).toBe("100");
		expect(formatQuantity("1000")).toBe("1,000");
	});

	it("shows a price as an amount: at least two decimals, up to four", () => {
		expect(formatPrice("3")).toBe("RM 3.00");
		expect(formatPrice("3.5")).toBe("RM 3.50");
		expect(formatPrice("0.035")).toBe("RM 0.035");
		expect(formatPrice("512.4567")).toBe("RM 512.4567");
		expect(formatPrice("1234.5")).toBe("RM 1,234.50");
		// As formatRinggit shows the same amount, where it has two decimals.
		expect(formatPrice("1234.5")).toBe(formatRinggit(123_450));
	});

	it("shows whole sen as formatRinggit does, and exactly past the safest whole number", () => {
		for (const sen of [0, 1, 99, 100, 123_456, 10_000_000_000, 987_654_321])
			expect(formatSen(BigInt(sen))).toBe(formatRinggit(sen));
		expect(formatSen(9_999_999_999_800_000n)).toBe("RM 99,999,999,998,000.00");
		expect(formatSen(123_456_789_012_345_678_901n)).toBe(
			"RM 1,234,567,890,123,456,789.01",
		);
	});
});
