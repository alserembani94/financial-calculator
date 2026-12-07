// Where each scheme's rules come from: the publisher, the document and the day it was last
// checked. The Salary screen lists them with its breakdown and before one (spec #13 §4.2 item 8),
// /rules.json gives each scheme's (#37), so the two always agree.

import type { Year } from "./years";

/** A published source: who publishes it, what it is, where, and when it was last checked. */
export interface Source {
	publisher: string;
	title: string;
	/** The day it was last checked, as YYYY-MM-DD. */
	checkedOn: string;
	href: string;
}

/** EPF's Third Schedule. */
export const EPF_SOURCE: Source = {
	publisher: "EPF",
	title: "Third Schedule contribution rates, from 1 October 2025",
	checkedOn: "2026-10-24",
	href: "https://www.kwsp.gov.my/documents/d/guest/third_schedule_from_-1-october-2025",
};

/** PERKESO's tables, for SOCSO and EIS both. */
export const PERKESO_SOURCE: Source = {
	publisher: "PERKESO",
	title: "SOCSO (Act 4) and EIS (Act 800) contribution tables",
	checkedOn: "2026-11-05",
	href: "https://www.perkeso.gov.my/images/lindung/lindung-24-jam/NewContributionRateIncludingSKBBK.pdf",
};

/** LHDN's PCB specification for the year. */
export function lhdnSource(year: Year): Source {
	return {
		publisher: "LHDN",
		title: `PCB specification for ${year}`,
		checkedOn: "2026-11-05",
		href:
			year === 2025
				? "https://web.archive.org/web/20260118131226/https://www.hasil.gov.my/media/mdahzjwi/spesifikasi-kaedah-pengiraan-berkomputer-pcb-2025.pdf"
				: "https://www.hasil.gov.my/wp-content/uploads/spesifikasi-kaedah-pengiraan-berkomputer-pcb-2026.pdf",
	};
}

/** One source per publisher, in the order the screen lists them. */
export function sources(year: Year): Source[] {
	return [EPF_SOURCE, PERKESO_SOURCE, lhdnSource(year)];
}

/** PPZ, listed only while the zakat working is shown. Zakat isn't in /rules.json. */
export const PPZ_SOURCE: Source = {
	publisher: "PPZ",
	title: "Zakat on income, and the nisab for each year",
	checkedOn: "2026-11-05",
	href: "https://www.zakat.com.my/info-zakat/arkib-nisab-tahunan/",
};
