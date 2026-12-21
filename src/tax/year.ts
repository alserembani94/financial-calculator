// Which financial year the Tax relief page opens on (#290): the latest year whose rules are law,
// except in the filing season, 1 January to 30 April, when it opens on the year most people are
// filing for. A year the person chooses is kept for the visit, in this tab's sessionStorage (#449),
// and the page opens on it again until the tab closes; never saved on the device. Salary's rules
// year stays apart: it's the PCB year, a different question.

import { LATEST_YEAR, YEARS, type Year } from "#/breakdown/years";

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

/** Where the year chosen on Tax relief is kept for the visit (#449): this tab only. */
export const taxYearStorageKey = "petawang-tax-year";

/**
 * This page load's latest choice, read first: sessionStorage may hold an older one when a later
 * write was refused (CR449-1). sessionStorage covers a reload; this, a blocked or full one.
 */
let memory: string | null = null;

/** The year chosen in this tab, if it's one the page offers; null otherwise (#449). */
export function chosenYear(): Year | null {
	let text = memory;
	try {
		text ??= sessionStorage.getItem(taxYearStorageKey);
	} catch {
		// Blocked: only this page load's choice.
	}
	return YEARS.find((year) => String(year) === text) ?? null;
}

/** Keeps the year chosen for the rest of the visit, in this tab (#449). */
export function keepChosenYear(year: Year) {
	memory = String(year);
	try {
		sessionStorage.setItem(taxYearStorageKey, memory);
	} catch {
		// Held in memory only.
	}
}

/** Forgets the year chosen in this tab ("Clear saved details"). */
export function forgetChosenYear() {
	memory = null;
	try {
		sessionStorage.removeItem(taxYearStorageKey);
	} catch {
		// Nothing was kept.
	}
}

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
