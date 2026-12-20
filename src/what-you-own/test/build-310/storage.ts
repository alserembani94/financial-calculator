// FROZEN, tests only (CR311-1): src/what-you-own/storage.ts as #310's build has it (53690f7), with this
// header and, in storage.ts, ./device-list in place of #/site/device-list. A test runs that
// build's own reader on this build's record. Never edit it to follow the live code.

// What the What you own page keeps on this device (spec #306, "Storage"; ADR-0002): its own record,
// `petawang-what-you-own`, beside Salary's, Commitments' and Tax relief's, in local storage only and
// never sent anywhere. The record's handling is the shared list's (src/site/device-list.ts): every
// item read back is checked on its own, an item this build can't read is kept as it is on a save,
// an id is never given twice, and a newer build's record is read-only here. Blocked or full storage
// keeps this tab's copy until the page is closed, or until another tab or Clear saved details
// changes the record: then what's kept wins (RE307-1).
//
// Kept light: Salary's "Clear saved details" imports `clearWhatYouOwn`.

import {
	cleanName,
	isMonth,
	isWhole,
	type ListLoaded,
	listRecord,
	thisMonth,
} from "./device-list";
import {
	ITEMS_MAX,
	type Item,
	isUnitsKind,
	isValueKind,
	VALUE_MAX,
	VALUE_MIN,
} from "./index";
import { isDecimal, productProblem, productSen, readDecimal } from "./units";

export const whatYouOwnStorageKey = "petawang-what-you-own";

/**
 * The record's shape, saved with it. A record with a larger one was saved by a newer build, and is
 * read-only here (CR307-3): a later build that changes what an item holds raises it.
 *
 * Still 1 with units × price (#310): it adds kinds, not fields to a kind #307 reads. #307's build
 * reads a unit trust, shares or gold item as one it can't read, and keeps it as it is on a save
 * (src/site/device-list.ts), so no item of these kinds is lost or rewritten by it; and no build
 * before this one ever saved these kinds in another shape (#307's picker had them disabled).
 */
export const WHAT_YOU_OWN_VERSION = 1;

/** What's saved, read back. With storage blocked, full or newer, `items` is this tab's copy. */
export type Loaded = ListLoaded<Item>;

/**
 * A saved item, if it passes every check; otherwise null. A bad name costs the name only; an "as
 * at" month that isn't a month, or is after this one, reads as this month, as Commitments reads a
 * line's month. A units item (#310) needs its units and price as decimal strings that read as the
 * form reads them (./units.ts), and their product within an item's value; they're kept as read.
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
		units,
		price,
	} = value as Record<string, unknown>;
	if (!isWhole(id) || id < 1) return null;
	const now = thisMonth();
	const base = {
		id,
		name: typeof name === "string" ? cleanName(name) : "",
		asAt: isMonth(asAt) && asAt <= now ? asAt : now,
	};
	if (isUnitsKind(kind)) {
		if (typeof units !== "string" || typeof price !== "string") return null;
		const u = readDecimal(units);
		const p = readDecimal(price);
		if (!isDecimal(u) || !isDecimal(p) || productProblem(productSen(u, p)))
			return null;
		return { ...base, kind, units: u.text, price: p.text };
	}
	if (
		!isValueKind(kind) ||
		!isWhole(amount) ||
		amount < VALUE_MIN ||
		amount > VALUE_MAX
	)
		return null;
	return { ...base, kind, value: amount };
}

const record = listRecord({
	key: whatYouOwnStorageKey,
	version: WHAT_YOU_OWN_VERSION,
	max: ITEMS_MAX,
	read: itemFrom,
});

/**
 * Items as kept, each checked on its own: one that fails is dropped, as is a second one with an id
 * already read. At most `ITEMS_MAX`, the first ones. A prefilled link's items read through it (#320).
 */
export const itemsFrom = record.itemsFrom;

/** Reads the saved items, each checked on its own. */
export const loadWhatYouOwn = record.load;

/** The largest id ever given to an item on this device, read or not; 0 for nothing kept. */
export const lastIdKept = record.lastIdKept;

/**
 * Saves the list, keeping what this build can't read, at most `ITEMS_MAX` in all. Returns false
 * when it isn't kept; this tab's copy still holds it until the page is closed, or until the record
 * changes elsewhere.
 */
export const saveWhatYouOwn = record.save;

/** Clears the saved list, and this tab's copy ("Clear saved details"). */
export const clearWhatYouOwn = record.clear;

/** The id for a new item: one more than the largest ever given or in the list. */
export const nextId = record.nextId;
