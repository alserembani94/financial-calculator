// What a kind's form holds, checks and saves (#498), without the form: the screen's tests cover how
// it's shown.

import { describe, expect, it } from "vitest";
import { UNITS_KINDS, VALUE_KINDS } from "./index";
import {
	firstWrong,
	type OwnTyped,
	openingTyped,
	ownEntry,
	ownFormFor,
	ownProblems,
} from "./own-form";

const NOW = "2026-12";
const FORM_KINDS = [...VALUE_KINDS, ...UNITS_KINDS];
/** What each kind saves after its kind, name and "as at" month, with every field filled in. */
const FIELDS: Record<Kind, string[]> = {
	bank: ["value", "ownRate"],
	fd: ["value", "rate", "placed", "maturity"],
	asnb: ["value", "ownRate", "classB"],
	th: ["value", "ownRate"],
	sspn: ["value", "paidThisYear", "takenOutThisYear", "ownRate"],
	prs: ["value", "paidThisYear", "ownRate"],
	otherinvest: ["value", "ownRate"],
	property: ["value", "share"],
	vehicle: ["value", "share"],
	other: ["value"],
	unittrust: ["units", "price", "ownRate"],
	shares: ["units", "price", "ownRate"],
	gold: ["units", "price", "ownRate"],
};
type Kind = Parameters<typeof ownFormFor>[0];
type Item = NonNullable<Parameters<typeof ownFormFor>[1]>;

/** A form opened for a kind, with what's typed over its defaults. */
function opened(kind: Kind, part: Partial<OwnTyped> = {}, item?: Item) {
	const form = ownFormFor(kind, item, NOW);
	const typed = { ...openingTyped(form, item), ...part };
	const problems = ownProblems(form, typed, NOW);
	return {
		form,
		typed,
		problems,
		wrong: firstWrong(problems),
		entry: ownEntry(form, typed),
	};
}

describe("a kind's form on What you own (#498)", () => {
	it.each(FORM_KINDS)("%s: empty, it stops at the first amount", (kind) => {
		const { form, wrong, entry } = opened(kind);
		expect(wrong).toBe(form.byUnits ? "units" : "value");
		expect(entry).toBeNull();
	});

	it.each(FORM_KINDS)("%s: saves only its own kind's fields", (kind) => {
		const { wrong, entry } = opened(kind, {
			name: "  Mine ",
			value: 100_000,
			units: "10",
			price: "RM 2.50",
			share: "50",
			rate: 300,
			placed: { month: "03", year: "2026" },
			maturity: { month: "03", year: "2027" },
			classB: true,
			ownRate: 400,
			paid: 5_000,
			taken: 1_000,
		});
		expect(wrong).toBeUndefined();
		expect(entry).toMatchObject({ kind, name: "Mine", asAt: NOW });
		expect(Object.keys(entry ?? {}).slice(3)).toEqual(FIELDS[kind]);
	});

	it("opens an item as saved, and saves it back unchanged", () => {
		const items: Item[] = [
			{
				id: 1,
				kind: "fd",
				name: "Bank",
				asAt: "2025-11",
				value: 1_000_000,
				rate: 350,
				placed: "2025-11",
				maturity: "2027-11",
			},
			{
				id: 2,
				kind: "property",
				name: "",
				asAt: NOW,
				value: 50_000_000,
				share: 3333,
			},
			{ id: 3, kind: "gold", name: "", asAt: NOW, units: "1.5", price: "400" },
			{ id: 4, kind: "gold", name: "", asAt: NOW, value: 60_000 },
			{
				id: 5,
				kind: "sspn",
				name: "",
				asAt: NOW,
				value: 60_000,
				paidThisYear: { year: 2025, amount: 1_000 },
				takenOutThisYear: { year: 2026, amount: 500 },
			},
			{
				id: 6,
				kind: "asnb",
				name: "",
				asAt: NOW,
				value: 60_000,
				ownRate: 500,
				classB: true,
			},
		];
		for (const item of items) {
			const { id: _, ...saved } = item;
			const { wrong, entry } = opened(item.kind as Kind, {}, item);
			expect(wrong).toBeUndefined();
			expect(entry).toEqual(saved);
		}
	});

	it("puts this year's amount in place of an earlier year's once it's typed", () => {
		const item: Item = {
			id: 1,
			kind: "sspn",
			name: "",
			asAt: NOW,
			value: 60_000,
			paidThisYear: { year: 2025, amount: 1_000 },
		};
		expect(opened("sspn", { paid: 200 }, item).entry).toMatchObject({
			paidThisYear: { year: 2026, amount: 200 },
		});
	});

	it("says what's wrong with units × price on the price", () => {
		const price = (units: string, each: string) =>
			opened("shares", { units, price: each }).problems.price;
		expect(price("0.0001", "0.0001")).toBe("total-zero");
		expect(price("99999999", "99999")).toBe("total-too-large");
		expect(price("x", "2")).toBeNull();
		expect(price("1", "x")).toBe("not-number");
	});

	it("stops at the fields in the form's order", () => {
		const far = { month: "01", year: "2027" };
		const all = {
			value: 0,
			asAt: far,
			rate: -1,
			placed: far,
			maturity: far,
		};
		const value = 100;
		const asAt = { month: "12", year: "2026" };
		const rate = null;
		const placed = asAt;
		expect(opened("fd", all).wrong).toBe("value");
		expect(opened("fd", { ...all, value }).wrong).toBe("asAt");
		expect(opened("fd", { ...all, value, asAt }).wrong).toBe("rate");
		expect(opened("fd", { ...all, value, asAt, rate }).wrong).toBe("placed");
		expect(opened("fd", { value, placed, maturity: asAt }).wrong).toBe(
			"maturity",
		);
	});
});
