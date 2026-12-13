// EPF retirement savings now, one stored value for What you own and Your map (#311): carried in
// from Salary's record where Your map used to keep it, read for an age, and written by Your map.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clear, salaryStorageKey } from "#/salary/storage";
import {
	absorbLegacy,
	keepSharedSavings,
	loadOwn,
	savedAge,
	sharedSavings,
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
const under55 = (amount: number, enteredOn = "2026-10-01") => ({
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
	it("under 55: into Akaun Persaraan, with its day and month, and out of Salary's record, the rest of it kept", () => {
		salary({ savingsNow: under55(4_500_000) });
		absorbLegacy();
		expect(ownKept()).toEqual([
			{
				id: 1,
				kind: "epf",
				name: "",
				asAt: "2026-10",
				epf: { persaraan: 4_500_000, sejahtera: 0, fleksibel: 0 },
				enteredOn: "2026-10-01",
			},
		]);
		expect(salaryKept()).toEqual({ ...DETAILS, savingsNow: null });
	});

	it("under 55, over an EPF item: Akaun Persaraan replaced, the other accounts and the rest kept, the id kept", () => {
		own([bank, epf({ monthly: 50_000, route: "topup" })]);
		salary({ savingsNow: under55(6_000_000, "2026-12-01") });
		absorbLegacy();
		expect(ownKept()).toEqual([
			bank,
			epf({
				asAt: "2026-12",
				epf: { persaraan: 6_000_000, sejahtera: 900_000, fleksibel: 600_000 },
				enteredOn: "2026-12-01",
				monthly: 50_000,
				route: "topup",
			}),
		]);
	});

	it("from 55: into Akaun 55, Akaun Emas at 0.00, with the note until the form is saved (#279, 2)", () => {
		own([epf({ epf: { akaun55: 100, emas: 200 } })]);
		salary({
			age: 57,
			savingsNow: {
				amount: 30_000_000,
				band: "55-to-59",
				enteredOn: "2026-09-09",
			},
		});
		absorbLegacy();
		expect(ownKept()).toEqual([
			epf({
				asAt: "2026-09",
				epf: { akaun55: 30_000_000, emas: 0 },
				enteredOn: "2026-09-09",
				combined: true,
			}),
		]);
	});

	it("the next figure under 55 takes the note away", () => {
		own([epf({ epf: { akaun55: 100, emas: 0 }, combined: true })]);
		salary({ savingsNow: under55(1_000) });
		absorbLegacy();
		expect(ownKept()).toEqual([
			epf({
				asAt: "2026-10",
				epf: { persaraan: 1_000, sejahtera: 0, fleksibel: 0 },
				enteredOn: "2026-10-01",
			}),
		]);
	});

	it("does nothing with no figure there, or no record", () => {
		absorbLegacy();
		expect(ownKept()).toBeNull();
		salary();
		absorbLegacy();
		expect(ownKept()).toBeNull();
		expect(salaryKept()).toEqual(DETAILS);
	});

	it("is what What you own's list reads first", () => {
		salary({ savingsNow: under55(4_500_000) });
		expect(loadOwn().items).toEqual([
			expect.objectContaining({ kind: "epf", id: 1 }),
		]);
	});

	it("while What you own's record can't keep it, leaves it in Salary's record, shows it in this tab, and never carries it again over what's typed since", () => {
		salary({ savingsNow: under55(4_500_000) });
		fullOwn();
		expect(loadOwn()).toMatchObject({
			blocked: true,
			items: [{ epf: { persaraan: 4_500_000 } }],
		});
		expect(ownKept()).toBeNull();
		expect(salaryKept()).toMatchObject({ savingsNow: under55(4_500_000) });
		// Your map changes it in this tab: the next read keeps the change.
		expect(
			keepSharedSavings({ amount: 5_000_000, enteredOn: "2026-12-10" }, 30),
		).toBe(false);
		expect(sharedSavings(30)?.amount).toBe(5_000_000);
		// A new figure in Salary's record (a link's Save) is carried in again.
		salary({ savingsNow: under55(7_000_000, "2026-12-10") });
		expect(sharedSavings(30)?.amount).toBe(7_000_000);
	});

	it("Clear saved details forgets that this tab carried it: the same figure saved again is carried in", () => {
		salary({ savingsNow: under55(4_500_000) });
		fullOwn();
		absorbLegacy();
		vi.unstubAllGlobals();
		clear();
		// The same figure, saved again in Salary's record (a link's Save), once What you own's
		// record can keep it.
		salary({ savingsNow: under55(4_500_000) });
		absorbLegacy();
		expect(ownKept()).toEqual([
			expect.objectContaining({
				epf: expect.objectContaining({ persaraan: 4_500_000 }),
			}),
		]);
		expect(salaryKept()).toMatchObject({ savingsNow: null });
	});

	it("a newer build's What you own record is read-only: the figure stays in Salary's record", () => {
		const newer = JSON.stringify({ version: 2, items: [bank] });
		localStorage.setItem(whatYouOwnStorageKey, newer);
		salary({ savingsNow: under55(4_500_000) });
		absorbLegacy();
		expect(localStorage.getItem(whatYouOwnStorageKey)).toBe(newer);
		expect(salaryKept()).toMatchObject({ savingsNow: under55(4_500_000) });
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
	])("emptied while EPF holds %s: Persaraan is 0.00, since EPF is never taken off (story 34)", (_, more) => {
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
	});

	it("says when it isn't kept", () => {
		fullOwn();
		expect(keepSharedSavings({ amount: 1, enteredOn: "2026-12-10" }, 30)).toBe(
			false,
		);
		expect(ownKept()).toBeNull();
	});
});
