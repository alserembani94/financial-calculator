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
	zakatAmount: (zakat) => `Zakat, as a rebate: ${zakat}`,
	zakatQuestion: "How is your zakat paid?",
	zakatPayroll: "My employer takes it off my PCB (through payroll or Form TP1)",
	zakatSelf: "I pay it myself",
	zakatOnce:
		"Zakat comes off the tax itself, once: from Salary or from Commitments, not both.",
	zakatAmountUnanswered: (zakat) =>
		`Zakat: ${zakat}, not counted until you choose how it's paid`,
	zakatWorking: (monthly, months) => `${monthly} a month × ${months}`,
	zakatPayrollNote:
		"Your employer takes it with PCB, so your PCB is already lower by it, and it doesn't add to a refund.",
	zakatSelfNote:
		"It comes off the tax itself when you file, up to your tax for the year.",
	taxAfterNote: "After your reliefs, donations and rebates",
	taxAfterNoteZakat:
		"After your reliefs, donations and rebates, including zakat",
	sourcesChecked: "Checked 12 December 2026.",
	ppzSource:
		"PPZ, Zakat on income, and the nisab for each year (opens in a new tab)",
	ppzChecked: "Checked 5 November 2026.",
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
