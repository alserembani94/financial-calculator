// The Simulator's typing guards for the amount to compare with and the what-if figures (#318), for
// the page and its words alike. Whole sen and basis points.

import { VOLUNTARY_MAX } from "#/what-you-own/epf";
import { SETTING_LIMITS } from "./storage";

/** The most the amount to compare with can be: RM 100,000,000.00 (decision #280, 15). */
export const COMPARE_MAX = SETTING_LIMITS.compare[1];

/** The most a what-if extra a month can be: EPF's voluntary contribution's, RM 100,000.00. */
export const EXTRA_MAX = VOLUNTARY_MAX;
