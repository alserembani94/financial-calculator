// What the What you own page keeps on this device (spec #306, "Storage"; ADR-0002): its own record,
// `petawang-what-you-own`, beside Salary's, Commitments' and Tax relief's, in local storage only and
// never sent anywhere. It follows Commitments' storage: everything read back is checked, since
// storage can hold anything (an older or newer shape, a hand edit, another site's script on a
// shared origin), and an item that fails its check is dropped on its own, so one bad item doesn't
// cost the rest. Blocked or full storage keeps this tab's copy until the page is closed.
//
// Kept light: Salary's "Clear saved details" imports `clearWhatYouOwn`.

import { cleanName, thisMonth } from "#/commitments/storage";
import {
	ITEMS_MAX,
	type Item,
	isMonth,
	isValueKind,
	VALUE_MAX,
	VALUE_MIN,
} from "./index";

export const whatYouOwnStorageKey = "petawang-what-you-own";

/** The record's shape, saved with it, so a later shape (EPF by account, #311) can tell it apart. */
export const WHAT_YOU_OWN_VERSION = 1;

/** What's saved, read back. With storage blocked or full, `items` is this tab's copy. */
export interface Loaded {
	items: Item[];
	/**
	 * The list isn't kept: the browser refuses to keep anything, or refused the last save (storage
	 * full), so what shows is this tab's copy and lasts only while the page is open.
	 */
	blocked: boolean;
	/**
	 * The record was there but couldn't be read whole: it isn't JSON, isn't a record, or holds an
	 * item this build can't read. What shows is what could be read. Absent when all of it was.
	 */
	unreadable?: true;
}

/** This tab's copy of the last record the browser refused to save; null once a save succeeds. */
let session: { items: Item[]; lastId?: number } | null = null;

const isWhole = (value: unknown): value is number =>
	typeof value === "number" && Number.isSafeInteger(value);

/**
 * A saved item, if it passes every check; otherwise null. A bad name costs the name only; an "as
 * at" month that isn't a month, or is after this one, reads as this month, as Commitments reads a
 * line's month.
 */
function itemFrom(value: unknown): Item | null {
	if (value === null || typeof value !== "object" || Array.isArray(value))
		return null;
	const {
		id,
		kind,
		name,
		asAt,
		value: amount,
	} = value as Record<string, unknown>;
	if (
		!isWhole(id) ||
		id < 1 ||
		!isValueKind(kind) ||
		!isWhole(amount) ||
		amount < VALUE_MIN ||
		amount > VALUE_MAX
	)
		return null;
	const now = thisMonth();
	return {
		id,
		kind,
		name: typeof name === "string" ? cleanName(name) : "",
		asAt: isMonth(asAt) && asAt <= now ? asAt : now,
		value: amount,
	};
}

/**
 * Items as kept, each checked on its own: one that fails is dropped, as is a second one with an id
 * already read. At most `ITEMS_MAX`, the first ones.
 */
export function itemsFrom(values: readonly unknown[]): Item[] {
	const items: Item[] = [];
	for (const value of values) {
		const item = itemFrom(value);
		if (item && !items.some(({ id }) => id === item.id)) items.push(item);
		if (items.length === ITEMS_MAX) break;
	}
	return items;
}

/** Whether this browser lets the page keep anything. */
function storageWorks(): boolean {
	try {
		const probe = `${whatYouOwnStorageKey}-probe`;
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
		return JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null");
	} catch {
		return undefined;
	}
}

/** Reads the saved items, each checked on its own. */
export function loadWhatYouOwn(): Loaded {
	// Blocked, or storage works but refused the last save: what shows isn't what's kept.
	if (!storageWorks() || session)
		return { items: session?.items ?? [], blocked: true };
	const raw = storedRaw();
	if (raw === undefined) return { items: [], blocked: false, unreadable: true };
	if (raw === null) return { items: [], blocked: false };
	const items =
		typeof raw === "object" && !Array.isArray(raw)
			? (raw as Record<string, unknown>).items
			: undefined;
	if (!Array.isArray(items))
		return { items: [], blocked: false, unreadable: true };
	const read = itemsFrom(items);
	// An item that didn't read back (and wasn't past the most kept) is one this build can't read.
	const partial = read.length < Math.min(items.length, ITEMS_MAX);
	return {
		items: read,
		blocked: false,
		...(partial ? { unreadable: true } : {}),
	};
}

/** The largest id in a list, or 0 for none. */
const largestId = (items: readonly { id: number }[]) =>
	items.reduce((largest, { id }) => Math.max(largest, id), 0);

/**
 * The largest id ever given to an item on this device: the record's `lastId`, or its largest
 * item's. A removed item's id is never given again, so a link to it from elsewhere (a loan's, #314)
 * never passes to a new item. 0 for nothing kept.
 */
export function lastIdKept(): number {
	if (session) return session.lastId ?? largestId(session.items);
	const raw = storedRaw();
	if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return 0;
	const { lastId, items } = raw as Record<string, unknown>;
	const kept = isWhole(lastId) && lastId > 0 ? lastId : 0;
	const read = Array.isArray(items) ? largestId(itemsFrom(items)) : 0;
	return Math.max(kept, read);
}

/**
 * Saves the list, quietly, at most `ITEMS_MAX` items. Returns false when the browser refused; this
 * tab's copy still holds it until the page is closed.
 */
export function saveWhatYouOwn(items: readonly Item[]): boolean {
	const list = items.slice(0, ITEMS_MAX);
	const lastId = Math.max(lastIdKept(), largestId(list));
	const kept = {
		version: WHAT_YOU_OWN_VERSION,
		items: list,
		...(lastId > largestId(list) && { lastId }),
	};
	try {
		localStorage.setItem(whatYouOwnStorageKey, JSON.stringify(kept));
		session = null;
		return true;
	} catch {
		session = { items: list, ...(kept.lastId && { lastId: kept.lastId }) };
		return false;
	}
}

/** Clears the saved list, and this tab's copy ("Clear saved details"). */
export function clearWhatYouOwn() {
	session = null;
	try {
		localStorage.removeItem(whatYouOwnStorageKey);
	} catch {
		// Nothing was kept.
	}
}

/** The id for a new item: one more than the largest ever given or in the list. */
export const nextId = (items: readonly Item[], lastId = lastIdKept()) =>
	Math.max(lastId, largestId(items)) + 1;
