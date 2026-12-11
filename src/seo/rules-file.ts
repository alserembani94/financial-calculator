/**
 * `/rules.json` and its JSON Schema (spec #27 §7, #37): the statutory rules the calculator uses,
 * for the years it offers, built from the calculator's own data so the file can never disagree
 * with the figures on screen. Law only: nothing here reads a proposal.
 *
 * The build reads this module through Vite (answer-files.ts), because `data.ts` imports part of a
 * JSON file with `?pick=`, which only the `json-pick` plugin can load. For the same reason it also
 * works out llms.txt's worked example (`linkFigures`).
 */

import { breakdown, DEFAULT_OPTIONS } from "../breakdown";
import {
	CONFIG,
	EIS_BANDS,
	EPF_PART_A,
	EPF_PART_E,
	LINDUNG_24_JAM_FROM,
	LINDUNG_24_JAM_OPT_OUT_CLOSED,
	YEARS,
} from "../breakdown/data";
import type { Sen } from "../breakdown/money";
import {
	AGE_60,
	CATEGORY,
	EIS_FROM_AGE,
	EPF_FORMULA_ABOVE,
	EPF_FORMULA_BP,
	EPF_NONE_UP_TO,
	EPF_STOPS_AT_AGE,
	SOCSO_SECOND_CATEGORY_IF_JOINED_FROM_AGE,
} from "../breakdown/rules";
import {
	EPF_SOURCE,
	lhdnSource,
	PERKESO_SOURCE,
	type Source,
} from "../breakdown/sources";
import type { Year } from "../breakdown/years";
import { formatRinggit } from "../design-system/lib/money";
import { readLink } from "../prefill/link";
import { FOOTER } from "../site/wording";
import { ATTRIBUTION, absolute, LICENSE } from "./pages";

/** Each scheme's name, plain name first (docs/brand.md), as the Salary screen's terms give it. */
export const SCHEME_NAMES = {
	epf: "Employees Provident Fund (EPF)",
	socso: "Social Security (SOCSO)",
	eis: "Employment Insurance (EIS)",
	pcb: "Income tax (PCB)",
} as const;

/** How Petawang works out EPF above the tables, and why a payslip may differ (CR10-2). */
export const EPF_ABOVE_TABLE_METHOD = `For a wage above ${formatRinggit(EPF_FORMULA_ABOVE)}, the Third Schedule gives each share as a rate of the wage and rounds the total up to the next ringgit. It doesn't say how the total is split. Petawang rounds the employee's share up to the next ringgit and gives the employer the rest: total = wage × (employee + employer), rounded up to the next ringgit; employee = wage × employee, rounded up to the next ringgit; employer = total − employee. So a payslip may differ by up to ${formatRinggit(100)}.`;

/** How Petawang works out PCB, and what LHDN's computerised method does differently (CR10-1). */
export const PCB_METHOD = `Petawang's estimate, for a salary that is the same every month. P = 12 × monthly salary − reliefs: self; EPF, 12 × the employee's EPF up to epfUpTo; spouse, in category 2 only; perChild for each child under 18, in categories 2 and 3. The row is the last whose M is below P in whole ringgit. Tax for the year = (P − M) × rate, rounded down to the sen, + B for the category; never below 0. Petawang spreads the year's tax evenly: PCB = tax for the year ÷ 12, rounded half up to the sen. LHDN's computerised method works the year out again each month, from the pay so far, and takes off what has already been deducted. It deducts nothing when the month's amount is under ${formatRinggit(1000)}, and it rounds up to the next 5 sen. Petawang also leaves out the SOCSO and EIS relief (up to ${formatRinggit(35000)} a year), which payroll counts only when it is claimed on Form TP1. So a payslip's PCB can differ.`;

export const SCHEMA_URL = absolute("/rules.schema.json");

/** A rate from basis points, as the data files write it (1100 to 0.11). */
const rate = (bp: number) => bp / 10000;
/** Ringgit with sen, as a SOCSO table cell holds it, to whole sen. */
const sen = (ringgit: number): Sen => Math.round(ringgit * 100);

/** Who publishes a scheme's rules, and where. */
function published({ publisher, title, href, checkedOn }: Source) {
	return { publisher, source: { title, url: href }, checkedOn };
}

/** A category's SOCSO amounts. With LINDUNG 24 Jam, `employee` includes it. */
function socsoCell(cell: Record<string, number>, lindung: boolean) {
	if (!lindung)
		return {
			employer: sen(cell.employer),
			employee: sen(cell.employee ?? cell.employeeInvalidity ?? 0),
		};
	return {
		employer: sen(cell.employer),
		employee: sen(cell.employeeWithNEI),
		employeeLindung24Jam:
			sen(cell.employeeWithNEI) - sen(cell.employeeWithoutNEI),
	};
}

function yearRules(year: Year) {
	const cfg = CONFIG[year] as (typeof CONFIG)[Year] | undefined;
	// YEARS gained a year before data.ts did (spec #13 §7.1): say so, not "undefined".
	if (!cfg)
		throw new Error(
			`rules-file: ${year} is in YEARS but has no data in data.ts`,
		);
	const lindung = cfg.hasSkbbk;
	return {
		epf: {
			name: SCHEME_NAMES.epf,
			...published(EPF_SOURCE),
			ages: { partEFromAge: AGE_60, noneFromAge: EPF_STOPS_AT_AGE },
			noneUpTo: EPF_NONE_UP_TO,
			wageFloor: cfg.epfWageFloor,
			partA: EPF_PART_A,
			partE: EPF_PART_E,
			aboveTable: {
				above: EPF_FORMULA_ABOVE,
				partA: {
					employee: rate(EPF_FORMULA_BP.partA.employee),
					employer: rate(EPF_FORMULA_BP.partA.employer),
				},
				partE: {
					employee: rate(EPF_FORMULA_BP.partE.employee),
					employer: rate(EPF_FORMULA_BP.partE.employer),
				},
				method: EPF_ABOVE_TABLE_METHOD,
			},
		},
		socso: {
			name: SCHEME_NAMES.socso,
			...published(PERKESO_SOURCE),
			ages: {
				secondCategoryFromAge: AGE_60,
				secondCategoryIfJoinedFromAge: SOCSO_SECOND_CATEGORY_IF_JOINED_FROM_AGE,
			},
			includesLindung24Jam: lindung,
			...(lindung && {
				lindung24JamFrom: LINDUNG_24_JAM_FROM,
				lindung24JamOptOutClosed: LINDUNG_24_JAM_OPT_OUT_CLOSED,
			}),
			ceiling: cfg.socsoCeiling,
			bands: cfg.socso.map((b) => ({
				above: b.above,
				upTo: b.upTo,
				assumedWage: b.assumedWage,
				firstCategory: socsoCell(b.first, lindung),
				secondCategory: socsoCell(b.second, lindung),
			})),
		},
		eis: {
			name: SCHEME_NAMES.eis,
			...published(PERKESO_SOURCE),
			ages: { fromAge: EIS_FROM_AGE, belowAge: AGE_60 },
			ceiling: cfg.eisCeiling,
			bands: EIS_BANDS.map(
				({ above, upTo, assumedWage, employer, employee }) => ({
					above,
					upTo,
					assumedWage,
					employer,
					employee,
				}),
			),
		},
		pcb: {
			name: SCHEME_NAMES.pcb,
			...published(lhdnSource(year)),
			categories: CATEGORY,
			reliefs: {
				self: cfg.selfRelief,
				spouse: cfg.spouseRelief,
				perChild: cfg.childRelief,
				epfUpTo: cfg.epfRelief,
			},
			table: cfg.taxTable.map((row) => ({
				M: row.M,
				rate: rate(row.rateBp),
				B: { category1: row.B[1], category2: row.B[2], category3: row.B[3] },
			})),
			method: PCB_METHOD,
		},
	};
}

/** The contents of `/rules.json`. */
export function rulesFile() {
	return {
		$schema: SCHEMA_URL,
		name: "Petawang statutory rules",
		description:
			"The statutory rules Petawang uses to work out a salary breakdown in Malaysia. Law only.",
		unit: "sen",
		license: LICENSE,
		attribution: ATTRIBUTION,
		notAdvice: FOOTER.disclaimer,
		years: Object.fromEntries(YEARS.map((year) => [year, yearRules(year)])),
	};
}

export type RulesFile = ReturnType<typeof rulesFile>;

/** What Salary shows for a link: each figure as the page writes it. */
export interface LinkFigures {
	year: Year;
	epf: string;
	socso: string;
	eis: string;
	pcb: string;
	totalDeductions: string;
	takeHome: string;
}

/**
 * The figures Salary shows for a prefilled link's text (llms.txt's worked example, #207): read with
 * the page's own link reader and worked out with the breakdown, so the example can never disagree
 * with the page. Throws for a link that doesn't carry complete details.
 */
export function linkFigures(hash: string): LinkFigures {
	const link = readLink(hash);
	if (
		link.kind !== "values" ||
		link.notes.unusable ||
		link.notes.askedYear !== null
	)
		throw new Error(`linkFigures: not a whole link: ${hash}`);
	const { salary, age, status, children, year, skbbk, zakat, wifeDeduction } =
		link.values;
	if (
		salary === null ||
		age === null ||
		status === null ||
		status === "married"
	)
		throw new Error(`linkFigures: details missing in ${hash}`);
	const options = {
		year: year ?? DEFAULT_OPTIONS.year,
		skbbk: skbbk ?? DEFAULT_OPTIONS.skbbk,
		zakat: zakat ?? DEFAULT_OPTIONS.zakat,
		wifeDeduction: wifeDeduction ?? DEFAULT_OPTIONS.wifeDeduction,
	};
	const b = breakdown(
		{ salary, age, status, children: children ?? 0 },
		options,
	);
	return {
		year: options.year,
		epf: formatRinggit(b.epf.employee),
		socso: formatRinggit(b.socso.employee),
		eis: formatRinggit(b.eis.employee),
		pcb: formatRinggit(b.pcb.amount),
		totalDeductions: formatRinggit(b.totalDeductions),
		takeHome: formatRinggit(b.takeHome),
	};
}

// The JSON Schema. Every object is closed, so a field added to the file without a line here fails
// the tests (tests/answer-files.test.ts).

const money = (description: string) => ({ type: "integer", description });
/** A closed object: every property required, except those named in `optional`. */
const object = (
	properties: Record<string, object>,
	description?: string,
	optional: string[] = [],
): object => ({
	type: "object",
	...(description && { description }),
	properties,
	required: Object.keys(properties).filter((key) => !optional.includes(key)),
	additionalProperties: false,
});
const text = { type: "string", minLength: 1 };
const fraction = { type: "number", minimum: 0, maximum: 1 };
/** A real calendar day, YYYY-MM-DD. */
const day = (description: string) => ({
	type: "string",
	format: "date",
	pattern: "^\\d{4}-\\d{2}-\\d{2}$",
	description,
});
const publishedProperties = {
	name: { ...text, description: "The scheme's name, plain name first." },
	publisher: { type: "string", enum: ["EPF", "PERKESO", "LHDN"] },
	source: object({
		title: text,
		url: { type: "string", pattern: "^https://" },
	}),
	checkedOn: day("The day the source was last checked."),
};
const band = (cells: Record<string, object>) =>
	object({
		above: money("The band applies to a wage above this…"),
		upTo: {
			type: ["integer", "null"],
			description: "…and up to and including this. null: no upper limit.",
		},
		assumedWage: money("The wage the band's amounts are worked out on."),
		...cells,
	});
const socsoCellSchema = (description: string) =>
	object(
		{
			employer: money("The employer's contribution."),
			employee: money(
				"The employee's contribution, including LINDUNG 24 Jam where the year has it.",
			),
			employeeLindung24Jam: money(
				"The LINDUNG 24 Jam (non-employment injury) part of employee. Only in years that include it.",
			),
		},
		description,
		["employeeLindung24Jam"],
	);
const epfRow = object(
	{
		from: money("The row applies to a wage from this…"),
		to: money("…up to and including this."),
		employer: money("The employer's contribution."),
		employee: money("The employee's contribution."),
	},
	"One Third Schedule row.",
);
const epfRates = object({ employee: fraction, employer: fraction });

/** The contents of `/rules.schema.json`. */
export const RULES_SCHEMA = {
	$schema: "https://json-schema.org/draft/2020-12/schema",
	$id: SCHEMA_URL,
	title: "Petawang statutory rules",
	description:
		"The shape of /rules.json. Money is in whole sen (RM 1 = 100 sen); rates are fractions (0.11 = 11%). A wage is the month's wage.",
	...object({
		$schema: { const: SCHEMA_URL },
		name: text,
		description: text,
		unit: { const: "sen" },
		license: { const: LICENSE },
		attribution: { const: ATTRIBUTION },
		notAdvice: text,
		years: {
			type: "object",
			description: "The rules for each financial year the calculator offers.",
			propertyNames: { pattern: "^\\d{4}$" },
			minProperties: 1,
			additionalProperties: { $ref: "#/$defs/year" },
		},
	}),
	$defs: {
		year: object({
			epf: object(
				{
					...publishedProperties,
					ages: object({
						partEFromAge: {
							type: "integer",
							description: "Part E applies from this age, Part A below it.",
						},
						noneFromAge: {
							type: "integer",
							description: "No EPF from this age.",
						},
					}),
					noneUpTo: money("No EPF on a wage of this or less."),
					wageFloor: money(
						"A wage below this is looked up as this (the minimum wage).",
					),
					partA: {
						type: "array",
						items: epfRow,
						description: "Third Schedule Part A.",
					},
					partE: {
						type: "array",
						items: epfRow,
						description: "Third Schedule Part E.",
					},
					aboveTable: object(
						{
							above: money("The rates apply to a wage above this."),
							partA: epfRates,
							partE: epfRates,
							method: text,
						},
						"Above the tables: rates instead of rows.",
					),
				},
				"EPF, the Employees Provident Fund (Act 452, Third Schedule).",
			),
			socso: object(
				{
					...publishedProperties,
					ages: object({
						secondCategoryFromAge: {
							type: "integer",
							description:
								"The second category applies from this age, the first below it.",
						},
						secondCategoryIfJoinedFromAge: {
							type: "integer",
							description:
								"The second category also applies to someone who first joined SOCSO at this age or older, with no contribution payable before it. The calculator doesn't ask when someone joined, so it uses the first category below secondCategoryFromAge.",
						},
					}),
					includesLindung24Jam: { type: "boolean" },
					lindung24JamFrom: day(
						"The day LINDUNG 24 Jam began. Only in years that include it. The calculator counts it for every month of that year.",
					),
					lindung24JamOptOutClosed: day(
						"The last day local employees could opt out of LINDUNG 24 Jam. Only in years that include it. The calculator counts it unless the person turns it off.",
					),
					ceiling: money("Contributions stop rising above this wage."),
					bands: {
						type: "array",
						items: band({
							firstCategory: socsoCellSchema(
								"Below the second category's age.",
							),
							secondCategory: socsoCellSchema(
								"From the second category's age: employment injury, and LINDUNG 24 Jam where the year has it.",
							),
						}),
					},
				},
				"SOCSO, the Employees' Social Security Act 1969 (Act 4), Third Schedule.",
				["lindung24JamFrom", "lindung24JamOptOutClosed"],
			),
			eis: object(
				{
					...publishedProperties,
					ages: object({
						fromAge: {
							type: "integer",
							description: "EIS applies from this age…",
						},
						belowAge: { type: "integer", description: "…until this age." },
					}),
					ceiling: money("Contributions stop rising above this wage."),
					bands: {
						type: "array",
						items: band({
							employer: money("The employer's contribution."),
							employee: money("The employee's contribution."),
						}),
					},
				},
				"EIS, the Employment Insurance System (Act 800), Second Schedule.",
			),
			pcb: object(
				{
					...publishedProperties,
					categories: {
						type: "object",
						description: "The tax category for each marital status.",
						additionalProperties: { enum: [1, 2, 3] },
					},
					reliefs: object({
						self: money("Relief for yourself, a year."),
						spouse: money("Relief for a spouse with no income, a year."),
						perChild: money("Relief for each child under 18, a year."),
						epfUpTo: money("The most EPF that counts as relief, a year."),
					}),
					table: {
						type: "array",
						items: object({
							M: money("The row's lower limit of P, a year."),
							rate: fraction,
							B: object({
								category1: money("Tax on M, a year, category 1."),
								category2: money("Tax on M, a year, category 2."),
								category3: money("Tax on M, a year, category 3."),
							}),
						}),
					},
					method: text,
				},
				"PCB, monthly tax deduction, from LHDN's computerised calculation specification.",
			),
		}),
	},
};
