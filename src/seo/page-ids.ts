// The ids of the education pages and the Guides, in the order every menu lists them. Kept apart from
// pages.ts, which holds every page's SEO text and sources: the header is on every page and needs
// only the ids (#497).

/** The education pages (#38): one per statutory scheme, in the order the Salary screen lists them. */
export const SCHEMES = ["epf", "socso", "eis", "pcb"] as const;
export type SchemeId = (typeof SCHEMES)[number];

/**
 * The Guides' "Loans and credit" pages (#224, spec #205 "Guides pages", brand.md): "What is
 * CCRIS?" (#224) and "How loan interest works" (#225), in that order everywhere they're listed.
 * Each is a page at `/<id>`, shaped like the education pages, with no calculator.
 */
export const LOAN_GUIDES = ["ccris", "interest"] as const;
export type LoanGuideId = (typeof LOAN_GUIDES)[number];

/**
 * The Guides' pages under "Deductions" that aren't a scheme's education page (#334): "How tax
 * relief works", listed right after PCB everywhere the deduction pages are. A page at `/<id>` on
 * the same guide frame as the Loans and credit guides, with no calculator.
 */
export const DEDUCTION_GUIDES = ["reliefs"] as const;
export type DeductionGuideId = (typeof DEDUCTION_GUIDES)[number];

/**
 * The Guides' "Savings and investments" pages (#301, #308, #321): "Kinds of savings and
 * investments" first, then "How to check a firm or scheme". Listed after the Loans and credit group
 * everywhere the groups are.
 */
export const SAVINGS_GUIDES = [
	"savings-and-investments",
	"check-a-firm",
] as const;
export type SavingsGuideId = (typeof SAVINGS_GUIDES)[number];

/** Every guide on the guide frame, group by group: Deductions' (#334), Loans and credit's, then Savings and investments' (#308). */
export const GUIDE_IDS = [
	...DEDUCTION_GUIDES,
	...LOAN_GUIDES,
	...SAVINGS_GUIDES,
] as const;
export type GuideId = (typeof GUIDE_IDS)[number];
