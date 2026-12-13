// The Simulator (#317) in English: every expected word typed from docs/research/what-you-own-copy.md
// (§11, §12 and §27's drafts). The cases are ./test/page-cases.tsx; the Malay twin is
// SimulatorScreen.ms.test.tsx.

import { vi } from "vitest";
import { pageCases } from "./test/page-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

pageCases({
	path: "/simulator",
	heading: "Simulator",
	intro:
		"Try a retirement age and a salary increase, using what you've added on What you own. Everything is in today's money. Your map keeps EPF's own assumptions.",
	privacy:
		"What you enter stays on this device. Petawang doesn't send it anywhere.",
	settings: "Your settings",
	retire: "Retirement age",
	retireHelp: (age) => `Above your age (${age}), up to 100.`,
	retireError: "Enter a whole number of years, up to 100.",
	raise: "Salary increase a year",
	raiseHelp:
		"For reference: the median monthly wage of Malaysian citizens was RM 2,940.00 in 2025 (DOSM). Not a forecast.",
	inflation: "Inflation a year",
	inflationHelp:
		"Used to show everything in today's money. Starts at 1.77%: the average of DOSM's yearly inflation rates from 2016 to 2025.",
	rules:
		"Assumes today's EPF rules for every year. Nothing is taken out before the retirement age.",
	at: (age) => `At ${age}, in today's money`,
	range: (low, high) => `Between ${low} and ${high}`,
	nominal: (amount) => `In ringgit of that year: about ${amount}`,
	chart: (age) => `Projection to ${age}`,
	end: (age) => `Retire at ${age}`,
	key: "Line: everything included, middle. Shaded: low to high.",
	keyTiers: "Dashed: EPF's benchmarks at 60 (KWSP, 2026 figure).",
	benchmarkSource: "EPF's benchmarks at 60 (KWSP, 2026 figure)",
	benchmarks: ["Basic Savings", "Adequate Savings", "Enhanced Savings"],
	epfAlone: (low, high) => `EPF on its own at 60: between ${low} and ${high}.`,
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
		button: "Add your salary",
	},
	nothing: "Add what you own to see it here.",
	nothingLink: "Go to What you own",
	blocked:
		"This browser isn't saving details, so what you change here stays only while this tab is open.",
});
