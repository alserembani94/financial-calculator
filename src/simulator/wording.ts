// The Simulator's English text (#317, #318): the strings from docs/research/what-you-own-copy.md
// §11, §12 and §13, word for word, but for the few marked draft, which are in the copy's §27 (#317)
// and §28 (#318) for the owner's review. The figures come from ./project.ts; these only turn them into the lines people read. Every
// string is whole, for translation, with its Malay twin in ./wording.ms.ts.
//
// No string says what the person should do, sets a target, or works out what would reach an amount
// (ADR-0001, ADR-0011).

import { formatBasisPoints, formatRinggit, type Sen } from "#/design-system";
import { SHOWN_TO } from "#/projection";
import type { Span } from "#/projection/data";
import { PROJECTION_MAX } from "#/projection/item";
import { COMPARE_MAX } from "./limits";

/** A tier's amount in a chart label, short form, as Your map's (W4): RM 290k, or RM 1.3m. */
function shortRinggit(sen: Sen) {
	const thousands = Number((sen / 100_000).toFixed(1));
	return thousands >= 1_000
		? `RM ${Number((sen / 100_000_000).toFixed(2))}m`
		: `RM ${thousands}k`;
}

/**
 * A projected amount in the result's lines, in whole ringgit: the screen passes it already rounded
 * to RM1,000, as Your map shows its projections (W1; PM317-5).
 */
const amount = (sen: Sen) => formatRinggit(sen, { whole: true });

/**
 * A rounded amount with "about": one that rounds below RM1,000 reads "less than RM 1,000", never
 * "about RM 0" (CR438-1, QA438-1). Draft.
 */
const about = (sen: Sen) =>
	sen < SHOWN_TO ? `less than ${amount(SHOWN_TO)}` : `about ${amount(sen)}`;

/** "1 entry", "3 entries". */
const entries = (n: number) => (n === 1 ? "1 entry" : `${n} entries`);

/** The top of the page (copy §11). */
export const PAGE = {
	heading: "Simulator",
	/** Copy §11's intro, word for word (#318: the amount to compare with is on the page). */
	intro:
		"Try a retirement age, a salary increase and an amount to compare with, using what you've added on What you own. Everything is in today's money. Your map keeps EPF's own assumptions.",
	/** brand.md's line, word for word. */
	privacy:
		"What you enter stays on this device. Petawang doesn't send it anywhere.",
	/** Storage blocked or full. Draft (§27), from copy §14's. */
	blocked:
		"This browser isn't saving details, so what you change here stays only while this tab is open.",
	/** A newer build's record, which this one won't write over (QA317-3). Draft (§27). */
	newer:
		"These settings were saved by a newer version of Petawang, so what you change here stays only while this tab is open.",
};

/** The settings (copy §11). */
export const SETTINGS = {
	heading: "Your settings",
	retire: "Retirement age",
	retireHelp: (age: number) => `Above your age (${age}), up to 100.`,
	/** A typing guard's error. Draft (§27); the lower bound since a minus can be typed (#436, QA436-3). */
	retireError: "Enter a whole number of years, from 1 to 100.",
	raise: "Salary increase a year",
	/**
	 * DOSM's citizens' median as a dated fact. Draft (§27): copy §11's line gives two years and the
	 * rise between them, which waits for a citizens' figure for the earlier year (owner question).
	 */
	raiseHelp: (amount: Sen, year: number) =>
		`For reference: the median monthly wage of Malaysian citizens was ${formatRinggit(amount)} in ${year} (DOSM). Not a forecast.`,
	/**
	 * Why EPF here can be below What you own's at the 0% start (CR317-2, PM317-2; owner question 2).
	 * Draft (§27).
	 */
	raiseNote:
		"With a rise below inflation, your salary buys less each year as prices go up. That's why EPF here can be lower than on What you own, which keeps your salary at today's buying power.",
	/** A typing guard's error. Draft (§27); the lower bound since a minus can be typed (#436, QA436-3). */
	raiseError: "Enter a rise from 0.00% to 20.00% a year.",
	inflation: "Inflation a year",
	inflationHelp: (rate: number, years: Span) =>
		`Used to show everything in today's money. Starts at ${formatBasisPoints(rate)}: the average of DOSM's yearly inflation rates from ${years.from} to ${years.to}.`,
	/** A typing guard's error. Draft (§27); the lower bound since a minus can be typed (#436, QA436-3). */
	inflationError: "Enter a rate from 0.00% to 20.00% a year.",
	/** The amount to compare with (copy §11; #318; ADR-0011): the person's own figure, never a target. */
	compare: "Amount to compare with (optional)",
	compareHelp:
		"Any amount you have in mind, such as what you'd like to have by then, in today's money. The chart marks it and shows the age it's reached. Petawang doesn't say whether it's enough.",
	/** A typing guard's error (decision #280, 15). Draft (§28). */
	compareError: `Enter an amount above ${formatRinggit(0)}, up to ${formatRinggit(COMPARE_MAX)}.`,
	compareRemove: "Remove the amount",
	/** The fold with the sources of the reference figures above it, all DOSM's (#526). Draft. */
	sources: "About DOSM's figures",
	/** With the estimate line under the chart (#526). */
	rules:
		"Assumes today's EPF rules for every year. Nothing is taken out before the retirement age.",
};

/** Without a salary saved (copy §11's line; the card's title and button are drafts, §27). */
export const NO_SALARY = {
	title: "Add your salary for EPF",
	line: "Add your salary to include EPF contributions. Items that don't depend on salary still show.",
	/** With no age anywhere, nothing shows, so §11's second sentence isn't true (QA317-1). Draft (§27). */
	noAge: "Add your salary and age to see projections here.",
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
	/** The screen shows it only when its ends differ as rounded (CR438-1). */
	range: (low: Sen, high: Sen) =>
		low < SHOWN_TO
			? `Between ${about(low)} and ${about(high)}`
			: `Between ${amount(low)} and ${amount(high)}`,
	/**
	 * Before the figure, when the middle estimate reached `PROJECTION_MAX` and stopped there: the
	 * figure reads "More than RM 1,000,000,000,000", and the range isn't shown (#438). Draft.
	 */
	moreThan: "More than",
	/** Before the figure, when the middle estimate rounds below RM1,000: "Less than RM 1,000" (CR438-1). Draft. */
	lessThan: "Less than",
	/** Copy §12's line in plainer words, with the calendar year (PM317-5). Draft (§27). */
	nominal: (sen: Sen, year: number) =>
		`In the ringgit of ${year}, before inflation is taken out: ${about(sen)}`,
	/** The same past `PROJECTION_MAX` in ringgit of that year only (#438). Draft. */
	nominalBeyond: (year: number) =>
		`In the ringgit of ${year}, before inflation is taken out: more than ${amount(PROJECTION_MAX)}`,
	/** What the total adds up (PM317-4), beside the list of what's in it (#318). Drafts (§27). */
	count: (n: number, fromSalary: boolean) =>
		n === 0
			? "Adds up EPF from your salary only."
			: fromSalary
				? `Adds up ${entries(n)} from What you own, and EPF from your salary.`
				: `Adds up ${entries(n)} from What you own.`,
	/** With entries that aren't projected. Draft (§27). */
	skipped:
		"Things such as property and vehicles, and entries without a rate, aren't projected.",
	notAbove:
		"Your retirement age has to be above your age. Change it to see a projection.",
	/** The amount to compare with beside the total (copy §12). */
	compare: (sen: Sen) => `Amount to compare: ${formatRinggit(sen)}`,
	/**
	 * The first age from which the middle scenario stays at or above it (copy §12; CR318-1): a fact,
	 * never a judgement.
	 */
	reached: (age: number) => `Reached at ${age} in the middle scenario.`,
	/** Already at or above it at the person's age, and staying there (CR318-1). Draft (§28). */
	reachedNow: (age: number) =>
		`Already at or above it now, and stays there to ${age} in the middle scenario.`,
	notReached: (age: number) => `Not reached by ${age} in the middle scenario.`,
	/** Every include box off, in the result's place. Draft (§28). */
	allOff: "Nothing is added up: every box under What's in it is off.",
	before55: (at55: Sen, at60: Sen) =>
		`EPF keeps growing by dividends only: about ${amount(at55)} at 55 and ${amount(at60)} at 60, when it can be taken out.`,
	benchmarkOnly60:
		"EPF's benchmark is for age 60, so it shows only when the retirement age is 60.",
	above75:
		"EPF contributions stop at 75; after that it grows by dividends only.",
	/** EPF alone, the dotted line, at 60. Draft (§27): says it counts every account (CR317-3). */
	epfAlone: (low: Sen, high: Sen) =>
		`EPF on its own at 60, every account: between ${amount(low)} and ${amount(high)}.`,
	/**
	 * What EPF's benchmarks are set against: EPF retirement savings, as Your map works them out
	 * (CONTEXT.md; ADR-0007), so the two pages give one figure (PM317-1, CR317-3). Drafts (§27).
	 */
	yourMap: (low: Sen, high: Sen, from55: boolean) =>
		`EPF's benchmarks are set against EPF retirement savings, as on Your map: ${from55 ? "Akaun 55 and Akaun Emas" : "Akaun Persaraan"} only, on EPF's own assumptions. At 60 that's between ${amount(low)} and ${amount(high)}.`,
	/** The same without Your map's figure (no EPF savings or no salary saved). */
	yourMapNone: (from55: boolean) =>
		`EPF's benchmarks are set against EPF retirement savings, as on Your map: ${from55 ? "Akaun 55 and Akaun Emas" : "Akaun Persaraan"} only, not this total.`,
	/** With a salary saved and no EPF on What you own (PM317-3; owner question 5). Drafts (§27). */
	fromZero: `What you own has no EPF savings yet, so EPF here starts from ${formatRinggit(0)} and adds only the contributions from your salary.`,
	fromZeroLink: "Add your EPF savings on What you own",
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
	/** The dotted line's name under the chart: copy §12's legend. */
	also: "EPF on its own",
	/** What each mark is (copy §12's legend, one line a mark). Drafts (§27), plainer (PM317-5). */
	key: "Solid line: the middle estimate for everything included. Shaded: low to high.",
	keyAlso: "Dotted line: EPF on its own, every account, middle estimate.",
	/** The amount to compare with's mark on the chart (copy §12). */
	yourAmount: "Your amount",
	/** Its line in the chart's key. Draft (§28). */
	keyCompare: "Dashed line across: your amount to compare with.",
	/**
	 * An amount far above the projection (CR318-9): named at the top of the chart, with no line, so
	 * the projection keeps its height. Drafts (§28).
	 */
	yourAmountAbove: "Your amount, above the chart",
	keyCompareAbove:
		"Your amount to compare with is far above these figures, so it's named at the top of the chart, with no line.",
	/** The rule at 55 (CR317-15). Draft (§27). */
	key55: "The line at 55: when EPF savings can first be taken out.",
	keyTiers: (year: number) =>
		`Short marks at 60: EPF's benchmarks (KWSP, ${year} figure), set against EPF retirement savings as on Your map (Akaun Persaraan), not every account or the total.`,
	tiers: {
		basic: (amount: Sen) => `Basic Savings ${shortRinggit(amount)}`,
		adequate: (amount: Sen) => `Adequate Savings ${shortRinggit(amount)}`,
		enhanced: (amount: Sen) => `Enhanced Savings ${shortRinggit(amount)}`,
		/** On a narrow chart, beside the mark: the names are in the list under the chart. */
		short: (amount: Sen) => shortRinggit(amount),
	},
	reader: "Age",
	age: (age: number) => `Age ${age}`,
	/**
	 * Under the chart, once in place of low, middle and high when all three stopped at
	 * `PROJECTION_MAX`, and across the table's row (PM438-1, QA438-2). Draft.
	 */
	beyond: `More than ${amount(PROJECTION_MAX)}`,
	/** What the age reader announces; the first age is the values as typed, not a projection. */
	reading: (
		r: {
			age: number;
			low: string;
			median: string;
			high: string;
			also?: string;
			/** The cap, when all three stopped there (PM438-1). Draft. */
			beyond?: string;
		},
		projected: boolean,
	) =>
		r.beyond !== undefined
			? r.also === undefined
				? `Age ${r.age}: low, middle and high more than ${r.beyond}`
				: `Age ${r.age}: low, middle and high more than ${r.beyond}; EPF on its own about ${r.also}`
			: projected
				? r.also === undefined
					? `Age ${r.age}: low about ${r.low}, middle about ${r.median}, high about ${r.high}`
					: `Age ${r.age}: low about ${r.low}, middle about ${r.median}, high about ${r.high}; EPF on its own about ${r.also}`
				: r.also === undefined
					? `Age ${r.age}: low ${r.low}, middle ${r.median}, high ${r.high}`
					: `Age ${r.age}: low ${r.low}, middle ${r.median}, high ${r.high}; EPF on its own ${r.also}`,
	table: {
		caption: "By age, in today's money",
		columns: { age: "Age", low: "Low", median: "Middle", high: "High" },
	},
};

/**
 * The sources' titles (drafts, §27); Your map's for EPF's and DOSM's files. DOSM's report title is
 * its English one, in Malay too, marked as in English (CR317-6).
 */
export const SOURCES = {
	wages: (year: number) => `Salaries and Wages Survey Report, ${year}`,
};

/**
 * What's in it (copy §13; #318; #284, 7 and 9): every entry on What you own, and EPF from the salary
 * alone, with its include box, its value now and its basis, a link to change it on What you own, and
 * what-if figures that stay here.
 */
export const PARTS = {
	heading: "What's in it",
	/** Puts every what-if figure back (copy §11; #284, 9), at the top of this list (QA318-1). */
	reset: "Go back to What you own's figures",
	/** The include box's name for screen readers; the entry's name shows. */
	include: (name: string) => `Include ${name}`,
	/** The table's columns (#521's wording table; #527). */
	columns: {
		include: "Counted in the total",
		item: "Item",
		now: "Now",
		at: (age: number) => `At ${age}, middle estimate`,
		tryOther: "Try other numbers",
	},
	/** Under the name: What you own's amount a month (EPF's voluntary contribution). Draft (#527). */
	monthly: (sen: Sen) => `Adding ${formatRinggit(sen)} a month`,
	/** Under it: the what-if extra. Draft (#527). */
	extra: (sen: Sen) => `Plus a what-if ${formatRinggit(sen)} a month`,
	/** Its figure at the retirement age, rounded as the result's (#438, #527). */
	at: (sen: Sen) =>
		sen >= PROJECTION_MAX
			? `More than ${amount(PROJECTION_MAX)}`
			: sen < SHOWN_TO
				? `Less than ${amount(SHOWN_TO)}`
				: amount(sen),
	/** In its place, on an entry with no rate to project at. Draft (#527). */
	noRate: "No rate yet",
	/** With its box off. Draft (§28). */
	out: "Not in the total.",
	/**
	 * A published record, named as What you own names it (its `PROJECTION.basis`, with the years).
	 * Draft (§28): copy §13's "EPF's last 10 years of dividends" and the like, with the record's own
	 * years, as Tabung Haji's starts in 2019.
	 */
	record: (basis: string) => `Based on ${basis}`,
	own: (rate: number) => `At your rate of ${formatBasisPoints(rate)} a year`,
	whatIf: (rate: number) =>
		`At a what-if rate of ${formatBasisPoints(rate)} a year`,
	/** A fixed deposit at its own rate, as What you own says it. Draft (§28). */
	deposit: (rate: number) =>
		`At the deposit's rate of ${formatBasisPoints(rate)} a year, renewed at it`,
	noRecord: "No public record: add a rate here or on What you own",
	/** A fixed deposit without its rate. Draft (§28). */
	noDepositRate: "Add the deposit's rate here or on What you own",
	/** Under the table: the things on What you own, by name (#521's wording table; #527). */
	notProjected: (names: string) => `Not projected: ${names}`,
	/**
	 * On an SSPN entry, which stays in the total like any scheme (#451): what it's usually for, a
	 * fact about the scheme, never what to do with it. Draft.
	 */
	sspn: "SSPN savings are usually taken out for a child's education.",
	edit: "Edit on What you own",
	/** The link's name for screen readers, beginning with what it shows. Draft (§28). */
	editLabel: (name: string) => `Edit on What you own: ${name}`,
	tryOther: "Try other numbers here",
	/**
	 * Its name for screen readers, and its fields' group's, beginning with what it shows, so five
	 * entries' buttons aren't five of the same (CR318-5). Draft (§28).
	 */
	tryOtherLabel: (name: string) => `Try other numbers here: ${name}`,
	extraLabel: "Extra a month",
	rateLabel: "Rate a year",
	note: "Only for trying out here: What you own keeps its own figures.",
	/**
	 * Typing guards' errors. Drafts (§28). The extra's most is RM 100,000.00, or for EPF what's left
	 * of the voluntary limit after What you own's voluntary amount (CR318-7).
	 */
	extraError: (max: Sen) =>
		`Enter an amount from ${formatRinggit(0)} to ${formatRinggit(max)} a month.`,
	rateError: (min: number, max: number) =>
		`Enter a rate from ${formatBasisPoints(min)} to ${formatBasisPoints(max)} a year.`,
};
