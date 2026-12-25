// What Pay changes keeps on this device (spec #575, #578): its own record, `petawang-pay-changes`,
// in local storage only and never sent anywhere (ADR-0002). One list of entries for one calendar
// year, each checked on its own when read back (#/site/device-list.ts), so a broken one costs only
// itself, and an entry a later build adds is kept as it is.
//
// Kept light: Salary's "Clear saved details" imports `clearPayChanges`.

import {
	SALARY_MAX,
	SALARY_MIN,
	type Sen,
	YEARS,
	type Year,
} from "#/breakdown";
import { isId, isWhole, listRecord } from "#/site/device-list";
import { isRecord } from "#/site/device-storage";
import {
	type EarlierSalary,
	type LaterSalary,
	type Month,
	NO_CHANGES,
	type PayChanges,
} from "./changes";

export const payChangesStorageKey = "petawang-pay-changes";

/** The most changes a year holds, and the most of them that can be salaries. */
export const CHANGES_MAX = 20;
export const SALARY_CHANGES_MAX = 6;

/** One change, as the list keeps it. `type` says which of `PayChanges`' lists it goes in. */
export type Entry =
	({ type: "earlier" } & EarlierSalary) | ({ type: "later" } & LaterSalary);

const isMonthNumber = (value: unknown): value is Month =>
	isWhole(value) && value >= 1 && value <= 12;

/** Whether an amount can be a salary: Salary's own limits, or nothing for months without pay. */
const isSalary = (value: unknown, orNone: boolean): value is Sen =>
	isWhole(value) &&
	((orNone && value === 0) || (value >= SALARY_MIN && value <= SALARY_MAX));

function entryFrom(value: unknown): Entry | null {
	if (!isRecord(value)) return null;
	const { id, type, pay, until, from, moved, keeps, extra } = value;
	if (
		!isId(id) ||
		typeof moved !== "boolean" ||
		!Array.isArray(keeps) ||
		!keeps.every(isId) ||
		!(extra === null || (isWhole(extra) && extra > 0 && extra <= SALARY_MAX))
	)
		return null;
	const job = { moved, keeps, extra };
	if (type === "earlier" && isSalary(pay, true) && isMonthNumber(until))
		return until < 12 ? { type, id, pay, until, ...job } : null;
	if (type === "later" && isSalary(pay, false) && isMonthNumber(from))
		return from > 1 ? { type, id, pay, from, ...job } : null;
	return null;
}

const record = listRecord<Entry>({
	key: payChangesStorageKey,
	version: 1,
	max: CHANGES_MAX,
	read: entryFrom,
	field: "changes",
});

export interface LoadedChanges {
	entries: readonly Entry[];
	/** The year the entries are for; null when nothing is kept. */
	year: Year | null;
	/** What's added lasts only while the page is open (`ListLoaded.blocked`). */
	blocked: boolean;
	/** Entries this build can't read: they don't show, and count towards the most kept. */
	unread: number;
}

/**
 * The entries whose months fit together. The page never saves two that clash, so only a hand edit
 * or two tabs saving at once can: the first one stays.
 */
function fitting(entries: readonly Entry[]): Entry[] {
	const fit: Entry[] = [];
	for (const entry of entries) {
		const clashes = fit.some((other) =>
			entry.type === "earlier"
				? other.type === "earlier"
					? other.until === entry.until
					: other.from <= entry.until
				: other.type === "earlier"
					? other.until >= entry.from
					: other.from === entry.from,
		);
		if (!clashes) fit.push(entry);
	}
	return fit;
}

export function loadPayChanges(): LoadedChanges {
	const { items, blocked, unread = 0 } = record.load();
	// A list emptied by hand is about no year: next year's page would have nothing to reset.
	const kept = items.length + unread > 0 ? record.current()?.year : undefined;
	return {
		entries: fitting(items),
		year: YEARS.find((year) => year === kept) ?? null,
		blocked,
		unread,
	};
}

/**
 * Saves the entries, for the year they're about and with the salary on Salary they were entered
 * against, which is how the page can tell later that it has changed (#585).
 */
export const savePayChanges = (
	entries: readonly Entry[],
	{ year, pay }: { year: Year; pay: Sen },
) => record.save(entries, { year, pay });

export const nextEntryId = (entries: readonly Entry[]) =>
	record.nextId(entries);

/** Clears this page's changes only. Salary's "Clear saved details" calls it too. */
export const clearPayChanges = record.clear;

/** The entries as the calculation takes them. */
export function changesFrom(entries: readonly Entry[]): PayChanges {
	return {
		...NO_CHANGES,
		past: entries.filter((entry) => entry.type === "earlier"),
		later: entries.filter((entry) => entry.type === "later"),
	};
}
