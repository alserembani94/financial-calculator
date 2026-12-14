// "Your EPF accounts" (#321, #301's resolution): a section of the EPF page, /epf, linked from the
// Guides' Deductions and Savings and investments groups. Its figures, each with its source, and its
// sources, in the order the page lists them after the scheme's own. The words are in the wording
// modules (`EPF_ACCOUNTS`). Every source has a "check again by" date, so a build after it warns
// (`guideWarnings`, as for the guides).
//
// Read by the build config through src/seo/pages.ts, so it imports only by relative paths.

import {
	KWSP_ACCOUNTS,
	KWSP_I_SARAAN,
	KWSP_I_SIMPAN,
	KWSP_I_SURI,
	KWSP_I_TOPUP,
	type SavingsSource,
} from "../guides/savings-sources";

/** The id of the section's h2, which the Guides menus and the footer link to (`/epf#…`). */
export const EPF_ACCOUNTS_ID = "your-epf-accounts";

/**
 * KWSP's account restructuring (Account Restructuring FAQ V1.1, Q1, Q6 and Q22; `KWSP_ACCOUNTS`):
 * from 11 May 2024, new contributions under 55 split 75:15:10 into Akaun Persaraan, Sejahtera and
 * Fleksibel; Akaun Fleksibel can be taken out from a balance of RM 50.00, the least taken out.
 */
export const EPF_SPLIT = {
	from: "2024-05-11",
	persaraan: 75,
	sejahtera: 15,
	fleksibel: 10,
	/** RM 50.00, in sen: the least an Akaun Fleksibel withdrawal takes out (Q22). */
	fleksibelMinimum: 5_000,
	source: KWSP_ACCOUNTS,
} as const;

/** The ages the section names (Q3, Q4, Q8, Q21): Akaun 55 at 55, Akaun Emas from 60, Sejahtera at 50. */
export const EPF_AGES = {
	sejahtera: 50,
	akaun55: 55,
	emas: 60,
	source: KWSP_ACCOUNTS,
} as const;

/** The section's sources: KWSP's FAQ, then the voluntary contributions' pages, in the page's order. */
export const EPF_ACCOUNTS_SOURCES: readonly SavingsSource[] = [
	KWSP_ACCOUNTS,
	KWSP_I_SIMPAN,
	KWSP_I_TOPUP,
	KWSP_I_SARAAN,
	KWSP_I_SURI,
];
