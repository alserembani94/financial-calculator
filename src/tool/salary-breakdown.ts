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
	PCB_MINIMUM,
	PPZ_SOURCE,
	SALARY_MAX,
	SALARY_MIN,
	type Sen,
	sources,
	YEARS,
	type Year,
	yearFacts,
} from "#/breakdown";
import { formatRinggit } from "#/design-system/lib/money";
import { ringgitToSen, writeLink } from "#/prefill/link";
import { ORIGIN } from "#/seo/origin";
import type { Lang } from "#/site/language";
import { TOOL_WORDS } from "./words";

const ringgit = (sen: Sen) => String(sen / 100);

/**
 * The least `gross` the tool takes: RM1. Below SALARY_MIN, the minimum wage, it still works the
 * breakdown out, with warnings, and gives no link, since the Salary page refuses such a salary.
 */
const GROSS_MIN: Sen = 100;
/**
 * The most `gross` the tool takes: RM10,000,000 a month. Above SALARY_MAX (RM100,000), the Salary
 * page's limit, it still works the breakdown out: every rule has a top band or a formula with no
 * end (EPF's 11% rounded up above RM20,000, SOCSO and EIS at their ceilings, PCB's last tax band
 * open above RM2,000,000 a year), so the figures stay right. It gives a warning and no link. This
 * cap only keeps every step a safe integer with room to spare: the largest product in sen, the tax
 * band's (P - M) x R in basis points, stays under 4 x 10^13, far below 2^53.
 */
const GROSS_MAX: Sen = 1_000_000_000;
const MINIMUM_WAGE = formatRinggit(SALARY_MIN, { whole: true });
const PAGE_MAXIMUM = formatRinggit(SALARY_MAX, { whole: true });
const GROSS_LIMIT = formatRinggit(GROSS_MAX, { whole: true });

/**
 * Every message gives the field's limits, never the value sent (ADR-0010): an error must not echo a
 * person's figures anywhere. The SDK puts the field's name in front: "age: whole years, ...".
 */
const GROSS = `the monthly gross salary in ringgit, from ${ringgit(GROSS_MIN)} to ${ringgit(GROSS_MAX)}, with at most two decimal places (8000 or 8000.50)`;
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

/** Ringgit as a number or as text: "8000", "8000.5", "8000.50". */
const grossSen = (value: number | string): Sen | null => {
	const text = typeof value === "number" ? String(value) : value;
	const sen = ringgitToSen(text);
	return sen !== null && sen >= GROSS_MIN && sen <= GROSS_MAX ? sen : null;
};

export const salaryBreakdownInput = z
	.object({
		gross: z
			.union([z.number(), z.string()], { error: GROSS })
			.refine((value) => grossSen(value) !== null, { error: GROSS })
			.describe(
				`Monthly gross salary in ringgit, before any deduction: basic pay without allowances, overtime or bonus. Below ${MINIMUM_WAGE}, the minimum wage, it's still worked out, with warnings and no link. Above ${PAGE_MAXIMUM}, the Salary page's limit, up to ${GROSS_LIMIT}, it's still worked out, with a warning and no link.`,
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
				"Whether to add PPZ's zakat working on the salary, for information: it never changes the take-home. For Muslims working in Kuala Lumpur, Putrajaya or Labuan, and only when the person asks about zakat. Defaults to false.",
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
	// - `wife: true` when not married: contradictory, as the person may be married.
	// Worked out with a warning instead, since there's one sensible reading and the figures stay
	// right: a salary below the minimum wage or above the Salary page's limit, and
	// `spouse: "working"` with a status other than married (spouse-ignored): a married person whose
	// spouse works gets no spouse relief and the same tax as without one, so either reading gives
	// the same figures.
	// The error names the key or field and what it accepts, never the value.
	.strict()
	.superRefine((input, ctx) => {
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

/** A deduction: its amount, why it isn't the usual rate (if it isn't), and the line that says how. */
const deduction = <Reason extends string>(
	reasons: readonly [Reason, ...Reason[]],
	what: string,
) =>
	amount
		.extend({
			reasons: z
				.array(z.enum(reasons))
				.describe(
					"Why the figure isn't the usual rate, as codes, in the order the rules apply. Empty when it is. The words for them are in `basis` and, where the Salary page has one, in the note whose `id` is the code.",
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
	id: z.enum(["epf", "perkeso", "lhdn", "ppz"]),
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
	takeHome: amount.describe("Take-home: gross less EPF, SOCSO, EIS and PCB."),
	grossSalary: amount,
	epf: deduction(
		["wage-floor", "above-20000", "age-60", "age-75"],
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
		"The employer's cost: gross plus the employer's EPF, SOCSO and EIS.",
	),
	employer: z
		.looseObject({ epf: amount, socso: amount, eis: amount })
		.describe(
			"The employer's shares. With the gross, they add up to employerCost.",
		),
	warnings: z
		.array(
			z.looseObject({
				id: z
					.enum([
						"year-not-available",
						"below-minimum-wage",
						"take-home-below-zero",
						"no-page-link",
						"spouse-ignored",
					])
					.describe("Which warning it is: the same in every language."),
				text: z.string().describe("The warning, in the result's language."),
			}),
		)
		.describe(
			`What to know before relying on these figures: when the year asked for isn't in Petawang, or no year was asked and the calendar has passed the latest rules (year-not-available, the same words as the note with id calendar or earlier-year, so say it once), when the salary is below ${MINIMUM_WAGE}, the minimum wage, or above ${PAGE_MAXIMUM}, the Salary page's limit (no-page-link), and when spouse working was sent with a status other than married and left out (spouse-ignored). Otherwise empty.`,
		),
	link: z
		.string()
		.nullable()
		.describe(
			`Opens the same breakdown on Petawang's Salary page, on the person's own device. The details are after the #, which a browser doesn't send. Null when the salary is below ${MINIMUM_WAGE} or above ${PAGE_MAXIMUM}: the page doesn't take it.`,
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
			counted: amount.describe("What PPZ counts of the year's salary."),
			nisab: amount.describe("The year's nisab, the least zakat is due on."),
			reasons: z.array(z.enum(["below-nisab"])),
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

/** The salary in sen, for input the schema has checked. */
function grossSalarySen(gross: number | string): Sen {
	const salary = grossSen(gross);
	// The schema has checked it; this keeps the type honest without repeating the value.
	if (salary === null) throw new Error("gross wasn't checked");
	return salary;
}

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
	const salary = grossSalarySen(input.gross);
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
	const b = breakdown(
		{ salary, otherPay: [], age: input.age, status, children },
		options,
	);

	// A year it doesn't have gets a note: a later one, the Salary page's own note for a year that
	// isn't in Petawang yet (as when the calendar passes the latest rules); an earlier one, the tool's.
	// With no year asked, the page's note once the calendar has passed the latest rules.
	const asked = input.year;
	const earlier = asked !== undefined && asked < YEARS[0];
	const later = asked !== undefined && asked > LATEST_YEAR;
	// Copied, since an open output object's type doesn't accept the `Note` interface itself.
	const pageNotes = words
		.notes(b, options, later ? asked : calendarYear)
		.map((n) => ({ ...n }));
	const yearNote: z.infer<typeof note> | undefined = earlier
		? { id: "earlier-year", title: words.yearNote.earlier(asked, year) }
		: later || asked === undefined
			? pageNotes.find((n) => n.id === "calendar")
			: undefined;
	const notes = [...(earlier && yearNote ? [yearNote] : []), ...pageNotes];

	const zakat = b.zakat;
	// The Salary page refuses a salary below the minimum wage, so a link would open an error.
	// EPF is still worked out on the minimum wage there, so the take-home can go below zero.
	const belowMinimum = salary < SALARY_MIN;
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
	// The minimum wage is the year's legal rate; SALARY_MIN, the page's limit, decides only the link.
	// The EPF sentence only when EPF really is worked out on it (not from age 75, where there's none).
	if (belowMinimum) {
		const minimumWage = yearFacts(year).minimumWage;
		warnings.push({
			id: "below-minimum-wage",
			text: words.warnings.belowMinimumWage(
				minimumWage,
				b.epf.reasons.includes("wage-floor") ? minimumWage : null,
			),
		});
	}
	if (b.takeHome < 0)
		warnings.push({
			id: "take-home-below-zero",
			text: words.warnings.takeHomeBelowZero,
		});
	if (belowMinimum)
		warnings.push({
			id: "no-page-link",
			text: words.warnings.noPageLink.from(SALARY_MIN),
		});
	if (abovePage)
		warnings.push({
			id: "no-page-link",
			text: words.warnings.noPageLink.upTo(SALARY_MAX),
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
		epf: {
			...money(b.epf.employee),
			reasons: [...b.epf.reasons],
			basis: words.epfBasis(b, year),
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
		link:
			belowMinimum || abovePage
				? null
				: `${ORIGIN}/go/${language === "ms" ? "ms/" : ""}salary#${link}`,
		assumptions: [...Object.values(words.assumptions), words.reliefs],
		notAdvice: words.disclaimer,
		...(zakat && {
			zakat: {
				heading: words.zakat.heading,
				appliesTo: words.zakatAppliesTo,
				monthly: money(zakat.monthly),
				leftAfterZakat: money(zakat.leftAfterZakat),
				annual: money(zakat.annual),
				rebate: money(zakat.rebate),
				notRefunded: money(zakat.notRefunded),
				counted: money(zakat.counted),
				nisab: money(zakat.nisab),
				reasons: [...zakat.reasons],
				...(zakat.reasons.includes("below-nisab") && {
					basis: words.zakatNoneBasis(zakat.counted, zakat.nisab, year),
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
