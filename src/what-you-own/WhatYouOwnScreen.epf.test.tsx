// EPF on What you own, and the one figure it shares with Your map (#311), in English: every
// expected word typed from docs/research/what-you-own-copy.md (§5, §10.2, §10.3, §14) and its §19
// drafts. The cases are in ./test, imported below; the Malay twin is WhatYouOwnScreen.epf.ms.test.tsx.

import { vi } from "vitest";
import { epfCases } from "./test/epf-cases";
import type { EpfWords } from "./test/epf-setup";
import { epfSharedCases } from "./test/epf-shared-cases";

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

const W: EpfWords = {
	path: "/what-you-own",
	mapPath: "/map",
	listHeading: "What you own",
	hero: "Net worth",
	heroLine: (own, owe) => `What you own ${own}, minus what you owe ${owe}`,
	withoutEpf: "Without EPF",
	heroLeft: "Left after saving and investing, this month",
	add: "Add what you own",
	pickerTitle: "What do you want to add?",
	moneyGroup: "Money and schemes",
	edit: "Edit",
	save: "Save",
	cancel: "Cancel",
	back: "Back to the choices",
	remove: "Remove",
	epfName: "EPF",
	epfLine: "Persaraan, Sejahtera and Fleksibel",
	notEntered: "Not entered yet",
	editNotEntered: "Edit EPF, not entered yet",
	editLabel: (value) => `Edit EPF, ${value}`,
	monthYear: (month, year) => `${MONTHS[month - 1]} ${year}`,
	total: "Total",
	intro:
		"As your KWSP app shows them. Your map projects Akaun Persaraan to 60 from this figure.",
	intro55:
		"As your KWSP app shows them. Your map projects Akaun 55 and Akaun Emas, added together, to 60.",
	persaraan: "Akaun Persaraan",
	sejahtera: "Akaun Sejahtera",
	fleksibel: "Akaun Fleksibel",
	akaun55: "Akaun 55",
	emas: "Akaun Emas",
	note: "EPF always stays on the list. If an account is empty, leave it blank.",
	age: "Your age",
	ageHelp: "EPF's accounts change at 55, so the form needs it.",
	monthly: "Voluntary contribution a month (optional)",
	monthlyHelp:
		"Only what you add yourself, on top of your salary's EPF, which comes from Salary.",
	route: "How it's paid",
	topup: "i\u2060-\u2060Topup, through your employer's payroll",
	simpan: "i\u2060-\u2060Simpan, paid by you",
	yearLimit: (yearly) =>
		`That's ${yearly} a year. EPF's limit for voluntary contributions such as i\u2060-\u2060Simpan is RM 100,000.00 a year.`,
	invest: "Value of i\u2060-\u2060Invest units (optional)",
	investHelp:
		"What the units you bought through i\u2060-\u2060Invest are worth. That money left Akaun Persaraan, so it isn't in the accounts above or the EPF total.",
	investHelp55:
		"What the units you bought through i\u2060-\u2060Invest are worth. They aren't in the accounts above or the EPF total.",
	investAsAt: "i\u2060-\u2060Invest units as at",
	moved:
		"At 55 KWSP moved your three accounts into Akaun 55. Update these from i\u2060-\u2060Akaun.",
	combined:
		"This is one figure for Akaun 55 and Akaun Emas together, as it was given. If you know each account's balance, enter them on their own.",
	errAccount: (typed) =>
		`${typed} is more than this page can keep (RM 5,000,000.00 an account).`,
	errMonthly: (typed) =>
		`${typed} is more than this page can keep (RM 100,000.00 a month).`,
	errItem: (typed) =>
		`${typed} is more than this page can keep (RM 100,000,000.00 an item).`,
	errRoute: "Please choose how it's paid.",
	errAgeRequired: "Enter your age",
	errAgeRange: "Enter an age from 15 to 99",
	errAgeNotWhole: "Enter your age in whole years",
	errNegative: "Please enter an amount of RM 0.00 or more.",
	accountsLine: (p, s, f) => `Persaraan ${p} · Sejahtera ${s} · Fleksibel ${f}`,
	accounts55Line: (a, e) => `Akaun 55 ${a} · Akaun Emas ${e}`,
	voluntaryLine: (amount, route) => `Adding ${amount} a month through ${route}`,
	investLine: (value, monthYear) =>
		`Also i\u2060-\u2060Invest units: ${value}, as at ${monthYear}. Not in the EPF total.`,
	mapTile: "EPF retirement savings",
	dividends: "Dividends for",
	conventional: "Conventional savings",
	syariah: "Syariah savings",
};

epfCases(W);
epfSharedCases(W);
