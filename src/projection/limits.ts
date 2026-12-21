// Kept apart from index.ts, which needs the breakdown's rule tables: every page reads the saved
// record, and the record needs only this limit (#497).

import type { Sen } from "../breakdown/money";

/**
 * The most EPF retirement savings now that Petawang takes: RM5,000,000.00 (#61). Here, not in the
 * salary storage module, so the calculator tool's core imports nothing browser-only (#237).
 */
export const SAVINGS_NOW_MAX: Sen = 500_000_000;
