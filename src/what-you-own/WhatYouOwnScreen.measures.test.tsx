// "Against your commitments", the hero's monthly line and "How it's worked out" (#313), the whole
// page in English: every expected word typed from docs/research/what-you-own-copy.md (§3, §7, §8
// and §22's drafts). The cases are ./test/measures-cases.tsx; the Malay twin is
// WhatYouOwnScreen.measures.ms.test.tsx.

import { vi } from "vitest";
import { measuresCases } from "./test/measures-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

measuresCases({
	path: "/what-you-own",
	salaryPath: "/salary",
	commitmentsPath: "/commitments",
	heroLeft: "Left after saving and investing, this month",
	heading: "Against your commitments",
	monthsLabel: "Months of commitments covered",
	months: (n) => `${n} months`,
	monthsWorking: (a, c) => `Available now ${a} ÷ commitments ${c} a month.`,
	noCommitments:
		"No commitments count this month on Commitments, so there are no months to count.",
	householdsHeading: "Beside Malaysian households overall",
	yours: "Yours",
	households: "Households",
	financial: "Financial assets to debt",
	liquid: "Liquid financial assets to debt",
	times: (n) => `${n} times`,
	householdsSource:
		"Households: Bank Negara Malaysia, Financial Stability Review, second half 2025 (31 March 2026). A reference, not a target.",
	householdsAsAt:
		"Households' figures are for the end of 2025. They're early figures, which BNM may revise.",
	notShown: (count) =>
		count === 1
			? "Not shown: 1 loan has no amount owed."
			: `Not shown: ${count} loans have no amount owed.`,
	addOn: (count) =>
		count === 1 ? "Add it on Commitments" : "Add them on Commitments",
	sourceNote:
		"Source: BNM, Financial Stability Review, second half 2025, Annex Table A.1 (opens in a new tab) . Checked 12 December 2026.",
	takeHome: "Take-home pay",
	commitments: "Commitments",
	saving: (share) => `Saving and investing (${share} of take-home)`,
	rulesFromLink: "Take-home uses 2026 rules, from the salary in the link.",
	left: "Left after saving and investing",
	negative:
		"Your commitments and saving add up to more than your take-\u2060home.",
	noSalary: "Add your salary to see this against your take-\u2060home.",
	noSalaryLink: "Add your salary",
	working: "How it's worked out",
	workingLines: [
		"Each value is the one you typed, at its own date. Petawang doesn't grow it to today or look up prices.",
		"What you owe comes from Commitments: the amount still owed on each loan and card. For buy now, pay later, it's the payments left times the amount per payment.",
		"EPF is split by account: Fleksibel is available now, Sejahtera is for set purposes, Persaraan is locked until 55.",
		"From 55, Akaun 55 is available now and Akaun Emas is locked until 60.",
		"PRS is split 70% locked until 55 and 30% for set purposes, as the scheme keeps it.",
		"Months of commitments covered is what's available now divided by your commitments a month, as Commitments adds them up. It's only the arithmetic.",
		"Financial assets are everything you've listed except property, vehicles and other things, EPF included. Each ratio is those assets divided by what you owe.",
		'"Liquid", as Bank Negara Malaysia counts it: deposits, unit trusts and shares. Not EPF.',
		'"Liquid" isn\'t the same as "Available now": fixed deposits count as liquid, and Tabung Haji, SSPN, PRS, gold and other investments count as financial assets but not as liquid ones.',
		"Households' figures are for all Malaysian households added together, including those with no loans. They aren't a typical household.",
		"Saving and investing is the total of the monthly amounts you've given on what you own. For now, only EPF's voluntary contribution has a monthly amount.",
		"Take-home is this year's, from the salary you saved on Salary. Commitments are the total a month on Commitments.",
		"Months and ratios are rounded to the nearest tenth, with 0.05 rounding up. Saving's share of take-home is rounded to two decimal places.",
		"Projections are in today's money, using the scheme's own record, up to its last 10 published years, or your own rate.",
		"Today's money takes off inflation of 1.8% a year: Petawang's average of DOSM's yearly inflation rates from 2016 to 2025.",
		"A record's range runs from its lowest year's rate to its highest's. Past rates don't promise the same in future.",
		"Today's value is the one you typed. The projection grows it a whole year at a time to 60, rounded to the sen each year. A year's monthly amounts earn half a year's rate.",
		"Class B: ASNB hasn't published ASB's rates after zakat, so each year of ASB's declared rates is taken less zakat of 2.57%, as ASNB deducts it.",
		"A bank account uses commercial banks' average conventional savings rate. BNM's average savings rate in Islamic banking was lower in every year from 2016 to 2025.",
		"EPF counts all its accounts and your voluntary contribution. With a salary saved, it adds the contributions from it each year under today's rules, with your salary kept at today's buying power and nothing taken out before 60. Your map's EPF figure at 60 counts Akaun Persaraan only, while this page counts every EPF account, so the two differ.",
		"The schemes' records were last checked on 12 December 2026.",
	],
	workingTakeHomeFromLink:
		"Take-home is this year's, from the salary in the link you opened. Commitments are the total a month on Commitments.",
});
