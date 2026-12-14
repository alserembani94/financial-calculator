// Units × price (spec #306, #310): unit trusts, shares and gold are typed as units (grams for gold)
// and a price a unit, each a decimal string of up to 4 decimal places, never a floating-point
// number. Only their product is rounded to the sen, once, half up: the product of two 4-place
// numbers has 8 places of ringgit, so it's worked out exactly in whole ten-thousandths with BigInt,
// then rounded to whole sen (half a sen goes up; every amount here is above zero, so half up and
// half away from zero agree). Nothing here is shown in ringgit until `formatPrice` or `formatSen`.
//
// Pure, with no React: the page, the storage check and (later) the prefilled link reader (#320)
// read the same way.

import type { Sen } from "#/design-system";
import {
	SHARE_FULL,
	SHARE_MIN,
	type ShareProblem,
	VALUE_MAX,
	VALUE_MIN,
	type ValueProblem,
} from "./index";

/** The most decimal places units, grams or a price take (spec #306, "Item shape"; copy §10.2). */
export const DECIMALS_MAX = 4;

/** 10^DECIMALS_MAX: a decimal string read as a whole number of ten-thousandths. */
const SCALE = 10n ** BigInt(DECIMALS_MAX);
/** Ten-thousandths times ten-thousandths are 10^-8 ringgit; a sen is 10^-2: 10^6 of them. */
const PER_SEN = (SCALE * SCALE) / 100n;

/** Why a typed number can't be used (copy §10.3, and §18's draft for "not-above-zero"), or null when it can. */
export type DecimalProblem = "not-number" | "decimals" | "not-above-zero";

/** A number as read: its text as kept ("1250.5"), and its value in ten-thousandths. */
export interface Decimal {
	text: string;
	scaled: bigint;
}

/**
 * Digits with commas only between groups of three ("12,500.5"), or without any ("12500.5"); a
 * point with or without digits after it, or digits only after it (".5").
 */
const NUMBER = /^(?<whole>\d{1,3}(?:,\d{3})+|\d*)(?:\.(?<fraction>\d*))?$/;

/**
 * A typed number read as a decimal string: spaces round it are ignored, commas between groups of
 * three are allowed, and with `ringgit` an "RM" before it is too ("RM 3.50", as MoneyField takes
 * a pasted amount). Zeros after the 4th decimal place are ignored ("512.400000" is 512.4); any
 * other digit there is "decimals". A number that is 0 or below is "not-above-zero"; anything else that isn't
 * a number, empty included, is "not-number". The text kept has no commas, no zeros before the
 * whole part (but one "0"), and none at the end of the decimals: "007.50" is kept as "7.5".
 */
export function readDecimal(
	typed: string,
	{ ringgit = false }: { ringgit?: boolean } = {},
): Decimal | { problem: DecimalProblem } {
	let text = typed.trim();
	if (ringgit) text = text.replace(/^RM\s*/i, "");
	// A minus sign (hyphen or the true minus) before a number: a number, but not above zero.
	const negative = /^[-−]\s*/.exec(text);
	if (negative) text = text.slice(negative[0].length);
	const match = NUMBER.exec(text);
	const whole = (match?.groups?.whole ?? "").replaceAll(",", "");
	const fraction = (match?.groups?.fraction ?? "").replace(/0+$/, "");
	if (!match || (whole === "" && (match.groups?.fraction ?? "") === ""))
		return { problem: "not-number" };
	if (fraction.length > DECIMALS_MAX) return { problem: "decimals" };
	const scaled = BigInt(`${whole || "0"}${fraction.padEnd(DECIMALS_MAX, "0")}`);
	if (negative || scaled === 0n) return { problem: "not-above-zero" };
	const kept = whole.replace(/^0+(?=\d)/, "") || "0";
	return { text: fraction ? `${kept}.${fraction}` : kept, scaled };
}

/** Whether a reading is a number (rather than a problem). */
export const isDecimal = (
	read: Decimal | { problem: DecimalProblem },
): read is Decimal => "scaled" in read;

/**
 * Units times the price, in whole sen, rounded once, half up: exact for any size, as a BigInt. 3
 * units at RM 0.0050 is RM 0.015, which is 2 sen; 1 unit at RM 0.0049 is 0 sen.
 */
export const productSen = (units: Decimal, price: Decimal): bigint =>
	(units.scaled * price.scaled + PER_SEN / 2n) / PER_SEN;

/** Why units × price can't be saved: as a single value's (copy §10.3), "zero" or "too-large". */
export const productProblem = (
	sen: bigint,
): Exclude<ValueProblem, "empty"> | null =>
	sen < BigInt(VALUE_MIN)
		? "zero"
		: sen > BigInt(VALUE_MAX)
			? "too-large"
			: null;

/** What's typed for units (or grams) and a price a unit, and what's wrong with it, if anything. */
export interface UnitsReading {
	units: Decimal | { problem: DecimalProblem };
	price: Decimal | { problem: DecimalProblem };
	/** Units × price in whole sen, once both are numbers above zero. */
	sen: bigint | null;
	/** What's wrong with the product, once both are numbers above zero. */
	total: Exclude<ValueProblem, "empty"> | null;
}

/** Reads units and a price as typed (the price may start with "RM"), and their product. */
export function readUnits(units: string, price: string): UnitsReading {
	const u = readDecimal(units);
	const p = readDecimal(price, { ringgit: true });
	const sen = isDecimal(u) && isDecimal(p) ? productSen(u, p) : null;
	return {
		units: u,
		price: p,
		sen,
		total: sen === null ? null : productProblem(sen),
	};
}

/**
 * The value of units at a price, in whole sen, when both read as kept and their product is an
 * item's value (above RM 0.00, up to RM 100,000,000.00); otherwise null.
 */
export function unitsValue(units: string, price: string): Sen | null {
	const { sen, total } = readUnits(units, price);
	return sen === null || total !== null ? null : Number(sen);
}

/** "1234567" as "1,234,567". */
const grouped = (digits: string) => digits.replace(/\B(?=(\d{3})+$)/g, ",");

/** A kept number for display, as typed but grouped: "1250.5" shows "1,250.5". */
export function formatQuantity(text: string): string {
	const [whole, fraction] = text.split(".");
	return fraction === undefined
		? grouped(whole)
		: `${grouped(whole)}.${fraction}`;
}

/**
 * A kept price for display, as an amount is shown (`formatRinggit`: "RM", a no-break space,
 * grouped digits) with at least two decimals and up to four: "3" shows "RM 3.00", "0.035" shows
 * "RM 0.035", "512.4567" shows "RM 512.4567".
 */
export function formatPrice(text: string): string {
	const [whole, fraction = ""] = text.split(".");
	return `RM ${grouped(whole)}.${fraction.padEnd(2, "0")}`;
}

/**
 * Whole sen as `formatRinggit` shows them, "RM 1,234.50", exact at any size: a product past the
 * most an item takes is quoted as it is, however large.
 */
export function formatSen(sen: bigint): string {
	const whole = (sen / 100n).toString();
	const cents = (sen % 100n).toString().padStart(2, "0");
	return `RM ${grouped(whole)}.${cents}`;
}

/** The most decimal places a share takes (#314): 33.33%. */
export const SHARE_DECIMALS_MAX = 2;

/** A share as typed: digits, a point and up to `SHARE_DECIMALS_MAX` digits after it, or ".5". */
const SHARE = /^(?<whole>\d*)(?:\.(?<fraction>\d*))?$/;

/**
 * "Your share" as typed (#314), in hundredths of a percent: "50" is 5000, "33.33" is 3333, "100" is
 * `SHARE_FULL`. Spaces round it and a "%" after it are ignored, and zeros after the 2nd decimal
 * place too ("12.500" is 12.5%); any other digit there is "decimals". Anything that isn't a number,
 * empty included, is "not-number"; 0% and anything above 100% is "range". Whole-number arithmetic
 * only, so no floating-point number is ever in it.
 */
export function readShare(typed: string): number | { problem: ShareProblem } {
	const text = typed.trim().replace(/\s*%$/, "");
	const match = SHARE.exec(text);
	const whole = match?.groups?.whole ?? "";
	const fraction = (match?.groups?.fraction ?? "").replace(/0+$/, "");
	if (!match || (whole === "" && (match.groups?.fraction ?? "") === ""))
		return { problem: "not-number" };
	if (fraction.length > SHARE_DECIMALS_MAX) return { problem: "decimals" };
	// Past 100% by its whole part alone: kept short, so a long run of digits is never a number here.
	if (whole.replace(/^0+/, "").length > 3) return { problem: "range" };
	const share =
		Number(whole || "0") * 100 +
		Number(fraction.padEnd(SHARE_DECIMALS_MAX, "0"));
	return share < SHARE_MIN || share > SHARE_FULL ? { problem: "range" } : share;
}

/** A share for display and for its field: 5000 is "50", 3333 is "33.33", 1250 is "12.5". */
export function formatShare(share: number): string {
	const whole = Math.floor(share / 100);
	const fraction = String(share % 100)
		.padStart(SHARE_DECIMALS_MAX, "0")
		.replace(/0+$/, "");
	return fraction ? `${whole}.${fraction}` : String(whole);
}
