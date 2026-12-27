// What the calculator tools share (ADR-0010): the salary fields an assistant sends, with their
// limits and the checks between them, the Details they make, and the shapes of an amount, a
// warning and a source in an answer. One place, so the tools take a salary the same way and give
// the same take-home for it. Pure, as each tool is: nothing browser-only, stored or logged.

import { z } from "zod";
import {
	AGE_MAX,
	AGE_MIN,
	type Breakdown,
	CHILDREN_MAX,
	type Details,
	LATEST_YEAR,
	type MaritalStatus,
	OTHER_ALLOWANCES_MAX,
	OTHER_PAY_KIND_MAX,
	OTHER_PAY_MAX,
	type OtherPay,
	type OtherPayKind,
	SALARY_MAX,
	type Sen,
	type Year,
	yearFacts,
} from "#/breakdown";
import { formatRinggit } from "#/design-system/lib/money";
import { ringgitToSen } from "#/prefill/link";
import { taxFreeLimit } from "#/salary/facts";
import type { ToolWords } from "./words";

export const ringgit = (sen: Sen) => String(sen / 100);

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
export const GROSS_MAX: Sen = 1_000_000_000;
export const MINIMUM_WAGE = formatRinggit(yearFacts(LATEST_YEAR).minimumWage, {
	whole: true,
});
const taxFree = (kind: "travel" | "childcare") =>
	formatRinggit(taxFreeLimit(kind, LATEST_YEAR) ?? 0, { whole: true });
const TRAVEL_FREE = taxFree("travel");
const CHILDCARE_FREE = taxFree("childcare");
export const PAGE_MAXIMUM = formatRinggit(SALARY_MAX, { whole: true });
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
const SKBBK = "true or false";

/** Ringgit as a number or as text: "8000", "8000.5", "8000.50". Null when it's over the cap too. */
export const amountSen = (value: number | string): Sen | null => {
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

/** The salary a tool works out, in the order an assistant reads it. */
/** What `gross` is. Someone who gave a take-home is asked for more by one tool only. */
export const grossMeans = (gaveTakeHome: string) =>
	`Monthly gross salary in ringgit, before any deduction: basic pay without allowances, overtime, commission or bonus. Those go in otherPay. If the salary the person gave already includes any of them, take them out of it here; if that isn't clear, ask. Never a take-home figure: if that's what they gave, ${gaveTakeHome}. 0 only when otherPay is all there is. Below ${MINIMUM_WAGE}, the minimum wage, it's still worked out, with a warning. Above ${PAGE_MAXIMUM}, the Salary page's limit, up to ${GROSS_LIMIT}, it's still worked out, with a warning and no link.`;

export const salaryFields = {
	gross: z
		.union([z.number(), z.string()], { error: GROSS })
		.refine((value) => amountSen(value) !== null, { error: GROSS })
		.describe(grossMeans("ask for the salary before deductions")),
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
				Array.isArray(list) && list.length > OTHER_PAY_COUNT_MAX ? null : list,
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
};
export const skbbkField = z
	.boolean({ error: SKBBK })
	.optional()
	.describe(
		"Whether SOCSO includes LINDUNG 24 Jam (SKBBK). Defaults to true: most employees pay it, and the opt-out window closed on 31 August 2026. false only for someone who opted out, or to compare. No effect before 2026.",
	);

/** The salary fields as sent, for input the schema has checked. */
export type SalaryFields = z.infer<z.ZodObject<typeof salaryFields>>;

/**
 * What the salary fields say together: a refusal is for a salary that would make a tool guess
 * something about the person (ADR-0010). `salaryBreakdownInput` lists each rule with its reason.
 */
export function checkSalaryFields(
	input: SalaryFields,
	ctx: z.core.$RefinementCtx,
): void {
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
}

export const amount = z.looseObject({
	sen: z.number().int().describe("Whole sen: 1 ringgit = 100 sen."),
	text: z
		.string()
		.describe("The same amount as written on Petawang: RM 1,234.56."),
});
export type Amount = z.infer<typeof amount>;

export const source = z.looseObject({
	id: z.string().describe("epf, perkeso, lhdn or ppz."),
	publisher: z.string(),
	title: z.string(),
	checkedOn: z
		.string()
		.describe("The day Petawang last checked it, YYYY-MM-DD."),
	href: z.string(),
});

/** A list refused before its items are checked when it's too long: an error for each would make a very long answer. */
export const listOf = <T extends z.ZodType>(
	item: T,
	most: number,
	error: string,
) =>
	z.preprocess(
		(list) => (Array.isArray(list) && list.length > most ? null : list),
		z.array(item, { error }).max(most, { error }),
	);

export const warning = z.looseObject({
	id: z.string().describe("Which warning it is: the same in every language."),
	text: z.string().describe("The warning, in the result's language."),
});
export type Warning = z.infer<typeof warning>;

export const money = (sen: Sen): Amount => ({ sen, text: formatRinggit(sen) });

/** An amount in sen, for input the schema has checked. */
export function checkedSen(value: number | string): Sen {
	const sen = amountSen(value);
	// The schema has checked it; this keeps the type honest without repeating the value.
	if (sen === null) throw new Error("the amount wasn't checked");
	return sen;
}

/** The other pay as the breakdown takes it, for input the schema has checked. */
const otherPayFrom = (list: SalaryFields["otherPay"] = []) =>
	list.map(({ kind, amount: value, epf, taxed }, id): OtherPay => {
		const pay = { id, amount: checkedSen(value) };
		if (kind === "overtime" || kind === "commission") return { ...pay, kind };
		if (epf === undefined || taxed === undefined)
			throw new Error("the allowance wasn't checked");
		return { ...pay, kind, epf, taxed };
	});

const maritalStatus = (input: SalaryFields): MaritalStatus =>
	input.status === "married"
		? input.spouse === "not-working"
			? "married-spouse-not-working"
			: "married-spouse-working"
		: input.status;

/** The Details the salary fields give, for input the schema has checked. */
export const detailsFrom = (input: SalaryFields): Details => ({
	salary: checkedSen(input.gross),
	otherPay: otherPayFrom(input.otherPay),
	age: input.age,
	status: maritalStatus(input),
	children: input.status === "single" ? 0 : (input.kids ?? 0),
});

/**
 * What to know about the salary itself, in a fixed order: it's below the minimum wage, the link
 * can't carry it or its other pay, or a detail was left out.
 */
export function salaryWarnings(
	input: SalaryFields,
	details: Details,
	b: Breakdown,
	year: Year,
	{ warnings: words }: Pick<ToolWords | ToolWords["commitments"], "warnings">,
): Warning[] {
	const list: Warning[] = [];
	if (b.belowMinimumWage)
		list.push({
			id: "below-minimum-wage",
			text: words.belowMinimumWage(yearFacts(year).minimumWage),
		});
	if (details.salary > SALARY_MAX)
		list.push({ id: "no-page-link", text: words.noPageLink(SALARY_MAX) });
	else if (details.otherPay.length > 0)
		list.push({
			id: "link-salary-only",
			text: words.linkSalaryOnly(OTHER_PAY_MAX),
		});
	// Whether the spouse works only sets a married person's tax category; for anyone else it
	// changes nothing (maritalStatus reads it only when married), and the link doesn't carry it.
	// Only "working" gets here: "not-working" outside marriage is refused (checkSalaryFields).
	if (input.status !== "married" && input.spouse !== undefined)
		list.push({ id: "spouse-ignored", text: words.spouseIgnored });
	return list;
}

/** What a take-home assumes, as the Salary page lists it, and why PCB may turn out lower. */
export const salaryAssumptions = (
	words: ToolWords,
	hasOtherPay: boolean,
): string[] => [
	...(hasOtherPay
		? [
				words.otherPayAssumptions.samePay,
				words.otherPayAssumptions.otherPay,
				words.assumptions.oneEmployer,
			]
		: Object.values(words.assumptions)),
	words.reliefs,
];

/**
 * The calendar year in Malaysia. The page reads the person's device clock; a Worker's clock is UTC,
 * which is a year behind from 00:00 to 08:00 MYT on 1 January. Malaysia is UTC+8 with no daylight saving.
 */
export const malaysianYear = (): number =>
	new Date(Date.now() + 8 * 3_600_000).getUTCFullYear();
