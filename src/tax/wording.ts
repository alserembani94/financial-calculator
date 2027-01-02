// The Tax relief page's English text (#326): every string from docs/research/tax-relief-copy.md
// (§2 the top, §3 the result card, §4 TP1 and §5's zakat (#329), §5 Already counted, §7 the list
// and the add sheet and §9 Limits used (#327), §8 each relief (#325), §10 How this is worked out
// (#329), §11 Good to know, §12 sources, §13 saving). The figures come from the working-out (./calculate.ts) and the year files; these
// only turn them into the lines people read. Every string is whole, for translation, with its
// Malay twin in ./wording.ms.ts.

import { PCB_MINIMUM } from "#/breakdown";
import { AMOUNT_MAX } from "#/commitments";
import { formatRinggit, type Sen } from "#/design-system";
import { NAME_MAX } from "#/site/device-list";
import { formatDate } from "#/site/language";
import type { Tax2027SourceId, TaxSourceId } from "./sources";

/** How often a commitment is paid, after its amount, by the months between payments (#637). */
const often = (apart: number) =>
	apart === 1 ? "a month" : apart === 12 ? "a year" : `every ${apart} months`;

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
	/** The link to the guide, "How tax relief works" (`/reliefs`, #334, PM334-4). */
	toGuide: "How tax relief works",
	/** The page's two sections (#528): everything that counts in the year, then how the tax was paid. */
	whatCounts: (year: number) => `What counts for ${year}`,
	howPaid: "How your tax was paid",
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
	/** Before the refund on the figure, while there is one: it's an estimate (brand.md, Precise). */
	about: "About",
	pcbYear: "PCB for the year",
	/**
	 * How PCB for the year is worked out: Salary's a month, the year the 12 deductions LHDN's method
	 * makes (CR443-2, draft); with TP1 Yes, a month with the
	 * reliefs on Form TP1; with a relief PCB counts without TP1 (a disabled person's), a month with
	 * it, so not Salary's figure (CR329-3); with zakat the employer takes off PCB, less it a month
	 * (#329, draft but the first). From a prefilled link's salary, it says so (PM332-4, draft).
	 */
	pcbYearNote: (
		pcb: Sen,
		how: {
			from: "salary" | "tp1" | "withoutTp1";
			payrollZakat: Sen | null;
			link?: boolean;
		},
	) => {
		const zakat =
			how.payrollZakat === null
				? ""
				: `, less ${formatRinggit(how.payrollZakat)} of zakat your employer takes`;
		// Draft (CR443-2, PM443-4): the year is the 12 real deductions (`pcbMonths`), not the
		// month × 12. Nothing to say about months at RM 0; under the RM 10 minimum, LHDN deducts
		// nothing in a month, so the months after take more (pcb.md §3.11).
		const months =
			pcb === 0
				? ""
				: `; the year is the 12 deductions LHDN's method makes, each rounded up to 5 sen${
						pcb < PCB_MINIMUM
							? `, with nothing deducted in a month when PCB would be under ${formatRinggit(PCB_MINIMUM)}, so later months take it`
							: ""
					}`;
		return how.from === "tp1"
			? `${formatRinggit(pcb)} a month with the reliefs on your Form TP1${zakat}${months}`
			: how.from === "withoutTp1"
				? `${formatRinggit(pcb)} a month with the reliefs PCB counts without Form TP1${zakat}${months}`
				: how.payrollZakat !== null
					? `${formatRinggit(pcb)} a month${zakat}${months}`
					: how.link
						? `From the link's salary: ${formatRinggit(pcb)} a month${months}`
						: `From Salary: ${formatRinggit(pcb)} a month${months}`;
	},
	taxAfter: "Tax after reliefs",
	taxAfterNote: "After your reliefs, donations and rebates",
	/** Once zakat counts: it's answered how it's paid (PM329-1). */
	taxAfterNoteZakat:
		"After your reliefs, donations and rebates, including zakat",
	/** Draft (#439, PM439-2): the zakat rebate is at least the tax before it, so reliefs change nothing. */
	zakatCoversTax:
		"Your zakat already brings the tax to RM\u00a00, so more reliefs don't change the tax after reliefs.",
	estimate:
		"This is an estimate. LHDN decides what counts when it assesses your return.",
	/**
	 * With a registered disabled person's relief in PCB (draft, #328): Salary doesn't ask, so the
	 * page counts it in PCB as payroll does once the employer knows, which never overstates the refund.
	 */
	disabledInPcb:
		"PCB here counts the disabled person's relief, as payroll does once your employer knows. If your employer doesn't, your payslip's PCB is higher, and more could come back when you file.",
	/** Draft (PM443-2): the year's PCB here already uses LHDN's month-by-month method. */
	payslipGap:
		"A payslip's PCB can still differ a little from Petawang's, for example in how EPF relief is spread over the year.",
	none: "No refund from what's entered here.",
	/** Under the figure whenever TP1 is Yes, whatever the figure (copy §3). */
	tp1Yes:
		"Your reliefs are already in your monthly PCB through Form TP1, so a refund here comes only from donations and from zakat paid outside payroll.",
	/** TP1 Yes, with alimony's spouse rebate counted, which PCB leaves out (draft, CR328-3). */
	tp1YesAlimonyRebate:
		"Your reliefs are already in your monthly PCB through Form TP1, so a refund here comes only from donations, from zakat paid outside payroll, and from the spouse rebate that alimony earns.",
	/** Under tax after reliefs, once alimony earns the spouse rebate (draft, CR328-3, s.6A(2)(c)). */
	alimonyRebate: (rebate: Sen, threshold: Sen) =>
		`Tax after reliefs includes the ${formatRinggit(rebate)} spouse rebate, which alimony earns when chargeable income is ${formatRinggit(threshold)} or less. PCB doesn't count it, so it can come back when you file.`,
	/** With allowances, overtime or commission counted (#566). */
	mayOweOtherPay:
		"You could still owe tax when you file, for reasons Petawang doesn't know about, such as a bonus, rent you receive, or PCB taken too low.",
	mayOwe:
		"You could still owe tax when you file, for reasons Petawang doesn't know about, such as a bonus, allowances, rent you receive, or PCB taken too low.",
	/** Draft (PM443-1): Salary shows an average month; a payslip's PCB moves by month (pcb.md §3.11). */
	takeHome:
		"Salary's take-home doesn't change. It's an average month: with LHDN's month-by-month method, a payslip's PCB, and so its take-home, can differ from month to month.",
	rules: (year: number) => `Uses ${year} rules, from your saved salary.`,
	/** While a prefilled link's salary shows (PM332-1; draft, as Commitments' rules line). */
	rulesFromLink: (year: number) =>
		`Uses ${year} rules, from the salary in the link.`,
	noSalary: {
		title: "Add your salary to see the tax",
		line: "Your reliefs and their limits are listed below. The tax and a possible refund need your salary.",
		button: "Add your salary",
	},
} as const;

/** The one TP1 question (copy §4, #297). Not sure is worked out as No. */
export const TP1 = {
	question: "Did you give your employer Form TP1 for these?",
	yes: "Yes",
	no: "No",
	notSure: "Not sure",
	what: "Form TP1 is the form you give your employer so that monthly PCB counts reliefs such as insurance, medical costs or childcare.",
	notSureNote: "Worked out as No. Your employer's payroll team can tell you.",
	donations:
		"Donations can't go on Form TP1, so they only count when you file.",
} as const;

/**
 * The Zakat card (#631, docs/research/zakat-copy.md): each zakat in the year, and the total by how
 * it's paid. "How is it paid?" and its answers are Commitments' `ZAKAT.paid`.
 */
export const ZAKAT = {
	heading: "Zakat",
	intro: "Zakat comes off the tax itself, as a rebate.",
	total: (year: number) => `Zakat in ${year}`,
	payroll: "Through your employer",
	payrollNote: "Already in your lower PCB, so it doesn't add to a refund.",
	self: "Paid yourself",
	selfNote: "Comes off your tax when you file, up to your tax for the year.",
	unanswered: (zakat: Sen) =>
		`${formatRinggit(zakat)}, not counted until you choose how it's paid`,
	overTax:
		"Your zakat is more than your tax for the year. The extra isn't refunded.",
	/** With zakat through the employer that isn't monthly: it's spread over the year here. */
	late: "If you declared this late in the year, your refund may be higher.",
} as const;

/** Zakat paid once (#656): added in the year's list of what was paid, on the Zakat card after that. */
export const ZAKAT_ONCE = {
	name: "Zakat paid once",
	hint: "Such as fitrah, savings or EPF withdrawal zakat",
	/** In the form while adding, with its link. */
	regular: {
		start: "Do you pay this every month or year?",
		link: "Add it in Commitments instead.",
	},
	/** The kinds Commitments doesn't have. */
	kinds: {
		epfWithdrawal: "EPF withdrawal (KWSP)",
		arrears: "Arrears (qadha)",
		asnb: "ASNB Class B zakat",
	},
	asnbHint:
		"Use the year on the receipt. ASB's zakat for 2026 was taken on 1 January 2027, so it counts in 2027.",
	/** Only while adding zakat (#631): what these two take isn't counted, and why. */
	kwsp: "KWSP gives a receipt for zakat it takes from your Simpanan Shariah dividend, but we found no official statement that it lowers your tax, so it isn't counted here.",
	tabungHaji:
		"Tabung Haji pays zakat before sharing its profit. We found no official statement that you can claim it, so it isn't counted here.",
	/** On the Zakat card: where it was added, by the list's heading. */
	addedUnder: (year: number) => `Added under "Paid in ${year}"`,
} as const;

/** "How this is worked out", folded (copy §10): every figure from the working-out. */
export const WORKING = {
	title: "How this is worked out",
	salary: (gross: Sen) => `Salary for the year (${formatRinggit(gross)} × 12)`,
	/** With allowances, overtime or commission counted (#566): the part of the pay that's taxed. */
	taxedPay: (pay: Sen) => `Taxed pay for the year (${formatRinggit(pay)} × 12)`,
	donations: "Less donations",
	// Draft (#329): the step the guide names between donations and reliefs.
	totalIncome: "Total income",
	reliefs: "Less tax reliefs",
	chargeable: "Chargeable income",
	tax: (year: number) => `Tax at ${year} rates`,
	/** Generic, with the rebates in it named only when they take something off (CR329-4). */
	rebates: (parts: {
		personal: "self" | "withSpouse" | null;
		zakat: boolean;
	}) =>
		parts.personal === null
			? parts.zakat
				? "Less rebates (zakat)"
				: "Less rebates"
			: parts.personal === "self"
				? parts.zakat
					? "Less rebates (RM400 and zakat)"
					: "Less rebates (RM400)"
				: parts.zakat
					? "Less rebates (RM800 and zakat)"
					: "Less rebates (RM800)",
	taxAfter: "Tax after reliefs",
	pcb: "PCB for the year",
	refund: "Possible refund",
	salaryOnly: "Salary only: no bonus, allowances or other income.",
	payOnly: "Your salary and other pay only: no bonus or other income.",
} as const;

/** "Already counted from Salary", folded into one line (copy §5, #288). */
export const COUNTED = {
	line: (total: Sen) => `${formatRinggit(total)} already counted from Salary`,
	open: "See what's included",
	self: "Yourself",
	spouse: "Your spouse, who has no income",
	/** One child's row says no amount: the row's own amount is it (#326 owner answer). */
	children: (count: number, perChild: Sen) =>
		count === 1
			? "1 child under 18"
			: `${count} children under 18, ${formatRinggit(perChild)} each`,
	epf: "EPF",
	socsoEis: "SOCSO and EIS",
	/** A relief's amount used against its limit, in the rows' amount column. */
	usedOf: (used: Sen, cap: Sen) =>
		`${formatRinggit(used)} of ${formatRinggit(cap)}`,
	/** From 2027, LINDUNG 24 Jam has a limit of its own (s.46(1)(n)(ii)). Draft. */
	lindung: "LINDUNG 24 Jam",
	lindungNote:
		"The LINDUNG 24 Jam part of SOCSO has its own limit from 2027. It's treated like SOCSO and EIS here.",
	socsoEisNote:
		"Your SOCSO and EIS for the year, without LINDUNG 24 Jam. Most employers leave this relief out of PCB, so it's counted here unless you gave Form TP1.",
	inPcb:
		"Yourself, your spouse, your children and EPF are already in Salary's PCB.",
	edit: "Change these on Salary",
} as const;

/** "Paid in {year}": what the person paid in the year, as a plain list (copy §7, §13). */
export const ENTRIES = {
	heading: (year: number) => `Paid in ${year}`,
	empty: (year: number) =>
		`Nothing added yet. Add what you paid in ${year} for medical bills, courses, books and gadgets, donations and more.`,
	add: "Add a relief",
	/** An entry's button, for screen readers: its name as the list shows it. */
	edit: (name: string) => `Edit ${name}`,
	// Draft in the copy, with the list's limit, which the build sets (./storage.ts).
	full: (max: number) =>
		`You've added ${max} entries, the most this list holds. Remove one to add another.`,
	saved: "Saved on this device.",
	blocked:
		"This browser isn't saving details, so what you add here lasts only while this tab is open.",
	/** An entry whose relief, or kind, isn't one in the chosen year (#293.5, copy §7). */
	notThisYear: (year: number) => `Not a relief in ${year}`,
	notThisYearNote: (year: number) => `Kept, but not counted for ${year}.`,
	/** Draft (#439): the same relief has a figure on What you own, which counts in its place. */
	fromWhatYouOwn:
		"Kept, but not counted: What you own's figure counts for this relief.",
} as const;

/** The add sheet: the tiles, then the relief's form (copy §7, §8). */
export const SHEET = {
	title: "Add a relief",
	question: "What did you pay for?",
	/** The button that opens the rarer reliefs, and their list's heading (copy §7, #293.2). */
	other: "Other reliefs",
	/** The form's back arrow, for screen readers. */
	back: "Back to the reliefs",
	amount: (year: number) => `Paid in ${year}`,
	name: "Name (optional)",
	/** With the most a name keeps (#437). */
	nameHint: `Only for you, such as "Klinik gigi". Up to ${NAME_MAX} characters.`,
	limit: (cap: Sen) => `Limit ${ringgit(cap)} a year`,
	/** A yes or no relief's amount, in place of `limit`: fixed, not a limit to fill (draft, CR328-6). */
	fixed: (amount: Sen) => `Fixed amount ${ringgit(amount)} a year`,
	/**
	 * A disabled spouse's form, with a salary saved whose status has no spouse relief (draft,
	 * CR328-1): a yes there counts nothing, as Limits used says.
	 */
	spouseNotApplied:
		"Spouse relief doesn't apply to the status saved on Salary, so a yes here counts nothing.",
	/**
	 * Alimony's form, with a spouse at home on Salary (draft, PM328-4, s.47(3)): the spouse relief
	 * Salary counts uses the limit alimony shares.
	 */
	spouseFromSalary: (used: Sen, cap: Sen) =>
		used >= cap
			? `Your spouse relief from Salary already uses the whole ${ringgit(cap)}, so alimony adds nothing to your reliefs.`
			: `Your spouse relief from Salary already uses ${formatRinggit(used)} of the ${ringgit(cap)}.`,
	/** Voluntary EPF's limit line, in place of `limit` (copy §8). */
	epfLimit: (cap: Sen, overflowCap: Sen) =>
		`Shares ${ringgit(cap)} with your EPF, then ${ringgit(overflowCap)} with life insurance`,
	/** Under voluntary EPF's limit, without a saved salary: what the split assumes (draft, copy §9). */
	epfNoSalary:
		"Worked out as if no EPF comes from a salary. Save your salary to see the full split.",
	/** Under voluntary EPF's limit, with a saved salary: what the salary's EPF uses of it. */
	epfFromSalary: (used: Sen, cap: Sen) =>
		`Your EPF from Salary already uses ${formatRinggit(used)} of the ${ringgit(cap)}.`,
	/** The question for a relief's kinds, and the donation tile's two choices (copy §7, §8). */
	kind: "What kind?",
	/** Under the limit, once a kind with a sub-limit is chosen (copy §7, #328). */
	subLimit: (kind: string, cap: Sen) =>
		`Within it, ${inSentence(kind)} up to ${ringgit(cap)}`,
	/** An approved body's limit, with a saved salary (copy §8). */
	donationLimit: (salaryYear: Sen, cap: Sen) =>
		`10% of ${formatRinggit(salaryYear)} is ${formatRinggit(cap)}`,
	donationNoSalary: "The 10% limit is worked out once your salary is saved.",
	/**
	 * When the relief picked is one an answered Commitments line counts under (#291.7): `own` is
	 * the line's own name, kept as typed; a kind's name reads in small letters in the sentence.
	 */
	fromCommitments: (name: string, own: boolean) =>
		`Your ${own ? name : inSentence(name)} from Commitments already counts here.`,
	/** Draft (#439, QA439-1): What you own's figure counts for this relief, so an entry is set aside. */
	fromWhatYouOwn:
		"What you own's figure already counts for this relief. An entry here is kept, but not counted.",
	save: "Save",
	saveChanges: "Save changes",
	cancel: "Cancel",
	remove: "Remove this entry",
	removeConfirm: (name: string) => `Remove ${name}?`,
	removeYes: "Remove",
	removeKeep: "Keep",
	errors: {
		empty: "Please enter the amount",
		zero: `Please enter an amount above ${formatRinggit(0)}`,
		"too-large": `Please enter an amount up to ${formatRinggit(AMOUNT_MAX)}`,
		kind: "Please choose what kind",
	},
} as const;

/**
 * "From Commitments" (copy §6, #330): the lines that could count, each with its "Counts as", and
 * the lines that can't, listed once. Unanswered lines count nothing (#291.4).
 */
export const FROM_COMMITMENTS = {
	heading: "From Commitments",
	toCheck: (n: number) => (n === 1 ? "1 line to check" : `${n} lines to check`),
	checked: "Checked",
	unanswered: "Not counted until you choose.",
	/** The table's columns (#529); the last also names each row's menu, after its line. */
	columns: { line: "Line", year: (year: number) => `In ${year}` },
	countsAs: "Counts as",
	/** Under a line's name: how its figure is worked out, by the months between payments (#637). */
	worked: (amount: Sen, apart: number) =>
		apart === 12
			? `${formatRinggit(amount)} a year`
			: `${formatRinggit(amount)} ${often(apart)} × ${12 / apart}`,
	change: (year: number) => `Change the figure for ${year}`,
	changeField: (year: number) => `Paid in ${year}`,
	changeDone: (amount: Sen, apart: number) =>
		`Changed here. Commitments still shows ${formatRinggit(amount)} ${often(apart)}.`,
	/**
	 * The same for Salary's zakat (#655). Names the year: Salary may be showing another year's, which
	 * can differ with the nisab. Draft.
	 */
	changeDoneSalary: (amount: Sen, year: number, apart: number) =>
		`Changed here. From your salary, it's ${formatRinggit(amount)} ${often(apart)} in ${year}.`,
	/** Under a zakat's "Paid in {year}" (#655). */
	zero: (year: number) =>
		`Enter ${formatRinggit(0, { whole: true })} if you didn't pay it in ${year}.`,
	reset: "Use the Commitments figure",
	/** For an earlier year than this one (#290.5). */
	today: (year: number) =>
		`These are your commitments today. If ${year} was different, change the figure for ${year}.`,
	noRelief:
		"Car, personal and study loans, cards, buy now pay later, other loans, rent, road tax and property charges have no tax relief.",
	/** With zakat and a salary, when the Zakat card shows (#631). */
	zakat: "Zakat is counted once, as a rebate, in the Zakat card.",
	/**
	 * While a prefilled link's lines show (PM332-2, draft): answers here stay with the link, unlike
	 * the entries and the TP1 answer, which are saved as they are made.
	 */
	fromLink:
		"Answers here are kept with the link's details until you save them.",
	empty: "Nothing saved in Commitments yet.",
	emptyLink: "Add your commitments",
	/** Answered with a relief that isn't one in the chosen year. */
	notThisYear: (year: number) => `Not a relief in ${year}`,
	/** "Counts as" choices (copy §6.2), by what the line is. */
	answers: {
		insurance: {
			life: "Life insurance or family takaful",
			medical: "Medical or education insurance",
		},
		childcare: {
			yes: "Childcare at a registered TASKA, TADIKA or care centre",
		},
		family: {
			parents: "Parents' or grandparents' medical care, special needs or carer",
		},
		subscriptions: {
			sports: "Sports: gym or training fees",
			lifestyle:
				"Books, gadgets and internet: internet in your name, books, magazines or newspapers",
		},
		utilities: { internet: "Internet in your own name" },
	} satisfies Record<string, Record<string, string>>,
	/** "Doesn't count", by what the line is; "Something else" and the rest say it plainly. */
	none: {
		insurance: "Doesn't count: car, home, travel or other",
		childcare:
			"Doesn't count: school fees, a babysitter or an unregistered centre",
		family: "Doesn't count: money for living costs",
		plain: "Doesn't count",
	},
	/** Under an insurance line's "Counts as" (draft in the copy). */
	rider:
		"A life policy with a medical rider: the rider's premium counts as medical insurance. Your insurer's yearly statement shows the split.",
	/** "Something else" counted as a donation: the relief's name, then which donation. */
	donation: (relief: string, choice: string) => `${relief}: ${choice}`,
	/**
	 * A house loan's row (copy §6.3, #292, #331): asked as a first home's loan interest. `from` is
	 * the first day the agreement can be signed (`FIRST_HOME_SIGNED_FROM`, a constant checked against
	 * s.46B(1)); the window's end isn't said.
	 */
	house: {
		yes: (from: string) =>
			`First-home loan interest: my first home, which I live in and don't rent out, with the sale and purchase agreement signed on or after ${from}`,
		who: "For a Malaysian citizen, one home only.",
		/** Draft in the copy. */
		before: (from: string) =>
			`A house loan whose agreement was signed before ${from} has no relief.`,
		priceQuestion: "Price in the sale and purchase agreement",
		/** The price bands (s.46B(2)(a)); each limit is the year file's (`firstHomeCap`). */
		price: {
			low: (cap: Sen) => `Up to ${ringgit(50_000_000)}: limit ${ringgit(cap)}`,
			mid: (cap: Sen) =>
				`${ringgit(50_000_100)} to ${ringgit(75_000_000)}: limit ${ringgit(cap)}`,
			high: `Above ${formatRinggit(75_000_000, { whole: true })}: no relief`,
		},
		interestField: (year: number) => `Interest paid in ${year}`,
		interestHint:
			"From your bank's yearly statement. Only the interest counts, not the whole instalment.",
		/** A figure below 0.00 typed in the interest field, which keeps it as typed (#436). Draft. */
		interestNegative: `Please enter an amount above ${formatRinggit(0)}, or leave it blank.`,
		islamic: "For Islamic home financing, the profit counts the same way.",
		estimate: (interest: Sen, year: number) =>
			`Estimate: about ${formatRinggit(interest)} of interest in ${year}, from the amount owed, instalment and months left on Commitments. Your bank's yearly statement gives the real figure.`,
		needed:
			"To count this, enter the interest from your bank's yearly statement, or add the amount owed and months left on Commitments.",
		/**
		 * In `needed`'s place when Commitments has the amount owed and months left, but the monthly
		 * amount for every month left comes to no more than the amount owed (#437). Draft.
		 */
		noEstimate: (monthly: Sen, months: number, owed: Sen) =>
			`No estimate: ${formatRinggit(monthly)} a month for ${months === 1 ? "1 month" : `${months} months`} comes to ${formatRinggit(monthly * months)}, no more than the ${formatRinggit(owed)} owed on Commitments, so the interest can't be worked out. Enter it from your bank's yearly statement.`,
		/** After `noEstimate`: the way to the loan's figures. Draft (#437). */
		checkLink: "Check the loan's details on Commitments",
		/**
		 * Draft (CR331-1, PM331-1): a year before this one has no estimate, as Commitments' details
		 * are today's; only the statement's figure counts.
		 */
		neededEarlier: (year: number, thisYear: number) =>
			`To count this for ${year}, enter the interest from your bank's statement for ${year}. The estimate is only for ${thisYear}, from your commitments today.`,
		/** In the figure's place until the loan's interest is known (#529). Draft. */
		noFigure: "No interest figure",
		/** Draft (CR331-4, PM331-2): the row's figure when it's the estimate. */
		figureEstimate: (amount: Sen) =>
			`About ${formatRinggit(amount)} (estimate)`,
		shared:
			"On a shared loan, the borrowers split the limit, each by their share of the interest paid.",
		/** Draft in the copy. */
		link: "Add the loan's details on Commitments",
	},
} as const;

/**
 * "From What you own" (draft, #439): SSPN, PRS and voluntary EPF paid in the year on What you own,
 * each under its relief. SSPN counts once "For your own child?" is answered yes.
 */
export const FROM_WHAT_YOU_OWN = {
	heading: "From What you own",
	names: {
		sspn: "SSPN",
		prs: "PRS",
		epfVoluntary: "Voluntary EPF",
	},
	/** A row's figure for the year. */
	yearFigure: (amount: Sen, year: number) =>
		`${formatRinggit(amount)} in ${year}`,
	/** Under SSPN's name, with something taken out: how its figure is worked out. */
	sspnNet: (paidIn: Sen, takenOut: Sen) =>
		`${formatRinggit(paidIn)} paid in, less ${formatRinggit(takenOut)} taken out`,
	ownChild: "For your own child?",
	yes: "Yes",
	no: "No",
	unanswered: "Not counted until you choose.",
	notOwnChild: "Not counted: SSPN relief is for savings for your own child.",
	/** Draft (Atif, 2026-12-21): withdrawals bring SSPN's figure to RM 0, so a typed amount counts. */
	withdrawnToZero:
		"Not counted: withdrawals bring this to RM\u00a00. Withdrawals for your child's higher education don't reduce the relief, so an SSPN amount you type on this page counts instead.",
	/** The link under each row, with the scheme's name between, for screen readers only (QA439-2). */
	change: { start: "Change", end: "on What you own" },
} as const;

/** "Limits used" (copy §9): what's used against each limit, as facts, never what's left to spend. */
export const LIMITS = {
	title: "Limits used",
	/**
	 * The EPF relief's row, which voluntary EPF shares with the salary's EPF (s.49): named for both,
	 * so its figure doesn't read as voluntary EPF counted (draft, copy §9).
	 */
	epfRow: "EPF (salary and voluntary)",
	row: (used: Sen, cap: Sen) =>
		`${formatRinggit(used)} of ${formatRinggit(cap)}`,
	reached: "Limit reached",
	/** A kind's sub-limit, shown only once reached (#293.3, copy §9), by the kind's short name. */
	subReached: (kind: string, cap: Sen) =>
		`${kind}: its ${formatRinggit(cap)} limit reached`,
	over: (over: Sen) => `${formatRinggit(over)} above the limit isn't counted`,
	/** s.49: where voluntary EPF reaches into life insurance's limit. */
	shared: (cap: Sen) =>
		`EPF and life insurance share ${formatRinggit(cap)} in all`,
	/** The salary's EPF in the EPF relief's row, in the card's one format for amounts. */
	fromSalary: (used: Sen, cap: Sen) =>
		`Your EPF from Salary already uses ${formatRinggit(used)} of the ${formatRinggit(cap)}.`,
	/** Alimony's row (s.47(3), draft, #328): the spouse relief Salary counts shares its limit. */
	spouseFromSalary: (used: Sen, cap: Sen) =>
		`Your spouse relief from Salary already uses ${formatRinggit(used)} of the ${formatRinggit(cap)}.`,
	/** A disabled spouse answered yes, where spouse relief doesn't apply (draft, #328). */
	notApplied:
		"Not counted: spouse relief doesn't apply to the status saved on Salary.",
	here: (name: string, amount: Sen) =>
		`Added here: ${name}, ${formatRinggit(amount)}`,
	/** An answered Commitments line counted under the relief (#330). */
	commitments: (name: string, amount: Sen) =>
		`From Commitments: ${name}, ${formatRinggit(amount)}`,
	/** A house loan's estimated interest (#331, PM331-2; draft). */
	commitmentsEstimate: (name: string, amount: Sen) =>
		`From Commitments: ${name}, about ${formatRinggit(amount)} (estimate)`,
	/** Draft (#439): a What you own figure counted under the relief. */
	whatYouOwn: (name: string, amount: Sen) =>
		`From What you own: ${name}, ${formatRinggit(amount)}`,
	// Draft in the copy (#327): voluntary EPF counted under life insurance's limit.
	spilled: (amount: Sen) =>
		`From voluntary EPF, above the EPF relief's limit: ${formatRinggit(amount)}`,
	empty:
		"Nothing added yet. Each relief shows here with its limit once you add it.",
	/** Donations to approved bodies against 10% of the taxed pay for the year (copy §9). */
	donations: (used: Sen, cap: Sen) =>
		`Donations to approved bodies: ${formatRinggit(used)} of ${formatRinggit(cap)} (10% of taxed pay for the year)`,
	// Draft (#329): without a salary there's no limit to show, so only what's entered.
	donationsNoSalary: (amount: Sen) =>
		`Donations to approved bodies: ${formatRinggit(amount)}`,
	/** Named as the choice it comes from is (PM329-4). */
	donationsGov: (amount: Sen) =>
		`Donations to the government or a local council: ${formatRinggit(amount)}, no limit`,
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
		act890:
			"Finance Act 2026 (Act 890), which changed 2027's reliefs and rates",
		pcb2027: "LHDN, PCB specification for 2027, with Form TP1's reliefs",
	} satisfies Record<TaxSourceId | Tax2027SourceId, string>,
	/** Salary's zakat source, listed only with zakat, under its own checked day (PM329-3). */
	ppz: "PPZ, Zakat on income, and the nisab for each year",
	/** With zakat (#653): one box for every kind, fitrah named (B21). */
	formBe: "LHDN, Form BE 2025 explanatory notes: zakat and fitrah",
	asnb: "ASNB, Zakat Khultah (Class B)",
	checked: (iso: string) => `Checked ${formatDate(iso, "en")}.`,
} as const;

// --- Each relief's name, hint and kinds (#325), from copy §8 (#298), word for word but for the
// lines marked draft. Kept by text id, so a year can use another wording of one relief by naming
// it in that year's list (./reliefs.ts). Every figure comes from the year file.

/** The figures a hint can say: the year, the relief's limit, and the limit it spills into. */
export interface HintFacts {
	year: number;
	/** The relief's limit (0 where it has none, such as donations). */
	cap: Sen;
	/** The limit it can also use (voluntary EPF into life insurance's), or 0. */
	overflowCap: Sen;
}

const ringgit = (sen: Sen) => formatRinggit(sen, { whole: true });

/** A name inside a sentence: "your insurance or takaful", with an acronym kept ("PTPTN"). */
const inSentence = (name: string) =>
	/^\p{Lu}\p{Ll}/u.test(name)
		? name.charAt(0).toLowerCase() + name.slice(1)
		: name;

/** One relief's words: what each entry of `RELIEFS` has. */
export interface ReliefWords {
	readonly name: string;
	readonly hint: string | ((f: HintFacts) => string);
	readonly note?: string;
	readonly answer?: string;
}

/**
 * Each relief's words, by text id. `hint` is a function where it says a figure. `note` and
 * `answer` are only where the copy has them: a fact under the tile, and the yes answer of a
 * relief that takes no amount (#293).
 */
export const RELIEFS = {
	medical: {
		name: "Medical treatment",
		hint: "For you, your spouse or your child: serious illness, fertility, vaccination, dental, check-ups and mental health, and a child's learning disability.",
	},
	/** Medical from 2027: care after a birth and breastfeeding equipment too. Draft. */
	healthCosts: {
		name: "Health and medical costs",
		hint: "For you, your spouse or your child: serious illness, fertility, vaccination, dental, check-ups and mental health, a child's learning disability, care after giving birth, and breastfeeding equipment.",
	},
	parentsMedical: {
		name: "Parents' and grandparents' care",
		hint: "Medical treatment, special needs and carer costs. Money for their living costs doesn't count.",
	},
	educationSelf: {
		name: "Course fees for yourself",
		hint: "Fees for your own studies at a recognised institution or body.",
	},
	/** Education from 2027: any field, a spouse's courses, and a child's classes too. Draft. */
	educationWithClasses: {
		name: "Course and class fees",
		hint: "Your own studies at a recognised institution, skills courses and classes outside work for you or your spouse, and your child's STEM, arts, language or religion classes.",
	},
	lifestyle: {
		name: "Books, gadgets and internet",
		hint: "Books, magazines and newspapers, a computer, phone or tablet for your own use, internet in your name, and self-enrichment courses. For you, your spouse or your child.",
	},
	/** Lifestyle from 2027: AI subscriptions and pets, without courses. Draft. */
	lifestyleWithPets: {
		name: "Books, gadgets, internet and pets",
		hint: "Books, magazines and newspapers, a computer, phone or tablet for your own use, internet in your name, AI app subscriptions, and a pet's adoption, vaccination or neutering. For you, your spouse or your child.",
	},
	sports: {
		name: "Sports",
		hint: "Equipment, facility rental, competition fees, and gym or training fees. For you, your spouse, your child or your parents.",
	},
	/** Sports from 2027: sports shoes, with their own limit. Draft. */
	sportsWithShoes: {
		name: "Sports",
		hint: "Equipment, sports shoes, facility rental, competition fees, and gym or training fees. For you, your spouse, your child or your parents.",
	},
	/** Childcare to 2025: TASKA and TADIKA only. */
	childcareTaskaTadika: {
		name: "Childcare",
		hint: "Fees at a registered TASKA or TADIKA for a child 6 or under.",
	},
	/** Childcare from 2026: care centres too, to age 12. */
	childcareWithCareCentres: {
		name: "Childcare",
		hint: "Fees at a registered TASKA or TADIKA for a child 6 or under, or at a registered care centre for a child 12 or under.",
	},
	/** Life insurance to 2025: you and your spouse. */
	lifeInsuranceSelfSpouse: {
		name: "Life insurance or family takaful",
		hint: "Premiums for you or your spouse, for policies not on Commitments.",
	},
	/** Life insurance from 2026: your child too. */
	lifeInsuranceWithChild: {
		name: "Life insurance or family takaful",
		hint: "Premiums for you, your spouse or your child, for policies not on Commitments.",
	},
	educationMedicalInsurance: {
		name: "Medical or education insurance",
		hint: "Premiums for you, your spouse or your child, for policies not on Commitments. For a medical rider, only the rider's premium counts.",
	},
	sspn: {
		name: "SSPN savings",
		hint: "Deposits in the year less withdrawals, for your own child. Withdrawals for the child's higher education don't reduce it.",
		note: "The limit is the same however many children. A married couple assessed separately: only one of them can claim it.",
	},
	prsDeferredAnnuity: {
		name: "Private Retirement Scheme (PRS)",
		hint: "Contributions to a PRS, and deferred annuity premiums.",
	},
	voluntaryEpf: {
		name: "Voluntary EPF",
		hint: (f: HintFacts) =>
			`Shares the EPF relief's ${ringgit(f.cap)} with the EPF from your salary. Above that, it can use life insurance's ${ringgit(f.overflowCap)}.`,
	},
	donations: {
		name: "Donations",
		hint: "Money given to a body LHDN has approved, or to the government. Only counted when you file.",
		note: "Money given to a person, or to a fund LHDN hasn't approved, doesn't count. Keep the official receipt.",
	},
	disabledSelf: {
		name: "You're a registered disabled person (OKU)",
		hint: "Registered with the Department of Social Welfare (JKM). On top of the relief for yourself.",
		answer: "Yes, I'm registered",
	},
	disabledSpouse: {
		name: "Your spouse is a registered disabled person (OKU)",
		hint: "Only where spouse relief applies: your spouse has no income, or you're assessed jointly.",
		answer: "Yes, registered",
	},
	supportingEquipment: {
		name: "Equipment for a disabled family member",
		hint: "Basic supporting equipment for you, your spouse, your child or a parent who is disabled.",
	},
	breastfeeding: {
		name: "Breastfeeding equipment",
		hint: "For a working mother with a child 2 or under. Not claimed in the year right after a claim.",
	},
	/** EV charging and composters, to 2025. */
	evCompost: {
		name: "EV charger or composter",
		hint: "Buying, installing, renting or subscribing to EV charging at home, or buying a household food-waste composter.",
		// Draft: the copy's note, with only the composter, which is all 2025 has.
		note: "A composter can be claimed in one year only while the relief runs.",
	},
	/** EV charging, composters, food-waste grinders and home CCTV, from 2026. */
	evCompostGrinderCctv: {
		name: "EV charger, composter, food-waste grinder or home CCTV",
		hint: "Buying, installing, renting or subscribing to EV charging at home, or buying a household food-waste composter or grinder, or home CCTV.",
		// Draft in the copy.
		note: "A composter, grinder or CCTV can be claimed in one year only while the relief runs.",
	},
	tourismAdmission: {
		name: "Tourist attractions and cultural events",
		hint: (f: HintFacts) =>
			`Entrance fees to tourist attractions, and tickets to cultural or arts events. Only in ${f.year}.`,
	},
	alimony: {
		name: "Alimony to a former wife",
		hint: (f: HintFacts) =>
			`Shares the ${ringgit(f.cap)} limit with spouse relief.`,
	},
	/**
	 * A first home's loan interest (#331), counted from a house loan's row only. The name is the
	 * start of the copy's "Counts as" answer (§6.3), the hint its field's hint.
	 */
	firstHomeLoanInterest: {
		name: "First-home loan interest",
		hint: "From your bank's yearly statement. Only the interest counts, not the whole instalment.",
	},
} as const satisfies Record<string, ReliefWords>;

export type TextId = keyof typeof RELIEFS;

/**
 * The kinds a relief asks for (#293), by kind id: the year file's sub-limit ids, and the kinds
 * the copy adds with no sub-limit of their own. `name` is the add sheet's (copy §8): a kind with a
 * sub-limit says it, from the file. `short` has no limit, for a line that says the limit itself,
 * such as Limits used's "{kind}: its {cap} limit reached" (copy §9).
 */
export const KINDS = {
	seriousDisease: { name: "Serious illness", short: "Serious illness" },
	fertility: {
		name: "Fertility treatment, for a married couple",
		short: "Fertility treatment",
	},
	vaccination: {
		name: (cap: Sen) => `Vaccination, up to ${ringgit(cap)}`,
		short: "Vaccination",
	},
	dental: {
		name: (cap: Sen) => `Dental check-ups and treatment, up to ${ringgit(cap)}`,
		short: "Dental",
	},
	checkupMentalHealthTests: {
		name: (cap: Sen) =>
			`Full check-ups, mental health, disease-detection tests and self-test kits, up to ${ringgit(cap)}`,
		short: "Check-ups and tests",
	},
	learningDisabilityChild: {
		name: (cap: Sen) =>
			`A child's learning disability, 18 or under: diagnosis, early intervention or therapy, up to ${ringgit(cap)}`,
		short: "A child's learning disability",
	},
	postnatalCare: {
		name: (cap: Sen) =>
			`Care after giving birth, at a care centre or by a registered carer, up to ${ringgit(cap)}`,
		short: "Care after giving birth",
	},
	breastfeedingEquipment: {
		name: (cap: Sen) =>
			`Breastfeeding equipment, for a child 2 or under, up to ${ringgit(cap)}`,
		short: "Breastfeeding equipment",
	},
	parentsCare: {
		name: "Treatment, special needs or a carer",
		short: "Treatment, special needs or a carer",
	},
	parentsFullCheckupVaccination: {
		name: (cap: Sen) => `Full check-up or vaccination, up to ${ringgit(cap)}`,
		short: "Check-up or vaccination",
	},
	courseLawTechnical: {
		name: "A course up to degree level in law, accounting, Islamic finance, or a technical, vocational, industrial, scientific or technology field",
		short: "A course up to degree level",
	},
	coursePostgraduate: {
		name: "A master's degree or doctorate, any field",
		short: "A master's degree or doctorate",
	},
	upskilling: {
		name: (cap: Sen) =>
			`An up-skilling course recognised by the Department of Skills Development, up to ${ringgit(cap)}`,
		short: "Up-skilling courses",
	},
	recognisedCourse: {
		name: "Your own certificate, diploma, degree, master's or doctorate, any field",
		short: "A recognised course of your own",
	},
	otherCourses: {
		name: (cap: Sen) =>
			`A class outside work for you or your spouse, or a child's STEM, arts, language or religion class, up to ${ringgit(cap)}`,
		short: "Classes outside work, and a child's classes",
	},
	sportsActivities: {
		name: "Equipment, facilities, competitions, gym or training",
		short: "Equipment, facilities, competitions, gym or training",
	},
	sportsShoes: {
		name: (cap: Sen) => `Sports shoes, up to ${ringgit(cap)}`,
		short: "Sports shoes",
	},
} as const;

export type KindId = keyof typeof KINDS;

/** The donation tile's two choices (#293). `percent` is the approved bodies' share, from the file. */
export const DONATION_CHOICES = {
	approvedBody: (percent: number) =>
		`To an LHDN-approved body (up to ${percent}% of your taxed pay for the year)`,
	government: "To the government or a local council (no limit)",
} as const;

export type DonationChoiceId = keyof typeof DONATION_CHOICES;
