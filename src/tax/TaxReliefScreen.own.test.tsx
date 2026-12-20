// Tax relief with What you own's amounts (#439), the whole page in English. The cases are
// ./test/own-cases.tsx; the Malay twin is TaxReliefScreen.own.ms.test.tsx.

import { vi } from "vitest";
import { ownCases } from "./test/own-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

ownCases({
	path: "/tax-relief",
	ownPath: "/what-you-own",
	heading: "From What you own",
	names: { sspn: "SSPN", prs: "PRS", epfVoluntary: "Voluntary EPF" },
	yearFigure: (amount, year) => `${amount} in ${year}`,
	sspnNet: (paidIn, takenOut) =>
		`${paidIn} paid in, less ${takenOut} taken out`,
	ownChild: "For your own child?",
	yes: "Yes",
	no: "No",
	unanswered: "Not counted until you choose.",
	notOwnChild: "Not counted: SSPN relief is for savings for your own child.",
	change: "Change on What you own",
	setAside:
		"Kept, but not counted: What you own's figure counts for this relief.",
	limitsOwn: (name, amount) => `From What you own: ${name}, ${amount}`,
	zakatCoversTax:
		"Your zakat already brings the tax to RM 0, so more reliefs don't change this figure.",
	year: "Financial year",
	spilled: (amount) =>
		`From voluntary EPF, above the EPF relief's limit: ${amount}`,
	save: "Save as my details",
	discard: "Discard",
	saved: "Saved as your details on this device",
	discarded: "Link details discarded.",
});
