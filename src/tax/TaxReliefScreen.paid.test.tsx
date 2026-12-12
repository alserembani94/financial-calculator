// Tax relief with what was paid in the year (#327), the whole page in English: every expected word
// typed from docs/research/tax-relief-copy.md (§7, §8, §9, §13). The cases are ./test/paid-cases.tsx;
// the Malay twin is TaxReliefScreen.paid.ms.test.tsx.

import { vi } from "vitest";
import { paidCases } from "./test/paid-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

paidCases({
	path: "/tax-relief",
	heading: (year) => `Paid in ${year}`,
	empty: (year) =>
		`Nothing added yet. Add what you paid in ${year} for medical bills, courses, books and gadgets, donations and more.`,
	add: "Add a relief",
	sheetTitle: "Add a relief",
	question: "What did you pay for?",
	tiles: [
		[
			"Medical treatment",
			"For you, your spouse or your child: serious illness, fertility, vaccination, dental, check-ups and mental health, and a child's learning disability. Limit RM 10,000 a year",
		],
		[
			"Parents' and grandparents' care",
			"Medical treatment, special needs and carer costs. Money for their living costs doesn't count. Limit RM 8,000 a year",
		],
		[
			"Course fees for yourself",
			"Fees for your own studies at a recognised institution or body. Limit RM 7,000 a year",
		],
		[
			"Books, gadgets and internet",
			"Books, magazines and newspapers, a computer, phone or tablet for your own use, internet in your name, and self-enrichment courses. For you, your spouse or your child. Limit RM 2,500 a year",
		],
		[
			"Sports",
			"Equipment, facility rental, competition fees, and gym or training fees. For you, your spouse, your child or your parents. Limit RM 1,000 a year",
		],
		[
			"Childcare",
			"Fees at a registered TASKA or TADIKA for a child 6 or under, or at a registered care centre for a child 12 or under. Limit RM 3,000 a year",
		],
		[
			"Life insurance or family takaful",
			"Premiums for you, your spouse or your child, for policies not on Commitments. Limit RM 3,000 a year",
		],
		[
			"Medical or education insurance",
			"Premiums for you, your spouse or your child, for policies not on Commitments. For a medical rider, only the rider's premium counts. Limit RM 4,000 a year",
		],
		[
			"SSPN savings",
			"Deposits in the year less withdrawals, for your own child. Withdrawals for the child's higher education don't reduce it. Limit RM 8,000 a year",
		],
		[
			"Private Retirement Scheme (PRS)",
			"Contributions to a PRS, and deferred annuity premiums. Limit RM 3,000 a year",
		],
		[
			"Voluntary EPF",
			"Shares the EPF relief's RM 4,000 with the EPF from your salary. Above that, it can use life insurance's RM 3,000. Shares RM 4,000 with your EPF, then RM 3,000 with life insurance",
		],
		[
			"Donations",
			"Money given to a body LHDN has approved, or to the government. Only counted when you file.",
		],
	],
	amount: (year) => `Paid in ${year}`,
	name: "Name (optional)",
	save: "Save",
	saveChanges: "Save changes",
	cancel: "Cancel",
	back: "Back to the reliefs",
	edit: (name) => `Edit ${name}`,
	remove: "Remove this entry",
	removeConfirm: (name) => `Remove ${name}?`,
	removeYes: "Remove",
	removeKeep: "Keep",
	errorEmpty: "Please enter the amount",
	errorZero: "Please enter an amount above RM 0.00",
	saved: "Saved on this device.",
	blocked:
		"This browser isn't saving details, so what you add here lasts only while this tab is open.",
	limitsTitle: "Limits used",
	limitsEmpty:
		"Nothing added yet. Each relief shows here with its limit once you add it.",
	row: (used, cap) => `${used} of ${cap}`,
	reached: "Limit reached",
	over: (over) => `${over} above the limit isn't counted`,
	shared: "EPF and life insurance share RM 7,000.00 in all",
	here: (name, amount) => `Added here: ${name}, ${amount}`,
	spilled: (amount) =>
		`From voluntary EPF, above the EPF relief's limit: ${amount}`,
	epfFromSalary:
		"Your EPF from Salary already uses RM 4,000.00 of the RM 4,000.",
	limitsFromSalary:
		"Your EPF from Salary already uses RM 4,000.00 of the RM 4,000.00.",
	epfNoSalary:
		"Worked out as if no EPF comes from a salary. Save your salary to see the full split.",
	epfRow: "EPF (salary and voluntary)",
	epfLimit: "Shares RM 4,000 with your EPF, then RM 3,000 with life insurance",
	life: "Life insurance or family takaful",
	medicalInsurance: "Medical or education insurance",
	sports: "Sports",
	voluntaryEpf: "Voluntary EPF",
	year: "Financial year",
	noSalary: "Add your salary to see the tax",
	advice: /\b(?:top up|remaining|left to|use your|more to claim|unused)\b/i,
});
