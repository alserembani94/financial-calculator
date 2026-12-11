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
	DEFAULT_OPTIONS,
	type MaritalStatus,
	SALARY_MAX,
	SALARY_MIN,
	type Sen,
} from "#/breakdown";
import { formatRinggit } from "#/design-system/lib/money";
import { ringgitToSen } from "#/prefill/link";

const ringgit = (sen: Sen) => String(sen / 100);

/**
 * Every message gives the field's limits, never the value sent (ADR-0010): an error must not echo a
 * person's figures anywhere. The SDK puts the field's name in front: "age: whole years, ...".
 */
const GROSS = `the monthly gross salary in ringgit, from ${ringgit(SALARY_MIN)} to ${ringgit(SALARY_MAX)}, with at most two decimal places (8000 or 8000.50)`;
const AGE = `whole years, from ${AGE_MIN} to ${AGE_MAX}`;
const STATUS = "single, married or divorced-or-widowed";
const SPOUSE =
	"working or not-working, required when status is married and only then";
const KIDS = `the number of children, a whole number from 0 to ${CHILDREN_MAX}, for status married or divorced-or-widowed only`;

/** Ringgit as a number or as text: "8000", "8000.5", "8000.50". */
const grossSen = (value: number | string): Sen | null => {
	const text = typeof value === "number" ? String(value) : value;
	const sen = ringgitToSen(text);
	return sen !== null && sen >= SALARY_MIN && sen <= SALARY_MAX ? sen : null;
};

export const salaryBreakdownInput = z
	.object({
		gross: z
			.union([z.number(), z.string()], { error: GROSS })
			.refine((value) => grossSen(value) !== null, { error: GROSS })
			.describe(
				"Monthly gross salary in ringgit, before any deduction: basic pay without allowances, overtime or bonus.",
			),
		age: z
			.number({ error: AGE })
			.int({ error: AGE })
			.min(AGE_MIN, { error: AGE })
			.max(AGE_MAX, { error: AGE })
			.describe("Age in whole years."),
		status: z
			.enum(["single", "married", "divorced-or-widowed"], { error: STATUS })
			.describe("Marital status, as for income tax."),
		spouse: z
			.enum(["working", "not-working"], { error: SPOUSE })
			.optional()
			.describe(
				"Whether the spouse works (has income of their own). Required when status is married.",
			),
		kids: z
			.number({ error: KIDS })
			.int({ error: KIDS })
			.min(0, { error: KIDS })
			.max(CHILDREN_MAX, { error: KIDS })
			.optional()
			.describe(
				"Children counted for income tax relief. Defaults to 0. Only for married or divorced-or-widowed.",
			),
	})
	// Unknown keys are refused, not dropped: a call asking for zakat or a year this tool doesn't take
	// yet must not get a breakdown without them. The error names the key, never its value.
	.strict()
	// Like a field that doesn't apply, which the assistant should ask about rather than send.
	.superRefine((input, ctx) => {
		if ((input.status === "married") !== (input.spouse !== undefined))
			ctx.addIssue({ code: "custom", path: ["spouse"], message: SPOUSE });
		if (input.status === "single" && (input.kids ?? 0) > 0)
			ctx.addIssue({ code: "custom", path: ["kids"], message: KIDS });
	});

export type SalaryBreakdownInput = z.infer<typeof salaryBreakdownInput>;

const amount = z.object({
	sen: z.number().int().describe("Whole sen: 1 ringgit = 100 sen."),
	text: z
		.string()
		.describe("The same amount as written on Petawang: RM 1,234.56."),
});
export type Amount = z.infer<typeof amount>;

export const salaryBreakdownOutput = z.object({
	grossSalary: amount,
	epf: amount.describe("EPF, the employee's share."),
	socso: amount.describe("SOCSO, the employee's share."),
	eis: amount.describe("EIS, the employee's share."),
	pcb: amount.describe("PCB, monthly tax deduction."),
	totalDeductions: amount,
	takeHome: amount.describe("Take-home: gross less EPF, SOCSO, EIS and PCB."),
	employerCost: amount.describe(
		"The employer's cost: gross plus the employer's EPF, SOCSO and EIS.",
	),
});
export type SalaryBreakdownOutput = z.infer<typeof salaryBreakdownOutput>;

const money = (sen: Sen): Amount => ({ sen, text: formatRinggit(sen) });

const maritalStatus = (input: SalaryBreakdownInput): MaritalStatus =>
	input.status === "married"
		? input.spouse === "not-working"
			? "married-spouse-not-working"
			: "married-spouse-working"
		: input.status;

/** The breakdown for input that passed `salaryBreakdownInput`. */
export function salaryBreakdown(
	input: SalaryBreakdownInput,
): SalaryBreakdownOutput {
	const salary = grossSen(input.gross);
	// The schema has checked it; this keeps the type honest without repeating the value.
	if (salary === null) throw new Error("gross wasn't checked");
	const b = breakdown(
		{
			salary,
			age: input.age,
			status: maritalStatus(input),
			children: input.status === "single" ? 0 : (input.kids ?? 0),
		},
		DEFAULT_OPTIONS,
	);
	return {
		grossSalary: money(b.grossSalary),
		epf: money(b.epf.employee),
		socso: money(b.socso.employee),
		eis: money(b.eis.employee),
		pcb: money(b.pcb.amount),
		totalDeductions: money(b.totalDeductions),
		takeHome: money(b.takeHome),
		employerCost: money(b.employerCost),
	};
}
