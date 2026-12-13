// What you own's reference figures and where they come from (#313; #281, 2): BNM's household ratios,
// shown beside the person's own as "a reference, not a target", never as a signal. Each figure
// with its source, as Commitments keeps BNM's 60% DSR line and its RM 1,000 NDI
// (src/commitments/sources.ts), so a figure and its source line can't drift apart. The figures are
// docs/research/what-you-own-source-check.md §7's, rows 23 to 25, all read on BNM's own pages.
//
// Read by the build config through src/seo/pages.ts (`toolWarnings`), so it imports only by
// relative paths.

import type { SavingsSource } from "../guides/savings-sources";

/**
 * BNM's Financial Stability Review for the second half of 2025, published 31 March 2026 (source
 * check rows 23 and 24): Annex Table A.1 gives both household ratios at end-2025, financial assets
 * to debt 213.6% (chapter 1b's "2.1 times") and liquid financial assets to debt 131.3%, both
 * preliminary. Linked to the annex, where both are. Its Malay title is BNM's own, as Commitments'
 * first-half 2024 issue has it; the annex is in English only, so both languages link it. The FSR
 * is now yearly: the next one is expected by the end of March 2027, so it's checked again then.
 */
export const FSR_2025_H2 = {
	publisher: "BNM",
	title: {
		en: "Financial Stability Review",
		ms: "Tinjauan Kestabilan Kewangan",
	},
	/** Which issue, as Commitments names its issue ("first half 2024"). */
	issue: { en: "second half 2025", ms: "separuh kedua 2025" },
	/** The day BNM published it: the date the households line gives (copy §7). */
	dated: "2026-03-31",
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.bnm.gov.my/media/la3cqli1/fsr2025h2_en_annex.pdf",
		ms: "https://www.bnm.gov.my/media/la3cqli1/fsr2025h2_en_annex.pdf",
	},
	checkAgainBy: "2027-03-31",
} as const satisfies SavingsSource & {
	issue: { en: string; ms: string };
	dated: string;
};

/**
 * Malaysian households' ratios at end-2025, in hundredths of a percent, as BNM's Annex Table A.1
 * gives them (preliminary): financial assets 213.6% of debt, liquid financial assets 131.3% of debt.
 * What you own shows the first in times to one decimal (2.1, as chapter 1b says it) and the second
 * as a percentage to one decimal, as the owner's decision words them (#281, 2).
 */
export const HOUSEHOLD_RATIOS = {
	/** The month the ratios are at: end-2025. */
	asAt: "2025-12",
	financial: { basisPoints: 21_360 },
	liquid: { basisPoints: 13_130 },
	source: FSR_2025_H2,
} as const;
