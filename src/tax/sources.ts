// The Tax relief page's sources (copy §12), with their links in each page language and the day they
// were checked against docs/research/tax-relief-lhdn-check.md. A source with no Malay version gives
// its one link twice; its Malay title says it's in English. PPZ's (#329) is Salary's zakat source
// (`PPZ_SOURCE`), for zakat and its nisab: listed only with zakat, with its own checked day
// (PM329-3).

import { PPZ_SOURCE } from "#/breakdown/sources";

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

/** PPZ's zakat source (#329), Salary's: its one link, and the day Salary checked it. */
export const ZAKAT_SOURCE = {
	href: PPZ_SOURCE.href,
	checkedOn: PPZ_SOURCE.checkedOn,
} as const;
