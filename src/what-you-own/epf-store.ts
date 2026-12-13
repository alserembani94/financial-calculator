// EPF retirement savings now, shared by What you own and Your map (spec #306 stories 28 to 30,
// #279's resolution 2, #311). One stored value: What you own's EPF item (./storage.ts), whose Akaun
// Persaraan (from 55, Akaun 55 and Akaun Emas together) is Your map's figure. Both pages read it
// and write it here, so an edit on either shows on the other, in this tab and, through the storage
// event, in any other.
//
// Your map used to keep its figure in Salary's record (`savingsNow`, #89). A figure found there is
// carried into the EPF item and taken out of Salary's record (`absorbLegacy`): under 55 into Akaun
// Persaraan, the other accounts kept; from 55 into Akaun 55, Akaun Emas at 0.00, with a note until
// the form is saved. Salary's record keeps the field, so a figure saved there later (a prefilled
// link's Save, #184, or an older build in another tab) is carried in the same way the next time
// either page reads it: the newest figure wins.

import type { Sen } from "#/design-system";
import { shownDetails } from "#/salary/shown";
import { type SavingsNow, saveMapParts, savingsBandAt } from "#/salary/storage";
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
	carriedLegacy,
	epfItemIn,
	type Loaded,
	loadWhatYouOwn,
	nextId,
	saveWhatYouOwn,
} from "./storage";

/** Salary's record as saved (or this tab's copy of it), read the one way pages read it (#182). */
const savedSalary = () => {
	const { saved } = shownDetails();
	return saved.kind === "empty" ? null : saved.saved;
};

/**
 * The age saved with Salary's details, if it's there and valid. Saved, never a link's unsaved one:
 * What you own keeps what's saved.
 */
export const savedAge = (): number | null => savedSalary()?.age ?? null;

/** The EPF item with Salary's figure carried in. */
function withLegacy(item: EpfItem | undefined, legacy: SavingsNow, id: number) {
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
	} satisfies EpfItem;
}

/**
 * Carries a figure from Salary's record into the EPF item, then takes it out of Salary's record
 * once What you own's record kept it. Safe to call often: with nothing there, nothing happens.
 */
export function absorbLegacy(): void {
	const legacy = savedSalary()?.savingsNow;
	if (!legacy) return;
	const text = JSON.stringify(legacy);
	// Carried in already by this tab while What you own's record couldn't keep it (blocked, full or
	// a newer build's): it stays in Salary's record then, so it isn't lost, and isn't carried in
	// again over what's been typed since in this tab.
	if (text === carriedLegacy.get()) return;
	const now = loadWhatYouOwn();
	const item = epfItemIn(now.items);
	const next = withLegacy(item, legacy, nextId(now.items));
	const items = item
		? now.items.map((each) => (each === item ? next : each))
		: [...now.items, next];
	if (saveWhatYouOwn(items)) {
		carriedLegacy.set(null);
		saveMapParts({ savingsNow: null });
	} else carriedLegacy.set(text);
}

/** What you own's list, with any figure from Salary's record carried in first. */
export function loadOwn(): Loaded {
	absorbLegacy();
	return loadWhatYouOwn();
}

/** Your map's figure, as the shared item gives it for an age, and whether its accounts moved at 55. */
export type SharedSavings = SavingsNow & { moved: boolean };

/**
 * Your map's EPF retirement savings now for an age (ADR-0007): Akaun Persaraan under 55, Akaun 55
 * and Akaun Emas together from 55, with the day they were entered. Null with no EPF item.
 */
export function sharedSavings(age: number): SharedSavings | null {
	const item = epfItemIn(loadOwn().items);
	if (!item) return null;
	const { accounts, note } = accountsAt(item.epf, age, item.combined);
	return {
		amount: retirementSavings(accounts),
		band: savingsBandAt(age),
		enteredOn: item.enteredOn,
		moved: note === "moved",
	};
}

/** Whether the item holds anything besides Akaun Persaraan, as an age under 55 shows it. */
const holdsMore = (item: EpfItem, accounts: EpfAccounts) =>
	epfTotal(accounts) !== retirementSavings(accounts) ||
	item.monthly !== undefined ||
	item.invest !== undefined;

/**
 * Your map's figure under 55, as it keeps it: Akaun Persaraan, with the day it was entered and as
 * at that month, the other accounts as they are. Emptied, Akaun Persaraan goes back to not
 * entered: the item goes when it held nothing else, and is 0.00 when it did, since EPF is never
 * taken off What you own (story 34). Returns false when it isn't kept, as `saveWhatYouOwn`.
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
	let items: Item[];
	if (amount === null && (!item || !shown || !holdsMore(item, shown)))
		items = now.items.filter((each) => each !== item);
	else {
		const epf: EpfAccounts =
			shown && !isFrom55(shown)
				? { ...shown, persaraan: amount ?? 0 }
				: { persaraan: amount ?? 0, sejahtera: 0, fleksibel: 0 };
		const { combined: _, ...rest } = item ?? {
			id: nextId(now.items),
			kind: "epf" as const,
			name: "",
		};
		const next: EpfItem = {
			...rest,
			asAt: enteredOn.slice(0, 7),
			epf,
			enteredOn,
		};
		items = item
			? now.items.map((each) => (each === item ? next : each))
			: [...now.items, next];
	}
	return saveWhatYouOwn(items);
}
