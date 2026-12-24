// Projections on What you own (#316) in English: every expected word typed from
// docs/research/what-you-own-copy.md (§5, §10 and §25's drafts). The cases are
// in ./test, imported below; the Malay twin is WhatYouOwnScreen.projection.ms.test.tsx.

import { vi } from "vitest";
import { projectionCases } from "./test/projection-cases";
import type { ProjectionWords } from "./test/projection-setup";
import { rateCases } from "./test/rate-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

const W: ProjectionWords = {
	path: "/what-you-own",
	listHeading: "What you own",
	save: "Save",
	edit: (name, value) => `Edit ${name}, ${value}`,
	names: {
		asnb: "ASNB unit trust",
		th: "Tabung Haji",
		prs: "PRS",
		epf: "EPF",
		fd: "Fixed deposit",
	},
	atRange: (low, high, basis) => [
		`About ${low} to ${high}`,
		`Projected on ${basis}`,
	],
	atOwn: (amount, rate) => [
		`About ${amount}`,
		`Projected at your rate of ${rate} a year`,
	],
	atDeposit: (amount, rate) => [
		`About ${amount}`,
		`Projected at the deposit's rate of ${rate} a year, renewed at it`,
	],
	basis: {
		asnb: "ASB's distributions and bonuses, 2017 to 2026",
		asnbClassB:
			"ASB's distributions and bonuses less 2.57% zakat (Class B), 2017 to 2026",
		th: "Tabung Haji's profit distributions, 2019 to 2025",
		sspn: "SSPN's dividends, 2016 to 2025",
		bank: "commercial banks' average conventional savings rate (BNM), 2016 to 2025",
		epf: "EPF's dividends, 2016 to 2025",
	},
	needsRate: (age) => `Add your own rate to see it at ${age}`,
	needsDepositRate: (age) => `Add the deposit's rate to see it at ${age}`,
	latest: {
		asnb: "ASB's distribution and bonus for 2026 was 6.00 sen a unit (PNB, 17 December 2026)",
		th: "Tabung Haji's profit distribution for 2025 was 3.50% (Tabung Haji, 18 March 2026)",
		sspn: "SSPN's dividend for 2025 was 4.10% (PTPTN, 6 May 2026)",
	},
	latestClassB:
		"ASB's distribution and bonus for 2026 was 6.00 sen a unit before zakat (PNB, 17 December 2026)",
	below: (rate, inflation) =>
		`In today's money this falls, because ${rate} is below the inflation figure used (${inflation}).`,
	belowRecord: (rate, inflation) =>
		`In today's money this falls, because even the record's highest rate, ${rate}, is below the inflation figure used (${inflation}).`,
	epfYearCap:
		"In this projection, voluntary contributions are counted only up to EPF's yearly limit of RM 100,000.00.",
	epfMinimum:
		"EPF Konvensional savings have a legal minimum dividend of 2.50% a year.",
	uses: (age) => `Projections use retirement age ${age}.`,
	changeAge: "Change the retirement age on the Simulator",
	todaysMoney:
		"Amounts in today's money are what they would buy now, with prices rising 1.8% a year.",
	noAge: "Projections need the age saved with your salary.",
	noAgeLink: "Add your salary",
	ageReached: (age, retire) =>
		`Your age saved on Salary (${age}) has reached or passed the retirement age used (${retire}), so nothing is projected.`,
	ageReachedEpf: (age, retire) =>
		`The age given in EPF's form (${age}) has reached or passed the retirement age used (${retire}), so nothing is projected.`,
	epfNoSalary:
		"Without a salary saved, this leaves out the EPF contributions from your salary.",
	epfInvest: "i\u2060-\u2060Invest units aren't in this projection.",
	atOne: (amount, basis) => [`About ${amount}`, `Projected on ${basis}`],
	atLess: (basis) => ["Less than RM 1,000", `Projected on ${basis}`],
	atLessOwn: (rate) => [
		"Less than RM 1,000",
		`Projected at your rate of ${rate} a year`,
	],
	beyond: "More than RM 1,000,000,000,000",
	beyondNote: "The projection is past what this page works out.",
	needsAge: "Needs your age",
	reached: "Retirement age reached",
	ownRate: "Your rate a year (optional)",
	ownRateHelp:
		"Petawang doesn't suggest one. Without it, this isn't projected.",
	ownRateHelpRecord: (basis) => `Leave empty to use ${basis}.`,
	backToRecord: "Use the published record",
	classB: "Class B, paid after zakat?",
	classBHelp:
		"Some ASNB accounts receive their distribution after zakat is deducted.",
	yes: "Yes",
	no: "No",
	rateMarket: "Please enter a rate from −50.00% to 50.00% a year.",
	rateScheme: "Please enter a rate from 0.00% to 15.00% a year.",
};

projectionCases(W);
rateCases(W);
