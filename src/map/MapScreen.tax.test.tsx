// Your map's Tax relief this year tile (#422) in English: every expected word typed from spec
// #415 (stories 36 to 38), decision #401 and the overview's copy.

import { vi } from "vitest";
import { mapTaxCases } from "./test/tax-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

mapTaxCases({
	prefix: "",
	heading: "Tax relief this year",
	link: "See Tax relief",
	salaryLink: "See Salary",
	refund: (year, fromLink) =>
		`Possible refund when you file for ${year}. An estimate from ${fromLink ? "the salary in the link" : "what's saved"}.`,
	aboutYears: {
		link2025:
			"· 2026 rules (2025 rules for EPF retirement savings and Tax relief this year)",
		latest: "· 2026 rules",
	},
	reliefs: (amount) => `Tax reliefs counted: ${amount}`,
	room: {
		twoOfThree: "2 of the 3 limits you're using still have room.",
		oneOfThree: "1 of the 3 limits you're using still has room.",
		oneOfTwo: "1 of the 2 limits you're using still has room.",
		noneOfTwo: "All 2 limits you're using are reached.",
		allThree: "All 3 limits you're using still have room.",
		oneWithRoom: "The 1 limit you're using still has room.",
		oneFull: "The 1 limit you're using is reached.",
	},
	marksTwoOfThree: "3 limits used: 2 with room, 1 reached.",
	nothingAdded: (year) => `No reliefs added on Tax relief for ${year} yet.`,
	noSalary: "Add your salary and age to see your possible tax refund.",
	needsSalary: "The possible refund needs your salary and age, on Salary.",
	none: "No refund from what's entered here.",
	tp1Yes:
		"Your reliefs are already in your monthly PCB through Form TP1, so a refund here comes only from donations and from zakat paid outside payroll.",
	clear: "Clear saved details",
	save: "Save as my details",
	discard: "Discard",
	reached: "Limit reached",
	never:
		/lifestyle|medical|sports|disab|life insurance|donation|PRS|SSPN|annuity|you should|\bbuy\b|\bclaim\b|recommend|\bbest\b/i,
});
