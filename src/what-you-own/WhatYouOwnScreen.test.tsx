// What you own (#307), the whole page in English: every expected word typed from
// docs/research/what-you-own-copy.md (§2, §5, §9, §10, §14) and its §17 drafts. The cases are
// ./test/page-cases.tsx; the Malay twin is WhatYouOwnScreen.ms.test.tsx.

import { vi } from "vitest";
import { pageCases } from "./test/page-cases";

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

pageCases({
	path: "/what-you-own",
	title: "What you own · Petawang",
	heading: "What you own",
	intro:
		"What you have in accounts, schemes and investments, and the things you own, against what you owe.",
	privacy:
		"What you enter stays on this device. Petawang doesn't send it anywhere.",
	hero: "Net worth",
	heroLine: (own, owe) => `What you own ${own}, minus what you owe ${owe}`,
	withoutEpf: "Without EPF",
	listHeading: "What you own",
	empty: "Start with EPF, then add a bank account or anything else you own.",
	add: "Add what you own",
	full: "You've added 50 items, the most this page keeps. Remove one to add another.",
	blocked:
		"This browser isn't saving details, so what you add here stays only while this tab is open.",
	pickerTitle: "What do you want to add?",
	groups: [
		[
			"Money and schemes",
			[
				["Bank account", "Savings or current account"],
				["Fixed deposit", "Money placed for a fixed time"],
				["EPF", "Persaraan, Sejahtera and Fleksibel"],
				["ASNB unit trust", "ASB, ASM and other ASNB funds"],
				["Tabung Haji", "Savings with Lembaga Tabung Haji"],
				["SSPN", "Education savings with PTPTN"],
				["PRS", "Private Retirement Scheme"],
			],
		],
		[
			"Investments",
			[
				["Unit trust", "Other unit trust funds"],
				["Shares, ETFs or REITs", "On Bursa Malaysia or abroad"],
				["Gold", "Bars, coins or a gold account"],
				["Other investment", "Anything not listed above"],
			],
		],
		[
			"Things",
			[
				["Property", "House, flat or land"],
				["Vehicle", "Car or motorbike"],
				["Other thing you own", "Jewellery, money lent and more"],
			],
		],
	],
	epfName: "EPF",
	notEntered: "Not entered yet",
	epfEditNotEntered: "Edit EPF, not entered yet",
	cancel: "Cancel",
	back: "Back to the choices",
	name: "Name (optional)",
	nameHelp: "Anything that helps you tell it apart.",
	value: "Value",
	valueThing: "What it would sell for today",
	valueThingHelp: "Your own estimate.",
	asAt: "As at",
	asAtHelp: "The month this value was true. This month unless you change it.",
	month: "Month",
	year: "Year",
	monthName: (month) => MONTHS[month - 1],
	save: "Save",
	edit: "Edit",
	editLabel: (name, value) => `Edit ${name}, ${value}`,
	remove: "Remove",
	removeLabel: (name, value) => `Remove ${name}, ${value}`,
	removeConfirm: (name) => `Remove ${name}?`,
	keep: "Keep",
	asAtLine: (monthYear) => `As at ${monthYear}`,
	monthYear: (month, year) => `${MONTHS[month - 1]} ${year}`,
	errorEmpty: "Please enter the value, or remove this item.",
	errorZero: "Please enter an amount above RM 0.00, or remove this item.",
	errorEmptyAdding: "Please enter the value.",
	errorZeroAdding: "Please enter an amount above RM 0.00.",
	errorTooLarge: (typed) =>
		`${typed} is more than this page can keep (RM 100,000,000.00 an item).`,
	errorFuture: "Please choose this month or earlier.",
	units: "Units",
	grams: "Grams",
	priceUnit: "Price a unit",
	priceGram: "Price a gram",
	unitsHelp:
		"Up to 4 decimal places. Type the price you see today, in ringgit: Petawang doesn't look prices up.",
	total: "Total",
	unitsLine: (units, price) =>
		units === "1" ? `1 unit at ${price}` : `${units} units at ${price}`,
	gramsLine: (grams, price) => `${grams} g at ${price} a gram`,
	errorNotNumber: "Please enter a number, such as 20 or 12.5.",
	errorDecimals: "Please use up to 4 decimal places.",
	errorNotAboveZero: "Please enter a number above 0.",
	errorTotalZero:
		"The total is less than RM 0.01. Please check both numbers, or remove this item.",
	errorTotalZeroAdding:
		"The total is less than RM 0.01. Please check both numbers.",
});
