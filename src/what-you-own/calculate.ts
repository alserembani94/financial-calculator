// The What you own calculation (spec #306, "Modules"): pure, whole sen in and out. #307 starts it
// with what the person owns in total; the access groups, what's owed, net worth and the measures
// join it with their tickets (#312, #313), from the same items.

import type { Sen } from "#/design-system";
import type { Item } from "./index";

/** What the list adds up to. */
export interface WhatYouOwn {
	/** Every item's value as typed, at its own date: nothing grown to today. */
	own: Sen;
}

export function whatYouOwn(items: readonly Item[]): WhatYouOwn {
	return { own: items.reduce((sum, { value }) => sum + value, 0) };
}
