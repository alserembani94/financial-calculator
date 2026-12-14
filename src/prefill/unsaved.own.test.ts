// Unsaved details with What you own's part (#320, decided on #283): what a link's items and EPF
// keys hold in the tab, and what Save writes. Through the module's own functions, with storage as
// the browser has it.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	clearCommitments,
	commitmentsStorageKey,
	loadCommitments,
} from "#/commitments/storage";
import { shownDetails } from "#/salary/shown";
import { clear, load, salaryStorageKey } from "#/salary/storage";
import { loadSimulator, simulatorStorageKey } from "#/simulator/storage";
import { shownItems } from "#/what-you-own/from-link";
import {
	clearWhatYouOwn,
	loadWhatYouOwn,
	whatYouOwnStorageKey,
} from "#/what-you-own/storage";
import {
	arrive,
	dropUnsaved,
	editUnsaved,
	editUnsavedOwn,
	readUnsaved,
	saveUnsaved,
	unsavedStorageKey,
} from "./unsaved";

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-14T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	clearCommitments();
	clearWhatYouOwn();
	dropUnsaved();
	localStorage.clear();
	sessionStorage.clear();
});

const SALARY = {
	salary: 500_000,
	age: 30,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-06-05",
	savingsNow: null,
	savingsType: "conventional",
};
const savedSalary = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({ ...SALARY, ...more }),
	);
const savedOwn = (items: Record<string, unknown>[], more = {}) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 5, items, ...more }),
	);
const bank = (id: number, value = 500_000) => ({
	id,
	kind: "bank" as const,
	name: "",
	asAt: "2026-12",
	value,
});
const epfItem = (
	epf: Record<string, number>,
	more: Record<string, unknown> = {},
) => ({
	id: 9,
	kind: "epf",
	name: "",
	asAt: "2026-11",
	epf,
	enteredOn: "2026-11-02",
	...more,
});
const shown = () =>
	shownItems(loadWhatYouOwn().items, readUnsaved()?.own ?? null);

describe("arriving with What you own's keys (#320)", () => {
	it("a link of items only holds them, numbered after every id given, with no details", () => {
		savedSalary();
		savedOwn([bank(1), bank(4)], { lastId: 7 });
		expect(arrive("#own=asnb:12000&own=gold:8500", load())).toEqual({
			kind: "unsaved",
		});
		const unsaved = readUnsaved();
		expect(unsaved?.details).toBe(false);
		expect(shownDetails().unsaved).toBeNull();
		expect(unsaved?.own).toEqual({
			items: [
				{ id: 8, kind: "asnb", name: "", asAt: "2026-12", value: 1_200_000 },
				// Gold from a link is one value: no units or price (#283, 4).
				{ id: 9, kind: "gold", name: "", asAt: "2026-12", value: 850_000 },
			],
			epf: null,
		});
		// What you own shows the link's list in place of the saved one; nothing saved changes.
		expect(shown().map((item) => item.id)).toEqual([8, 9]);
		expect(loadWhatYouOwn().items).toEqual([bank(1), bank(4)]);
	});

	it("a link with salary and items carries both; its epf is What you own's, never the details'", () => {
		expect(
			arrive("#gross=6000&age=30&epf=85000&own=bank:5000", load()),
		).toEqual({ kind: "unsaved" });
		const unsaved = readUnsaved();
		expect(unsaved?.details).toBeUndefined();
		expect(unsaved?.values).toMatchObject({
			salary: 600_000,
			age: 30,
			savings: 8_500_000,
		});
		expect(unsaved?.own?.epf).toMatchObject({
			epf: { persaraan: 8_500_000, sejahtera: 0, fleksibel: 0 },
			enteredOn: "2026-12-14",
			asAt: "2026-12",
		});
	});

	it("a link of items and epf with saved Details never carries the details: Salary stays as saved", () => {
		savedSalary();
		arrive("#epf=85000&own=bank:5000", load());
		expect(readUnsaved()?.details).toBe(false);
		expect(shownDetails().unsaved).toBeNull();
		saveUnsaved();
		expect(load()).toMatchObject({
			kind: "saved",
			saved: { salary: 500_000, age: 30 },
		});
		expect(loadWhatYouOwn().items).toMatchObject([
			{ kind: "bank", value: 500_000 },
			{ kind: "epf", epf: { persaraan: 8_500_000 } },
		]);
	});

	it("EPF keys change only the accounts they give; the rest of EPF stays", () => {
		savedSalary();
		savedOwn([
			epfItem(
				{ persaraan: 100, sejahtera: 200, fleksibel: 300 },
				{ monthly: 10_000, route: "topup" },
			),
		]);
		arrive("#epfs=17000", load());
		expect(readUnsaved()?.own).toEqual({
			items: null,
			epf: {
				id: 9,
				kind: "epf",
				name: "",
				asAt: "2026-12",
				epf: { persaraan: 100, sejahtera: 1_700_000, fleksibel: 300 },
				enteredOn: "2026-12-14",
				monthly: 10_000,
				route: "topup",
			},
		});
	});

	it("from 55 by the saved age, only epf is read: epfs and epff are left out, with the note", () => {
		savedSalary({ age: 56 });
		expect(arrive("#epf=300000&epfs=1000&epff=2000", load())).toEqual({
			kind: "unsaved",
		});
		const unsaved = readUnsaved();
		expect(unsaved?.notes.unusable).toBe(true);
		expect(unsaved?.own?.epf).toMatchObject({
			epf: { akaun55: 30_000_000, emas: 0 },
			combined: true,
		});
		// With nothing else usable, only the note.
		dropUnsaved();
		expect(arrive("#epfs=1000", load())).toEqual({
			kind: "empty",
			notes: { unusable: true, askedYear: null },
		});
		expect(readUnsaved()).toBeNull();
	});

	it("items and EPF the same as what's saved show no band, and hold nothing", () => {
		savedSalary();
		savedOwn([
			epfItem({ persaraan: 8_500_000, sejahtera: 0, fleksibel: 0 }),
			bank(1),
		]);
		expect(arrive("#own=bank:5000&epf=85000&epfs=0", load())).toEqual({
			kind: "same",
		});
		expect(readUnsaved()).toBeNull();
		// A name of its own is something the link would clear: not the same.
		savedOwn([{ ...bank(1), name: "Salary account" }]);
		expect(arrive("#own=bank:5000", load())).toEqual({ kind: "unsaved" });
	});

	it("a later link without What you own keys replaces the earlier link's part", () => {
		arrive("#own=bank:5000", load());
		arrive("#gross=6000", load());
		expect(readUnsaved()?.own).toBeUndefined();
	});
});

describe("editing What you own's part while it's unsaved (#320)", () => {
	it("keeps edits to the items and EPF in the tab, never in the saved list", () => {
		savedOwn([bank(1)]);
		arrive("#own=th:100&epf=1000", load());
		const own = readUnsaved()?.own;
		if (!own?.items || !own.epf) throw new Error("no part");
		editUnsavedOwn({ items: [...own.items, { ...bank(5), value: 7 }] });
		expect(readUnsaved()?.own?.items?.map((item) => item.id)).toEqual([2, 5]);
		editUnsavedOwn({ items: [] });
		// Remove all is the person's: Replace empties the list.
		expect(readUnsaved()?.own?.items).toEqual([]);
		expect(loadWhatYouOwn().items).toEqual([bank(1)]);
	});

	it("Your map's figure typed while the link shows goes to the link's EPF too", () => {
		arrive("#gross=5000&age=30&epf=45000&epfs=100", load());
		editUnsaved({ savings: 5_000_000 }, 30);
		expect(readUnsaved()?.values.savings).toBe(5_000_000);
		expect(readUnsaved()?.own?.epf?.epf).toEqual({
			persaraan: 5_000_000,
			sejahtera: 10_000,
			fleksibel: 0,
		});
	});

	it("emptied, the link's figure goes, and with nothing else from the link its EPF item too", () => {
		arrive("#gross=5000&age=30&epf=45000", load());
		editUnsaved({ savings: null }, 30);
		expect(readUnsaved()?.own).toBeUndefined();
		saveUnsaved();
		expect(loadWhatYouOwn().items).toEqual([]);
	});
});

describe("Save and Replace with What you own's part (#320)", () => {
	it("Replace swaps the whole list but EPF, under new ids, and unlinks a replaced property's loan", () => {
		savedSalary();
		savedOwn([
			epfItem({ persaraan: 100, sejahtera: 0, fleksibel: 0 }),
			bank(1),
			{ ...bank(2, 90_000_000), kind: "property" },
		]);
		localStorage.setItem(
			commitmentsStorageKey,
			JSON.stringify({
				lines: [
					{
						id: 1,
						kind: "house",
						amount: 200_000,
						name: "",
						enteredIn: "2026-12",
						assetId: 2,
					},
				],
			}),
		);
		arrive("#own=property:800000&own=gold:1000", load());
		saveUnsaved();
		// EPF as it was, with what Salary's record holds of it now (#311).
		expect(loadWhatYouOwn().items).toEqual([
			{
				...epfItem({ persaraan: 100, sejahtera: 0, fleksibel: 0 }),
				salaryCopy: { amount: 100, band: "under-55", enteredOn: "2026-11-02" },
			},
			{
				id: 10,
				kind: "property",
				name: "",
				asAt: "2026-12",
				value: 80_000_000,
			},
			{ id: 11, kind: "gold", name: "", asAt: "2026-12", value: 100_000 },
		]);
		// The loan keeps its details and loses the link (#283, 6).
		const [loan] = loadCommitments().lines;
		expect(loan).toMatchObject({ id: 1, kind: "house", amount: 200_000 });
		expect(loan).not.toHaveProperty("assetId");
		expect(readUnsaved()).toBeNull();
	});

	it("Replace takes the Simulator's include boxes back on, so no old id matches a new entry (#318)", () => {
		savedOwn([bank(1), bank(2)]);
		localStorage.setItem(
			simulatorStorageKey,
			JSON.stringify({ version: 2, retire: 55, off: [1, "epf"] }),
		);
		arrive("#own=bank:5", load());
		saveUnsaved();
		expect(loadSimulator().settings).toEqual({ retire: 55 });
	});

	it("a link with EPF keys but no items leaves the list and the include boxes as they are", () => {
		savedSalary();
		savedOwn([bank(1)]);
		localStorage.setItem(
			simulatorStorageKey,
			JSON.stringify({ version: 2, off: [1] }),
		);
		arrive("#epf=1000&epff=20", load());
		saveUnsaved();
		expect(loadWhatYouOwn().items).toMatchObject([
			bank(1),
			{
				kind: "epf",
				epf: { persaraan: 100_000, sejahtera: 0, fleksibel: 2_000 },
			},
		]);
		expect(loadSimulator().settings).toEqual({ off: [1] });
	});

	it("EPF's figure is written through to Salary's record, as any EPF save is (#311)", () => {
		savedSalary();
		arrive("#epf=45000&own=bank:1", load());
		saveUnsaved();
		expect(load()).toMatchObject({
			saved: {
				salary: 500_000,
				savingsNow: {
					amount: 4_500_000,
					band: "under-55",
					enteredOn: "2026-12-14",
				},
			},
		});
	});

	it("Discard leaves what's saved as it was", () => {
		savedOwn([bank(1)]);
		arrive("#own=bank:9&epf=5", load());
		dropUnsaved();
		expect(sessionStorage.getItem(unsavedStorageKey)).toBeNull();
		expect(loadWhatYouOwn().items).toEqual([bank(1)]);
	});

	it("Discard, or the next link, takes the include boxes for the link's entries back on: their ids were never given", () => {
		savedOwn([bank(1)]);
		arrive("#own=bank:9&own=th:1", load());
		expect(readUnsaved()?.own?.items?.map((item) => item.id)).toEqual([2, 3]);
		localStorage.setItem(
			simulatorStorageKey,
			JSON.stringify({ version: 2, off: [1, 2, "epf"] }),
		);
		arrive("#own=bank:7", load());
		// The next link's entry takes id 2 again: its box isn't left off.
		expect(loadSimulator().settings).toEqual({ off: [1, "epf"] });
		localStorage.setItem(
			simulatorStorageKey,
			JSON.stringify({ version: 2, off: [1, 2] }),
		);
		dropUnsaved();
		expect(loadSimulator().settings).toEqual({ off: [1] });
	});

	it("held items that don't read back are no part, never an empty list (CR229-2)", () => {
		savedOwn([bank(1)]);
		sessionStorage.setItem(
			unsavedStorageKey,
			JSON.stringify({
				link: "",
				details: false,
				own: { items: [{ id: 1, kind: "boat", value: 5 }] },
			}),
		);
		expect(readUnsaved()).toBeNull();
	});
});
