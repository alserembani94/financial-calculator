// Where each scheme's rules come from: the publisher, the document and the day it was last
// checked. The Salary screen lists them with its breakdown and before one (spec #13 §4.2 item 8),
// /rules.json gives each scheme's (#37), so the two always agree. The screens show each title from
// the site's wording by source id (#106); these English titles are /rules.json's, and a test in
// src/site/wording.test.ts keeps the two the same.

import type { Year } from "./years";

/** Which source it is. The screens take each title from the site's wording by this id. */
export type SourceId = "epf" | "perkeso" | "lhdn" | "ppz";

/**
 * A published source: who publishes it, what it is, where, and when it was last checked. The
 * title here is the English one /rules.json gives; screens show `sourceTitle(id)` instead.
 */
export interface Source {
	id: SourceId;
	publisher: string;
	title: string;
	/** The day it was last checked, as YYYY-MM-DD. */
	checkedOn: string;
	href: string;
}

/** EPF's Third Schedule. */
export const EPF_SOURCE: Source = {
	id: "epf",
	publisher: "EPF",
	title: "Third Schedule contribution rates, from 1 October 2025",
	checkedOn: "2027-01-02",
	href: "https://www.kwsp.gov.my/documents/d/guest/third_schedule_from_-1-october-2025",
};

/** PERKESO's tables, for SOCSO and EIS both. */
export const PERKESO_SOURCE: Source = {
	id: "perkeso",
	publisher: "PERKESO",
	title: "SOCSO (Act 4) and EIS (Act 800) contribution tables",
	checkedOn: "2027-01-02",
	href: "https://www.perkeso.gov.my/images/lindung/lindung-24-jam/NewContributionRateIncludingSKBBK.pdf",
};

/** Each year's PCB specification: where it is, and the day it was last checked. */
const LHDN_SPECS: Record<Year, Pick<Source, "checkedOn" | "href">> = {
	2025: {
		checkedOn: "2026-11-05",
		href: "https://web.archive.org/web/20260118131226/https://www.hasil.gov.my/media/mdahzjwi/spesifikasi-kaedah-pengiraan-berkomputer-pcb-2025.pdf",
	},
	2026: {
		checkedOn: "2026-11-05",
		href: "https://www.hasil.gov.my/wp-content/uploads/spesifikasi-kaedah-pengiraan-berkomputer-pcb-2026.pdf",
	},
	2027: {
		checkedOn: "2027-01-02",
		href: "https://www.hasil.gov.my/wp-content/uploads/Spesifikasi-Kaedah-Pengiraan-Berkomputer-PCB-2027.pdf",
	},
};

/** LHDN's PCB specification for the year. */
export function lhdnSource(year: Year): Source {
	return {
		id: "lhdn",
		publisher: "LHDN",
		title: `PCB specification for ${year}`,
		...LHDN_SPECS[year],
	};
}

/** One source per publisher, in the order the screen lists them. */
export function sources(year: Year): Source[] {
	return [EPF_SOURCE, PERKESO_SOURCE, lhdnSource(year)];
}

/** PPZ, listed only while the zakat working is shown. Zakat isn't in /rules.json. */
export const PPZ_SOURCE: Source = {
	id: "ppz",
	publisher: "PPZ",
	title: "Zakat on income, and the nisab for each year",
	checkedOn: "2027-01-02",
	href: "https://www.zakat.com.my/info-zakat/arkib-nisab-tahunan/",
};
