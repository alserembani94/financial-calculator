// The Tax relief page's own record, `petawang-tax` (#327, test seam 3 of #297): what's saved reads
// back the same, each year apart; what can't be trusted is dropped piece by piece; Clear saved
// details clears it; and with storage blocked or full, this tab's copy holds, as Commitments' does.
// Prior art: src/commitments/storage.test.ts.

import { afterEach, describe, expect, it, vi } from "vitest";
import type { Line } from "#/commitments";
import { clear, salaryStorageKey } from "#/salary/storage";
import {
	answerFor,
	answersIn,
	clearTax,
	ENTRIES_MAX,
	emptyRecord,
	entriesIn,
	keepMatching,
	loadTax,
	nextEntryId,
	overrideFor,
	type PaidEntry,
	saveTax,
	statementFor,
	type TaxRecord,
	taxStorageKey,
	withAnswer,
	withEntries,
	withOverride,
	withSspnOwnChild,
	withStatement,
	withYear,
} from "./storage";

afterEach(() => {
	vi.unstubAllGlobals();
	clearTax();
	localStorage.clear();
});

const entry = (part: Partial<PaidEntry> = {}): PaidEntry => ({
	id: 1,
	relief: "lifeInsurance",
	amount: 300_000,
	name: "",
	...part,
});
const record = (years: TaxRecord["years"]): TaxRecord => ({
	version: 1,
	years,
});
const kept = () => JSON.parse(localStorage.getItem(taxStorageKey) ?? "null");

describe("the saved record", () => {
	it("reads as empty when nothing is saved", () => {
		expect(loadTax()).toEqual({ record: emptyRecord(), blocked: false });
	});

	it("reads back what was saved, under its own key, with its version", () => {
		const saved = record({
			2026: {
				entries: [
					entry(),
					entry({ id: 2, relief: "medical", amount: 120_050, name: "Dental" }),
				],
			},
		});
		expect(saveTax(saved)).toBe(true);
		expect(kept()).toEqual(saved);
		expect(kept().version).toBe(1);
		expect(loadTax()).toEqual({ record: saved, blocked: false });
	});

	it("keeps each year apart: 2025's entries never show in 2026, and changing one leaves the other", () => {
		let saved = withEntries(emptyRecord(), 2025, [entry({ amount: 100_000 })]);
		saved = withEntries(saved, 2026, [
			entry({ relief: "sports", amount: 50_000 }),
		]);
		saveTax(saved);
		const { record: read } = loadTax();
		expect(entriesIn(read, 2025)).toEqual([entry({ amount: 100_000 })]);
		expect(entriesIn(read, 2026)).toEqual([
			entry({ relief: "sports", amount: 50_000 }),
		]);
		saveTax(withEntries(read, 2026, []));
		expect(entriesIn(loadTax().record, 2025)).toEqual([
			entry({ amount: 100_000 }),
		]);
		expect(entriesIn(loadTax().record, 2026)).toEqual([]);
	});

	it("a year with nothing saved starts empty: no backfill from another year", () => {
		saveTax(withEntries(emptyRecord(), 2025, [entry()]));
		expect(entriesIn(loadTax().record, 2026)).toEqual([]);
		expect(loadTax().record.years[2026]).toBeUndefined();
	});

	it("drops each entry that fails its check, on its own, and keeps the rest", () => {
		localStorage.setItem(
			taxStorageKey,
			JSON.stringify({
				version: 1,
				years: {
					2026: {
						entries: [
							entry(),
							entry({ id: 1, relief: "sports" }), // a second id 1
							{ ...entry({ id: 3 }), relief: "holiday" },
							{ ...entry({ id: 4 }), amount: 12.5 },
							{ ...entry({ id: 5 }), amount: 0 },
							{ ...entry({ id: 6 }), amount: 100_000_001 },
							{ ...entry({ id: 0 }) },
							"not an entry",
							null,
							// A bad name and kind cost only themselves.
							{ ...entry({ id: 7 }), name: 42, kind: "nothing" },
							entry({ id: 8, name: `  ${"x".repeat(60)}  `, kind: "dental" }),
							// A donation's choice only on a donation.
							{ ...entry({ id: 9 }), donation: "government" },
							entry({
								id: 10,
								relief: "donations",
								donation: "approvedBody",
							}),
						],
					},
					// Not a year Petawang offers, and not years at all.
					2024: { entries: [entry()] },
					2028: { entries: [entry()] },
				},
			}),
		);
		expect(entriesIn(loadTax().record, 2026)).toEqual([
			entry(),
			entry({ id: 7 }),
			entry({ id: 8, name: "x".repeat(40), kind: "dental" }),
			entry({ id: 9 }),
			entry({ id: 10, relief: "donations", donation: "approvedBody" }),
		]);
		expect(Object.keys(loadTax().record.years)).toEqual(["2026"]);
	});

	it("keeps zakat paid once with its kind, and how it's paid where that's asked (#656)", () => {
		const zakat = { relief: "zakat", amount: 1_400, name: "" } as const;
		localStorage.setItem(
			taxStorageKey,
			JSON.stringify({
				years: {
					2026: {
						entries: [
							{ ...zakat, id: 1, zakatKind: "fitrah", zakatPaid: "payroll" },
							{ ...zakat, id: 2, zakatKind: "arrears", zakatPaid: "payroll" },
							{ ...zakat, id: 3, zakatKind: "asnb", zakatPaid: "payroll" },
							{ ...zakat, id: 4, zakatKind: "gold", zakatPaid: "cash" },
							{ ...zakat, id: 5, zakatKind: "pendapatan", zakatPaid: "self" },
							{ ...zakat, id: 6 },
							{ ...zakat, id: 7, zakatKind: "gold", amount: 0 },
						],
					},
				},
			}),
		);
		expect(entriesIn(loadTax().record, 2026)).toEqual([
			{ ...zakat, id: 1, zakatKind: "fitrah" },
			{ ...zakat, id: 2, zakatKind: "arrears", zakatPaid: "payroll" },
			{ ...zakat, id: 3, zakatKind: "asnb" },
			{ ...zakat, id: 4, zakatKind: "gold" },
		]);
	});

	it("reads anything else as empty", () => {
		for (const raw of [
			"{not json",
			"null",
			"[]",
			'"text"',
			'{"years":[]}',
			'{"years":{"2026":[]}}',
			'{"years":{"2026":{"entries":{}}}}',
		]) {
			localStorage.setItem(taxStorageKey, raw);
			expect(entriesIn(loadTax().record, 2026), raw).toEqual([]);
			expect(loadTax().blocked, raw).toBe(false);
		}
	});

	it(`holds at most ${ENTRIES_MAX} entries a year, the first ones`, () => {
		const many = Array.from({ length: ENTRIES_MAX + 3 }, (_, i) =>
			entry({ id: i + 1 }),
		);
		saveTax(withEntries(emptyRecord(), 2026, many));
		expect(kept().years[2026].entries).toHaveLength(ENTRIES_MAX);
		expect(entriesIn(loadTax().record, 2026)).toEqual(
			many.slice(0, ENTRIES_MAX),
		);
	});

	it("numbers a new entry one more than the largest in its year", () => {
		expect(nextEntryId([])).toBe(1);
		expect(nextEntryId([entry({ id: 4 }), entry({ id: 2 })])).toBe(5);
	});
});

describe("the year's answers: TP1 and how zakat is paid (#329)", () => {
	it("are saved per year beside the entries, and read back", () => {
		let r = withEntries(emptyRecord(), 2026, [entry()]);
		r = withYear(r, 2026, { tp1: "yes" });
		r = withYear(r, 2026, { zakat: "payroll" });
		r = withYear(r, 2025, { tp1: "notSure" });
		expect(saveTax(r)).toBe(true);
		expect(kept()).toEqual({
			version: 1,
			years: {
				2025: { entries: [], tp1: "notSure" },
				2026: { entries: [entry()], tp1: "yes", zakat: "payroll" },
			},
		});
		const { record: read } = loadTax();
		expect(answersIn(read, 2026)).toEqual({ tp1: "yes", zakat: "payroll" });
		expect(answersIn(read, 2025)).toEqual({ tp1: "notSure" });
		expect(entriesIn(read, 2026)).toEqual([entry()]);
	});

	it("a year with nothing answered has no answers: no backfill from another year", () => {
		const r = withYear(emptyRecord(), 2025, { tp1: "yes", zakat: "self" });
		expect(answersIn(r, 2026)).toEqual({});
		// Changing the entries keeps the year's answers.
		expect(answersIn(withEntries(r, 2025, [entry()]), 2025)).toEqual({
			tp1: "yes",
			zakat: "self",
		});
	});

	it("an answer that isn't one is dropped on its own; the entries stay", () => {
		localStorage.setItem(
			taxStorageKey,
			JSON.stringify({
				version: 1,
				years: {
					2025: { tp1: "maybe", zakat: "self" },
					2026: { tp1: true, zakat: "employer", entries: [entry()] },
				},
			}),
		);
		const { record: read } = loadTax();
		expect(read.years[2025]).toEqual({ entries: [], zakat: "self" });
		expect(read.years[2026]).toEqual({ entries: [entry()] });
	});

	it("Clear saved details clears them with the rest", () => {
		saveTax(withYear(emptyRecord(), 2026, { tp1: "yes" }));
		clear();
		expect(localStorage.getItem(taxStorageKey)).toBeNull();
		expect(answersIn(loadTax().record, 2026)).toEqual({});
	});
});

describe("a newer build's fields (CR327-6)", () => {
	it("an older tab's save keeps them: the version, the record's and each year's fields, an entry's own and a year it never read", () => {
		localStorage.setItem(
			taxStorageKey,
			JSON.stringify({
				version: 2,
				lines: { "7": { countsAs: "firstHome" } },
				years: {
					2024: { entries: [{ id: 1, relief: "sports", amount: 100 }] },
					2026: {
						tp1: true,
						overrides: { "7": 120_000 },
						entries: [
							{ ...entry(), future: "kept" },
							{ ...entry({ id: 2, relief: "sports" }), future: "gone" },
						],
					},
				},
			}),
		);
		const { record: read } = loadTax();
		// This tab edits the first entry and removes the second.
		saveTax(withEntries(read, 2026, [entry({ amount: 200_000 })]));
		expect(kept()).toEqual({
			version: 2,
			lines: { "7": { countsAs: "firstHome" } },
			years: {
				2024: { entries: [{ id: 1, relief: "sports", amount: 100 }] },
				2026: {
					tp1: true,
					overrides: { "7": 120_000 },
					entries: [{ ...entry({ amount: 200_000 }), future: "kept" }],
				},
			},
		});
	});
});

describe("two tabs (QC: storage shared by two screens)", () => {
	it("Clear saved details in tab B, then an edit in tab A: tab A saves every year of the record it's given, so the page reads it again first (#351)", () => {
		saveTax(
			withEntries(withEntries(emptyRecord(), 2025, [entry()]), 2026, [
				entry({ relief: "sports", amount: 50_000 }),
			]),
		);
		// Tab A reads the record as its page arrives.
		const { record: tabA } = loadTax();
		// Tab B clears everything: its own module, so only what's stored is shared.
		localStorage.removeItem(taxStorageKey);
		localStorage.removeItem(salaryStorageKey);
		// Tab A edits 2026: its copy of both years is saved again.
		saveTax(
			withEntries(tabA, 2026, [entry({ relief: "sports", amount: 60_000 })]),
		);
		expect(kept()).toEqual(
			record({
				2025: { entries: [entry()] },
				2026: { entries: [entry({ relief: "sports", amount: 60_000 })] },
			}),
		);
	});
});

describe("two tabs: the year's answers (CR329-8)", () => {
	it("tab B answers TP1 and zakat, then tab A, which never answered, saves an entry: tab B's answers stay", () => {
		// Tab A reads the record as its page arrives: nothing answered.
		const { record: tabA } = loadTax();
		// Tab B answers both for 2026.
		const { record: tabB } = loadTax();
		saveTax(withYear(tabB, 2026, { tp1: "yes", zakat: "self" }));
		// Tab A adds an entry to 2026.
		saveTax(withEntries(tabA, 2026, [entry()]));
		expect(kept().years[2026]).toEqual({
			tp1: "yes",
			zakat: "self",
			entries: [entry()],
		});
		expect(answersIn(loadTax().record, 2026)).toEqual({
			tp1: "yes",
			zakat: "self",
		});
	});

	it("each answer on its own: tab A's own answer wins for its field, tab B's stays for the other", () => {
		const { record: tabA } = loadTax();
		const { record: tabB } = loadTax();
		saveTax(withYear(tabB, 2026, { tp1: "yes" }));
		saveTax(withYear(tabA, 2026, { zakat: "payroll" }));
		expect(answersIn(loadTax().record, 2026)).toEqual({
			tp1: "yes",
			zakat: "payroll",
		});
	});
});

describe("What you own's SSPN answer (#439)", () => {
	it("is saved once, for every year, and read back; anything but yes or no is dropped on its own", () => {
		saveTax(
			withSspnOwnChild(withEntries(loadTax().record, 2026, [entry()]), "yes"),
		);
		expect(kept().sspnOwnChild).toBe("yes");
		expect(loadTax().record.sspnOwnChild).toBe("yes");
		saveTax(withSspnOwnChild(loadTax().record, "no"));
		expect(loadTax().record.sspnOwnChild).toBe("no");
		localStorage.setItem(
			taxStorageKey,
			JSON.stringify({ ...kept(), sspnOwnChild: "maybe" }),
		);
		const read = loadTax().record;
		expect(read.sspnOwnChild).toBeUndefined();
		expect(entriesIn(read, 2026)).toEqual([entry()]);
	});

	it("another tab's answer stays when this tab, which never answered, saves an entry", () => {
		const { record: tabA } = loadTax();
		saveTax(withSspnOwnChild(loadTax().record, "yes"));
		saveTax(withEntries(tabA, 2026, [entry()]));
		expect(loadTax().record.sspnOwnChild).toBe("yes");
	});

	it("two tabs that both hold an answer: one tab's change isn't undone when the other saves an entry (CR439-2)", () => {
		saveTax(withSspnOwnChild(loadTax().record, "yes"));
		const { record: tabB } = loadTax();
		expect(tabB.sspnOwnChild).toBe("yes");
		// Tab A answers no; tab B, still holding yes, saves an unrelated entry.
		saveTax(withSspnOwnChild(loadTax().record, "no"));
		saveTax(withEntries(tabB, 2026, [entry()]));
		expect(loadTax().record.sspnOwnChild).toBe("no");
		expect(entriesIn(loadTax().record, 2026)).toEqual([entry()]);
		// Tab B's own change is written.
		saveTax(withSspnOwnChild(tabB, "yes"));
		expect(loadTax().record.sspnOwnChild).toBe("yes");
	});
});

describe("Clear saved details", () => {
	it("clears the record with the salary and the commitments", () => {
		localStorage.setItem(salaryStorageKey, "{}");
		saveTax(withEntries(emptyRecord(), 2026, [entry()]));
		expect(localStorage.getItem(taxStorageKey)).not.toBeNull();
		clear();
		expect(localStorage.getItem(taxStorageKey)).toBeNull();
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		expect(loadTax()).toEqual({ record: emptyRecord(), blocked: false });
	});
});

describe("with storage blocked", () => {
	it("keeps the record for this tab, and says so", () => {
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
		expect(loadTax()).toEqual({ record: emptyRecord(), blocked: true });
		const saved = withEntries(emptyRecord(), 2026, [entry()]);
		expect(saveTax(saved)).toBe(false);
		expect(loadTax()).toEqual({ record: saved, blocked: true });
		clear();
		expect(loadTax()).toEqual({ record: emptyRecord(), blocked: true });
	});

	/** Storage that reads, and takes the probe, but refuses the record: full. */
	const fill = () => {
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: (key: string, value: string) => {
				if (key === taxStorageKey)
					throw new DOMException("Full", "QuotaExceededError");
				real.setItem(key, value);
			},
			removeItem: (key: string) => real.removeItem(key),
		});
		return real;
	};

	it("full: this tab's copy shows, reported as not kept; once a save works, what's kept is read", () => {
		const first = withEntries(emptyRecord(), 2026, [entry()]);
		saveTax(first);
		const real = fill();
		const more = withEntries(first, 2026, [entry(), entry({ id: 2 })]);
		expect(saveTax(more)).toBe(false);
		expect(loadTax()).toEqual({ record: more, blocked: true });
		expect(JSON.parse(real.getItem(taxStorageKey) ?? "")).toEqual(first);
		vi.unstubAllGlobals();
		expect(saveTax(first)).toBe(true);
		expect(loadTax()).toEqual({ record: first, blocked: false });
	});
});

describe("the Commitments lines' answers and figures (#330)", () => {
	const life: Line = {
		id: 3,
		kind: "insurance",
		amount: 25_000,
		name: "Life policy",
		enteredIn: "2026-12",
	};
	const gym: Line = {
		id: 6,
		kind: "otherPayment",
		purpose: "subscriptions",
		amount: 15_000,
		name: "Gym",
		enteredIn: "2026-12",
	};

	it("saves each answer once, keyed by line id and kind (and purpose), and each year's figure apart", () => {
		let saved = withAnswer(emptyRecord(), life, "lifeInsurance");
		saved = withAnswer(saved, gym, "sports");
		saved = withOverride(saved, 2025, life, 280_000);
		expect(saveTax(saved)).toBe(true);
		expect(kept().lines).toEqual([
			{ line: 3, kind: "insurance", countsAs: "lifeInsurance" },
			{
				line: 6,
				kind: "otherPayment",
				purpose: "subscriptions",
				countsAs: "sports",
			},
		]);
		expect(kept().years["2025"].overrides).toEqual([
			{ line: 3, kind: "insurance", amount: 280_000 },
		]);
		const { record: read } = loadTax();
		// What this tab changed isn't saved; the rest reads back as it was.
		const { changed, ...rest } = saved;
		expect(changed).toEqual([3, 6]);
		expect(read).toEqual(rest);
		expect(answerFor(read, life)?.countsAs).toBe("lifeInsurance");
		expect(overrideFor(read, 2025, life)?.amount).toBe(280_000);
		expect(overrideFor(read, 2026, life)).toBeUndefined();
	});

	it("a changed answer replaces the line's answer; a figure put back is gone", () => {
		let saved = withAnswer(emptyRecord(), life, "lifeInsurance");
		saved = withAnswer(saved, life, "educationMedicalInsurance");
		expect(saved.lines).toEqual([
			{ line: 3, kind: "insurance", countsAs: "educationMedicalInsurance" },
		]);
		saved = withOverride(saved, 2026, life, 100_000);
		saved = withOverride(saved, 2026, life, null);
		expect(saved.years[2026]?.overrides).toEqual([]);
	});

	it("a donation keeps its choice; one saved without a choice is asked again", () => {
		const gift: Line = { ...gym, id: 9, purpose: "other" };
		const saved = withAnswer(emptyRecord(), gift, "donations", "government");
		saveTax(saved);
		expect(loadTax().record.lines).toEqual([
			{
				line: 9,
				kind: "otherPayment",
				purpose: "other",
				countsAs: "donations",
				donation: "government",
			},
		]);
		localStorage.setItem(
			taxStorageKey,
			JSON.stringify({
				version: 1,
				years: {},
				lines: [{ line: 9, kind: "otherPayment", countsAs: "donations" }],
			}),
		);
		expect(loadTax().record.lines).toEqual([]);
	});

	it("drops each answer or figure that fails its check, on its own", () => {
		localStorage.setItem(
			taxStorageKey,
			JSON.stringify({
				version: 1,
				lines: [
					{ line: 3, kind: "insurance", countsAs: "lifeInsurance" },
					{ line: 3, kind: "insurance", countsAs: "none" },
					{ line: 0, kind: "insurance", countsAs: "none" },
					{ line: 4, kind: "boat", countsAs: "none" },
					{ line: 5, kind: "insurance", countsAs: "yacht" },
					// A purpose on a kind that has none isn't kept.
					{ line: 8, kind: "insurance", purpose: "family", countsAs: "none" },
					"nonsense",
				],
				years: {
					2026: {
						entries: [],
						overrides: [
							{ line: 3, kind: "insurance", amount: 280_000 },
							{ line: 3, kind: "insurance", amount: 1 },
							{ line: 4, kind: "insurance", amount: 0 },
							// Only a zakat can be RM 0: it wasn't paid that year (#655).
							{ line: 7, kind: "otherPayment", purpose: "zakat", amount: 0 },
							{ line: 9, kind: "otherPayment", purpose: "family", amount: 0 },
							{ line: 5, kind: "insurance", amount: 1.5 },
							{ line: 6, kind: "insurance", amount: 100_000_001 },
						],
					},
				},
			}),
		);
		const { record: read } = loadTax();
		expect(read.lines).toEqual([
			{ line: 3, kind: "insurance", countsAs: "lifeInsurance" },
			{ line: 8, kind: "insurance", countsAs: "none" },
		]);
		expect(read.years[2026]?.overrides).toEqual([
			{ line: 3, kind: "insurance", amount: 280_000 },
			{ line: 7, kind: "otherPayment", purpose: "zakat", amount: 0 },
		]);
	});

	it("Salary's zakat has its own figure for a year, RM 0 too, gone once it's put back (#655)", () => {
		saveTax(withYear(emptyRecord(), 2025, { salaryZakat: 0 }));
		expect(loadTax().record.years[2025]).toEqual({
			entries: [],
			salaryZakat: 0,
		});
		saveTax(withYear(loadTax().record, 2025, { salaryZakat: null }));
		expect(loadTax().record.years[2025]).toEqual({ entries: [] });
		for (const salaryZakat of [-1, 1.5, 100_000_001, "500"]) {
			localStorage.setItem(
				taxStorageKey,
				JSON.stringify({ years: { 2025: { entries: [], salaryZakat } } }),
			);
			expect(loadTax().record.years[2025]).toEqual({ entries: [] });
		}
	});

	it("an older tab, which never read the answers, keeps them on its save", () => {
		saveTax(withAnswer(emptyRecord(), life, "lifeInsurance"));
		// A record without `lines`, as a tab from before #330 holds it.
		saveTax(withEntries({ version: 1, years: {} }, 2026, [entry()]));
		expect(kept().lines).toEqual([
			{ line: 3, kind: "insurance", countsAs: "lifeInsurance" },
		]);
	});

	it("a newer build's answer this build can't read is kept on any save, as are new fields of one it can (CR330-1)", () => {
		// A later relief on a house loan, which this build doesn't know.
		const firstHome = {
			line: 4,
			kind: "house",
			countsAs: "homeRenovation",
			price: "low",
		};
		localStorage.setItem(
			taxStorageKey,
			JSON.stringify({
				version: 1,
				years: {},
				lines: [
					firstHome,
					{ line: 3, kind: "insurance", countsAs: "life", future: 1 },
					{
						line: 6,
						kind: "otherPayment",
						purpose: "subscriptions",
						countsAs: "sports",
						since: "2026-01",
					},
				],
			}),
		);
		const { record } = loadTax();
		// Only the gym answer reads here (the insurance one's relief isn't one this build knows).
		expect(record.lines).toEqual([
			{
				line: 6,
				kind: "otherPayment",
				purpose: "subscriptions",
				countsAs: "sports",
			},
		]);
		// An entry added: every answer stays as stored.
		saveTax(withEntries(record, 2026, [entry()]));
		expect(kept().lines).toEqual([
			firstHome,
			{ line: 3, kind: "insurance", countsAs: "life", future: 1 },
			{
				line: 6,
				kind: "otherPayment",
				purpose: "subscriptions",
				countsAs: "sports",
				since: "2026-01",
			},
		]);
		// The gym answer changed here: this tab's, over its stored fields; the rest as stored.
		saveTax(withAnswer(loadTax().record, gym, "lifestyle"));
		expect(kept().lines).toEqual([
			firstHome,
			{ line: 3, kind: "insurance", countsAs: "life", future: 1 },
			{
				line: 6,
				kind: "otherPayment",
				purpose: "subscriptions",
				countsAs: "lifestyle",
				since: "2026-01",
			},
		]);
		// Answered here for line 3: this tab's answer replaces the unreadable one.
		saveTax(withAnswer(loadTax().record, life, "lifeInsurance"));
		expect(kept().lines).toContainEqual({
			line: 3,
			kind: "insurance",
			countsAs: "lifeInsurance",
			future: 1,
		});
		expect(kept().lines).toContainEqual(firstHome);
	});

	it("a year's figure keeps the fields a newer build saved on it", () => {
		localStorage.setItem(
			taxStorageKey,
			JSON.stringify({
				version: 1,
				years: {
					2026: {
						entries: [],
						overrides: [
							{ line: 3, kind: "insurance", amount: 1_000, from: "statement" },
						],
					},
				},
			}),
		);
		saveTax(withYear(loadTax().record, 2026, { tp1: "yes" }));
		expect(kept().years["2026"].overrides).toEqual([
			{ line: 3, kind: "insurance", amount: 1_000, from: "statement" },
		]);
	});

	it("two tabs: an answer one tab gives isn't undone by the other's save (CR330-2)", () => {
		saveTax(withAnswer(emptyRecord(), life, "lifeInsurance"));
		// Both tabs open on the same record.
		const tabA = loadTax().record;
		const tabB = loadTax().record;
		// Tab B answers the gym line and changes the life policy's answer.
		saveTax(
			withAnswer(
				withAnswer(tabB, gym, "sports"),
				life,
				"educationMedicalInsurance",
			),
		);
		// Tab A, still on what it read, adds an entry.
		saveTax(withEntries(tabA, 2026, [entry()]));
		expect(kept().lines).toEqual([
			{ line: 3, kind: "insurance", countsAs: "educationMedicalInsurance" },
			{
				line: 6,
				kind: "otherPayment",
				purpose: "subscriptions",
				countsAs: "sports",
			},
		]);
		expect(kept().years["2026"].entries).toEqual([entry()]);
		// Tab A then answers the life policy itself: its own answer is the one kept.
		saveTax(withAnswer(tabA, life, "none"));
		expect(kept().lines).toContainEqual({
			line: 3,
			kind: "insurance",
			countsAs: "none",
		});
		expect(kept().lines).toHaveLength(2);
	});

	it("an answer dropped because its line is gone is gone from what's kept, and only that one", () => {
		saveTax(
			withAnswer(
				withAnswer(emptyRecord(), life, "lifeInsurance"),
				gym,
				"sports",
			),
		);
		const dropped = keepMatching(loadTax().record, [gym]);
		saveTax(dropped);
		expect(kept().lines).toEqual([
			{
				line: 6,
				kind: "otherPayment",
				purpose: "subscriptions",
				countsAs: "sports",
			},
		]);
	});

	it("Clear saved details clears them with the rest", () => {
		saveTax(
			withOverride(withAnswer(emptyRecord(), life, "none"), 2026, life, 1_000),
		);
		clearTax();
		expect(loadTax().record).toEqual(emptyRecord());
	});
});

describe("a first-home loan's answers and statement interest (#331)", () => {
	const house: Line = {
		id: 1,
		kind: "house",
		amount: 200_000,
		name: "Rumah Kajang",
		enteredIn: "2026-12",
		owed: 40_000_000,
		monthsLeft: 300,
	};
	const car: Line = {
		id: 2,
		kind: "car",
		amount: 65_000,
		name: "Myvi",
		enteredIn: "2026-12",
	};

	it("round trip: the answer with its price band once, the statement interest per year", () => {
		let saved = withAnswer(
			emptyRecord(),
			house,
			"firstHomeLoanInterest",
			undefined,
			"mid",
		);
		saved = withStatement(saved, 2026, house, 1_250_000);
		saved = withStatement(saved, 2025, house, 300_000);
		expect(saveTax(saved)).toBe(true);
		expect(kept().lines).toEqual([
			{
				line: 1,
				kind: "house",
				countsAs: "firstHomeLoanInterest",
				price: "mid",
			},
		]);
		expect(kept().years["2026"].statementInterest).toEqual([
			{ line: 1, kind: "house", amount: 1_250_000 },
		]);
		expect(kept().years["2025"].statementInterest).toEqual([
			{ line: 1, kind: "house", amount: 300_000 },
		]);
		const { record: read } = loadTax();
		const { changed, ...rest } = saved;
		expect(changed).toEqual([1]);
		expect(read).toEqual(rest);
		expect(answerFor(read, house)?.price).toBe("mid");
		expect(statementFor(read, 2026, house)?.amount).toBe(1_250_000);
		expect(statementFor(read, 2025, house)?.amount).toBe(300_000);
		// Cleared for one year: the other stays.
		saveTax(withStatement(read, 2026, house, null));
		expect(statementFor(loadTax().record, 2026, house)).toBeUndefined();
		expect(statementFor(loadTax().record, 2025, house)?.amount).toBe(300_000);
	});

	it("reads only what fits: a house loan answers first-home or none, a price only with first-home, a statement only for a house loan", () => {
		localStorage.setItem(
			taxStorageKey,
			JSON.stringify({
				version: 1,
				lines: [
					// A house loan answered as another relief: asked again.
					{ line: 1, kind: "house", countsAs: "lifeInsurance" },
					// First-home on another kind: asked again.
					{ line: 2, kind: "car", countsAs: "firstHomeLoanInterest" },
					// An unknown price is left out: the band is asked again.
					{
						line: 3,
						kind: "house",
						countsAs: "firstHomeLoanInterest",
						price: "cheap",
					},
					{ line: 4, kind: "house", countsAs: "none", price: "low" },
				],
				years: {
					2026: {
						entries: [
							// Never added on the page: only from a house loan.
							{
								id: 1,
								relief: "firstHomeLoanInterest",
								amount: 700_000,
								name: "",
							},
						],
						statementInterest: [
							{ line: 3, kind: "house", amount: 500_000 },
							{ line: 2, kind: "car", amount: 100 },
							{ line: 3, kind: "house", amount: 1 },
							{ line: 5, kind: "house", amount: 0 },
						],
					},
				},
			}),
		);
		const { record } = loadTax();
		expect(record.lines).toEqual([
			{ line: 3, kind: "house", countsAs: "firstHomeLoanInterest" },
			{ line: 4, kind: "house", countsAs: "none" },
		]);
		expect(record.years[2026]?.entries).toEqual([]);
		expect(record.years[2026]?.statementInterest).toEqual([
			{ line: 3, kind: "house", amount: 500_000 },
		]);
	});

	it("drops a statement whose line is gone or another kind, and keeps a newer build's fields on it", () => {
		let saved = withAnswer(
			emptyRecord(),
			house,
			"firstHomeLoanInterest",
			undefined,
			"low",
		);
		saved = withStatement(saved, 2026, house, 900_000);
		saveTax(saved);
		// A newer build's field on the stored statement stays through this tab's save.
		const raw = kept();
		raw.years["2026"].statementInterest[0].source = "bank";
		localStorage.setItem(taxStorageKey, JSON.stringify(raw));
		saveTax(withEntries(loadTax().record, 2026, [entry()]));
		expect(kept().years["2026"].statementInterest).toEqual([
			{ line: 1, kind: "house", amount: 900_000, source: "bank" },
		]);
		// Line 1 is now a car loan: the answer and the statement go.
		const kept1 = keepMatching(loadTax().record, [{ ...car, id: 1 }]);
		expect(kept1.lines).toEqual([]);
		expect(kept1.years[2026]?.statementInterest).toEqual([]);
		// Still the house loan: nothing dropped, the same record back.
		const same = loadTax().record;
		expect(keepMatching(same, [house, car])).toBe(same);
	});
});

describe("other reliefs, kinds and year changes (#328)", () => {
	it("round trip: an entry's kind, a yes (its fixed amount), and an other relief's amount", () => {
		const saved = withEntries(emptyRecord(), 2026, [
			entry({ id: 1, relief: "medical", amount: 150_000, kind: "dental" }),
			entry({ id: 2, relief: "disabledSelf", amount: 700_000 }),
			entry({ id: 3, relief: "tourismAdmission", amount: 40_000 }),
			entry({ id: 4, relief: "alimony", amount: 300_000, name: "Bekas" }),
		]);
		saveTax(saved);
		expect(kept().years[2026].entries[0]).toEqual({
			id: 1,
			relief: "medical",
			amount: 150_000,
			name: "",
			kind: "dental",
		});
		expect(loadTax().record).toEqual(saved);
	});

	it("an entry that isn't a relief in its year is kept, not dropped: it shows as Not a relief", () => {
		// Tourist attractions are 2026 only; under 2025 (another build's, or a year's list changed),
		// the entry stays on the device, counting nothing.
		saveTax(
			withEntries(emptyRecord(), 2025, [
				entry({ relief: "tourismAdmission", amount: 40_000 }),
				entry({ id: 2, relief: "medical", amount: 40_000, kind: "upskilling" }),
			]),
		);
		expect(entriesIn(loadTax().record, 2025)).toEqual([
			entry({ relief: "tourismAdmission", amount: 40_000 }),
			entry({ id: 2, relief: "medical", amount: 40_000, kind: "upskilling" }),
		]);
	});

	it("each year's entries stay apart across a year change: 2026's tourism isn't 2025's", () => {
		saveTax(
			withEntries(emptyRecord(), 2026, [
				entry({ relief: "tourismAdmission", amount: 40_000 }),
			]),
		);
		expect(entriesIn(loadTax().record, 2025)).toEqual([]);
		expect(entriesIn(loadTax().record, 2026)).toHaveLength(1);
	});
});
