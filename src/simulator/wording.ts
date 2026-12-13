// The Simulator's English text (#317): the strings from docs/research/what-you-own-copy.md §11 and
// §12, word for word, but for the few marked draft, which are in the copy's §27 for the owner's
// review. The figures come from ./project.ts; these only turn them into the lines people read. Every
// string is whole, for translation, with its Malay twin in ./wording.ms.ts.
//
// No string says what the person should do, sets a target, or works out what would reach an amount
// (ADR-0001, ADR-0011).

import { formatBasisPoints, formatRinggit, type Sen } from "#/design-system";
import type { Span } from "#/projection/data";

/** A tier's amount in a chart label, short form, as Your map's (W4): RM 290k, or RM 1.3m. */
function shortRinggit(sen: Sen) {
	const thousands = Number((sen / 100_000).toFixed(1));
	return thousands >= 1_000
		? `RM ${Number((sen / 100_000_000).toFixed(2))}m`
		: `RM ${thousands}k`;
}

/** A projected amount in the result's lines: to the sen, as What you own writes its projections. */
const amount = (sen: Sen) => formatRinggit(sen);

/** The top of the page (copy §11). */
export const PAGE = {
	heading: "Simulator",
	/**
	 * Draft (§27): copy §11's intro without "and an amount to compare with", which comes with #318,
	 * when the copy's line comes back word for word.
	 */
	intro:
		"Try a retirement age and a salary increase, using what you've added on What you own. Everything is in today's money. Your map keeps EPF's own assumptions.",
	/** brand.md's line, word for word. */
	privacy:
		"What you enter stays on this device. Petawang doesn't send it anywhere.",
	/** Storage blocked or full, or a newer build's record. Draft (§27), from copy §14's. */
	blocked:
		"This browser isn't saving details, so what you change here stays only while this tab is open.",
};

/** The settings (copy §11). */
export const SETTINGS = {
	heading: "Your settings",
	retire: "Retirement age",
	retireHelp: (age: number) => `Above your age (${age}), up to 100.`,
	/** A typing guard's error. Draft (§27). */
	retireError: "Enter a whole number of years, up to 100.",
	raise: "Salary increase a year",
	/**
	 * DOSM's citizens' median as a dated fact. Draft (§27): copy §11's line gives two years and the
	 * rise between them, which waits for a citizens' figure for the earlier year (owner question).
	 */
	raiseHelp: (amount: Sen, year: number) =>
		`For reference: the median monthly wage of Malaysian citizens was ${formatRinggit(amount)} in ${year} (DOSM). Not a forecast.`,
	/** A typing guard's error. Draft (§27). */
	raiseError: "Enter a rise from 0.00% to 20.00% a year.",
	inflation: "Inflation a year",
	inflationHelp: (rate: number, years: Span) =>
		`Used to show everything in today's money. Starts at ${formatBasisPoints(rate)}: the average of DOSM's yearly inflation rates from ${years.from} to ${years.to}.`,
	/** A typing guard's error. Draft (§27). */
	inflationError: "Enter a rate from 0.00% to 20.00% a year.",
	rules:
		"Assumes today's EPF rules for every year. Nothing is taken out before the retirement age.",
};

/** Without a salary saved (copy §11's line; the card's title and button are drafts, §27). */
export const NO_SALARY = {
	title: "Add your salary for EPF",
	line: "Add your salary to include EPF contributions. Items that don't depend on salary still show.",
	button: "Add your salary",
};

/** With nothing on What you own that projects (copy §11's line; the link is a draft, §27). */
export const NOTHING = {
	line: "Add what you own to see it here.",
	link: "Go to What you own",
};

/** The result (copy §12). */
export const RESULT = {
	/** The card's heading and the figure's label. */
	at: (age: number) => `At ${age}, in today's money`,
	range: (low: Sen, high: Sen) => `Between ${amount(low)} and ${amount(high)}`,
	nominal: (sen: Sen) => `In ringgit of that year: about ${amount(sen)}`,
	notAbove:
		"Your retirement age has to be above your age. Change it to see a projection.",
	before55: (at55: Sen, at60: Sen) =>
		`EPF keeps growing by dividends only: about ${amount(at55)} at 55 and ${amount(at60)} at 60, when it can be taken out.`,
	benchmarkOnly60:
		"EPF's benchmark is for age 60, so it shows only when the retirement age is 60.",
	above75:
		"EPF contributions stop at 75; after that it grows by dividends only.",
	/** EPF alone beside its benchmarks at 60. Draft (§27). */
	epfAlone: (low: Sen, high: Sen) =>
		`EPF on its own at 60: between ${amount(low)} and ${amount(high)}.`,
	benchmarkSource: (year: number) =>
		`EPF's benchmarks at 60 (KWSP, ${year} figure)`,
	benchmarks: {
		basic: "Basic Savings",
		adequate: "Adequate Savings",
		enhanced: "Enhanced Savings",
	},
	/** Past the most a figure shows. Draft (§27), as What you own's. */
	beyond:
		"Some figures here reach RM 1,000,000,000,000 and stop there: past what this page works out.",
	/** brand.md's line next to a projection, word for word. */
	estimate:
		"This is an estimate, not a prediction. It uses the assumptions shown, and real results will differ.",
};

/** The chart and the table by age (copy §12). */
export const CHART = {
	label: (age: number) => `Projection to ${age}`,
	start: (age: number) => `Now, ${age}`,
	end: (age: number) => `Retire at ${age}`,
	/** The figures' names under the chart: the table's columns. */
	lines: { low: "Low", median: "Middle", high: "High" },
	/** What each mark is (copy §12's legend, put as one line). Draft (§27). */
	key: "Line: everything included, middle. Shaded: low to high.",
	keyTiers: (year: number) =>
		`Dashed: EPF's benchmarks at 60 (KWSP, ${year} figure).`,
	tiers: {
		basic: (amount: Sen) => `Basic Savings ${shortRinggit(amount)}`,
		adequate: (amount: Sen) => `Adequate Savings ${shortRinggit(amount)}`,
		enhanced: (amount: Sen) => `Enhanced Savings ${shortRinggit(amount)}`,
	},
	reader: "Age",
	age: (age: number) => `Age ${age}`,
	/** What the age reader announces; the first age is the values as typed, not a projection. */
	reading: (
		r: { age: number; low: string; median: string; high: string },
		projected: boolean,
	) =>
		projected
			? `Age ${r.age}: low about ${r.low}, middle about ${r.median}, high about ${r.high}`
			: `Age ${r.age}: low ${r.low}, middle ${r.median}, high ${r.high}`,
	table: {
		caption: "By age, in today's money",
		columns: { age: "Age", low: "Low", median: "Middle", high: "High" },
	},
};

/** The sources' titles (drafts, §27); Your map's for EPF's and DOSM's files. */
export const SOURCES = {
	wages: (year: number) => `Salaries and Wages Survey Report, ${year}`,
};
