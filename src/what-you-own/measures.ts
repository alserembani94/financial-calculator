// What you own's measures (#313; spec #306 stories 41, 47 to 52; #281): months of commitments
// covered, the ratios beside Malaysian households', and the month from take-home to "Left after
// saving and investing". Pure, whole sen in; tenths out, worked out in whole numbers, so no float
// drifts a figure across a rounding line. The page only formats them. None is a signal (#281, 1).

import { basisPoints } from "#/commitments";
import type { Sen } from "#/design-system";
import { itemGroups, type WhatYouOwn } from "./calculate";
import type { Item, Kind } from "./index";
import { HOUSEHOLD_RATIOS } from "./sources";

/**
 * The kinds counted as financial assets, for the ratio beside BNM's: everything but property,
 * vehicles and other things, as prototype #284 counts them. EPF counts with its i-Invest units, as
 * BNM's households' financial assets take in "Savings in EPF" (FSR 2H 2019 chapter 1a, source check
 * row 25). Gold and other investments count, as the prototype has them (an owner question).
 */
export const FINANCIAL_KINDS: readonly Kind[] = [
	"bank",
	"fd",
	"epf",
	"asnb",
	"th",
	"sspn",
	"prs",
	"unittrust",
	"shares",
	"gold",
	"otherinvest",
];

/**
 * The kinds counted as liquid financial assets, as BNM counts them (#281, 3; copy §8; source check
 * row 25): deposits (bank accounts and fixed deposits), unit trusts, ASNB's fixed-price funds
 * among them, and shares. Not EPF, nor PRS, Tabung Haji or SSPN, which BNM's labels don't name.
 */
export const LIQUID_KINDS: readonly Kind[] = [
	"bank",
	"fd",
	"asnb",
	"unittrust",
	"shares",
];

/**
 * `part` ÷ `whole` in tenths, rounded halves up, in whole-number maths: 10 ÷ 4 is 25 (2.5). Both
 * at or above zero, and `whole` above it. Exact while `part × 20 + whole` stays under 2^53
 * (`Number.MAX_SAFE_INTEGER`, about 9e15): the largest today is the liquid ratio of a full list
 * against RM 0.01 owed, 50 × RM 100,000,000.00 × 100 × 20, about 1e15 (CR313-6).
 */
export const tenths = (part: number, whole: number): number =>
	Math.floor((part * 20 + whole) / (2 * whole));

const oneDecimal = new Intl.NumberFormat("en-MY", {
	minimumFractionDigits: 1,
	maximumFractionDigits: 1,
});

/**
 * A figure in tenths, for display, to one decimal place with thousands commas, the same in English
 * and Malay, as amounts are: 46 is "4.6", 0 is "0.0" (#281, 12).
 */
export const formatTenths = (tenths: number): string => {
	if (!Number.isInteger(tenths))
		throw new Error(`Expected whole tenths, got ${tenths}`);
	return oneDecimal.format(tenths / 10 + 0);
};

/** Months of commitments covered (#281, 4; copy §7): available now ÷ commitments a month. */
export interface MonthsCovered {
	/** In tenths of a month, halves up: 12 is "1.2 months", 0 is "0.0 months". */
	tenths: number;
	/** What's available now (copy §4's group). */
	available: Sen;
	/** Commitments a month, as Commitments' hero counts them. */
	commitments: Sen;
}

/** The person's ratios beside Malaysian households' (#281, 2; copy §7). */
export interface Ratios {
	/** The financial assets counted (`FINANCIAL_KINDS`). */
	financial: Sen;
	/** The liquid financial assets counted (`LIQUID_KINDS`). */
	liquid: Sen;
	/** Financial assets ÷ debt in tenths, halves up: 21 is "2.1 times". */
	financialTenths: number;
	/** Liquid financial assets ÷ debt as a percentage, in tenths of a percent: 1313 is "131.3%". */
	liquidTenths: number;
	/** Households' figures, in the same units: 21 and 1313 (`HOUSEHOLD_RATIOS`). */
	households: { financialTenths: number; liquidTenths: number };
}

/** The month, from take-home to what's left after saving and investing (copy §7, CONTEXT.md). */
export interface Waterfall {
	takeHome: Sen;
	/** Commitments a month, the hero's on Commitments: loans and credit and other payments. */
	commitments: Sen;
	/** Saving and investing a month (`savingAMonth`). */
	saving: Sen;
	/**
	 * `saving` as a share of take-home, in hundredths of a percent, halves away from zero; null when
	 * take-home isn't above zero.
	 */
	savingShare: number | null;
	/** Take-home less both: "Left after saving and investing". Below zero when they're more. */
	left: Sen;
}

/** What `measures` gives. */
export interface Measures {
	/** Null with no commitments a month: there's nothing to count months of. */
	months: MonthsCovered | null;
	/**
	 * Null unless something is owed (#281, 2), and null while a loan has no amount owed (#438): no
	 * balance is worked out from a loan's details (#276, 5), so the debt would read smaller than it is.
	 */
	ratios: Ratios | null;
	/** Loans on Commitments with no amount owed: while any, the ratios aren't shown (#438). */
	uncounted: number;
	/** Null with no take-home: no salary saved, nor one in a link showing (#281, 11). */
	waterfall: Waterfall | null;
}

/**
 * Saving and investing a month (#281, 7): the sum of the monthly amounts given on what's owned.
 * Today only EPF takes one, its voluntary contribution (#311); other kinds' monthly amounts (spec
 * #306, story 16) join this sum when they come.
 */
export const savingAMonth = (items: readonly Item[]): Sen =>
	items.reduce(
		(sum, item) => sum + ("monthly" in item ? (item.monthly ?? 0) : 0),
		0,
	);

/** An item's whole value, with EPF's i-Invest units: its access groups added up. */
const wholeValue = (item: Item, age: number | null): Sen =>
	itemGroups(item, age).reduce((sum, [, sen]) => sum + sen, 0);

/** Households' ratios, from hundredths of a percent into the units the person's are shown in. */
const households = {
	financialTenths: tenths(HOUSEHOLD_RATIOS.financial.basisPoints, 10_000),
	liquidTenths: tenths(HOUSEHOLD_RATIOS.liquid.basisPoints, 100),
};

/**
 * The measures, from the list as `whatYouOwn` added it up (`result`), the items themselves, the
 * commitments a month (Commitments' total, its zakat line included, with ended lines left out) and
 * the take-home a month as Commitments takes it (a prefilled link's salary while it shows, else the
 * saved one), or null with neither. `age` reads EPF's accounts as the list does.
 */
export function measures(
	result: WhatYouOwn,
	items: readonly Item[],
	{
		commitments,
		takeHome,
		age = null,
	}: { commitments: Sen; takeHome: Sen | null; age?: number | null },
): Measures {
	const available = result.groups.now;
	const months =
		commitments > 0
			? {
					tenths: tenths(available, commitments),
					available,
					commitments,
				}
			: null;
	let ratios: Ratios | null = null;
	if (result.owe > 0 && result.uncounted === 0) {
		const sumOf = (kinds: readonly Kind[]) =>
			items
				.filter((item) => kinds.includes(item.kind))
				.reduce((sum, item) => sum + wholeValue(item, age), 0);
		const financial = sumOf(FINANCIAL_KINDS);
		const liquid = sumOf(LIQUID_KINDS);
		ratios = {
			financial,
			liquid,
			financialTenths: tenths(financial, result.owe),
			liquidTenths: tenths(liquid * 100, result.owe),
			households,
		};
	}
	const saving = savingAMonth(items);
	const waterfall =
		takeHome === null
			? null
			: {
					takeHome,
					commitments,
					saving,
					savingShare: takeHome > 0 ? basisPoints(saving, takeHome) : null,
					left: takeHome - commitments - saving,
				};
	return { months, ratios, uncounted: result.uncounted, waterfall };
}
