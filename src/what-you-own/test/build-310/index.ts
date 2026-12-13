// FROZEN, tests only (CR311-1): src/what-you-own/index.ts as #310's build has it (53690f7), with this
// header and, in storage.ts, ./device-list in place of #/site/device-list. A test runs that
// build's own reader on this build's record. Never edit it to follow the live code.

// What you own (spec #306, #307): the kinds of thing a person can add, the item each is saved as,
// and the checks a value and its "as at" month pass. Money is whole sen throughout; it's turned into
// ringgit only for display (`formatRinggit`). The totals are ./calculate.ts's.
//
// Kept light: Salary's "Clear saved details" reaches it through ./storage.ts.

import type { Sen } from "#/design-system";

/**
 * The picker's three groups (copy §9), each with its kinds in the picker's order (prototype #284).
 * The kinds are the 14 the spec lists (#276), with the ids the prefilled links use (#283) and the
 * savings guide uses (`src/guides/savings-kinds.ts`). Not the access groups (copy §4): those say
 * when money can be used, and are worked out from the kind (#312).
 */
export const PICKER_GROUPS = {
	money: ["bank", "fd", "epf", "asnb", "th", "sspn", "prs"],
	investments: ["unittrust", "shares", "gold", "otherinvest"],
	things: ["property", "vehicle", "other"],
} as const;

export type PickerGroup = keyof typeof PICKER_GROUPS;
export type Kind = (typeof PICKER_GROUPS)[PickerGroup][number];

/** The groups, in the picker's order. */
export const PICKER_ORDER: readonly PickerGroup[] = [
	"money",
	"investments",
	"things",
];

/** Every kind, in the picker's order. */
export const KINDS: readonly Kind[] = PICKER_ORDER.flatMap(
	(group) => PICKER_GROUPS[group],
);

export const isKind = (value: unknown): value is Kind =>
	(KINDS as readonly unknown[]).includes(value);

/** The picker group a kind is listed under. */
export const pickerGroupOf = (kind: Kind): PickerGroup =>
	PICKER_ORDER.find((group) =>
		(PICKER_GROUPS[group] as readonly Kind[]).includes(kind),
	) as PickerGroup;

/**
 * The kinds added as one value (#307): a name, a value and its "as at" month. The others have a
 * form of their own: unit trusts, shares and gold as units × price (#310), and EPF by account,
 * shared with Your map (#311), which can't be added until its ticket is built.
 */
export const VALUE_KINDS = [
	"bank",
	"fd",
	"asnb",
	"th",
	"sspn",
	"prs",
	"otherinvest",
	"property",
	"vehicle",
	"other",
] as const satisfies readonly Kind[];

export type ValueKind = (typeof VALUE_KINDS)[number];

export const isValueKind = (value: unknown): value is ValueKind =>
	(VALUE_KINDS as readonly unknown[]).includes(value);

/**
 * The kinds added as units (grams for gold) and a price a unit, each up to 4 decimal places; only
 * their product is rounded to the sen (#310, ./units.ts).
 */
export const UNITS_KINDS = [
	"unittrust",
	"shares",
	"gold",
] as const satisfies readonly Kind[];

export type UnitsKind = (typeof UNITS_KINDS)[number];

export const isUnitsKind = (value: unknown): value is UnitsKind =>
	(UNITS_KINDS as readonly unknown[]).includes(value);

/** The kinds that can be added now: all but EPF, whose form is #311's. */
export type FormKind = ValueKind | UnitsKind;

export const isFormKind = (value: unknown): value is FormKind =>
	isValueKind(value) || isUnitsKind(value);

/** A "thing" (copy §10.1): its value is what it would sell for today, at the person's estimate. */
export const isThing = (kind: Kind) => pickerGroupOf(kind) === "things";

/** The most items the list keeps (spec #306, "Limits"). */
export const ITEMS_MAX = 50;

/** The smallest value an item takes: anything above RM 0.00 (EPF's 0.00 is #311's). */
export const VALUE_MIN: Sen = 1;
/** The largest value an item takes: RM 100,000,000.00 (spec #306, "Limits"; copy §10.3). */
export const VALUE_MAX: Sen = 10_000_000_000;

/** What every item has, whatever its kind (spec #306, "Item shape"). */
interface ItemBase {
	/** Unique in the list, from 1, never given again once removed (`nextId`). */
	id: number;
	/** The person's own name for it, such as "Salary account"; "" for none (the kind's name shows). */
	name: string;
	/** The month the value was true, "2026-12": this month or earlier. */
	asAt: string;
}

/** One thing the person owns as one value, as saved. Money is whole sen. */
export interface ValueItem extends ItemBase {
	kind: ValueKind;
	/** Its value at `asAt`, as typed: from `VALUE_MIN` to `VALUE_MAX`. Never grown to today. */
	value: Sen;
}

/**
 * Units (grams for gold) at a price a unit, as saved (#310): both decimal strings as kept by
 * `readDecimal` ("1250.5", "0.035"), never floating-point numbers. Their value is their product,
 * rounded to the sen once (`unitsValue`), from `VALUE_MIN` to `VALUE_MAX`; it isn't saved.
 */
export interface UnitsItem extends ItemBase {
	kind: UnitsKind;
	units: string;
	/** The price a unit (a gram, for gold) in ringgit, up to 4 decimal places. */
	price: string;
}

/** One thing the person owns, as saved (spec #306, "Item shape"). */
export type Item = ValueItem | UnitsItem;

/** What a kind's form hands back on Save: the item as it's saved, but for its id. */
export type Entry = Omit<ValueItem, "id"> | Omit<UnitsItem, "id">;

/**
 * An item after its form's Save: what the form holds, over what the item held. Fields the form
 * doesn't show, set elsewhere (spec #306: a loan linked from Commitments, what Tax relief counts),
 * stay as they were (CR310-3). A kind is fixed while editing, so no field of another shape is left.
 */
export const edited = (item: Item, entry: Entry): Item => ({
	...item,
	...entry,
});

/** Why a value can't be saved (copy §10.3), or null when it can. */
export type ValueProblem = "empty" | "zero" | "too-large";

export function valueProblem(value: Sen | null): ValueProblem | null {
	if (value === null) return "empty";
	if (value < VALUE_MIN) return "zero";
	if (value > VALUE_MAX) return "too-large";
	return null;
}

/** Why an "as at" month can't be saved (copy §10.3): after `now`, this month. Null when it can. */
export const asAtProblem = (asAt: string, now: string): "future" | null =>
	asAt > now ? "future" : null;
