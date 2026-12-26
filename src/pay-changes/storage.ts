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
	noPay,
	type OneMonthPay,
	type PartYearAllowance,
	type PayChanges,
	TODAY,
	type Today,
	type UnpaidMonths,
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
	| ({ type: "once" } & OneMonthPay)
	| ({ type: "unpaid" } & UnpaidMonths);

export const isSalaryEntry = (entry: Entry): entry is SalaryEntry =>
	entry.type === "earlier" || entry.type === "later";

const isMonthNumber = (value: unknown): value is Month =>
	isWhole(value) && value >= 1 && value <= 12;

/** Whether an amount can be a salary: Salary's own limits, so RM0 too, a time without a job (#593). */
const isSalary = (value: unknown): value is Sen =>
	isWhole(value) && value >= 0 && value <= SALARY_MAX;

/** Some months of a year in order, never all twelve. */
const isPartOfYear = (from: unknown, to: unknown) =>
	isMonthNumber(from) && isMonthNumber(to) && from <= to && to - from < 11;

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
			return item && "epf" in item && isPartOfYear(from, to)
				? { type: "part", id, item, from: Number(from), to: Number(to) }
				: null;
		}
		case "start": {
			const { item, kind, from } = value;
			return isId(item) && isAllowance(kind) && isMonthNumber(from) && from > 1
				? { type: "start", id, item, kind, from }
				: null;
		}
		case "unpaid": {
			const { from, to } = value;
			return isPartOfYear(from, to)
				? { type: "unpaid", id, from: Number(from), to: Number(to) }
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
	if (type === "earlier" && isSalary(pay) && isMonthNumber(until))
		return until < 12 ? { type, id, pay, until, ...job } : null;
	if (type === "later" && isSalary(pay) && isMonthNumber(from))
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

/** How many months of the year were added as months without pay. */
const unpaidCount = (entries: readonly Entry[]) =>
	entries.reduce(
		(n, entry) => (entry.type === "unpaid" ? n + entry.to - entry.from + 1 : n),
		0,
	);

/** Whether two changes can't both stand: one overtime and one commission a month (#582), too. */
export function clash(a: Entry, b: Entry): boolean {
	if (isSalaryEntry(a)) return isSalaryEntry(b) && salariesClash(a, b);
	if (a.type === "start")
		return b.type === "start" && a.item === b.item && a.kind === b.kind;
	if (a.type === "unpaid")
		return b.type === "unpaid" && a.from <= b.to && b.from <= a.to;
	return (
		a.type === "once" &&
		b.type === "once" &&
		a.kind !== "bonus" &&
		a.kind === b.kind &&
		a.month === b.month
	);
}

/**
 * The entries that fit together. The page never saves two that clash, or adds 12 months without pay, so
 * only a hand edit or two tabs saving at once can: the first one stays.
 */
function fitting(entries: readonly Entry[]): Entry[] {
	const fit: Entry[] = [];
	for (const entry of entries)
		if (
			!fit.some((other) => clash(entry, other)) &&
			unpaidCount([...fit, entry]) < 12
		)
			fit.push(entry);
	return fit;
}

export function loadPayChanges(): LoadedChanges {
	const { items, blocked, unread = 0 } = record.load();
	// A list emptied by hand is about no year: next year's page would have nothing to reset.
	const kept = items.length + unread > 0 ? record.current() : null;
	return {
		entries: fitting(items),
		year: YEARS.find((year) => year === kept?.year) ?? null,
		pay: isSalary(kept?.pay) ? kept.pay : null,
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
	/** The saved changes they began from, to tell what was changed here from what another tab did. */
	base: readonly Entry[];
}

/**
 * Held changes read back, or null when they aren't. Changes that all fail to read are none, never an
 * empty list, which would be a reset and empty the saved one.
 */
export function heldChangesFrom(value: unknown): HeldChanges | null {
	if (!isRecord(value) || !Array.isArray(value.entries)) return null;
	const { pay, base } = value;
	const year = YEARS.find((each) => each === value.year);
	const entries = fitting(record.itemsFrom(value.entries));
	if (!year || !isSalary(pay)) return null;
	if (value.entries.length > 0 && entries.length === 0) return null;
	return {
		entries,
		year,
		pay,
		base: Array.isArray(base) ? record.itemsFrom(base) : [],
	};
}

/** Whether two are the same change, unedited: `entryFrom` gives every entry its fields in one order. */
const isSame = (a: Entry | undefined, b: Entry | undefined) =>
	JSON.stringify(a) === JSON.stringify(b);

/**
 * Saves held changes into the list as it's kept now, so what another tab added, edited or removed
 * meanwhile stays (#351). For a change edited in both, this one wins: its person just pressed Save.
 */
export function saveHeldChanges({ entries, year, pay, base }: HeldChanges) {
	const saved = loadPayChanges();
	// A list for another year has nothing to do with this one, which takes its place.
	const theirs =
		saved.year === null || saved.year === year ? saved.entries : base;
	const by = (list: readonly Entry[], id: number) =>
		list.find((entry) => entry.id === id);
	const list: Entry[] = [];
	for (const entry of entries) {
		const { id } = entry;
		const began = by(base, id);
		const now = by(theirs, id);
		if (!began)
			// New here. The other tab may have given its id away. `fitting` below keeps the
			// first in this list of two that clash.
			list.push(
				now
					? { ...entry, id: record.nextId([...list, ...entries, ...theirs]) }
					: entry,
			);
		else if (!isSame(entry, began)) list.push(entry);
		else if (now) list.push(now);
	}
	const removed = (entry: Entry) =>
		isSame(entry, by(base, entry.id)) && !by(entries, entry.id);
	for (const entry of theirs)
		if (!removed(entry) && !by(list, entry.id)) list.push(entry);
	savePayChanges(fitting(list), { year, pay });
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

/**
 * The months of each salary of RM0, today's too (#596), which count as months without pay (#593).
 * They follow from the salaries beside it, whichever was added first. Months also added on their own
 * count once, there, so a salary with some of those in the middle is in parts, with its id on each.
 */
function unpaidSalaries(
	entries: readonly Entry[],
	today: Today,
): UnpaidMonths[] {
	const ends = entries.flatMap((e) => (e.type === "earlier" ? e.until : []));
	const starts = entries.flatMap((e) => (e.type === "later" ? e.from : []));
	const firstAfter = (salaryEnds: Month[]) => Math.max(0, ...salaryEnds) + 1;
	const lastBefore = (salaryStarts: Month[]) =>
		Math.min(13, ...salaryStarts) - 1;
	const none = entries.flatMap((entry): UnpaidMonths[] => {
		if (!isSalaryEntry(entry) || entry.pay > 0) return [];
		if (entry.type === "earlier") {
			const { id, until } = entry;
			return [
				{ id, from: firstAfter(ends.filter((m) => m < until)), to: until },
			];
		}
		const { id, from } = entry;
		return [{ id, from, to: lastBefore(starts.filter((m) => m > from)) }];
	});
	if (noPay(today))
		none.push({ id: TODAY, from: firstAfter(ends), to: lastBefore(starts) });
	const added = entries.filter((entry) => entry.type === "unpaid");
	return none.flatMap(({ id, from, to }) => {
		const parts: UnpaidMonths[] = [];
		for (let month = from; month <= to; month++) {
			if (added.some((a) => a.from <= month && month <= a.to)) continue;
			const last = parts.at(-1);
			if (last?.to === month - 1) last.to = month;
			else parts.push({ id, from: month, to: month });
		}
		return parts;
	});
}

/** The entries as the calculation takes them, with what's on Salary. */
export const changesFrom = (
	entries: readonly Entry[],
	today: Today,
): PayChanges => ({
	...NO_CHANGES,
	past: entries.filter((entry) => entry.type === "earlier"),
	later: entries.filter((entry) => entry.type === "later"),
	parts: entries.filter((entry) => entry.type === "part"),
	once: entries.filter((entry) => entry.type === "once"),
	unpaid: [
		...entries.filter((entry) => entry.type === "unpaid"),
		...unpaidSalaries(entries, today),
	],
	starts: Object.fromEntries(
		entries.flatMap((entry) =>
			entry.type === "start" ? [[entry.item, entry.from]] : [],
		),
	),
});
