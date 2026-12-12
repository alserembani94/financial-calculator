// A list of items a page keeps on this device (ADR-0002), in local storage only and never sent
// anywhere: What you own's (#307), and the helpers Commitments shares with it (a name as kept, this
// month). Everything read back is checked, since storage can hold anything: an older or newer
// shape, a hand edit, another site's script on a shared origin. An item that fails its page's check
// is dropped from what shows on its own, so one bad item doesn't cost the rest.
//
// Kept light, with no React: Salary's "Clear saved details" reaches it through each page's storage.
//
// What a save never does (CR307-1, CR307-3, QA307-1):
// - lose an item this build can't read. A stored entry that looks like an item (a record with a
//   whole id from 1) but fails the page's check, such as a kind a later build added, is written
//   back unchanged, in its place, and counts towards the most kept;
// - give an id again: the next id is one more than the largest whole id ever kept, in an item this
//   build reads or not, or in `lastId` once the item with it is gone;
// - write over a record a newer build saved (a larger `version`): this tab can't know what that
//   build's items hold, so the record is read-only here and what's added stays for this tab, as
//   when storage is full. A later build that adds a field to a kind this build reads raises the
//   version, so this build never writes such an item back without its field.
//
// Commitments keeps its own storage (src/commitments/storage.ts) for now: its record holds the
// guarantor answer beside the list, and Tax relief acts on its `unreadable` (CR330-2).

/** The longest name an item keeps: a nickname such as "Myvi", not a description. */
export const NAME_MAX = 40;

/** A name as kept: trimmed, then at most `NAME_MAX` characters, with no space left at the end. */
export const cleanName = (name: string) =>
	name.trim().slice(0, NAME_MAX).trimEnd();

/** This month as "2026-12", in the device's time zone. */
export function thisMonth(now = new Date()): string {
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Whether a value is a month as saved, "2026-12". */
export const isMonth = (value: unknown): value is string =>
	typeof value === "string" && MONTH.test(value);

export const isWhole = (value: unknown): value is number =>
	typeof value === "number" && Number.isSafeInteger(value);

/** A record, as storage gives it back: an object that isn't an array. */
const isRecord = (value: unknown): value is Record<string, unknown> =>
	value !== null && typeof value === "object" && !Array.isArray(value);

/** A stored entry's id, if it looks like an item's: a whole number from 1. */
const idOf = (value: unknown): number | null =>
	isRecord(value) && isWhole(value.id) && value.id >= 1 ? value.id : null;

/** What's saved, read back. With storage blocked, full or newer, `items` is this tab's copy. */
export interface ListLoaded<T> {
	items: T[];
	/**
	 * What's added isn't kept: the browser refuses to keep anything, refused the last save (storage
	 * full), or a newer build saved the record, so what shows lasts only while the page is open.
	 */
	blocked: boolean;
	/**
	 * How many stored items this build can't read: they don't show, a save keeps them as they are,
	 * and they count towards the most kept. Absent for none.
	 */
	unread?: number;
	/**
	 * The record was there but couldn't be read whole: it isn't JSON, isn't a record, holds an item
	 * this build can't read, or a newer build saved it. Absent when all of it was read.
	 */
	unreadable?: true;
}

/** A list's record: its page's storage key, version, most items, and its check of one item. */
export interface ListRecordOptions<T extends { id: number }> {
	key: string;
	/** The record's shape, saved with it; a larger one was saved by a newer build. */
	version: number;
	max: number;
	/** A stored item, if it passes every check; otherwise null. */
	read: (value: unknown) => T | null;
}

/** One stored entry, in its place: an item this build reads, or one it keeps as it is. */
type Entry<T> = { id: number; item: T } | { id: number; raw: unknown };

/**
 * A page's list on this device: load, save, clear and the next id, as one record
 * `{ version, items, lastId? }` under `key`.
 */
export function listRecord<T extends { id: number }>({
	key,
	version,
	max,
	read,
}: ListRecordOptions<T>) {
	/**
	 * This tab's copy of the last record the browser refused, or that a newer build's record kept
	 * from being saved: the list holds until the page is closed. Null once a save succeeds.
	 */
	let session: { version: number; items: unknown[]; lastId?: number } | null =
		null;

	/**
	 * Stored entries in their order, each checked on its own: an item that reads, or one that looks
	 * like an item but doesn't (kept as it is); anything else, and a second entry with an id already
	 * read, is dropped. At most `max`, the first ones.
	 */
	function entriesFrom(values: readonly unknown[]): Entry<T>[] {
		const entries: Entry<T>[] = [];
		for (const value of values) {
			if (entries.length === max) break;
			const id = idOf(value);
			if (id === null || entries.some((entry) => entry.id === id)) continue;
			const item = read(value);
			entries.push(item ? { id, item } : { id, raw: value });
		}
		return entries;
	}

	/** Items as kept, each checked on its own; at most `max`, the first ones. */
	function itemsFrom(values: readonly unknown[]): T[] {
		const items: T[] = [];
		for (const entry of entriesFrom(values))
			if ("item" in entry) items.push(entry.item);
		return items;
	}

	/** Whether this browser lets the page keep anything. */
	function storageWorks(): boolean {
		try {
			const probe = `${key}-probe`;
			localStorage.setItem(probe, "1");
			localStorage.removeItem(probe);
			return true;
		} catch {
			return false;
		}
	}

	/** What's kept, parsed: null for nothing kept, undefined for something that isn't JSON. */
	function storedRaw(): unknown {
		try {
			return JSON.parse(localStorage.getItem(key) ?? "null");
		} catch {
			return undefined;
		}
	}

	/** Whether a record was saved by a build newer than this one. */
	const isNewer = (raw: unknown) =>
		isRecord(raw) && isWhole(raw.version) && raw.version > version;

	/** A record's entries, read: nothing for none, or for one that can't be read. */
	function loaded(raw: unknown): ListLoaded<T> {
		if (raw === null) return { items: [], blocked: false };
		const values = isRecord(raw) ? raw.items : undefined;
		if (!Array.isArray(values))
			return { items: [], blocked: false, unreadable: true };
		const entries = entriesFrom(values);
		const items: T[] = [];
		for (const entry of entries) if ("item" in entry) items.push(entry.item);
		const unread = entries.length - items.length;
		// An entry that didn't read back (and wasn't past the most kept) is one this build can't read.
		const partial = entries.length < Math.min(values.length, max) || unread > 0;
		const newer = isNewer(raw);
		return {
			items,
			blocked: newer,
			...(unread > 0 && { unread }),
			...((partial || newer) && { unreadable: true as const }),
		};
	}

	/** Reads the saved items, each checked on its own. */
	function load(): ListLoaded<T> {
		if (session) return { ...loaded(session), blocked: true };
		if (!storageWorks()) return { items: [], blocked: true };
		return loaded(storedRaw());
	}

	/** The largest whole id from 1 in a record: in any stored entry, read or not, or its `lastId`. */
	function largestIn(raw: unknown): number {
		if (!isRecord(raw)) return 0;
		const { lastId, items } = raw;
		let largest = isWhole(lastId) && lastId > 0 ? lastId : 0;
		if (Array.isArray(items))
			for (const value of items) largest = Math.max(largest, idOf(value) ?? 0);
		return largest;
	}

	/**
	 * The largest id ever given to an item on this device: the record's `lastId`, or its largest
	 * entry's, read or not, and this tab's copy's. A removed item's id is never given again, so a
	 * link to it from elsewhere (a loan's, #314) never passes to a new item. 0 for nothing kept.
	 */
	const lastIdKept = () => Math.max(largestIn(session), largestIn(storedRaw()));

	/**
	 * Saves the list: this tab's items in their order, with each stored entry this build can't read
	 * kept as it is, in its place, at most `max` in all. Returns false when it isn't kept (storage
	 * blocked or full, or a newer build's record); this tab's copy still holds it until the page is
	 * closed.
	 */
	function save(items: readonly T[]): boolean {
		const raw = storedRaw();
		const stored =
			isRecord(raw) && Array.isArray(raw.items) ? entriesFrom(raw.items) : [];
		const ids = new Set(items.map(({ id }) => id));
		const kept = stored.filter((entry) => "raw" in entry && !ids.has(entry.id));
		const pending = items.slice(0, Math.max(0, max - kept.length));
		const written: unknown[] = [];
		for (const entry of stored) {
			if ("raw" in entry) {
				if (!ids.has(entry.id)) written.push(entry.raw);
				continue;
			}
			// This tab's items up to and including the stored one, in this tab's order.
			const at = pending.findIndex(({ id }) => id === entry.id);
			if (at >= 0) written.push(...pending.splice(0, at + 1));
		}
		written.push(...pending);
		const lastId = Math.max(lastIdKept(), ...items.map(({ id }) => id));
		const largest = written.reduce<number>(
			(most, value) => Math.max(most, idOf(value) ?? 0),
			0,
		);
		const record = {
			version,
			items: written,
			...(lastId > largest && { lastId }),
		};
		try {
			// A newer build's record is read-only here: kept as this tab's copy, as when full.
			if (isNewer(raw)) throw new Error("newer");
			localStorage.setItem(key, JSON.stringify(record));
			session = null;
			return true;
		} catch {
			session = record;
			return false;
		}
	}

	/** Clears the saved list, and this tab's copy ("Clear saved details"). */
	function clear() {
		session = null;
		try {
			localStorage.removeItem(key);
		} catch {
			// Nothing was kept.
		}
	}

	/** The id for a new item: one more than the largest ever given or in the list. */
	const nextId = (items: readonly T[], lastId = lastIdKept()) =>
		Math.max(lastId, ...items.map(({ id }) => id)) + 1;

	return { key, load, save, clear, lastIdKept, nextId, itemsFrom };
}
