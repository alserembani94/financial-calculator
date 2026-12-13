// Limits on what the projection takes, in a module of their own that imports no data, so the link
// reader (and through it /rules.json, which reads law only) can use them without loading the
// projection's dividend, inflation and Basic Savings files.

import type { Sen } from "../breakdown";

/**
 * The most EPF retirement savings now that Petawang takes: RM5,000,000.00 (#61). Here, not in the
 * salary storage module, so the calculator tool's core imports nothing browser-only (#237).
 */
export const SAVINGS_NOW_MAX: Sen = 500_000_000;
