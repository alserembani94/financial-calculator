// What you own (#307), the whole page in English: every expected word typed from
// docs/research/what-you-own-copy.md (§2, §5, §9, §10, §14) and its §17 drafts. The cases are
// in ./test, imported below; the Malay twin is WhatYouOwnScreen.ms.test.tsx.

import { vi } from "vitest";
import { keptCases } from "./test/kept-cases";
import { notesCases } from "./test/notes-cases";
import { pageCases } from "./test/page-cases";
import type { PageWords } from "./test/page-setup";
import { unitsCases } from "./test/units-cases";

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

const W: PageWords = {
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
		"This browser isn't saving details, so what you add here stays only while this tab is open. Changing the language reloads the page, so it would be lost.",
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
	noteButton: "What is this?",
	noteName: (kind) => `What is this? ${kind}`,
	guides: "More in the Savings and investments guides",
	guidesHref: "/savings-and-investments",
	newTab: "(opens in a new tab)",
	notes: {
		"Bank account": {
			note: "Money in a savings or current account. You can take it out any day. PIDM protects deposits up to RM 250,000.00 per depositor at each member bank.",
			check: ["Is the bank licensed?", "Bank Negara Malaysia's list"],
		},
		"Fixed deposit": {
			note: "Money placed with a bank for a fixed time at a fixed rate. Taking it out early can cost some of the interest or profit.",
			// The guide's own line, as the bank account's (CR309-2, #309).
			check: ["Is the bank licensed?", "Bank Negara Malaysia's list"],
		},
		EPF: {
			note: "Your EPF savings, by account, as the KWSP app shows them. Your salary's contributions are worked out from Salary.",
		},
		"ASNB unit trust": {
			note: "Units in a fund run by Amanah Saham Nasional Berhad. Fixed-price funds stay at RM 1.00 a unit and pay a yearly distribution.",
		},
		"Tabung Haji": {
			note: "Savings with Lembaga Tabung Haji, which pays a yearly profit. Part may be kept for the hajj.",
		},
		SSPN: {
			note: "Savings for a child's higher education, run by PTPTN. It pays a yearly dividend, and what you put in can count for tax relief.",
		},
		PRS: {
			// Draft (#309): when there's no penalty, as the guide says.
			note: "A voluntary retirement fund. 70% stays until 55; 30% can be taken out once a year, from a year after joining, with an 8% tax penalty, or without one for housing or healthcare. What you put in can count for tax relief.",
			check: ["PRS providers:", "the Private Pension Administrator's list"],
		},
		"Unit trust": {
			note: "Units in a fund that pools many people's money. Its price goes up and down with what the fund holds.",
			check: [
				"Check a firm:",
				"the Securities Commission's Investment Checker",
			],
		},
		"Shares, ETFs or REITs": {
			note: "A part of a company, a fund or a property trust, bought and sold on a stock exchange. The price changes every trading day.",
			check: [
				"Check a firm:",
				"the Securities Commission's Investment Checker",
			],
		},
		Gold: {
			note: "Gold you hold, or gold kept for you in an account. Enter the grams and today's price a gram as you see it.",
		},
		"Other investment": {
			note: "An investment not in this list, such as crypto or a share in a private business.",
			check: [
				"Before you pay anyone:",
				"the Securities Commission's Investor Alert List",
			],
		},
		Property: {
			// §9's, with "If it has a loan on Commitments, link it." back with the link (#314).
			note: "A home or land you own, at your own estimate of what it would sell for today. If it has a loan on Commitments, link it.",
		},
		Vehicle: {
			note: "A car or motorbike you own, at your own estimate of what it would sell for today. If it has a loan on Commitments, link it.",
		},
		"Other thing you own": {
			note: "Something else you could sell, or money someone owes you.",
		},
	},
	epfName: "EPF",
	notEntered: "Not entered yet",
	epfEditNotEntered: "Edit EPF, not entered yet",
	cancel: "Cancel",
	back: "Back to the choices",
	name: "Name (optional)",
	nameHelp: "Anything that helps you tell it apart. Up to 40 characters.",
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
	tableHead: "Item As at Now At 60, in today's money Edit",
	needsAge: "Needs your age",
	noLoan: "No loan to take off",
	staleLine: (monthYear) => `Last updated ${monthYear}. Worth checking.`,
	monthYear: (month, year) => `${MONTHS[month - 1]} ${year}`,
	errorEmpty: "Please enter the value, or remove this item.",
	errorZero: "Please enter an amount above RM 0.00, or remove this item.",
	errorEmptyAdding: "Please enter the value.",
	errorZeroAdding: "Please enter an amount above RM 0.00.",
	errorNegative: "Please enter an amount of RM 0.00 or more.",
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
};

pageCases(W);
keptCases(W);
unitsCases(W);
notesCases(W);
