// The Simulator (#317) in English: every expected word typed from docs/research/what-you-own-copy.md
// (§11, §12 and §27's drafts). The cases are in ./test, imported below; the Malay twin is
// SimulatorScreen.ms.test.tsx.

import { vi } from "vitest";
import { GOAL_SEEKING_EN } from "./test/guards";
import { pageCases } from "./test/page-cases";
import type { PageWords } from "./test/page-setup";
import { whatIfCases } from "./test/what-if-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

const W: PageWords = {
	path: "/simulator",
	heading: "Simulator",
	intro:
		"Try a retirement age, a salary increase and an amount to compare with, using what you've added on What you own. Everything is in today's money. Your map keeps EPF's own assumptions.",
	privacy:
		"What you enter stays on this device. Petawang doesn't send it anywhere.",
	settings: "Your settings",
	retire: "Retirement age",
	retireHelp: (age) => `Above your age (${age}), up to 100.`,
	retireError: "Enter a whole number of years, from 1 to 100.",
	raise: "Salary increase a year",
	raiseHelp:
		"For reference: the median monthly wage of Malaysian citizens was RM 2,940.00 in 2025 (DOSM). Not a forecast.",
	raiseNote:
		"With a rise below inflation, your salary buys less each year as prices go up. That's why EPF here can be lower than on What you own, which keeps your salary at today's buying power.",
	inflation: "Inflation a year",
	inflationHelp:
		"Used to show everything in today's money. Starts at 1.77%: the average of DOSM's yearly inflation rates from 2016 to 2025.",
	sources: "About DOSM's figures",
	rules:
		"Assumes today's EPF rules for every year. Nothing is taken out before the retirement age.",
	at: (age) => `At ${age}, in today's money`,
	range: (low, high) => `Between ${low} and ${high}`,
	nominal: (amount, year) =>
		`In the ringgit of ${year}, before inflation is taken out: about ${amount}`,
	moreThan: "More than",
	nominalBeyond: (year) =>
		`In the ringgit of ${year}, before inflation is taken out: more than RM 1,000,000,000,000`,
	chartBeyond: "More than RM 1,000,000,000,000",
	lessThan: "Less than",
	nominalLess: (year) =>
		`In the ringgit of ${year}, before inflation is taken out: less than RM 1,000`,
	beyond:
		"Some figures here reach RM 1,000,000,000,000 and stop there: past what this page works out.",
	count: (n, fromSalary) =>
		n === 0
			? "Adds up EPF from your salary only."
			: `Adds up ${n === 1 ? "1 entry" : `${n} entries`} from What you own${fromSalary ? ", and EPF from your salary" : ""}.`,
	skipped:
		"Things such as property and vehicles, and entries without a rate, aren't projected.",
	fromZero:
		"What you own has no EPF savings yet, so EPF here starts from RM 0.00 and adds only the contributions from your salary.",
	fromZeroLink: "Add your EPF savings on What you own",
	chart: (age) => `Projection to ${age}`,
	end: (age) => `Retire at ${age}`,
	key: "Solid line: the middle estimate for everything included. Shaded: low to high.",
	keyAlso: "Dotted line: EPF on its own, every account, middle estimate.",
	key55: "The line at 55: when EPF savings can first be taken out.",
	keyTiers:
		"Short marks at 60: EPF's benchmarks (KWSP, 2026 figure), set against EPF retirement savings as on Your map (Akaun Persaraan), not every account or the total.",
	also: "EPF on its own",
	benchmarkSource: "EPF's benchmarks at 60 (KWSP, 2026 figure)",
	benchmarks: ["Basic Savings", "Adequate Savings", "Enhanced Savings"],
	epfAlone: (low, high) =>
		`EPF on its own at 60, every account: between ${low} and ${high}.`,
	yourMap: (low, high) =>
		`EPF's benchmarks are set against EPF retirement savings, as on Your map: Akaun Persaraan only, on EPF's own assumptions. At 60 that's between ${low} and ${high}.`,
	yourMapNone:
		"EPF's benchmarks are set against EPF retirement savings, as on Your map: Akaun Persaraan only, not this total.",
	notAbove:
		"Your retirement age has to be above your age. Change it to see a projection.",
	before55: (at55, at60) =>
		`EPF keeps growing by dividends only: about ${at55} at 55 and ${at60} at 60, when it can be taken out.`,
	benchmarkOnly60:
		"EPF's benchmark is for age 60, so it shows only when the retirement age is 60.",
	above75:
		"EPF contributions stop at 75; after that it grows by dividends only.",
	tableCaption: "By age, in today's money",
	columns: ["Age", "Low", "Middle", "High"],
	estimate:
		"This is an estimate, not a prediction. It uses the assumptions shown, and real results will differ.",
	noSalary: {
		title: "Add your salary for EPF",
		line: "Add your salary to include EPF contributions. Items that don't depend on salary still show.",
		noAge: "Add your salary and age to see projections here.",
		button: "Add your salary",
	},
	blocked:
		"This browser isn't saving details, so what you change here stays only while this tab is open.",
	newer:
		"These settings were saved by a newer version of Petawang, so what you change here stays only while this tab is open.",
	// #318: copy §11, §12 and §13, and §28's drafts.
	compare: "Amount to compare with (optional)",
	compareHelp:
		"Any amount you have in mind, such as what you'd like to have by then, in today's money. The chart marks it and shows the age it's reached. Petawang doesn't say whether it's enough.",
	compareError: "Enter an amount above RM 0.00, up to RM 100,000,000.00.",
	compareRemove: "Remove the amount",
	compareLine: (amount) => `Amount to compare: ${amount}`,
	reached: (age) => `Reached at ${age} in the middle scenario.`,
	notReached: (age) => `Not reached by ${age} in the middle scenario.`,
	reachedNow: (age) =>
		`Already at or above it now, and stays there to ${age} in the middle scenario.`,
	yourAmount: "Your amount",
	yourAmountAbove: "Your amount, above the chart",
	keyCompare: "Dashed line across: your amount to compare with.",
	keyCompareAbove:
		"Your amount to compare with is far above these figures, so it's named at the top of the chart, with no line.",
	reset: "Go back to What you own's figures",
	allOff: "Nothing is added up: every box under What's in it is off.",
	parts: {
		heading: "What's in it",
		include: (name) => `Include ${name}`,
		columns: {
			include: "Counted in the total",
			now: "Now",
			at: (age) => `At ${age}, middle estimate`,
		},
		monthly: (amount) => `Adding ${amount} a month`,
		extra: (amount) => `Plus a what-if ${amount} a month`,
		less: "Less than RM 1,000",
		beyond: "More than RM 1,000,000,000,000",
		noRate: "No rate yet",
		epfInvest: "i\u2060-\u2060Invest units aren't in this projection.",
		out: "Not in the total.",
		epfBasis: "Based on EPF's dividends, 2016 to 2025",
		bankBasis:
			"Based on commercial banks' average conventional savings rate (BNM), 2016 to 2025",
		whatIf: (rate) => `At a what-if rate of ${rate} a year`,
		noRecord: "No public record: add a rate here or on What you own",
		notProjected: (names) => `Not projected: ${names}`,
		sspn: "SSPN savings are usually taken out for a child's education.",
		edit: "Edit on What you own",
		editLabel: (name) => `Edit on What you own: ${name}`,
		tryOther: "Try other numbers here",
		tryOtherLabel: (name) => `Try other numbers here: ${name}`,
		extraLabel: "Extra a month",
		rateLabel: "Rate a year",
		note: "Only for trying out here: What you own keeps its own figures.",
		extraError: (most) => `Enter an amount from RM 0.00 to ${most} a month.`,
		rateError: (min, max) => `Enter a rate from ${min} to ${max} a year.`,
		epfMinimum:
			"EPF Konvensional savings have a legal minimum dividend of 2.50% a year.",
		yearLimit: (yearly) =>
			`That's ${yearly} a year. EPF's limit for voluntary contributions such as i-Simpan is RM 100,000.00 a year.`,
		epfYearCap:
			"In this projection, voluntary contributions are counted only up to EPF's yearly limit of RM 100,000.00.",
		names: {
			epf: "EPF",
			bank: "Bank account",
			house: "Property",
			unitTrust: "Unit trust",
		},
	},
	// Words a goal-seeking or signalling line would use: none is on the page (ADR-0011).
	forbidden: GOAL_SEEKING_EN,
};

pageCases(W);
whatIfCases(W);
