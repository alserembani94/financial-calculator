// What you own from a prefilled link (#320; decided on "Which What you own values go in a
// prefilled link?", #283): the items a link carried, and EPF's accounts as its keys give them. Pure,
// whole sen in and out, no storage and no React: ./link-store.ts saves them, and
// src/prefill/unsaved.ts holds them in the tab until the person saves or discards them.

import type { Sen } from "#/design-system";
import type { LinkItem } from "#/prefill/link";
import {
	accountsAt,
	type EpfAccounts,
	isFrom55,
	isFrom55Age,
	retirementSavings,
} from "./epf";
import { type EpfItem, type Item, isEpfItem, type ValueItem } from "./index";

/**
 * What a link brought to What you own, as the tab holds it (and as the person edits it there):
 * `items`, the whole list but EPF, when the link carried any `own` item (null leaves the saved list
 * as it is); `epf`, the EPF item as the link's EPF keys make it, when it carried any (null leaves
 * the saved EPF as it is).
 */
export interface OwnFromLink {
	items: Item[] | null;
	epf: EpfItem | null;
}

/** EPF's accounts as a link gives them: `epf`, `epfs`, `epff`; null for one it didn't. */
export interface LinkEpf {
	persaraan: Sen | null;
	sejahtera: Sen | null;
	fleksibel: Sen | null;
}

export const NO_LINK_EPF: Readonly<LinkEpf> = Object.freeze({
	persaraan: null,
	sejahtera: null,
	fleksibel: null,
});

/** Whether a link gave any EPF account. */
export const givesEpf = (given: LinkEpf) =>
	given.persaraan !== null ||
	given.sejahtera !== null ||
	given.fleksibel !== null;

/**
 * The items a link carried, as What you own keeps them: named by their kind (no name of their
 * own), as at this month, numbered from `firstId`. Each is one value, a unit trust, shares or gold
 * too (#283, 4: no units or price in a link).
 */
export const itemsFromLink = (
	items: readonly LinkItem[],
	firstId: number,
	month: string,
): ValueItem[] =>
	items.map(({ kind, value }, i) => ({
		id: firstId + i,
		kind,
		name: "",
		asAt: month,
		value,
	}));

/**
 * Whether EPF has the accounts from 55 for this person: by the age when there's one, else by the
 * accounts EPF was saved with (no age saved, and the form was given one).
 */
export const from55For = (age: number | null, kept: EpfItem | undefined) =>
	age !== null ? isFrom55Age(age) : kept !== undefined && isFrom55(kept.epf);

/**
 * The EPF item as a link's keys make it (#283, 3): under 55, each account the link gave in place of
 * the one kept, the others as they are (0.00 with none kept); from 55, `epf` alone, as Akaun 55 with
 * Akaun Emas at 0.00, carried as Your map's one figure is until the form is saved (`combined`).
 * Entered today. Everything else kept on the item (a voluntary amount, i-Invest, a rate) stays.
 * `epfs` and `epff` from 55 are the caller's to drop: they aren't read then.
 */
export function epfFromLink(
	kept: EpfItem | undefined,
	given: LinkEpf,
	{
		age,
		from55,
		id,
		today,
	}: {
		age: number | null;
		from55: boolean;
		/** The id for a new EPF item, when none is kept. */
		id: number;
		/** Today, "2026-12-14". */
		today: string;
	},
): EpfItem {
	const shown = kept ? accountsAt(kept.epf, age, kept.combined).accounts : null;
	let epf: EpfAccounts;
	let combined = false;
	if (from55) {
		if (given.persaraan === null && shown && isFrom55(shown)) epf = shown;
		else {
			epf = {
				akaun55: given.persaraan ?? (shown ? retirementSavings(shown) : 0),
				emas: 0,
			};
			combined = true;
		}
	} else {
		const base =
			shown && !isFrom55(shown)
				? shown
				: {
						persaraan: shown ? retirementSavings(shown) : 0,
						sejahtera: 0,
						fleksibel: 0,
					};
		epf = {
			persaraan: given.persaraan ?? base.persaraan,
			sejahtera: given.sejahtera ?? base.sejahtera,
			fleksibel: given.fleksibel ?? base.fleksibel,
		};
	}
	const {
		combined: _combined,
		salaryCopy: _copy,
		...rest
	} = kept ?? {
		id,
		kind: "epf" as const,
		name: "",
		asAt: "",
		epf,
		enteredOn: "",
	};
	return {
		...rest,
		asAt: today.slice(0, 7),
		epf,
		enteredOn: today,
		...(combined && { combined: true as const }),
	};
}

/**
 * Whether the link's EPF keys are what's kept already: each account it gave equal to the one shown
 * for the age. With no EPF kept, only a link that gave none.
 */
export function sameEpf(
	kept: EpfItem | undefined,
	given: LinkEpf,
	age: number | null,
): boolean {
	if (!givesEpf(given)) return true;
	if (!kept) return false;
	const { accounts } = accountsAt(kept.epf, age, kept.combined);
	const same = (carried: Sen | null, held: Sen) =>
		carried === null || carried === held;
	return isFrom55(accounts)
		? same(given.persaraan, retirementSavings(accounts))
		: same(given.persaraan, accounts.persaraan) &&
				same(given.sejahtera, accounts.sejahtera) &&
				same(given.fleksibel, accounts.fleksibel);
}

/**
 * Whether the link's items are the saved list already, EPF aside: the items Save would write, the
 * same kinds and values in the same order, with nothing of their own (#283; as `sameCommitments`).
 */
export function sameItems(
	saved: readonly Item[],
	items: readonly LinkItem[],
): boolean {
	const others = saved.filter((item) => !isEpfItem(item));
	return (
		others.length === items.length &&
		others.every((item, i) => {
			const { id: _id, asAt: _asAt, ...rest } = item;
			return (
				Object.keys(rest).sort().join() === "kind,name,value" &&
				item.name === "" &&
				item.kind === items[i].kind &&
				"value" in item &&
				item.value === items[i].value
			);
		})
	);
}

/**
 * What you own's list as a page shows it while a link's part shows unsaved: the link's items in
 * place of the saved ones, and its EPF item in place of the saved one, each only when the link
 * carried it. EPF stays where it was in the list, or comes first when it's new.
 */
export function shownItems(
	saved: readonly Item[],
	own: OwnFromLink | null | undefined,
): Item[] {
	if (!own) return [...saved];
	const keptEpf = saved.find(isEpfItem);
	const epf = own.epf ?? keptEpf;
	if (own.items === null) {
		if (!own.epf) return [...saved];
		return keptEpf
			? saved.map((item) => (item === keptEpf ? (own.epf ?? item) : item))
			: [own.epf, ...saved];
	}
	return epf ? [epf, ...own.items] : [...own.items];
}

/** Your map's figure from the link's EPF item, for an age: Akaun Persaraan, or Akaun 55 and Emas. */
export const linkFigure = (epf: EpfItem, age: number | null): Sen =>
	retirementSavings(accountsAt(epf.epf, age, epf.combined).accounts);

/**
 * The link's EPF item with Your map's figure changed there, as the person types it while the
 * link shows unsaved: Akaun Persaraan under 55; from 55, Akaun 55 with Akaun Emas at 0.00, as
 * Your map's one figure. Empty is 0.00: EPF from a link stays listed until saved or discarded.
 */
export function withFigure(
	epf: EpfItem,
	amount: Sen | null,
	age: number | null,
	today: string,
): EpfItem {
	const { accounts } = accountsAt(epf.epf, age, epf.combined);
	const { combined: _, ...rest } = epf;
	const figure = amount ?? 0;
	return isFrom55(accounts)
		? {
				...rest,
				epf: { akaun55: figure, emas: 0 },
				combined: true,
				asAt: today.slice(0, 7),
				enteredOn: today,
			}
		: {
				...rest,
				epf: { ...accounts, persaraan: figure },
				asAt: today.slice(0, 7),
				enteredOn: today,
			};
}
