// Tax relief from a prefilled link (#332), the whole page in English: the band's words typed from
// #180 and copy §13, the page's from docs/research/tax-relief-copy.md. The cases are
// ./test/prefill-cases.tsx; the Malay twin is TaxReliefScreen.prefill.ms.test.tsx.

import { vi } from "vitest";
import { prefillCases } from "./test/prefill-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

prefillCases({
	path: "/tax-relief",
	commitmentsPath: "/commitments",
	bandTitle: "These details came from a link",
	lineNew:
		"They aren't saved yet. If you save them, they stay on this device. The year isn't saved.",
	lineReplace:
		"They aren't saved yet. Replacing your saved details also clears anything this link didn't include. The year isn't saved.",
	lineCommitments:
		"This page shows commitments from a link. They aren't saved yet.",
	replaceCommitments: "Saving replaces your whole commitments list.",
	seeCommitments: "See this link's commitments on Commitments.",
	save: "Save as my details",
	replace: "Replace my details",
	discard: "Discard",
	saved: "Saved as your details on this device",
	discarded: "Link details discarded.",
	showingSaved: "Showing your saved details.",
	heading: "From Commitments",
	countsAs: "Counts as",
	lifeAnswer: "Life insurance or family takaful",
	medicalAnswer: "Medical or education insurance",
	toCheck: (n) => (n === 1 ? "1 line to check" : `${n} lines to check`),
	tp1Yes: "Yes",
	zakatQuestion: "How is your zakat paid?",
	rules: (year) => `Uses ${year} rules, from your saved salary.`,
	rulesFromLink: (year) => `Uses ${year} rules, from the salary in the link.`,
	pcbFromLink: "From the link's salary:",
	answersFromLink:
		"Answers here are kept with the link's details until you save them.",
});
