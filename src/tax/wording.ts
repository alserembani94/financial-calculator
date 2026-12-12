// The Tax relief page's English text (#326): every string from docs/research/tax-relief-copy.md
// (§2 the top, §3 the result card, §5 Already counted, §11 Good to know, §12 sources). The figures
// come from the working-out (./calculate.ts); these only turn them into the lines people read.
// Every string is whole, for translation, with its Malay twin in ./wording.ms.ts.

import { formatRinggit, type Sen } from "#/design-system";
import { formatDate } from "#/site/language";
import type { TaxSourceId } from "./sources";

/** The page's top (copy §2). */
export const PAGE = {
	heading: "Tax relief",
	intro:
		"Your tax reliefs for the year against each limit, and what could come back when you file.",
	/** Atif's rule (#303): what the page is, and isn't. */
	onlyWorking:
		"Petawang only does the working-out. It isn't e-Filing and doesn't keep your receipts or records for LHDN, and nothing here is sent to LHDN. You file your return yourself on MyTax, and keep your own receipts.",
	privacy:
		"What you enter stays on this device. Petawang doesn't send it anywhere.",
} as const;

/**
 * Under the Financial year option, which is Salary's (its label and help come from Salary's words):
 * the filing-season line, from 1 January to 30 April only (#290), and who it's worked out for.
 */
export const YEAR = {
	filingSeason: (year: number) =>
		`Most people file their ${year} return by 30 April.`,
	resident: "Worked out for a tax resident of Malaysia.",
} as const;

/** The result card (copy §3). */
export const RESULT = {
	title: "Possible refund when you file",
	pcbYear: "PCB for the year",
	pcbYearNote: (pcb: Sen) => `From Salary: ${formatRinggit(pcb)} a month × 12`,
	taxAfter: "Tax after reliefs",
	taxAfterNote: "After your reliefs, donations and rebates, including zakat",
	estimate:
		"This is an estimate. LHDN decides what counts when it assesses your return.",
	payslipGap:
		"Your payslip's PCB uses LHDN's month-by-month method and rounding, so the year's real PCB can differ a little.",
	none: "No refund from what's entered here.",
	mayOwe:
		"You could still owe tax when you file, for reasons Petawang doesn't know about, such as a bonus, allowances, rent you receive, or PCB taken too low.",
	takeHome: "Salary's take-home doesn't change: it matches your payslip.",
	rules: (year: number) => `Uses ${year} rules, from your saved salary.`,
	noSalary: {
		title: "Add your salary to see the tax",
		line: "Your reliefs and their limits are listed below. The tax and a possible refund need your salary.",
		button: "Add your salary",
	},
} as const;

/** "Already counted from Salary", folded into one line (copy §5, #288). */
export const COUNTED = {
	line: (total: Sen) => `${formatRinggit(total)} already counted from Salary`,
	open: "See what's included",
	self: "Yourself",
	spouse: "Your spouse, who has no income",
	children: (count: number, perChild: Sen) =>
		count === 1
			? `1 child under 18, ${formatRinggit(perChild)}`
			: `${count} children under 18, ${formatRinggit(perChild)} each`,
	epf: (used: Sen, cap: Sen) =>
		`EPF: ${formatRinggit(used)} of ${formatRinggit(cap)}`,
	socsoEis: (used: Sen, cap: Sen) =>
		`SOCSO and EIS: ${formatRinggit(used)} of ${formatRinggit(cap)}`,
	socsoEisNote:
		"Your SOCSO and EIS for the year, without LINDUNG 24 Jam. Most employers leave this relief out of PCB, so it's counted here unless you gave Form TP1.",
	zakat: (zakat: Sen) => `Zakat, as a rebate: ${formatRinggit(zakat)}`,
	zakatNote:
		"Zakat comes off the tax itself, once: from Salary or from Commitments, not both.",
	inPcb:
		"Yourself, your spouse, your children and EPF are already in Salary's PCB.",
	edit: "Change these on Salary",
} as const;

/** "Good to know" (copy §11). */
export const KNOW = {
	title: "Good to know",
	lines: [
		"Keep receipts for 7 years after the end of the year they're for. LHDN can ask to see them, and a relief without them can be disallowed.",
		"Donations only count when you file. They can't go on Form TP1.",
		"A relief goes to the person who paid. A couple can't both claim the same child's relief in full.",
		"Petawang works this out for a tax resident of Malaysia. A non-resident has no reliefs.",
	],
} as const;

/** The sources (copy §12): each one's title as the page links it, then the day they were checked. */
export const SOURCES = {
	titles: {
		act: "LHDN, Income Tax Act 1967, online version as at 1 January 2026",
		act874: "Finance Act 2025 (Act 874)",
		tp1: "LHDN, Explanatory notes for Form TP1, 2026",
		pr: "LHDN, Public Ruling No. 7/2025, Taxation of a Resident Individual Part I, 5 December 2025",
		reliefs: "LHDN, Tax reliefs page",
	} satisfies Record<TaxSourceId, string>,
	checked: (iso: string) => `Checked ${formatDate(iso, "en")}.`,
} as const;
