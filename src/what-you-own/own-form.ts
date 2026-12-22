// What a kind's form on What you own holds, checks and saves (#498), with no React: ./OwnForm.tsx
// lays it out and moves focus. A new kind's field needs its value in `OwnTyped`, its check in
// `ownProblems` and its saved form in `ownEntry`.

import type { Sen } from "#/design-system";
import { cleanName } from "#/site/device-list";
import {
	asAtProblem,
	depositMonthsProblem,
	type Entry,
	type FormKind,
	type Item,
	isEpfItem,
	isOwnRateKind,
	isPaidInKind,
	isShareKind,
	isTakenOutKind,
	isUnitsKind,
	NO_MONTH,
	ownRateProblem,
	rateProblem,
	SHARE_FULL,
	type ShareProblem,
	type UnitsKind,
	type ValueItem,
	type ValueProblem,
	valueMin,
	valueProblem,
	type YearAmount,
	yearAmountProblem,
} from "./index";
import {
	type DecimalProblem,
	formatShare,
	isDecimal,
	readShare,
	readUnits,
	type UnitsReading,
} from "./units";

/** A month and a year as their two fields hold them: "03" and "2026", or `NO_MONTH` for none. */
export interface MonthTyped {
	month: string;
	year: string;
}

/** Everything the form's fields hold. A field the kind doesn't show keeps its starting value. */
export interface OwnTyped {
	name: string;
	value: Sen | null;
	/** Units (or grams) and a price a unit, as typed (#310). */
	units: string;
	price: string;
	/** The share as typed (#314): "100" until it's changed. */
	share: string;
	asAt: MonthTyped;
	/** A fixed deposit's rate and months (#315): each optional. */
	rate: number | null;
	placed: MonthTyped;
	maturity: MonthTyped;
	/** ASNB's Class B answer and the person's own rate (#316): kept for the projection. */
	classB: boolean;
	ownRate: number | null;
	/** This year's amounts paid in and taken out (#315). */
	paid: Sen | null;
	taken: Sen | null;
}

/** What the form is for: settled as it opens, and the same until it closes. */
export interface OwnFormFor {
	kind: FormKind;
	/** The item as saved with one value, when that's what is edited. */
	kept: ValueItem | undefined;
	/** The month the form opened in: the default "as at", and the latest a deposit's placed takes. */
	now: string;
	/**
	 * Whether it takes units and a price. A unit trust, shares or gold from a prefilled link is one
	 * value (#320), and its form keeps it so.
	 */
	byUnits: boolean;
	/**
	 * An earlier year's amounts (#315): kept as they are, labelled with their year, until this year's
	 * are typed in their place.
	 */
	paidBefore: YearAmount | undefined;
	takenBefore: YearAmount | undefined;
}

export function ownFormFor(
	kind: FormKind,
	item: Item | undefined,
	now: string,
): OwnFormFor {
	const kept = item && !isEpfItem(item) && "value" in item ? item : undefined;
	return {
		kind,
		kept,
		now,
		byUnits: isUnitsKind(kind) && !kept,
		paidBefore: earlierYears(kept?.paidThisYear, now),
		takenBefore: earlierYears(kept?.takenOutThisYear, now),
	};
}

/** The calendar year of a month such as "2026-12". */
export const yearOf = (month: string) => Number(month.slice(0, 4));

/** This year's amount as saved, for its field; null when it's an earlier year's or none. */
export const thisYears = (amount: YearAmount | undefined, now: string) =>
	amount?.year === yearOf(now) ? amount.amount : null;

/** An earlier year's amount as saved, if that's what is kept. */
export const earlierYears = (amount: YearAmount | undefined, now: string) =>
	amount && amount.year < yearOf(now) ? amount : undefined;

/** What the fields hold as the form opens: the item's, or the defaults while adding. */
export function openingTyped(
	{ kept, now }: OwnFormFor,
	item: Item | undefined,
): OwnTyped {
	const optionalMonth = (saved: string | undefined): MonthTyped => ({
		month: saved?.slice(5, 7) ?? NO_MONTH,
		year: (saved ?? now).slice(0, 4),
	});
	return {
		name: item?.name ?? "",
		value: kept?.value ?? null,
		units: item && "units" in item ? item.units : "",
		price: item && "price" in item ? item.price : "",
		share: formatShare(kept?.share ?? SHARE_FULL),
		asAt: monthTyped(item?.asAt ?? now),
		rate: kept?.rate ?? null,
		placed: optionalMonth(kept?.placed),
		maturity: optionalMonth(kept?.maturity),
		classB: kept?.kind === "asnb" && kept.classB === true,
		ownRate: item && "ownRate" in item ? (item.ownRate ?? null) : null,
		paid: thisYears(kept?.paidThisYear, now),
		taken: thisYears(kept?.takenOutThisYear, now),
	};
}

/** The fields a save can stop at, in the form's order: the first that's wrong takes focus. */
const FIELD_ORDER = [
	"value",
	"units",
	"price",
	"share",
	"asAt",
	"rate",
	"ownRate",
	"placed",
	"maturity",
	"paid",
	"taken",
] as const;
export type OwnField = (typeof FIELD_ORDER)[number];

/** What's wrong with each field, null for nothing. A field the kind doesn't show is never wrong. */
export interface OwnProblems {
	value: ValueProblem | null;
	units: DecimalProblem | null;
	/**
	 * The price carries what's wrong with units × price, once both are numbers above zero: it's a
	 * field, so the message is announced with it and Save can focus it; the Total isn't (#310).
	 */
	price: DecimalProblem | "total-zero" | "total-too-large" | null;
	share: ShareProblem | null;
	asAt: "future" | null;
	rate: "rate" | null;
	ownRate: "rate" | null;
	placed: "placed-future" | null;
	maturity: "matures-before" | null;
	paid: ReturnType<typeof yearAmountProblem>;
	taken: ReturnType<typeof yearAmountProblem>;
}

/** `thisMonth` is the month as it's checked, which may have turned since the form opened. */
export function ownProblems(
	form: OwnFormFor,
	typed: OwnTyped,
	thisMonth: string,
): OwnProblems {
	const { kind, byUnits, now } = form;
	const reading = readUnits(typed.units, typed.price);
	const share = readShare(typed.share);
	const months =
		kind === "fd"
			? depositMonthsProblem(
					monthGiven(typed.placed),
					monthGiven(typed.maturity),
					now,
				)
			: null;
	return {
		value: byUnits ? null : valueProblem(typed.value, valueMin(kind)),
		units: byUnits ? problemOf(reading.units) : null,
		price: byUnits ? priceProblem(reading) : null,
		share:
			isShareKind(kind) && typeof share !== "number" ? share.problem : null,
		asAt: asAtProblem(monthText(typed.asAt), thisMonth),
		rate: kind === "fd" ? rateProblem(typed.rate) : null,
		ownRate: isOwnRateKind(kind) ? ownRateProblem(kind, typed.ownRate) : null,
		placed: months === "placed-future" ? months : null,
		maturity: months === "matures-before" ? months : null,
		paid: isPaidInKind(kind) ? yearAmountProblem(typed.paid) : null,
		taken: isTakenOutKind(kind) ? yearAmountProblem(typed.taken) : null,
	};
}

/** The first field that's wrong, in the form's order; undefined when it can be saved. */
export const firstWrong = (problems: OwnProblems): OwnField | undefined =>
	FIELD_ORDER.find((field) => problems[field] !== null);

/** What's wrong with a typed number, if anything. */
const problemOf = (read: UnitsReading["units"]) =>
	isDecimal(read) ? null : read.problem;

function priceProblem(reading: UnitsReading): OwnProblems["price"] {
	const own = problemOf(reading.price);
	if (own !== null) return own;
	if (reading.total === "too-large") return "total-too-large";
	return reading.total === null ? null : "total-zero";
}

/** A month such as "2026-03" as its two fields. */
export const monthTyped = (month: string): MonthTyped => ({
	month: month.slice(5, 7),
	year: month.slice(0, 4),
});

/** Two fields as a month such as "2026-03". */
export const monthText = ({ year, month }: MonthTyped) => `${year}-${month}`;

/** An optional month, undefined for none given. */
const monthGiven = (typed: MonthTyped) =>
	typed.month === NO_MONTH ? undefined : monthText(typed);

/**
 * The item the form saves, but for its id: its kind's own fields and no other's. Null while units,
 * a price, the value or a share don't read; `ownProblems` says what else is wrong.
 */
export function ownEntry(form: OwnFormFor, typed: OwnTyped): Entry | null {
	const base = baseEntry(form, typed);
	return base && { ...base, ...optionalFields(form, typed) };
}

function baseEntry({ kind, byUnits }: OwnFormFor, typed: OwnTyped) {
	const name = cleanName(typed.name);
	const asAt = monthText(typed.asAt);
	if (byUnits && isUnitsKind(kind)) {
		const { units, price } = readUnits(typed.units, typed.price);
		return isDecimal(units) && isDecimal(price)
			? {
					kind: kind satisfies UnitsKind,
					name,
					asAt,
					units: units.text,
					price: price.text,
				}
			: null;
	}
	if (typed.value === null) return null;
	const entry = { kind, name, asAt, value: typed.value };
	if (!isShareKind(kind)) return entry;
	const share = readShare(typed.share);
	if (typeof share !== "number") return null;
	// All of it is no share, as on an item saved before #314.
	return share < SHARE_FULL ? { ...entry, share } : entry;
}

/** The kind's optional fields that were given: one left out comes off the item (`edited`). */
function optionalFields(
	{ kind, now, paidBefore, takenBefore }: OwnFormFor,
	typed: OwnTyped,
) {
	const year = yearOf(now);
	const placed = monthGiven(typed.placed);
	const maturity = monthGiven(typed.maturity);
	const paid = typed.paid === null ? paidBefore : { year, amount: typed.paid };
	const taken =
		typed.taken === null ? takenBefore : { year, amount: typed.taken };
	return {
		...(kind === "fd" && {
			...(typed.rate !== null && { rate: typed.rate }),
			...(placed !== undefined && { placed }),
			...(maturity !== undefined && { maturity }),
		}),
		...(isPaidInKind(kind) && paid && { paidThisYear: paid }),
		...(isTakenOutKind(kind) && taken && { takenOutThisYear: taken }),
		...(isOwnRateKind(kind) &&
			typed.ownRate !== null && { ownRate: typed.ownRate }),
		...(kind === "asnb" && typed.classB && { classB: true as const }),
	};
}
