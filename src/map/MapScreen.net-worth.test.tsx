// Your map's Net worth tile (#420; the net worth card, #319) and its link to the Simulator, in
// English: every expected word typed from docs/research/what-you-own-copy.md §14, spec #415 and Your
// map's own copy. The Malay twin is
// MapScreen.net-worth.ms.test.tsx; the cases are ./test/net-worth-cases.tsx.

import { vi } from "vitest";
import { mapNetWorthCases } from "./test/net-worth-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

mapNetWorthCases({
	prefix: "",
	heading: "Net worth",
	withoutEpf: (amount) => `Without EPF: ${amount}`,
	noBenchmark: "Net worth has no published benchmark, so it has no signal.",
	negative: "You owe more than you've listed as owned.",
	bar: { own: "What you own", owe: "What you owe" },
	ownOwe: (own, owe) => `What you own ${own}, minus what you owe ${owe}`,
	prompt: "Add what you own to see this.",
	link: "See What you own",
	simulator: "Try your own figures in the Simulator",
	measure: "EPF retirement savings at 60",
	working: "How this is worked out",
	field: "Akaun Persaraan now",
	clear: "Clear saved details",
	discard: "Discard",
	empty: "Nothing on your map yet",
	intro:
		"Each figure comes from the page that holds its detail. Where a public body publishes a benchmark, it's shown with its source. Nothing is added up into a score.",
});
