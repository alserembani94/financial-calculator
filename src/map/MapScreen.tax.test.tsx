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
	refund: (year) =>
		`Possible refund when you file for ${year}. An estimate from what's saved.`,
	reliefs: (amount) => `Tax reliefs counted: ${amount}`,
	room: {
		twoOfFour: "2 of the 4 relief types you've added still have room.",
		oneOfThree: "1 of the 3 relief types you've added still has room.",
		noneOfTwo: "All 2 relief types you've added are at their limits.",
		allThree: "All 3 relief types you've added still have room.",
		oneWithRoom: "The 1 relief type you've added still has room.",
		oneFull: "The 1 relief type you've added is at its limit.",
	},
	marksTwoOfFour: "4 relief types added: 2 with room, 2 at the limit.",
	nothingAdded: (year) => `No reliefs added on Tax relief for ${year} yet.`,
	noSalary: "Add your salary and age to see your possible tax refund.",
	notYet: (year) =>
		`Tax relief for ${year} isn't worked out yet: its rules come to Petawang once they're law.`,
	clear: "Clear saved details",
	save: "Save as my details",
	reached: "Limit reached",
	never:
		/lifestyle|medical|sports|disab|life insurance|donation|PRS|SSPN|annuity|you should|\bbuy\b|\bclaim\b|recommend|\bbest\b/i,
});
