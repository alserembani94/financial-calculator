// Your map's words (#88): "What does the projection say?" (#64, W1-W8) and the field's label, help
// and error from "How is EPF retirement savings now asked for, saved and cleared?" (#61). The
// projection returns figures and codes only; this file turns them into the lines people read.
// Every string is whole, for translation, and checked against docs/brand.md.

import {
	formatBasisPoints,
	formatRinggit,
	type ProjectionReading,
	type Sen,
} from "#/design-system";
import type { BasicSavings, Publisher, Savings, Side } from "#/projection";
import { formatDate } from "#/site/language";

/** The page's top (W8). */
export const PAGE = {
	back: "Back to your salary",
	heading: "Your map",
	intro:
		"Each measure next to a published benchmark, with its own signal. Nothing is added up into a score.",
	/**
	 * After the intro, only while the net worth card shows (#319, copy §29, owner question 4 (a),
	 * approved 2026-12-14): the card has no benchmark, so no signal, and the intro stays true.
	 */
	netWorth:
		"Net worth, at the end, is What you own's figure: it has no benchmark, so it has no signal.",
	/**
	 * Under the projection (copy §14; spec #306, story 6; decision #280, 1): the Simulator tries
	 * other figures, while Your map keeps EPF's own assumptions.
	 */
	simulator: "Try your own figures in the Simulator",
} as const;

/**
 * The field card (#63) and the field (#61): its label and help change at 55, when the accounts
 * do. `from55` is whether the age is 55 or more.
 */
export const FIELD = {
	heading: "Your EPF retirement savings",
	label: (from55: boolean) =>
		from55 ? "Akaun 55 and Akaun Emas now" : "Akaun Persaraan now",
	help: (from55: boolean) =>
		from55
			? "Add the two together."
			: "Shown on the KWSP app's home screen and under Simpanan, or in i\u2060-\u2060Akaun.",
	overLimit: "Enter an amount up to RM5,000,000",
	/** Below 0: the field keeps a minus sign as typed (#436). Draft. */
	negative: "Enter an amount of RM0 or more",
	/**
	 * W7: the date the saved figure was entered, as an ISO date. `stale` is whether that's more
	 * than 6 months ago (#61, the same 6 months as Salary's age note).
	 */
	entered: (enteredOn: string, stale: boolean) =>
		stale
			? `Entered ${formatDate(enteredOn, "en")}. Your EPF statement may show a newer amount.`
			: `Entered ${formatDate(enteredOn, "en")}`,
	/** W7: the Option, which dividend record the projection uses (#90). */
	savings: {
		label: "Dividends for",
		conventional: "Conventional savings",
		syariah: "Syariah savings",
	},
	/**
	 * Saved under 55 and the age is now 55 or more: What you own moved the three accounts into
	 * Akaun 55 (#279, 12, word for word; it replaces #61's note).
	 */
	moved:
		"At 55 KWSP moved your three accounts into Akaun 55. Update these from i\u2060-\u2060Akaun.",
	/** Under the field once the figure is What you own's EPF too (copy §14). */
	alsoShown: "Also shown on What you own, with your other EPF accounts.",
	/** From 55, with no figure yet: copy §5's EPF line. */
	notEntered: "Not entered yet",
	/** From 55, the link to What you own's EPF form, which keeps the two accounts apart (copy §13). */
	editOnOwn: "Edit on What you own",
} as const;

/** The measure card's title (W2). */
export const MEASURE_TITLE = "EPF retirement savings at 60";

/** Whole ringgit, as "RM 691,000": the projected amounts (already rounded) and Basic Savings. */
const wholeRinggit = (sen: Sen) => formatRinggit(sen, { whole: true });

/** W2: the figure, from the low to the high scenario, already rounded. */
export const figure = (low: Sen, high: Sen) =>
	`About ${wholeRinggit(low)} to ${wholeRinggit(high)}`;

/** W2: the condition under the figure, with the year the person turns 60. */
export const condition = (yearAt60: number) =>
	`If your salary keeps today's buying power and EPF's rules stay as they are. In today's ringgit, in ${yearAt60}.`;

/** W3: the one signal's words, by the side the projection returns. Its tone is the screen's (`TONE`). */
export const SIGNAL: Record<Side, string> = {
	"above-all": "Above EPF's Basic Savings at 60 in all three scenarios",
	"below-all": "Below EPF's Basic Savings at 60 in all three scenarios",
	depends: "Above or below EPF's Basic Savings at 60, depending on dividends",
};

/**
 * W3: the Basic Savings line, always under the signal. `last` is EPF's last published figure (2030
 * in the release). In the last published year there's nothing left to rise to; after it, the
 * figure is EPF's latest published one and says so (#70).
 */
export function basicSavingsLine(basic: BasicSavings, last: BasicSavings) {
	const amount = wholeRinggit(basic.amount);
	if (basic.latestPublished)
		return `EPF sets Basic Savings as the amount for a basic retirement: ${amount} at 60, EPF's latest published figure, for ${basic.year}.`;
	if (basic.year >= last.year)
		return `EPF sets Basic Savings as the amount for a basic retirement: ${amount} at 60 in ${basic.year}.`;
	return `EPF sets Basic Savings as the amount for a basic retirement: ${amount} at 60 in ${basic.year}, rising to ${wholeRinggit(last.amount)} by ${last.year}.`;
}

/** A rate in basis points as a percentage with two decimals: 520 is "5.20%". */
const twoDecimals = formatBasisPoints;
/** A rate in basis points to one decimal: 177 is "1.8%". */
const oneDecimal = (bp: number) => `${(Math.round(bp / 10) / 10).toFixed(1)}%`;

/**
 * A tier's amount in a chart label, short form (W4): RM 270k, or RM 1.3m from what would read as
 * RM 1000k. Chart labels only; everywhere else amounts are written in full.
 * Not `formatRinggit`: this is display-only, and W4's "k" and "m" aren't Intl's compact "K" and "M".
 */
function shortRinggit(sen: Sen) {
	const thousands = Number((sen / 100_000).toFixed(1));
	return thousands >= 1_000
		? `RM\u00a0${Number((sen / 100_000_000).toFixed(2))}m`
		: `RM\u00a0${thousands}k`;
}

/**
 * W4: the path chart's words. `rates` are the scenarios' dividends in basis points, so the line
 * labels follow the savings chosen (#90).
 */
export const CHART = {
	label: (age: number) =>
		`Your EPF retirement savings from age ${age} to 60, in today's ringgit`,
	start: (age: number) => `Now, ${age}`,
	lines: (rates: { low: number; median: number; high: number }) => ({
		low: `Low dividend, ${twoDecimals(rates.low)}`,
		median: `Median, ${twoDecimals(rates.median)}`,
		high: `High, ${twoDecimals(rates.high)}`,
	}),
	tiers: {
		basic: (amount: Sen) => `Basic ${shortRinggit(amount)}`,
		adequate: (amount: Sen) => `Adequate ${shortRinggit(amount)}`,
		enhanced: (amount: Sen) => `Enhanced ${shortRinggit(amount)}`,
	},
	key: "Shaded: from the low to the high dividend. Line: the median. Dashed: EPF's tiers at 60.",
	table: {
		caption: "EPF retirement savings by age, in today's ringgit",
		columns: { age: "Age", low: "Low", median: "Median", high: "High" },
	},
	/** The age reader's name, and the heading over the figures under the chart (#69). */
	reader: "Age",
	age: (age: number) => `Age ${age}`,
	/**
	 * What the age reader announces (#69), with "about" before projected amounts (W4 rule 1). The
	 * first age is savings now as entered, not a projection, so it has no "about".
	 */
	reading: (
		{ age, low, median, high }: ProjectionReading,
		projected: boolean,
	) =>
		projected
			? `Age ${age}: low about ${low}, median about ${median}, high about ${high}`
			: `Age ${age}: low ${low}, median ${median}, high ${high}`,
} as const;

/** W5: brand.md's standard line next to a projection, always visible. */
export const ESTIMATE =
	"This is an estimate, not a prediction. It uses the assumptions shown, and real results will differ.";

/** W6: "How this is worked out", folded. */
export const WORKING = {
	heading: "How this is worked out",
	salary: (salary: Sen) =>
		`Your salary stays at ${formatRinggit(salary)} a month in today's ringgit, rising with prices until 60.`,
	rules: (rulesYear: number) =>
		`EPF's ${rulesYear} contribution rates for every year.`,
	accounts:
		"Until 55, 75% of contributions go to Akaun Persaraan. From 55, all of them go to Akaun Emas. Akaun Sejahtera and Akaun Fleksibel aren't counted.",
	dividends: (
		rates: { low: number; median: number; high: number },
		savings: Savings,
		years: { from: number; to: number },
	) => {
		const [low, median, high] = [rates.low, rates.median, rates.high].map(
			twoDecimals,
		);
		return savings === "syariah"
			? `Dividends of ${low}, ${median} and ${high}: the lowest, median and highest EPF declared for Syariah savings from ${years.from} to ${years.to}. Past dividends don't promise future ones.`
			: `Dividends of ${low}, ${median} and ${high}: the lowest, median and highest EPF declared for conventional savings from ${years.from} to ${years.to}. Past dividends don't promise future ones.`;
	},
	halfYear: "Each year's contributions earn half a year's dividend.",
	prices: (inflation: number, years: { from: number; to: number }) =>
		`Prices rise ${oneDecimal(inflation)} a year, the average of DOSM's consumer price index from ${years.from} to ${years.to}. Today's ringgit takes that rise out.`,
	sources: {
		/** A data file's publisher as the file records it ("EPF", "DOSM"), as each language names it. */
		publisher: (publisher: Publisher) => publisher,
		/** W6 names the conventional note; the Syariah one names its record too (#90). */
		dividends: (savings: Savings, years: { from: number; to: number }) =>
			savings === "syariah"
				? `Dividend rates for Syariah savings, ${years.from} to ${years.to}`
				: `Dividend rates, ${years.from} to ${years.to}`,
		basicSavings: (year: number) => `Retirement Income Adequacy, ${year}`,
		prices: (years: { from: number; to: number }) =>
			`Consumer Price Index, ${years.from} to ${years.to}`,
	},
} as const;

/** W7: the states that replace the measure card. */
export const STATES = {
	noSavings: (from55: boolean) =>
		from55
			? "Add your Akaun 55 and Akaun Emas above to see where your EPF retirement savings could be by 60."
			: "Add your Akaun Persaraan above to see where your EPF retirement savings could be by 60.",
	/**
	 * From 55 with the figure shown, not a field (#311): it's entered on What you own, which the
	 * link above opens (builder Q10). Draft (§19).
	 */
	noSavingsOnOwn:
		"Add your Akaun 55 and Akaun Emas on What you own to see where your EPF retirement savings could be by 60.",
	/** `from75` is whether the age is 75 or more, when no EPF is paid at all. */
	sixtyOrOver: (from75: boolean) =>
		from75
			? "No projection from 60: EPF's tiers are measured at 60. From 75 no EPF is paid."
			: "No projection from 60: EPF's tiers are measured at 60. From 60 you pay no EPF and your employer pays 4%.",
	empty: {
		title: "Your map starts from your salary",
		body: "Add your salary and age, and Your map shows where your EPF retirement savings could be by 60, next to EPF's Basic Savings.",
		link: "Add your salary",
	},
} as const;
