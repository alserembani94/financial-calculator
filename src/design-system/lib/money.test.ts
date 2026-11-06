import { describe, expect, it } from "vitest";
import { formatRinggit } from "./money";

const nbsp = " ";

describe("formatRinggit", () => {
	it("formats sen as ringgit with a no-break space, commas and two decimals", () => {
		expect(formatRinggit(426820)).toBe(`RM${nbsp}4,268.20`);
	});

	it("drops sen for whole-ringgit display", () => {
		expect(formatRinggit(39000000, { whole: true })).toBe(`RM${nbsp}390,000`);
	});

	it("formats zero", () => {
		expect(formatRinggit(0)).toBe(`RM${nbsp}0.00`);
	});

	it("rejects a fraction of a sen", () => {
		expect(() => formatRinggit(10.5)).toThrow("whole sen");
	});
});
