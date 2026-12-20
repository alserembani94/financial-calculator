// Commitments' checks on a loan's figures and what a remove says (#437), in English: every
// expected word typed here, never imported from the wording module.

import { vi } from "vitest";
import { checksCases } from "./test/checks-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

const hint = (example: string) =>
	`Only for you, such as "${example}". Up to 40 characters.`;

checksCases({
	path: "/commitments",
	kinds: {
		house: "House loan",
		car: "Car or motorbike loan",
		personal: "Personal loan",
		card: "Credit card",
		bnpl: "Buy now, pay later",
		ptptn: "PTPTN or study loan",
		otherLoan: "Other loan",
		rent: "Rent",
		insurance: "Insurance or takaful",
		otherPayment: "Other regular payment",
	},
	nameHints: {
		house: hint("Family home"),
		car: hint("Everyday car"),
		personal: hint("Home renovation"),
		card: hint("Groceries card"),
		bnpl: hint("New phone"),
		ptptn: hint("Degree loan"),
		otherLoan: hint("Cooperative loan"),
		rent: hint("Room near work"),
		insurance: hint("Medical card"),
		otherPayment: hint("Gym membership"),
	},
	name: "Name (optional)",
	flat: "Flat rate",
	balance: "On the balance",
	agreementMonths: "Months in the agreement (optional)",
	details: "Add loan details (optional)",
	monthsLeft: "Months left",
	owed: "Amount still owed (optional)",
	save: "Save commitment",
	saveEdit: "Save changes",
	monthsLeftRange: "Please enter a whole number of months left, from 1 to 420",
	agreementRange:
		"Please enter the months in the agreement as a whole number, from 1 to 420",
	owedTooLarge: "Please enter an amount owed up to RM\u00a010,000,000.00",
	overAgreement: (agreement) =>
		`Please enter months left up to ${agreement}, the months in the agreement`,
	owedOver: (monthly, months, total, owed) =>
		`${monthly} a month for ${months} months comes to ${total}, less than the ${owed} still owed. A loan with a larger final payment, or payments that change, can look like this. If yours doesn't, check the months left and the amount owed.`,
	edit: (name) => `Edit ${name}`,
	inSentence: { house: "house loan", car: "car or motorbike loan" },
	remove: "Remove this commitment",
	endedRemove: "Remove",
	removeConfirm: (name) => `Remove ${name}?`,
	removeYes: "Remove",
	removeTax: "Its answer on Tax relief goes with it.",
	removeOwnNamed: (name) =>
		`"${name}" stays on What you own, no longer linked.`,
	removeOwnProperty: "The property stays on What you own, no longer linked.",
	removeOwnVehicle: "The vehicle stays on What you own, no longer linked.",
});
