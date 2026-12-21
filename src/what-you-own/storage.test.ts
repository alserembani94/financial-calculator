// What you own's own record on the device (spec #306, "Storage"; #307): read back with every value
// checked, as Commitments' storage tests do.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clear } from "#/salary/storage";
import { ID_MAX, isWhole, listRecord } from "#/site/device-list";
import {
	type EpfItem,
	type Item,
	isEpfItem,
	isValueKind,
	type UnitsItem,
	type ValueItem,
} from "./index";
import {
	clearWhatYouOwn,
	itemsFrom,
	lastIdKept,
	loadWhatYouOwn,
	nextId,
	saveWhatYouOwn,
	WHAT_YOU_OWN_VERSION,
	whatYouOwnStorageKey,
} from "./storage";
import * as build310 from "./test/build-310/storage";

const put = (value: unknown) =>
	localStorage.setItem(whatYouOwnStorageKey, JSON.stringify(value));
const kept = () =>
	JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as Record<
		string,
		unknown
	>;

const item = (more: Partial<ValueItem> = {}): ValueItem => ({
	id: 1,
	kind: "bank",
	name: "Salary account",
	asAt: "2026-11",
	value: 1_250_050,
	...more,
});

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

describe("What you own's saved list", () => {
	it("is empty on a first visit, and read cleanly", () => {
		expect(loadWhatYouOwn()).toEqual({ items: [], blocked: false });
	});

	it("reads back what was saved, in its own record with its version", () => {
		const items = [item(), item({ id: 2, kind: "property", name: "" })];
		expect(saveWhatYouOwn(items)).toBe(true);
		expect(kept()).toEqual({ version: WHAT_YOU_OWN_VERSION, items });
		expect(Object.keys(localStorage)).toEqual(["petawang-what-you-own"]);
		expect(loadWhatYouOwn()).toEqual({ items, blocked: false });
	});

	it("drops each item that fails its check, keeping the rest, and says it couldn't read it all", () => {
		put({
			version: 1,
			items: [
				item({ id: 1 }),
				// EPF as one value (it has accounts, #311), or a kind that isn't one. A unit trust as one
				// value is a prefilled link's, and reads (#320): id 3 below.
				item({ id: 2, kind: "epf" as ValueItem["kind"] }),
				item({ id: 3, kind: "unittrust" }),
				{ ...item({ id: 4 }), kind: "car" },
				// Values out of bounds, or not whole sen: RM 0.00 only on a bank account (#450).
				item({ id: 5, kind: "fd", value: 0 }),
				item({ id: 6, value: 10_000_000_001 }),
				item({ id: 7, value: 12.5 }),
				{ ...item({ id: 8 }), value: "100" },
				// Ids that aren't, or are already read.
				item({ id: 0 }),
				item({ id: 1.5 }),
				item({ id: 1, name: "Second with id 1" }),
				null,
				"bank",
				item({ id: 9, value: 10_000_000_000 }),
				item({ id: 10, value: 1 }),
				item({ id: 11, value: 0 }),
			],
		});
		expect(loadWhatYouOwn()).toEqual({
			items: [
				item({ id: 1 }),
				item({ id: 3, kind: "unittrust" }),
				item({ id: 9, value: 10_000_000_000 }),
				item({ id: 10, value: 1 }),
				item({ id: 11, value: 0 }),
			],
			blocked: false,
			// Ids 2 and 4 to 8 look like items, so a save keeps them (CR307-1); the rest don't.
			unread: 6,
			unreadable: true,
		});
	});

	it("keeps an item whose name or month is bad, without them: a month that isn't one, or is after this one, reads as this month", () => {
		put({
			items: [
				{ ...item({ id: 1 }), name: 42 },
				item({ id: 2, name: `  ${"x".repeat(60)}  ` }),
				item({ id: 3, asAt: "2027-01" }),
				item({ id: 4, asAt: "2026-13" }),
				{ ...item({ id: 5 }), asAt: undefined },
				item({ id: 6, asAt: "2016-01" }),
				item({ id: 7, asAt: "2025-13" }),
				item({ id: 8, asAt: "2025-00" }),
			],
		});
		const { items, unreadable } = loadWhatYouOwn();
		expect(unreadable).toBeUndefined();
		expect(items.map(({ name, asAt }) => [name.length, asAt])).toEqual([
			[0, "2026-11"],
			[40, "2026-11"],
			[14, "2026-12"],
			[14, "2026-12"],
			[14, "2026-12"],
			[14, "2016-01"],
			[14, "2026-12"],
			[14, "2026-12"],
		]);
	});

	it("can't read a record that isn't one: not JSON, not a record, or without a list", () => {
		for (const raw of ["{nope", "[]", '"items"', "{}", '{"items":"bank"}']) {
			localStorage.setItem(whatYouOwnStorageKey, raw);
			expect(loadWhatYouOwn(), raw).toEqual({
				items: [],
				blocked: false,
				unreadable: true,
			});
		}
	});

	it("holds 50 items at most besides EPF, reading: the first ones; the record holds 51, so EPF always has room (#311)", () => {
		const many = Array.from({ length: 55 }, (_, i) => item({ id: i + 1 }));
		put({ version: 1, items: many });
		const read = loadWhatYouOwn();
		expect(read.items).toHaveLength(50);
		expect(read.items.at(-1)?.id).toBe(50);
		// Past the most kept isn't unreadable: it's the limit.
		expect(read.unreadable).toBeUndefined();
		expect(itemsFrom(many)).toHaveLength(50);
		// A save keeps 51 at most: the page never gives it more than 50 besides EPF.
		saveWhatYouOwn(many);
		expect((kept().items as unknown[]).length).toBe(51);
		// 50 others and EPF, wherever EPF is, all read.
		const epfItem = {
			id: 99,
			kind: "epf",
			name: "",
			asAt: "2026-11",
			epf: { persaraan: 100, sejahtera: 0, fleksibel: 0 },
			enteredOn: "2026-11-02",
		};
		put({ version: 1, items: [...many.slice(0, 50), epfItem] });
		expect(loadWhatYouOwn().items).toHaveLength(51);
		expect(loadWhatYouOwn().items.at(-1)).toEqual(epfItem);
	});

	it("gives a new item the next id, never a removed one's", () => {
		expect(nextId([])).toBe(1);
		saveWhatYouOwn([item({ id: 1 }), item({ id: 2 }), item({ id: 3 })]);
		expect(nextId([item({ id: 1 }), item({ id: 2 }), item({ id: 3 })])).toBe(4);
		// Remove the last, then add: 4, not 3 again.
		const left = [item({ id: 1 }), item({ id: 2 })];
		saveWhatYouOwn(left);
		expect(kept()).toEqual({
			version: WHAT_YOU_OWN_VERSION,
			items: left,
			lastId: 3,
		});
		expect(lastIdKept()).toBe(3);
		expect(nextId(left)).toBe(4);
		// Once the largest is in the list again, lastId isn't written.
		saveWhatYouOwn([...left, item({ id: 4 })]);
		expect(kept().lastId).toBeUndefined();
	});

	it("reads a bad lastId as none, and a record's largest item's id stands in", () => {
		put({ items: [item({ id: 7 })], lastId: "9" });
		expect(lastIdKept()).toBe(7);
		put({ items: [item({ id: 7 })], lastId: 0 });
		expect(lastIdKept()).toBe(7);
		put({ items: [item({ id: 7 })], lastId: 12 });
		expect(lastIdKept()).toBe(12);
		put([]);
		expect(lastIdKept()).toBe(0);
	});

	describe("what this build can't read (CR307-1, CR307-3, QA307-1)", () => {
		/** A record a later build might save: an EPF item by account (#311) between two bank ones. */
		const epf = {
			id: 2,
			kind: "epf",
			epf: { persaraan: 100 },
			asAt: "2026-11",
		};

		it("keeps an item it can't read on a save, as it was and in its place, and never gives its id again", () => {
			put({ version: 1, items: [item({ id: 1 }), epf, item({ id: 3 })] });
			const { items, unread, unreadable } = loadWhatYouOwn();
			expect(items.map(({ id }) => id)).toEqual([1, 3]);
			expect(unread).toBe(1);
			expect(unreadable).toBe(true);
			expect(nextId(items)).toBe(4);
			const added = item({ id: 4, name: "New" });
			expect(saveWhatYouOwn([...items, added])).toBe(true);
			expect(kept()).toEqual({
				version: WHAT_YOU_OWN_VERSION,
				items: [item({ id: 1 }), epf, item({ id: 3 }), added],
			});
			// Removing what it reads leaves the rest as it was.
			saveWhatYouOwn([added]);
			expect(kept()).toEqual({
				version: WHAT_YOU_OWN_VERSION,
				items: [epf, added],
			});
		});

		it("gives the next id after every whole id kept, read or not", () => {
			put({
				items: [
					item({ id: 1 }),
					{ ...epf, id: 7 },
					// Not ids: they don't count.
					{ ...epf, id: 9.5 },
					{ ...epf, id: "12" },
				],
			});
			expect(lastIdKept()).toBe(7);
			expect(nextId([item({ id: 1 })])).toBe(8);
			// Once it's gone from the record, its id is still never given again.
			saveWhatYouOwn([item({ id: 1 }), item({ id: 8 })]);
			expect(nextId([item({ id: 1 }), item({ id: 8 })])).toBe(9);
		});

		it("an item of this tab's with a kept item's id takes its place, so no id is kept twice", () => {
			put({ items: [item({ id: 1 }), epf] });
			saveWhatYouOwn([item({ id: 1 }), item({ id: 2, name: "Here" })]);
			expect(kept().items).toEqual([
				item({ id: 1 }),
				item({ id: 2, name: "Here" }),
			]);
		});

		it("counts what it can't read towards the most kept: a save never takes the record past it", () => {
			const many = Array.from({ length: 50 }, (_, i) => item({ id: i + 1 }));
			put({ items: [...many, { ...epf, id: 51 }] });
			expect(loadWhatYouOwn()).toMatchObject({ unread: 1 });
			saveWhatYouOwn([...many, item({ id: 52 })]);
			const saved = kept().items as { id: number }[];
			expect(saved).toHaveLength(51);
			expect(saved.at(-1)).toEqual({ ...epf, id: 51 });
		});

		it("treats a record a newer build saved as read-only: what it reads shows, a save keeps it for this tab only", () => {
			const newer = JSON.stringify({
				version: 6,
				items: [item({ id: 1 }), epf],
			});
			localStorage.setItem(whatYouOwnStorageKey, newer);
			expect(loadWhatYouOwn()).toEqual({
				items: [item({ id: 1 })],
				blocked: true,
				unread: 1,
				unreadable: true,
			});
			const added = item({ id: nextId([item({ id: 1 })]), name: "New" });
			expect(added.id).toBe(3);
			expect(saveWhatYouOwn([item({ id: 1 }), added])).toBe(false);
			expect(localStorage.getItem(whatYouOwnStorageKey)).toBe(newer);
			expect(loadWhatYouOwn()).toMatchObject({
				items: [item({ id: 1 }), added],
				blocked: true,
			});
			expect(nextId([item({ id: 1 }), added])).toBe(4);
			// Clear saved details still clears it.
			clearWhatYouOwn();
			expect(loadWhatYouOwn()).toEqual({ items: [], blocked: false });
		});

		it("reads and writes a record of this version, or one without a version", () => {
			for (const version of [1, 2, 3, 4, undefined]) {
				put({ version, items: [item()] });
				expect(loadWhatYouOwn(), String(version)).toEqual({
					items: [item()],
					blocked: false,
				});
				expect(saveWhatYouOwn([item({ name: "Joint" })])).toBe(true);
				expect(kept().version).toBe(WHAT_YOU_OWN_VERSION);
			}
		});
	});

	describe("a version this build doesn't know (RE307-3)", () => {
		it("treats any version but a whole number from 1 to this build's as newer: read-only", () => {
			for (const version of [0, -1, "1", "2", 1.5, 2 ** 53 + 2, null, {}]) {
				const text = JSON.stringify({ version, items: [item()] });
				localStorage.setItem(whatYouOwnStorageKey, text);
				expect(loadWhatYouOwn(), String(version)).toEqual({
					items: [item()],
					blocked: true,
					unreadable: true,
				});
				expect(saveWhatYouOwn([item({ name: "Joint" })])).toBe(false);
				expect(localStorage.getItem(whatYouOwnStorageKey)).toBe(text);
				clearWhatYouOwn();
			}
		});

		it("says a newer record is read-only at once, even when its list can't be read", () => {
			const text = JSON.stringify({ version: 6, items: "nope" });
			localStorage.setItem(whatYouOwnStorageKey, text);
			expect(loadWhatYouOwn()).toEqual({
				items: [],
				blocked: true,
				unreadable: true,
			});
			expect(saveWhatYouOwn([item()])).toBe(false);
			expect(localStorage.getItem(whatYouOwnStorageKey)).toBe(text);
		});
	});

	describe("ids past the largest (RE307-2)", () => {
		it("ignores a lastId past ID_MAX, so the next id is a whole number that reads back", () => {
			put({
				version: 1,
				items: [item({ id: 1 })],
				lastId: Number.MAX_SAFE_INTEGER,
			});
			expect(lastIdKept()).toBe(1);
			expect(nextId([item({ id: 1 })])).toBe(2);
			put({ version: 1, items: [item({ id: 1 })], lastId: ID_MAX + 1 });
			expect(lastIdKept()).toBe(1);
		});

		it("drops an entry whose id is past ID_MAX, and doesn't count its id", () => {
			put({
				version: 1,
				items: [item({ id: 1 }), item({ id: ID_MAX + 1, name: "Far" })],
			});
			expect(loadWhatYouOwn()).toEqual({
				items: [item({ id: 1 })],
				blocked: false,
				unreadable: true,
			});
			expect(nextId([item({ id: 1 })])).toBe(2);
		});

		it("at ID_MAX, a new item takes the smallest id nothing holds: unique, and it reads back", () => {
			const epf = { id: 2, kind: "epf", asAt: "2026-11" };
			put({ version: 1, items: [item({ id: 1 }), epf], lastId: ID_MAX });
			const first = item({ id: nextId([item({ id: 1 })]), name: "First" });
			expect(first.id).toBe(3);
			expect(saveWhatYouOwn([item({ id: 1 }), first])).toBe(true);
			const second = item({
				id: nextId([item({ id: 1 }), first]),
				name: "Second",
			});
			expect(second.id).toBe(4);
			saveWhatYouOwn([item({ id: 1 }), first, second]);
			expect(loadWhatYouOwn().items).toEqual([item({ id: 1 }), first, second]);
			// An item at ID_MAX itself is read, and the next is still one nothing holds.
			put({ version: 1, items: [item({ id: ID_MAX })] });
			expect(loadWhatYouOwn().items).toEqual([item({ id: ID_MAX })]);
			expect(nextId([item({ id: ID_MAX })])).toBe(1);
		});
	});

	it("is cleared by Clear saved details, with Salary's and the others' records", () => {
		saveWhatYouOwn([item()]);
		localStorage.setItem("petawang-theme", "dark");
		clear();
		expect(localStorage.getItem(whatYouOwnStorageKey)).toBeNull();
		expect(loadWhatYouOwn()).toEqual({ items: [], blocked: false });
		expect(localStorage.getItem("petawang-theme")).toBe("dark");
	});
});

describe("with storage blocked or full", () => {
	it("blocked: keeps the list for this tab, and says so", () => {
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
		expect(saveWhatYouOwn([item()])).toBe(false);
		expect(loadWhatYouOwn()).toEqual({ items: [item()], blocked: true });
		clearWhatYouOwn();
		expect(loadWhatYouOwn()).toEqual({ items: [], blocked: true });
	});

	/** Storage that reads, and takes the probe, but refuses the record: full. */
	const fill = () => {
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: (key: string, value: string) => {
				if (key === whatYouOwnStorageKey)
					throw new DOMException("Full", "QuotaExceededError");
				real.setItem(key, value);
			},
			removeItem: (key: string) => real.removeItem(key),
			key: (i: number) => real.key(i),
			get length() {
				return real.length;
			},
		});
		return real;
	};

	it("full: this tab's copy shows, reported as not kept, and what's kept is the older list", () => {
		saveWhatYouOwn([item()]);
		const real = fill();
		const more = [item(), item({ id: 2, kind: "vehicle", name: "" })];
		expect(saveWhatYouOwn(more)).toBe(false);
		expect(loadWhatYouOwn()).toEqual({ items: more, blocked: true });
		expect(JSON.parse(real.getItem(whatYouOwnStorageKey) ?? "").items).toEqual([
			item(),
		]);
	});

	it("full: a removed item's id is still never given again", () => {
		saveWhatYouOwn([item({ id: 1 }), item({ id: 2 })]);
		fill();
		expect(saveWhatYouOwn([item({ id: 1 })])).toBe(false);
		expect(lastIdKept()).toBe(2);
		expect(nextId([item({ id: 1 })])).toBe(3);
	});

	it("full: an id given only in this tab's copy is still never given again", () => {
		fill();
		expect(saveWhatYouOwn([item({ id: 1 }), item({ id: 2 })])).toBe(false);
		expect(saveWhatYouOwn([item({ id: 1 })])).toBe(false);
		expect(lastIdKept()).toBe(2);
		expect(nextId([item({ id: 1 })])).toBe(3);
	});

	it("full: once a save works again, what's kept is read, not this tab's copy", () => {
		fill();
		expect(saveWhatYouOwn([item()])).toBe(false);
		vi.unstubAllGlobals();
		expect(saveWhatYouOwn([item({ name: "Joint" })])).toBe(true);
		expect(loadWhatYouOwn()).toEqual({
			items: [item({ name: "Joint" })],
			blocked: false,
		});
	});

	describe("this tab's copy, once the record changes elsewhere (RE307-1)", () => {
		it("full, then Clear saved details in another tab: the list is empty, and a save brings nothing back", () => {
			saveWhatYouOwn([item({ name: "Private" })]);
			const real = fill();
			expect(saveWhatYouOwn([item({ name: "Private" }), item({ id: 2 })])).toBe(
				false,
			);
			real.removeItem(whatYouOwnStorageKey);
			expect(loadWhatYouOwn()).toEqual({ items: [], blocked: false });
			vi.unstubAllGlobals();
			expect(saveWhatYouOwn([item({ id: 3, name: "New" })])).toBe(true);
			expect(kept().items).toEqual([item({ id: 3, name: "New" })]);
		});

		it("full, then all of storage cleared: the same", () => {
			saveWhatYouOwn([item({ name: "Private" })]);
			const real = fill();
			saveWhatYouOwn([item({ name: "Private" }), item({ id: 2 })]);
			real.clear();
			expect(loadWhatYouOwn()).toEqual({ items: [], blocked: false });
			expect(lastIdKept()).toBe(0);
		});

		it("a newer build's record, then Clear saved details in another tab: the list is empty, and a save brings nothing back", () => {
			put({ version: 6, items: [item({ name: "Private" })] });
			expect(saveWhatYouOwn([item({ name: "Private" }), item({ id: 2 })])).toBe(
				false,
			);
			expect(loadWhatYouOwn()).toMatchObject({ blocked: true });
			localStorage.removeItem(whatYouOwnStorageKey);
			expect(loadWhatYouOwn()).toEqual({ items: [], blocked: false });
			expect(saveWhatYouOwn([item({ id: 3, name: "New" })])).toBe(true);
			expect(kept()).toEqual({
				version: WHAT_YOU_OWN_VERSION,
				items: [item({ id: 3, name: "New" })],
			});
		});

		it("full, then another tab saves: what it saved shows, and the next save here keeps it", () => {
			const real = fill();
			expect(saveWhatYouOwn([item({ id: 1 }), item({ id: 2 })])).toBe(false);
			// Storage frees up, and another tab saves its item 3.
			real.setItem(
				whatYouOwnStorageKey,
				JSON.stringify({ version: 1, items: [item({ id: 3, name: "There" })] }),
			);
			vi.unstubAllGlobals();
			const now = loadWhatYouOwn();
			expect(now).toEqual({
				items: [item({ id: 3, name: "There" })],
				blocked: false,
			});
			const added = item({ id: nextId(now.items), name: "Here" });
			expect(added.id).toBe(4);
			expect(saveWhatYouOwn([...now.items, added])).toBe(true);
			expect(kept().items).toEqual([item({ id: 3, name: "There" }), added]);
		});

		it("while the record is as it was, this tab's copy stands", () => {
			saveWhatYouOwn([item()]);
			const real = fill();
			saveWhatYouOwn([item(), item({ id: 2 })]);
			// Another record's change isn't this one's.
			real.setItem("petawang-commitments", "{}");
			expect(loadWhatYouOwn()).toEqual({
				items: [item(), item({ id: 2 })],
				blocked: true,
			});
		});
	});

	it("full: clearing forgets this tab's copy and the kept list", () => {
		saveWhatYouOwn([item()]);
		fill();
		saveWhatYouOwn([item(), item({ id: 2 })]);
		clearWhatYouOwn();
		expect(loadWhatYouOwn()).toEqual({ items: [], blocked: false });
	});
});

describe("units × price items in the saved list (#310)", () => {
	const units = (more: Partial<UnitsItem> = {}): UnitsItem => ({
		id: 1,
		kind: "unittrust",
		name: "Fund",
		asAt: "2026-11",
		units: "1250.5",
		price: "0.7321",
		...more,
	});

	it("reads back units and a price as decimal strings, beside single values, in the same record", () => {
		const items: Item[] = [
			item(),
			units({ id: 2 }),
			units({ id: 3, kind: "gold", units: "20", price: "512.4" }),
			units({ id: 4, kind: "shares", units: "1", price: "0.005" }),
		];
		expect(saveWhatYouOwn(items)).toBe(true);
		expect(kept()).toEqual({ version: WHAT_YOU_OWN_VERSION, items });
		expect(loadWhatYouOwn()).toEqual({ items, blocked: false });
	});

	it("keeps units and a price as the form keeps them: no commas, leading zeros or trailing zeros", () => {
		put({
			version: 1,
			items: [units({ units: "1,250.50", price: "000.73210" })],
		});
		expect(loadWhatYouOwn().items).toEqual([units()]);
	});

	it("can't read a units item whose units or price don't read, or whose product isn't an item's value, and keeps it as it is", () => {
		const bad = [
			// Floating-point numbers, not decimal strings; or missing.
			{ ...units({ id: 2 }), units: 1250.5 },
			{ ...units({ id: 3 }), price: 0.7321 },
			{ ...units({ id: 4 }), price: undefined },
			// More than 4 decimal places, 0, below 0, not a number, "RM" on a kept price.
			units({ id: 5, units: "1.00001" }),
			units({ id: 6, price: "0" }),
			units({ id: 7, units: "-5" }),
			units({ id: 8, units: "lots" }),
			units({ id: 9, price: "RM 0.73" }),
			// A product over RM 100,000,000.00, or under half a sen.
			units({ id: 10, units: "100000000", price: "1.01" }),
			units({ id: 11, units: "1", price: "0.0049" }),
		];
		put({ version: 1, items: [units(), ...bad] });
		expect(loadWhatYouOwn()).toEqual({
			items: [units()],
			blocked: false,
			unread: bad.length,
			unreadable: true,
		});
		expect(saveWhatYouOwn([units({ name: "Renamed" })])).toBe(true);
		expect(kept().items).toEqual([units({ name: "Renamed" }), ...bad]);
	});

	it("reads gold, a unit trust or shares as one value: a prefilled link's, with no units or price (#320)", () => {
		// Until #320 this was "a value in place of units and a price", which a build can't read; #310's
		// build still can't, and keeps it as it is (no version raise).
		const value = { ...item({ id: 12 }), kind: "gold" as const };
		put({ version: 1, items: [units(), value] });
		expect(loadWhatYouOwn()).toEqual({
			items: [units(), value],
			blocked: false,
		});
		// A value wins over units and a price kept beside it; a value that doesn't read isn't one.
		put({
			version: 1,
			items: [
				{ ...value, units: "1", price: "1" },
				{ ...item({ id: 13, value: 0 }), kind: "shares" },
			],
		});
		expect(loadWhatYouOwn().items).toEqual([value]);
	});

	it("#310's own build (frozen) reads a value-only gold, unit trust or shares as unread, and keeps it byte-identical on its save (CR320-10)", () => {
		const values = [
			{ ...item({ id: 12 }), kind: "gold" },
			{ ...item({ id: 13, value: 42 }), kind: "unittrust" },
			{ ...item({ id: 14, value: 7 }), kind: "shares" },
		];
		put({ version: 1, items: [units(), ...values] });
		const raw = () =>
			JSON.stringify(
				(
					JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "{}") as {
						items: unknown[];
					}
				).items.slice(1),
			);
		const before = raw();
		const there = build310.loadWhatYouOwn();
		expect(there.items).toEqual([units()]);
		expect(there).toMatchObject({ unread: 3, unreadable: true });
		expect(
			build310.saveWhatYouOwn([{ ...there.items[0], name: "Renamed" }]),
		).toBe(true);
		expect(raw()).toBe(before);
		expect(kept().items).toEqual([units({ name: "Renamed" }), ...values]);
		// This build still reads them, as they were.
		expect(loadWhatYouOwn().items).toEqual([
			units({ name: "Renamed" }),
			...values,
		]);
		build310.clearWhatYouOwn();
	});

	it("takes the most and the least an item can be: RM 100,000,000.00 and RM 0.01, rounded once", () => {
		const most = units({ units: "9999999.9999", price: "10" });
		const least = units({ id: 2, units: "1", price: "0.005" });
		put({ version: 1, items: [most, least] });
		expect(loadWhatYouOwn()).toEqual({ items: [most, least], blocked: false });
	});

	it("survives #307's build: it can't read these kinds, keeps them as they are, in their place, through its save", () => {
		// #307's reader: one value, of a kind it knows (its VALUE_KINDS), at its version, 1. A record
		// #310's build saved (version 1) is what it meets: #311's (version 2) it reads as a newer
		// build's, and never writes (see "#310's own build" below).
		const old = listRecord<ValueItem>({
			key: whatYouOwnStorageKey,
			version: 1,
			max: 50,
			read: (value) => {
				const v = value as ValueItem;
				return isValueKind(v.kind) && isWhole(v.value) && v.value >= 1
					? v
					: null;
			},
		});
		const saved: Item[] = [
			item(),
			units({ id: 2 }),
			units({ id: 3, kind: "gold", units: "20", price: "512.4" }),
		];
		put({ version: 1, items: saved });
		const there = old.load();
		expect(there).toEqual({
			items: [item()],
			blocked: false,
			unread: 2,
			unreadable: true,
		});
		expect(old.nextId(there.items)).toBe(4);
		expect(old.save([item({ name: "Edited there" })])).toBe(true);
		// Back here, every units item is as #310's build saved it.
		expect(loadWhatYouOwn().items).toEqual([
			item({ name: "Edited there" }),
			saved[1],
			saved[2],
		]);
		// This build's record is read-only there.
		saveWhatYouOwn(saved);
		expect(old.load()).toMatchObject({ blocked: true });
		expect(old.save([item({ name: "Edited there" })])).toBe(false);
		expect(loadWhatYouOwn().items).toEqual(saved);
	});
});

describe("EPF in the saved list (#311)", () => {
	const epf = (more: Partial<EpfItem> = {}): EpfItem => ({
		id: 7,
		kind: "epf",
		name: "",
		asAt: "2026-11",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
		enteredOn: "2026-11-20",
		...more,
	});

	it("reads EPF back whole: three accounts, or two from 55, the voluntary amount and route, i-Invest, the age asked and the note", () => {
		const items: Item[] = [
			epf({
				monthly: 50_000,
				route: "simpan",
				invest: { value: 1_000_000, asAt: "2026-09" },
				age: 41,
			}),
			item({ id: 8 }),
		];
		expect(saveWhatYouOwn(items)).toBe(true);
		expect(loadWhatYouOwn()).toEqual({ items, blocked: false });
		const old = epf({ epf: { akaun55: 30_000_000, emas: 0 }, combined: true });
		put({ version: 1, items: [old] });
		expect(loadWhatYouOwn().items).toEqual([old]);
	});

	it("takes Akaun 55 up to three accounts' most, as moved at 55 (PM311-3), Akaun Emas up to one's", () => {
		for (const [akaun55, emas, reads] of [
			[1_500_000_000, 500_000_000, true],
			[1_500_000_001, 0, false],
			[0, 500_000_001, false],
		] as const) {
			put({ version: 2, items: [epf({ epf: { akaun55, emas } })] });
			expect(loadWhatYouOwn().items, `${akaun55} ${emas}`).toHaveLength(
				reads ? 1 : 0,
			);
		}
	});

	it("reads what Salary's record was last given (`salaryCopy`, CR311-2), and drops one that isn't a figure Salary's record keeps", () => {
		const copy = {
			amount: 0,
			band: "55-to-59",
			enteredOn: "2026-11-20",
		} as const;
		put({ version: 2, items: [epf({ salaryCopy: copy })] });
		expect(loadWhatYouOwn().items).toEqual([epf({ salaryCopy: copy })]);
		for (const bad of [
			{ ...copy, amount: -1 },
			{ ...copy, amount: 1.5 },
			{ ...copy, band: "60" },
			{ ...copy, enteredOn: "2026-02-30" },
			{ ...copy, enteredOn: "2099-01-01" },
			{ amount: 1, band: "under-55" },
			null,
			"1",
		]) {
			put({ version: 2, items: [{ ...epf(), salaryCopy: bad }] });
			expect(loadWhatYouOwn().items, JSON.stringify(bad)).toEqual([epf()]);
		}
	});

	it("takes each account from 0.00 to RM 5,000,000.00", () => {
		for (const ok of [0, 1, 500_000_000]) {
			put({
				version: 1,
				items: [epf({ epf: { persaraan: ok, sejahtera: ok, fleksibel: ok } })],
			});
			expect(loadWhatYouOwn().items, String(ok)).toHaveLength(1);
		}
	});

	it("can't read EPF whose accounts aren't one age's set of whole sen in range, and keeps it as it is", () => {
		const bad: unknown[] = [
			{ persaraan: 500_000_001, sejahtera: 0, fleksibel: 0 },
			{ persaraan: -1, sejahtera: 0, fleksibel: 0 },
			{ persaraan: 1.5, sejahtera: 0, fleksibel: 0 },
			{ persaraan: "1", sejahtera: 0, fleksibel: 0 },
			{ persaraan: 1, sejahtera: 0 },
			{ akaun55: 1 },
			{ akaun55: 1, emas: 500_000_001 },
			{ persaraan: 1, sejahtera: 0, fleksibel: 0, akaun55: 0 },
			{ akaun55: 1, emas: 0, persaraan: 0 },
			[1, 2, 3],
			null,
			"4500000",
		];
		for (const accounts of bad) {
			const raw = { ...epf(), epf: accounts };
			put({ version: 1, items: [item(), raw] });
			expect(loadWhatYouOwn(), JSON.stringify(accounts)).toEqual({
				items: [item()],
				blocked: false,
				unread: 1,
				unreadable: true,
			});
			saveWhatYouOwn([item({ name: "Again" })]);
			expect(kept().items, JSON.stringify(accounts)).toEqual([
				item({ name: "Again" }),
				raw,
			]);
		}
	});

	it("drops each other part that fails its check on its own, and reads the rest", () => {
		const cases: [Record<string, unknown>, Partial<EpfItem>][] = [
			// A voluntary amount needs its route, and the other way round.
			[{ monthly: 50_000 }, {}],
			[{ route: "simpan" }, {}],
			[{ monthly: 0, route: "simpan" }, {}],
			[{ monthly: 10_000_001, route: "topup" }, {}],
			[
				{ monthly: 10_000_000, route: "topup" },
				{ monthly: 10_000_000, route: "topup" },
			],
			[
				{ monthly: 1, route: "simpan" },
				{ monthly: 1, route: "simpan" },
			],
			[{ monthly: 50_000, route: "saraan" }, {}],
			[{ monthly: 500.5, route: "simpan" }, {}],
			// i-Invest: above RM 0.00 and up to an item's most, at a month; a bad month is this one.
			[{ invest: { value: 0, asAt: "2026-01" } }, {}],
			[{ invest: { value: 10_000_000_001, asAt: "2026-01" } }, {}],
			[{ invest: { value: "5", asAt: "2026-01" } }, {}],
			[{ invest: 5 }, {}],
			[{ invest: [] }, {}],
			[
				{ invest: { value: 10_000_000_000, asAt: "2027-01" } },
				{ invest: { value: 10_000_000_000, asAt: "2026-12" } },
			],
			[
				{ invest: { value: 1, asAt: "nope" } },
				{ invest: { value: 1, asAt: "2026-12" } },
			],
			// The age asked: 15 to 99, as Salary's.
			[{ age: 14 }, {}],
			[{ age: 100 }, {}],
			[{ age: 30.5 }, {}],
			[{ age: 15 }, { age: 15 }],
			[{ age: 99 }, { age: 99 }],
			// The note goes with accounts from 55 only, and only as `true`.
			[{ combined: true }, {}],
			[
				{ combined: "yes", epf: { akaun55: 1, emas: 0 } },
				{ epf: { akaun55: 1, emas: 0 } },
			],
			// A bad day reads as the first of the "as at" month; a name is never EPF's.
			[{ enteredOn: "2026-12-11" }, { enteredOn: "2026-11-01" }],
			[{ enteredOn: "2026-02-30" }, { enteredOn: "2026-11-01" }],
			[{ name: "Mine" }, {}],
		];
		for (const [raw, read] of cases) {
			const { monthly, route, invest, age, combined, ...base } = epf();
			put({ version: 1, items: [{ ...base, ...raw }] });
			expect(loadWhatYouOwn().items, JSON.stringify(raw)).toEqual([
				{ ...base, ...read },
			]);
		}
	});

	it("shows one EPF item, the first; a second (a hand edit) doesn't show, and a save leaves it out", () => {
		put({ version: 1, items: [epf(), item({ id: 8 }), epf({ id: 9 })] });
		const { items } = loadWhatYouOwn();
		expect(items).toEqual([epf(), item({ id: 8 })]);
		saveWhatYouOwn(items);
		expect(kept().items).toEqual([epf(), item({ id: 8 })]);
		expect(itemsFrom([epf({ id: 1 }), epf({ id: 2 })])).toEqual([
			epf({ id: 1 }),
		]);
	});

	it("#310's own build (frozen) reads a record with EPF as a newer build's: read-only, nothing dropped, with 50 other items too (CR311-1)", () => {
		const others = Array.from({ length: 50 }, (_, i) => item({ id: i + 1 }));
		const saved: Item[] = [
			...others,
			epf({ id: 51, monthly: 50_000, route: "topup", age: 50 }),
		];
		expect(saveWhatYouOwn(saved)).toBe(true);
		const before = localStorage.getItem(whatYouOwnStorageKey);
		expect(build310.WHAT_YOU_OWN_VERSION).toBe(1);
		expect(WHAT_YOU_OWN_VERSION).toBeGreaterThanOrEqual(4);
		const there = build310.loadWhatYouOwn();
		expect(there).toMatchObject({ blocked: true, unreadable: true });
		expect(there.items).toHaveLength(50);
		// Its save, an item removed and one edited: refused, the record as it was.
		expect(
			build310.saveWhatYouOwn([
				{ ...there.items[0], name: "Edited there" },
				...there.items.slice(2),
			]),
		).toBe(false);
		expect(localStorage.getItem(whatYouOwnStorageKey)).toBe(before);
		expect(loadWhatYouOwn().items).toEqual(saved);
		build310.clearWhatYouOwn();
	});

	it("why the version went up: at version 1, #310's own build drops EPF, the 51st entry, on its save (positive control)", () => {
		const others = Array.from({ length: 50 }, (_, i) => item({ id: i + 1 }));
		const kept51 = [...others, epf({ id: 51 })];
		put({ version: 1, items: kept51 });
		const there = build310.loadWhatYouOwn();
		expect(there.blocked).toBe(false);
		expect(build310.saveWhatYouOwn(there.items)).toBe(true);
		expect(kept().items).toHaveLength(50);
		expect(loadWhatYouOwn().items.some(isEpfItem)).toBe(false);
		build310.clearWhatYouOwn();
	});
});
