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

/** The page's top (W8). */
export const PAGE = {
	back: "Back to your salary",
	heading: "Your map",
	/**
	 * Under the h1. Since the overview (#419, CR419-4): most tiles have no benchmark, so it says
	 * where each figure comes from, and that a benchmark shows only where a public body publishes
	 * one. Owner wording question, build/419/fix.md.
	 */
	intro:
		"Each figure comes from the page that holds its detail. Where a public body publishes a benchmark, it's shown with its source. Nothing is added up into a score.",
} as const;

/** Whole ringgit, as "RM 691,000": the projected amounts and Basic Savings. */
const wholeRinggit = (sen: Sen) => formatRinggit(sen, { whole: true });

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

/**
 * W5: brand.md's standard line next to a projection. On Your map's EPF tile it follows the
 * assumptions line (`RETIRE.assumptions`, CR421-2), so "the assumptions shown" are shown.
 */
export const ESTIMATE =
	"This is an estimate, not a prediction. It uses the assumptions shown, and real results will differ.";

/**
 * W5's first sentence alone, word for word: next to the EPF tile's figure below 28rem (RE421-1, RE421-2),
 * where the assumptions aren't shown, so "the assumptions shown" would be false there.
 */
export const ESTIMATE_SHORT = "This is an estimate, not a prediction.";

/** W6: the working's source notes, as the EPF tile (#421) and the Simulator name them. */
export const WORKING = {
	sources: {
		/** A data file's publisher as the file records it ("EPF", "DOSM"), as each language names it. */
		publisher: (publisher: Publisher) => publisher,
		/** The dividend record's note; the Syariah one names its record (#90). */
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
	/** `from75` is whether the age is 75 or more, when no EPF is paid at all. */
	sixtyOrOver: (from75: boolean) =>
		from75
			? "No projection from 60: EPF's tiers are measured at 60. From 75 no EPF is paid."
			: "No projection from 60: EPF's tiers are measured at 60. From 60 you pay no EPF and your employer pays 4%.",
} as const;
