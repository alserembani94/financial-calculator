// Commitments' benchmarks and where they come from (spec #205 "Benchmarks", #220): each figure with
// its publisher, title, link and the day it was last checked against
// docs/research/commitments-source-check.md, in one place, like Salary's sources
// (src/breakdown/sources.ts). The calculation reads the figures from here and the wording writes
// the source lines from here, so a figure and its source can't drift apart. Only BNM's figures
// drive a signal (spec #205); PIDM's range is a shaded band and Belanjawanku a quoted remark.

import type { Sen } from "../breakdown";

/** A source's title, or part of it, in each page language: the Malay as its publisher writes it. */
export interface Titled {
	en: string;
	ms: string;
}

/** A published source: who publishes it, what it is, where, and when it was last checked. */
export interface CommitmentsSource {
	/** The publisher, as both languages name it in a source line: "BNM", "PIDM". */
	publisher: string;
	/** Its title in each language. */
	title: Titled;
	/** The day it was last checked, as YYYY-MM-DD. */
	checkedOn: string;
	/** Where it is, in each language: a source with no Malay version gives its English one twice. */
	href: Titled;
}

/**
 * BNM's Financial Stability Review for the first half of 2024, whose box "Looking Beyond DSR to
 * Assess Households' Debt-Servicing Capacity" gives the 60% high-DSR line, the RM 1,000 NDI it
 * pairs with it, and its remark on EPF's Belanjawanku (source check rows 1, 2, 3, 16 and 18). Its
 * Malay title is BNM's own, "Tinjauan Kestabilan Kewangan".
 */
export const FSR_2024_H1 = {
	publisher: "BNM",
	title: {
		en: "Financial Stability Review",
		ms: "Tinjauan Kestabilan Kewangan",
	},
	/** Which issue: the first half of 2024. */
	issue: { en: "first half 2024", ms: "separuh pertama 2024" },
	/** The box the figures are in, by the short name the copy gives it; BNM has it in English only. */
	box: "Looking Beyond DSR",
	checkedOn: "2026-12-10",
	/**
	 * The box itself, where every figure is (source check rows 1, 2, 3 and 16), in both languages:
	 * it has no Malay version (CR220-8). The issue's Malay page, bnm.gov.my/bm/publications/fsr2024h1,
	 * is only where its Malay title comes from (row 18).
	 */
	href: {
		en: "https://www.bnm.gov.my/documents/20124/15829666/fsr24h1_en_box1.pdf",
		ms: "https://www.bnm.gov.my/documents/20124/15829666/fsr24h1_en_box1.pdf",
	},
} as const satisfies CommitmentsSource & { issue: Titled; box: string };

/**
 * PIDM's "What is debt service ratio?", which calls a DSR of 30% to 40% "advisable" (source check
 * row 4). It has no Malay text: its Malay link serves the same English page.
 */
export const PIDM_DSR = {
	publisher: "PIDM",
	title: {
		en: "What is debt service ratio?",
		ms: "What is debt service ratio?",
	},
	checkedOn: "2026-12-10",
	href: {
		en: "https://www.pidm.gov.my/finlit/manage-your-financial-commitments/what-is-debt-service-ratio",
		ms: "https://www.pidm.gov.my/finlit/manage-your-financial-commitments/what-is-debt-service-ratio",
	},
} as const satisfies CommitmentsSource;

/** The benchmarks, each with its figure and its source. */
export const BENCHMARKS = {
	/**
	 * BNM's high-DSR line: borrowers with a DSR above 60% are "high-DSR borrowers", up to 5.5 times
	 * more likely to default in its stress test. In hundredths of a percent. The DSR signal.
	 */
	dsrHigh: { basisPoints: 6_000, source: FSR_2024_H1 },
	/**
	 * The NDI BNM's analysis pairs with a DSR above 60%: under RM 1,000 a month (#195). Never a
	 * line of its own: NDI's concern side needs both.
	 */
	ndiLow: { sen: 100_000, source: FSR_2024_H1 },
	/**
	 * PIDM's "advisable" 30% to 40%, in hundredths of a percent: a shaded band on the scale, shown
	 * as PIDM's word and never as a signal (owner decision, 2026-12-07).
	 */
	pidmAdvisable: { from: 3_000, to: 4_000, source: PIDM_DSR },
	/**
	 * EPF's Belanjawanku (2023) for a single person in a major city, a month, as BNM quotes it next
	 * to its RM 1,000: information in NDI's working, never a signal (#195).
	 */
	belanjawanku: {
		low: 184_000,
		high: 244_000,
		year: 2023,
		source: FSR_2024_H1,
	},
} as const satisfies {
	dsrHigh: { basisPoints: number; source: CommitmentsSource };
	ndiLow: { sen: Sen; source: CommitmentsSource };
	pidmAdvisable: { from: number; to: number; source: CommitmentsSource };
	belanjawanku: {
		low: Sen;
		high: Sen;
		year: number;
		source: CommitmentsSource;
	};
};
