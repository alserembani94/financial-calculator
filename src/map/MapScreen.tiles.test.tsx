// Your map's Safety buffer and What you owe tiles (#420), in English: every expected word typed from
// spec #415, decisions #403 and #405, What you own's copy (§6, §7) and Commitments' kind names. The
// Malay twin is MapScreen.tiles.ms.test.tsx; the cases are ./test/tile-cases.tsx.

import { vi } from "vitest";
import { mapTileCases } from "./test/tile-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

mapTileCases({
	prefix: "",
	buffer: {
		title: "Safety buffer",
		unit: "months",
		covers: (months) => `Covers about ${months} months of your commitments`,
		working: (available, commitments) =>
			`Available now ${available} ÷ commitments ${commitments} a month.`,
		cells: (months) => `${months} of 12 month cells filled`,
		cellsPast: (months) => `${months} months: more than all 12 month cells`,
		cellsEnd: "12 months",
		addCommitments:
			"Add commitments to see how many months what's available now covers.",
		noCommitments: "No commitments to cover this month.",
		nothingNow: "Nothing available now covers your commitments.",
	},
	owe: {
		title: "What you owe",
		from: (count) =>
			count === 1
				? "On 1 loan or card on Commitments"
				: `On ${count} loans and cards on Commitments`,
		none: "No loans or cards owing on Commitments.",
		uncounted: (count) =>
			count === 1
				? "1 loan without an amount owed isn't counted."
				: `${count} loans without an amount owed aren't counted.`,
		kinds: "What you owe by kind",
		house: "House loan",
		card: "Credit card",
		car: "Car or motorbike loan",
		prompt: "Add your loans on Commitments to see this.",
	},
	see: { commitments: "See Commitments", whatYouOwn: "See What you own" },
});
