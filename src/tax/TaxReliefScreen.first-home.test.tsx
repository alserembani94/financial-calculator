// Tax relief with a house loan (#331), the whole page in English: every expected word typed from
// docs/research/tax-relief-copy.md §6.3. The cases are ./test/first-home-cases.tsx; the Malay twin
// is TaxReliefScreen.first-home.ms.test.tsx.

import { vi } from "vitest";
import { firstHomeCases } from "./test/first-home-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

firstHomeCases({
	path: "/tax-relief",
	commitmentsPath: "/commitments",
	heading: "From Commitments",
	countsAs: "Counts as",
	yearFigure: (amount, year) => `${amount} in ${year}`,
	yes: "First-home loan interest: my first home, which I live in and don't rent out, with the sale and purchase agreement signed on or after 1 January 2025",
	none: "Doesn't count",
	who: "For a Malaysian citizen, one home only.",
	before:
		"A house loan whose agreement was signed before 1 January 2025 has no relief.",
	priceQuestion: "Price in the sale and purchase agreement",
	prices: [
		"Up to RM 500,000: limit RM 7,000",
		"RM 500,001 to RM 750,000: limit RM 5,000",
		"Above RM 750,000: no relief",
	],
	interestField: (year) => `Interest paid in ${year}`,
	interestHint:
		"From your bank's yearly statement. Only the interest counts, not the whole instalment.",
	interestNegative: "Please enter an amount above RM 0.00, or leave it blank.",
	islamic: "For Islamic home financing, the profit counts the same way.",
	estimate: (interest, year) =>
		`Estimate: about ${interest} of interest in ${year}, from the amount owed, instalment and months left on Commitments. Your bank's yearly statement gives the real figure.`,
	needed:
		"To count this, enter the interest from your bank's yearly statement, or add the amount owed and months left on Commitments.",
	noEstimate: (monthly, months, total, owed) =>
		`No estimate: ${monthly} a month for ${months} months comes to ${total}, no more than the ${owed} owed on Commitments, so the interest can't be worked out. Enter it from your bank's yearly statement.`,
	checkLink: "Check the loan's details on Commitments",
	shared:
		"On a shared loan, the borrowers split the limit, each by their share of the interest paid.",
	link: "Add the loan's details on Commitments",
	figureEstimate: (amount) => `About ${amount} (estimate)`,
	neededEarlier: (year, thisYear) =>
		`To count this for ${year}, enter the interest from your bank's statement for ${year}. The estimate is only for ${thisYear}, from your commitments today.`,
	today: (year) =>
		`These are your commitments today. If ${year} was different, change the figure for ${year}.`,
	limitsEstimate: (name, amount) =>
		`From Commitments: ${name}, about ${amount} (estimate)`,
	limitsCommitments: (name, amount) => `From Commitments: ${name}, ${amount}`,
	advice:
		/\b(?:top up|remaining|left to|use your|more to claim|unused|you should)\b/i,
});
