// Net worth, the split and what's owed (#312), the whole page in English: every expected word
// typed from docs/research/what-you-own-copy.md (§3, §4, §6) and Commitments' copy. The cases are
// ./test/net-worth-cases.tsx; the Malay twin is WhatYouOwnScreen.net-worth.ms.test.tsx.

import { vi } from "vitest";
import { netWorthCases } from "./test/net-worth-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

netWorthCases({
	path: "/what-you-own",
	commitmentsPath: "/commitments",
	hero: "Net worth",
	heroLine: (own, owe) => `What you own ${own}, minus what you owe ${owe}`,
	withoutEpf: "Without EPF",
	heroLeft: "Left after saving and investing, this month",
	negative: "You owe more than you've listed as owned.",
	uncounted: (count) =>
		count === 1
			? "1 loan without an amount owed isn't counted."
			: `${count} loans without an amount owed aren't counted.`,
	addOn: (count) =>
		count === 1 ? "Add it on Commitments" : "Add them on Commitments",
	splitHeading: "By when you can use it",
	groups: [
		["Available now", "Money you could take out or sell within days."],
		[
			"Set purposes or later",
			"Can be used for set purposes, such as housing or education, or after a wait.",
		],
		[
			"Locked until 55 or 60",
			"Can't be taken out until 55 or 60, except in cases the scheme sets.",
		],
		[
			"Property and things",
			"Worth what you could sell them for, at your own estimate.",
		],
	],
	bar: (own, [a, b, c, d]) =>
		`Of ${own} you own: available now ${a[0]} (${a[1]}), set purposes or later ${b[0]} (${b[1]}), locked until 55 or 60 ${c[0]} (${c[1]}), property and things ${d[0]} (${d[1]}).`,
	oweHeading: "What you owe",
	notGiven: "Amount owed not given",
	change: "Change these on Commitments",
	none: "Nothing owed is listed. Loans and cards you add on Commitments show here.",
	kinds: {
		house: "House loan",
		card: "Credit card",
		personal: "Personal loan",
		bnpl: "Buy now, pay later",
	},
	listHeading: "What you own",
	againstHeading: "Against your commitments",
	workingHeading: "How it's worked out",
});
