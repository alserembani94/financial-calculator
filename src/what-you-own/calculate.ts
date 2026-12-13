// The What you own calculation (spec #306, "Modules"): pure, whole sen in and out. #307 started it
// with what the person owns in total; #312 adds the split by when the money can be used (the access
// groups), what's owed from Commitments, net worth and the figure without EPF. The measures (#313)
// are ./measures.ts's, from this result, the same items and Commitments' monthly total.

import { basisPoints, countdown, GROUP_OF, type Line } from "#/commitments";
import type { Sen } from "#/design-system";
import {
	ACCESS_GROUPS,
	type AccessGroup,
	GROUP_ORDER,
	type SavingsKind,
} from "#/guides/savings-kinds";
import { accountsAt, epfTotal, isFrom55 } from "./epf";
import type { Item, Kind } from "./index";
import { unitsValue } from "./units";

export type { AccessGroup };
/** The access groups in the bar's and the legend's order (copy §4), as the savings guide's. */
export const ACCESS_ORDER: readonly AccessGroup[] = GROUP_ORDER;

/**
 * The share of a PRS value that's locked until 55: 70%, sub-account A (copy §8, "as the scheme
 * keeps it"; PPA's structure page, the savings guide's source). The other 30% is sub-account B,
 * for set purposes or later.
 */
export const PRS_LOCKED_PERCENT = 70;

/** One commitment as What you owe shows it (copy §6). */
export interface OwedLine {
	line: Line;
	/**
	 * The amount still owed: a loan's as given on Commitments, a card's as its statement amount;
	 * null when none was given, so it isn't counted (#276, 5).
	 */
	owed: Sen | null;
}

/** What the list adds up to, against what's owed. */
export interface WhatYouOwn {
	/**
	 * Every item's value as typed, at its own date: nothing grown to today. EPF's i-Invest units
	 * count once, on their own line beside the EPF total (#311).
	 */
	own: Sen;
	/** `own` split by when the money can be used (copy §4): the four add up to `own` exactly. */
	groups: Record<AccessGroup, Sen>;
	/**
	 * Each group as a share of `own`, in hundredths of a percent (4951 is 49.51%), each rounded on
	 * its own, halves up, as Commitments' shares are (`basisPoints`): the four may add up to a
	 * hundredth or two either side of 100.00%. All 0 when nothing is owned.
	 */
	shares: Record<AccessGroup, number>;
	/** EPF's accounts and its i-Invest units: what "Without EPF" leaves out. */
	epf: Sen;
	/**
	 * The loans and cards on Commitments still running, in the order added (copy §6), each with
	 * what's still owed, or null. Other monthly payments owe nothing, and a loan past its last month
	 * owes nothing more, so neither is here.
	 */
	owed: OwedLine[];
	/** What's still owed on `owed`'s lines that give it: what you owe (CONTEXT.md). */
	owe: Sen;
	/** How many of `owed`'s lines give no amount, so aren't counted (#276, 5). */
	uncounted: number;
	/** `own` less `owe`: below zero when more is owed (#276, 7). */
	net: Sen;
	/** `net` without EPF (#276, 6). */
	withoutEpf: Sen;
}

/**
 * An item's value in whole sen: as typed, units × price rounded to the sen once (#310), or EPF's
 * total of its accounts, without i-Invest units (#311). A saved units item always has a value (its
 * storage check is the same reading), so the 0 is never reached from what's kept.
 */
export const itemValue = (item: Item): Sen =>
	"value" in item
		? item.value
		: "epf" in item
			? epfTotal(item.epf)
			: (unitsValue(item.units, item.price) ?? 0);

/**
 * Each kind the savings guide lists, with its access group (#308): the guide's lists turned round
 * once. `Object.fromEntries` loses the keys' type; every entry comes from `ACCESS_GROUPS` itself.
 */
const GUIDE_GROUP_OF = Object.fromEntries(
	GROUP_ORDER.flatMap((group) =>
		ACCESS_GROUPS[group].map((kind) => [kind, group] as const),
	),
) as Record<SavingsKind, AccessGroup>;

/**
 * The access group of every kind What you own lists (CR312-3). Typed by What you own's kinds, so a
 * kind the guide doesn't list (#276, 3's later kinds) fails the type check here, rather than
 * dropping out of what's owned.
 */
const GROUP_OF_KIND: Record<Kind, AccessGroup> = GUIDE_GROUP_OF;

/** The access group a kind's whole value is in: the savings guide's (#308). */
const groupOfKind = (kind: Kind): AccessGroup => GROUP_OF_KIND[kind];

/**
 * PRS's locked part: 70% of the value, to the sen, half a sen up. The 30% for set purposes is the
 * rest, so the two always add up to the value: the sen a split can't share evenly goes to the
 * locked part when its share of it is half a sen or more, else to the other.
 */
export const prsLocked = (value: Sen): Sen =>
	Math.floor((value * PRS_LOCKED_PERCENT + 50) / 100);

/**
 * An item's value in its access groups (copy §4, §8), in sen, adding up to its value and its
 * i-Invest units:
 * - EPF by account, as the list shows them at `age` (`accountsAt`): under 55, Fleksibel available
 *   now, Sejahtera for set purposes, Persaraan locked; from 55, Akaun 55 available now (it can be
 *   withdrawn at any time, CONTEXT.md) and Akaun Emas locked until 60, available now from 60. Your map's one figure from
 *   55 (Akaun 55 and Akaun Emas together, `combined`) is locked until the person splits it on the
 *   EPF form (CR312-1): what of it is Emas can't be told, and "Available now" is never overstated;
 *   from 60 it's all available now.
 *   i-Invest units are locked, as the account they came from (proposal §3).
 * - PRS 70% locked until 55 and 30% for set purposes or later (`prsLocked`).
 * - Every other kind whole, in its group.
 */
export function itemGroups(
	item: Item,
	age: number | null = null,
): [AccessGroup, Sen][] {
	if ("epf" in item) {
		const { accounts, note } = accountsAt(item.epf, age, item.combined);
		const invest: [AccessGroup, Sen][] = item.invest
			? [["locked", item.invest.value]]
			: [];
		// Akaun Emas can be taken out from 60 (KWSP's FAQ, Q8): from then on, nothing in EPF's
		// accounts is locked by age (RE312-3).
		const emas: AccessGroup = age !== null && age >= 60 ? "now" : "locked";
		if (note === "combined") return [[emas, epfTotal(accounts)], ...invest];
		return isFrom55(accounts)
			? [["now", accounts.akaun55], [emas, accounts.emas], ...invest]
			: [
					["now", accounts.fleksibel],
					["set", accounts.sejahtera],
					["locked", accounts.persaraan],
					...invest,
				];
	}
	const value = itemValue(item);
	if (item.kind === "prs") {
		const locked = prsLocked(value);
		return [
			["set", value - locked],
			["locked", locked],
		];
	}
	return [[groupOfKind(item.kind), value]];
}

/**
 * The amount still owed on a commitment, if it's one that can owe (copy §6, CONTEXT.md "What you
 * owe"): a card's statement amount; a loan's amount still owed, as given, else null. A BNPL plan's
 * is always null: Commitments asks for its payments left, not an amount, and no balance is worked
 * out from a line's details (#276, 5). Undefined for other monthly payments, which owe nothing.
 */
export function owedOn(line: Line): Sen | null | undefined {
	if (GROUP_OF[line.kind] !== "loans") return undefined;
	if (line.kind === "card") return line.amount;
	return line.owed ?? null;
}

/**
 * What the list adds up to, split by access group, against the commitments' amounts still owed
 * (`lines`, as Commitments shows them). `age` shows EPF's accounts as the list does (none: as
 * saved); `month`, "2026-12", leaves out a loan past its last month, as Commitments' totals do
 * (none: every line counts).
 */
export function whatYouOwn(
	items: readonly Item[],
	{
		age = null,
		lines = [],
		month = null,
	}: {
		age?: number | null;
		lines?: readonly Line[];
		month?: string | null;
	} = {},
): WhatYouOwn {
	const groups: Record<AccessGroup, Sen> = {
		now: 0,
		set: 0,
		locked: 0,
		things: 0,
	};
	let epf = 0;
	for (const item of items)
		for (const [group, sen] of itemGroups(item, age)) {
			groups[group] += sen;
			if (item.kind === "epf") epf += sen;
		}
	const own = ACCESS_ORDER.reduce((sum, group) => sum + groups[group], 0);
	const owed: OwedLine[] = [];
	for (const line of lines) {
		const amount = owedOn(line);
		if (amount === undefined) continue;
		if (month !== null && countdown(line, month)?.ended) continue;
		owed.push({ line, owed: amount });
	}
	const owe = owed.reduce((sum, line) => sum + (line.owed ?? 0), 0);
	return {
		own,
		groups,
		shares: {
			now: basisPoints(groups.now, own),
			set: basisPoints(groups.set, own),
			locked: basisPoints(groups.locked, own),
			things: basisPoints(groups.things, own),
		},
		epf,
		owed,
		owe,
		uncounted: owed.filter((line) => line.owed === null).length,
		net: own - owe,
		withoutEpf: own - epf - owe,
	};
}
