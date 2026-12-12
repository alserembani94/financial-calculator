// What the Tax relief page keeps on this device (spec #305 "Saved record", decided on #297): its
// own record, `petawang-tax`, beside Salary's and Commitments', in local storage only and never
// sent anywhere (ADR-0002). Everything read back is checked, as Commitments' is: storage can hold
// anything, an older version's shape, a hand edit, or another site's script on a shared origin. An
// entry that fails its check is dropped on its own, so one bad entry doesn't cost the rest.
//
// Kept light (./ids.ts): Salary's "Clear saved details" imports `clearTax`.

import type { Sen, Year } from "#/breakdown";
import { YEARS } from "#/breakdown/years";
import { AMOUNT_MAX, AMOUNT_MIN } from "#/commitments";
import { cleanName } from "#/commitments/storage";
import { isDonationChoiceId, isKindId, isReliefId, type ReliefId } from "./ids";
import type { DonationChoiceId, KindId } from "./wording";

export const taxStorageKey = "petawang-tax";

/** The record's shape, saved with it, so a later shape can tell an older one apart. */
export const TAX_RECORD_VERSION = 1;

/** The most entries a year's list holds (copy §7: the build sets it). */
export const ENTRIES_MAX = 50;

/** One amount paid in the year, added on the page (#327). Money is whole sen. */
export interface PaidEntry {
	/** Unique within its year's list, from 1. */
	id: number;
	relief: ReliefId;
	/** What was paid in the year, as typed: above the relief's limit is kept, only the limit counts. */
	amount: Sen;
	/** The person's own name for it, or "" for none (the relief's name shows). */
	name: string;
	/** The kind, for a relief with sub-limits (#328). Absent: the relief's own limit only. */
	kind?: KindId;
	/** Which donation it is (#329). */
	donation?: DonationChoiceId;
}

/**
 * One financial year's part of the record. Each year is apart: an entry for 2025 never counts in
 * 2026 (spec story 64), and a year with nothing saved starts empty (no backfill, #297.5).
 *
 * The fields later tickets add here, per year, are listed so the shape is planned once; this
 * version doesn't read them, so none is declared yet, but a save keeps them as stored (`written`):
 * - `tp1`: the answer to "Did you give your employer Form TP1 for these?" (#329);
 * - `statementInterest`: a first-home loan's interest from the bank's yearly statement, by
 *   Commitments line (#331);
 * - `overrides`: "Change the figure for {year}" on an answered Commitments line, by line (#330).
 */
export interface YearRecord {
	entries: PaidEntry[];
}

/**
 * The whole record. Besides the years, a later ticket adds, once and not per year, `lines`: the
 * answers about Commitments lines ("Counts as", the first-home conditions), keyed by the line's id
 * and kind, plus purpose for other payments (#291, #330).
 */
export interface TaxRecord {
	version: typeof TAX_RECORD_VERSION;
	years: Partial<Record<Year, YearRecord>>;
}

/** What's saved, read back. With storage blocked or full, `record` is this tab's copy. */
export interface LoadedTax {
	record: TaxRecord;
	/**
	 * The record isn't kept: the browser refuses to keep anything, or refused the last save
	 * (storage full), so what shows is this tab's copy and lasts only while the page is open.
	 */
	blocked: boolean;
}

export const emptyRecord = (): TaxRecord => ({
	version: TAX_RECORD_VERSION,
	years: {},
});

/** This tab's copy of the last record the browser refused to save; null once a save succeeds. */
let session: TaxRecord | null = null;

const isWhole = (value: unknown): value is number =>
	typeof value === "number" && Number.isSafeInteger(value);

/** A saved entry, if it passes every check; otherwise null. A bad name or kind costs only itself. */
function entryFrom(value: unknown): PaidEntry | null {
	if (value === null || typeof value !== "object" || Array.isArray(value))
		return null;
	const { id, relief, amount, name, kind, donation } = value as Record<
		string,
		unknown
	>;
	if (
		!isWhole(id) ||
		id < 1 ||
		!isReliefId(relief) ||
		!isWhole(amount) ||
		amount < AMOUNT_MIN ||
		amount > AMOUNT_MAX
	)
		return null;
	const entry: PaidEntry = {
		id,
		relief,
		amount,
		name: typeof name === "string" ? cleanName(name) : "",
	};
	if (isKindId(kind)) entry.kind = kind;
	if (relief === "donations" && isDonationChoiceId(donation))
		entry.donation = donation;
	return entry;
}

/**
 * A year's entries as kept, each checked on its own: one that fails is dropped, as is a second
 * one with an id already read. At most `ENTRIES_MAX`, the first ones.
 */
export function entriesFrom(values: readonly unknown[]): PaidEntry[] {
	const entries: PaidEntry[] = [];
	for (const value of values) {
		const entry = entryFrom(value);
		if (entry && !entries.some(({ id }) => id === entry.id))
			entries.push(entry);
		if (entries.length === ENTRIES_MAX) break;
	}
	return entries;
}

/** The record as read: only the years Petawang offers, each with its entries checked. */
export function recordFrom(raw: unknown): TaxRecord {
	const record = emptyRecord();
	if (raw === null || typeof raw !== "object" || Array.isArray(raw))
		return record;
	const years = (raw as Record<string, unknown>).years;
	if (years === null || typeof years !== "object" || Array.isArray(years))
		return record;
	for (const year of YEARS) {
		const part = (years as Record<string, unknown>)[String(year)];
		if (part === null || typeof part !== "object" || Array.isArray(part))
			continue;
		const entries = (part as Record<string, unknown>).entries;
		if (Array.isArray(entries))
			record.years[year] = { entries: entriesFrom(entries) };
	}
	return record;
}

/** Whether this browser lets the page keep anything. */
function storageWorks(): boolean {
	try {
		const probe = `${taxStorageKey}-probe`;
		localStorage.setItem(probe, "1");
		localStorage.removeItem(probe);
		return true;
	} catch {
		return false;
	}
}

/** Reads the saved record, checked. */
export function loadTax(): LoadedTax {
	if (!storageWorks())
		return { record: session ?? emptyRecord(), blocked: true };
	// Storage works, but refused the last save: what shows isn't what's kept.
	if (session) return { record: session, blocked: true };
	let raw: unknown;
	try {
		raw = JSON.parse(localStorage.getItem(taxStorageKey) ?? "null");
	} catch {
		return { record: emptyRecord(), blocked: false };
	}
	return { record: recordFrom(raw), blocked: false };
}

const isObject = (value: unknown): value is Record<string, unknown> =>
	value !== null && typeof value === "object" && !Array.isArray(value);

/** What's kept now, as stored, for the fields this build doesn't read; {} for nothing usable. */
function storedRaw(): Record<string, unknown> {
	try {
		const raw: unknown = JSON.parse(
			localStorage.getItem(taxStorageKey) ?? "null",
		);
		return isObject(raw) ? raw : {};
	} catch {
		return {};
	}
}

/**
 * The record as it's written: this tab's entries over what's kept now, so the fields a newer build
 * saved (a year's `tp1`, `statementInterest` and `overrides`, the record's `lines`, an entry's own
 * new fields, a year this tab never read, a higher `version`) aren't dropped by an older tab's save
 * (CR327-6). Only each year's `entries` is this tab's; an entry keeps the stored fields of the
 * entry with its id and relief.
 */
function written(record: TaxRecord): Record<string, unknown> {
	const stored = storedRaw();
	const storedYears = isObject(stored.years) ? stored.years : {};
	const years: Record<string, unknown> = { ...storedYears };
	for (const year of YEARS) {
		const part = record.years[year];
		if (!part) continue;
		const was = storedYears[String(year)];
		const before = isObject(was) ? was : {};
		const storedEntries = Array.isArray(before.entries)
			? before.entries.filter(isObject)
			: [];
		years[String(year)] = {
			...before,
			entries: part.entries.slice(0, ENTRIES_MAX).map((entry) => ({
				...storedEntries.find(
					(e) => e.id === entry.id && e.relief === entry.relief,
				),
				...entry,
			})),
		};
	}
	const version =
		isWhole(stored.version) && stored.version > TAX_RECORD_VERSION
			? stored.version
			: TAX_RECORD_VERSION;
	return { ...stored, version, years };
}

/**
 * Saves the record, quietly, keeping what a newer build saved beside it (`written`). Returns false
 * when the browser refused; this tab's copy still holds it until the page is closed.
 */
export function saveTax(record: TaxRecord): boolean {
	const kept: TaxRecord = {
		version: TAX_RECORD_VERSION,
		years: Object.fromEntries(
			YEARS.flatMap((year) => {
				const part = record.years[year];
				return part
					? [[year, { entries: part.entries.slice(0, ENTRIES_MAX) }]]
					: [];
			}),
		),
	};
	try {
		localStorage.setItem(taxStorageKey, JSON.stringify(written(kept)));
		session = null;
		return true;
	} catch {
		session = kept;
		return false;
	}
}

/** Clears the saved record, and this tab's copy ("Clear saved details"). */
export function clearTax() {
	session = null;
	try {
		localStorage.removeItem(taxStorageKey);
	} catch {
		// Nothing was kept.
	}
}

/** A year's entries, none when nothing is saved for it. */
export const entriesIn = (record: TaxRecord, year: Year): PaidEntry[] =>
	record.years[year]?.entries ?? [];

/** The record with one year's entries replaced, the other years as they were. */
export const withEntries = (
	record: TaxRecord,
	year: Year,
	entries: PaidEntry[],
): TaxRecord => ({
	...record,
	years: { ...record.years, [year]: { entries } },
});

/** The id for a new entry: one more than the largest in its year's list. */
export const nextEntryId = (entries: readonly PaidEntry[]) =>
	entries.reduce((largest, { id }) => Math.max(largest, id), 0) + 1;
