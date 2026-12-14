// Your map's net worth card and its link to the Simulator (#319), in English: every expected word
// typed from docs/research/what-you-own-copy.md §14 and Your map's own copy. The Malay twin is
// MapScreen.net-worth.ms.test.tsx; the cases are ./test/net-worth-cases.tsx.

import { vi } from "vitest";
import { mapNetWorthCases } from "./test/net-worth-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

mapNetWorthCases({
	prefix: "",
	heading: "Net worth",
	withoutEpf: (amount) => `Without EPF: ${amount}`,
	link: "See What you own",
	simulator: "Try your own figures in the Simulator",
	measure: "EPF retirement savings at 60",
	working: "How this is worked out",
	field: "Akaun Persaraan now",
	clear: "Clear saved details",
	discard: "Discard",
	empty: "Your map starts from your salary",
	intro:
		"Each measure next to a published benchmark, with its own signal. Nothing is added up into a score.",
	introNetWorth:
		"Net worth, at the end, is What you own's figure: it has no benchmark, so it has no signal.",
});
