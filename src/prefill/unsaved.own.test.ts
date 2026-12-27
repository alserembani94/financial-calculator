// Unsaved details with What you own's part (#320, decided on #283): what a link's items and EPF
// keys hold in the tab, and what Save writes. Through the module's own functions, with storage as
// the browser has it.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OtherPay } from "#/breakdown";
import {
	clearCommitments,
	commitmentsStorageKey,
	loadCommitments,
} from "#/commitments/storage";
import { shownDetails } from "#/salary/shown";
import { clear, load, salaryStorageKey } from "#/salary/storage";
import {
	loadSimulator,
	saveSimulator,
	simulatorStorageKey,
} from "#/simulator/storage";
import { shownItems } from "#/what-you-own/from-link";
import {
	clearWhatYouOwn,
	loadWhatYouOwn,
	nextId,
	whatYouOwnStorageKey,
} from "#/what-you-own/storage";
import {
	arrive,
	dropUnsaved,
	editUnsaved,
	editUnsavedLeftOut,
	editUnsavedOtherPay,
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

	it.each([
		["nothing saved", [], [1, 2, 3], 4],
		["items saved but no EPF", [bank(1), bank(2)], [3], 4],
	] as const)(
		"a link with items and EPF keys, %s: EPF's id is after every item's, never one of theirs (CR320-3)",
		(_, saved, ids, epfId) => {
			if (saved.length > 0) savedOwn([...saved]);
			arrive(
				saved.length > 0
					? "#own=asnb:12000&epf=85000"
					: "#own=asnb:12000&own=gold:8500&own=vehicle:40000&epf=85000&epfs=17000&epff=8000",
				load(),
			);
			const own = readUnsaved()?.own;
			expect(own?.items?.map((item) => item.id)).toEqual(ids);
			expect(own?.epf?.id).toBe(epfId);
			const shownIds = shown().map((item) => item.id);
			expect(new Set(shownIds).size).toBe(shownIds.length);
		},
	);

	it("editing a link's entry while unsaved changes that entry only: no mixed or second item (QA320-1)", () => {
		arrive("#own=asnb:12000&epf=85000", load());
		const own = readUnsaved()?.own;
		if (!own?.items || !own.epf) throw new Error("no part");
		// What you own's edit: every shown item with this id is the edited entry.
		const edited = shown().map((item) =>
			item.id === own.items?.[0].id ? { ...item, value: 1_500_000 } : item,
		);
		editUnsavedOwn({ items: edited.filter((item) => item.kind !== "epf") });
		const after = readUnsaved()?.own;
		expect(after?.items).toEqual([{ ...own.items[0], value: 1_500_000 }]);
		expect(after?.epf).toEqual(own.epf);
		expect(shown()).toHaveLength(2);
	});

	it("a link of Salary's keys with epf and an age holds EPF for the shared value, but no What you own key (CR320-4)", () => {
		arrive("#gross=8000&age=30&epf=85000", load());
		const unsaved = readUnsaved();
		expect(unsaved?.own?.epf).toMatchObject({
			epf: { persaraan: 8_500_000 },
		});
		expect(unsaved?.ownKeys).toBeUndefined();
		arrive("#gross=8000&age=30&epfs=1", load());
		expect(readUnsaved()?.ownKeys).toBe(true);
		arrive("#own=bank:1", load());
		expect(readUnsaved()?.ownKeys).toBe(true);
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

describe("Your map's field emptied from 55 (CR320-5)", () => {
	it("drops the link's EPF item when it's what's saved: Akaun 55 and Akaun Emas as one figure", () => {
		savedSalary({ age: 56 });
		savedOwn([
			epfItem({ akaun55: 30_000_000, emas: 0 }, { combined: true, age: 56 }),
		]);
		arrive("#gross=5000&age=56&epf=400000", load());
		expect(readUnsaved()?.own?.epf?.epf).toEqual({
			akaun55: 40_000_000,
			emas: 0,
		});
		editUnsaved({ savings: null }, 56);
		expect(readUnsaved()?.own).toBeUndefined();
	});
});

describe("a link with an age and EPF but no salary", () => {
	const OTHER_PAY = [{ id: 1, kind: "commission", amount: 10_000 }];

	const SAVED = {
		salary: 700_000,
		status: "married-spouse-not-working",
		children: 2,
		zakat: true,
		otherPay: OTHER_PAY,
		savingsType: "syariah",
	};
	it.each([
		[
			"#age=57&epf=100000&epftype=conventional",
			{ age: 57, savingsType: "conventional", savedOn: "2026-12-14" },
		],
		// The day is the age's, so it stays with an age the link didn't give.
		["#epf=100000", { age: 30, savedOn: "2026-06-05" }],
		["#year=2025", { age: 30, savedOn: "2026-06-05" }],
	])(
		"Save after %s changes what it gave, and keeps the rest",
		(link, given) => {
			savedSalary(SAVED);
			arrive(link, load());
			saveUnsaved();
			expect(load()).toMatchObject({ saved: { ...SAVED, ...given } });
			expect(shown().length).toBe(link.includes("epf") ? 1 : 0);
		},
	);

	it("a salary key without a salary still replaces the record", () => {
		savedSalary();
		arrive("#age=57&kids=0&status=married&spouse=working", load());
		saveUnsaved();
		expect(load()).toMatchObject({ saved: { salary: null, age: 57 } });
	});

	it("other pay added to it on Salary is a salary's: it replaces the record", () => {
		savedSalary(SAVED);
		arrive("#age=57", load());
		const added: OtherPay[] = [{ id: 1, kind: "overtime", amount: 5_000 }];
		editUnsavedOtherPay(added);
		saveUnsaved();
		expect(load()).toMatchObject({ saved: { salary: null, otherPay: added } });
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
		// EPF's box stays off: the link left EPF as it's saved (CR320-9).
		expect(loadSimulator().settings).toEqual({ retire: 55, off: ["epf"] });
		// A link that gives EPF too takes its box back on with the rest.
		saveSimulator({ off: [5, "epf"] });
		arrive("#own=bank:7&epf=100", load());
		saveUnsaved();
		expect(loadSimulator().settings).toEqual({});
	});

	it("Replace keeps an entry this build can't read, as it is: the whole list is the list this build reads (CR320-10)", () => {
		const unread = { id: 2, kind: "boat", name: "Sampan", value: 5 };
		savedOwn([bank(1), unread]);
		expect(loadWhatYouOwn()).toMatchObject({ items: [bank(1)], unread: 1 });
		arrive("#own=th:9", load());
		saveUnsaved();
		const raw = JSON.parse(
			localStorage.getItem(whatYouOwnStorageKey) ?? "{}",
		) as { items: unknown[] };
		expect(raw.items).toContainEqual(unread);
		expect(loadWhatYouOwn().items).toEqual([
			{ id: 3, kind: "th", name: "", asAt: "2026-12", value: 900 },
		]);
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

	it("the link's entries' include boxes are held in the tab, never saved: the next real entry with one of their ids starts included (CR320-2)", () => {
		savedOwn([bank(1)]);
		localStorage.setItem(
			simulatorStorageKey,
			JSON.stringify({ version: 2, off: [1, "epf"] }),
		);
		const before = localStorage.getItem(simulatorStorageKey);
		arrive("#own=bank:9&own=th:1", load());
		expect(readUnsaved()?.own?.items?.map((item) => item.id)).toEqual([2, 3]);
		editUnsavedLeftOut([2]);
		expect(readUnsaved()?.ownOff).toEqual([2]);
		expect(localStorage.getItem(simulatorStorageKey)).toBe(before);
		// The tab closes: What you own gives 2 to the next entry, and the Simulator's saved boxes
		// don't name it.
		sessionStorage.clear();
		dropUnsaved();
		expect(nextId(loadWhatYouOwn().items)).toBe(2);
		expect(loadSimulator().settings.off).toEqual([1, "epf"]);
	});

	it("a box held for an entry removed in the tab goes with it, so an entry added there in its place starts included", () => {
		arrive("#own=bank:9&own=th:1", load());
		editUnsavedLeftOut([2]);
		const own = readUnsaved()?.own;
		if (!own?.items) throw new Error("no items");
		editUnsavedOwn({ items: own.items.filter((item) => item.id !== 2) });
		expect(readUnsaved()?.ownOff).toBeUndefined();
		editUnsavedOwn({
			items: [{ ...bank(2), value: 7 }, ...own.items.slice(1)],
		});
		expect(readUnsaved()?.ownOff).toBeUndefined();
		// Held boxes that name no entry aren't read back.
		editUnsavedLeftOut([2, 99, 2]);
		expect(readUnsaved()?.ownOff).toEqual([2]);
		// Save takes the link's boxes with it: nothing of them is saved.
		saveUnsaved();
		expect(loadSimulator().settings).toEqual({});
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
