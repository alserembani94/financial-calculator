// The calculator tool's core (spec #231, ADR-0010, decisions on #213): what an assistant sends
// `salary_breakdown`, checked with the prefilled links' keys and limits, and the breakdown it gets
// back. Pure: it imports nothing browser-only, stores nothing and logs nothing, so the Worker can
// run it and forget it. The MCP handler (worker/mcp.ts) is the only caller.

import { z } from "zod";
import {
	AGE_MAX,
	AGE_MIN,
	breakdown,
	CHILDREN_MAX,
	isYear,
	LATEST_YEAR,
	type MaritalStatus,
	type Options,
	OTHER_ALLOWANCES_MAX,
	OTHER_PAY_KIND_MAX,
	OTHER_PAY_MAX,
	type OtherPay,
	type OtherPayKind,
	PCB_MINIMUM,
	PPZ_SOURCE,
	SALARY_MAX,
	type Sen,
	sources,
	varies,
	withoutVarying,
	YEARS,
	type Year,
	yearFacts,
} from "#/breakdown";
import { formatRinggit } from "#/design-system/lib/money";
import { ringgitToSen, writeLink } from "#/prefill/link";
import { taxFreeLimit } from "#/salary/facts";
import { ORIGIN } from "#/seo/origin";
import type { Lang } from "#/site/language";
import { TOOL_WORDS } from "./words";

const ringgit = (sen: Sen) => String(sen / 100);

/**
 * The least `gross` the tool takes without other pay: RM1. With other pay it can be 0, as on the
 * Salary page: someone can be paid by commission alone. Below the minimum wage it still works the breakdown out,
 * with a warning, as the Salary page does.
 */
const GROSS_MIN: Sen = 100;
/**
 * The most `gross` the tool takes: RM10,000,000 a month. Above SALARY_MAX (RM100,000), the Salary
 * page's limit, it still works the breakdown out: every rule has a top band or a formula with no
 * end (EPF's 11% rounded up above RM20,000, SOCSO and EIS at their ceilings, PCB's last tax band
 * open above RM2,000,000 a year), so the figures stay right. It gives a warning and no link. This
 * cap only keeps every step a safe integer with room to spare. Each other pay has the same cap: with
 * all 11 at it, the largest product in sen, the tax band's (P - M) x R in basis points, stays under
 * 5 x 10^14, below 2^53.
 */
const GROSS_MAX: Sen = 1_000_000_000;
const MINIMUM_WAGE = formatRinggit(yearFacts(LATEST_YEAR).minimumWage, {
	whole: true,
});
const taxFree = (kind: "travel" | "childcare") =>
	formatRinggit(taxFreeLimit(kind, LATEST_YEAR) ?? 0, { whole: true });
const TRAVEL_FREE = taxFree("travel");
const CHILDCARE_FREE = taxFree("childcare");
const PAGE_MAXIMUM = formatRinggit(SALARY_MAX, { whole: true });
const GROSS_LIMIT = formatRinggit(GROSS_MAX, { whole: true });

/**
 * Every message gives the field's limits, never the value sent (ADR-0010): an error must not echo a
 * person's figures anywhere. The SDK puts the field's name in front: "age: whole years, ...".
 */
const GROSS = `the monthly gross salary in ringgit, from ${ringgit(GROSS_MIN)} to ${ringgit(GROSS_MAX)}, with at most two decimal places (8000 or 8000.50). With otherPay, it can start at 0`;
const KINDS = Object.keys(OTHER_PAY_KIND_MAX) as [
	OtherPayKind,
	...OtherPayKind[],
];
const OTHER_PAY = `a list of what's paid every month on top of gross, each with a kind and an amount: at most one of each kind, and up to ${OTHER_ALLOWANCES_MAX} of kind allowance`;
const OTHER_PAY_COUNT_MAX = Object.values(OTHER_PAY_KIND_MAX).reduce(
	(sum, most) => sum + most,
);
const PAY =
	"an object with a kind and an amount, and for an allowance epf and taxed";
const KIND = `one of ${KINDS.join(", ")}`;
const PAY_AMOUNT = `what's paid a month in ringgit, above 0 and up to ${ringgit(GROSS_MAX)}, with at most two decimal places (300 or 300.50)`;
const PAY_EPF =
	"true or false, whether EPF is taken from this allowance: required for every allowance, and left out for overtime and commission";
const PAY_TAXED =
	"true or false, whether this allowance is taxed: required for every allowance, and left out for overtime and commission";
const AGE = `whole years, from ${AGE_MIN} to ${AGE_MAX}`;
const STATUS = "single, married or divorced-or-widowed";
const SPOUSE =
	"working or not-working, required when status is married, and not-working only when status is married";
const KIDS = `the number of children, a whole number from 0 to ${CHILDREN_MAX}, for status married or divorced-or-widowed only`;
const YEAR = `a four-digit year. Petawang has the rules for ${YEARS.join(" and ")}; another year gets the ${LATEST_YEAR} rules, with a note`;
const SKBBK = "true or false";
const ZAKAT = "true or false";
const WIFE = "true or false, and true only when status is married";
const LANGUAGE = "en (English) or ms (Malay)";

/** Ringgit as a number or as text: "8000", "8000.5", "8000.50". Null when it's over the cap too. */
const amountSen = (value: number | string): Sen | null => {
	const sen = ringgitToSen(String(value));
	return sen !== null && sen <= GROSS_MAX ? sen : null;
};

const isAllowance = (kind: OtherPayKind) =>
	kind !== "overtime" && kind !== "commission";

const otherPayInput = z
	.object(
		{
			kind: z
				.enum(KINDS, { error: KIND })
				.describe(
					"What it is. Two of one kind with the same answers, such as petrol and car, are one amount: add them up. travel: a fixed amount for travel, petrol or a car. meal, parking and childcare: a fixed amount for each. allowance: any other, such as housing, phone, shift or cost of living. overtime and commission: the usual amount in a month.",
				),
			amount: z
				.union([z.number(), z.string()], { error: PAY_AMOUNT })
				.refine((value) => (amountSen(value) ?? 0) > 0, { error: PAY_AMOUNT })
				.describe(
					"Ringgit a month, before deductions. For pay that changes, a usual month's.",
				),
			epf: z
				.boolean({ error: PAY_EPF })
				.optional()
				.describe(
					"Allowances only, and required for them: whether EPF is taken from it. SOCSO and EIS follow the same answer. Employers differ, and the payslip shows it, so ask. If the person doesn't know, the usual answer is true, and false for travel: use it and tell them it's assumed.",
				),
			taxed: z
				.boolean({ error: PAY_TAXED })
				.optional()
				.describe(
					`Allowances only, and required for them: whether it's taxed. Ask, with what LHDN leaves untaxed: travel for official duties, up to ${TRAVEL_FREE} a month; childcare for children up to 12, up to ${CHILDCARE_FREE} a month; meal and parking, up to what's spent. With false, the tool taxes travel and childcare above those limits. If the person doesn't know, the usual answer is true for travel and allowance, and false for meal, parking and childcare: use it and tell them it's assumed.`,
				),
		},
		// Only for a value that isn't an object: an unknown key keeps zod's message, which names it.
		{ error: (issue) => (issue.code === "invalid_type" ? PAY : undefined) },
	)
	.strict()
	.superRefine(({ kind, epf, taxed }, ctx) => {
		const needed = isAllowance(kind);
		if ((epf !== undefined) !== needed)
			ctx.addIssue({ code: "custom", path: ["epf"], message: PAY_EPF });
		if ((taxed !== undefined) !== needed)
			ctx.addIssue({ code: "custom", path: ["taxed"], message: PAY_TAXED });
	});

export const salaryBreakdownInput = z
	.object({
		gross: z
			.union([z.number(), z.string()], { error: GROSS })
			.refine((value) => amountSen(value) !== null, { error: GROSS })
			.describe(
				`Monthly gross salary in ringgit, before any deduction: basic pay without allowances, overtime, commission or bonus. Those go in otherPay. If the salary the person gave already includes any of them, take them out of it here; if that isn't clear, ask. 0 only when otherPay is all there is. Below ${MINIMUM_WAGE}, the minimum wage, it's still worked out, with a warning. Above ${PAGE_MAXIMUM}, the Salary page's limit, up to ${GROSS_LIMIT}, it's still worked out, with a warning and no link.`,
			),
		age: z
			.number({ error: AGE })
			.int({ error: AGE })
			.min(AGE_MIN, { error: AGE })
			.max(AGE_MAX, { error: AGE })
			.describe("Age in whole years."),
		status: z
			.enum(["single", "married", "divorced-or-widowed"], { error: STATUS })
			.describe(
				"Marital status, as for income tax. divorced-or-widowed is also for a single person with an adopted child, as LHDN groups them.",
			),
		spouse: z
			.enum(["working", "not-working"], { error: SPOUSE })
			.optional()
			.describe(
				"Whether the spouse works (has income of their own). Required when status is married. not-working only when married: it would change the tax category. working with another status is left out, with a warning.",
			),
		kids: z
			.number({ error: KIDS })
			.int({ error: KIDS })
			.min(0, { error: KIDS })
			.max(CHILDREN_MAX, { error: KIDS })
			.optional()
			.describe(
				"Children under 18 the person claims for. Defaults to 0. Only for married or divorced-or-widowed. Older children who are studying, and children with a disability, can get more relief, which isn't included yet: tell the person if that applies.",
			),
		otherPay: z
			.preprocess(
				// Refused before each item is checked: an error for each would make a very long answer.
				(list) =>
					Array.isArray(list) && list.length > OTHER_PAY_COUNT_MAX
						? null
						: list,
				z
					.array(otherPayInput, { error: OTHER_PAY })
					.max(OTHER_PAY_COUNT_MAX, { error: OTHER_PAY }),
			)
			.refine(
				(list) =>
					KINDS.every(
						(kind) =>
							list.filter((pay) => pay.kind === kind).length <=
							OTHER_PAY_KIND_MAX[kind],
					),
				{ error: OTHER_PAY },
			)
			.optional()
			.describe(
				`Allowances, overtime and commission the person usually gets every month, on top of gross. Leave it out when they mention none. At most one of each kind, and up to ${OTHER_ALLOWANCES_MAX} of kind allowance. Never a bonus, one-off pay or claims for money spent: those aren't counted, so tell the person.`,
			),
		year: z
			.number({ error: YEAR })
			.int({ error: YEAR })
			.min(1000, { error: YEAR })
			.max(9999, { error: YEAR })
			.optional()
			.describe(
				`The year whose rules are used. Defaults to the latest Petawang has (${LATEST_YEAR}). A year it doesn't have gets the latest rules, with a note. Proposed rules that aren't law are never used.`,
			),
		skbbk: z
			.boolean({ error: SKBBK })
			.optional()
			.describe(
				"Whether SOCSO includes LINDUNG 24 Jam (SKBBK). Defaults to true: most employees pay it, and the opt-out window closed on 31 August 2026. false only for someone who opted out, or to compare. No effect before 2026.",
			),
		zakat: z
			.boolean({ error: ZAKAT })
			.optional()
			.describe(
				"Whether to add PPZ's zakat working on the pay, for information: it never changes the take-home. For Muslims working in Kuala Lumpur, Putrajaya or Labuan, and only when the person asks about zakat. Defaults to false.",
			),
		wife: z
			.boolean({ error: WIFE })
			.optional()
			.describe(
				"Whether the zakat working includes PPZ's deduction for a wife. Defaults to false. Only when married.",
			),
		language: z
			.enum(["en", "ms"], { error: LANGUAGE })
			.optional()
			.describe(
				"The language of the notes, reasons and link: en (English, the default) or ms (Malay).",
			),
	})
	// Warn or reject (ADR-0010): a refusal is for input that would make the tool guess something
	// about the person. Each one below, with the rule it follows:
	// - an unknown key (`.strict()`): it asks for something this tool doesn't take, such as EPF
	//   savings, so a breakdown without it would guess that it doesn't matter;
	// - a value out of range or of the wrong kind (each field's limits; gross below RM1 or above
	//   GROSS_MAX, age, kids, year): impossible, or not a figure the rules can be worked on;
	// - married without `spouse`: missing, and it changes the tax category;
	// - `spouse: "not-working"` when not married: contradictory, as the person may be married, and
	//   a married person whose spouse doesn't work is taxed in another category (spouse relief);
	// - `kids` above 0 when single: contradictory, as the person may not be single;
	// - `wife: true` when not married: contradictory, as the person may be married;
	// - an allowance without `epf` or `taxed`: missing, and employers differ on both;
	// - `epf` or `taxed` with overtime or commission: contradictory, as the law gives one answer;
	// - two of a kind there's one of: the tax-free limits are for all of it, so they may be one twice;
	// - `gross` 0 without other pay: there's nothing to work out.
	// Worked out with a warning instead, since there's one sensible reading and the figures stay
	// right: a salary below the minimum wage or above the Salary page's limit, other pay the link
	// can't carry (link-salary-only), and
	// `spouse: "working"` with a status other than married (spouse-ignored): a married person whose
	// spouse works gets no spouse relief and the same tax as without one, so either reading gives
	// the same figures.
	// The error names the key or field and what it accepts, never the value.
	.strict()
	.superRefine((input, ctx) => {
		const least = input.otherPay?.length ? 0 : GROSS_MIN;
		const gross = amountSen(input.gross);
		// Null is out of range already, and said so by the field itself.
		if (gross !== null && gross < least)
			ctx.addIssue({ code: "custom", path: ["gross"], message: GROSS });
		if (
			(input.status === "married" && input.spouse === undefined) ||
			(input.status !== "married" && input.spouse === "not-working")
		)
			ctx.addIssue({ code: "custom", path: ["spouse"], message: SPOUSE });
		if (input.status === "single" && (input.kids ?? 0) > 0)
			ctx.addIssue({ code: "custom", path: ["kids"], message: KIDS });
		if (input.status !== "married" && input.wife === true)
			ctx.addIssue({ code: "custom", path: ["wife"], message: WIFE });
	});

export type SalaryBreakdownInput = z.infer<typeof salaryBreakdownInput>;

const amount = z.looseObject({
	sen: z.number().int().describe("Whole sen: 1 ringgit = 100 sen."),
	text: z
		.string()
		.describe("The same amount as written on Petawang: RM 1,234.56."),
});
export type Amount = z.infer<typeof amount>;

/**
 * A deduction: its amount, why it isn't the usual rate (if it isn't), and the line that says how.
 * The codes are listed in words, not as an enum: an app holding an older definition would refuse an
 * answer with a code added since.
 */
const deduction = (reasons: readonly string[], what: string) =>
	amount
		.extend({
			reasons: z
				.array(z.string())
				.describe(
					`${reasons.join(", ")}: why the figure isn't the usual rate, as codes, in the order the rules apply. Empty when it is. The words for them are in basis and, where the Salary page has one, in the note whose id is the code.`,
				),
			basis: z
				.string()
				.describe(
					"How the figure is worked out, as Petawang's Salary page says it, in the result's language.",
				),
		})
		.describe(what);

const note = z.looseObject({
	id: z.string().describe("Which note it is: the same in every language."),
	title: z.string(),
	sentence: z.string().optional(),
});

const source = z.looseObject({
	id: z.string().describe("epf, perkeso, lhdn or ppz."),
	publisher: z.string(),
	title: z.string(),
	checkedOn: z
		.string()
		.describe("The day Petawang last checked it, YYYY-MM-DD."),
	href: z.string(),
});

/**
 * The answer, most important first: an assistant may skim it. The figures, then what must be passed
 * on with them (warnings, the link, what they assume, that they aren't advice), then the working.
 * Every object is open: an app may keep the definition it first read, and with closed ones it would
 * refuse every answer once a field is added. Input stays strict.
 */
export const salaryBreakdownOutput = z.looseObject({
	takeHome: amount.describe(
		"Take-home: totalPay less EPF, SOCSO, EIS and PCB. With other pay, it's for a usual month: say so.",
	),
	grossSalary: amount.describe("The salary alone, without other pay."),
	otherPay: z
		.array(
			amount.extend({
				kind: z.string().describe("As sent."),
				name: z
					.string()
					.describe(
						"The kind's name, in the result's language. Several of kind allowance share one: call each what the person did, by its place in the list.",
					),
				basis: z
					.string()
					.optional()
					.describe(
						"Which deductions leave it out, or how much of it is taxed. Absent when every deduction counts all of it.",
					),
			}),
		)
		.describe(
			"Each allowance, overtime and commission counted, in the order sent. Empty when none was.",
		),
	totalPay: amount.describe(
		"grossSalary and all of otherPay. Each deduction counts its own part of it, as its basis says.",
	),
	withoutOvertimeAndCommission: z
		.looseObject({
			takeHome: amount,
			difference: amount.describe(
				"The usual month's take-home less this one. It can be a little below zero: the extra pay can end a tax rebate.",
			),
		})
		.optional()
		.describe(
			"The take-home in a month without the overtime and commission sent, which can change each month. Only when some was.",
		),
	epf: deduction(
		["above-20000", "age-60", "age-75"],
		"EPF, the employee's share.",
	),
	socso: deduction(
		["ceiling", "age-60"],
		"SOCSO, the employee's share.",
	).extend({
		skbbk: amount.describe(
			"The LINDUNG 24 Jam (SKBBK) part of it: 0 when it's left out or the year has none.",
		),
	}),
	eis: deduction(
		["ceiling", "under-18", "age-60"],
		"EIS, the employee's share.",
	),
	pcb: deduction(
		["none", "under-minimum", "year-under-minimum"],
		`PCB, monthly tax deduction, for an average month: the year's tax ÷ 12, cut to the sen, then rounded up to the next 5 sen. "under-minimum": that is under ${formatRinggit(PCB_MINIMUM)}, and LHDN deducts nothing in a month under it, so the tax is deducted later in the year instead. "year-under-minimum": the whole year's tax is under ${formatRinggit(PCB_MINIMUM)}, so no PCB is deducted all year.`,
	),
	totalDeductions: amount,
	employerCost: amount.describe(
		"The employer's cost: totalPay plus the employer's EPF, SOCSO and EIS.",
	),
	employer: z
		.looseObject({ epf: amount, socso: amount, eis: amount })
		.describe(
			"The employer's shares. With totalPay, they add up to employerCost.",
		),
	warnings: z
		.array(
			z.looseObject({
				id: z
					.string()
					.describe("Which warning it is: the same in every language."),
				text: z.string().describe("The warning, in the result's language."),
			}),
		)
		.describe(
			`What to know before relying on these figures: when the year asked for isn't in Petawang, or no year was asked and the calendar has passed the latest rules (year-not-available, the same words as the note with id calendar or earlier-year, so say it once), when the salary is below ${MINIMUM_WAGE}, the minimum wage (below-minimum-wage), when the salary is above ${PAGE_MAXIMUM}, the Salary page's limit (no-page-link), when the link leaves out the other pay (link-salary-only), and when spouse working was sent with a status other than married and left out (spouse-ignored). Otherwise empty.`,
		),
	link: z
		.string()
		.nullable()
		.describe(
			`Opens the same breakdown on Petawang's Salary page, on the person's own device. The details are after the #, which a browser doesn't send. With other pay it opens the salary alone, so the figures differ (link-salary-only). Null when the salary is above ${PAGE_MAXIMUM}: the page doesn't take it.`,
		),
	assumptions: z
		.array(z.string())
		.describe(
			"What the figures assume, as the Salary page lists it, and why PCB may turn out lower.",
		),
	notAdvice: z
		.string()
		.describe(
			"Petawang's own line that these are estimates, not financial advice. Pass it on.",
		),
	zakat: z
		.looseObject({
			heading: z
				.string()
				.describe("Says the zakat working is for information."),
			appliesTo: z
				.string()
				.describe("Who the figure is for. Pass it on with the figure."),
			monthly: amount,
			leftAfterZakat: amount.describe(
				"Take-home less the monthly zakat, for someone paying it themselves.",
			),
			annual: amount,
			rebate: amount.describe(
				"Claimable as a tax rebate, for the year: up to the year's tax.",
			),
			notRefunded: amount.describe(
				"Zakat above the year's tax, for the year: not refunded.",
			),
			counted: amount.describe("What PPZ counts of the year's pay."),
			nisab: amount.describe("The year's nisab, the least zakat is due on."),
			reasons: z.array(z.string()).describe("below-nisab, or empty."),
			basis: z
				.string()
				.optional()
				.describe("Why there's no zakat, when there's none."),
			overTax: z
				.looseObject({ title: z.string(), body: z.string() })
				.optional()
				.describe("When the zakat is more than the year's tax."),
			explanation: z.string(),
		})
		.optional()
		.describe(
			"The zakat working, for information, only when zakat is true. It never changes the take-home.",
		),
	rulesYear: z.number().int().describe("The year whose rules were used."),
	requestedYear: z
		.number()
		.int()
		.nullable()
		.describe(
			"The year asked for, or null when none was. When Petawang doesn't have it, rulesYear differs and there's a year-not-available warning.",
		),
	options: z.looseObject({
		skbbk: z
			.boolean()
			.describe(
				"Whether SOCSO includes LINDUNG 24 Jam: false for a year without it.",
			),
		zakat: z.boolean(),
		wife: z.boolean(),
	}),
	notes: z
		.array(note)
		.describe("What changes this result, as Petawang's Salary page notes it."),
	sources: z
		.array(source)
		.describe(
			"Where the rules come from: the publisher, the document and the day it was checked.",
		),
	language: z.enum(["en", "ms"]),
});
export type SalaryBreakdownOutput = z.infer<typeof salaryBreakdownOutput>;

const money = (sen: Sen): Amount => ({ sen, text: formatRinggit(sen) });

/** An amount in sen, for input the schema has checked. */
function checkedSen(value: number | string): Sen {
	const sen = amountSen(value);
	// The schema has checked it; this keeps the type honest without repeating the value.
	if (sen === null) throw new Error("the amount wasn't checked");
	return sen;
}

/** The other pay as the breakdown takes it, for input the schema has checked. */
const otherPayFrom = (list: SalaryBreakdownInput["otherPay"] = []) =>
	list.map(({ kind, amount: value, epf, taxed }, id): OtherPay => {
		const pay = { id, amount: checkedSen(value) };
		if (kind === "overtime" || kind === "commission") return { ...pay, kind };
		if (epf === undefined || taxed === undefined)
			throw new Error("the allowance wasn't checked");
		return { ...pay, kind, epf, taxed };
	});

const maritalStatus = (input: SalaryBreakdownInput): MaritalStatus =>
	input.status === "married"
		? input.spouse === "not-working"
			? "married-spouse-not-working"
			: "married-spouse-working"
		: input.status;

/**
 * The year whose rules are used: the one asked for if Petawang has it, otherwise the latest. Only
 * law is in YEARS, and only law is in the bundle (the law-only check), so a proposal can't be used.
 */
function rulesYear(asked: number | undefined): Year {
	return asked !== undefined && isYear(asked) ? asked : LATEST_YEAR;
}

/**
 * The calendar year in Malaysia. The page reads the person's device clock; a Worker's clock is UTC,
 * which is a year behind from 00:00 to 08:00 MYT on 1 January. Malaysia is UTC+8 with no daylight saving.
 */
const malaysianYear = (): number =>
	new Date(Date.now() + 8 * 3_600_000).getUTCFullYear();

/** The breakdown for input that passed `salaryBreakdownInput`. */
export function salaryBreakdown(
	input: SalaryBreakdownInput,
	/** The calendar year now: the Salary page notes when it's past the latest rules. */
	calendarYear: number = malaysianYear(),
): SalaryBreakdownOutput {
	const salary = checkedSen(input.gross);
	const otherPay = otherPayFrom(input.otherPay);
	const hasOtherPay = otherPay.length > 0;
	const language: Lang = input.language ?? "en";
	const words = TOOL_WORDS[language];
	const status = maritalStatus(input);
	const married = input.status === "married";
	const year = rulesYear(input.year);
	// What the person chose, which the link keeps as the page does: the page holds the choice, and
	// hides it, for a year without SKBBK. The result reports what was applied.
	const skbbkAsked = input.skbbk ?? true;
	const options: Options = {
		year,
		skbbk: skbbkAsked,
		zakat: input.zakat ?? false,
		wifeDeduction: married && (input.wife ?? false),
	};
	const children = input.status === "single" ? 0 : (input.kids ?? 0);
	const details = { salary, otherPay, age: input.age, status, children };
	const b = breakdown(details, options);
	const steady = otherPay.some(varies)
		? breakdown(withoutVarying(details), options).takeHome
		: null;

	// A year it doesn't have gets a note: a later one, the Salary page's own note for a year that
	// isn't in Petawang yet (as when the calendar passes the latest rules); an earlier one, the tool's.
	// With no year asked, the page's note once the calendar has passed the latest rules.
	const asked = input.year;
	const earlier = asked !== undefined && asked < YEARS[0];
	const later = asked !== undefined && asked > LATEST_YEAR;
	// Copied, since an open output object's type doesn't accept the `Note` interface itself.
	const pageNotes = words
		.notes(b, options, later ? asked : calendarYear)
		// Said by the warning of the same id, in the tool's own words.
		.filter((n) => n.id !== "below-minimum-wage")
		.map((n) => ({ ...n }));
	const yearNote: z.infer<typeof note> | undefined = earlier
		? { id: "earlier-year", title: words.yearNote.earlier(asked, year) }
		: later || asked === undefined
			? pageNotes.find((n) => n.id === "calendar")
			: undefined;
	const notes = [...(earlier && yearNote ? [yearNote] : []), ...pageNotes];

	const zakat = b.zakat;
	// Above the page's limit the rules still hold (GROSS_MAX), but the page would refuse the link.
	const abovePage = salary > SALARY_MAX;
	const warnings: SalaryBreakdownOutput["warnings"] = [];
	// The year's note again, as a warning a model can't miss: the same words, not new ones. One id,
	// "year-not-available", whether the year was asked for or the calendar has passed the latest rules.
	if (yearNote)
		warnings.push({
			id: "year-not-available",
			text: yearNote.sentence
				? `${yearNote.title}. ${yearNote.sentence}`
				: yearNote.title,
		});
	const { minimumWage } = yearFacts(year);
	// For someone paid by commission alone, the order's RM1,700 is for the commission itself
	// (P.U.(A) 376/2024, para 3(2)).
	const commission = otherPay.find((pay) => pay.kind === "commission");
	if ((salary || (commission?.amount ?? 0)) < minimumWage)
		warnings.push({
			id: "below-minimum-wage",
			text: words.warnings.belowMinimumWage(minimumWage),
		});
	if (abovePage)
		warnings.push({
			id: "no-page-link",
			text: words.warnings.noPageLink(SALARY_MAX),
		});
	else if (hasOtherPay)
		warnings.push({
			id: "link-salary-only",
			text: words.warnings.linkSalaryOnly(OTHER_PAY_MAX),
		});
	// Whether the spouse works only sets a married person's tax category; for anyone else it
	// changes nothing (maritalStatus reads it only when married), and the link doesn't carry it.
	// Only "working" gets here: "not-working" outside marriage is refused (superRefine).
	if (input.status !== "married" && input.spouse !== undefined)
		warnings.push({ id: "spouse-ignored", text: words.warnings.spouseIgnored });
	const link = writeLink({
		salary,
		age: input.age,
		status,
		children: input.status === "single" ? null : children,
		skbbk: skbbkAsked,
		zakat: options.zakat,
		wifeDeduction: married ? options.wifeDeduction : null,
		savings: null,
		savingsType: null,
		year,
	});

	return {
		takeHome: money(b.takeHome),
		grossSalary: money(b.grossSalary),
		otherPay: otherPay.map((pay) => {
			const basis = words.otherPayBasis(pay, year);
			return {
				kind: pay.kind,
				name: words.otherPayName(pay),
				...money(pay.amount),
				...(basis && { basis }),
			};
		}),
		totalPay: money(b.pay.total),
		...(steady !== null && {
			withoutOvertimeAndCommission: {
				takeHome: money(steady),
				difference: money(b.takeHome - steady),
			},
		}),
		epf: {
			...money(b.epf.employee),
			reasons: [...b.epf.reasons],
			basis: words.epfBasis(b),
		},
		socso: {
			...money(b.socso.employee),
			reasons: [...b.socso.reasons],
			basis: words.socsoBasis(b, options),
			skbbk: money(b.socso.skbbk),
		},
		eis: {
			...money(b.eis.employee),
			reasons: [...b.eis.reasons],
			basis: words.eisBasis(b, year),
		},
		pcb: {
			...money(b.pcb.amount),
			reasons: [...b.pcb.reasons],
			basis: words.pcbBasis(b, year),
		},
		totalDeductions: money(b.totalDeductions),
		employerCost: money(b.employerCost),
		employer: {
			epf: money(b.epf.employer),
			socso: money(b.socso.employer),
			eis: money(b.eis.employer),
		},
		warnings,
		// `/go/ms/` exists only while Malay is launched (MALAY_LAUNCHED in launch-switch.ts), and
		// checkNoMalay reads the page build, not the Worker: turning Malay off must change this too.
		link: abovePage
			? null
			: `${ORIGIN}/go/${language === "ms" ? "ms/" : ""}salary#${link}`,
		assumptions: [
			...(hasOtherPay
				? [
						words.otherPayAssumptions.samePay,
						words.otherPayAssumptions.otherPay,
						words.assumptions.oneEmployer,
					]
				: Object.values(words.assumptions)),
			words.reliefs,
		],
		notAdvice: words.disclaimer,
		...(zakat && {
			zakat: {
				heading: words.zakat.heading,
				appliesTo: hasOtherPay
					? words.zakatAppliesToOtherPay
					: words.zakatAppliesTo,
				monthly: money(zakat.monthly),
				leftAfterZakat: money(zakat.leftAfterZakat),
				annual: money(zakat.annual),
				rebate: money(zakat.rebate),
				notRefunded: money(zakat.notRefunded),
				counted: money(zakat.counted),
				nisab: money(zakat.nisab),
				reasons: [...zakat.reasons],
				...(zakat.reasons.includes("below-nisab") && {
					basis: words.zakatNoneBasis(
						zakat.counted,
						zakat.nisab,
						year,
						hasOtherPay,
					),
				}),
				...(zakat.notRefunded > 0 && {
					overTax: { ...words.zakat.overTax },
				}),
				explanation: words.zakat.explanation,
			},
		}),
		rulesYear: year,
		requestedYear: asked ?? null,
		options: {
			skbbk: options.skbbk && yearFacts(year).hasSkbbk,
			zakat: options.zakat,
			wife: options.wifeDeduction,
		},
		notes,
		sources: [...sources(year), ...(zakat ? [PPZ_SOURCE] : [])].map((s) => ({
			id: s.id,
			publisher: words.sourcePublisher(s.id),
			title: words.sourceTitle(s.id, year),
			checkedOn: s.checkedOn,
			href: s.href,
		})),
		language,
	};
}
