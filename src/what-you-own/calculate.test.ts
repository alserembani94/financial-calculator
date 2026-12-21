// The What you own calculation (#307) and the checks an item passes: whole sen in and out, every
// figure worked by hand.

import { describe, expect, it } from "vitest";
import { ACCESS_GROUPS } from "#/guides/savings-kinds";
import { whatYouOwn } from "./calculate";
import {
	asAtProblem,
	edited,
	isFormKind,
	isThing,
	isUnitsKind,
	isValueKind,
	KINDS,
	PICKER_GROUPS,
	pickerGroupOf,
	UNITS_KINDS,
	VALUE_KINDS,
	VALUE_MAX,
	VALUE_MIN,
	type ValueItem,
	valueMin,
	valueProblem,
} from "./index";

const item = (
	id: number,
	value: number,
	kind: ValueItem["kind"] = "bank",
): ValueItem => ({
	id,
	kind,
	name: "",
	asAt: "2026-12",
	value,
});

describe("whatYouOwn (#307)", () => {
	it("owns nothing with nothing listed", () => {
		expect(whatYouOwn([]).own).toBe(0);
	});

	it("adds every item's value as typed, to the sen", () => {
		// RM 1,234.56 + RM 0.01 + RM 250,000.00 = RM 251,234.57.
		expect(
			whatYouOwn([
				item(1, 123_456),
				item(2, 1, "fd"),
				item(3, 25_000_000, "property"),
			]).own,
		).toBe(25_123_457);
	});

	it("adds values at different dates as typed, never grown to today", () => {
		const old = { ...item(1, 100_000), asAt: "2024-01" };
		expect(whatYouOwn([old, item(2, 100_000)]).own).toBe(200_000);
	});

	it("stays exact in whole sen at the most a full list can hold: 50 items of RM 100,000,000.00", () => {
		const items = Array.from({ length: 50 }, (_, i) => item(i + 1, VALUE_MAX));
		// RM 5,000,000,000.00, well within a safe integer.
		expect(whatYouOwn(items).own).toBe(500_000_000_000);
		expect(Number.isSafeInteger(whatYouOwn(items).own)).toBe(true);
	});

	it("doesn't change the list it's given", () => {
		const items = Object.freeze([item(1, 500), item(2, 700)]);
		whatYouOwn(items);
		expect(items.map(({ value }) => value)).toEqual([500, 700]);
	});
});

describe("the kinds (#307, copy §9)", () => {
	it("are the 14 the spec lists, in three picker groups, in the picker's order", () => {
		expect(PICKER_GROUPS).toEqual({
			money: ["bank", "fd", "epf", "asnb", "th", "sspn", "prs"],
			investments: ["unittrust", "shares", "gold", "otherinvest"],
			things: ["property", "vehicle", "other"],
		});
		expect(KINDS).toHaveLength(14);
		expect(new Set(KINDS).size).toBe(14);
	});

	it("are the savings guide's kinds, so a link from one to the other never misses", () => {
		expect([...KINDS].sort()).toEqual(
			Object.values(ACCESS_GROUPS).flat().sort(),
		);
	});

	it("can be added as one value, all but EPF (#311) and the units × price kinds (#310)", () => {
		expect(KINDS.filter((kind) => !isValueKind(kind))).toEqual([
			"epf",
			"unittrust",
			"shares",
			"gold",
		]);
		expect(VALUE_KINDS).toHaveLength(10);
		expect(isValueKind("car")).toBe(false);
		expect(isValueKind(undefined)).toBe(false);
	});

	it("are added as units × price for unit trusts, shares and gold (#310); every kind but EPF can be added (#311)", () => {
		expect(UNITS_KINDS).toEqual(["unittrust", "shares", "gold"]);
		expect(KINDS.filter(isUnitsKind)).toEqual(["unittrust", "shares", "gold"]);
		expect(KINDS.filter((kind) => !isFormKind(kind))).toEqual(["epf"]);
		expect(isUnitsKind("asnb")).toBe(false);
		expect(isFormKind("car")).toBe(false);
	});

	it("are things in the Things group only: their value is what they'd sell for", () => {
		expect(KINDS.filter(isThing)).toEqual(["property", "vehicle", "other"]);
		expect(pickerGroupOf("otherinvest")).toBe("investments");
		expect(pickerGroupOf("prs")).toBe("money");
	});
});

describe("the checks (#307, copy §10.3)", () => {
	it("takes a value above RM 0.00 up to RM 100,000,000.00", () => {
		expect([VALUE_MIN, VALUE_MAX]).toEqual([1, 10_000_000_000]);
		expect(valueProblem(null)).toBe("empty");
		expect(valueProblem(0)).toBe("zero");
		expect(valueProblem(1)).toBeNull();
		expect(valueProblem(10_000_000_000)).toBeNull();
		expect(valueProblem(10_000_000_001)).toBe("too-large");
	});

	it("takes RM 0.00 for a bank account only, an empty account still kept (#450)", () => {
		expect(KINDS.filter((kind) => valueMin(kind) === 0)).toEqual(["bank"]);
		expect(KINDS.filter((kind) => valueMin(kind) === VALUE_MIN)).toEqual(
			KINDS.filter((kind) => kind !== "bank"),
		);
		expect(valueProblem(0, valueMin("bank"))).toBeNull();
		expect(valueProblem(-1, valueMin("bank"))).toBe("negative");
		expect(valueProblem(0, valueMin("fd"))).toBe("zero");
		expect(valueProblem(10_000_000_001, valueMin("bank"))).toBe("too-large");
	});

	it("takes this month or an earlier one as at, never a later one", () => {
		expect(asAtProblem("2026-12", "2026-12")).toBeNull();
		expect(asAtProblem("2026-11", "2026-12")).toBeNull();
		expect(asAtProblem("2016-01", "2026-12")).toBeNull();
		expect(asAtProblem("2027-01", "2026-12")).toBe("future");
		// Months compare as months, not as numbers: October is after September.
		expect(asAtProblem("2026-10", "2026-09")).toBe("future");
	});
});

describe("an edit (#310, CR310-3)", () => {
	it("takes the form's fields over the item's, and keeps a field set elsewhere", () => {
		// A field the form doesn't show, as a later ticket sets one (spec #306's loan link).
		const kept = {
			id: 7,
			kind: "unittrust",
			name: "Fund",
			asAt: "2026-01",
			units: "10",
			price: "1",
			loanId: 3,
		} as const;
		const after = edited(kept, {
			kind: "unittrust",
			name: "",
			asAt: "2026-12",
			units: "12.5",
			price: "0.7321",
		});
		expect(after).toEqual({
			id: 7,
			kind: "unittrust",
			name: "",
			asAt: "2026-12",
			units: "12.5",
			price: "0.7321",
			loanId: 3,
		});
		// The item it was given is left as it was.
		expect(kept.units).toBe("10");
		expect(
			edited(item(2, 500, "property"), {
				kind: "property",
				name: "Flat",
				asAt: "2026-11",
				value: 900,
			}),
		).toEqual({ ...item(2, 900, "property"), name: "Flat", asAt: "2026-11" });
	});
});
