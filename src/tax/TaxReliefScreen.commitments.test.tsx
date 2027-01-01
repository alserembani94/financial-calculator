// Tax relief with Commitments lines (#330), the whole page in English: every expected word typed
// from docs/research/tax-relief-copy.md (§6, §7, §9). The cases are ./test/commitments-cases.tsx;
// the Malay twin is TaxReliefScreen.commitments.ms.test.tsx.

import { vi } from "vitest";
import { commitmentsCases } from "./test/commitments-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

commitmentsCases({
	path: "/tax-relief",
	commitmentsPath: "/commitments",
	heading: "From Commitments",
	toCheck: (n) => (n === 1 ? "1 line to check" : `${n} lines to check`),
	checked: "Checked",
	unanswered: "Not counted until you choose.",
	countsAs: "Counts as",
	columns: (year) => ["Line", `In ${year}`, "Counts as"],
	monthly: (monthly) => `${monthly} a month × 12`,
	change: (year) => `Change the figure for ${year}`,
	changeField: (year) => `Paid in ${year}`,
	changeDone: (monthly) =>
		`Changed here. Commitments still shows ${monthly} a month.`,
	halfYearly: "RM 600.00 every 6 months × 2",
	halfYearlyChanged:
		"Changed here. Commitments still shows RM 600.00 every 6 months.",
	reset: "Use the Commitments figure",
	today: (year) =>
		`These are your commitments today. If ${year} was different, change the figure for ${year}.`,
	noRelief:
		"Car, personal and study loans, cards, buy now pay later, other loans, rent, road tax and property charges have no tax relief.",
	zakat:
		'Zakat lines are counted once, as a rebate, under "How is your zakat paid?".',
	empty: "Nothing saved in Commitments yet.",
	emptyLink: "Add your commitments",
	save: "Save",
	cancel: "Cancel",
	lifeAnswer: "Life insurance or family takaful",
	medicalAnswer: "Medical or education insurance",
	insuranceNone: "Doesn't count: car, home, travel or other",
	childcareAnswer: "Childcare at a registered TASKA, TADIKA or care centre",
	sportsAnswer: "Sports: gym or training fees",
	plainNone: "Doesn't count",
	mainReliefs: [
		"Medical treatment",
		"Parents' and grandparents' care",
		"Course fees for yourself",
		"Books, gadgets and internet",
		"Sports",
		"Childcare",
		"Life insurance or family takaful",
		"Medical or education insurance",
		"SSPN savings",
		"Private Retirement Scheme (PRS)",
		"Voluntary EPF",
	],
	donationChoices: [
		"To an LHDN-approved body (up to 10% of your taxed pay for the year)",
		"To the government or a local council (no limit)",
	],
	limitsCommitments: (name, amount) => `From Commitments: ${name}, ${amount}`,
	limitsHere: (name, amount) => `Added here: ${name}, ${amount}`,
	add: "Add a relief",
	lifeTile: "Life insurance or family takaful",
	donationsTile: "Donations",
	rider:
		"A life policy with a medical rider: the rider's premium counts as medical insurance. Your insurer's yearly statement shows the split.",
	sheetNote: (name) => `Your ${name} from Commitments already counts here.`,
	year: "Financial year",
	advice:
		/\b(?:top up|remaining|left to|use your|more to claim|unused|you should)\b/i,
});
