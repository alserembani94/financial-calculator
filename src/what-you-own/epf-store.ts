// EPF retirement savings now, shared by What you own and Your map (spec #306 stories 28 to 30,
// #279's resolution 2, #311). One stored value: What you own's EPF item (./storage.ts), whose Akaun
// Persaraan (from 55, Akaun 55 and Akaun Emas together) is Your map's figure. Both pages read it
// and write it here, so an edit on either shows on the other, in this tab and, through the storage
// event, in any other.
//
// Salary's record keeps a copy (CR311-2, QA311-1). Your map used to keep its figure there
// (`savingsNow`, #89), and main's build, rolled back to or still open in an older tab, reads it
// only there. So the figure is written through to `savingsNow` whenever it changes, from either
// page: Akaun Persaraan under 55, Akaun 55 and Akaun Emas together from 55, with the band for
// Salary's age and the day the accounts were entered, exactly what Your map shows. A figure past
// what Salary's record takes (RM 5,000,000.00; only Akaun 55 moved at 55 gets there) is written as
// none. Salary's record has no figure without an age, so nothing is written there without one. An
// age changed on Salary is written through the next time either page reads the figure.
//
// The EPF item keeps what it last wrote to, or carried in from, Salary's record (`salaryCopy`).
// When Salary's record holds anything else, something other than these pages saved it since: an
// older build's Your map, or a prefilled link's Save. The newest wins, as before #311: that figure
// is carried into the EPF item (under 55 into Akaun Persaraan, the other accounts kept; from 55
// into Akaun 55, Akaun Emas at 0.00, with a note until the form is saved). An older build's emptied
// field (no figure where these pages wrote one) empties Your map's figure, as Your map's own empty
// field does. So the first read after #311 carries Salary's figure in once, and it's never carried
// in again over what's been typed since: from then on Salary's record holds what the item last
// wrote.
//
// The order of writes keeps a crash between them harmless (CR311-3). A change saves the EPF item
// first with its old `salaryCopy`, then Salary's record, then the item's `salaryCopy`. Stopped after
// the first, Salary's record still matches the old copy, so the next read writes the new figure
// through; stopped after the second, Salary's record holds the new figure, which the next read
// carries in (the same figure) and records. Salary's record refusing the write (storage full) leaves
// `salaryCopy` as what it still holds, so nothing old is carried in over the change later.
//
// "Clear saved details" removes both records (src/salary/storage.ts). Main's Clear removes only
// Salary's: the next save of Salary's details, there or here, has no figure, which reads as the
// field emptied in an older build.

import type { Sen } from "#/design-system";
import { SAVINGS_NOW_MAX } from "#/projection";
import { shownDetails } from "#/salary/shown";
import {
	type Saved,
	type SavingsNow,
	saveMapParts,
	savingsBandAt,
} from "#/salary/storage";
import {
	accountsAt,
	type EpfAccounts,
	epfTotal,
	isFrom55,
	retirementSavings,
	thisDay,
} from "./epf";
import type { EpfItem, Item } from "./index";
import {
	epfItemIn,
	type Loaded,
	loadWhatYouOwn,
	nextId,
	saveWhatYouOwn,
	whatYouOwnStorageKey,
} from "./storage";

/**
 * The age saved with Salary's details, if it's there and valid. Saved, never a link's unsaved one:
 * What you own keeps what's saved.
 */
export const savedAge = (): number | null => {
	const { saved } = shownDetails();
	return saved.kind === "empty" ? null : (saved.saved?.age ?? null);
};

/**
 * Salary's record as kept, or with storage blocked this tab's copy of it. Null with nothing saved,
 * and while this tab shows its copy of a save the browser refused (storage full): what's kept then
 * is older than what shows, so nothing is carried either way until a save is kept again.
 */
function salaryRecord(): Saved | null {
	const loaded = shownDetails().saved;
	return loaded.kind === "saved" || loaded.kind === "blocked"
		? loaded.saved
		: null;
}

/** Two figures alike, as Salary's record keeps them; none and absent are alike. */
function sameFigure(
	a: SavingsNow | null | undefined,
	b: SavingsNow | null | undefined,
): boolean {
	if (!a || !b) return !a && !b;
	return (
		a.amount === b.amount && a.band === b.band && a.enteredOn === b.enteredOn
	);
}

/** The item with what Salary's record holds recorded on it. */
function withCopy(item: EpfItem, copy: SavingsNow | null): EpfItem {
	const { salaryCopy: _, ...rest } = item;
	return copy ? { ...rest, salaryCopy: copy } : rest;
}

/** The items with the EPF item `was` swapped for `next`, added, or taken out (`next` undefined). */
function swapped(
	items: readonly Item[],
	was: EpfItem | undefined,
	next: EpfItem | undefined,
): Item[] {
	if (!was) return next ? [...items, next] : [...items];
	return next
		? items.map((each) => (each === was ? next : each))
		: items.filter((each) => each !== was);
}

/** The EPF item with a figure from Salary's record carried in. */
function withLegacy(
	item: EpfItem | undefined,
	legacy: SavingsNow,
	id: number,
): EpfItem {
	const from55 = legacy.band === "55-to-59";
	const kept = item?.epf;
	const epf: EpfAccounts = from55
		? { akaun55: legacy.amount, emas: 0 }
		: {
				persaraan: legacy.amount,
				sejahtera: kept && !isFrom55(kept) ? kept.sejahtera : 0,
				fleksibel: kept && !isFrom55(kept) ? kept.fleksibel : 0,
			};
	const { combined: _, ...rest } = item ?? {
		id,
		kind: "epf" as const,
		name: "",
	};
	return {
		...rest,
		asAt: legacy.enteredOn.slice(0, 7),
		epf,
		enteredOn: legacy.enteredOn,
		...(from55 && { combined: true as const }),
	};
}

/** Whether the item holds anything besides Your map's figure, as an age shows its accounts. */
const holdsMore = (item: EpfItem, accounts: EpfAccounts) =>
	epfTotal(accounts) !== retirementSavings(accounts) ||
	item.monthly !== undefined ||
	item.invest !== undefined ||
	item.paidThisYear !== undefined;

/**
 * The EPF item with Your map's figure emptied: gone when it held nothing else, else with that
 * figure at 0.00, entered today, since EPF is never taken off What you own (story 34).
 */
function withoutFigure(
	item: EpfItem | undefined,
	age: number | null,
): EpfItem | undefined {
	if (!item) return undefined;
	const shown = accountsAt(item.epf, age).accounts;
	if (!holdsMore(item, shown)) return undefined;
	const { combined: _, ...rest } = item;
	const enteredOn = thisDay();
	return {
		...rest,
		asAt: enteredOn.slice(0, 7),
		epf: isFrom55(shown) ? { akaun55: 0, emas: 0 } : { ...shown, persaraan: 0 },
		enteredOn,
	};
}

/**
 * Your map's figure from the EPF item for an age, as Salary's record keeps it; none without an
 * item, or past what that record takes.
 */
function figureAt(item: EpfItem | undefined, age: number): SavingsNow | null {
	if (!item) return null;
	const { accounts } = accountsAt(item.epf, age, item.combined);
	const amount = retirementSavings(accounts);
	return amount <= SAVINGS_NOW_MAX
		? { amount, band: savingsBandAt(age), enteredOn: item.enteredOn }
		: null;
}

/**
 * Writes Your map's figure through to Salary's record, if it isn't there already, then records on
 * the EPF item what that record holds now. Needs Salary's age: without one, nothing is written.
 */
function writeThrough(salary: Saved, items: readonly Item[]): void {
	if (salary.age === null) return;
	const item = epfItemIn(items);
	const figure = figureAt(item, salary.age);
	let held = salary.savingsNow;
	if (!sameFigure(figure, held) && saveMapParts({ savingsNow: figure }))
		held = figure;
	if (item && !sameFigure(item.salaryCopy, held))
		saveWhatYouOwn(swapped(items, item, withCopy(item, held)));
}

/**
 * Brings What you own's EPF item and Salary's copy of Your map's figure into step: carries in a
 * figure saved there since these pages last wrote it (the newest wins), then writes the item's
 * figure through. Safe to call often: once in step, it writes nothing.
 */
export function syncWithSalary(): void {
	const salary = salaryRecord();
	if (!salary) return;
	let items = loadWhatYouOwn().items;
	const item = epfItemIn(items);
	const held = salary.savingsNow;
	if (!sameFigure(held, item?.salaryCopy)) {
		// The item's own figure, already written through (between Salary's write and the copy's,
		// or seen half-applied from another tab): only the copy is behind, so record it. Carrying
		// it in would flatten an Akaun 55 / Akaun Emas split and move "as at" (RE311-1).
		const own =
			item &&
			held &&
			salary.age !== null &&
			sameFigure(held, figureAt(item, salary.age));
		const carried = own
			? item
			: held
				? withLegacy(item, held, nextId(items))
				: withoutFigure(item, salary.age);
		items = swapped(items, item, carried && withCopy(carried, held));
		saveWhatYouOwn(items);
	}
	writeThrough(salary, items);
}

/**
 * After another tab's change (a storage event for What you own's record or Salary's): in step
 * again, but not when What you own's record was removed, or all of storage cleared. That's Clear
 * saved details in the other tab, which removes Salary's record next, key by key: carrying its
 * figure in before that event arrives would bring back what's being cleared (QA311-2). Reading is
 * the caller's.
 */
export function syncAfter(event: StorageEvent): void {
	if (event.key === null) return;
	if (event.key === whatYouOwnStorageKey && event.newValue === null) return;
	syncWithSalary();
}

/** Writes the EPF item's figure through to Salary's record after a change on either page. */
function afterChange(): void {
	const salary = salaryRecord();
	if (salary) writeThrough(salary, loadWhatYouOwn().items);
}

/** What you own's list, in step with Salary's copy of Your map's figure first. */
export function loadOwn(): Loaded {
	syncWithSalary();
	return loadWhatYouOwn();
}

/**
 * Saves EPF's form: the item as the form holds it, in the EPF item's place, or added (EPF is never
 * counted towards the most kept), then writes the figure through. Returns false when What you
 * own's record didn't keep it, as `saveWhatYouOwn`.
 */
export function saveEpf(entry: Omit<EpfItem, "id" | "salaryCopy">): boolean {
	const now = loadOwn();
	const kept = epfItemIn(now.items);
	const next: EpfItem = {
		...entry,
		id: kept?.id ?? nextId(now.items),
		...(kept?.salaryCopy && { salaryCopy: kept.salaryCopy }),
	};
	const saved = saveWhatYouOwn(swapped(now.items, kept, next));
	afterChange();
	return saved;
}

/** Your map's figure, as the shared item gives it for an age, and whether its accounts moved at 55. */
export type SharedSavings = SavingsNow & { moved: boolean };

/**
 * Your map's EPF retirement savings now for an age (ADR-0007): Akaun Persaraan under 55, Akaun 55
 * and Akaun Emas together from 55, with the day they were entered. Null with no EPF item. Reads
 * only: the page brings the item in step with Salary's record first (`syncWithSalary`).
 */
export function sharedSavings(age: number): SharedSavings | null {
	const item = epfItemIn(loadWhatYouOwn().items);
	if (!item) return null;
	const { accounts, note } = accountsAt(item.epf, age, item.combined);
	return {
		amount: retirementSavings(accounts),
		band: savingsBandAt(age),
		enteredOn: item.enteredOn,
		moved: note === "moved",
	};
}

/**
 * Your map's figure under 55, as it keeps it: Akaun Persaraan, with the day it was entered and as
 * at that month, the other accounts as they are, then written through to Salary's record. Emptied,
 * Akaun Persaraan goes back to not entered: the item goes when it held nothing else, and is 0.00
 * when it did, since EPF is never taken off What you own (story 34). Returns false when it isn't
 * kept, as `saveWhatYouOwn`.
 */
export function keepSharedSavings(
	figure: { amount: Sen; enteredOn: string } | null,
	age: number,
): boolean {
	const amount = figure?.amount ?? null;
	const enteredOn = figure?.enteredOn ?? thisDay();
	const now = loadOwn();
	const item = epfItemIn(now.items);
	const shown = item ? accountsAt(item.epf, age).accounts : null;
	let next: EpfItem | undefined;
	if (amount === null && (!item || !shown || !holdsMore(item, shown)))
		next = undefined;
	else {
		const epf: EpfAccounts =
			shown && !isFrom55(shown)
				? { ...shown, persaraan: amount ?? 0 }
				: { persaraan: amount ?? 0, sejahtera: 0, fleksibel: 0 };
		// The old `salaryCopy` stays until the figure is written through (the order above).
		const { combined: _, ...rest } = item ?? {
			id: nextId(now.items),
			kind: "epf" as const,
			name: "",
		};
		next = { ...rest, asAt: enteredOn.slice(0, 7), epf, enteredOn };
	}
	const saved = saveWhatYouOwn(swapped(now.items, item, next));
	afterChange();
	return saved;
}
