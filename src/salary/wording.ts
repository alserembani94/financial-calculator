// The Salary screen's words (spec #13 §2, §4, §5, §6, §10). The calculator returns reason and
// error codes; this file turns them into the lines people read. Every string is here, so Malay
// can follow without touching the screen.

import {
	type AllowanceKind,
	type Breakdown,
	type DetailsError,
	LATEST_YEAR,
	type MaritalStatus,
	type Options,
	type OtherPay,
	type OtherPayKind,
	PCB_MINIMUM,
	type Year,
	yearFacts,
} from "#/breakdown";
import { EPF_NONE_UP_TO } from "#/breakdown/rules";
import { formatRinggit, type Sen } from "#/design-system/lib/money";
import { formatDate } from "#/site/language";
import type { LinkSentence } from "#/site/link-sentence";
import { CONTROLS, sourcePublisher, sourceTitle } from "#/site/wording";
import {
	EPF_ROUNDING_GAP,
	hasOtherPay,
	sharePercent,
	taxFreeLimit,
	taxTreatment,
	type Varying,
} from "./facts";
import type { OtherPayProblem } from "./other-pay-form";

// The words other pages read too, in their own module so those pages don't load the rest.
export { ASSUMPTIONS, DEVICE, PRIVACY, TERMS } from "./shared/wording";

export const STATUS_LABEL: Record<MaritalStatus, string> = {
	single: "Single",
	"married-spouse-working": "Married, spouse works",
	"married-spouse-not-working": "Married, spouse doesn't work",
	"divorced-or-widowed": "Divorced or widowed",
};

/** Allowances, overtime and commission by kind (#561). */
export const OTHER_PAY_NAME: Record<OtherPayKind, string> = {
	travel: "Travel allowance",
	meal: "Meal allowance",
	parking: "Parking allowance",
	childcare: "Childcare allowance",
	allowance: "Allowance",
	overtime: "Overtime",
	commission: "Commission",
};

/** What isn't deducted from this other pay: "No EPF, SOCSO or EIS. Taxed above RM 500.00". */
export function otherPayBasis(pay: OtherPay, year: Year): string | undefined {
	if (!("epf" in pay)) return pay.kind === "overtime" ? "No EPF" : undefined;
	const tax = taxTreatment(pay, year);
	const parts: string[] = [];
	if (!pay.epf) parts.push("No EPF, SOCSO or EIS");
	if (tax === "not-taxed") parts.push("Not taxed");
	else if (tax !== "taxed") parts.push(`Taxed above ${formatRinggit(tax)}`);
	return parts.length > 0 ? parts.join(". ") : undefined;
}

/** What this pay is called: the person's own name for it, else its kind's. */
export const otherPayName = (pay: OtherPay) =>
	("name" in pay && pay.name) || OTHER_PAY_NAME[pay.kind];

const payInSentence = (pay: OtherPay) =>
	("name" in pay && pay.name) || OTHER_PAY_NAME[pay.kind].toLowerCase();

const EPF_USUALLY = "Usually yes. Your payslip shows what your employer does.";

/** The list of other pay under the salary, and the sheet that adds to it (#567, #569). */
export const OTHER_PAY = {
	heading: "Other pay you get every month",
	add: "Add other pay",
	/** In place of Add once every kind is used up. */
	full: "You've added every kind of pay this list holds. Remove one to add another.",
	/** With its amount, so two allowances with no name can be told apart. */
	edit: (pay: OtherPay) =>
		`Edit ${payInSentence(pay)}, ${formatRinggit(pay.amount)}`,
	pickTitle: "What do you get every month?",
	pickNote:
		"Add what your payslip shows in a usual month. Leave out claims for money you spent, and any yearly bonus.",
	/** After the note, where a bonus goes instead (#586). */
	pickBonus: ["Add a bonus on ", "Pay changes", "."] as LinkSentence,
	pickName: {
		...OTHER_PAY_NAME,
		allowance: "Another allowance",
	} satisfies Record<OtherPayKind, string>,
	pickHelp: {
		travel: "A fixed amount for travel, petrol or a car.",
		meal: "A fixed amount for food.",
		parking: "A fixed amount for parking.",
		childcare: "A fixed amount for your children's care.",
		allowance: "Housing, phone, shift or cost of living.",
		overtime: "Only if you get it most months.",
		commission: "Only if you get it most months.",
	} satisfies Record<OtherPayKind, string>,
	formTitle: {
		add: (kind: OtherPayKind) => `Add ${OTHER_PAY_NAME[kind].toLowerCase()}`,
		edit: (kind: OtherPayKind) => `Edit ${OTHER_PAY_NAME[kind].toLowerCase()}`,
	},
	/** The back button's name for screen readers: it shows an arrow only. */
	back: "Back to the kinds of pay",
	amount: {
		travel: "Travel allowance a month",
		meal: "Meal allowance a month",
		parking: "Parking allowance a month",
		childcare: "Childcare allowance a month",
		allowance: "Allowance a month",
		overtime: "Overtime in a usual month",
		commission: "Commission in a usual month",
	} satisfies Record<OtherPayKind, string>,
	amountHelp: (kind: OtherPayKind) => {
		if (kind === "overtime")
			return "The amount you usually get. EPF isn't taken from overtime. A yearly bonus doesn't go here.";
		if (kind === "commission")
			return "The amount you usually get. A yearly bonus doesn't go here.";
		return "Before deductions. Leave out claims for money you spent.";
	},
	epf: "Is EPF taken from this?",
	/**
	 * The EPF Act leaves out "travelling allowance"; whether a fixed amount for travel or parking is
	 * one isn't settled (docs/research), so those lines say employers differ.
	 */
	epfHelp: (kind: AllowanceKind) =>
		`${
			{
				travel:
					"EPF law leaves out travelling allowances, but employers differ on a fixed amount. Your payslip shows what yours does.",
				parking:
					"Employers differ on a fixed parking allowance. Your payslip shows what yours does.",
				meal: EPF_USUALLY,
				childcare: EPF_USUALLY,
				allowance: EPF_USUALLY,
			}[kind]
		} Petawang uses the same answer for SOCSO and EIS.`,
	taxed: "Is it taxed?",
	taxedHelp: (kind: AllowanceKind, year: Year) => {
		const limit = taxFreeLimit(kind, year) ?? 0;
		const limits = `${formatRinggit(limit)} a month (${formatRinggit(limit * 12)} a year)`;
		return {
			travel: `LHDN doesn't tax the first ${limits} of an allowance for official duties. With No, only what's above it is taxed.`,
			meal: "Usually not, up to what you spend, if every employee gets the same rate or your employer sets the rate in writing.",
			parking: "Usually not, up to what you spend on parking.",
			childcare: `LHDN doesn't tax the first ${limits}, for children up to 12. With No, only what's above it is taxed.`,
			allowance: "Usually yes.",
		}[kind];
	},
	yes: "Yes",
	no: "No",
	name: "Name (optional)",
	nameHelp: "Such as Housing or Phone. It shows in your breakdown.",
	saveAdd: "Add",
	saveEdit: "Save changes",
	cancel: "Cancel",
	remove: (pay: OtherPay) => `Remove ${payInSentence(pay)}`,
	removeConfirm: (pay: OtherPay) =>
		`Remove ${payInSentence(pay)}, ${formatRinggit(pay.amount)}?`,
	removeYes: "Remove",
	removeKeep: "Keep",
	errors: {
		empty: "Enter the amount",
		zero: "Enter an amount above RM0",
		tooLarge: "Enter an amount up to RM100,000",
	} satisfies Record<OtherPayProblem, string>,
} as const;

export const FIELDS = {
	salary: {
		label: "Monthly salary",
		help: "Your salary only, before any deductions.",
	},
	age: { label: "Age", help: "In whole years." },
	status: {
		label: "Marital status",
		notWorkingHelp: "Your spouse has no income, or you're taxed jointly.",
		/**
		 * Draft (#447, CR447-1): LHDN's own Category 3 wording names "single with an adopted child"
		 * (pcb.md §2); nothing wider is claimed.
		 */
		divorcedHelp:
			"Also for a single person with an adopted child: LHDN groups them with divorced or widowed people.",
	},
	children: {
		label: "Children under 18",
		help: "Count the children you claim for. Older children who are studying, and children with a disability, can get more relief, which isn't included yet.",
	},
} as const;

/** The salary field's error for a code, or `undefined` when the code isn't about salary or can't be typed. */
export function salaryError(errors: DetailsError[]): string | undefined {
	if (errors.includes("salary-required")) return "Enter your monthly salary";
	if (errors.includes("salary-negative")) return "Enter RM0 or more";
	if (errors.includes("salary-over-max"))
		return "Enter an amount up to RM100,000";
	return undefined;
}

/** The age field's error, as `salaryError`. */
export function ageError(errors: DetailsError[]): string | undefined {
	if (errors.includes("age-required")) return "Enter your age";
	// A fraction typed stays as typed (#436), so it's said rather than rounded.
	if (errors.includes("age-not-whole")) return "Enter your age in whole years";
	if (errors.includes("age-out-of-range")) return "Enter an age from 15 to 99";
	return undefined;
}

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
	otherPay: Sen = 0,
) {
	const parts = [`${formatRinggit(salary)} a month`];
	if (otherPay > 0) parts.push(`${formatRinggit(otherPay)} other pay`);
	parts.push(`age ${age}`);
	parts.push(STATUS_LABEL[status]);
	if (status !== "single")
		parts.push(children === 1 ? "1 child" : `${children} children`);
	return parts.join(" · ");
}

/** The share of the pay, to one decimal place: "85.4%". 0% of no pay. */
export const percent = (part: Sen, whole: Sen) =>
	`${sharePercent(part, whole).toLocaleString("en-MY")}%`;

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
export function epfBasis(b: Breakdown) {
	const { reasons } = b.epf;
	const pay = formatRinggit(b.pay.epf);
	const partOfPay = b.pay.epf !== b.pay.total;
	if (reasons.includes("age-75")) return "None from age 75";
	// Before the age-60 line: the employer pays nothing on this either.
	if (b.pay.epf <= EPF_NONE_UP_TO)
		return partOfPay
			? `None on ${pay}, the pay EPF counts`
			: `None on ${formatRinggit(EPF_NONE_UP_TO)} or less`;
	if (reasons.includes("age-60"))
		return "None from age 60. Your employer still pays 4%";
	if (reasons.includes("above-20000"))
		return partOfPay
			? `11% of ${pay}, the pay EPF counts, rounded up to the next ringgit`
			: "11%, rounded up to the next ringgit";
	return partOfPay ? `11% of ${pay}, the pay EPF counts` : `11% of ${pay}`;
}

/** A salary only, or with other pay (#566). */
const yourPay = (b: Breakdown) => (hasOtherPay(b) ? "your pay" : "your salary");

/** SOCSO's basis line: the 60+ line replaces the usual one, after the ceiling line when both apply. */
export function socsoBasis(b: Breakdown, options: Options) {
	const facts = yearFacts(options.year);
	const { reasons } = b.socso;
	if (b.pay.socsoEis === 0) return "None, as there's no pay SOCSO counts";
	const lines: string[] = [];
	if (reasons.includes("ceiling"))
		lines.push(`Stops rising above ${formatRinggit(facts.socsoCeiling)}`);
	if (reasons.includes("age-60"))
		lines.push(
			facts.hasSkbbk && options.skbbk
				? "All of it is LINDUNG 24 Jam from age 60. Your employer still pays for injury at work"
				: "None from age 60. Your employer still pays for injury at work",
		);
	const counted = `${formatRinggit(b.pay.socsoEis)}, the pay SOCSO counts`;
	const partOfPay = b.pay.socsoEis !== b.pay.total;
	if (lines.length === 0 && !facts.hasSkbbk)
		return `About 0.5% of ${partOfPay ? counted : yourPay(b)}`;
	if (lines.length === 0)
		lines.push(
			options.skbbk
				? `Includes LINDUNG 24 Jam, ${formatRinggit(b.socso.skbbk)}`
				: "LINDUNG 24 Jam not included",
		);
	// Above the ceiling the pay it counts changes nothing.
	if (partOfPay && b.socso.employee > 0 && !reasons.includes("ceiling"))
		lines.push(`Worked out on ${counted}`);
	return lines.join(". ");
}

export function eisBasis(b: Breakdown, year: Year) {
	const { reasons } = b.eis;
	if (reasons.includes("under-18")) return "None under 18";
	if (reasons.includes("age-60")) return "None from age 60";
	if (b.pay.socsoEis === 0) return "None, as there's no pay EIS counts";
	if (reasons.includes("ceiling"))
		return `Stops rising above ${formatRinggit(yearFacts(year).eisCeiling)}`;
	return b.pay.socsoEis !== b.pay.total
		? `About 0.2% of ${formatRinggit(b.pay.socsoEis)}, the pay EIS counts`
		: `About 0.2% of ${yourPay(b)}`;
}

/**
 * PCB's basis line, with LHDN's rounding rules (pcb.md §3.6) and their source (#443). Draft: the
 * rounding and minimum lines are for Atif to settle.
 */
export function pcbBasis(b: Breakdown, year: Year) {
	const { reasons } = b.pcb;
	if (reasons.includes("none"))
		return hasOtherPay(b) ? "No tax on this pay" : "No tax at this salary";
	const source = `${CONTROLS.source}: ${sourcePublisher("lhdn")}, ${sourceTitle("lhdn", year)}`;
	const taxed =
		b.pay.taxed === b.pay.total
			? ""
			: `Worked out on ${formatRinggit(b.pay.taxed)} a month, the pay that's taxed. `;
	const basis = `${taxed}Your year's tax ÷ 12, rounded up to the next 5 sen (${source})`;
	// Draft (Atif, 2026-12-21): the whole year's tax is under the minimum, so no month reaches it.
	if (reasons.includes("year-under-minimum"))
		return `${basis}. LHDN deducts nothing when a month's PCB would be under ${formatRinggit(PCB_MINIMUM)}. Your whole year's tax is under that too, so no PCB is deducted this year. The tax is worked out when you file your return.`;
	// Draft (CR443-1): the average stays; payroll takes it in later months (pcb.md §3.11).
	if (reasons.includes("under-minimum"))
		return `${basis}. LHDN deducts nothing when a month's PCB would be under ${formatRinggit(PCB_MINIMUM)}, so the tax is deducted later in the year instead.`;
	return basis;
}

export interface Note {
	id: string;
	title: string;
	sentence?: string;
}

/**
 * What EPF is worked out on below the minimum wage, and the least it can be for full-time work, as a
 * sentence to add; empty when that minimum doesn't apply. From 60 only the employer pays. The
 * calculator tool says it in the same words.
 */
export function fullTimeEpf({ epf, pay }: Pick<Breakdown, "epf" | "pay">) {
	if (!epf.fullTimeMinimum) return "";
	const { employee, employer } = epf.fullTimeMinimum;
	const base = pay.epf === pay.total ? "your actual pay" : "the pay EPF counts";
	const least =
		employee > 0
			? `your share is at least ${formatRinggit(employee)}`
			: `your employer's share is at least ${formatRinggit(employer)}`;
	return ` EPF here is worked out on ${base}. For full-time work, ${least} a month.`;
}

/** The notes that change this result, in §5's order. Each follows a reason code or a figure, not the row's line. */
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
	// The minimum wage is for basic pay, so other pay doesn't lift a salary over it.
	// No pay at all is someone without a job, so there's nothing to warn about.
	if (b.pay.total > 0 && b.grossSalary < facts.minimumWage)
		list.push({
			id: "below-minimum-wage",
			title: `This salary is below the minimum wage, ${formatRinggit(facts.minimumWage)} a month`,
			sentence: `That's the rate for full-time work (Minimum Wages Order 2024).${fullTimeEpf(b)}`,
		});
	if (b.takeHome < 0)
		list.push({
			id: "take-home-below-zero",
			title: "The deductions are more than your pay",
			sentence: "So the take-home is below zero.",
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
	if (b.socso.skbbk > 0)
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
export function zakatNoneBasis(
	counted: Sen,
	nisab: Sen,
	year: Year,
	otherPay = false,
) {
	return `None. PPZ counts ${formatRinggit(counted)} of your year's ${otherPay ? "pay" : "salary"}, after EPF and its allowances. That's below the nisab, the least zakat is due on: ${formatRinggit(nisab)} for ${year}.`;
}

export const OPTIONS_TEXT = {
	skbbk: {
		label: "Include LINDUNG 24 Jam (SKBBK)",
		help: "Most employees pay this. The opt-out window closed on 31 August 2026, and first-time workers must contribute, so turn it off only to compare, or if you've already opted out.",
	},
	zakat: {
		label: "Show zakat",
		help: "For Muslims working in KL, Putrajaya or Labuan. Shows the zakat you'd pay at this salary. It isn't taken out of your take-home.",
		/** With other pay, which zakat counts too (#566). */
		helpOtherPay:
			"For Muslims working in KL, Putrajaya or Labuan. Shows the zakat you'd pay on your total pay. It isn't taken out of your take-home.",
	},
	wife: {
		label: "Include the deduction for a wife",
		/** The second sentence is a draft (#447): zakat.md §2, "Gender / spouse". */
		help: "PPZ lets a husband deduct RM\u00a05,000 a year for his wife. PPZ publishes no deduction for a husband.",
	},
} as const;

/** "5 June 2026": a YYYY-MM-DD day in this module's language, English. */

/** The Gross salary row's basis line. Not in spec #13 §4.3: wording for the owner to settle. */
export const GROSS_BASIS = "Before deductions, without allowances";

/** The same, when other pay is listed under it (#566). */
export const GROSS_BASIS_LISTED = "Before deductions";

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
	takeHomeUsual: "Take-home in a usual month",
	seeBreakdown: "See your breakdown",
} as const;

/** The breakdown under the Details (§4.2 to §4.5). Each sentence is one string or one function. */
export const BREAKDOWN = {
	/** The section's name for screen readers. */
	name: "Your breakdown",
	takeHome: "Take-home a month",
	/** With other pay, which is entered as a usual month's (#566). */
	takeHomeUsual: "Take-home in a usual month",
	/** The take-home as a share of all the pay: "85.4% of RM 5,000.00". */
	share: (takeHome: Sen, pay: Sen) =>
		`${percent(takeHome, pay)} of ${formatRinggit(pay)}`,
	year: "Financial year",
	where: "Where your salary goes",
	/** The salary and other pay together (#566). */
	totalPay: "Total pay",
	whereUsual: "Where your pay goes in a usual month",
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
	/** Over the two cards that lead to other pages: Commitments and Your map (#522). */
	elsewhere: "On your other pages",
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

/** The first two of "How this is worked out", with other pay (#566). */
export const OTHER_PAY_ASSUMPTIONS = {
	samePay: "The same pay every month, January to December.",
	otherPay: "Your other pay as you entered it, for a usual month. No bonus.",
} as const;

/** The sources card, with the breakdown and before one (§4.2 item 8). */
export const SOURCES = { heading: "Sources" } as const;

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

/**
 * The way to Tax relief (#333, copy §14 `salary.toTaxRelief`): under the tax result, with or without
 * a salary, for the year Salary shows. A fact and a link, never a figure to claim (ADR-0001).
 */
export const TO_TAX_RELIEF = (year: Year): LinkSentence => [
	`PCB counts only some reliefs. See what else counts for ${year} on `,
	"Tax relief",
	".",
];

/** The way to Pay changes, under the pay fields (#586). */
export const TO_PAY_CHANGES: LinkSentence = [
	"Did your pay change this year? See the difference it makes on ",
	"Pay changes",
	".",
];

/** The breakdown's last card, under 60, which links to Your map (#88, W8 on #64). */
export const SALARY_CARD = {
	title: "What this adds up to by 60",
	body: (intoEpf: Sen) =>
		`${formatRinggit(intoEpf)} a month goes into EPF. Your map shows where your EPF retirement savings could be by 60, next to EPF's Basic Savings.`,
	link: "See Your map",
} as const;

const VARYING_NAME: Record<Varying, string> = {
	overtime: "overtime",
	commission: "commission",
	both: "overtime and commission",
};

const VARYING_CARD_TITLE: Record<Varying, string> = {
	overtime: "Overtime can change each month",
	commission: "Commission can change each month",
	both: "Overtime and commission can change each month",
};

/** Beside other pages' figures when overtime or commission is counted in them (#568). */
export const VARYING = {
	/** Under a figure that counts it. */
	counted: (kinds: Varying) =>
		`Includes your usual ${VARYING_NAME[kinds]}, which can change each month.`,
	/** The same figure in a month without it: a fact beside the usual one, never a signal. */
	without: (kinds: Varying, figure: string) =>
		`In a month without ${VARYING_NAME[kinds]}: ${figure}.`,
	/** Salary's card after the take-home (#569): a month without it, and the difference. */
	card: {
		title: (kinds: Varying) => VARYING_CARD_TITLE[kinds],
		note: "The other figures on this page are for a usual month.",
		without: (kinds: Varying) => `Take-home without ${VARYING_NAME[kinds]}`,
		difference: "Difference from your usual month",
	},
	/** Beside an estimate of EPF savings. */
	epf: "This counts your commission as if you get your usual amount every month.",
} as const;
