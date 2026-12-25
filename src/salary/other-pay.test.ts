// Allowances, overtime and commission as storage gives them back (#563).

import { describe, expect, it } from "vitest";
import { otherPayFrom } from "./other-pay";

const meal = { id: 1, kind: "meal", amount: 20_000, epf: true, taxed: false };
const overtime = { id: 2, kind: "overtime", amount: 30_000 };
const other = (id: number, more: Record<string, unknown> = {}) => ({
	id,
	kind: "allowance",
	amount: 10_000,
	epf: false,
	taxed: true,
	...more,
});

describe("saved other pay", () => {
	it("reads back each kind of item as saved, in order", () => {
		const items = [overtime, meal, other(3, { name: "Site" })];
		expect(otherPayFrom(items)).toEqual(items);
	});

	it.each([
		["nothing saved", undefined],
		["not a list", { 0: meal }],
	])("%s: none", (_, value) => {
		expect(otherPayFrom(value)).toEqual([]);
	});

	it.each([
		["not an item", null],
		["an unknown kind", { ...meal, id: 9, kind: "bonus" }],
		["a kind from the prototype chain", { ...meal, id: 9, kind: "toString" }],
		["no id", { ...meal, kind: "parking", id: undefined }],
		["an id used already", { ...other(1) }],
		["an amount of 0", other(9, { amount: 0 })],
		["part of a sen", other(9, { amount: 100.5 })],
		["an amount as text", other(9, { amount: "10000" })],
		["one sen above RM100,000", other(9, { amount: 10_000_001 })],
		["an EPF answer missing", other(9, { epf: undefined })],
		["a tax answer that isn't yes or no", other(9, { taxed: "no" })],
	])("drops %s, and keeps the rest", (_, broken) => {
		expect(otherPayFrom([meal, broken, overtime])).toEqual([meal, overtime]);
	});

	it("takes RM100,000, the most", () => {
		const most = other(1, { amount: 10_000_000 });
		expect(otherPayFrom([most])).toEqual([most]);
	});

	it("keeps five other allowances and one of each other kind", () => {
		const six = [1, 2, 3, 4, 5, 6].map((id) => other(id));
		expect(otherPayFrom(six)).toEqual(six.slice(0, 5));
		expect(otherPayFrom([meal, { ...meal, id: 7 }])).toEqual([meal]);
		expect(otherPayFrom([overtime, { ...overtime, id: 7 }])).toEqual([
			overtime,
		]);
	});

	it("cleans a name as the site does, and only an other allowance has one", () => {
		const [long, blank, named] = otherPayFrom([
			other(1, { name: `  ${"a".repeat(41)}` }),
			other(2, { name: "   " }),
			{ ...meal, id: 3, name: "Lunch" },
		]);
		expect(long).toMatchObject({ name: "a".repeat(40) });
		expect(blank).not.toHaveProperty("name");
		expect(named).not.toHaveProperty("name");
	});
});
