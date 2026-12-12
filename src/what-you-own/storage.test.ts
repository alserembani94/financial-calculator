// What you own's own record on the device (spec #306, "Storage"; #307): read back with every value
// checked, as Commitments' storage tests do.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clear } from "#/salary/storage";
import type { Item } from "./index";
import {
	clearWhatYouOwn,
	itemsFrom,
	lastIdKept,
	loadWhatYouOwn,
	nextId,
	saveWhatYouOwn,
	whatYouOwnStorageKey,
} from "./storage";

const put = (value: unknown) =>
	localStorage.setItem(whatYouOwnStorageKey, JSON.stringify(value));
const kept = () =>
	JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as Record<
		string,
		unknown
	>;

const item = (more: Partial<Item> = {}): Item => ({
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
		expect(kept()).toEqual({ version: 1, items });
		expect(Object.keys(localStorage)).toEqual(["petawang-what-you-own"]);
		expect(loadWhatYouOwn()).toEqual({ items, blocked: false });
	});

	it("drops each item that fails its check, keeping the rest, and says it couldn't read it all", () => {
		put({
			version: 1,
			items: [
				item({ id: 1 }),
				// A kind this build can't add yet (#310, #311), or none at all.
				item({ id: 2, kind: "epf" as Item["kind"] }),
				item({ id: 3, kind: "unittrust" as Item["kind"] }),
				{ ...item({ id: 4 }), kind: "car" },
				// Values out of bounds, or not whole sen.
				item({ id: 5, value: 0 }),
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
			],
		});
		expect(loadWhatYouOwn()).toEqual({
			items: [
				item({ id: 1 }),
				item({ id: 9, value: 10_000_000_000 }),
				item({ id: 10, value: 1 }),
			],
			blocked: false,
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

	it("holds 50 items at most, reading and saving: the first ones", () => {
		const many = Array.from({ length: 55 }, (_, i) => item({ id: i + 1 }));
		put({ version: 1, items: many });
		const read = loadWhatYouOwn();
		expect(read.items).toHaveLength(50);
		expect(read.items.at(-1)?.id).toBe(50);
		// Past the most kept isn't unreadable: it's the limit.
		expect(read.unreadable).toBeUndefined();
		saveWhatYouOwn(many);
		expect((kept().items as unknown[]).length).toBe(50);
		expect(itemsFrom(many)).toHaveLength(50);
	});

	it("gives a new item the next id, never a removed one's", () => {
		expect(nextId([])).toBe(1);
		saveWhatYouOwn([item({ id: 1 }), item({ id: 2 }), item({ id: 3 })]);
		expect(nextId([item({ id: 1 }), item({ id: 2 }), item({ id: 3 })])).toBe(4);
		// Remove the last, then add: 4, not 3 again.
		const left = [item({ id: 1 }), item({ id: 2 })];
		saveWhatYouOwn(left);
		expect(kept()).toEqual({ version: 1, items: left, lastId: 3 });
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

	it("full: clearing forgets this tab's copy and the kept list", () => {
		saveWhatYouOwn([item()]);
		fill();
		saveWhatYouOwn([item(), item({ id: 2 })]);
		clearWhatYouOwn();
		expect(loadWhatYouOwn()).toEqual({ items: [], blocked: false });
	});
});
