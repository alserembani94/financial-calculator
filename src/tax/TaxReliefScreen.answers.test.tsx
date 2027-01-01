// Tax relief with donations, the TP1 question and zakat (#329), the whole page in English: every
// expected word typed from docs/research/tax-relief-copy.md (§3, §4, §5, §8, §9, §10). The cases
// are ./test/answers-cases.tsx; the Malay twin is TaxReliefScreen.answers.ms.test.tsx.

import { vi } from "vitest";
import { answersCases } from "./test/answers-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

answersCases({
	path: "/tax-relief",
	add: "Add a relief",
	save: "Save",
	saveChanges: "Save changes",
	amount: (year) => `Paid in ${year}`,
	edit: (name) => `Edit ${name}`,
	year: "Financial year",
	limitsTitle: "Limits used",
	donations: "Donations",
	donationsHint:
		"Money given to a body LHDN has approved, or to the government. Only counted when you file.",
	donationsNote:
		"Money given to a person, or to a fund LHDN hasn't approved, doesn't count. Keep the official receipt.",
	kind: "What kind?",
	approved:
		"To an LHDN-approved body (up to 10% of your taxed pay for the year)",
	government: "To the government or a local council (no limit)",
	errorKind: "Please choose what kind",
	errorEmpty: "Please enter the amount",
	donationLimit: (salaryYear, cap) => `10% of ${salaryYear} is ${cap}`,
	donationNoSalary: "The 10% limit is worked out once your salary is saved.",
	limitsDonations: (used, cap) =>
		`Donations to approved bodies: ${used} of ${cap} (10% of taxed pay for the year)`,
	limitsDonationsNoSalary: (amount) =>
		`Donations to approved bodies: ${amount}`,
	limitsDonationsGov: (amount) =>
		`Donations to the government or a local council: ${amount}, no limit`,
	reached: "Limit reached",
	over: (over) => `${over} above the limit isn't counted`,
	here: (name, amount) => `Added here: ${name}, ${amount}`,
	tp1Question: "Did you give your employer Form TP1 for these?",
	tp1Yes: "Yes",
	tp1No: "No",
	tp1NotSure: "Not sure",
	tp1What:
		"Form TP1 is the form you give your employer so that monthly PCB counts reliefs such as insurance, medical costs or childcare.",
	tp1NotSureNote:
		"Worked out as No. Your employer's payroll team can tell you.",
	tp1Donations:
		"Donations can't go on Form TP1, so they only count when you file.",
	resultTp1Yes:
		"Your reliefs are already in your monthly PCB through Form TP1, so a refund here comes only from donations and from zakat paid outside payroll.",
	resultNone: "No refund from what's entered here.",
	pcbYear: "PCB for the year",
	pcbSalary: (pcb) =>
		`From Salary: ${pcb} a month; the year is the 12 deductions LHDN's method makes, each rounded up to 5 sen`,
	pcbTp1: (pcb) =>
		`${pcb} a month with the reliefs on your Form TP1; the year is the 12 deductions LHDN's method makes, each rounded up to 5 sen`,
	pcbZakat: (pcb, zakat) =>
		`${pcb} a month, less ${zakat} of zakat your employer takes; the year is the 12 deductions LHDN's method makes, each rounded up to 5 sen`,
	zakat: "Zakat",
	zakatIntro: "Zakat comes off the tax itself, as a rebate.",
	zakatQuestion: "How is it paid?",
	zakatPayroll: "Through my employer (from my salary or Form TP1)",
	zakatSelf: "I pay it myself",
	zakatSalaryRow:
		"Income (pendapatan) From your salary breakdown RM 108.50 a month × 12",
	zakatSalaryName: "Income \\(pendapatan\\)",
	zakatTotals: {
		payroll:
			"Zakat in 2026 RM 1,302.00 Through your employer RM 1,302.00 Already in your lower PCB, so it doesn't add to a refund.",
		self: "Zakat in 2026 RM 1,302.00 Paid yourself RM 1,302.00 Comes off your tax when you file, up to your tax for the year.",
		unanswered:
			"Zakat in 2026 RM 1,302.00 RM 1,302.00, not counted until you choose how it's paid",
	},
	zakatChange: {
		button: "Change the figure for 2026",
		field: "Paid in 2026",
		zero: "Enter RM 0 if you didn't pay it in 2026.",
		doneSalary:
			"Changed here. From your salary, it's RM 108.50 a month in 2026.",
		doneLine: "Changed here. Commitments still shows RM 120.00 a month.",
		toSalary: "Use Salary's figure",
		toCommitments: "Use the Commitments figure",
	},
	zakatOnce: {
		tile: "Zakat paid once",
		hint: "Such as fitrah, savings or EPF withdrawal zakat",
		regular:
			"Do you pay this every month or year? Add it in Commitments instead.",
		which: "Which kind of zakat?",
		kinds: [
			"Fitrah",
			"Savings (wang simpanan)",
			"Gold (emas)",
			"Shares and investments (saham)",
			"Digital assets (aset digital)",
			"Business (perniagaan)",
			"EPF withdrawal (KWSP)",
			"Arrears (qadha)",
			"ASNB Class B zakat",
			"Other zakat",
		],
		asnbHint:
			"Use the year on the receipt. ASB's zakat for 2026 was taken on 1 January 2027, so it counts in 2027.",
		kwsp: "KWSP gives a receipt for zakat it takes from your Simpanan Shariah dividend, but we found no official statement that it lowers your tax, so it isn't counted here.",
		tabungHaji:
			"Tabung Haji pays zakat before sharing its profit. We found no official statement that you can claim it, so it isn't counted here.",
		cardRow:
			'EPF withdrawal (KWSP) Through my employer (from my salary or Form TP1) Added under "Paid in 2026" RM 600.00',
	},
	zakatMany: [
		"Zakat",
		"Zakat comes off the tax itself, as a rebate.",
		"Tabung Savings (wang simpanan) RM 3,000.00 a year",
		"Tabung: How is it paid? I pay it myself Tabung: Change the figure for 2026 RM 3,000.00",
		"Business (perniagaan) RM 150.00 every 3 months × 4",
		"Business (perniagaan): How is it paid? Through my employer (from my salary or Form TP1) Business (perniagaan): Change the figure for 2026 RM 600.00",
		"Fitrah RM 120.00 a year Fitrah: Change the figure for 2026 RM 120.00",
		"Zakat in 2026 RM 3,720.00",
		"Through your employer RM 600.00 Already in your lower PCB, so it doesn't add to a refund. If you declared this late in the year, your refund may be higher.",
		"Paid yourself RM 3,120.00 Comes off your tax when you file, up to your tax for the year.",
		"Your zakat is more than your tax for the year. The extra isn't refunded.",
	],
	taxAfterNote: "After your reliefs, donations and rebates",
	taxAfterNoteZakat:
		"After your reliefs, donations and rebates, including zakat",
	sourcesChecked: "Checked 12 December 2026.",
	ppzSource:
		"PPZ, Zakat on income, and the nisab for each year (opens in a new tab)",
	ppzChecked: "Checked 5 November 2026.",
	formBe:
		"LHDN, Form BE 2025 explanatory notes: zakat and fitrah (opens in a new tab) ASNB, Zakat Khultah (Class B) (opens in a new tab) Checked 1 January 2027.",
	working: "How this is worked out",
	rebates: {
		none: "Less rebates",
		self: "Less rebates (RM400)",
		withSpouse: "Less rebates (RM800)",
		zakat: "Less rebates (zakat)",
	},
	workingRows: (
		[
			salary,
			donations,
			total,
			reliefs,
			chargeable,
			tax,
			rebates,
			after,
			pcb,
			refund,
		],
		rebatesLabel,
	) =>
		[
			`Salary for the year (RM 6,000.00 × 12) ${salary}`,
			`Less donations ${donations}`,
			`Total income ${total}`,
			`Less tax reliefs ${reliefs}`,
			`Chargeable income ${chargeable}`,
			`Tax at 2026 rates ${tax}`,
			`${rebatesLabel} ${rebates}`,
			`Tax after reliefs ${after}`,
			`PCB for the year ${pcb}`,
			`Possible refund ${refund}`,
			"Salary only: no bonus, allowances or other income.",
		].join(" "),
	advice:
		/\b(?:top up|remaining|left to|use your|more to claim|unused|you should)\b/i,
});
