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

/**
 * BNM's CCRIS Report page (source check rows 10 to 13): what CCRIS lists, who can see it (the
 * borrower free on eCCRIS or at the CCRIS kiosks in AKPK's offices, lenders that take part, and
 * approved credit reporting agencies with consent), and that only the reporting lender can change
 * an entry. The "What is CCRIS?" guide (#224) cites it, and the explainer (#226) rests on it.
 */
export const CCRIS_REPORT = {
	publisher: "BNM",
	title: { en: "CCRIS Report page", ms: "halaman Laporan CCRIS" },
	checkedOn: "2026-12-10",
	href: {
		en: "https://www.bnm.gov.my/financial-consumers/ccris-report/",
		ms: "https://www.bnm.gov.my/bm/pengguna-kewangan/laporan-ccris/",
	},
} as const satisfies CommitmentsSource;

/**
 * BNM's answers on CCRIS and eCCRIS (source check rows 11 and 13): not a blacklist and no rating,
 * and a corrected entry shows on the 10th of the next month. The copy calls it the "eCCRIS User
 * Guide and FAQ"; the link is BNM's "CCRIS & eCCRIS FAQs", where the CCRIS Report page sends
 * readers for them.
 */
export const ECCRIS_FAQ = {
	publisher: "BNM",
	title: {
		en: "eCCRIS User Guide and FAQ",
		ms: "Panduan Pengguna dan Soalan Lazim eCCRIS",
	},
	checkedOn: "2026-12-10",
	href: {
		en: "https://www.bnm.gov.my/contact-us/enquiries-or-complaints/enquiries-or-requests/frequently-asked-questions/?categoryId=538a7188-198d-4d19-bc57-51ff3732a25f",
		ms: "https://www.bnm.gov.my/bm/hubungi-kami/pertanyaan-atau-aduan/pertanyaan-atau-permohonan/soalan-lazim/?categoryId=538a7188-198d-4d19-bc57-51ff3732a25f",
	},
} as const satisfies CommitmentsSource;

/**
 * BNM's list of the financial institutions that take part in CCRIS, dated 27 October 2026 (source
 * check rows 10, 14 and 15): banks, development financial institutions, digital banks and some
 * other lenders that join of their own accord. Not every lender is on it.
 */
export const CCRIS_PARTICIPANTS = {
	publisher: "BNM",
	title: {
		en: "participating financial institutions in CCRIS",
		ms: "institusi kewangan yang menyertai CCRIS",
	},
	/** The list's own date, as BNM gives it. */
	dated: "2026-10-27",
	checkedOn: "2026-12-10",
	href: {
		en: "https://www.bnm.gov.my/financial-consumers/ccris-report/participating-financial-institutions-in-ccris/",
		ms: "https://www.bnm.gov.my/bm/pengguna-kewangan/laporan-ccris/institusi-kewangan-peserta-dalam-ccris/",
	},
} as const satisfies CommitmentsSource & { dated: string };
