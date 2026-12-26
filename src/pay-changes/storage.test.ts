import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OtherPay } from "#/breakdown";
import { clear } from "#/salary/storage";
import {
	changesFrom,
	clearPayChanges,
	type Entry,
	heldChangesFrom,
	payChangesStorageKey as KEY,
	loadPayChanges,
	nextEntryId,
	saveHeldChanges,
	savePayChanges,
	standing,
} from "./storage";
import { refuseWrites } from "./test/page";

const job = { moved: false, keeps: [], extra: null };
const today = { salary: 600_000, otherPay: [] };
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
const august: Entry = { type: "unpaid", id: 6, from: 8, to: 9 };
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
		const all = [june, october, housing, travelFrom, overtime, august];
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

	it("keeps a salary below the minimum wage (#596)", () => {
		savePayChanges([{ ...june, pay: 1 } as Entry], AT);
		expect(loadPayChanges().entries).toEqual([{ ...june, pay: 1 }]);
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
		["pay above the most", { ...june, pay: 10_000_001 }],
		["pay in part of a sen", { ...june, pay: 500_000.5 }],
		["an earlier salary to December", { ...june, until: 12 }],
		["a month that isn't one", { ...june, until: 0 }],
		["a salary under nothing", { ...october, pay: -1 }],
		["a whole year without pay", { ...august, from: 1, to: 12 }],
		["months without pay from before January", { ...august, from: 0 }],
		["months without pay past December", { ...august, to: 13 }],
		["months without pay that end before they start", { ...august, to: 7 }],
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

	it("never shows months without pay twice, or a year of them (#593)", () => {
		const others = [
			{ ...august, id: 7, from: 9, to: 10 },
			{ ...august, id: 8, from: 1, to: 7 },
			{ ...august, id: 9, from: 10, to: 12 },
		];
		put([august, ...others]);
		expect(loadPayChanges().entries.map(({ id }) => id)).toEqual([6, 8]);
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

	describe("held with a link's details, then saved (#585)", () => {
		const base = [june, october];
		const about = { year: 2026, pay: 700_000 } as const;
		const bonus: Entry = { ...overtime, id: 3, kind: "bonus", amount: 100 };
		const juneTo = (until: number): Entry => ({ ...june, until }) as Entry;

		it.each<[string, Entry[], Entry[], Entry[]]>([
			[
				"what was added here",
				[june, october, bonus],
				base,
				[june, october, bonus],
			],
			["what was edited or removed here", [juneTo(5)], base, [juneTo(5)]],
			[
				"another tab's edit",
				[june, october, bonus],
				[juneTo(4), october],
				[juneTo(4), october, bonus],
			],
			[
				"another tab's removal",
				[june, october, bonus],
				[october],
				[october, bonus],
			],
			["another tab's clearing", [june, october, bonus], [], [bonus]],
			[
				"another tab's edit of one removed here",
				[october],
				[juneTo(4), october],
				[october, juneTo(4)],
			],
			[
				"this tab's edit when both edited one",
				[juneTo(5), october],
				[juneTo(4), october],
				[juneTo(5), october],
			],
			[
				"both additions, when they took the same id",
				[june, october, bonus],
				[june, october, { ...overtime, id: 3 }],
				[june, october, { ...bonus, id: 4 }, { ...overtime, id: 3 }],
			],
		])("keeps %s", (_, entries, theirs, all) => {
			if (theirs.length > 0) savePayChanges(theirs, AT);
			saveHeldChanges({ entries, base, ...about });
			expect(loadPayChanges()).toMatchObject({ entries: all, ...about });
		});

		it("keeps only the first of two that can't both stand (#593)", () => {
			savePayChanges([{ ...august, id: 1 }], AT);
			saveHeldChanges({ entries: [august], base: [], ...about });
			expect(kept().changes).toEqual([august]);
		});

		it("takes the place of a list for another year", () => {
			savePayChanges([june], { year: 2025, pay: 600_000 });
			saveHeldChanges({ entries: [june, bonus], base: [june], ...about });
			expect(loadPayChanges()).toMatchObject({
				entries: [june, bonus],
				year: 2026,
			});
		});

		it("reads back what it can, and never a broken list as an empty one", () => {
			const held = { entries: [june, { id: 9 }], base: [june], ...about };
			expect(heldChangesFrom(held)).toEqual({ ...held, entries: [june] });
			expect(heldChangesFrom({ ...held, entries: [{ id: 9 }] })).toBeNull();
			expect(heldChangesFrom({ ...held, entries: [] })?.entries).toEqual([]);
			expect(heldChangesFrom({ ...held, pay: "1" })).toBeNull();
			expect(heldChangesFrom({ ...held, year: 1999 })).toBeNull();
		});
	});

	it("gives the calculation each list", () => {
		expect(
			changesFrom(
				[overtime, october, travelFrom, june, housing, august],
				today,
			),
		).toMatchObject({
			past: [june],
			later: [october],
			parts: [housing],
			once: [overtime],
			unpaid: [august],
			starts: { 2: 7 },
		});
	});

	it("takes a salary of RM0 as months without pay, whatever was added first (#593)", () => {
		const until = (id: number, month: number, pay: number): Entry =>
			({
				...june,
				id,
				until: month,
				pay,
			}) as Entry;
		const from = (id: number, month: number, pay: number): Entry =>
			({
				...october,
				id,
				from: month,
				pay,
			}) as Entry;
		const all = [
			until(1, 3, 500_000),
			until(2, 6, 0),
			from(3, 9, 0),
			from(4, 11, 700_000),
		];
		const months = [
			{ id: 2, from: 4, to: 6 },
			{ id: 3, from: 9, to: 10 },
		];
		expect(changesFrom(all, today).unpaid).toEqual(months);
		expect(changesFrom([...all].reverse(), today).unpaid).toEqual(
			[...months].reverse(),
		);
		put(all);
		expect(loadPayChanges().entries).toEqual(all);
		// Months also added on their own count once.
		const own: Entry = { type: "unpaid", id: 5, from: 3, to: 5 };
		expect(changesFrom([...all.slice(0, 2), own], today).unpaid).toEqual([
			own,
			{ id: 2, from: 6, to: 6 },
		]);
		expect(
			changesFrom([until(2, 6, 0), { ...own, from: 1, to: 7 }], today).unpaid,
		).toHaveLength(1);
	});

	it("takes RM0 on Salary as months without pay, between the salaries beside it (#596)", () => {
		const jobless = { ...today, salary: 0 };
		const months = (entries: Entry[], onSalary: typeof jobless = jobless) =>
			changesFrom(entries, onSalary).unpaid.map(({ from, to }) => [from, to]);
		expect(changesFrom([june, october], jobless).unpaid).toEqual([
			{ id: 0, from: 7, to: 9 },
		]);
		expect(months([])).toEqual([[1, 12]]);
		expect(months([june])).toEqual([[7, 12]]);
		expect(months([october])).toEqual([[1, 9]]);
		// Months added in the middle split them, so each month is counted once.
		expect(changesFrom([august], jobless).unpaid).toEqual([
			august,
			{ id: 0, from: 1, to: 7 },
			{ id: 0, from: 10, to: 12 },
		]);
		// Another salary follows straight on, so today's has no month here.
		expect(months([june, { ...october, from: 7 } as Entry])).toEqual([]);
		// RM0 with a commission is pay, as on Salary.
		const otherPay: OtherPay[] = [
			{ id: 1, kind: "commission", amount: 200_000 },
		];
		expect(changesFrom([june], { salary: 0, otherPay }).unpaid).toEqual([]);
	});
});
