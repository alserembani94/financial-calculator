// What the Tax relief page keeps on this device (spec #305 "Saved record", decided on #297): its
// own record, `petawang-tax`, beside Salary's and Commitments', in local storage only and never
// sent anywhere (ADR-0002). Everything read back is checked, as Commitments' is: storage can hold
// anything, an older version's shape, a hand edit, or another site's script on a shared origin. An
// entry that fails its check doesn't show, and doesn't cost the rest; a save keeps it as it is.
//
// `saveTax` writes the entries of every year the record holds, so what's saved starts from
// `loadTax()` read just before, never from a record the page read earlier: another tab may have
// changed it since (#351).
//
// Kept light (./ids.ts): Salary's "Clear saved details" imports `clearTax`.

import type { Sen, Year } from "#/breakdown";
import { YEARS } from "#/breakdown/years";
import {
	AMOUNT_MAX,
	AMOUNT_MIN,
	isKind,
	isPurpose,
	isZakat,
	isZakatPaid,
	type Kind,
	type Line,
	type Purpose,
	type ZakatPaid,
} from "#/commitments";
import { cleanName } from "#/site/device-list";
import { deviceStorage, isRecord } from "#/site/device-storage";
import {
	asksPaid,
	type HousePrice,
	isDonationChoiceId,
	isHousePrice,
	isKindId,
	isLineOnly,
	isOnceKind,
	isReliefId,
	type OnceKind,
	type ReliefId,
} from "./ids";
import type { DonationChoiceId, KindId } from "./wording";
import { forgetChosenYear } from "./year";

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
 * Zakat paid once (#656), in the same list and its limit. A rebate, not a relief: its own type, so
 * it can't be passed to a relief's sum or limit.
 */
export interface ZakatEntry extends Pick<PaidEntry, "id" | "amount" | "name"> {
	relief: "zakat";
	zakatKind: OnceKind;
	/** How it's paid, for a kind that's asked (`asksPaid`); none until it's answered. */
	zakatPaid?: ZakatPaid;
}

/** What a year's list holds. */
export type YearEntry = PaidEntry | ZakatEntry;

export const isZakatEntry = (entry: YearEntry): entry is ZakatEntry =>
	entry.relief === "zakat";

/** The answer to "Did you give your employer Form TP1 for these?" (#329): Not sure counts as No. */
export const TP1_ANSWERS = ["yes", "no", "notSure"] as const;
export type Tp1Answer = (typeof TP1_ANSWERS)[number];

/** A yes or no answer: What you own's SSPN, "For your own child?" (#439). */
export const YES_NO = ["yes", "no"] as const;
export type YesNo = (typeof YES_NO)[number];
export const isYesNo = (value: unknown): value is YesNo =>
	YES_NO.some((each) => each === value);

const isTp1Answer = (value: unknown): value is Tp1Answer =>
	(TP1_ANSWERS as readonly unknown[]).includes(value);

/**
 * Which Commitments line something is about (#291.2): its id and kind, and for an other payment
 * what it's for. Commitments never gives a removed line's id again (`nextId`, QA330-1), but a
 * record kept before that, or saved by an older build, can; an answer or figure whose line no
 * longer matches all three is dropped.
 */
export interface LineKey {
	line: number;
	kind: Kind;
	/** An other payment's purpose; none for any other kind, or one saved without a purpose. */
	purpose?: Purpose;
}

/**
 * The answer to a Commitments line's "Counts as" (#330), saved once, not per year: the relief its
 * figure counts toward, with a donation's choice, or "none" for "Doesn't count".
 */
export interface LineAnswer extends LineKey {
	countsAs: ReliefId | "none";
	/** With `countsAs` donations: which donation it is. */
	donation?: DonationChoiceId;
	/**
	 * With `countsAs` a first home's loan interest (#331): the price in the sale and purchase
	 * agreement; none until it's answered, when nothing counts.
	 */
	price?: HousePrice;
}

/**
 * "Change the figure for {year}" on an answered Commitments line (#291.5) or a zakat (#655): this
 * year's figure. Only a zakat's can be RM 0: it wasn't paid that year.
 */
export interface LineOverride extends LineKey {
	amount: Sen;
}

/** A house loan's "Interest paid in {year}", from the bank's yearly statement (#331). */
export type StatementInterest = LineOverride;

/**
 * One financial year's part of the record. Each year is apart: an entry for 2025 never counts in
 * 2026 (spec story 64), and a year with nothing saved starts empty (no backfill, #297.5).
 */
export interface YearRecord {
	entries: YearEntry[];
	/**
	 * Never saved: the ids of the year's kept entries this build can't read, such as a relief a
	 * newer build added. They don't show, a save keeps them (`written`), and they count towards
	 * `ENTRIES_MAX` (#351). Absent for none.
	 */
	unread?: number[];
	/** The TP1 answer (#329); none until it's answered, which counts as No. */
	tp1?: Tp1Answer;
	/** One answer for all the year's zakat, from before each had its own (#653). Read, never set. */
	zakat?: ZakatPaid;
	/** The year's own figures for answered Commitments lines (#330), one per line at most. */
	overrides?: LineOverride[];
	/**
	 * A first home's loan interest paid in the year, from the bank's yearly statement, by house
	 * loan line (#331), one per line at most.
	 */
	statementInterest?: StatementInterest[];
	/**
	 * The year's own figure for Salary's zakat (#655), which has no line for `overrides` to name.
	 * Null once it's put back, so a save clears the one kept; never read as null.
	 */
	salaryZakat?: Sen | null;
}

/** Each year's own figure for Salary's zakat (#655), for the years that have one. */
export type SalaryZakatYears = Partial<Record<Year, Sen>>;

/**
 * The whole record: the years, and, once and not per year, `lines`, the answers about Commitments
 * lines (#291, #330), keyed by the line's id and kind, plus purpose for other payments, with a
 * first home's price band on a house loan's (#331).
 */
export interface TaxRecord {
	version: typeof TAX_RECORD_VERSION;
	years: Partial<Record<Year, YearRecord>>;
	/** The "Counts as" answers, one per line at most; none or empty while none is answered. */
	lines?: LineAnswer[];
	/**
	 * What you own's SSPN, "For your own child?" (#439): once, for every year, as a line's answer
	 * is; none while unanswered, when its figure counts nothing.
	 */
	sspnOwnChild?: YesNo;
	/**
	 * This tab's own, never saved: this tab answered `sspnOwnChild` since it read the record. Only
	 * then does a save write it; else it keeps the answer as it's stored now, another tab's
	 * (CR439-2, as `changed` for lines).
	 */
	sspnChanged?: true;
	/**
	 * This tab's own, never saved: the line ids whose answer this tab set or dropped since it read
	 * the record. A save writes these lines' answers from this tab, and keeps every other answer as
	 * it's stored now: another tab's, or one a newer build saved that this build can't read
	 * (CR330-1, CR330-2).
	 */
	changed?: number[];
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

/** The record in storage, and this tab's copy when the browser refuses it (#501). */
const store = deviceStorage<TaxRecord>(taxStorageKey);

const isWhole = (value: unknown): value is number =>
	typeof value === "number" && Number.isSafeInteger(value);

/** A saved entry, if it passes every check; otherwise null. A bad name or kind costs only itself. */
function entryFrom(value: unknown): YearEntry | null {
	if (value === null || typeof value !== "object" || Array.isArray(value))
		return null;
	const { id, relief, amount, kind, donation, zakatKind, zakatPaid } =
		value as Record<string, unknown>;
	if (
		!isWhole(id) ||
		id < 1 ||
		!isWhole(amount) ||
		amount < AMOUNT_MIN ||
		amount > AMOUNT_MAX
	)
		return null;
	const given = (value as Record<string, unknown>).name;
	const name = typeof given === "string" ? cleanName(given) : "";
	if (relief === "zakat")
		return isOnceKind(zakatKind)
			? {
					id,
					relief,
					amount,
					name,
					zakatKind,
					...(asksPaid(zakatKind) && isZakatPaid(zakatPaid) && { zakatPaid }),
				}
			: null;
	// A line-only relief is counted from a Commitments line, never added on the page (#331).
	if (!isReliefId(relief) || isLineOnly(relief)) return null;
	const entry: PaidEntry = { id, relief, amount, name };
	if (isKindId(kind)) entry.kind = kind;
	if (relief === "donations" && isDonationChoiceId(donation))
		entry.donation = donation;
	return entry;
}

/**
 * A year's entries as kept, each checked on its own: one that fails is dropped, as is a second
 * one with an id already read. At most `ENTRIES_MAX`, the first ones.
 */
export function entriesFrom(values: readonly unknown[]): YearEntry[] {
	const entries: YearEntry[] = [];
	for (const value of values) {
		const entry = entryFrom(value);
		if (entry && !entries.some(({ id }) => id === entry.id))
			entries.push(entry);
		if (entries.length === ENTRIES_MAX) break;
	}
	return entries;
}

/**
 * A year's stored entries this build can't read, as they are: each looks like an entry (a whole id
 * from 1 that none of those read has) but fails its check. As many as fit in `ENTRIES_MAX`.
 */
function unreadEntries(
	values: readonly unknown[],
	read: readonly YearEntry[],
): Record<string, unknown>[] {
	const ids = new Set(read.map(({ id }) => id));
	const unread: Record<string, unknown>[] = [];
	for (const value of values) {
		if (read.length + unread.length >= ENTRIES_MAX) break;
		if (!isRecord(value) || !isWhole(value.id) || value.id < 1) continue;
		if (ids.has(value.id) || entryFrom(value)) continue;
		ids.add(value.id);
		unread.push(value);
	}
	return unread;
}

/** A saved line key, if it passes every check; otherwise null. */
function keyFrom(value: Record<string, unknown>): LineKey | null {
	const { line, kind, purpose } = value;
	if (!isWhole(line) || line < 1 || !isKind(kind)) return null;
	const key: LineKey = { line, kind };
	if (kind === "otherPayment" && isPurpose(purpose)) key.purpose = purpose;
	return key;
}

/** Whether a key names this line: its id, its kind and, for an other payment, its purpose. */
export const keyMatches = (key: LineKey, line: Line) =>
	key.line === line.id &&
	key.kind === line.kind &&
	(key.purpose ?? null) ===
		(line.kind === "otherPayment" ? (line.purpose ?? null) : null);

/** The key for a line, as it's saved. */
export const keyOf = (line: Line): LineKey => ({
	line: line.id,
	kind: line.kind,
	...(line.kind === "otherPayment" &&
		line.purpose && { purpose: line.purpose }),
});

/** The "Counts as" answers as kept, each checked on its own; a second one for a line is dropped. */
export function lineAnswersFrom(values: readonly unknown[]): LineAnswer[] {
	const answers: LineAnswer[] = [];
	for (const value of values) {
		if (!isRecord(value)) continue;
		const key = keyFrom(value);
		const { countsAs, donation } = value;
		const { price } = value;
		if (!key || (countsAs !== "none" && !isReliefId(countsAs))) continue;
		// A house loan is asked only as a first home's loan interest, and only a house loan is
		// (#331): any other answer is asked again.
		const house = key.kind === "house";
		if (countsAs !== "none" && house !== (countsAs === "firstHomeLoanInterest"))
			continue;
		if (answers.some((a) => a.line === key.line)) continue;
		const answer: LineAnswer = { ...key, countsAs };
		if (countsAs === "donations") {
			// A donation needs its choice: without one it can't count, so it's asked again.
			if (!isDonationChoiceId(donation)) continue;
			answer.donation = donation;
		}
		if (countsAs === "firstHomeLoanInterest" && isHousePrice(price))
			answer.price = price;
		answers.push(answer);
	}
	return answers;
}

/** Whether a year's figure can be this: RM 0 only for a zakat, when it wasn't paid (#655). */
const isYearAmount = (amount: unknown, zakat: boolean): amount is Sen =>
	isWhole(amount) && amount >= (zakat ? 0 : AMOUNT_MIN) && amount <= AMOUNT_MAX;

/** A year's figure changes as kept, each checked on its own; a second one for a line is dropped. */
export function overridesFrom(values: readonly unknown[]): LineOverride[] {
	const overrides: LineOverride[] = [];
	for (const value of values) {
		if (!isRecord(value)) continue;
		const key = keyFrom(value);
		const { amount } = value;
		if (
			!key ||
			!isYearAmount(amount, isZakat(key)) ||
			overrides.some((o) => o.line === key.line)
		)
			continue;
		overrides.push({ ...key, amount });
	}
	return overrides;
}

/** A year's statement interest as kept (#331): only a house loan's. */
const statementsFrom = (values: readonly unknown[]): StatementInterest[] =>
	overridesFrom(values).filter((s) => s.kind === "house");

/** The record as read: only the years Petawang offers, each with its entries checked. */
export function recordFrom(raw: unknown): TaxRecord {
	const record = emptyRecord();
	if (raw === null || typeof raw !== "object" || Array.isArray(raw))
		return record;
	const lines = (raw as Record<string, unknown>).lines;
	if (Array.isArray(lines)) record.lines = lineAnswersFrom(lines);
	const sspnOwnChild = (raw as Record<string, unknown>).sspnOwnChild;
	if (isYesNo(sspnOwnChild)) record.sspnOwnChild = sspnOwnChild;
	const years = (raw as Record<string, unknown>).years;
	if (years === null || typeof years !== "object" || Array.isArray(years))
		return record;
	for (const year of YEARS) {
		const part = (years as Record<string, unknown>)[String(year)];
		if (part === null || typeof part !== "object" || Array.isArray(part))
			continue;
		const { entries, tp1, zakat, overrides, statementInterest, salaryZakat } =
			part as Record<string, unknown>;
		const read: YearRecord = {
			entries: Array.isArray(entries) ? entriesFrom(entries) : [],
		};
		const unread = Array.isArray(entries)
			? unreadEntries(entries, read.entries)
			: [];
		if (unread.length > 0) read.unread = unread.map(({ id }) => id as number);
		if (isTp1Answer(tp1)) read.tp1 = tp1;
		if (isZakatPaid(zakat)) read.zakat = zakat;
		if (Array.isArray(overrides)) read.overrides = overridesFrom(overrides);
		if (Array.isArray(statementInterest))
			read.statementInterest = statementsFrom(statementInterest);
		if (isYearAmount(salaryZakat, true)) read.salaryZakat = salaryZakat;
		if (
			Array.isArray(entries) ||
			read.tp1 ||
			read.zakat ||
			read.overrides ||
			read.statementInterest ||
			read.salaryZakat !== undefined
		)
			record.years[year] = read;
	}
	return record;
}

/** Reads the saved record, checked. */
export function loadTax(): LoadedTax {
	// Storage refused the last save, or everything: what shows isn't what's kept.
	const mine = store.copy();
	if (mine) return { record: mine, blocked: true };
	if (!store.works()) return { record: emptyRecord(), blocked: true };
	return { record: recordFrom(store.parsed()), blocked: false };
}

/**
 * How zakat is paid, as answered on this page before each zakat had its own answer (#632): `paid`
 * when the years agree or only one was answered. When they differ, it's asked again: either one
 * could make the other year's refund wrong. `given`: there was an answer at all.
 */
export function earlierZakatPaid(): { paid?: ZakatPaid; given: boolean } {
	const { years } = loadTax().record;
	const answers = new Set(YEARS.flatMap((year) => years[year]?.zakat ?? []));
	const [paid] = answers;
	return { given: answers.size > 0, ...(answers.size === 1 && { paid }) };
}

/** What's kept now, as stored, for the fields this build doesn't read; {} for nothing usable. */
function storedRaw(): Record<string, unknown> {
	const raw = store.parsed();
	return isRecord(raw) ? raw : {};
}

/**
 * The record as it's written: this tab's entries and answers over what's kept now, so the fields a
 * newer build saved (a year's new field, an entry's own new fields, a year this tab never read, a
 * higher `version`) aren't dropped by an older tab's save (CR327-6). Each year's `entries`, and its
 * `tp1`, `zakat`, `overrides`, `statementInterest` and `salaryZakat` once set here, are this tab's, as are the
 * record's `lines` once read; an entry keeps the stored fields of the entry with its id and relief.
 * Stored entries and figures this build can't read are kept after this tab's (#351).
 *
 * The record's `lines` are merged answer by answer (CR330-1): an answer this tab set or dropped
 * (`changed`) is this tab's, over the stored fields of the answer with the same key; every other
 * stored answer is kept as it's stored, so another tab's answer, or a newer build's (a first-home
 * loan's, #331) that this build can't read, isn't lost. A year's figure, and a year's statement
 * interest, keeps the stored fields of the one with the same key.
 */
function written(record: TaxRecord): Record<string, unknown> {
	const stored = storedRaw();
	const storedYears = isRecord(stored.years) ? stored.years : {};
	const years: Record<string, unknown> = { ...storedYears };
	for (const year of YEARS) {
		const part = record.years[year];
		if (!part) continue;
		const was = storedYears[String(year)];
		const before = isRecord(was) ? was : {};
		const storedEntries = Array.isArray(before.entries)
			? before.entries.filter(isRecord)
			: [];
		const storedOverrides = Array.isArray(before.overrides)
			? before.overrides.filter(isRecord)
			: [];
		const storedStatement = Array.isArray(before.statementInterest)
			? before.statementInterest.filter(isRecord)
			: [];
		const unread = unreadEntries(storedEntries, entriesFrom(storedEntries));
		years[String(year)] = {
			...before,
			...(part.tp1 && { tp1: part.tp1 }),
			...(part.zakat && { zakat: part.zakat }),
			...(part.salaryZakat !== undefined && { salaryZakat: part.salaryZakat }),
			...(part.overrides && {
				overrides: figuresOver(part.overrides, storedOverrides, overridesFrom),
			}),
			...(part.statementInterest && {
				statementInterest: figuresOver(
					part.statementInterest,
					storedStatement,
					statementsFrom,
				),
			}),
			entries: [
				...part.entries.slice(0, ENTRIES_MAX - unread.length).map((entry) => ({
					...storedEntries.find(
						(e) => e.id === entry.id && e.relief === entry.relief,
					),
					...entry,
				})),
				...unread,
			],
		};
	}
	const version =
		isWhole(stored.version) && stored.version > TAX_RECORD_VERSION
			? stored.version
			: TAX_RECORD_VERSION;
	const storedLines = Array.isArray(stored.lines)
		? stored.lines.filter(isRecord)
		: [];
	const changed = new Set(record.changed);
	const mine = (record.lines ?? []).filter((a) => changed.has(a.line));
	const over = (answer: LineAnswer) => ({
		...storedLines.find((s) => sameKey(s, answer)),
		...answer,
	});
	// In the stored order: each changed line's answer in its place (or gone), new ones after.
	const placed = new Set<unknown>();
	const lines = [
		...storedLines.flatMap((stored) => {
			if (!changed.has(stored.line as number)) return [stored];
			const answer = mine.find((a) => a.line === stored.line);
			if (!answer || placed.has(answer.line)) return [];
			placed.add(answer.line);
			return [over(answer)];
		}),
		...mine
			.filter((a) => !storedLines.some((s) => s.line === a.line))
			.map(over),
	];
	return {
		...stored,
		version,
		years,
		...(record.sspnChanged &&
			record.sspnOwnChild && { sspnOwnChild: record.sspnOwnChild }),
		...((changed.size > 0 || Array.isArray(stored.lines)) && { lines }),
	};
}

/**
 * A year's figures as written: each over the stored fields of the one with its key, then the
 * stored ones this build can't read (`read` gives none), unless a line's figure here takes one's place.
 */
const figuresOver = (
	mine: readonly LineOverride[],
	stored: readonly Record<string, unknown>[],
	read: (values: readonly unknown[]) => LineOverride[],
) => [
	...mine.map((o) => ({ ...stored.find((s) => sameKey(s, o)), ...o })),
	...stored.filter(
		(s) =>
			isWhole(s.line) &&
			read([s]).length === 0 &&
			!mine.some((o) => o.line === s.line),
	),
];

/** Whether a stored item has this key: the same line id, kind and purpose. */
const sameKey = (stored: Record<string, unknown>, key: LineKey) =>
	stored.line === key.line &&
	stored.kind === key.kind &&
	(stored.purpose ?? null) === (key.purpose ?? null);

/**
 * Saves the record, quietly, keeping what a newer build saved beside it (`written`). Returns false
 * when the browser refused; this tab's copy still holds it until the page is closed, or until the
 * record changes in another tab.
 */
export function saveTax(record: TaxRecord): boolean {
	const kept: TaxRecord = {
		version: TAX_RECORD_VERSION,
		...(record.lines && { lines: record.lines }),
		...(record.sspnOwnChild && { sspnOwnChild: record.sspnOwnChild }),
		...(record.sspnChanged && { sspnChanged: true }),
		...(record.changed && { changed: record.changed }),
		years: Object.fromEntries(
			YEARS.flatMap((year) => {
				const part = record.years[year];
				return part
					? [[year, { ...part, entries: part.entries.slice(0, ENTRIES_MAX) }]]
					: [];
			}),
		),
	};
	return store.write(written(kept), kept);
}

/** Clears the saved record, this tab's copy and the year chosen in it ("Clear saved details"). */
export function clearTax() {
	store.remove();
	forgetChosenYear();
}

/** A year's entries, none when nothing is saved for it. */
export const entriesIn = (record: TaxRecord, year: Year): YearEntry[] =>
	record.years[year]?.entries ?? [];

/** The record with one year's entries replaced, its answers and the other years as they were. */
export const withEntries = (
	record: TaxRecord,
	year: Year,
	entries: YearEntry[],
): TaxRecord => withYear(record, year, { entries });

/** A year's answers (#329): TP1, and how zakat is paid; none while unanswered. */
export const answersIn = (
	record: TaxRecord,
	year: Year,
): Pick<YearRecord, "tp1" | "zakat"> => {
	const part = record.years[year];
	return {
		...(part?.tp1 && { tp1: part.tp1 }),
		...(part?.zakat && { zakat: part.zakat }),
	};
};

/** The record with part of one year changed: its entries, or an answer; the rest as it was. */
export const withYear = (
	record: TaxRecord,
	year: Year,
	change: Partial<YearRecord>,
): TaxRecord => ({
	...record,
	years: {
		...record.years,
		[year]: { entries: [], ...record.years[year], ...change },
	},
});

/** The record with What you own's SSPN answered (#439), for every year, by this tab (CR439-2). */
export const withSspnOwnChild = (
	record: TaxRecord,
	sspnOwnChild: YesNo,
): TaxRecord => ({ ...record, sspnOwnChild, sspnChanged: true });

/** The id for a new entry: one more than the largest in its year's list, read or not. */
export const nextEntryId = (
	entries: readonly YearEntry[],
	unread: readonly number[] = [],
) =>
	Math.max(
		entries.reduce((largest, { id }) => Math.max(largest, id), 0),
		...unread,
	) + 1;

/** Whether a year's list holds the most it keeps, counting entries this build can't read. */
export const isYearFull = (record: TaxRecord, year: Year) => {
	const part = record.years[year];
	return (
		part !== undefined &&
		part.entries.length + (part.unread?.length ?? 0) >= ENTRIES_MAX
	);
};

// --- Commitments lines (#330) ------------------------------------------------------------------

/** The saved answer for a line, if one names it (id, kind and purpose); else undefined. */
export const answerFor = (record: TaxRecord, line: Line) =>
	record.lines?.find((answer) => keyMatches(answer, line));

/**
 * The record with a line's answer set, in place of any it had: with a donation's choice, or a
 * first home's price band (#331).
 */
export const withAnswer = (
	record: TaxRecord,
	line: Line,
	countsAs: LineAnswer["countsAs"],
	donation?: DonationChoiceId,
	price?: HousePrice,
): TaxRecord => ({
	...record,
	changed: [...(record.changed ?? []), line.id],
	lines: [
		...(record.lines ?? []).filter((answer) => answer.line !== line.id),
		{
			...keyOf(line),
			countsAs,
			...(countsAs === "donations" && donation && { donation }),
			...(countsAs === "firstHomeLoanInterest" && price && { price }),
		},
	],
});

/** A year's figure for a line, if it was changed here and still names the line. */
export const overrideFor = (record: TaxRecord, year: Year, line: Line) =>
	record.years[year]?.overrides?.find((o) => keyMatches(o, line));

/** The record with a line's figure for a year changed, or put back to Commitments' (null). */
export const withOverride = (
	record: TaxRecord,
	year: Year,
	line: Line,
	amount: Sen | null,
): TaxRecord => {
	const others = (record.years[year]?.overrides ?? []).filter(
		(o) => o.line !== line.id,
	);
	return withYear(record, year, {
		overrides:
			amount === null ? others : [...others, { ...keyOf(line), amount }],
	});
};

/** Each year's own figure for Salary's zakat (#655), as the record has them. */
export function salaryZakatYears(record: TaxRecord): SalaryZakatYears {
	const figures: SalaryZakatYears = {};
	for (const year of YEARS) {
		const figure = record.years[year]?.salaryZakat;
		if (figure != null) figures[year] = figure;
	}
	return figures;
}

/** Those figures as kept in the tab with a link (#655), each checked as the saved record's are. */
export function salaryZakatYearsFrom(raw: unknown): SalaryZakatYears {
	const figures: SalaryZakatYears = {};
	if (!isRecord(raw)) return figures;
	for (const year of YEARS) {
		const figure = raw[String(year)];
		if (isYearAmount(figure, true)) figures[year] = figure;
	}
	return figures;
}

/**
 * The record with these figures for Salary's zakat in place of its own (#655): a link's, while its
 * details show and as they're saved, or none once Salary's zakat is gone. The same record when it
 * had them already.
 */
export function withSalaryZakatYears(
	record: TaxRecord,
	figures: SalaryZakatYears,
): TaxRecord {
	let next = record;
	for (const year of YEARS) {
		const salaryZakat = figures[year] ?? null;
		if ((record.years[year]?.salaryZakat ?? null) !== salaryZakat)
			next = withYear(next, year, { salaryZakat });
	}
	return next;
}

/**
 * Saves these as the years' own figures for Salary's zakat (#655). With none, once Salary's zakat is
 * gone: its option is saved off, or a zakat pendapatan saved in Commitments takes its place. At that
 * save, not when Tax relief next opens: on again by then, the old figure would come back unseen.
 */
export function saveSalaryZakatYears(figures: SalaryZakatYears): void {
	const { record } = loadTax();
	const next = withSalaryZakatYears(record, figures);
	if (next !== record) saveTax(next);
}

/** A house loan's interest for a year from the bank's statement (#331), if typed and still its line's. */
export const statementFor = (record: TaxRecord, year: Year, line: Line) =>
	record.years[year]?.statementInterest?.find((s) => keyMatches(s, line));

/** The record with a house loan's statement interest for a year typed, or cleared (null). */
export const withStatement = (
	record: TaxRecord,
	year: Year,
	line: Line,
	amount: Sen | null,
): TaxRecord => {
	const others = (record.years[year]?.statementInterest ?? []).filter(
		(s) => s.line !== line.id,
	);
	return withYear(record, year, {
		statementInterest:
			amount === null ? others : [...others, { ...keyOf(line), amount }],
	});
};

/**
 * The record with only what still names a saved line (#291.2, #291.6): an answer or a year's figure
 * whose line is gone, or whose id now belongs to a line of another kind or purpose, is dropped, so
 * the line comes back to "lines to check". Returns the same record when nothing is dropped.
 */
export function keepMatching(
	record: TaxRecord,
	lines: readonly Line[],
): TaxRecord {
	const named = (key: LineKey) => lines.some((line) => keyMatches(key, line));
	let dropped = false;
	const gone: number[] = [];
	const answers = record.lines?.filter((answer) => {
		const keep = named(answer);
		if (!keep) gone.push(answer.line);
		return keep;
	});
	if (gone.length > 0) dropped = true;
	const years: TaxRecord["years"] = {};
	for (const year of YEARS) {
		const part = record.years[year];
		if (!part) continue;
		const kept = (each: LineKey) => {
			const keep = named(each);
			if (!keep) dropped = true;
			return keep;
		};
		const overrides = part.overrides?.filter(kept);
		const statementInterest = part.statementInterest?.filter(kept);
		years[year] = {
			...part,
			...(overrides && { overrides }),
			...(statementInterest && { statementInterest }),
		};
	}
	if (!dropped) return record;
	return {
		...record,
		years,
		...(answers && { lines: answers }),
		...(gone.length > 0 && { changed: [...(record.changed ?? []), ...gone] }),
	};
}

// --- A prefilled link's lines (#332) -----------------------------------------------------------

/**
 * What the record says about Commitments lines: the "Counts as" answers, and each year's figures
 * and statement interest. A prefilled link's unsaved lines have their own, held in the tab with the
 * link's details (`#/prefill/unsaved`) and never in `petawang-tax` until Save (spec #305 story 74,
 * decided on #295.5): numbered from 1 in the tab, a link's line would otherwise take a saved
 * line's answer whose id it shares.
 */
export interface LineParts {
	lines?: LineAnswer[];
	years: Partial<
		Record<Year, Pick<YearRecord, "overrides" | "statementInterest">>
	>;
}

export const NO_LINE_PARTS: LineParts = { years: {} };

/** The record's parts about Commitments lines, without its entries and answers for the year. */
export function linePartsOf(record: TaxRecord): LineParts {
	const years: LineParts["years"] = {};
	for (const year of YEARS) {
		const part = record.years[year];
		if (!part?.overrides?.length && !part?.statementInterest?.length) continue;
		years[year] = {
			...(part.overrides?.length ? { overrides: part.overrides } : {}),
			...(part.statementInterest?.length
				? { statementInterest: part.statementInterest }
				: {}),
		};
	}
	return { ...(record.lines?.length ? { lines: record.lines } : {}), years };
}

/** Line parts as kept in the tab, each checked as the saved record's are. */
export const linePartsFrom = (raw: unknown): LineParts =>
	linePartsOf(recordFrom(raw));

/**
 * Only the parts that still name one of these lines (CR332-1): a link's lines held in the tab can
 * give a removed line's id to a new one (Commitments' `nextId` counts only the ids saved on the
 * device), so an answer about a line removed there is dropped with it.
 */
export const keepLinePartsMatching = (
	parts: LineParts,
	lines: readonly Line[],
): LineParts =>
	linePartsOf(keepMatching(withLineParts(emptyRecord(), parts), lines));

/**
 * The record with these parts about Commitments lines in place of its own: its entries, TP1 and
 * zakat answers as they were. What the page reads while a link's lines show.
 */
export function withLineParts(record: TaxRecord, parts: LineParts): TaxRecord {
	const years: TaxRecord["years"] = {};
	for (const year of YEARS) {
		const { overrides, statementInterest, ...own } = record.years[year] ?? {
			entries: [],
		};
		const theirs = parts.years[year];
		if (!record.years[year] && !theirs) continue;
		years[year] = {
			...own,
			entries: own.entries ?? [],
			...(theirs?.overrides && { overrides: theirs.overrides }),
			...(theirs?.statementInterest && {
				statementInterest: theirs.statementInterest,
			}),
		};
	}
	const { lines, changed, ...rest } = record;
	return { ...rest, years, ...(parts.lines && { lines: parts.lines }) };
}

/**
 * Writes a link's line parts to the saved record as its lines are saved (#332): each part about a
 * link line (`from`, as numbered in the tab) is kept under the id that line is saved with (`to`,
 * the same kind and purpose). Parts about lines the person removed since are left out. With
 * `kept`, the whole list now saved, what the record said about lines no longer in it is dropped
 * too, so nothing about a replaced line stays on the device (CR332-3). Returns false when the
 * browser refused, as `saveTax`.
 */
export function saveLineParts(
	parts: LineParts,
	saved: readonly (readonly [from: Line, to: Line])[],
	kept?: readonly Line[],
): boolean {
	const loaded = loadTax().record;
	// What's said about the lines the save replaced goes with them (CR332-3), once the whole list
	// kept is known: never from a blocked or unreadable list (CR330-2).
	let record = kept ? keepMatching(loaded, kept) : loaded;
	let any = record !== loaded;
	for (const [from, to] of saved) {
		const answer = parts.lines?.find((a) => keyMatches(a, from));
		if (answer) {
			record = withAnswer(
				record,
				to,
				answer.countsAs,
				answer.donation,
				answer.price,
			);
			any = true;
		}
		for (const year of YEARS) {
			const part = parts.years[year];
			const override = part?.overrides?.find((o) => keyMatches(o, from));
			if (override) {
				record = withOverride(record, year, to, override.amount);
				any = true;
			}
			const statement = part?.statementInterest?.find((s) =>
				keyMatches(s, from),
			);
			if (statement) {
				record = withStatement(record, year, to, statement.amount);
				any = true;
			}
		}
	}
	return any ? saveTax(record) : true;
}
