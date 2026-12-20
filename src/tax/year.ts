// Which financial year the Tax relief page opens on (#290): the latest year whose rules are law,
// except in the filing season, 1 January to 30 April, when it opens on the year most people are
// filing for. Never saved: every visit opens on this default, as Salary does.

import { LATEST_YEAR, YEARS, type Year } from "#/breakdown";

/** The year the page opens on, and the year people are filing for when it's the filing season. */
export interface OpeningYear {
	year: Year;
	/**
	 * In the filing season (1 January to 30 April), the year whose return is due by 30 April: the
	 * year before. Null the rest of the year, or when that year's rules aren't in Petawang, so the
	 * filing line never names a year the page can't show.
	 */
	filing: Year | null;
}

/** Whether the page offers this year (a link's `year=` opens on it only then, CR332-2). */
export const isOffered = (year: number): year is Year =>
	(YEARS as readonly number[]).includes(year);

/** The filing season ends with April: months 0 to 3, on the device's own calendar. */
const LAST_FILING_MONTH = 3;

/** The year the page opens on, on `today` (the device's local date). */
export function openingYear(today: Date): OpeningYear {
	const inSeason = today.getMonth() <= LAST_FILING_MONTH;
	const filingFor = today.getFullYear() - 1;
	if (inSeason && isOffered(filingFor))
		return { year: filingFor, filing: filingFor };
	return { year: LATEST_YEAR, filing: null };
}
