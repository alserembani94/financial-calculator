import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OtherPay } from "#/breakdown";
import { clear } from "#/salary/storage";
import {
	changesFrom,
	clearPayChanges,
	type Entry,
	payChangesStorageKey as KEY,
	loadPayChanges,
	nextEntryId,
	savePayChanges,
	standing,
} from "./storage";
import { refuseWrites } from "./test/page";

const job = { moved: false, keeps: [], extra: null };
const june: Entry = {
	type: "earlier",
	id: 1,
	pay: 500_000,
	until: 6,
	...job,
};
const october: Entry = {
	type: "later",
	id: 2,
	pay: 700_000,
	from: 10,
	...job,
};
const housing: Entry = {
	type: "part",
	id: 3,
	from: 8,
	to: 10,
	item: { id: 1, kind: "allowance", amount: 30_000, epf: true, taxed: true },
};
const travelFrom: Entry = {
	type: "start",
	id: 4,
	item: 2,
	kind: "travel",
	from: 7,
};
const overtime: Entry = {
	type: "once",
	id: 5,
	kind: "overtime",
	amount: 0,
	month: 9,
};
const AT = { year: 2026, pay: 600_000 } as const;
const put = (changes: unknown[], more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		KEY,
		JSON.stringify({ version: 1, year: 2026, changes, ...more }),
	);
const kept = () => JSON.parse(localStorage.getItem(KEY) ?? "null");

beforeEach(() => clearPayChanges());

describe("Pay changes' record (#578)", () => {
	it("comes back as it was saved, with its year and the salary it was entered against", () => {
		const all = [june, october, housing, travelFrom, overtime];
		expect(savePayChanges(all, AT)).toBe(true);
		expect(loadPayChanges()).toEqual({
			entries: all,
			year: 2026,
			pay: 600_000,
			blocked: false,
			unread: 0,
		});
		expect(kept()).toMatchObject({ version: 1, year: 2026, pay: 600_000 });
	});

	it("starts with nothing, for no year yet", () => {
		expect(loadPayChanges()).toMatchObject({ entries: [], year: null });
	});

	it("is for no year once its last change is removed, so the next year starts fresh", () => {
		savePayChanges([june], AT);
		savePayChanges([], AT);
		expect(loadPayChanges()).toMatchObject({ entries: [], year: null });
	});

	it.each([
		["pay below the minimum wage", { ...june, pay: 169_999 }],
		["pay above the most", { ...june, pay: 10_000_001 }],
		["pay in part of a sen", { ...june, pay: 500_000.5 }],
		["an earlier salary to December", { ...june, until: 12 }],
		["a month that isn't one", { ...june, until: 0 }],
		["a new salary of nothing", { ...october, pay: 0 }],
		["a new salary from January", { ...october, from: 1 }],
		["no answer about the employer", { ...june, moved: undefined }],
		["a broken list of allowances", { ...june, keeps: ["1"] }],
		["a kind from a later build", { id: 1, type: "bonus", amount: 1 }],
		["an allowance for the whole year", { ...housing, from: 1, to: 12 }],
		["an allowance that ends before it starts", { ...housing, to: 7 }],
		[
			"an allowance with no answers",
			{ ...housing, item: { id: 1, kind: "meal", amount: 1 } },
		],
		[
			"overtime for part of the year",
			{ ...housing, item: { id: 1, kind: "overtime", amount: 1 } },
		],
		["an allowance's start in January", { ...travelFrom, from: 1 }],
		["a start for usual overtime", { ...travelFrom, kind: "overtime" }],
		["a bonus of nothing", { ...overtime, kind: "bonus" }],
		["overtime above the most", { ...overtime, amount: 10_000_001 }],
	])("leaves out %s and keeps the rest", (_, broken) => {
		put([{ ...broken, id: 5 }, october]);
		expect(loadPayChanges()).toMatchObject({ entries: [october], unread: 1 });
		// A save keeps it as it is, for a build that can read it.
		savePayChanges([october], AT);
		expect(kept().changes).toContainEqual(
			JSON.parse(JSON.stringify({ ...broken, id: 5 })),
		);
	});

	it("shows the first of two salaries whose months clash", () => {
		put([june, { ...june, id: 3 }, { ...october, id: 4, from: 6 }, october]);
		expect(loadPayChanges().entries).toEqual([june, october]);
	});

	it("shows the first of two that say the same thing twice (#581, #582)", () => {
		put([
			overtime,
			{ ...overtime, id: 6, amount: 500 },
			travelFrom,
			{ ...travelFrom, id: 7, from: 8 },
			{ ...overtime, id: 8, kind: "bonus", amount: 100 },
			{ ...overtime, id: 9, kind: "bonus", amount: 200 },
		]);
		expect(loadPayChanges().entries.map(({ id }) => id)).toEqual([5, 4, 8, 9]);
	});

	it("leaves out the start of an allowance that's gone from Salary (#581)", () => {
		const travel = {
			id: 2,
			kind: "travel",
			amount: 1,
			epf: false,
			taxed: true,
		};
		const on = (...otherPay: object[]) =>
			standing([june, travelFrom], { otherPay: otherPay as OtherPay[] });
		expect(on(travel)).toEqual([june, travelFrom]);
		expect(on()).toEqual([june]);
		// Its id went to another kind.
		expect(on({ ...travel, kind: "meal" })).toEqual([june]);
	});

	it("never writes over a later version's record", () => {
		put([june], { version: 2 });
		const before = localStorage.getItem(KEY);
		expect(savePayChanges([june, october], AT)).toBe(false);
		expect(localStorage.getItem(KEY)).toBe(before);
		expect(loadPayChanges()).toMatchObject({
			entries: [june, october],
			blocked: true,
		});
	});

	it("holds the changes in this tab when the browser won't keep them", () => {
		refuseWrites();
		expect(savePayChanges([june], AT)).toBe(false);
		expect(loadPayChanges()).toMatchObject({
			entries: [june],
			year: 2026,
			blocked: true,
		});
		vi.unstubAllGlobals();
	});

	it("never gives a removed salary's id again", () => {
		savePayChanges([june, october], AT);
		savePayChanges([june], AT);
		expect(nextEntryId([june])).toBe(3);
	});

	it("is cleared with Salary's saved details", () => {
		savePayChanges([june], AT);
		clear();
		expect(localStorage.getItem(KEY)).toBeNull();
	});

	it("gives the calculation each list", () => {
		expect(
			changesFrom([overtime, october, travelFrom, june, housing]),
		).toMatchObject({
			past: [june],
			later: [october],
			parts: [housing],
			once: [overtime],
			starts: { 2: 7 },
		});
	});
});
