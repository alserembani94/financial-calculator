// Tax relief's Other reliefs, kinds and year changes (#328), the whole page in English: every
// expected word typed from docs/research/tax-relief-copy.md (§7, §8, §9). The cases are
// ./test/other-cases.tsx; the Malay twin is TaxReliefScreen.other.ms.test.tsx.

import { vi } from "vitest";
import { otherCases } from "./test/other-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

const OTHER_2025 = [
	"You're a registered disabled person (OKU)",
	"Your spouse is a registered disabled person (OKU)",
	"Equipment for a disabled family member",
	"Breastfeeding equipment",
	"EV charger or composter",
	"Alimony to a former wife",
];

otherCases({
	path: "/tax-relief",
	heading: (year) => `Paid in ${year}`,
	add: "Add a relief",
	question: "What did you pay for?",
	other: "Other reliefs",
	back: "Back to the reliefs",
	otherTiles: {
		2025: OTHER_2025,
		2026: [
			...OTHER_2025.slice(0, 4),
			"EV charger, composter, food-waste grinder or home CCTV",
			"Tourist attractions and cultural events",
			"Alimony to a former wife",
		],
	},
	amount: (year) => `Paid in ${year}`,
	save: "Save",
	cancel: "Cancel",
	edit: (name) => `Edit ${name}`,
	remove: "Remove this entry",
	removeYes: "Remove",
	kind: "What kind?",
	errorKind: "Please choose what kind",
	errorZero: "Please enter an amount above RM 0.00",
	medical: "Medical treatment",
	dental: /^Dental check-ups and treatment, up to RM\s1,000$/,
	dentalShort: "Dental",
	vaccination: /^Vaccination, up to RM\s1,000$/,
	vaccinationShort: "Vaccination",
	subLimit: "Within it, dental up to RM 1,000",
	subReached: "Dental: its RM 1,000.00 limit reached",
	disabledSelf: "You're a registered disabled person (OKU)",
	yes: "Yes, I'm registered",
	fixed: "Fixed amount RM 7,000 a year",
	disabledSpouse: "Your spouse is a registered disabled person (OKU)",
	yesSpouse: "Yes, registered",
	spouseNotApplied:
		"Spouse relief doesn't apply to the status saved on Salary, so a yes here counts nothing.",
	notApplied:
		"Not counted: spouse relief doesn't apply to the status saved on Salary.",
	disabledInPcb:
		"PCB here counts the disabled person's relief, as payroll does once your employer knows. If your employer doesn't, your payslip's PCB is higher, and more could come back when you file.",
	tourism: "Tourist attractions and cultural events",
	notThisYear: (year) => `Not a relief in ${year}`,
	notThisYearNote: (year) => `Kept, but not counted for ${year}.`,
	alimony: "Alimony to a former wife",
	spouseFromSalary:
		"Your spouse relief from Salary already uses RM 4,000.00 of the RM 4,000.00.",
	sheetSpouseFromSalary:
		"Your spouse relief from Salary already uses the whole RM 4,000, so alimony adds nothing to your reliefs.",
	limitsTitle: "Limits used",
	limitsEmpty:
		"Nothing added yet. Each relief shows here with its limit once you add it.",
	row: (used, cap) => `${used} of ${cap}`,
	reached: "Limit reached",
	over: (over) => `${over} above the limit isn't counted`,
	here: (name, amount) => `Added here: ${name}, ${amount}`,
	year: "Financial year",
	advice: /\b(?:top up|remaining|left to|use your|more to claim|unused)\b/i,
});
