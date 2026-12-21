// What the What you own page keeps on this device (spec #306, "Storage"; ADR-0002): its own record,
// `petawang-what-you-own`, beside Salary's, Commitments' and Tax relief's, in local storage only and
// never sent anywhere. The record's handling is the shared list's (src/site/device-list.ts): every
// item read back is checked on its own, an item this build can't read is kept as it is on a save,
// an id is never given twice, and a newer build's record is read-only here. Blocked or full storage
// keeps this tab's copy until the page is closed, or until another tab or Clear saved details
// changes the record: then what's kept wins (RE307-1).
//
// Kept light: Salary's "Clear saved details" imports `clearWhatYouOwn`.

import { AGE_MAX, AGE_MIN } from "#/breakdown";
import type { SavingsNow } from "#/salary/storage";
import {
	cleanName,
	isMonth,
	isWhole,
	type ListLoaded,
	listRecord,
	thisMonth,
} from "#/site/device-list";
import {
	AKAUN55_MAX,
	EPF_ACCOUNT_MAX,
	type EpfAccounts,
	isPastDay,
	isVoluntaryRoute,
	VOLUNTARY_MAX,
} from "./epf";
import {
	type EpfItem,
	FD_RATE_MAX,
	FD_RATE_MIN,
	type FormKind,
	ITEMS_MAX,
	type Item,
	isEpfItem,
	isFormKind,
	isOwnRateKind,
	isPaidInKind,
	isShareKind,
	isTakenOutKind,
	isUnitsKind,
	type Kind,
	MATURITY_YEARS_AHEAD,
	ownRateMax,
	ownRateMin,
	RECORD_MAX,
	SHARE_FULL,
	SHARE_MIN,
	VALUE_MAX,
	VALUE_MIN,
	type ValueItem,
	valueMin,
	type YearAmount,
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
 *
 * 2 with EPF (#311, CR311-1). #307's and #310's builds read EPF as an item they can't read, and
 * would keep it as it is, but they keep 50 entries at most, on load and on save: with 50 other items
 * and EPF, their next save would drop one of them (EPF, or the 50th other item). At 2 they read the
 * record as a newer build's, and never write it (tested against #310's own reader, frozen in
 * ./test/build-310/). No released build reads 1, so this costs nobody anything; a rollback past
 * #311 leaves What you own read-only, with nothing lost.
 *
 * 3 with a property's or vehicle's share (#314). It adds a field to kinds #307 to #313 read: they'd
 * read a shared house as theirs whole, and their next save would write it back without its share,
 * so it would count whole from then on (src/site/device-list.ts: a field added to a kind raises the
 * version). At 3 they read the record as a newer build's and never write it. A version-2 record
 * reads here as it is: no item in it has a share, so each counts whole, as it did. The link to a
 * loan isn't here: it's kept on the loan, in Commitments' record (decision #282, 5).
 *
 * 4 with keeping it current (#315): a fixed deposit's rate, the month it was placed and the month
 * it matures, and "paid in so far" (SSPN, PRS, EPF) and "taken out so far" (SSPN), each with its
 * year. They're fields on kinds #307 to #314 read: those builds rebuild each item field by field,
 * so their next save would write a deposit back without its rate and months, and SSPN, PRS and EPF
 * without the year's amounts. At 4 they read the record as a newer build's and never write it. A
 * version-3 record reads here as it is: no item in it has these fields.
 *
 * 5 with projections (#316): the person's own rate on an item, and ASNB's Class B answer. They're
 * fields on kinds #307 to #315 read, and those builds rebuild each item field by field, so their
 * next save would drop a rate and the Class B answer, and the projection would quietly go back to
 * the published record (or, for a market item, to none). At 5 they read the record as a newer
 * build's and never write it. A version-4 record reads here as it is: no item in it has these.
 *
 * Still 5 with prefilled links (#320): a unit trust, shares or gold from a link is one value, with
 * no units or price (a link carries the value only, #283). That's a shape, not a field added to one
 * #310 to #319 read: they read such an item as one they can't read, and keep it as it is on a save
 * (src/site/device-list.ts), so nothing is lost or rewritten by them.
 */
export const WHAT_YOU_OWN_VERSION = 5;

/** What's saved, read back. With storage blocked, full or newer, `items` is this tab's copy. */
export type Loaded = ListLoaded<Item>;

/** A whole number of sen from 0.00 to `max`. */
const isSen = (value: unknown, max: number): value is number =>
	isWhole(value) && value >= 0 && value <= max;

/**
 * EPF's accounts, if each is 0.00 to RM 5,000,000.00 (Akaun 55 to `AKAUN55_MAX`) and they're one
 * age's set; otherwise null.
 */
function accountsFrom(value: unknown): EpfAccounts | null {
	if (value === null || typeof value !== "object" || Array.isArray(value))
		return null;
	const { persaraan, sejahtera, fleksibel, akaun55, emas } = value as Record<
		string,
		unknown
	>;
	const ok = (each: unknown) => isSen(each, EPF_ACCOUNT_MAX);
	if (ok(persaraan) && ok(sejahtera) && ok(fleksibel) && akaun55 === undefined)
		return { persaraan, sejahtera, fleksibel };
	if (isSen(akaun55, AKAUN55_MAX) && ok(emas) && persaraan === undefined)
		return { akaun55, emas };
	return null;
}

/**
 * The EPF item (#311), if its accounts read; each other part that fails its check is dropped on
 * its own (a bad voluntary amount or route both, since one means nothing without the other), and
 * a bad day reads as the first of its "as at" month.
 */
function epfFrom(
	base: { id: number; asAt: string },
	record: Record<string, unknown>,
): EpfItem | null {
	const accounts = accountsFrom(record.epf);
	if (accounts === null) return null;
	const { enteredOn, monthly, route, invest, age, combined, salaryCopy } =
		record;
	const now = thisMonth();
	const investValue =
		invest !== null && typeof invest === "object" && !Array.isArray(invest)
			? (invest as Record<string, unknown>)
			: null;
	return {
		...base,
		kind: "epf",
		name: "",
		epf: accounts,
		enteredOn: isPastDay(enteredOn) ? enteredOn : `${base.asAt}-01`,
		...(isWhole(monthly) &&
			monthly >= 1 &&
			monthly <= VOLUNTARY_MAX &&
			isVoluntaryRoute(route) && { monthly, route }),
		...(investValue &&
			isWhole(investValue.value) &&
			investValue.value >= VALUE_MIN &&
			investValue.value <= VALUE_MAX && {
				invest: {
					value: investValue.value,
					asAt:
						isMonth(investValue.asAt) && investValue.asAt <= now
							? investValue.asAt
							: now,
				},
			}),
		...(isWhole(age) && age >= AGE_MIN && age <= AGE_MAX && { age }),
		...(combined === true && isFrom55Accounts(accounts) && { combined }),
		...(isSavingsNow(salaryCopy) && { salaryCopy }),
		...paidFrom(record.paidThisYear, "paidThisYear", now),
		...projectionFrom("epf", record),
	};
}

/**
 * A year's amount as kept (#315), under `field`, if it reads: a whole year no later than this one's
 * and whole sen from 0.00 to `VALUE_MAX`. One that doesn't is dropped on its own.
 */
function paidFrom<F extends "paidThisYear" | "takenOutThisYear">(
	value: unknown,
	field: F,
	now: string,
): Partial<Record<F, YearAmount>> {
	if (value === null || typeof value !== "object" || Array.isArray(value))
		return {};
	const { year, amount } = value as Record<string, unknown>;
	if (
		!isWhole(year) ||
		year < YEAR_MIN ||
		year > Number(now.slice(0, 4)) ||
		!isSen(amount, VALUE_MAX)
	)
		return {};
	return { [field]: { year, amount } } as Partial<Record<F, YearAmount>>;
}

/** The earliest year an amount paid in is kept for: before it, only a hand edit gets there. */
const YEAR_MIN = 2000;

/**
 * A fixed deposit's rate, and the months it was placed and matures (#315), those that read, each
 * dropped on its own when it doesn't: a rate from 0.00% to 15.00%; a placed month no later than
 * this one; a maturity no more than `MATURITY_YEARS_AHEAD` years ahead, and after the placed month
 * when that's kept.
 */
function depositFrom(
	record: Record<string, unknown>,
	now: string,
): Pick<ValueItem, "rate" | "placed" | "maturity"> {
	const { rate, placed, maturity } = record;
	const placedKept = isMonth(placed) && placed <= now ? placed : undefined;
	const lastYear = Number(now.slice(0, 4)) + MATURITY_YEARS_AHEAD;
	const maturityKept =
		isMonth(maturity) &&
		Number(maturity.slice(0, 4)) <= lastYear &&
		(placedKept === undefined || maturity > placedKept)
			? maturity
			: undefined;
	return {
		...(isWhole(rate) &&
			rate >= FD_RATE_MIN &&
			rate <= FD_RATE_MAX && { rate }),
		...(placedKept !== undefined && { placed: placedKept }),
		...(maturityKept !== undefined && { maturity: maturityKept }),
	};
}

/**
 * A value item's fields for keeping it current (#315), by its kind: a fixed deposit's rate and
 * months, SSPN's and PRS's amount paid in this year, and SSPN's taken out.
 */
const currentFrom = (
	kind: FormKind,
	record: Record<string, unknown>,
	now: string,
): Partial<ValueItem> => ({
	...(kind === "fd" && depositFrom(record, now)),
	...(isPaidInKind(kind) && paidFrom(record.paidThisYear, "paidThisYear", now)),
	...(isTakenOutKind(kind) &&
		paidFrom(record.takenOutThisYear, "takenOutThisYear", now)),
});

/**
 * An item's own rate and ASNB's Class B answer (#316), those that read, each dropped on its own when
 * it doesn't: a rate within the kind's bounds (`ownRateMin` to `ownRateMax`), on a kind that takes
 * one; Class B only on ASNB, and only `true`.
 */
function projectionFrom(
	kind: Kind,
	record: Record<string, unknown>,
): { ownRate?: number; classB?: true } {
	const { ownRate, classB } = record;
	return {
		...(isOwnRateKind(kind) &&
			isInteger(ownRate) &&
			ownRate >= ownRateMin(kind) &&
			ownRate <= ownRateMax(kind) && { ownRate }),
		...(kind === "asnb" && classB === true && { classB }),
	};
}

/** A whole number, below zero too (a market item's rate). */
const isInteger = (value: unknown): value is number =>
	typeof value === "number" && Number.isSafeInteger(value);

/**
 * Whether a value is Your map's figure as Salary's record keeps it (`SavingsNow`): whole sen from
 * 0.00, its age band, and a real day no later than today. Salary's own reader checks the most too;
 * one it wouldn't read never matches what it holds, so it's carried in again, as it should be.
 */
function isSavingsNow(value: unknown): value is SavingsNow {
	if (value === null || typeof value !== "object" || Array.isArray(value))
		return false;
	const { amount, band, enteredOn } = value as Record<string, unknown>;
	return (
		isSen(amount, Number.MAX_SAFE_INTEGER) &&
		(band === "under-55" || band === "55-to-59") &&
		isPastDay(enteredOn)
	);
}

const isFrom55Accounts = (accounts: EpfAccounts) => "akaun55" in accounts;

/**
 * A saved item, if it passes every check; otherwise null. A bad name costs the name only; an "as
 * at" month that isn't a month, or is after this one, reads as this month, as Commitments reads a
 * line's month. A property or vehicle may have a share (#314); none is all of it. A fixed deposit's
 * rate and months, and the year's amounts paid in and taken out, are each dropped on their own when
 * they don't read (#315). A units item (#310) needs its units and price as decimal strings that
 * read as the form reads them (./units.ts), and their product within an item's value; they're kept
 * as read.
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
		share,
	} = value as Record<string, unknown>;
	if (!isWhole(id) || id < 1) return null;
	const now = thisMonth();
	const base = {
		id,
		name: typeof name === "string" ? cleanName(name) : "",
		asAt: isMonth(asAt) && asAt <= now ? asAt : now,
	};
	if (kind === "epf") return epfFrom(base, value as Record<string, unknown>);
	// A unit trust, shares or gold as one value is a prefilled link's (#320): read as a value item.
	if (isUnitsKind(kind) && amount === undefined) {
		if (typeof units !== "string" || typeof price !== "string") return null;
		const u = readDecimal(units);
		const p = readDecimal(price);
		if (!isDecimal(u) || !isDecimal(p) || productProblem(productSen(u, p)))
			return null;
		return {
			...base,
			kind,
			units: u.text,
			price: p.text,
			...projectionFrom(kind, value as Record<string, unknown>),
		};
	}
	if (
		!isFormKind(kind) ||
		!isWhole(amount) ||
		amount < valueMin(kind) ||
		amount > VALUE_MAX
	)
		return null;
	const current = {
		...currentFrom(kind, value as Record<string, unknown>, now),
		...projectionFrom(kind, value as Record<string, unknown>),
	};
	// A property's or vehicle's share (#314): a bad one costs the item, since counting a shared house
	// whole would overstate what's owned; 100% is all of it, as no share.
	if (share !== undefined && share !== SHARE_FULL) {
		if (
			!isShareKind(kind) ||
			!isWhole(share) ||
			share < SHARE_MIN ||
			share > SHARE_FULL
		)
			return null;
		return { ...base, kind, value: amount, share, ...current };
	}
	return { ...base, kind, value: amount, ...current };
}

const record = listRecord({
	key: whatYouOwnStorageKey,
	version: WHAT_YOU_OWN_VERSION,
	max: RECORD_MAX,
	read: itemFrom,
});

/**
 * The items with one EPF item at most, the first, and `ITEMS_MAX` others at most, the first: a
 * second EPF item, or a 51st other (only a hand edit makes either), is dropped.
 */
function oneEpf(items: Item[]): Item[] {
	const first = items.find(isEpfItem);
	let others = 0;
	return items.filter((item) =>
		isEpfItem(item) ? item === first : ++others <= ITEMS_MAX,
	);
}

/**
 * Items as kept, each checked on its own: one that fails is dropped, as is a second one with an id
 * already read, and a second EPF item. At most `RECORD_MAX`, the first ones. A prefilled link's
 * items read through it (#320).
 */
export const itemsFrom = (values: readonly unknown[]) =>
	oneEpf(record.itemsFrom(values));

/**
 * Reads the saved items, each checked on its own. A second EPF item doesn't show, and the next
 * save leaves it out.
 */
export function loadWhatYouOwn(): Loaded {
	const loaded = record.load();
	return { ...loaded, items: oneEpf(loaded.items) };
}

/**
 * Whether the list holds the most it keeps, counting kept items this build can't read. EPF isn't
 * counted: it's always listed (#311). Commitments asks too, before it offers to add a property or
 * vehicle (#314, QA314-4).
 */
export const isFull = ({ items, unread = 0 }: Loaded) =>
	items.filter((item) => !isEpfItem(item)).length + unread >= ITEMS_MAX;

/** The EPF item, if there's one. */
export const epfItemIn = (items: readonly Item[]): EpfItem | undefined =>
	items.find(isEpfItem);

/** The largest id ever given to an item on this device, read or not; 0 for nothing kept. */
export const lastIdKept = record.lastIdKept;

/**
 * Saves the list, keeping what this build can't read, at most `RECORD_MAX` in all. Returns false
 * when it isn't kept; this tab's copy still holds it until the page is closed, or until the record
 * changes elsewhere.
 */
export const saveWhatYouOwn = record.save;

/** Clears the saved list, and this tab's copy ("Clear saved details"). */
export function clearWhatYouOwn(): void {
	record.clear();
}

/** The id for a new item: one more than the largest ever given or in the list. */
export const nextId = record.nextId;
