// EPF retirement savings now, one stored value for What you own and Your map (#311): carried in
// from Salary's record where Your map used to keep it, read for an age, written by Your map, and
// written through to Salary's record for older builds (CR311-2).

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	clear,
	load,
	type SavingsNow,
	salaryStorageKey,
} from "#/salary/storage";
import {
	keepSharedSavings,
	loadOwn,
	savedAge,
	saveEpf,
	sharedSavings,
	syncAfter,
	syncWithSalary,
} from "./epf-store";
import type { EpfItem, ValueItem } from "./index";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "./storage";

const DETAILS = {
	salary: 500_000,
	age: 30,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-06-01",
	savingsType: "conventional",
};
const salary = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({ ...DETAILS, ...more }),
	);
const salaryKept = () =>
	JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null") as Record<
		string,
		unknown
	> | null;
const own = (items: unknown[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 1, items }),
	);
const ownKept = () =>
	(
		JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
			items: unknown[];
		} | null
	)?.items ?? null;

const bank: ValueItem = {
	id: 1,
	kind: "bank",
	name: "",
	asAt: "2026-11",
	value: 100_000,
};
const epf = (more: Partial<EpfItem> = {}): EpfItem => ({
	id: 2,
	kind: "epf",
	name: "",
	asAt: "2026-11",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
	enteredOn: "2026-11-20",
	...more,
});
const under55 = (amount: number, enteredOn = "2026-10-01"): SavingsNow => ({
	amount,
	band: "under-55",
	enteredOn,
});

/** What you own's record refuses every save (full), as the browser would. */
function fullOwn() {
	const real = localStorage;
	vi.stubGlobal("localStorage", {
		getItem: (key: string) => real.getItem(key),
		setItem: (key: string, value: string) => {
			if (key === whatYouOwnStorageKey)
				throw new DOMException("Full", "QuotaExceededError");
			real.setItem(key, value);
		},
		removeItem: (key: string) => real.removeItem(key),
		clear: () => real.clear(),
	});
}

/** Your map's figure for an age as a page reads it: in step with Salary's record first. */
const shared = (age: number) => {
	syncWithSalary();
	return sharedSavings(age);
};

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clear();
	clearWhatYouOwn();
	localStorage.clear();
});

describe("Your map's figure, carried from Salary's record into EPF (#311)", () => {
	it("under 55: into Akaun Persaraan, with its day and month; Salary's record keeps it as the copy, and the item says so", () => {
		salary({ savingsNow: under55(4_500_000) });
		syncWithSalary();
		expect(ownKept()).toEqual([
			{
				id: 1,
				kind: "epf",
				name: "",
				asAt: "2026-10",
				epf: { persaraan: 4_500_000, sejahtera: 0, fleksibel: 0 },
				enteredOn: "2026-10-01",
				salaryCopy: under55(4_500_000),
			},
		]);
		// Not taken out (CR311-2): main's Your map reads it there.
		expect(salaryKept()).toEqual({
			...DETAILS,
			savingsNow: under55(4_500_000),
		});
	});

	it("under 55, over an EPF item: Akaun Persaraan replaced, the other accounts and the rest kept, the id kept", () => {
		own([bank, epf({ monthly: 50_000, route: "topup" })]);
		salary({ savingsNow: under55(6_000_000, "2026-12-01") });
		syncWithSalary();
		expect(ownKept()).toEqual([
			bank,
			epf({
				asAt: "2026-12",
				epf: { persaraan: 6_000_000, sejahtera: 900_000, fleksibel: 600_000 },
				enteredOn: "2026-12-01",
				monthly: 50_000,
				route: "topup",
				salaryCopy: under55(6_000_000, "2026-12-01"),
			}),
		]);
	});

	it("under 55, over an EPF item with a voluntary amount paid in (#315): the amount paid in kept", () => {
		const paidThisYear = { year: 2026, amount: 120_000 };
		own([epf({ paidThisYear })]);
		salary({ savingsNow: under55(6_000_000, "2026-12-01") });
		syncWithSalary();
		expect(ownKept()).toEqual([
			epf({
				asAt: "2026-12",
				epf: { persaraan: 6_000_000, sejahtera: 900_000, fleksibel: 600_000 },
				enteredOn: "2026-12-01",
				paidThisYear,
				salaryCopy: under55(6_000_000, "2026-12-01"),
			}),
		]);
	});

	it("emptied in an older build, over an EPF item holding only Persaraan and a voluntary amount paid in (#315): kept, Persaraan at 0.00, the amount paid in as it was", () => {
		const paidThisYear = { year: 2026, amount: 120_000 };
		const copy = under55(4_500_000, "2026-11-20");
		own([
			epf({
				epf: { persaraan: 4_500_000, sejahtera: 0, fleksibel: 0 },
				paidThisYear,
				salaryCopy: copy,
			}),
		]);
		// Salary's record saved again with Your map's figure emptied.
		salary({ savingsNow: null });
		syncWithSalary();
		const kept = ownKept() as EpfItem[];
		expect(kept).toHaveLength(1);
		expect(kept[0]).toMatchObject({
			kind: "epf",
			asAt: "2026-12",
			epf: { persaraan: 0, sejahtera: 0, fleksibel: 0 },
			enteredOn: "2026-12-10",
			paidThisYear,
		});
	});

	it("from 55: into Akaun 55, Akaun Emas at 0.00, with the note until the form is saved (#279, 2)", () => {
		own([epf({ epf: { akaun55: 100, emas: 200 } })]);
		const figure: SavingsNow = {
			amount: 30_000_000,
			band: "55-to-59",
			enteredOn: "2026-09-09",
		};
		salary({ age: 57, savingsNow: figure });
		syncWithSalary();
		expect(ownKept()).toEqual([
			epf({
				asAt: "2026-09",
				epf: { akaun55: 30_000_000, emas: 0 },
				enteredOn: "2026-09-09",
				combined: true,
				salaryCopy: figure,
			}),
		]);
		expect(salaryKept()).toMatchObject({ savingsNow: figure });
	});

	it("the next figure under 55 takes the note away", () => {
		own([epf({ epf: { akaun55: 100, emas: 0 }, combined: true })]);
		salary({ savingsNow: under55(1_000) });
		syncWithSalary();
		expect(ownKept()).toEqual([
			epf({
				asAt: "2026-10",
				epf: { persaraan: 1_000, sejahtera: 0, fleksibel: 0 },
				enteredOn: "2026-10-01",
				salaryCopy: under55(1_000),
			}),
		]);
	});

	it("does nothing with no figure there and no EPF item, or no record", () => {
		syncWithSalary();
		expect(ownKept()).toBeNull();
		salary();
		syncWithSalary();
		expect(ownKept()).toBeNull();
		expect(salaryKept()).toEqual(DETAILS);
	});

	it("is what What you own's list reads first", () => {
		salary({ savingsNow: under55(4_500_000) });
		expect(loadOwn().items).toEqual([
			expect.objectContaining({ kind: "epf", id: 1 }),
		]);
	});

	it("runs once: what's typed since on either page is never carried over by the figure carried in", () => {
		salary({ savingsNow: under55(4_500_000) });
		syncWithSalary();
		keepSharedSavings({ amount: 5_000_000, enteredOn: "2026-12-10" }, 30);
		syncWithSalary();
		expect(shared(30)?.amount).toBe(5_000_000);
		expect(salaryKept()).toMatchObject({
			savingsNow: under55(5_000_000, "2026-12-10"),
		});
		// What you own's form, then a read: the same.
		saveEpf({
			kind: "epf",
			name: "",
			asAt: "2026-12",
			epf: { persaraan: 7_000_000, sejahtera: 1, fleksibel: 2 },
			enteredOn: "2026-12-10",
		});
		expect(loadOwn().items).toEqual([
			expect.objectContaining({
				epf: { persaraan: 7_000_000, sejahtera: 1, fleksibel: 2 },
				salaryCopy: under55(7_000_000, "2026-12-10"),
			}),
		]);
		expect(salaryKept()).toMatchObject({
			savingsNow: under55(7_000_000, "2026-12-10"),
		});
	});

	it("while What you own's record can't keep it, shows it in this tab and leaves it in Salary's record, where a new figure is still carried in", () => {
		salary({ savingsNow: under55(4_500_000) });
		fullOwn();
		expect(loadOwn()).toMatchObject({
			blocked: true,
			items: [{ epf: { persaraan: 4_500_000 } }],
		});
		expect(ownKept()).toBeNull();
		expect(salaryKept()).toMatchObject({ savingsNow: under55(4_500_000) });
		// Your map changes it in this tab: written through to Salary's record, which keeps it.
		expect(
			keepSharedSavings({ amount: 5_000_000, enteredOn: "2026-12-10" }, 30),
		).toBe(false);
		expect(shared(30)?.amount).toBe(5_000_000);
		expect(salaryKept()).toMatchObject({
			savingsNow: under55(5_000_000, "2026-12-10"),
		});
		// A new figure in Salary's record (an older build's) is carried in.
		salary({ savingsNow: under55(7_000_000, "2026-12-10") });
		expect(shared(30)?.amount).toBe(7_000_000);
	});

	it("a newer build's What you own record is read-only: the figure stays in Salary's record", () => {
		const newer = JSON.stringify({ version: 6, items: [bank] });
		localStorage.setItem(whatYouOwnStorageKey, newer);
		salary({ savingsNow: under55(4_500_000) });
		syncWithSalary();
		expect(localStorage.getItem(whatYouOwnStorageKey)).toBe(newer);
		expect(salaryKept()).toMatchObject({ savingsNow: under55(4_500_000) });
		expect(shared(30)?.amount).toBe(4_500_000);
	});
});

describe("Your map's figure, written through to Salary's record for older builds (CR311-2, QA311-1)", () => {
	it("an edit on Your map, under 55: Akaun Persaraan, in Salary's record as main's Your map reads it", () => {
		salary();
		own([epf({ salaryCopy: undefined })]);
		keepSharedSavings({ amount: 4_000_000, enteredOn: "2026-12-10" }, 30);
		// Salary's own reader, the one main's Your map uses (unchanged since main).
		const loaded = load();
		expect(loaded.kind === "saved" && loaded.saved.savingsNow).toEqual(
			under55(4_000_000, "2026-12-10"),
		);
	});

	it("What you own's form from 55: Akaun 55 and Akaun Emas together, with the band for Salary's age", () => {
		salary({ age: 58 });
		saveEpf({
			kind: "epf",
			name: "",
			asAt: "2026-12",
			epf: { akaun55: 30_000_000, emas: 1_234_567 },
			enteredOn: "2026-12-10",
		});
		const loaded = load();
		expect(loaded.kind === "saved" && loaded.saved.savingsNow).toEqual({
			amount: 31_234_567,
			band: "55-to-59",
			enteredOn: "2026-12-10",
		});
		expect(ownKept()).toEqual([
			expect.objectContaining({
				salaryCopy: {
					amount: 31_234_567,
					band: "55-to-59",
					enteredOn: "2026-12-10",
				},
			}),
		]);
	});

	it("an age that crosses 55 on Salary: the moved figure is written the next time either page reads it", () => {
		const copy = under55(4_500_000, "2026-11-20");
		salary({ savingsNow: copy });
		own([epf({ salaryCopy: copy })]);
		syncWithSalary();
		// Salary saves the new age, keeping the copy as it was.
		salary({ age: 55, savingsNow: copy });
		expect(shared(55)).toMatchObject({ amount: 6_000_000, moved: true });
		expect(salaryKept()).toMatchObject({
			savingsNow: {
				amount: 6_000_000,
				band: "55-to-59",
				enteredOn: "2026-11-20",
			},
		});
		// In step now: read again, nothing moves.
		const before = [
			localStorage.getItem(salaryStorageKey),
			localStorage.getItem(whatYouOwnStorageKey),
		];
		syncWithSalary();
		expect([
			localStorage.getItem(salaryStorageKey),
			localStorage.getItem(whatYouOwnStorageKey),
		]).toEqual(before);
	});

	it("past what Salary's record takes (Akaun 55 moved at 55, PM311-3): none there, and the item holds it", () => {
		salary({ age: 56 });
		own([
			epf({
				epf: { persaraan: 500_000_000, sejahtera: 13_000_000, fleksibel: 55 },
			}),
		]);
		expect(shared(56)?.amount).toBe(513_000_055);
		const loaded = load();
		expect(loaded.kind === "saved" && loaded.saved.savingsNow).toBeNull();
		expect(ownKept()).toEqual([
			expect.not.objectContaining({ salaryCopy: expect.anything() }),
		]);
	});

	it("no age saved: nothing written to Salary's record", () => {
		salary({ age: null });
		saveEpf({
			kind: "epf",
			name: "",
			asAt: "2026-12",
			epf: { persaraan: 1, sejahtera: 0, fleksibel: 0 },
			enteredOn: "2026-12-10",
			age: 30,
		});
		expect(salaryKept()).toEqual({ ...DETAILS, age: null });
	});

	it("no age saved: a figure there is carried in once, and never again over an edit", () => {
		salary({ age: null, savingsNow: under55(4_500_000) });
		syncWithSalary();
		expect(ownKept()).toEqual([
			expect.objectContaining({ salaryCopy: under55(4_500_000) }),
		]);
		saveEpf({
			kind: "epf",
			name: "",
			asAt: "2026-12",
			epf: { persaraan: 1_000, sejahtera: 0, fleksibel: 0 },
			enteredOn: "2026-12-10",
			age: 30,
		});
		syncWithSalary();
		expect(ownKept()).toEqual([
			expect.objectContaining({
				epf: { persaraan: 1_000, sejahtera: 0, fleksibel: 0 },
			}),
		]);
	});

	it("an older tab's figure, saved after this page's: the newest wins, and is carried in", () => {
		salary();
		keepSharedSavings({ amount: 4_000_000, enteredOn: "2026-12-09" }, 30);
		own([
			...((ownKept() ?? []) as EpfItem[]).map((each) => ({
				...each,
				epf: { persaraan: 4_000_000, sejahtera: 1_000, fleksibel: 2_000 },
			})),
		]);
		// Main's Your map in an older tab writes Salary's record as it always did.
		salary({ savingsNow: under55(8_000_000, "2026-12-10") });
		expect(shared(30)).toMatchObject({
			amount: 8_000_000,
			enteredOn: "2026-12-10",
		});
		expect(ownKept()).toEqual([
			expect.objectContaining({
				epf: { persaraan: 8_000_000, sejahtera: 1_000, fleksibel: 2_000 },
				salaryCopy: under55(8_000_000, "2026-12-10"),
			}),
		]);
	});

	it("an older tab's figure from 55 takes the place of the split (CR311-5): the newest wins", () => {
		salary({ age: 57 });
		saveEpf({
			kind: "epf",
			name: "",
			asAt: "2026-12",
			epf: { akaun55: 1_000_000, emas: 200_000 },
			enteredOn: "2026-12-09",
			monthly: 10_000,
			route: "simpan",
		});
		const figure: SavingsNow = {
			amount: 1_500_000,
			band: "55-to-59",
			enteredOn: "2026-12-10",
		};
		salary({ age: 57, savingsNow: figure });
		expect(loadOwn().items).toEqual([
			expect.objectContaining({
				epf: { akaun55: 1_500_000, emas: 0 },
				combined: true,
				monthly: 10_000,
				route: "simpan",
			}),
		]);
	});

	it.each([
		[
			"Persaraan was all it held: EPF goes",
			{ epf: { persaraan: 1, sejahtera: 0, fleksibel: 0 } },
			[],
		],
		[
			"it held more: Persaraan is 0.00",
			{ epf: { persaraan: 1, sejahtera: 5, fleksibel: 0 } },
			[
				expect.objectContaining({
					epf: { persaraan: 0, sejahtera: 5, fleksibel: 0 },
					enteredOn: "2026-12-10",
				}),
			],
		],
	])(
		"an older tab's emptied field (no figure where this page wrote one): %s",
		(_, more, after) => {
			salary();
			own([bank]);
			saveEpf({
				kind: "epf",
				name: "",
				asAt: "2026-12",
				enteredOn: "2026-12-09",
				...(more as Pick<EpfItem, "epf">),
			});
			expect(salaryKept()).toMatchObject({ savingsNow: { amount: 1 } });
			// Main's Your map empties its field in an older tab.
			salary({ savingsNow: null });
			expect(loadOwn().items).toEqual([bank, ...after]);
		},
	);

	it("a crash after the item's save, before Salary's: the next read writes the new figure through, never the old one back", () => {
		salary({ savingsNow: under55(4_500_000) });
		syncWithSalary();
		// The item saved with the new figure and its old copy, as `keepSharedSavings` saves it first.
		const [item] = ownKept() as EpfItem[];
		own([
			{
				...item,
				epf: { ...item.epf, persaraan: 9_000_000 },
				enteredOn: "2026-12-10",
			},
		]);
		expect(shared(30)?.amount).toBe(9_000_000);
		expect(salaryKept()).toMatchObject({
			savingsNow: under55(9_000_000, "2026-12-10"),
		});
	});

	it("a crash after Salary's save, before the item's copy: the next read carries the same figure in, and records it", () => {
		salary({ savingsNow: under55(4_500_000) });
		syncWithSalary();
		const [item] = ownKept() as EpfItem[];
		own([
			{
				...item,
				epf: { ...item.epf, persaraan: 9_000_000 },
				enteredOn: "2026-12-10",
				asAt: "2026-07",
			},
		]);
		salary({ savingsNow: under55(9_000_000, "2026-12-10") });
		expect(shared(30)?.amount).toBe(9_000_000);
		expect(ownKept()).toEqual([
			expect.objectContaining({
				asAt: "2026-07",
				salaryCopy: under55(9_000_000, "2026-12-10"),
			}),
		]);
	});

	it("from 55, a crash after Salary's save, before the item's copy: the split, and its as at, stay (RE311-1)", () => {
		salary({ age: 57 });
		saveEpf({
			kind: "epf",
			name: "",
			asAt: "2026-06",
			epf: { akaun55: 1_000_000, emas: 200_000 },
			enteredOn: "2026-12-01",
		});
		const [item] = ownKept() as EpfItem[];
		own([
			{
				...item,
				epf: { akaun55: 2_000_000, emas: 500_000 },
				enteredOn: "2026-12-10",
			},
		]);
		salary({
			age: 57,
			savingsNow: {
				amount: 2_500_000,
				band: "55-to-59",
				enteredOn: "2026-12-10",
			},
		});
		syncWithSalary();
		const [after] = ownKept() as EpfItem[];
		expect(after.epf).toEqual({ akaun55: 2_000_000, emas: 500_000 });
		expect(after.combined).toBeFalsy();
		expect(after.asAt).toBe("2026-06");
		expect(after.salaryCopy).toEqual({
			amount: 2_500_000,
			band: "55-to-59",
			enteredOn: "2026-12-10",
		});
	});

	it("Salary's record refusing the write (full): the copy stays what it holds, so a later read writes the change, never the old figure back", async () => {
		salary({ savingsNow: under55(4_500_000) });
		syncWithSalary();
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: (key: string, value: string) => {
				if (key === salaryStorageKey)
					throw new DOMException("Full", "QuotaExceededError");
				real.setItem(key, value);
			},
			removeItem: (key: string) => real.removeItem(key),
			clear: () => real.clear(),
		});
		expect(
			keepSharedSavings({ amount: 5_000_000, enteredOn: "2026-12-10" }, 30),
		).toBe(true);
		vi.unstubAllGlobals();
		expect(ownKept()).toEqual([
			expect.objectContaining({
				epf: expect.objectContaining({ persaraan: 5_000_000 }),
				salaryCopy: under55(4_500_000),
			}),
		]);
		expect(salaryKept()).toMatchObject({ savingsNow: under55(4_500_000) });
		// This tab still shows its refused copy of Salary's details (5,000,000). Another tab then
		// saves a newer figure on the item: this tab's unkept copy isn't carried over it.
		const [held] = ownKept() as EpfItem[];
		own([
			{
				...held,
				epf: { ...held.epf, persaraan: 6_000_000 },
				enteredOn: "2026-12-11",
			},
		]);
		syncWithSalary();
		expect(ownKept()).toEqual([
			expect.objectContaining({
				epf: expect.objectContaining({ persaraan: 6_000_000 }),
			}),
		]);
		// Another tab (fresh modules, no copy held in memory) reads it.
		vi.resetModules();
		const fresh = await import("./epf-store");
		fresh.syncWithSalary();
		expect(fresh.sharedSavings(30)?.amount).toBe(6_000_000);
		expect(salaryKept()).toMatchObject({
			savingsNow: expect.objectContaining({ amount: 6_000_000 }),
		});
	});

	it("another tab's Clear removes What you own's record before Salary's: nothing is carried back in between (QA311-2)", () => {
		salary({ savingsNow: under55(4_500_000) });
		syncWithSalary();
		localStorage.removeItem(whatYouOwnStorageKey);
		syncAfter(
			new StorageEvent("storage", {
				key: whatYouOwnStorageKey,
				newValue: null,
			}),
		);
		expect(ownKept()).toBeNull();
		syncAfter(new StorageEvent("storage", { key: null }));
		expect(ownKept()).toBeNull();
		// Positive control: any other change syncs, and would have carried it back.
		syncAfter(
			new StorageEvent("storage", {
				key: salaryStorageKey,
				newValue: localStorage.getItem(salaryStorageKey),
			}),
		);
		expect(ownKept()).toHaveLength(1);
	});

	it("Clear saved details clears both records", () => {
		salary({ savingsNow: under55(4_500_000) });
		own([bank]);
		syncWithSalary();
		expect(ownKept()).toHaveLength(2);
		clear();
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		expect(localStorage.getItem(whatYouOwnStorageKey)).toBeNull();
	});

	it("main's Clear (Salary's record only), then details saved again: the figure reads as emptied", () => {
		salary({ savingsNow: under55(4_500_000) });
		syncWithSalary();
		localStorage.removeItem(salaryStorageKey);
		expect(shared(30)?.amount).toBe(4_500_000);
		salary();
		expect(shared(30)).toBeNull();
	});
});

describe("Your map's figure, read for an age (ADR-0007, #311)", () => {
	it("is nothing with no EPF item", () => {
		own([bank]);
		expect(sharedSavings(30)).toBeNull();
	});

	it("under 55: Akaun Persaraan, with its day", () => {
		own([epf()]);
		expect(sharedSavings(30)).toEqual({
			amount: 4_500_000,
			band: "under-55",
			enteredOn: "2026-11-20",
			moved: false,
		});
	});

	it("from 55, with accounts saved under 55: the three moved into Akaun 55, said so; nothing written", () => {
		own([epf()]);
		const before = localStorage.getItem(whatYouOwnStorageKey);
		expect(sharedSavings(55)).toEqual({
			amount: 6_000_000,
			band: "55-to-59",
			enteredOn: "2026-11-20",
			moved: true,
		});
		expect(localStorage.getItem(whatYouOwnStorageKey)).toBe(before);
	});

	it("from 55: Akaun 55 and Akaun Emas together; under 55 (an age put right) too", () => {
		own([epf({ epf: { akaun55: 30_000_000, emas: 1_200_000 } })]);
		expect(sharedSavings(57)).toMatchObject({
			amount: 31_200_000,
			band: "55-to-59",
			moved: false,
		});
		expect(sharedSavings(50)).toMatchObject({
			amount: 31_200_000,
			band: "under-55",
			moved: false,
		});
	});

	it("reads the age Salary's details were saved with, or none", () => {
		expect(savedAge()).toBeNull();
		salary({ age: 44 });
		expect(savedAge()).toBe(44);
		salary({ age: 120 });
		expect(savedAge()).toBeNull();
	});
});

describe("Your map's figure, written under 55 (#311)", () => {
	it("adds EPF with Akaun Persaraan, the other accounts at 0.00, as at the figure's month, with the next id", () => {
		own([bank]);
		expect(
			keepSharedSavings({ amount: 4_500_000, enteredOn: "2026-12-10" }, 30),
		).toBe(true);
		expect(ownKept()).toEqual([
			bank,
			{
				id: 2,
				kind: "epf",
				name: "",
				asAt: "2026-12",
				epf: { persaraan: 4_500_000, sejahtera: 0, fleksibel: 0 },
				enteredOn: "2026-12-10",
			},
		]);
	});

	it("changes Akaun Persaraan only, keeping the other accounts, the voluntary amount and i-Invest", () => {
		const more = {
			monthly: 50_000,
			route: "simpan" as const,
			invest: { value: 1_000, asAt: "2026-01" },
			age: 30,
		};
		own([epf(more), bank]);
		keepSharedSavings({ amount: 0, enteredOn: "2026-12-10" }, 30);
		expect(ownKept()).toEqual([
			epf({
				...more,
				asAt: "2026-12",
				epf: { persaraan: 0, sejahtera: 900_000, fleksibel: 600_000 },
				enteredOn: "2026-12-10",
			}),
			bank,
		]);
	});

	it("over accounts from 55 (an age put right): the three accounts again, Persaraan as typed, the note gone", () => {
		own([epf({ epf: { akaun55: 30_000_000, emas: 100 }, combined: true })]);
		keepSharedSavings({ amount: 1_000, enteredOn: "2026-12-10" }, 50);
		expect(ownKept()).toEqual([
			epf({
				asAt: "2026-12",
				epf: { persaraan: 1_000, sejahtera: 0, fleksibel: 0 },
				enteredOn: "2026-12-10",
			}),
		]);
	});

	it("emptied: EPF goes back to not entered when Persaraan was all it held", () => {
		own([bank, epf({ epf: { persaraan: 1, sejahtera: 0, fleksibel: 0 } })]);
		keepSharedSavings(null, 30);
		expect(ownKept()).toEqual([bank]);
		// Nothing there: nothing to take out.
		keepSharedSavings(null, 30);
		expect(ownKept()).toEqual([bank]);
	});

	it.each([
		["another account", { epf: { persaraan: 1, sejahtera: 1, fleksibel: 0 } }],
		["Fleksibel", { epf: { persaraan: 1, sejahtera: 0, fleksibel: 1 } }],
		[
			"a voluntary amount",
			{
				epf: { persaraan: 1, sejahtera: 0, fleksibel: 0 },
				monthly: 100,
				route: "topup" as const,
			},
		],
		[
			"i-Invest units",
			{
				epf: { persaraan: 1, sejahtera: 0, fleksibel: 0 },
				invest: { value: 1, asAt: "2026-01" },
			},
		],
	])(
		"emptied while EPF holds %s: Persaraan is 0.00, since EPF is never taken off (story 34)",
		(_, more) => {
			own([epf(more)]);
			keepSharedSavings(null, 30);
			expect(ownKept()).toEqual([
				epf({
					...more,
					asAt: "2026-12",
					epf: { ...more.epf, persaraan: 0 },
					enteredOn: "2026-12-10",
				}),
			]);
		},
	);

	it("emptied while EPF holds only a voluntary amount paid in (#315): Persaraan is 0.00, the amount paid in kept", () => {
		const paidThisYear = { year: 2026, amount: 120_000 };
		own([
			epf({ epf: { persaraan: 1, sejahtera: 0, fleksibel: 0 }, paidThisYear }),
		]);
		keepSharedSavings(null, 30);
		expect(ownKept()).toEqual([
			epf({
				asAt: "2026-12",
				epf: { persaraan: 0, sejahtera: 0, fleksibel: 0 },
				enteredOn: "2026-12-10",
				paidThisYear,
			}),
		]);
	});

	it("says when it isn't kept", () => {
		fullOwn();
		expect(keepSharedSavings({ amount: 1, enteredOn: "2026-12-10" }, 30)).toBe(
			false,
		);
		expect(ownKept()).toBeNull();
	});
});
