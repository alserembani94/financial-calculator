// What Pay changes keeps on this device (spec #575, #578): its own record, `petawang-pay-changes`,
// in local storage only and never sent anywhere (ADR-0002). One list of entries for one calendar
// year, each checked on its own when read back (#/site/device-list.ts), so a broken one costs only
// itself, and an entry a later build adds is kept as it is.
//
// Kept light: Salary's "Clear saved details" imports `clearPayChanges`.

import {
	type AllowanceKind,
	type Details,
	OTHER_PAY_MAX,
	type OtherPay,
	SALARY_MAX,
	SALARY_MIN,
	type Sen,
	YEARS,
	type Year,
} from "#/breakdown";
import { otherPayFrom } from "#/salary/other-pay";
import { asksQuestions, KINDS } from "#/salary/other-pay-form";
import { isId, isWhole, listRecord } from "#/site/device-list";
import { isRecord } from "#/site/device-storage";
import {
	type EarlierSalary,
	type LaterSalary,
	type Month,
	NO_CHANGES,
	type OneMonthPay,
	type PartYearAllowance,
	type PayChanges,
} from "./changes";

export const payChangesStorageKey = "petawang-pay-changes";

/** The most changes a year holds, and the most of them that can be salaries. */
export const CHANGES_MAX = 20;
export const SALARY_CHANGES_MAX = 6;

/** The most a bonus can be: several months of the highest salary. */
export const BONUS_MAX: Sen = SALARY_MAX * 10;

/** The most one month's pay of a kind can be. */
export const mostOnce = (kind: OneMonthPay["kind"]): Sen =>
	kind === "bonus" ? BONUS_MAX : OTHER_PAY_MAX;

/** When one of Salary's allowances started. Its amount and answers stay on Salary. */
export interface AllowanceStart {
	id: number;
	/** The allowance's id on Salary, and its kind, in case a hand edit gave the id to another. */
	item: number;
	kind: AllowanceKind;
	from: Month;
}

/** Whether it's about this allowance on Salary. */
export const isStartOf = (
	{ item, kind }: Pick<AllowanceStart, "item" | "kind">,
	pay: OtherPay,
) => pay.id === item && pay.kind === kind;

export type SalaryEntry =
	({ type: "earlier" } & EarlierSalary) | ({ type: "later" } & LaterSalary);

/** One change, as the list keeps it. `type` says which of `PayChanges`' lists it goes in. */
export type Entry =
	| SalaryEntry
	| ({ type: "part" } & PartYearAllowance)
	| ({ type: "start" } & AllowanceStart)
	| ({ type: "once" } & OneMonthPay);

export const isSalaryEntry = (entry: Entry): entry is SalaryEntry =>
	entry.type === "earlier" || entry.type === "later";

const isMonthNumber = (value: unknown): value is Month =>
	isWhole(value) && value >= 1 && value <= 12;

/** Whether an amount can be a salary: Salary's own limits, or nothing for months without pay. */
const isSalary = (value: unknown, orNone: boolean): value is Sen =>
	isWhole(value) &&
	((orNone && value === 0) || (value >= SALARY_MIN && value <= SALARY_MAX));

function entryFrom(value: unknown): Entry | null {
	if (!isRecord(value) || !isId(value.id)) return null;
	const { id } = value;
	switch (value.type) {
		case "earlier":
		case "later":
			return salaryFrom(value);
		case "part": {
			const [item] = otherPayFrom([value.item]);
			const { from, to } = value;
			return item &&
				"epf" in item &&
				isMonthNumber(from) &&
				isMonthNumber(to) &&
				from <= to &&
				to - from < 11
				? { type: "part", id, item, from, to }
				: null;
		}
		case "start": {
			const { item, kind, from } = value;
			return isId(item) && isAllowance(kind) && isMonthNumber(from) && from > 1
				? { type: "start", id, item, kind, from }
				: null;
		}
		case "once": {
			const { kind, amount, month } = value;
			return (kind === "bonus" ||
				kind === "overtime" ||
				kind === "commission") &&
				isWhole(amount) &&
				amount >= (kind === "bonus" ? 1 : 0) &&
				amount <= mostOnce(kind) &&
				isMonthNumber(month)
				? { type: "once", id, kind, amount, month }
				: null;
		}
	}
	return null;
}

const ALLOWANCES: readonly unknown[] = KINDS.filter(asksQuestions);
const isAllowance = (value: unknown): value is AllowanceKind =>
	ALLOWANCES.includes(value);

function salaryFrom(value: Record<string, unknown>): SalaryEntry | null {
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
	/** The salary on Salary they were entered against; null when nothing is kept, or it can't be read. */
	pay: Sen | null;
	/** What's added lasts only while the page is open (`ListLoaded.blocked`). */
	blocked: boolean;
	/** Entries this build can't read: they don't show, and count towards the most kept. */
	unread: number;
}

/** Two salaries whose months run into each other. */
function salariesClash(a: SalaryEntry, b: SalaryEntry): boolean {
	if (a.type === "earlier")
		return b.type === "earlier" ? a.until === b.until : b.from <= a.until;
	return b.type === "earlier" ? b.until >= a.from : a.from === b.from;
}

/** Whether two changes can't both stand: one overtime and one commission a month (#582), too. */
export function clash(a: Entry, b: Entry): boolean {
	if (isSalaryEntry(a)) return isSalaryEntry(b) && salariesClash(a, b);
	if (a.type === "start")
		return b.type === "start" && a.item === b.item && a.kind === b.kind;
	return (
		a.type === "once" &&
		b.type === "once" &&
		a.kind !== "bonus" &&
		a.kind === b.kind &&
		a.month === b.month
	);
}

/**
 * The entries that fit together. The page never saves two that clash, so only a hand edit or two
 * tabs saving at once can: the first one stays.
 */
function fitting(entries: readonly Entry[]): Entry[] {
	const fit: Entry[] = [];
	for (const entry of entries)
		if (!fit.some((other) => clash(entry, other))) fit.push(entry);
	return fit;
}

export function loadPayChanges(): LoadedChanges {
	const { items, blocked, unread = 0 } = record.load();
	// A list emptied by hand is about no year: next year's page would have nothing to reset.
	const kept = items.length + unread > 0 ? record.current() : null;
	return {
		entries: fitting(items),
		year: YEARS.find((year) => year === kept?.year) ?? null,
		pay: isSalary(kept?.pay, false) ? kept.pay : null,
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

/**
 * The changes as edited while a prefilled link's details show (#585): held with those details
 * (#/prefill/held.ts), and saved only with them.
 */
export interface HeldChanges {
	entries: readonly Entry[];
	year: Year;
	pay: Sen;
	/** The ids of the saved changes they began from: any other saved one is a different tab's. */
	from: readonly number[];
}

/** Held changes read back, or null when they aren't. */
export function heldChangesFrom(value: unknown): HeldChanges | null {
	if (!isRecord(value)) return null;
	const { entries, pay, from } = value;
	const year = YEARS.find((each) => each === value.year);
	return year && Array.isArray(entries) && isSalary(pay, false)
		? {
				entries: fitting(record.itemsFrom(entries)),
				year,
				pay,
				from: Array.isArray(from) ? from.filter(isId) : [],
			}
		: null;
}

/** Saves held changes, beside any a different tab has saved since they were held (#351). */
export function saveHeldChanges({ entries, year, pay, from }: HeldChanges) {
	const saved = loadPayChanges();
	const theirs =
		saved.year === year
			? saved.entries.filter(({ id }) => !from.includes(id))
			: [];
	const ours: Entry[] = [];
	for (const entry of entries)
		ours.push(
			theirs.some(({ id }) => id === entry.id)
				? { ...entry, id: record.nextId([...ours, ...entries]) }
				: entry,
		);
	savePayChanges(fitting([...ours, ...theirs]), { year, pay });
}

/** Salary's allowances that changes name, by id. */
export const idsNamed = (entries: readonly Entry[]) =>
	entries.flatMap((entry) =>
		entry.type === "start"
			? [entry.item]
			: isSalaryEntry(entry)
				? entry.keeps
				: [],
	);

/** The entries that still apply: an allowance removed on Salary takes its first month with it. */
export const standing = (
	entries: readonly Entry[],
	{ otherPay }: Pick<Details, "otherPay">,
) =>
	entries.filter(
		(entry) =>
			entry.type !== "start" || otherPay.some((pay) => isStartOf(entry, pay)),
	);

/** The entries as the calculation takes them. */
export const changesFrom = (entries: readonly Entry[]): PayChanges => ({
	...NO_CHANGES,
	past: entries.filter((entry) => entry.type === "earlier"),
	later: entries.filter((entry) => entry.type === "later"),
	parts: entries.filter((entry) => entry.type === "part"),
	once: entries.filter((entry) => entry.type === "once"),
	starts: Object.fromEntries(
		entries.flatMap((entry) =>
			entry.type === "start" ? [[entry.item, entry.from]] : [],
		),
	),
});
