// A property's share and its loan link (#314), What you own and Commitments in English: every
// expected word typed from docs/research/what-you-own-copy.md (§5, §9, §10.2, §23) and Commitments'
// copy. The cases are ./test/property-cases.tsx; the Malay twin is
// WhatYouOwnScreen.property.ms.test.tsx.

import { vi } from "vitest";
import { propertyCases } from "./test/property-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

propertyCases({
	ownPath: "/what-you-own",
	commitmentsPath: "/commitments",
	addOwn: "Add what you own",
	property: "Property",
	vehicle: "Vehicle",
	noteButton: (kind) => `What is this? ${kind}`,
	propertyNote:
		"A home or land you own, at your own estimate of what it would sell for today. If it has a loan on Commitments, link it.",
	valueThing: "What it would sell for today",
	share: "Your share",
	shareHelp:
		"If you own it with someone, the part that's yours, in percent, up to 2 decimal places.",
	shareValue: "Your share's value",
	loanQuestion: "Is there a loan on it?",
	noLoan: "No loan",
	loanOption: (name, owed) => `${name} (owed ${owed})`,
	loanOptionNotGiven: (name) => `${name} (amount owed not given)`,
	noLoans: {
		property: "To link a house loan, add it on Commitments first.",
		vehicle: "To link a car or motorbike loan, add it on Commitments first.",
	},
	afterLoan: "Yours after the loan",
	loansUnreadable:
		"Commitments holds something this version of Petawang can't read, so a loan can't be linked just now.",
	save: "Save",
	editLabel: (name, value) => `Edit ${name}, ${value}`,
	remove: "Remove",
	removeConfirm: (name) => `Remove ${name}?`,
	removeLabel: (name, value) => `Remove ${name}, ${value}`,
	shareLine: (share, value) => `Your share: ${share}% of ${value}`,
	afterLoanLine: (after, owed) =>
		`Yours after the loan: ${after} (owed ${owed})`,
	afterLoanNotGiven:
		"Linked to a loan on Commitments. Add its amount owed there to see what's yours after the loan.",
	errorShareNotNumber: "Please enter a number, such as 50 or 33.33.",
	errorShareDecimals: "Please use up to 2 decimal places.",
	errorShareRange: "Please enter a share above 0% and up to 100%.",
	hero: "Net worth",
	addCommitment: "Add a commitment",
	houseLoan: "House loan",
	carLoan: "Car or motorbike loan",
	personalLoan: "Personal loan",
	editHouseLoan: "Edit house loan",
	removeCommitment: "Remove this commitment",
	removeYes: "Remove",
	removeHouseLoan: "Remove house loan?",
	offerQuestion: {
		property: "Add this property to What you own?",
		vehicle: "Add this vehicle to What you own?",
	},
	offerHelp:
		"You enter its value there, as your own estimate. Once it's saved, this loan stays here, linked to it.",
	offerAdd: "Add on What you own",
	offerClose: "Close",
});
