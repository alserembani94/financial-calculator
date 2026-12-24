// What you own from a prefilled link (#320), in English: the cases are ./test/prefill-cases.tsx,
// every word typed from the band's words (#180) and docs/research/what-you-own-copy.md §30's
// drafts. The Malay twin is WhatYouOwnScreen.prefill.ms.test.tsx.

import { vi } from "vitest";
import { prefillCases } from "./test/prefill-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

prefillCases({
	path: "/what-you-own",
	heading: "What you own",
	title: "These details came from a link",
	lineOwn: "This link brought what you own. It isn't saved yet.",
	lineNew:
		"They aren't saved yet. If you save them, they stay on this device. The year isn't saved.",
	replaceOwn: "Saving replaces your whole What you own list.",
	replaceOwnButEpf:
		"Saving replaces everything on your What you own list but EPF.",
	replaceEpf: "Saving replaces your saved EPF accounts with this link's.",
	unusable: "Some values in the link couldn't be used.",
	save: "Save as my details",
	replace: "Replace my details",
	discard: "Discard",
	saved: "Saved as your details on this device",
	discarded: "Link details discarded.",
	showingSaved: "Showing your saved details.",
	hero: "Net worth",
	bank: "Bank account",
	asnb: "ASNB unit trust",
	gold: "Gold",
	editLabel: (name, value) => `Edit ${name}, ${value}`,
	removeLabel: (name, value) => `Remove ${name}, ${value}`,
	remove: "Remove",
	value: "Value",
	formSave: "Save",
	persaraan: "Akaun Persaraan",
	seeOwn: "See this link's entries on What you own.",
	salaryPath: "/salary",
	mapPath: "/map",
	simulatorPath: "/simulator",
	simulatorLine: "This page uses what you own from a link. It isn't saved yet.",
	simulatorLink: "Save or discard it on What you own",
	englishIn: () => [],
});
