// Keeping What you own current (#315) in English: every expected word typed from
// docs/research/what-you-own-copy.md (§5, §9, §10, §14 and §24's drafts). The cases are
// ./test/current-cases.tsx; the Malay twin is WhatYouOwnScreen.current.ms.test.tsx.

import { vi } from "vitest";
import { currentCases } from "./test/current-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

const MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

currentCases({
	path: "/what-you-own",
	listHeading: "What you own",
	add: "Add what you own",
	save: "Save",
	value: "Value",
	edit: (name, value) => `Edit ${name}, ${value}`,
	editEpf: (value) => `Edit EPF, ${value}`,
	month: "Month",
	year: "Year",
	monthYear: (month, year) => `${MONTHS[month - 1]} ${year}`,
	monthName: (month) => MONTHS[month - 1],
	asAtLine: (monthYear) => `As at ${monthYear}`,
	staleLine: (monthYear) => `Last updated ${monthYear}. Worth checking.`,
	fd: ["Fixed deposit", "Money placed for a fixed time"],
	sspn: ["SSPN", "Education savings with PTPTN"],
	prs: ["PRS", "Private Retirement Scheme"],
	rate: "Rate a year (optional)",
	placed: "Placed in (optional)",
	matures: "Matures on (optional)",
	maturedNote:
		"The month the deposit matures. After that, Petawang assumes it's renewed at the same rate. You can change the rate or this month at any time.",
	notGiven: "Not given",
	rateLine: (rate) => `${rate} a year`,
	maturesLine: (monthYear) => `Matures in ${monthYear}`,
	maturedLine: (monthYear) =>
		`Matured on ${monthYear}; assumed renewed at the same rate`,
	paidIn: (year) => `Paid in so far in ${year} (optional)`,
	takenOut: (year) => `Taken out so far in ${year} (optional)`,
	paidInHelp: "Kept with its year.",
	paidInEpf: (year) =>
		`Voluntary contributions paid in so far in ${year} (optional)`,
	paidLine: (year, amount) => `Paid in so far in ${year}: ${amount}`,
	takenLine: (year, amount) => `Taken out so far in ${year}: ${amount}`,
	paidEpfLine: (year, amount) =>
		`Voluntary contributions paid in so far in ${year}: ${amount}`,
	newYear: (year) => `It's a new year: add what you've paid in for ${year}.`,
	errorFuture: "Please choose this month or earlier.",
	errorMaturesBefore: "Please choose a date after the deposit was placed.",
	errorRate: "Please enter a rate from 0.00% to 15.00% a year.",
	errorYearTooLarge: (typed) =>
		`${typed} is more than this page can keep (RM 100,000,000.00).`,
	errorNegative: "Please enter an amount of RM 0.00 or more.",
	blocked:
		"This browser isn't saving details, so what you add here stays only while this tab is open. Changing the language reloads the page, so it would be lost.",
});
