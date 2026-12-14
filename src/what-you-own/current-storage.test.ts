// What's kept for keeping What you own current (#315): What you own's record at version 4 with a
// fixed deposit's rate and months and the year's amounts paid in and taken out, each checked on its
// own when read back; a version-3 record read as it is; the 50-item limit, blocked storage and
// Clear saved details with them; and Clear saved details clearing the Simulator's settings (story
// 59) under the key named for #317.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clear } from "#/salary/storage";
import { clearSimulator, simulatorStorageKey } from "#/simulator/storage";
import { paidInThisYear } from "./current";
import type { EpfItem, ValueItem } from "./index";
import {
	clearWhatYouOwn,
	isFull,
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
		items: Record<string, unknown>[];
	} | null;

const fd = (more: Partial<ValueItem> = {}): ValueItem => ({
	id: 1,
	kind: "fd",
	name: "12-month FD",
	asAt: "2026-09",
	value: 5_000_000,
	rate: 385,
	placed: "2026-03",
	maturity: "2027-03",
	...more,
});
const sspn = (more: Partial<ValueItem> = {}): ValueItem => ({
	id: 2,
	kind: "sspn",
	name: "",
	asAt: "2026-12",
	value: 1_200_000,
	paidThisYear: { year: 2026, amount: 300_000 },
	takenOutThisYear: { year: 2026, amount: 50_000 },
	...more,
});
const epf: EpfItem = {
	id: 3,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
	enteredOn: "2026-12-01",
	paidThisYear: { year: 2026, amount: 1_200_000 },
};

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clearWhatYouOwn();
	localStorage.clear();
});

describe("What you own's record with what keeps it current (#315)", () => {
	it("is version 4 or later (5 with #316's projections), and keeps a deposit's rate and months and the year's amounts as saved", () => {
		expect(WHAT_YOU_OWN_VERSION).toBeGreaterThanOrEqual(4);
		const items = [fd(), sspn(), epf];
		expect(saveWhatYouOwn(items)).toBe(true);
		expect(kept()).toEqual({ version: WHAT_YOU_OWN_VERSION, items });
		expect(loadWhatYouOwn()).toEqual({ items, blocked: false });
	});

	it("reads a version-3 record as it is: nothing in it has these fields", () => {
		const items = [
			fd({ rate: undefined, placed: undefined, maturity: undefined }),
		].map(({ rate: _r, placed: _p, maturity: _m, ...item }) => item);
		put({ version: 3, items });
		expect(loadWhatYouOwn()).toEqual({ items, blocked: false });
		expect(saveWhatYouOwn(items)).toBe(true);
		expect(kept()?.version).toBe(WHAT_YOU_OWN_VERSION);
	});

	it("drops each field that doesn't read on its own, keeping the item", () => {
		const base = fd({
			rate: undefined,
			placed: undefined,
			maturity: undefined,
		});
		const { rate: _r, placed: _p, maturity: _m, ...plain } = base;
		for (const bad of [
			{ rate: -1 },
			{ rate: 5_001 },
			{ rate: 3.85 },
			{ rate: "385" },
			{ placed: "2027-01" },
			{ placed: "March" },
			{ maturity: "2026-13" },
			{ maturity: "2037-01" },
		]) {
			put({ version: 4, items: [{ ...plain, ...bad }] });
			expect(loadWhatYouOwn().items, JSON.stringify(bad)).toEqual([plain]);
		}
		// A maturity in or before the month it was placed is dropped; the placed month stays.
		put({
			version: 4,
			items: [{ ...plain, placed: "2026-03", maturity: "2026-03" }],
		});
		expect(loadWhatYouOwn().items).toEqual([{ ...plain, placed: "2026-03" }]);
		// The furthest maturity kept: 10 years ahead.
		put({ version: 4, items: [{ ...plain, maturity: "2036-12" }] });
		expect(loadWhatYouOwn().items).toEqual([{ ...plain, maturity: "2036-12" }]);
	});

	it("drops a year's amount that doesn't read: a year ahead, not whole, or an amount out of range", () => {
		const { paidThisYear: _p, takenOutThisYear: _t, ...plain } = sspn();
		for (const bad of [
			{ year: 2027, amount: 1 },
			{ year: 1999, amount: 1 },
			{ year: 2026.5, amount: 1 },
			{ year: 2026, amount: -1 },
			{ year: 2026, amount: 1.5 },
			{ year: 2026, amount: 10_000_000_001 },
			{ amount: 1 },
			"300000",
		]) {
			put({
				version: 4,
				items: [{ ...plain, paidThisYear: bad, takenOutThisYear: bad }],
			});
			expect(loadWhatYouOwn().items, JSON.stringify(bad)).toEqual([plain]);
		}
		// Last year's stays, labelled with its year; 0.00 is a figure.
		const last = { year: 2025, amount: 0 };
		put({ version: 4, items: [{ ...plain, paidThisYear: last }] });
		expect(loadWhatYouOwn().items).toEqual([{ ...plain, paidThisYear: last }]);
	});

	it("keeps each field only on its own kinds: a rate on a bank account, or taken out on PRS, isn't read", () => {
		put({
			version: 4,
			items: [
				{
					id: 1,
					kind: "bank",
					name: "",
					asAt: "2026-12",
					value: 100,
					rate: 300,
					maturity: "2027-01",
					paidThisYear: { year: 2026, amount: 1 },
				},
				{
					id: 2,
					kind: "prs",
					name: "",
					asAt: "2026-12",
					value: 100,
					paidThisYear: { year: 2026, amount: 1 },
					takenOutThisYear: { year: 2026, amount: 1 },
				},
			],
		});
		expect(loadWhatYouOwn().items).toEqual([
			{ id: 1, kind: "bank", name: "", asAt: "2026-12", value: 100 },
			{
				id: 2,
				kind: "prs",
				name: "",
				asAt: "2026-12",
				value: 100,
				paidThisYear: { year: 2026, amount: 1 },
			},
		]);
	});

	it("gives the Tax relief page this year's amounts from what's kept", () => {
		saveWhatYouOwn([fd(), sspn(), epf]);
		expect(paidInThisYear(loadWhatYouOwn().items)).toEqual({
			sspn: { paidIn: 300_000, takenOut: 50_000 },
			prs: null,
			epfVoluntary: 1_200_000,
		});
	});
});

describe("limit, blocked storage and Clear saved details, with these fields (#315)", () => {
	it("holds 50 items besides EPF, then is full", () => {
		const items = Array.from({ length: 50 }, (_, i) => fd({ id: i + 1 }));
		expect(isFull({ items: items.slice(0, 49), blocked: false })).toBe(false);
		expect(saveWhatYouOwn([...items, { ...epf, id: 51 }])).toBe(true);
		const loaded = loadWhatYouOwn();
		expect(loaded.items).toHaveLength(51);
		expect(isFull(loaded)).toBe(true);
		// A 51st other item, only a hand edit makes, isn't kept.
		put({
			version: 4,
			items: [...items, fd({ id: 52 }), { ...epf, id: 51 }],
		});
		expect(loadWhatYouOwn().items.map(({ id }) => id)).not.toContain(52);
	});

	it("blocked: this tab's copy keeps them, and Clear saved details clears it", () => {
		vi.stubGlobal("localStorage", {
			getItem: () => {
				throw new Error("blocked");
			},
			setItem: () => {
				throw new Error("blocked");
			},
			removeItem: () => {
				throw new Error("blocked");
			},
		});
		expect(loadWhatYouOwn()).toEqual({ items: [], blocked: true });
		expect(saveWhatYouOwn([fd(), sspn()])).toBe(false);
		expect(loadWhatYouOwn()).toEqual({ items: [fd(), sspn()], blocked: true });
		clear();
		expect(loadWhatYouOwn()).toEqual({ items: [], blocked: true });
	});

	it("Clear saved details clears What you own and the Simulator's settings, and leaves display settings", () => {
		saveWhatYouOwn([fd(), sspn(), epf]);
		localStorage.setItem(simulatorStorageKey, JSON.stringify({ retire: 55 }));
		localStorage.setItem("petawang-theme", "dark");
		clear();
		expect(localStorage.getItem(whatYouOwnStorageKey)).toBeNull();
		expect(localStorage.getItem(simulatorStorageKey)).toBeNull();
		expect(loadWhatYouOwn()).toEqual({ items: [], blocked: false });
		expect(localStorage.getItem("petawang-theme")).toBe("dark");
	});

	it("the Simulator's key is its own, and clearing it with storage blocked does nothing", () => {
		expect(simulatorStorageKey).toBe("petawang-simulator");
		vi.stubGlobal("localStorage", {
			removeItem: () => {
				throw new Error("blocked");
			},
		});
		expect(() => clearSimulator()).not.toThrow();
	});
});
