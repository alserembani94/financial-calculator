// The What you own calculation (spec #306, "Modules"): pure, whole sen in and out. #307 starts it
// with what the person owns in total; the access groups, what's owed, net worth and the measures
// join it with their tickets (#312, #313), from the same items.

import type { Sen } from "#/design-system";
import { epfTotal } from "./epf";
import type { Item } from "./index";
import { unitsValue } from "./units";

/** What the list adds up to. */
export interface WhatYouOwn {
	/**
	 * Every item's value as typed, at its own date: nothing grown to today. EPF's i-Invest units
	 * count once, on their own line beside the EPF total (#311).
	 */
	own: Sen;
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

export function whatYouOwn(items: readonly Item[]): WhatYouOwn {
	return {
		own: items.reduce(
			(sum, item) =>
				sum +
				itemValue(item) +
				("invest" in item ? (item.invest?.value ?? 0) : 0),
			0,
		),
	};
}
