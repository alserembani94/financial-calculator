// The Simulator's typing guards for the amount to compare with and the what-if figures (#318), for
// the page and its words alike. Whole sen and basis points.

import type { Sen } from "#/breakdown";
import { VOLUNTARY_MAX } from "#/what-you-own/epf";
import { type PartKey, SETTING_LIMITS } from "./storage";

/** The most the amount to compare with can be: RM 100,000,000.00 (decision #280, 15). */
export const COMPARE_MAX = SETTING_LIMITS.compare[1];

/** The most a what-if extra a month can be: EPF's voluntary contribution's, RM 100,000.00. */
export const EXTRA_MAX = VOLUNTARY_MAX;

/**
 * The most an entry's what-if extra a month can be: `EXTRA_MAX`, or for EPF what's left of the
 * voluntary limit after What you own's voluntary amount (`monthly`), so the two together never pass
 * it (CR318-7; QA318-7).
 */
export const extraMax = (key: PartKey, monthly: Sen): Sen =>
	key === "epf" ? Math.max(0, VOLUNTARY_MAX - monthly) : EXTRA_MAX;
