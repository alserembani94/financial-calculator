// DOSM's median monthly wage of Malaysian citizens (#317; ADR-0011; spec #306 story 69), from
// docs/research/data/dosm-wages.json: a dated fact beside the Simulator's salary increase, never a
// default, a target or a forecast. Only the latest year with a citizens' figure is shown: no growth
// rate is worked out until DOSM gives a citizens' figure for an earlier year too (the file's note;
// copy §27, owner question). Imported whole, by top-level key, never with `?pick=` (answer-files.ts).

import type { Sen } from "#/breakdown";
import {
	checkedOn,
	medianMonthlyRM,
	source,
} from "../../docs/research/data/dosm-wages.json";

export interface MedianWage {
	/** The median monthly wage, whole sen. */
	amount: Sen;
	/** The survey year. */
	year: number;
	/** The publisher, as the file names it. */
	publisher: "DOSM";
	title: string;
	href: string;
	checkedOn: string;
	/**
	 * True while no one has opened DOSM's page (dosm.gov.my refuses the sandbox; CR317-5): the
	 * source shows with no checked date, as KWSP's unopened pages do.
	 */
	unopened: boolean;
}

function latest(): MedianWage {
	const years = Object.keys(medianMonthlyRM)
		.map(Number)
		.filter(Number.isInteger)
		.sort((a, b) => a - b);
	const year = years.at(-1);
	if (year === undefined || source.publisher !== "DOSM")
		throw new Error("dosm-wages.json: no year, or not DOSM's");
	const ringgit = (medianMonthlyRM as Record<string, number>)[String(year)];
	return {
		amount: Math.round(ringgit * 100),
		year,
		publisher: "DOSM",
		title: source.title,
		href: source.url,
		checkedOn,
		unopened: "unopened" in source && source.unopened === true,
	};
}

/** The latest citizens' median monthly wage DOSM published. */
export const MEDIAN_WAGE: MedianWage = latest();
