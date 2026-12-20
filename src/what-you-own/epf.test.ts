// EPF's accounts on What you own (#311): pure, whole sen in and out. The accounts an age shows,
// their total and Your map's figure, the limits and EPF's yearly line.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readLink } from "#/prefill/link";
import { SAVINGS_NOW_MAX } from "#/projection";
import { pairs } from "#/site/test/wording-walk";
import {
	accountProblem,
	accountsAt,
	EPF_ACCOUNT_MAX,
	EPF_HASH,
	editHash,
	editHashId,
	epfTotal,
	isFrom55Age,
	isPastDay,
	monthlyProblem,
	pastYearLimit,
	retirementSavings,
	thisDay,
	VOLUNTARY_MAX,
	VOLUNTARY_YEAR_LIMIT,
	voluntaryYearCap,
} from "./epf";

const under = { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 };
const from55 = { akaun55: 30_000_000, emas: 1_200_000 };

describe("EPF's accounts (#311)", () => {
	it("changes at 55, as KWSP's accounts do", () => {
		expect(isFrom55Age(54)).toBe(false);
		expect(isFrom55Age(55)).toBe(true);
		expect(isFrom55Age(60)).toBe(true);
	});

	it("totals every account, and Your map's figure is Persaraan, or Akaun 55 and Akaun Emas together", () => {
		expect(epfTotal(under)).toBe(6_000_000);
		expect(retirementSavings(under)).toBe(4_500_000);
		expect(epfTotal(from55)).toBe(31_200_000);
		expect(retirementSavings(from55)).toBe(31_200_000);
		expect(epfTotal({ persaraan: 0, sejahtera: 0, fleksibel: 0 })).toBe(0);
	});

	it("shows the accounts as saved for their own age, or with no age known", () => {
		for (const age of [18, 54, null])
			expect(accountsAt(under, age)).toEqual({ accounts: under, note: null });
		for (const age of [55, 60, 99, null])
			expect(accountsAt(from55, age)).toEqual({ accounts: from55, note: null });
	});

	it("from 55, shows three accounts saved under 55 moved into Akaun 55, Akaun Emas at 0.00, with the note (#279, 12)", () => {
		expect(accountsAt(under, 55)).toEqual({
			accounts: { akaun55: 6_000_000, emas: 0 },
			note: "moved",
		});
		// No dividend is guessed.
		expect(epfTotal(accountsAt(under, 57).accounts)).toBe(epfTotal(under));
	});

	it("under 55 (an age put right), shows Akaun 55 and Akaun Emas as Persaraan, as Your map read its one figure", () => {
		expect(accountsAt(from55, 54)).toEqual({
			accounts: { persaraan: 31_200_000, sejahtera: 0, fleksibel: 0 },
			note: null,
		});
	});

	it("keeps the note on Your map's one figure from 55 only while the accounts are from 55's", () => {
		expect(accountsAt(from55, 57, true).note).toBe("combined");
		expect(accountsAt(from55, null, true).note).toBe("combined");
		expect(accountsAt(from55, 54, true).note).toBeNull();
		expect(accountsAt(under, null, true).note).toBeNull();
		expect(accountsAt(under, 57, true).note).toBe("moved");
	});

	it("doesn't change what it's given", () => {
		const saved = structuredClone(under);
		accountsAt(saved, 57);
		expect(saved).toEqual(under);
	});
});

describe("EPF's limits (#279, 13)", () => {
	it("takes RM 5,000,000.00 an account, as Your map's field, and 0.00", () => {
		expect(EPF_ACCOUNT_MAX).toBe(500_000_000);
		expect(EPF_ACCOUNT_MAX).toBe(SAVINGS_NOW_MAX);
		expect(accountProblem(null)).toBeNull();
		expect(accountProblem(0)).toBeNull();
		expect(accountProblem(EPF_ACCOUNT_MAX)).toBeNull();
		expect(accountProblem(EPF_ACCOUNT_MAX + 1)).toBe("too-large");
	});

	it("refuses an amount below 0.00, which the field keeps as typed (#436)", () => {
		expect(accountProblem(-1)).toBe("negative");
		expect(monthlyProblem(-1)).toBe("negative");
	});

	it("takes a voluntary amount up to RM 100,000.00 a month", () => {
		expect(VOLUNTARY_MAX).toBe(10_000_000);
		expect(monthlyProblem(null)).toBeNull();
		expect(monthlyProblem(0)).toBeNull();
		expect(monthlyProblem(VOLUNTARY_MAX)).toBeNull();
		expect(monthlyProblem(VOLUNTARY_MAX + 1)).toBe("too-large");
	});

	it("says when i-Simpan passes EPF's RM 100,000.00 a year, and never for i-Topup, which doesn't count (hand check, item 7)", () => {
		expect(VOLUNTARY_YEAR_LIMIT).toBe(10_000_000);
		// RM 8,333.33 × 12 = RM 99,999.96; RM 8,333.34 × 12 = RM 100,000.08.
		expect(pastYearLimit(833_333, "simpan")).toBe(false);
		expect(pastYearLimit(833_334, "simpan")).toBe(true);
		// Exactly RM 100,000.00 a year isn't past it.
		expect(pastYearLimit(10_000_000 / 12, "simpan")).toBe(false);
		expect(pastYearLimit(9_000_000, "topup")).toBe(false);
		// With no route given (a what-if extra has none), it counts towards the limit (#445).
		expect(pastYearLimit(833_334, null)).toBe(true);
		expect(pastYearLimit(833_334, undefined)).toBe(true);
		expect(pastYearLimit(833_333, undefined)).toBe(false);
		expect(pastYearLimit(null, "simpan")).toBe(false);
	});

	it("caps a projection's voluntary year at the limit for every route but i-Topup (#445)", () => {
		expect(voluntaryYearCap("simpan")).toBe(VOLUNTARY_YEAR_LIMIT);
		expect(voluntaryYearCap("topup")).toBeNull();
		expect(voluntaryYearCap(null)).toBe(VOLUNTARY_YEAR_LIMIT);
		expect(voluntaryYearCap(undefined)).toBe(VOLUNTARY_YEAR_LIMIT);
	});
});

describe("the day the accounts were entered", () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => vi.useRealTimers());

	it("is today as an ISO date in the device's time zone", () => {
		expect(thisDay()).toBe("2026-12-10");
		expect(thisDay(new Date(2026, 0, 5))).toBe("2026-01-05");
	});

	it("reads only a real day no later than today", () => {
		for (const day of ["2026-12-10", "2026-02-28", "2024-02-29", "1999-01-01"])
			expect(isPastDay(day), day).toBe(true);
		for (const day of [
			"2026-12-11",
			"2026-02-30",
			"2025-02-29",
			"2026-13-01",
			"2026-00-10",
			"2026-12-1",
			"20261210",
			12,
			null,
		])
			expect(isPastDay(day), String(day)).toBe(false);
	});
});

describe("EPF_HASH", () => {
	it("isn't a prefilled link, so Your map leaves it in the address as it goes (spec #181)", () => {
		expect(readLink(EPF_HASH)).toEqual({ kind: "none" });
		// Since #320 no hash without `=` is a link, `#epf` included; `#epf=` is one, with nothing
		// usable in it.
		expect(readLink("#epf")).toEqual({ kind: "none" });
		expect(readLink("#epf=").kind).toBe("empty");
	});
});

describe("editHash (#318)", () => {
	it("names an entry's form by its id, and isn't a prefilled link", () => {
		expect(editHash(5)).toBe("#edit-5");
		expect(editHashId("#edit-5")).toBe(5);
		expect(readLink(editHash(5))).toEqual({ kind: "none" });
		for (const hash of [
			"#edit-0",
			"#edit-epf",
			"#edit-5x",
			"#edit-",
			"#edit-05",
			"",
		])
			expect(editHashId(hash), hash).toBeNull();
	});
});

describe("KWSP's i-names on a line (PM311-2)", () => {
	// A hyphen with a word joiner on each side: the self-hosted fonts have no glyph for U+2011, the
	// non-breaking hyphen, so the site joins words as it does Malay's doubled words.
	const unjoined = /\bi(?:-|⁠-(?!⁠))(?:Akaun|Invest|Topup|Simpan)\b/u;

	it("joins every one, in every string of every page, in English and Malay", () => {
		const all = pairs.flatMap(([, en, ms]) => [...en, ...ms]);
		const named = all.filter(([, text]) =>
			/\bi⁠-⁠(?:Akaun|Invest|Topup|Simpan)\b/u.test(text),
		);
		// What you own's and Your map's: each of the four, in both languages.
		expect(named.length).toBeGreaterThan(20);
		expect(all.filter(([, text]) => unjoined.test(text))).toEqual([]);
	});

	it("would catch one that isn't (positive control)", () => {
		for (const text of ["in i-Akaun", "i⁠-Simpan", "melalui i-Topup"])
			expect(unjoined.test(text), text).toBe(true);
		expect(unjoined.test("i⁠-⁠Invest")).toBe(false);
	});
});
