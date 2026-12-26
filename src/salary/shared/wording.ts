// The Salary screen's words that other pages read too (#110): the terms (education pages), the
// fixed assumptions (/about) and the lines about this device (Your map). Here, not in
// ../wording.ts, so those pages don't load all of Salary's words in each language; ../wording.ts
// re-exports them, so Salary reads them as before.

export const TERMS = {
	epf: {
		label: "What is EPF?",
		title: "Employees Provident Fund (EPF)",
		text: "Your retirement savings with KWSP. You and your employer both pay in every month, and you can take it out mainly from age 55.",
	},
	socso: {
		label: "What is SOCSO?",
		title: "Social Security (SOCSO)",
		text: "Insurance from PERKESO that pays out if you're hurt at work or on the way, or can no longer work. It isn't savings.",
	},
	lindung: {
		label: "What is LINDUNG 24 Jam?",
		title: "LINDUNG 24 Jam (SKBBK)",
		text: "A part of SOCSO, from June 2026, that also covers accidents outside work, such as at home or on the road.",
	},
	eis: {
		label: "What is EIS?",
		title: "Employment Insurance (EIS)",
		text: "Insurance from PERKESO that pays part of your salary for a few months if you lose your job through no choice of your own.",
	},
	pcb: {
		label: "What is PCB?",
		title: "Income tax (PCB)",
		text: "Your income tax, taken from your salary each month and paid to LHDN by your employer. It counts towards your tax for the year.",
	},
	zakat: {
		label: "What is zakat?",
		title: "Zakat on income",
		text: "A religious payment on income for Muslims. Zakat paid on your salary can reduce your income tax, ringgit for ringgit.",
	},
} as const;

/**
 * The fixed assumptions in "How this is worked out" (spec #13 §4.2 item 7) that hold for every
 * breakdown. /about lists the same lines (#39).
 */
export const ASSUMPTIONS = {
	sameSalary: "The same salary every month, January to December.",
	noExtras:
		"Allowances, overtime and commission count only if you add them. No bonus.",
	oneEmployer: "A private-sector job with one employer.",
} as const;

/** The card's lines about what's on this device (§6). */
export const DEVICE = {
	clear: "Clear saved details",
	cleared: "Cleared from this device",
	returnVisit: "Using the details saved on this device.",
	/**
	 * Clear saved details' inline question (spec #205, story 51; tax relief copy §13, which replaced commitments copy §11's), naming what
	 * goes and what stays, then Clear saved details again to confirm, or Keep (copy §5.1's Keep).
	 * "What you own and Simulator settings" is a draft (#307 and #315, what-you-own-copy.md §17 and
	 * §24), for copy §14's "Also clears What you own and the Simulator's settings".
	 * "how Your map's tiles are arranged" is #424's (story 79), for the Malay specialist.
	 */
	clearConfirm:
		"This clears everything Petawang keeps about you on this device: your salary, pay changes, savings, commitments, tax reliefs, what you own, how Your map's tiles are arranged and Simulator settings. Language and display settings stay.",
	keep: "Keep",
} as const;

export const PRIVACY = {
	saved:
		"What you enter stays on this device. Petawang doesn't send it anywhere. It's kept in this browser until you clear it.",
	blocked:
		"What you enter stays on this device. Petawang doesn't send it anywhere. This browser isn't letting Petawang keep it, so it will be gone when you close it.",
} as const;
