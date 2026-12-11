import { describe, expect, it } from "vitest";
import { formatBasisPoints, formatRinggit } from "./money";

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

describe("formatBasisPoints", () => {
	it("gives two decimals", () => {
		expect(formatBasisPoints(520)).toBe("5.20%");
		expect(formatBasisPoints(-0)).toBe("0.00%");
		expect(formatBasisPoints(4951)).toBe("49.51%");
		expect(formatBasisPoints(0)).toBe("0.00%");
		expect(formatBasisPoints(-1000)).toBe("-10.00%");
	});

	it("groups thousands, as amounts do", () => {
		expect(formatBasisPoints(23429080)).toBe("234,290.80%");
		expect(formatBasisPoints(-100000)).toBe("-1,000.00%");
	});

	it("rejects a fraction of a basis point", () => {
		expect(() => formatBasisPoints(10.5)).toThrow("whole basis points");
	});
});
