// Projections on What you own (#316) in English: every expected word typed from
// docs/research/what-you-own-copy.md (§5, §10 and §25's drafts). The cases are
// ./test/projection-cases.tsx; the Malay twin is WhatYouOwnScreen.projection.ms.test.tsx.

import { vi } from "vitest";
import { projectionCases } from "./test/projection-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

projectionCases({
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
	atRange: (age, low, high, basis) =>
		`At ${age}: about ${low} to ${high} in today's money, on ${basis}`,
	atOwn: (age, amount, rate) =>
		`At ${age}: about ${amount} in today's money, at your rate of ${rate} a year`,
	atDeposit: (age, amount, rate) =>
		`At ${age}: about ${amount} in today's money, at the deposit's rate of ${rate} a year, renewed at it`,
	basis: {
		asnb: "ASB's own record, 2016 to 2025",
		asnbClassB: "ASB's own record less 2.57% zakat (Class B), 2016 to 2025",
		th: "Tabung Haji's own record, 2019 to 2025",
		sspn: "SSPN's own record, 2016 to 2025",
		bank: "commercial banks' average conventional savings rate (BNM), 2016 to 2025",
		epf: "EPF's dividends, 2016 to 2025",
	},
	needsRate: (age) => `Add your own rate to see it at ${age}`,
	needsDepositRate: (age) => `Add the deposit's rate to see it at ${age}`,
	latest: {
		asnb: "ASB paid 5.75 sen a unit for 2025 (PNB, 19 December 2025)",
		th: "Tabung Haji paid 3.50% for 2025 (Tabung Haji, 18 March 2026)",
		sspn: "SSPN paid 4.10% for 2025 (PTPTN, 6 May 2026)",
	},
	latestClassB:
		"ASB paid 5.75 sen a unit for 2025 before zakat (PNB, 19 December 2025)",
	below: (rate, inflation) =>
		`In today's money this falls, because ${rate} is below the inflation figure used (${inflation}).`,
	belowRecord: (rate, inflation) =>
		`In today's money this falls, because even the record's highest rate, ${rate}, is below the inflation figure used (${inflation}).`,
	epfMinimum:
		"EPF Konvensional savings have a legal minimum dividend of 2.50% a year.",
	uses: (age) => `Projections use retirement age ${age}.`,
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
	beyond: (age) =>
		`At ${age}: more than RM 1,000,000,000,000.00 in today's money, past what this page works out`,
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
	rateScheme: "Please enter a rate from 0.00% to 50.00% a year.",
});
