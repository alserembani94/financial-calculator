// Seam 2 of Commitments (spec #205 "Testing Decisions"; #218): what's kept on the device, read
// back with every value checked, as Salary's storage tests do.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Line, monthlyAmount } from "./index";
import {
	clearCommitments,
	commitmentsStorageKey,
	loadCommitments,
	nextId,
	saveCommitments,
	thisMonth,
} from "./storage";

const put = (value: unknown) =>
	localStorage.setItem(commitmentsStorageKey, JSON.stringify(value));

const line = (more: Partial<Line> = {}): Line => ({
	id: 1,
	kind: "car",
	amount: 70_670,
	name: "Myvi",
	enteredIn: "2026-11",
	...more,
});

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clearCommitments();
	localStorage.clear();
});

describe("saved commitments", () => {
	it("are an empty list on a first visit", () => {
		expect(loadCommitments()).toEqual({ lines: [], blocked: false });
	});

	it("read back what was saved, in their own record beside Salary's", () => {
		const lines = [
			line(),
			line({ id: 2, kind: "rent", amount: 90_000, name: "" }),
		];
		expect(saveCommitments(lines)).toBe(true);
		expect(loadCommitments()).toEqual({ lines, blocked: false });
		expect(
			JSON.parse(localStorage.getItem("petawang-commitments") ?? ""),
		).toEqual({ lines });
		expect(localStorage.getItem("petawang-salary")).toBeNull();
	});

	it.each([
		["not JSON", "{lines"],
		["null", "null"],
		["an array", "[]"],
		["no lines", "{}"],
		["lines not a list", '{"lines":{"0":{}}}'],
	])("read as empty when the record is %s", (_, raw) => {
		localStorage.setItem(commitmentsStorageKey, raw);
		expect(loadCommitments()).toEqual({ lines: [], blocked: false });
	});

	it("drop each line that fails its check, keeping the rest", () => {
		const good = line();
		put({
			lines: [
				good,
				null,
				"car",
				[],
				line({ id: 0 }),
				line({ id: 2.5 }),
				{ ...line({ id: 3 }), kind: "loan" },
				{ ...line({ id: 4 }), kind: "__proto__" },
				line({ id: 5, amount: 0 }),
				line({ id: 6, amount: 100_000_001 }),
				line({ id: 7, amount: 12.5 }),
				{ ...line({ id: 8 }), amount: "100" },
				// A second line with an id already read.
				line({ id: 1, kind: "house" }),
			],
		});
		expect(loadCommitments().lines).toEqual([good]);
	});

	it("keep a line whose optional parts are bad, without them", () => {
		put({
			lines: [
				{ id: 1, kind: "house", amount: 150_000 },
				{ ...line({ id: 2 }), name: 42, enteredIn: "2026-13" },
				line({ id: 3, enteredIn: "2027-01" }),
				line({ id: 4, name: `  ${"x".repeat(50)}  ` }),
				// Leading spaces don't count, and the cut leaves no space at the end (QA218-2).
				line({ id: 5, name: `     ${"y".repeat(39)} zz` }),
			],
		});
		expect(loadCommitments().lines).toEqual([
			{ id: 1, kind: "house", amount: 150_000, name: "", enteredIn: "2026-12" },
			line({ id: 2, name: "", enteredIn: "2026-12" }),
			line({ id: 3, enteredIn: "2026-12" }),
			line({ id: 4, name: "x".repeat(40) }),
			line({ id: 5, name: "y".repeat(39) }),
		]);
	});

	it("hold 20 lines at most, reading and saving", () => {
		const many = Array.from({ length: 25 }, (_, i) => line({ id: i + 1 }));
		put({ lines: many });
		expect(loadCommitments().lines).toEqual(many.slice(0, 20));
		saveCommitments(many);
		expect(loadCommitments().lines).toHaveLength(20);
	});

	it("give a new line the next id", () => {
		expect(nextId([])).toBe(1);
		expect(nextId([line({ id: 4 }), line({ id: 2 })])).toBe(5);
	});

	it("name this month as the device's calendar does", () => {
		expect(thisMonth()).toBe("2026-12");
		expect(thisMonth(new Date(2027, 0, 1))).toBe("2027-01");
	});
});

describe("with storage blocked", () => {
	it("keep the list for this tab, and say so", () => {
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
		expect(loadCommitments()).toEqual({ lines: [], blocked: true });
		expect(saveCommitments([line()])).toBe(false);
		expect(loadCommitments()).toEqual({ lines: [line()], blocked: true });
		clearCommitments();
		expect(loadCommitments()).toEqual({ lines: [], blocked: true });
	});
});

// #221: the details a card, a BNPL plan, insurance and other payments keep, each read on its own.
describe("saved details (#221)", () => {
	const read = (more: Record<string, unknown>) => {
		put({ lines: [{ ...line(), name: "", ...more }] });
		return loadCommitments().lines;
	};

	it("read back as saved", () => {
		const lines: Line[] = [
			line({ id: 1, kind: "card", amount: 300_000, statement: "2026-11" }),
			line({
				id: 2,
				kind: "bnpl",
				amount: 12_000,
				paymentsLeft: 4,
				often: "fortnightly",
			}),
			line({ id: 3, kind: "insurance", amount: 120_000, often: "yearly" }),
			line({
				id: 4,
				kind: "otherPayment",
				amount: 5_000,
				often: "monthly",
				purpose: "roadTax",
			}),
		];
		saveCommitments(lines);
		expect(loadCommitments().lines).toEqual(lines);
	});

	it("read a line saved before them as it was: monthly, no statement, no payments left, no purpose", () => {
		// #218's shape exactly.
		for (const kind of ["card", "bnpl", "insurance", "otherPayment"])
			expect(read({ kind }), kind).toEqual([
				{ id: 1, kind, amount: 70_670, name: "", enteredIn: "2026-11" },
			]);
	});

	it.each([
		["a month that isn't one", "2026-13"],
		["a later month", "2027-01"],
		["no year", "11"],
		["a number", 202611],
	])("drop a card's statement month that's %s, and keep the card", (_, statement) => {
		expect(read({ kind: "card", statement })).toEqual([
			{ id: 1, kind: "card", amount: 70_670, name: "", enteredIn: "2026-11" },
		]);
	});

	it("keep this month's statement", () => {
		expect(read({ kind: "card", statement: "2026-12" })[0].statement).toBe(
			"2026-12",
		);
	});

	it.each([
		0,
		61,
		2.5,
		"4",
		-1,
	])("drop payments left of %j, and keep the plan", (paymentsLeft) => {
		expect(read({ kind: "bnpl", paymentsLeft })[0]).not.toHaveProperty(
			"paymentsLeft",
		);
	});

	it("keep payments left from 1 to 60", () => {
		expect(read({ kind: "bnpl", paymentsLeft: 1 })[0].paymentsLeft).toBe(1);
		expect(read({ kind: "bnpl", paymentsLeft: 60 })[0].paymentsLeft).toBe(60);
	});

	it.each([
		["bnpl", "yearly"],
		["insurance", "fortnightly"],
		["otherPayment", "weekly"],
		["rent", "yearly"],
		["card", "fortnightly"],
		["insurance", 12],
	])("drop a %s line paid %j: read as monthly it would count the wrong amount", (kind, often) => {
		expect(read({ kind, often })).toEqual([]);
	});

	it.each([
		"bnpl",
		"insurance",
		"otherPayment",
	])("read a %s line with a null or missing frequency as monthly, not drop it (QA221-3)", (kind) => {
		for (const saved of [{ kind, often: null }, { kind }]) {
			const [kept] = read({ ...saved, amount: 120_000 });
			expect(kept).toMatchObject({ kind, amount: 120_000 });
			expect(kept).not.toHaveProperty("often");
			expect(monthlyAmount(kept)).toBe(120_000);
		}
	});

	it("keep a frequency only on the kinds that ask, and monthly anywhere", () => {
		expect(read({ kind: "rent", often: "monthly" })[0]).not.toHaveProperty(
			"often",
		);
		expect(read({ kind: "bnpl", often: "fortnightly" })[0].often).toBe(
			"fortnightly",
		);
	});

	it("drop a purpose that isn't one, or on another kind", () => {
		expect(
			read({ kind: "otherPayment", purpose: "food" })[0],
		).not.toHaveProperty("purpose");
		expect(read({ kind: "rent", purpose: "zakat" })[0]).not.toHaveProperty(
			"purpose",
		);
		expect(read({ kind: "otherPayment", purpose: "zakat" })[0].purpose).toBe(
			"zakat",
		);
	});

	it("drop details that belong to another kind", () => {
		expect(
			read({ kind: "car", statement: "2026-11", paymentsLeft: 4 }),
		).toEqual([
			{ id: 1, kind: "car", amount: 70_670, name: "", enteredIn: "2026-11" },
		]);
	});
});
