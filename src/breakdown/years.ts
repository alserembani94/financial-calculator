// The financial years the calculator offers. Kept apart from data.ts, which imports the rule
// tables, so the build can read the latest year (seo-shells.ts, through src/seo/pages.ts)
// without loading them.

/** The financial years offered. A year is added only once its rules are law (spec #13 §7.1). */
export const YEARS = [2025, 2026, 2027] as const;
export type Year = (typeof YEARS)[number];
/** The default year: the latest whose rules are law. */
export const LATEST_YEAR: Year = YEARS[YEARS.length - 1];

/** Whether Petawang has the rules for this year. */
export const isYear = (n: number): n is Year =>
	(YEARS as readonly number[]).includes(n);
