// What's kept for projections (#316): What you own's record at version 5 with the person's own rate
// on an item and ASNB's Class B answer, each checked on its own when read back, and a version-4
// record read as it is.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type EpfItem, edited, type UnitsItem, type ValueItem } from "./index";
import {
	clearWhatYouOwn,
	loadWhatYouOwn,
	saveWhatYouOwn,
	WHAT_YOU_OWN_VERSION,
	whatYouOwnStorageKey,
} from "./storage";

const put = (value: unknown) =>
	localStorage.setItem(whatYouOwnStorageKey, JSON.stringify(value));
const kept = () =>
	JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
		version: number;
	} | null;

const value = (more: Partial<ValueItem> = {}): ValueItem => ({
	id: 1,
	kind: "asnb",
	name: "",
	asAt: "2026-12",
	value: 2_000_000,
	...more,
});
const units: UnitsItem = {
	id: 2,
	kind: "unittrust",
	name: "",
	asAt: "2026-12",
	units: "1000",
	price: "1.25",
	ownRate: -350,
};
const epf: EpfItem = {
	id: 3,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
	enteredOn: "2026-12-01",
	ownRate: 250,
};

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clearWhatYouOwn();
	localStorage.clear();
});

describe("What you own's record with projections (#316)", () => {
	it("is version 5, and keeps an own rate (below zero on a market item) and Class B as saved", () => {
		expect(WHAT_YOU_OWN_VERSION).toBe(5);
		const items = [
			value({ classB: true, ownRate: 500 }),
			units,
			epf,
			value({ id: 4, kind: "prs", ownRate: -5000 }),
			value({ id: 5, kind: "bank", ownRate: 1500 }),
			value({ id: 6, kind: "unittrust", ownRate: 5000 }),
		];
		expect(saveWhatYouOwn(items)).toBe(true);
		expect(kept()).toEqual({ version: 5, items });
		expect(loadWhatYouOwn()).toEqual({ items, blocked: false });
	});

	it("reads a version-4 record as it is: nothing in it has these fields", () => {
		const items = [value(), value({ id: 2, kind: "fd", rate: 385 })];
		put({ version: 4, items });
		expect(loadWhatYouOwn()).toEqual({ items, blocked: false });
		expect(saveWhatYouOwn(items)).toBe(true);
		expect(kept()?.version).toBe(5);
	});

	it("drops a rate or a Class B answer that doesn't read, on its own, keeping the item", () => {
		const plain = value();
		for (const bad of [
			{ ownRate: -1 },
			{ ownRate: 5001 },
			{ ownRate: 4.5 },
			{ ownRate: "450" },
			{ classB: "yes" },
			{ classB: false },
		]) {
			put({ version: 5, items: [{ ...plain, ...bad }] });
			expect(loadWhatYouOwn().items, JSON.stringify(bad)).toEqual([plain]);
		}
		// A market item takes down to -50.00%, not below, and up to 50.00%, not above.
		const prs = value({ kind: "prs" });
		put({ version: 5, items: [{ ...prs, ownRate: -5001 }] });
		expect(loadWhatYouOwn().items).toEqual([prs]);
		put({ version: 5, items: [{ ...prs, ownRate: 5001 }] });
		expect(loadWhatYouOwn().items).toEqual([prs]);
		// Deposits and schemes take up to 15.00%, not above (#444).
		const { ownRate: _, ...epfPlain } = epf;
		for (const item of [
			value({ kind: "bank" }),
			value({ kind: "asnb" }),
			value({ kind: "th" }),
			value({ kind: "sspn" }),
			epfPlain,
		]) {
			put({ version: 5, items: [{ ...item, ownRate: 1501 }] });
			expect(loadWhatYouOwn().items, item.kind).toEqual([item]);
		}
		// EPF takes 0.00% or more; a deposit uses its own rate, never an own rate; things none.
		put({ version: 5, items: [{ ...epf, ownRate: -1 }] });
		expect(loadWhatYouOwn().items).toEqual(
			[{ ...epf, ownRate: undefined }].map(({ ownRate: _, ...rest }) => rest),
		);
		for (const kind of ["fd", "property", "vehicle", "other"] as const) {
			put({ version: 5, items: [{ ...value({ kind }), ownRate: 300 }] });
			expect(loadWhatYouOwn().items, kind).toEqual([value({ kind })]);
		}
		// Class B is ASNB's only.
		put({ version: 5, items: [{ ...value({ kind: "th" }), classB: true }] });
		expect(loadWhatYouOwn().items).toEqual([value({ kind: "th" })]);
	});

	it("an edit that leaves the rate or Class B out takes it off (Use the published record)", () => {
		const before = value({ ownRate: 400, classB: true });
		const { ownRate: _o, classB: _c, id: _i, ...entry } = before;
		expect(edited(before, entry)).toEqual(value());
	});
});
