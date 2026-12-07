// The Salary screen's words (spec #13 §2, §4, §5, §6, §10). The calculator returns reason and
// error codes; this file turns them into the lines people read. Every string is here, so Malay
// can follow without touching the screen.

import {
	type Breakdown,
	type DetailsError,
	LATEST_YEAR,
	type MaritalStatus,
	type Options,
	type Year,
	yearFacts,
} from "#/breakdown";
import { formatRinggit, type Sen } from "#/design-system";
import { formatDate } from "#/site/language";

export const STATUS_LABEL: Record<MaritalStatus, string> = {
	single: "Single",
	"married-spouse-working": "Married, spouse works",
	"married-spouse-not-working": "Married, spouse doesn't work",
	"divorced-or-widowed": "Divorced or widowed",
};

/** The order the marital status options appear in. */
export const STATUSES: MaritalStatus[] = [
	"single",
	"married-spouse-working",
	"married-spouse-not-working",
	"divorced-or-widowed",
];

export const isMarried = (status: MaritalStatus) =>
	status === "married-spouse-working" ||
	status === "married-spouse-not-working";

export const FIELDS = {
	salary: {
		label: "Monthly salary",
		help: "Before deductions. Leave out allowances, overtime and bonus.",
	},
	age: { label: "Age", help: "In whole years." },
	status: {
		label: "Marital status",
		notWorkingHelp: "Your spouse has no income, or you're taxed jointly.",
	},
	children: {
		label: "Children under 18",
		help: "Count the children you claim for. Older children who are studying, and children with a disability, can get more relief, which isn't included yet.",
	},
} as const;

/** The salary field's error for a code, or `undefined` when the code isn't about salary or can't be typed. */
export function salaryError(errors: DetailsError[]): string | undefined {
	if (errors.includes("salary-required")) return "Enter your monthly salary";
	if (errors.includes("salary-below-minimum"))
		return "Enter an amount from RM1,700, the minimum wage";
	if (errors.includes("salary-over-max"))
		return "Enter an amount up to RM100,000";
	return undefined;
}

/** The age field's error, as `salaryError`. */
export function ageError(errors: DetailsError[]): string | undefined {
	if (errors.includes("age-required")) return "Enter your age";
	if (errors.includes("age-out-of-range")) return "Enter an age from 15 to 99";
	return undefined;
}

/** Whether a field's error is a "required" one, which shows only after leaving the field. */
export const isRequiredError = (errors: DetailsError[]) =>
	errors.includes("salary-required") || errors.includes("age-required");

/** The out-of-date line over a dimmed breakdown (§4.1): a whole sentence each, for translation. */
export function outOfDate(salaryBad: boolean, ageBad: boolean) {
	if (salaryBad && ageBad) return "Not updated. Check your salary and age.";
	if (salaryBad) return "Not updated. Check your salary.";
	return "Not updated. Check your age.";
}

const childrenText = (n: number) =>
	n === 1 ? "1 child under 18" : `${n} children under 18`;

/** The collapsed card's one line: "RM 5,000.00 a month · age 30 · Married, spouse works · 2 children". */
export function summary(
	salary: Sen,
	age: number,
	status: MaritalStatus,
	children: number,
) {
	const parts = [`${formatRinggit(salary)} a month`, `age ${age}`];
	parts.push(STATUS_LABEL[status]);
	if (status !== "single")
		parts.push(children === 1 ? "1 child" : `${children} children`);
	return parts.join(" · ");
}

/** The share of the gross salary, to one decimal place: "85.4%". */
export const percent = (part: Sen, whole: Sen) =>
	`${(Math.round((part / whole) * 1000) / 10).toLocaleString("en-MY")}%`;

/** The most a payslip's EPF can differ from the Third Schedule's rounding: a language-free fact, passed to each language's sentence. */
export const EPF_ROUNDING_GAP: Sen = 100;

/** The take-home card's second line, when anything applies (§4.2). */
export function takeHomeSecondLine(
	status: MaritalStatus,
	children: number,
	options: Options,
): string | undefined {
	const parts: string[] = [];
	if (status !== "single") {
		parts.push(STATUS_LABEL[status]);
		if (children > 0) parts.push(childrenText(children));
	}
	if (yearFacts(options.year).hasSkbbk && !options.skbbk)
		parts.push("Without LINDUNG 24 Jam");
	return parts.length > 0 ? parts.join(" · ") : undefined;
}

export const yearButton = (year: Year) => ({
	text: `${year} rules`,
	label: `${year} rules, change the year`,
});

/** The Financial year group's help, with the next year named once the calendar has passed the latest. */
export function yearHelp(calendarYear: number) {
	const help = "The year whose EPF, SOCSO, EIS and tax rules are used.";
	return calendarYear > LATEST_YEAR
		? `${help} ${calendarYear} will be added once its rules are confirmed.`
		: help;
}

/** EPF's basis line. One line only: the age line wins (§4.3). */
export function epfBasis(b: Breakdown, year: Year) {
	const { reasons } = b.epf;
	if (reasons.includes("age-75")) return "None from age 75";
	if (reasons.includes("age-60"))
		return "None from age 60. Your employer still pays 4%";
	if (reasons.includes("above-20000"))
		return "11%, rounded up to the next ringgit";
	if (reasons.includes("wage-floor"))
		return `11% of the ${formatRinggit(yearFacts(year).minimumWage)} minimum wage`;
	return `11% of ${formatRinggit(b.grossSalary)}`;
}

/** SOCSO's basis line: the 60+ line replaces the usual one, after the ceiling line when both apply. */
export function socsoBasis(b: Breakdown, options: Options) {
	const facts = yearFacts(options.year);
	const { reasons } = b.socso;
	const lines: string[] = [];
	if (reasons.includes("ceiling"))
		lines.push(`Stops rising above ${formatRinggit(facts.socsoCeiling)}`);
	if (reasons.includes("age-60"))
		lines.push(
			facts.hasSkbbk && options.skbbk
				? "All of it is LINDUNG 24 Jam from age 60. Your employer still pays for injury at work"
				: "None from age 60. Your employer still pays for injury at work",
		);
	if (lines.length > 0) return lines.join(". ");
	if (!facts.hasSkbbk) return "About 0.5% of your salary";
	return options.skbbk
		? `Includes LINDUNG 24 Jam, ${formatRinggit(b.socso.skbbk)}`
		: "LINDUNG 24 Jam not included";
}

export function eisBasis(b: Breakdown, year: Year) {
	const { reasons } = b.eis;
	if (reasons.includes("under-18")) return "None under 18";
	if (reasons.includes("age-60")) return "None from age 60";
	if (reasons.includes("ceiling"))
		return `Stops rising above ${formatRinggit(yearFacts(year).eisCeiling)}`;
	return "About 0.2% of your salary";
}

export const pcbBasis = (b: Breakdown) =>
	b.pcb.reasons.includes("none")
		? "No tax at this salary"
		: "Your year's tax ÷ 12";

export interface Note {
	id: string;
	title: string;
	sentence?: string;
}

/** The notes that change this result, in §5's order. Each follows a reason code, not the row's line. */
export function notes(
	b: Breakdown,
	options: Options,
	calendarYear: number,
): Note[] {
	const facts = yearFacts(options.year);
	const list: Note[] = [];
	if (calendarYear > LATEST_YEAR)
		list.push({
			id: "calendar",
			title: `${calendarYear}'s rules aren't in Petawang yet`,
			sentence: `This uses ${options.year}'s rules, so your ${calendarYear} payslip may differ.`,
		});
	if (b.epf.reasons.includes("wage-floor"))
		list.push({
			id: "wage-floor",
			title: `EPF is worked out on the ${formatRinggit(facts.minimumWage)} minimum wage`,
		});
	if (b.eis.reasons.includes("under-18"))
		list.push({ id: "under-18", title: "No EIS under 18" });
	if (
		b.epf.reasons.includes("age-60") ||
		b.socso.reasons.includes("age-60") ||
		b.eis.reasons.includes("age-60")
	)
		list.push({
			id: "age-60",
			title: "Age 60 rules are used for the whole year",
		});
	if (b.epf.reasons.includes("age-75"))
		list.push({ id: "age-75", title: "EPF stops from age 75" });
	if (facts.hasSkbbk && options.skbbk)
		list.push({
			id: "skbbk",
			title: "LINDUNG 24 Jam is counted for all 12 months",
			sentence: `It started in June ${options.year}.`,
		});
	if (b.epf.reasons.includes("above-20000"))
		list.push({
			id: "above-20000",
			title: `EPF rounds up above ${formatRinggit(facts.epfRoundsUpAbove)}`,
			sentence: `Your payslip may differ by up to ${formatRinggit(EPF_ROUNDING_GAP)}.`,
		});
	return list;
}

/** The zakat card's row for RM 0.00: why there's none (§4.5). */
export function zakatNoneBasis(counted: Sen, nisab: Sen, year: Year) {
	return `None. PPZ counts ${formatRinggit(counted)} of your year's salary, after EPF and its allowances. That's below the nisab, the least zakat is due on: ${formatRinggit(nisab)} for ${year}.`;
}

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

export const OPTIONS_TEXT = {
	skbbk: {
		label: "Include LINDUNG 24 Jam (SKBBK)",
		help: "Most employees pay this. The opt-out window closed on 31 August 2026, and first-time workers must contribute, so turn it off only to compare, or if you've already opted out.",
	},
	zakat: {
		label: "Show zakat",
		help: "For Muslims working in KL, Putrajaya or Labuan. Shows the zakat you'd pay at this salary. It isn't taken out of your take-home.",
	},
	wife: {
		label: "Include the deduction for a wife",
		help: "PPZ lets a husband deduct RM5,000 a year for his wife.",
	},
} as const;

/** "5 June 2026": a YYYY-MM-DD day in this module's language, English. */

/** The Gross salary row's basis line. Not in spec #13 §4.3: wording for the owner to settle. */
export const GROSS_BASIS = "Before deductions, without allowances";

/**
 * The fixed assumptions in "How this is worked out" (spec #13 §4.2 item 7) that hold for every
 * breakdown. /about lists the same lines (#39).
 */
export const ASSUMPTIONS = {
	sameSalary: "The same salary every month, January to December.",
	noExtras: "No allowances or overtime, and no bonus.",
	oneEmployer: "A private-sector job with one employer.",
} as const;

export const EMPLOYER_CAPTION = "What you and your employer pay each month";

/** The Salary page's own heading, for screen readers (the page shows its parts' headings). */
export const SCREEN = { heading: "Salary breakdown" } as const;

/** The "Your details" card (§2, §3, §6, §10.4). */
export const DETAILS = {
	heading: "Your details",
	/** The card's button: Done when open, Edit details when collapsed; the header's button too. */
	done: "Done",
	edit: "Edit details",
	/** The 6-month note's title, with the day the details were saved (YYYY-MM-DD). */
	savedOn: (iso: string) =>
		`You saved these details on ${formatDate(iso, "en")}`,
	checkAge: "Check your age is still right.",
	editAge: "Edit your age",
	takeHome: "Take-home a month",
	seeBreakdown: "See your breakdown",
} as const;

/** The breakdown under the Details (§4.2 to §4.5). Each sentence is one string or one function. */
export const BREAKDOWN = {
	/** The section's name for screen readers. */
	name: "Your breakdown",
	takeHome: "Take-home a month",
	/** The take-home as a share of the gross salary: "85.4% of RM 5,000.00". */
	share: (takeHome: Sen, gross: Sen) =>
		`${percent(takeHome, gross)} of ${formatRinggit(gross)}`,
	year: "Financial year",
	where: "Where your salary goes",
	/** The bar's legend names. */
	bar: {
		takehome: "Take-home",
		epf: "EPF",
		socso: "SOCSO",
		eis: "EIS",
		pcb: "PCB",
	},
	rows: {
		gross: "Gross salary",
		epf: "Employees Provident Fund (EPF)",
		socso: "Social Security (SOCSO)",
		eis: "Employment Insurance (EIS)",
		pcb: "Income tax (PCB)",
		total: "Total deductions",
	},
	zakat: {
		heading: "Zakat, for information",
		overTax: {
			title: "Your zakat is more than your income tax",
			body: "The part above your tax isn't refunded.",
		},
		monthly: "Zakat a month",
		left: "Left after paying zakat, a month",
		annual: "Zakat for the year",
		rebate: "Claimable as a tax rebate, for the year",
		notRefunded: "Not refunded, for the year",
		explanation:
			"Zakat paid on your salary reduces your income tax by the same amount, up to your tax for the year. You claim it when you file, or your employer can deduct it each month through PPZ, which lowers your PCB.",
	},
	employer: {
		heading: "What your employer pays",
		/** "RM 1,100.00 a month goes into your EPF account: RM 550.00 from you and RM 650.00 from your employer." */
		intoEpf: (total: Sen, you: Sen, employer: Sen) =>
			`${formatRinggit(total)} a month goes into your EPF account: ${formatRinggit(you)} from you and ${formatRinggit(employer)} from your employer.`,
		/** The table's row header and columns. */
		scheme: "Scheme",
		you: "You",
		yourEmployer: "Your employer",
		schemes: { epf: "EPF", socso: "SOCSO", eis: "EIS" },
		/** "Your employer's total cost: RM 5,700.00 a month." */
		totalCost: (cost: Sen) =>
			`Your employer's total cost: ${formatRinggit(cost)} a month.`,
	},
	working: {
		heading: "How this is worked out",
		/** "2026's rules. Older payslips may have used earlier ones." */
		rules: (year: Year) =>
			`${year}'s rules. Older payslips may have used earlier ones.`,
		reliefs:
			"PCB may turn out lower once your reliefs are counted when you file.",
		/** Above the Third Schedule's rows, where EPF rounds up to the next ringgit. */
		epfRounding: (gap: Sen) =>
			`EPF may differ from your payslip by up to ${formatRinggit(gap)}.`,
	},
} as const;

/** The sources card, with the breakdown and before one (§4.2 item 8). */
export const SOURCES = { heading: "Sources" } as const;

/** The card's lines about what's on this device (§6). */
export const DEVICE = {
	clear: "Clear saved details",
	cleared: "Cleared from this device",
	returnVisit: "Using the details saved on this device.",
} as const;

export const PRIVACY = {
	saved:
		"What you enter stays on this device. Petawang doesn't send it anywhere. It's kept in this browser until you clear it.",
	blocked:
		"What you enter stays on this device. Petawang doesn't send it anywhere. This browser isn't letting Petawang keep it, so it will be gone when you close it.",
} as const;

export { DISCLAIMER } from "#/seo/brand";

/**
 * The empty state (spec #13 §4.1, #36): what the screen works out and from which rules, before
 * anything is entered, so a visitor from a search or a shared link can tell. Each sentence is a
 * whole string, for translation. Scheme names: plain name, then the acronym, then the Malay one.
 */
export const EMPTY = {
	title: "See where your salary goes",
	line: "Enter your monthly salary and age. Your take-home, each deduction and what your employer pays will show here.",
	explanation: (year: Year) => [
		`Petawang works out what a monthly salary in Malaysia turns into, using ${year} rules.`,
		"It shows the Employees Provident Fund (EPF, or KWSP), Social Security (SOCSO, or PERKESO), Employment Insurance (EIS, or SIP) and income tax (PCB).",
		"It also shows what an employer pays.",
		"Each figure comes with the rule behind it.",
		"The sources are below.",
	],
};

/** The breakdown's last card, under 60, which links to Your map (#88, W8 on #64). */
export const SALARY_CARD = {
	title: "What this adds up to by 60",
	body: (intoEpf: Sen) =>
		`${formatRinggit(intoEpf)} a month goes into EPF. Your map shows where your EPF retirement savings could be by 60, next to EPF's Basic Savings.`,
	link: "See Your map",
} as const;
