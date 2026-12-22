// What you own (spec #306, #307): the kinds of thing a person can add, the item each is saved as,
// and the checks a value and its "as at" month pass. Money is whole sen throughout; it's turned into
// ringgit only for display (`formatRinggit`). The totals are ./calculate.ts's.
//
// Kept light: Salary's "Clear saved details" reaches it through ./storage.ts.

import type { Sen } from "#/design-system";
import type { SavingsNow } from "#/salary/storage";
import type { AmountWrong, EpfAccounts, VoluntaryRoute } from "./epf";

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
 * shared with Your map (#311, ./epf.ts).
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

/** The kinds with the shared form, a name and a value or units × price: all but EPF. */
export type FormKind = ValueKind | UnitsKind;

export const isFormKind = (value: unknown): value is FormKind =>
	isValueKind(value) || isUnitsKind(value);

/** A "thing" (copy §10.1): its value is what it would sell for today, at the person's estimate. */
export const isThing = (kind: Kind) => pickerGroupOf(kind) === "things";

/**
 * The most items the list keeps (spec #306, "Limits"), besides EPF. EPF is always listed and never
 * removed, and Your map writes it (#311), so a full list never keeps it out: the record holds one
 * more, `RECORD_MAX`.
 */
export const ITEMS_MAX = 50;
export const RECORD_MAX = ITEMS_MAX + 1;

/** The smallest value an item takes: anything above RM 0.00 (EPF's 0.00 is #311's). */
export const VALUE_MIN: Sen = 1;
/**
 * The smallest value a kind takes: RM 0.00 for a bank account, which can be empty and still be
 * kept (#450); `VALUE_MIN` for every other kind, where RM 0.00 means there's nothing to list.
 */
export const valueMin = (kind: Kind): Sen => (kind === "bank" ? 0 : VALUE_MIN);
/** The largest value an item takes: RM 100,000,000.00 (spec #306, "Limits"; copy §10.3). */
export const VALUE_MAX: Sen = 10_000_000_000;

/**
 * The kinds a person may own with someone else, so they take "Your share" (copy §10.2, #314), and
 * the Commitments loan each can be linked to: a house loan to a property, a car or motorbike loan to
 * a vehicle (decision #282, 5; commitment-types.md §7a).
 */
export const SHARE_KINDS = [
	"property",
	"vehicle",
] as const satisfies readonly ValueKind[];

export type ShareKind = (typeof SHARE_KINDS)[number];

export const isShareKind = (value: unknown): value is ShareKind =>
	(SHARE_KINDS as readonly unknown[]).includes(value);

/**
 * A share in hundredths of a percent (#314): 5000 is 50%, 3333 is 33.33%. Whole or up to 2 decimal
 * places are typed, so a share is always a whole number here. All of it, 100%, is `SHARE_FULL`, and
 * is never saved: an item without a share is all the person's, as every item saved before #314 is.
 */
export const SHARE_FULL = 10_000;
/** The smallest share: 0.01%. A share of 0% isn't owning it (copy §10.2, #314 draft error). */
export const SHARE_MIN = 1;

/**
 * The kinds that take "Paid in so far in {year}" (copy §10.1, #315): what's put in during the year
 * can count for tax relief (decision #282, 6). EPF takes it too, for voluntary contributions, on its
 * own form. SSPN also takes "Taken out so far in {year}" (copy §10.2): its relief is on deposits less
 * withdrawals.
 */
export const PAID_IN_KINDS = [
	"sspn",
	"prs",
] as const satisfies readonly ValueKind[];
export type PaidInKind = (typeof PAID_IN_KINDS)[number];
export const isPaidInKind = (value: unknown): value is PaidInKind =>
	(PAID_IN_KINDS as readonly unknown[]).includes(value);
export const TAKEN_OUT_KINDS = [
	"sspn",
] as const satisfies readonly PaidInKind[];
export const isTakenOutKind = (value: unknown): value is "sspn" =>
	(TAKEN_OUT_KINDS as readonly unknown[]).includes(value);

/**
 * An amount paid in, or taken out, during one calendar year, as typed "so far" (#315): whole sen
 * from 0.00 to `VALUE_MAX`, labelled by its year, this one or an earlier one. Kept as typed, never
 * moved to a new year: the Tax relief page reads only this year's (`paidInThisYear`).
 */
export interface YearAmount {
	year: number;
	amount: Sen;
}

/**
 * Why a year's amount paid in or taken out, as typed, can't be saved (#315): below 0.00, which the
 * field keeps as typed (#436), or over `VALUE_MAX`. Empty is none: the field is optional.
 */
export const yearAmountProblem = (
	amount: Sen | null,
): Exclude<AmountWrong, "too-large"> | "year-too-large" | null =>
	amount === null
		? null
		: amount < 0
			? "negative"
			: amount > VALUE_MAX
				? "year-too-large"
				: null;

/**
 * A fixed deposit's rate a year, in hundredths of a percent (#315, #278 item 10): 0.00% to 15.00%.
 * Spec #306 gives deposits and schemes "0.00% or more"; the 15.00% cap is the owner's (#444, 20 Dec
 * 2026, copy §24 owner question 4): a 50.00% draft let a bank account project to RM 362 million. A
 * typing guard, not advice; it also catches a typo such as 385 for 3.85.
 */
export const FD_RATE_MIN = 0;
export const FD_RATE_MAX = 1_500;
/** How many years ahead a maturity month goes, this year not counted. */
export const MATURITY_YEARS_AHEAD = 10;

/**
 * The kinds that may take the person's own rate a year (#316; decision #278, 6 and 7), as a
 * projection's basis. Market items (no public record) project only with one, and it may be below
 * zero; deposits and schemes with a published record take one in its place, 0.00% or more. A fixed
 * deposit has its own certificate rate (`rate`, #315), and things (property, vehicles, other) aren't
 * projected.
 */
export const MARKET_KINDS = [
	"prs",
	"unittrust",
	"shares",
	"gold",
	"otherinvest",
] as const satisfies readonly Kind[];
export type MarketKind = (typeof MARKET_KINDS)[number];
export const isMarketKind = (value: unknown): value is MarketKind =>
	(MARKET_KINDS as readonly unknown[]).includes(value);

/** The kinds a published record projects (decision #278, 1 and 5): EPF's dividends, the schemes'. */
export const RECORD_KINDS = [
	"bank",
	"epf",
	"asnb",
	"th",
	"sspn",
] as const satisfies readonly Kind[];
export type RecordKind = (typeof RECORD_KINDS)[number];
export const isRecordKind = (value: unknown): value is RecordKind =>
	(RECORD_KINDS as readonly unknown[]).includes(value);

/** The kinds that take an own rate: market items and record kinds. */
export const isOwnRateKind = (kind: Kind): kind is MarketKind | RecordKind =>
	isMarketKind(kind) || isRecordKind(kind);

/**
 * The person's own rate's bounds, in hundredths of a percent (decision #278, 9 and 10): market items
 * -50.00% to 50.00%; deposits and schemes 0.00% to 15.00%, the same cap as a fixed deposit's rate
 * (`FD_RATE_MAX`, #444), as typing guards, not advice. Any kind that isn't a market item takes the
 * record kinds' bounds.
 */
export const MARKET_RATE_MAX = 5_000;
export const ownRateMin = (kind: Kind): number =>
	isMarketKind(kind) ? -MARKET_RATE_MAX : 0;
export const ownRateMax = (kind: Kind): number =>
	isMarketKind(kind) ? MARKET_RATE_MAX : FD_RATE_MAX;

/** Why an own rate can't be saved, or null when it can. None given is fine (#316). */
export const ownRateProblem = (
	kind: MarketKind | RecordKind,
	bp: number | null,
): "rate" | null =>
	bp === null ||
	(Number.isSafeInteger(bp) && bp >= ownRateMin(kind) && bp <= ownRateMax(kind))
		? null
		: "rate";

/** What every item has, whatever its kind (spec #306, "Item shape"). */
interface ItemBase {
	/** Unique in the list, from 1, never given again once removed (`nextId`). */
	id: number;
	/** The person's own name for it, such as "Salary account"; "" for none (the kind's name shows). */
	name: string;
	/** The month the value was true, "2026-12": this month or earlier. */
	asAt: string;
}

/**
 * One thing the person owns as one value, as saved. Money is whole sen. A unit trust, shares or
 * gold is one too when a prefilled link brought it (#320): a link carries the value only (#283, 4),
 * and its form then keeps that value, never units × price.
 */
export interface ValueItem extends ItemBase {
	kind: FormKind;
	/**
	 * Its value at `asAt`, as typed: from `valueMin(kind)` to `VALUE_MAX`. Never grown to today. A shared
	 * property's or vehicle's whole value: what counts is the person's share of it (`countedValue`).
	 */
	value: Sen;
	/**
	 * A property's or vehicle's share that's the person's (#314), in hundredths of a percent, from
	 * `SHARE_MIN` to below `SHARE_FULL`; none for all of it. Never on another kind.
	 */
	share?: number;
	/**
	 * A fixed deposit's rate a year (#315), in hundredths of a percent, from `FD_RATE_MIN` to
	 * `FD_RATE_MAX`; none when not given. Kept for the projection (#316). Never on another kind.
	 */
	rate?: number;
	/** The month a fixed deposit was placed, "2026-03": this month or earlier (#315). */
	placed?: string;
	/**
	 * The month a fixed deposit matures, "2027-03": after `placed` when that's given (#315). Once
	 * it's passed, it's assumed renewed at the same rate (decision #282, 7).
	 */
	maturity?: string;
	/** SSPN's or PRS's "Paid in so far in {year}" (#315): for the Tax relief page. */
	paidThisYear?: YearAmount;
	/** SSPN's "Taken out so far in {year}" (#315). */
	takenOutThisYear?: YearAmount;
	/**
	 * The person's own rate a year (#316), in hundredths of a percent, within `ownRateMin` and
	 * `ownRateMax`; none to use the published record, or, for a market item, not to project it.
	 * Only on kinds that take one (`isOwnRateKind`), never on a fixed deposit (its `rate`).
	 */
	ownRate?: number;
	/** ASNB only (#316, copy §10.2): "Class B, paid after zakat?" answered yes; none for no. */
	classB?: true;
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
	/** The person's own rate a year (#316), as on a value item: without it, not projected. */
	ownRate?: number;
}

/**
 * EPF, as saved (#311): one item at most, always listed, never removed, with no name of its own.
 * Its accounts are Your map's EPF retirement savings now too (./epf-store.ts).
 */
export interface EpfItem extends ItemBase {
	kind: "epf";
	/**
	 * The accounts as typed, each from 0.00 to RM 5,000,000.00: three under 55, two from 55. Akaun
	 * 55 takes up to three times that, as the three accounts moved into it at 55 (./epf.ts).
	 */
	epf: EpfAccounts;
	/**
	 * The day the accounts were last entered, on either page, as an ISO date: Your map's "Entered
	 * {date}" (#61).
	 */
	enteredOn: string;
	/** A voluntary contribution a month, RM 0.01 to RM 100,000.00, with how it's paid (#279, 4). */
	monthly?: Sen;
	route?: VoluntaryRoute;
	/** i-Invest units' value at their own month: outside the EPF total (#279, 7). */
	invest?: { value: Sen; asAt: string };
	/** The age the form was given, when none was saved with Salary's details (story 27). */
	age?: number;
	/** Your map's one figure from 55, carried into Akaun 55 until the form is saved (#279, 2). */
	combined?: true;
	/**
	 * Your map's figure as Salary's record holds it (`savingsNow`), as last written there or carried
	 * in from there (./epf-store.ts): absent when it holds none. A figure there that isn't this one
	 * was saved since by something else, an older build above all, and is carried in.
	 */
	salaryCopy?: SavingsNow;
	/** Voluntary contributions "paid in so far in {year}" (#315): for the Tax relief page. */
	paidThisYear?: YearAmount;
	/** The person's own rate a year (#316), 0.00% or more, in place of EPF's dividend record. */
	ownRate?: number;
}

/** One thing the person owns, as saved (spec #306, "Item shape"). */
export type Item = ValueItem | UnitsItem | EpfItem;

/** What a kind's form hands back on Save: the item as it's saved, but for its id. */
export type Entry = Omit<ValueItem, "id"> | Omit<UnitsItem, "id">;

export const isEpfItem = (item: Item): item is EpfItem => item.kind === "epf";

/**
 * An item after its form's Save: what the form holds, over what the item held. Fields the form
 * doesn't show, set elsewhere (spec #306: a loan linked from Commitments, what Tax relief counts),
 * stay as they were (CR310-3). A kind is fixed while editing, so no field of another shape is left.
 */
export function edited(item: Item, entry: Entry): Item {
	// The form's own optional fields: one it no longer gives is gone, not left as it was. A share
	// taken back to 100% (#314); a deposit's rate or months, or an amount paid in, emptied (#315).
	const kept = Object.entries(item).filter(
		([field]) =>
			!(FORM_OPTIONAL as readonly string[]).includes(field) || field in entry,
	);
	return { ...Object.fromEntries(kept), ...entry } as Item;
}

/** The optional fields a kind's form sets, so an edit that leaves one out takes it off. */
const FORM_OPTIONAL = [
	"share",
	"rate",
	"placed",
	"maturity",
	"paidThisYear",
	"takenOutThisYear",
	"ownRate",
	"classB",
] as const satisfies readonly (keyof ValueItem)[];

/** Why a share can't be saved (#314 drafts, copy §23), or null when it can. */
export type ShareProblem = "not-number" | "decimals" | "range";

/**
 * Why a value can't be saved (copy §10.3), or null when it can. "negative" is below 0.00 where 0.00
 * is allowed, a bank account's (#450, PM450-1): "above RM 0.00" would name a limit it doesn't have.
 */
export type ValueProblem = "empty" | "zero" | "negative" | "too-large";

export function valueProblem(
	value: Sen | null,
	min: Sen = VALUE_MIN,
): ValueProblem | null {
	if (value === null) return "empty";
	if (value < min) return min === 0 ? "negative" : "zero";
	if (value > VALUE_MAX) return "too-large";
	return null;
}

/** Why an "as at" month can't be saved (copy §10.3): after `now`, this month. Null when it can. */
export const asAtProblem = (asAt: string, now: string): "future" | null =>
	asAt > now ? "future" : null;

/** An optional month's choice for none given (#315), in its field. */
export const NO_MONTH = "none";

/** Why a fixed deposit's rate can't be saved (#315), or null when it can. None given is fine. */
export const rateProblem = (bp: number | null): "rate" | null =>
	bp === null ||
	(Number.isSafeInteger(bp) && bp >= FD_RATE_MIN && bp <= FD_RATE_MAX)
		? null
		: "rate";

/**
 * Why a fixed deposit's months can't be saved (copy §10.3, #315): placed after this month
 * (`"placed-future"`), or maturing in or before the month it was placed (`"matures-before"`).
 * Either may be left out.
 */
export function depositMonthsProblem(
	placed: string | undefined,
	maturity: string | undefined,
	now: string,
): "placed-future" | "matures-before" | null {
	if (placed !== undefined && placed > now) return "placed-future";
	if (placed !== undefined && maturity !== undefined && maturity <= placed)
		return "matures-before";
	return null;
}
