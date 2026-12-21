// A list of items a page keeps on this device (ADR-0002), in local storage only and never sent
// anywhere: What you own's (#307) and Commitments' (#351), and the helpers the pages share (a name
// as kept, this month). Everything read back is checked, since storage can hold anything: an older
// or newer shape, a hand edit, another site's script on a shared origin. An item that fails its
// page's check is dropped from what shows on its own, so one bad item doesn't cost the rest.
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
//   version, so this build never writes such an item back without its field. A `version` must be
//   a whole number from 1 up to this build's to be read as this build's or older; any other one
//   (a string, a fraction, 0, a number past the safest) is one this build doesn't know, so the
//   record is read-only here too. A record with no `version` reads as this build's;
// - give an id past `ID_MAX`. An id or `lastId` above it (only a hand edit gets there) isn't read
//   as one: such an entry is dropped, and such a `lastId` ignored. If the next id would still pass
//   it, a new item takes the smallest id no entry holds, here or kept: unique, though it may be a
//   removed item's (RE307-2).
//
// This tab's copy, and other tabs (RE307-1): when a save isn't kept (storage full, or a newer
// build's record), this tab keeps its own copy of the list, and shows it, only while the record
// in storage is exactly as it was when that save was refused. Once the record changes in any way
// (another tab saved it, Clear saved details removed it, or all of storage was cleared) storage
// wins: this tab's copy, and what was added only in it, is dropped, and what's kept now is read.
// So a cleared list never comes back from a tab that couldn't save, and another tab's saved items
// are never lost to one. With storage blocked outright nothing can change under the copy, so it
// holds until the page is closed. The trade-off: an id given only in the dropped copy can be
// given again, since nothing kept or linked ever held it.
//
// Also kept, deliberately (RE307-4): an entry of a kind this build knows that fails its check
// (a value of 0, say) is carried forward as it is, unseen, and counts towards the most kept; only
// Clear saved details removes it. Only a hand edit makes one.

/** The longest name an item keeps: a nickname such as "Everyday car", not a description. */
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

/**
 * The largest id an item can have, 2^31 − 1: no one adds two billion items, and ids stay far from
 * where whole numbers stop being exact (RE307-2).
 */
export const ID_MAX = 2 ** 31 - 1;

/** Whether a value is an id: a whole number from 1 to `ID_MAX`. */
export const isId = (value: unknown): value is number =>
	isWhole(value) && value >= 1 && value <= ID_MAX;

/** A stored entry's id, if it looks like an item's: a whole number from 1 to `ID_MAX`. */
const idOf = (value: unknown): number | null =>
	isRecord(value) && isId(value.id) ? value.id : null;

/** What's saved, read back. With storage blocked, full or newer, `items` is this tab's copy. */
export interface ListLoaded<T> {
	items: T[];
	/**
	 * What's added isn't kept: the browser refuses to keep anything, refused the last save (storage
	 * full), or a newer build saved the record, so what shows lasts only while the page is open, and
	 * only until the record changes elsewhere.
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
	/** The record's field that holds the list; "items" when not given. */
	field?: string;
	/**
	 * The record is saved without its `version`, as Commitments' always was (#351), while that's 1.
	 * A later shape is saved with its own, 2 or more, and this build then leaves it alone.
	 */
	unversioned?: true;
}

/** One stored entry, in its place: an item this build reads, or one it keeps as it is. */
type Entry<T> = { id: number; item: T } | { id: number; raw: unknown };

/**
 * A page's list on this device: load, save, clear and the next id, as one record
 * `{ version, items, lastId? }` under `key`, with anything else a page keeps beside the list.
 */
export function listRecord<T extends { id: number }>({
	key,
	version,
	max,
	read,
	field = "items",
	unversioned,
}: ListRecordOptions<T>) {
	/**
	 * This tab's copy of the last record the browser refused, or that a newer build's record kept
	 * from being saved, and the record as storage held it then (`under`; undefined when storage
	 * can't be read). Null once a save succeeds, once cleared, and once the record in storage is no
	 * longer `under`: then it changed elsewhere, and what's kept wins (RE307-1).
	 */
	let session: {
		record: Record<string, unknown>;
		under: string | null | undefined;
	} | null = null;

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

	/** The record as stored: null for nothing kept, undefined when storage can't be read. */
	function storedText(): string | null | undefined {
		try {
			return localStorage.getItem(key);
		} catch {
			return undefined;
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

	/** This tab's copy, if it still stands: dropped once the record changed elsewhere (RE307-1). */
	function copy() {
		if (session && storedText() !== session.under) session = null;
		return session?.record ?? null;
	}

	/**
	 * Whether a record was saved by a build newer than this one, or one this build doesn't know:
	 * a `version` that isn't a whole number from 1 to this build's (RE307-3). No `version` is this
	 * build's.
	 */
	const isNewer = (raw: unknown) =>
		isRecord(raw) &&
		raw.version !== undefined &&
		!(isWhole(raw.version) && raw.version >= 1 && raw.version <= version);

	/** A record's entries, read: nothing for none, or for one that can't be read. */
	function loaded(raw: unknown): ListLoaded<T> {
		if (raw === null) return { items: [], blocked: false };
		const newer = isNewer(raw);
		const values = isRecord(raw) ? raw[field] : undefined;
		// Commitments' record without a list, only what's kept beside it, always read as an empty one.
		if (unversioned && isRecord(raw) && values === undefined && !newer)
			return { items: [], blocked: false };
		if (!Array.isArray(values))
			return { items: [], blocked: newer, unreadable: true };
		const entries = entriesFrom(values);
		const items: T[] = [];
		for (const entry of entries) if ("item" in entry) items.push(entry.item);
		const unread = entries.length - items.length;
		// An entry that didn't read back (and wasn't past the most kept) is one this build can't read.
		const partial = entries.length < Math.min(values.length, max) || unread > 0;
		return {
			items,
			blocked: newer,
			...(unread > 0 && { unread }),
			...((partial || newer) && { unreadable: true as const }),
		};
	}

	/** Reads the saved items, each checked on its own. */
	function load(): ListLoaded<T> {
		const mine = copy();
		if (mine) return { ...loaded(mine), blocked: true };
		if (!storageWorks()) return { items: [], blocked: true };
		return loaded(storedRaw());
	}

	/** The largest whole id from 1 in a record: in any stored entry, read or not, or its `lastId`. */
	function largestIn(raw: unknown): number {
		if (!isRecord(raw)) return 0;
		const { lastId, [field]: items } = raw;
		let largest = isId(lastId) ? lastId : 0;
		if (Array.isArray(items))
			for (const value of items) largest = Math.max(largest, idOf(value) ?? 0);
		return largest;
	}

	/**
	 * The largest id ever given to an item on this device: the record's `lastId`, or its largest
	 * entry's, read or not, and this tab's copy's. A removed item's id is never given again, so a
	 * link to it from elsewhere (a loan's, #314) never passes to a new item. 0 for nothing kept.
	 */
	const lastIdKept = () => Math.max(largestIn(copy()), largestIn(storedRaw()));

	/**
	 * Saves the list: this tab's items in their order, with each stored entry this build can't read
	 * kept as it is, in its place, at most `max` in all. Returns false when it isn't kept (storage
	 * blocked or full, or a newer build's record); this tab's copy still holds it until the page is
	 * closed, or until the record changes elsewhere. `beside`: what the page keeps beside the list.
	 */
	function save(
		items: readonly T[],
		beside: Record<string, unknown> = {},
	): boolean {
		const under = storedText();
		const raw = storedRaw();
		const stored =
			isRecord(raw) && Array.isArray(raw[field]) ? entriesFrom(raw[field]) : [];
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
		const lastId = Math.max(
			lastIdKept(),
			...items.map(({ id }) => id).filter(isId),
		);
		const largest = written.reduce<number>(
			(most, value) => Math.max(most, idOf(value) ?? 0),
			0,
		);
		const record = {
			...(!(unversioned && version === 1) && { version }),
			[field]: written,
			...beside,
			...(lastId > largest && { lastId }),
		};
		try {
			// A newer build's record is read-only here: kept as this tab's copy, as when full.
			if (isNewer(raw)) throw new Error("newer");
			localStorage.setItem(key, JSON.stringify(record));
			session = null;
			return true;
		} catch {
			session = { record, under };
			return false;
		}
	}

	/**
	 * The record as it stands, unchecked: this tab's copy while that holds, else what's kept. Null
	 * for nothing kept, or something that isn't a record.
	 */
	function current(): Record<string, unknown> | null {
		const raw = copy() ?? storedRaw();
		return isRecord(raw) ? raw : null;
	}

	/** Whether a list was ever saved and is still kept, even an empty one, or one that can't be read. */
	const isKept = () => copy() !== null || typeof storedText() === "string";

	/** Clears the saved list, and this tab's copy ("Clear saved details"). */
	function clear() {
		session = null;
		try {
			localStorage.removeItem(key);
		} catch {
			// Nothing was kept.
		}
	}

	/**
	 * The id for a new item: one more than the largest ever given or in the list. Past `ID_MAX`
	 * (only after a hand edit), the smallest id no item holds, in the list, kept or in this tab's
	 * copy (RE307-2).
	 */
	function nextId(items: readonly T[], lastId = lastIdKept()): number {
		const next = Math.max(lastId, ...items.map(({ id }) => id)) + 1;
		if (next <= ID_MAX) return next;
		const held = new Set<unknown>(items.map(({ id }) => id));
		for (const raw of [storedRaw(), copy()])
			if (isRecord(raw) && Array.isArray(raw[field]))
				for (const value of raw[field]) held.add(idOf(value));
		let id = 1;
		while (held.has(id)) id++;
		return id;
	}

	return {
		key,
		load,
		save,
		clear,
		current,
		isKept,
		lastIdKept,
		nextId,
		itemsFrom,
	};
}
