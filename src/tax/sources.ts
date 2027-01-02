// The Tax relief page's sources (copy §12), with their links in each page language and the day they
// were checked against docs/research/tax-relief-lhdn-check.md. A source with no Malay version gives
// its one link twice; its Malay title says it's in English. PPZ's (#329) is Salary's zakat source
// (`PPZ_SOURCE`), for zakat and its nisab: listed only with zakat, with its own checked day
// (PM329-3).

// A relative path, not `#/breakdown`: the build config reads this file through src/seo/pages.ts
// ("How tax relief works"'s sources, #334).
import { lhdnSource, PPZ_SOURCE } from "../breakdown/sources";
import type { CommitmentsSource } from "../commitments/sources";

/** Each source the page lists, in its order. */
export const TAX_SOURCE_IDS = [
	"act",
	"act874",
	"tp1",
	"pr",
	"reliefs",
] as const;
export type TaxSourceId = (typeof TAX_SOURCE_IDS)[number];

/** Where each source is, in each page language. */
export const TAX_SOURCE_LINKS: Record<TaxSourceId, { en: string; ms: string }> =
	{
		act: {
			en: "https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf",
			ms: "https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf",
		},
		act874: {
			en: "https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3276537_BI/Act%20874%20-%20FINANCE%20ACT%202025.pdf",
			ms: "https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3276537_BI/Act%20874%20-%20FINANCE%20ACT%202025.pdf",
		},
		tp1: {
			en: "https://www.hasil.gov.my/wp-content/uploads/nota-penerangan-tp1-2026.pdf",
			ms: "https://www.hasil.gov.my/wp-content/uploads/nota-penerangan-tp1-2026.pdf",
		},
		pr: {
			en: "https://www.hasil.gov.my/wp-content/uploads/pr-7-2025.pdf",
			ms: "https://www.hasil.gov.my/wp-content/uploads/pr-7-2025.pdf",
		},
		reliefs: {
			en: "https://www.hasil.gov.my/en/individu/pelepasan-cukai/",
			ms: "https://www.hasil.gov.my/individu/pelepasan-cukai/",
		},
	};

/** The day the sources were last checked (copy §12). */
export const TAX_SOURCES_CHECKED = "2026-12-12";

/**
 * 2027's own sources, apart under their own checked day: the Act that changed the year's reliefs and
 * rates, and LHDN's PCB method, which lists Form TP1's new items.
 */
export const TAX_2027_SOURCE_IDS = ["act890", "pcb2027"] as const;
export type Tax2027SourceId = (typeof TAX_2027_SOURCE_IDS)[number];

/** Where each is: one address, as neither has a page in each language. */
export const TAX_2027_SOURCE_LINKS: Record<Tax2027SourceId, string> = {
	act890:
		"https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3901594_BI/ACT%20890%20-%20FINANCE%20ACT%202026.pdf",
	pcb2027: lhdnSource(2027).href,
};
export const TAX_2027_SOURCES_CHECKED = "2027-01-02";

/** PPZ's zakat source (#329), Salary's: its one link, and the day Salary checked it. */
export const ZAKAT_SOURCE = {
	href: PPZ_SOURCE.href,
	checkedOn: PPZ_SOURCE.checkedOn,
} as const;

/** ASNB on Class B's zakat (#656): claimed with the state zakat centre's receipt. One address. */
export const ASNB_ZAKAT_SOURCE = {
	href: "https://www.asnb.com.my/zakat-khultah",
	checkedOn: "2027-01-01",
} as const;

/** LHDN's Form BE notes (#653), for every kind of zakat as a rebate: in Malay only, so one link. */
export const FORM_BE_SOURCE = {
	href: "https://www.hasil.gov.my/wp-content/uploads/notapenerangan_be2025_1.pdf",
	checkedOn: "2027-01-01",
} as const;

/**
 * "How tax relief works"' sources (#334, copy §15 "Sources"), as the guide frame lists them: LHDN's
 * copy of the Act, Public Ruling No. 7/2025 and LHDN's tax reliefs page, each at the address this
 * page links and checked the same day. Each is checked again by 31 March 2027: by then LHDN has
 * opened e-Filing for the 2026 return with its notes and dates (spec #305 "Sources": YA2026 is
 * rechecked against the BE 2026 notes when e-Filing opens, about March 2027), and may have put out
 * a newer online version of the Act; the guide's "usually due by 30 April" is checked then too.
 */
export const TAX_ACT = {
	publisher: "LHDN",
	title: {
		en: "Income Tax Act 1967, online version as at 1 January 2026",
		ms: "Akta Cukai Pendapatan 1967, versi dalam talian setakat 1 Januari 2026",
	},
	checkedOn: TAX_SOURCES_CHECKED,
	href: TAX_SOURCE_LINKS.act,
	checkAgainBy: "2027-03-31",
} as const satisfies CommitmentsSource;

/** The Act behind 2027's relief for oneself and tax rates, which the guide's figures use. */
export const TAX_ACT_890 = {
	publisher: "AGC",
	title: {
		en: "Finance Act 2026 (Act 890)",
		ms: "Akta Kewangan 2026 (Akta 890)",
	},
	checkedOn: TAX_2027_SOURCES_CHECKED,
	href: {
		en: TAX_2027_SOURCE_LINKS.act890,
		ms: TAX_2027_SOURCE_LINKS.act890,
	},
	checkAgainBy: "2027-03-31",
} as const satisfies CommitmentsSource;

/** LHDN's Public Ruling No. 7/2025, on the reliefs a resident individual claims (#334). */
export const TAX_PUBLIC_RULING = {
	publisher: "LHDN",
	title: { en: "Public Ruling No. 7/2025", ms: "Ketetapan Umum No. 7/2025" },
	checkedOn: TAX_SOURCES_CHECKED,
	href: TAX_SOURCE_LINKS.pr,
	checkAgainBy: "2027-03-31",
} as const satisfies CommitmentsSource;

/** LHDN's tax reliefs page, in each language (#334). */
export const TAX_RELIEFS_PAGE = {
	publisher: "LHDN",
	title: { en: "Tax reliefs page", ms: "halaman Pelepasan Cukai" },
	checkedOn: TAX_SOURCES_CHECKED,
	href: TAX_SOURCE_LINKS.reliefs,
	checkAgainBy: "2027-03-31",
} as const satisfies CommitmentsSource;

/**
 * LHDN's tax refund page, in each language (#360, #372): its client charter's 30 working days after
 * an e-Filed return and 90 after a paper one, which the walkthrough's last step quotes. Checked on
 * 13 December 2026, a day after the others, and again with them by 31 March 2027.
 */
export const TAX_REFUND_PAGE = {
	publisher: "LHDN",
	title: { en: "Tax refund page", ms: "halaman Cukai Terlebih Bayar" },
	checkedOn: "2026-12-13",
	// The guide's source only, not the Tax relief page's, so not one of `TAX_SOURCE_LINKS`.
	href: {
		en: "https://www.hasil.gov.my/en/individu/bayaran/cukai-terlebih-bayar/",
		ms: "https://www.hasil.gov.my/individu/bayaran/cukai-terlebih-bayar/",
	},
	checkAgainBy: "2027-03-31",
} as const satisfies CommitmentsSource;
