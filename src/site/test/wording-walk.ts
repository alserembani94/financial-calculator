// Tests only (#110): each wording module in Malay so far, beside its English one, walked whole:
// every string, and what every function returns for sample values, by path. The Malay copy test
// (src/site/malay-wording.test.ts) and a Malay screen's "no English" check read it. #111 and #112
// added their modules to `MODULES` and their functions' samples to `SAMPLES` (#111 added the
// education pages and About, #112 Your map, #183 the unsaved details band, #224 the guides).

import { createElement } from "react";
import * as aboutEn from "#/about/wording";
import * as aboutMs from "#/about/wording.ms";
import * as articlesEn from "#/articles/wording";
import * as articlesMs from "#/articles/wording.ms";
import {
	breakdown,
	DEFAULT_OPTIONS,
	type Details,
	LATEST_YEAR,
	type Options,
	type SourceId,
	YEARS,
} from "#/breakdown";
import { commitments, KINDS, type Line } from "#/commitments";
import * as commitmentsEn from "#/commitments/wording";
import * as commitmentsMs from "#/commitments/wording.ms";
import * as educationEn from "#/education/wording";
import * as educationMs from "#/education/wording.ms";
import * as guidesEn from "#/guides/wording";
import * as guidesMs from "#/guides/wording.ms";
import * as arrangeEn from "#/map/overview/arrange-wording";
import * as arrangeMs from "#/map/overview/arrange-wording.ms";
import * as overviewEn from "#/map/overview/wording";
import * as overviewMs from "#/map/overview/wording.ms";
import * as mapEn from "#/map/wording";
import * as mapMs from "#/map/wording.ms";
import * as payChangesEn from "#/pay-changes/wording";
import * as payChangesMs from "#/pay-changes/wording.ms";
import * as prefillEn from "#/prefill/wording";
import * as prefillMs from "#/prefill/wording.ms";
import {
	basicSavingsFor,
	DATA_SOURCES,
	LAST_PUBLISHED_BASIC_SAVINGS,
} from "#/projection/data";
import * as salaryEn from "#/salary/wording";
import * as salaryMs from "#/salary/wording.ms";
import { SCHEMES } from "#/seo/pages";
import { rulesFile } from "#/seo/rules-file";
import * as simulatorEn from "#/simulator/wording";
import * as simulatorMs from "#/simulator/wording.ms";
import * as taxEn from "#/tax/wording";
import * as taxMs from "#/tax/wording.ms";
import * as toolEn from "#/tool/wording";
import * as toolMs from "#/tool/wording.ms";
import * as whatYouOwnEn from "#/what-you-own/wording";
import * as whatYouOwnMs from "#/what-you-own/wording.ms";
import * as siteEn from "../wording";
import * as siteMs from "../wording.ms";

/** Each wording module in Malay so far, beside its English one. */
export const MODULES = {
	site: [siteEn, siteMs],
	salary: [salaryEn, salaryMs],
	education: [educationEn, educationMs],
	about: [aboutEn, aboutMs],
	map: [mapEn, mapMs],
	overview: [overviewEn, overviewMs],
	articles: [articlesEn, articlesMs],
	prefill: [prefillEn, prefillMs],
	commitments: [commitmentsEn, commitmentsMs],
	guides: [guidesEn, guidesMs],
	tool: [toolEn, toolMs],
	tax: [taxEn, taxMs],
	whatYouOwn: [whatYouOwnEn, whatYouOwnMs],
	simulator: [simulatorEn, simulatorMs],
	arrange: [arrangeEn, arrangeMs],
	payChanges: [payChangesEn, payChangesMs],
} as const;

// Sample values for every function, by its path, each under a label: enough to reach each wording
// branch. A function with no samples fails the walk, so a new one can't go unchecked.
const DETAILS: Record<string, Details> = {
	base: {
		salary: 500000,
		otherPay: [],
		age: 30,
		status: "single",
		children: 0,
	},
	married: {
		salary: 500000,
		otherPay: [],
		age: 30,
		status: "married-spouse-working",
		children: 2,
	},
	floor: {
		salary: 120000,
		otherPay: [],
		age: 30,
		status: "single",
		children: 0,
	},
	high: {
		salary: 2500000,
		otherPay: [],
		age: 30,
		status: "single",
		children: 0,
	},
	ceiling: {
		salary: 700000,
		otherPay: [],
		age: 30,
		status: "single",
		children: 0,
	},
	lowTax: {
		salary: 200000,
		otherPay: [],
		age: 30,
		status: "single",
		children: 0,
	},
	under18: {
		salary: 200000,
		otherPay: [],
		age: 16,
		status: "single",
		children: 0,
	},
	age60: {
		salary: 700000,
		otherPay: [],
		age: 62,
		status: "single",
		children: 0,
	},
	age75: {
		salary: 500000,
		otherPay: [],
		age: 76,
		status: "single",
		children: 0,
	},
	// Every deduction on part of the pay (#566), then all of it, then above EPF's RM20,000.
	otherPay: {
		salary: 400000,
		otherPay: [
			{ id: 1, kind: "travel", amount: 60000, epf: false, taxed: false },
			{ id: 2, kind: "overtime", amount: 30000 },
		],
		age: 30,
		status: "single",
		children: 0,
	},
	commission: {
		salary: 200000,
		otherPay: [{ id: 1, kind: "commission", amount: 30000 }],
		age: 30,
		status: "single",
		children: 0,
	},
	highOvertime: {
		salary: 2500000,
		otherPay: [{ id: 1, kind: "overtime", amount: 30000 }],
		age: 30,
		status: "single",
		children: 0,
	},
};
const OPTIONS: Record<string, Options> = {
	latest: DEFAULT_OPTIONS,
	noSkbbk: { ...DEFAULT_OPTIONS, skbbk: false },
	y2025: { ...DEFAULT_OPTIONS, year: 2025 },
};
const CASES = Object.entries(DETAILS).flatMap(([d, details]) =>
	Object.entries(OPTIONS).map(
		([o, options]) =>
			[`${d}-${o}`, breakdown(details, options), options] as const,
	),
);
const byCase = (args: (b: (typeof CASES)[number]) => unknown[]) =>
	Object.fromEntries(CASES.map((c) => [c[0], args(c)]));
const STATUSES = Object.keys(salaryEn.STATUS_LABEL) as Array<
	keyof typeof salaryEn.STATUS_LABEL
>;
/** Other pay under its kind's name (#567). The person's own name reads the same in both languages. */
const UNNAMED_PAY = {
	kind: [{ id: 1, kind: "travel", amount: 60000, epf: false, taxed: true }],
	varying: [{ id: 1, kind: "overtime", amount: 60000 }],
};
const OTHER_PAY_SAMPLES = {
	...UNNAMED_PAY,
	named: [
		{
			id: 1,
			kind: "allowance",
			amount: 60000,
			epf: true,
			taxed: true,
			name: "Shift",
		},
	],
};
const PAY_KINDS = Object.fromEntries(
	Object.keys(salaryEn.OTHER_PAY_NAME).map((kind) => [kind, [kind]]),
);
const VARYING_KINDS = {
	overtime: ["overtime"],
	commission: ["commission"],
	both: ["both"],
};
const SOURCE_IDS: SourceId[] = ["epf", "perkeso", "lhdn", "ppz"];
const link = (text: string) => createElement("a", { href: "/x" }, text);
/** An amount as a sentence's own element, with its figure's data (#228). */
const amount = (text: string) => createElement("span", null, text);
/** Every year /rules.json offers, by year: each education sentence for each year's rules. */
const RULE_YEARS = Object.entries(rulesFile().years);
const byYear = (
	args: (rules: (typeof RULE_YEARS)[number][1], year: number) => unknown[],
) => Object.fromEntries(RULE_YEARS.map(([y, r]) => [y, args(r, Number(y))]));

/** Your map's scenarios in basis points, an age's reading, and tier amounts at the k/m edges. */
const RATES = { low: 520, median: 590, high: 690 };
const READING = {
	age: 45,
	low: "RM\u00a0282,000",
	median: "RM\u00a0301,000",
	high: "RM\u00a0332,000",
};
const TIER_AMOUNTS = {
	thousands: [27_000_000],
	edge: [99_995_000],
	million: [130_000_000],
};

/** Every kind of commitment, for the functions that name one (#218). */
const KIND_SAMPLES = Object.fromEntries(KINDS.map((kind) => [kind, [kind]]));
/** Every kind with no name of its own, and one with the person's name. */
const NAMED_SAMPLES = {
	...Object.fromEntries(KINDS.map((kind) => [kind, [kind, ""]])),
	named: ["car", "Myvi"],
};
/** Lines for the hero (#219): RM 2,154.83 of commitments, under and over a take-home. */
const SAMPLE_LINES: Line[] = [
	{ id: 1, kind: "car", amount: 115_483, name: "", enteredIn: "2026-12" },
	{ id: 2, kind: "rent", amount: 100_000, name: "", enteredIn: "2026-12" },
];

/** DSRs in hundredths of a percent (#220): the worked example, BNM's 60%, and above take-home. */
const DSR_SAMPLES = {
	example: [2706],
	sixty: [6000],
	over: [15_000],
};
/** NDIs in sen (#220): the worked example, under RM 1,000, and below zero. */
const NDI_SAMPLES = {
	example: [311_337],
	under: [89_999],
	below: [-50_000],
};

/** A payslip's parts for Pay changes' "Pay" row (#579): only what its words read. */
const slip = (month: number, salary: number, other = 0, bonus = 0) => ({
	month,
	salary,
	bonus,
	pay: salary + other + bonus,
	takeHome: salary * 8,
	epf: 55_000,
	socso: 2_975,
	eis: 1_190,
	pcb: 11_000,
});
const salaryChange = (before: number, after: number, newEmployer = false) => [
	[{ type: "salary", id: 1, month: 7, before, after, newEmployer }],
	7,
];
const oneMonth = (kind: string) => [[{ type: "one-month", kind }], 12];

export const SAMPLES: Record<string, Record<string, unknown[]>> = {
	// Pay changes (#578, #579): one month and several, and every reason a row can differ.
	"payChanges.PAGE.estimate": { year: [2026] },
	"payChanges.LIST.heading": { year: [2026] },
	"payChanges.LIST.onSalary": {
		all: [[[1, 12]]],
		some: [
			[
				[1, 3],
				[7, 12],
			],
		],
		none: [[]],
	},
	"payChanges.LIST.extra": { amount: [30_000] },
	"payChanges.LIST.belowMinimum": { least: [170_000] },
	"payChanges.SHEET.taxedHelp": {
		travel: ["travel", 2026],
		childcare: ["childcare", 2026],
	},
	"payChanges.LIST.inMonth": { bonus: [12, 0], instead: [9, 30_000] },
	"payChanges.LIST.limit": Object.fromEntries(
		["travel", "childcare"].map((kind) => [
			kind,
			[{ kind, paid: 700_000, limit: 600_000, over: 100_000 }, 2026],
		]),
	),
	"payChanges.SHEET.salariesFull": { six: [6] },
	"payChanges.SHEET.startAmount": { amount: [50_000] },
	"payChanges.SHEET.onceHelp": {
		bonus: ["bonus", 0],
		usual: ["overtime", 30_000],
		none: ["commission", 0],
	},
	"payChanges.SHEET.removeUnpaidConfirm": { some: [5, 6] },
	"payChanges.SHEET.removeOtherConfirm": { some: ["Name", 8, 10] },
	"payChanges.ADDS.heading": { year: [2026] },
	"payChanges.ADDS.difference": { more: [100], less: [-100], same: [0] },
	"payChanges.ADDS.unchangedBasis": { january: [1], april: [4] },
	"payChanges.ADDS.total": { year: [2026] },
	"payChanges.ADDS.split": { more: [100], less: [-100], same: [0] },
	"payChanges.ADDS.epf": {
		more: [900, 100],
		less: [900, -100],
		same: [900, 0],
	},
	"payChanges.CHART.heading": { year: [2026] },
	"payChanges.CHART.line": {
		exact: [426_820, true],
		about: [426_820, false],
	},
	"payChanges.CHART.month": { paid: [slip(6, 5)], none: [slip(8, 0)] },
	"payChanges.CHECK.settled.title": { back: [100, 2026], due: [-100, 2026] },
	"payChanges.CHECK.settled.withReliefs": { year: [2026] },
	"payChanges.CHECK.settled.noReliefs": { year: [2026] },
	"payChanges.CHECK.settled.result": { back: [100], due: [-100] },
	"payChanges.CHECK.payslips.when": { some: [1, 6], one: [8, 8] },
	"payChanges.TP3.pcb": { july: [7] },
	"payChanges.TP3.settled": { back: [100], due: [-100], none: [0] },
	"payChanges.LIST.when": { all: [1, 12], some: [1, 6], one: [8, 8] },
	"payChanges.LIST.editLabel": { some: ["Pay", 1, 6] },
	"payChanges.LIST.full": { six: [6] },
	"payChanges.LIST.todayUnused": { some: [600_000, 2026] },
	"payChanges.SHEET.pickTitle": { year: [2026] },
	"payChanges.SHEET.payHelp.earlier": { any: [] },
	"payChanges.SHEET.payHelp.later": { now: [500_000], none: [null] },
	"payChanges.SHEET.fromPlan": { july: [7] },
	"payChanges.CHANGED.heading": { year: [2026] },
	"payChanges.CHANGED.since": { more: [650_000, 600_000] },
	"payChanges.CHANGED.yesKeeps": { was: [600_000], none: [0] },
	"payChanges.OLD_YEAR.heading": { year: [2025] },
	"payChanges.OLD_YEAR.ready": { years: [2025, 2026] },
	"payChanges.OLD_YEAR.waiting": { year: [2027] },
	"payChanges.OLD_YEAR.kept": { more: [600_000, 650_000] },
	"payChanges.SHEET.monthName": { august: [8] },
	"payChanges.SHEET.monthOption": { some: [1, 8], one: [8, 8] },
	"payChanges.SHEET.nextYear": { year: [2026] },
	"payChanges.SHEET.monthHelp.earlier": {
		paid: [1, 7, "pay"],
		unpaid: [1, 7, "noPay"],
		inside: [1, 7, null],
	},
	"payChanges.SHEET.monthHelp.later": { some: [10, 12] },
	"payChanges.SHEET.monthError": Object.fromEntries(
		["earlier", "later"].flatMap((type) =>
			[
				"empty",
				"taken",
				"december",
				"january",
				"overlaps",
				"nextYear",
				"noPay",
			].map((why) => [`${type}-${why}`, [type, { why, month: 8 }, 2026]]),
		),
	),
	"payChanges.SHEET.removeConfirm": { some: [1, 8, 500_000] },
	"payChanges.RESULT.in": { august: [8] },
	"payChanges.RESULT.than": {
		more: [79_050, 6],
		less: [-79_050, 6],
		same: [0, 6],
	},
	"payChanges.COMPARE.heading": { some: [6, 8] },
	"payChanges.COMPARE.monthName": { august: [8] },
	"payChanges.COMPARE.shortMonth": { august: [8] },
	"payChanges.COMPARE.bare": { amount: [500_000] },
	"payChanges.COMPARE.difference": { more: [100], less: [-100], same: [0] },
	"payChanges.COMPARE.change": {
		raise: salaryChange(5, 6),
		cut: salaryChange(6, 5),
		same: salaryChange(5, 5),
		moved: salaryChange(5, 6, true),
		none: [[{ type: "unpaid", month: 5, to: 6 }], 5],
		again: [[{ type: "pay-again" }], 7],
		allowance: [
			[
				{ type: "allowance", item: { kind: "meal" } },
				{ type: "allowance", item: { kind: "parking" } },
			],
			9,
		],
		stops: [[{ type: "allowance-stops", item: { kind: "childcare" } }], 9],
		bonus: oneMonth("bonus"),
		overtime: oneMonth("overtime"),
		commission: oneMonth("commission"),
	},
	"payChanges.COMPARE.reason": Object.fromEntries(
		Object.entries({
			unpaid: ["epf", { why: "unpaid", month: 8 }],
			pay: ["pay", { why: "pay", months: [slip(6, 5, 2, 1), slip(8, 0)] }],
			age: ["epf", { why: "age", from: 60 }],
			underAge: ["eis", { why: "underAge" }],
			epf: ["epf", { why: "epf", counted: [500_000, 600_000] }],
			bothOver: [
				"socso",
				{ why: "limit", limit: 600_000, same: true, bonus: true },
			],
			oneOver: [
				"eis",
				{ why: "limit", limit: 600_000, same: false, bonus: false },
			],
			counted: [
				"socso",
				{
					why: "counted",
					counted: [500_000, 600_000],
					limit: 600_000,
					bonus: true,
				},
			],
			noTax: ["pcb", { why: "noTax" }],
			taxMore: ["pcb", { why: "pcb", taxed: [5, 6], year: "more" }],
			taxLess: ["pcb", { why: "pcb", taxed: [6, 5], year: "less" }],
			taxApart: ["pcb", { why: "pcb", taxed: [5, 5], year: null }],
			bonusTax: ["pcb", { why: "bonusPcb", taxed: [5, 6] }],
			homeMore: ["takeHome", { why: "takeHome", pay: 5, deductions: 2 }],
			homeLess: ["takeHome", { why: "takeHome", pay: -5, deductions: 0 }],
			intoEpf: [
				"intoEpf",
				{ why: "intoEpf", you: [5, 6], employer: [5, 6], rates: true },
			],
			intoEpfSame: [
				"intoEpf",
				{ why: "intoEpf", you: [5, 6], employer: [5, 6], rates: false },
			],
		}).map(([name, args]) => [name, [...args, 6, 8]]),
	),
	"payChanges.COMPARE.fullYear": {
		higher: [30_000, 500_000, true, 2026],
		lower: [30_000, 500_000, false, 2026],
	},
	// The articles' words (#166): one author, then two people and a co-author.
	"articles.ARTICLE.byline": {
		alone: [[link("Atif")], []],
		withAi: [
			[link("Atif"), link("Aisyah"), link("Ben")],
			[link("Claude (AI)")],
		],
	},
	"articles.ARTICLE.ai": { claude: ["Claude"] },
	"prefill.BAND.year": { unpublished: [2027, 2026] },
	"tool.YEAR_NOTE.earlier": { earlier: [2024, 2026] },
	"tool.WARNINGS.belowMinimumWage": { usual: [170000] },
	"tool.WARNINGS.noPageLink": { maximum: [10000000] },
	"tool.WARNINGS.linkSalaryOnly": { maximum: [10000000] },
	"tool.COMMITMENTS.warnings.belowMinimumWage": { usual: [170000] },
	"tool.COMMITMENTS.warnings.noPageLink": { maximum: [10000000] },
	"tool.COMMITMENTS.warnings.linkSalaryOnly": { other: [] },
	"tool.COMMITMENTS.basis": {
		smallCard: [{ kind: "card", amount: 4_005 }, 4_005],
		card: [{ kind: "card", amount: 320_000 }, 16_000],
		yearly: [{ kind: "insurance", amount: 120_000, often: "yearly" }, 10_000],
		quarterly: [
			{ kind: "insurance", amount: 45_000, often: "quarterly" },
			15_000,
		],
		fortnightly: [
			{ kind: "bnpl", amount: 15_000, often: "fortnightly" },
			32_500,
		],
		paymentsLeft: [
			{ kind: "bnpl", amount: 15_000, often: "fortnightly", paymentsLeft: 3 },
			22_500,
		],
	},
	"articles.ARTICLE.published": { day: ["9 December 2026"] },
	"articles.ARTICLE.updated": { day: ["2 January 2027"] },
	"articles.ARTICLE.source": {
		mof: ["MOF", link("Budget 2027 infographics"), "9 December 2026"],
	},
	"site.FOOTER.deductions": {
		four: [[link("a"), link("b"), link("c"), link("d")]],
		two: [[link("a"), link("b")]],
	},
	// The Loans and credit guides: one (#224), and both (#225).
	"site.FOOTER.loans": {
		one: [[link("a")]],
		two: [[link("a"), link("b")]],
	},
	"site.FOOTER.savings": {
		one: [[link("a")]],
		two: [[link("a"), link("b")]],
	},
	"site.READING.updated": { day: ["2026-12-11"], august: ["2027-08-01"] },
	"site.CONTROLS.increase": { field: ["Field"] },
	"site.CONTROLS.decrease": { field: ["Field"] },
	"site.CONTROLS.underShare": { share: ["0.1%"] },
	"site.REACT_ARIA.@react-aria/numberfield.increase": {
		field: [{ fieldLabel: "Field" }],
	},
	"site.REACT_ARIA.@react-aria/numberfield.decrease": {
		field: [{ fieldLabel: "Field" }],
	},
	"site.sourceTitle": Object.fromEntries(
		SOURCE_IDS.flatMap((id) => YEARS.map((y) => [`${id}-${y}`, [id, y]])),
	),
	"site.sourcePublisher": Object.fromEntries(
		SOURCE_IDS.map((id) => [id, [id]]),
	),
	"salary.salaryError": {
		required: [["salary-required"]],
		negative: [["salary-negative"]],
		over: [["salary-over-max"]],
	},
	"salary.ageError": {
		required: [["age-required"]],
		range: [["age-out-of-range"]],
	},
	"salary.outOfDate": {
		both: [true, true],
		salary: [true, false],
		age: [false, true],
	},
	"salary.summary": {
		...Object.fromEntries(
			STATUSES.flatMap((s) =>
				[0, 1, 2].map((n) => [`${s}-${n}`, [500000, 30, s, n]]),
			),
		),
		otherPay: [500000, 30, "single", 0, 50000],
	},
	"salary.otherPayBasis": Object.fromEntries(
		[
			{ id: 1, kind: "travel", amount: 60000, epf: false, taxed: false },
			{ id: 1, kind: "meal", amount: 20000, epf: true, taxed: false },
			{ id: 1, kind: "overtime", amount: 20000 },
		].map((pay) => [pay.kind, [pay, LATEST_YEAR]]),
	),
	"salary.otherPayName": UNNAMED_PAY,
	"salary.OTHER_PAY.edit": UNNAMED_PAY,
	"salary.OTHER_PAY.remove": OTHER_PAY_SAMPLES,
	"salary.OTHER_PAY.removeConfirm": OTHER_PAY_SAMPLES,
	"salary.OTHER_PAY.formTitle.add": PAY_KINDS,
	"salary.OTHER_PAY.formTitle.edit": PAY_KINDS,
	"salary.OTHER_PAY.amountHelp": PAY_KINDS,
	"salary.OTHER_PAY.epfHelp": PAY_KINDS,
	"salary.OTHER_PAY.taxedHelp": Object.fromEntries(
		["travel", "meal", "parking", "childcare", "allowance"].map((kind) => [
			kind,
			[kind, LATEST_YEAR],
		]),
	),
	"salary.VARYING.card.title": VARYING_KINDS,
	"salary.VARYING.card.without": VARYING_KINDS,
	"salary.VARYING.counted": {
		overtime: ["overtime"],
		commission: ["commission"],
		both: ["both"],
	},
	"salary.VARYING.without": { both: ["both", "22.51%"] },
	"salary.percent": { share: [426820, 500000] },
	"salary.takeHomeSecondLine": Object.fromEntries(
		STATUSES.flatMap((s) =>
			[0, 1, 2].flatMap((n) =>
				Object.entries(OPTIONS).map(([o, options]) => [
					`${s}-${n}-${o}`,
					[s, n, options],
				]),
			),
		),
	),
	"salary.yearButton": { year: [2026] },
	"salary.yearHelp": {
		latest: [LATEST_YEAR],
		next: [LATEST_YEAR + 1],
	},
	"salary.epfBasis": byCase(([, b, o]) => [b, o.year]),
	"salary.socsoBasis": byCase(([, b, o]) => [b, o]),
	"salary.eisBasis": byCase(([, b, o]) => [b, o.year]),
	"salary.pcbBasis": byCase(([, b]) => [b]),
	"salary.notes": byCase(([, b, o]) => [b, o, LATEST_YEAR + 1]),
	"salary.zakatNoneBasis": {
		none: [1000000, 2000000, 2026],
		otherPay: [1000000, 2000000, 2026, true],
	},
	"salary.nisabNote": { carried: [3399600, 2026, 2027] },
	"salary.DETAILS.savedOn": { day: ["2026-06-05"] },
	"salary.BREAKDOWN.share": { share: [426820, 500000] },
	"salary.BREAKDOWN.employer.intoEpf": { epf: [120000, 55000, 65000] },
	"salary.BREAKDOWN.employer.totalCost": { cost: [573450] },
	"salary.BREAKDOWN.working.rules": { year: [2025] },
	"salary.BREAKDOWN.working.epfRounding": { gap: [100] },
	"salary.EMPTY.explanation": { year: [2026] },
	"salary.TO_TAX_RELIEF": Object.fromEntries(YEARS.map((y) => [y, [y]])),
	"salary.SALARY_CARD.body": { epf: [110000] },
	"education.percent": { whole: [0.11], part: [0.0175] },
	"education.bandLabel": {
		band: [{ above: 90000, upTo: 100000 }],
		top: [{ above: 600000, upTo: null }],
	},
	"education.rowLabel": {
		row: [{ from: 498001, to: 500000, employee: 55000, employer: 65000 }],
	},
	"education.epfText": byYear((r, y) => [r.epf, y]),
	"education.socsoText": byYear((r, y) => [r.socso, y]),
	"education.eisText": byYear((r, y) => [r.eis, y]),
	"education.pcbText": byYear((r) => [r.pcb]),
	"education.headline": Object.fromEntries(SCHEMES.map((s) => [s, [s]])),
	"about.ABOUT_TEXT.updated": { day: ["2026-12-07"] },
	// Your map (#112): both sides of 55, 60 and 75, both records, and each Basic Savings wording.
	"commitments.lineName": {
		unnamed: ["car", ""],
		named: ["car", "Myvi"],
	},
	"commitments.FORM.title.add": KIND_SAMPLES,
	"commitments.FORM.title.edit": KIND_SAMPLES,
	"commitments.FORM.removeConfirm": NAMED_SAMPLES,
	// #437: what goes and stays with a removed line, the linked item named and not.
	"commitments.FORM.removeGoes.own": {
		named: ["property", "Rumah Bangi"],
		property: ["property", ""],
		vehicle: ["vehicle", ""],
	},
	"commitments.FORM.errors.monthsOverAgreement": { sixty: [60] },
	"commitments.FORM.details.owedOverPayments": {
		house: [200_000, 12, 42_000_000],
		one: [200_000, 1, 300_000],
	},
	"commitments.LISTS.edit": NAMED_SAMPLES,
	// #221: a month on each side of a year's end, and Ogos, which isn't August in Malay.
	"commitments.FORM.month": {
		december: ["2026-12"],
		january: ["2027-01"],
		august: ["2026-08"],
	},
	"commitments.FORM.countedAs": { fortnightly: [26_000], yearly: [10_000] },
	"commitments.LISTS.facts.card": {
		statement: [300_000, "2026-11"],
		saved218: [300_000, undefined],
	},
	"commitments.LISTS.facts.bnpl": { one: [1], four: [4] },
	"commitments.LISTS.facts.everyMonths": {
		three: [45_000, 3, 15_000],
		six: [30_000, 6, 5_000],
		year: [120_000, 12, 10_000],
		due: [30_000, 6, null],
		yearDue: [120_000, 12, null],
	},
	// #657.
	"commitments.ZAKAT.due.next": { february: ["Zakat", "2027-02"] },
	"commitments.ZAKAT.due.now": { savings: ["Zakat", 120_000] },
	"commitments.HERO.dueCovered": { one: ["Zakat", 120_000] },
	"commitments.HERO.dueManyCovered": { three: [3, 159_000] },
	"commitments.ZAKAT.salaryCounts": { monthly: [8_625] },
	"commitments.ZAKAT.insteadOf": { monthly: [8_625] },
	"commitments.ZAKAT.covered.all": { covered: [10_850] },
	"commitments.ZAKAT.covered.more": { covered: [8_625] },
	"commitments.ZAKAT.replaces": { monthly: [8_625] },
	// #652: two read "both", more read their number.
	"commitments.ZAKAT.backToSalaryConfirm": { two: [2], three: [3] },
	// #638: months on each side of a year's end, and Ogos.
	"commitments.LISTS.facts.nextDue": {
		february: ["2027-02"],
		august: ["2026-08"],
	},
	"commitments.FORM.due.after": {
		six: ["2027-08", 6],
		three: ["2027-01", 3],
		year: ["2028-02", 12],
	},
	"commitments.LISTS.facts.flatRate": { example: [300], low: [1] },
	// #223: months on each side of a year's end, and Ogos.
	"commitments.LISTS.facts.ends": {
		february: ["2027-02"],
		august: ["2027-08"],
	},
	"commitments.LISTS.ended.line": {
		november: ["2026-11"],
		january: ["2027-01"],
	},
	"commitments.LISTS.reminders.stillSame": {
		june: ["2026-06"],
		august: ["2026-08"],
	},
	"commitments.LISTS.reminders.statement": {
		october: ["2026-10"],
		december: ["2025-12"],
	},
	"commitments.PAGE.removeAllConfirm": { two: [2], twenty: [20] },
	"commitments.FORM.interest.onBalance": { example: [557], high: [3_286] },
	"commitments.HERO.from": { figures: [426_820, 215_483] },
	"commitments.HERO.over": { over: [30_000] },
	"commitments.HERO.due": { one: ["Cukai pintu", 30_000, 5_000] },
	"commitments.HERO.dueMany": { three: [3, 159_000, 19_000] },
	"commitments.HERO.percent": { share: [4951], below: [-1000] },
	"commitments.HERO.share": { share: [2706], below: [-1000] },
	"commitments.HERO.bar": {
		under: [commitments(SAMPLE_LINES, 426_820).leftAfter],
		over: [commitments(SAMPLE_LINES, 150_000).leftAfter],
		noTakeHome: [commitments(SAMPLE_LINES, 0).leftAfter],
	},
	"commitments.HERO.rules": { year: [LATEST_YEAR] },
	"commitments.HERO.rulesFromLink": { year: [LATEST_YEAR] },
	// #220: a DSR under, at and over 60% and over 100%; an NDI over and under RM 1,000 and below zero.
	"commitments.DSR.percent": DSR_SAMPLES,
	"commitments.DSR.figure": DSR_SAMPLES,
	"commitments.DSR.scale": DSR_SAMPLES,
	"commitments.DSR.working": { example: [115_483, 426_820] },
	"commitments.NDI.figure": NDI_SAMPLES,
	"commitments.NDI.over": { over: [73_180] },
	"commitments.NDI.working": { example: [426_820, 115_483] },
	"commitments.CCRIS.summary": {
		example: [3, 4],
		one: [1, 1],
		oneNotShown: [0, 1],
	},
	"commitments.CCRIS.card.line": {
		unnamed: ["car", ""],
		named: ["car", "Myvi"],
	},
	// #228: Salary's card, under and over take-home, its amounts elements, as the card gives them.
	"commitments.ON_SALARY.figures": {
		under: [
			amount("RM 1,154.83"),
			amount("RM 1,000.00"),
			amount("RM 2,113.37"),
		],
	},
	"commitments.ON_SALARY.totals": {
		over: [amount("RM 1,154.83"), amount("RM 1,000.00")],
	},
	// #326: Tax relief's figures, each year, and the day its sources were checked.
	"tax.PAGE.whatCounts": { y2026: [2026] },
	"tax.YEAR.filingSeason": { y2025: [2025], y2026: [2026] },
	"tax.RESULT.pcbYearNote": {
		pcb: [20_750, { from: "salary", payrollZakat: null }],
		tp1: [17_679, { from: "tp1", payrollZakat: null }],
		zakat: [20_750, { from: "salary", payrollZakat: 10_850 }],
		both: [17_679, { from: "tp1", payrollZakat: 10_850 }],
		withoutTp1: [19_100, { from: "withoutTp1", payrollZakat: null }],
		withoutTp1Zakat: [19_100, { from: "withoutTp1", payrollZakat: 10_850 }],
		link: [20_750, { from: "salary", payrollZakat: null, link: true }],
	},
	"tax.ZAKAT.total": { y2026: [2026] },
	"tax.ZAKAT.unanswered": { year: [130_200] },
	"tax.WORKING.rebates": {
		none: [{ personal: null, zakat: false }],
		zakat: [{ personal: null, zakat: true }],
		self: [{ personal: "self", zakat: false }],
		selfZakat: [{ personal: "self", zakat: true }],
		withSpouse: [{ personal: "withSpouse", zakat: false }],
		withSpouseZakat: [{ personal: "withSpouse", zakat: true }],
	},
	"tax.WORKING.salary": { gross: [600_000] },
	"tax.WORKING.taxedPay": { pay: [600_000] },
	"tax.WORKING.tax": Object.fromEntries(YEARS.map((y) => [y, [y]])),
	"tax.RESULT.rules": Object.fromEntries(YEARS.map((y) => [y, [y]])),
	"tax.RESULT.rulesFromLink": Object.fromEntries(YEARS.map((y) => [y, [y]])),
	"tax.COUNTED.line": { total: [1_335_000] },
	"tax.COUNTED.children": { one: [1, 200_000], three: [3, 200_000] },
	"tax.COUNTED.usedOf": { full: [400_000, 400_000], part: [16_380, 35_000] },
	"tax.SOURCES.checked": { day: ["2026-12-12"] },
	// #307: What you own's names, months and the largest value.
	// A name the person typed is theirs in both languages: only the kind's name is wording.
	"whatYouOwn.itemName": { kind: ["bank", ""] },
	"whatYouOwn.LIST.editLabel": { name: ["Bank account", 100_000] },
	"whatYouOwn.LIST.month": { month: ["2026-10"] },
	"whatYouOwn.LIST.columns.at": { age: [60] },
	"whatYouOwn.FORM.monthName": { january: [1], december: [12] },
	"whatYouOwn.FORM.removeLabel": { name: ["Bank account", 100_000] },
	"whatYouOwn.FORM.removeConfirm": { name: ["Bank account"] },
	"whatYouOwn.FORM.errors.too-large": { typed: ["RM 100,000,000.01"] },
	"whatYouOwn.FORM.errors.year-too-large": { typed: ["RM 100,000,000.01"] },
	// #310: units × price lines, one unit and many, a price below a sen and one with 4 places.
	"whatYouOwn.LIST.units": {
		many: ["1250.5", "0.7321"],
		one: ["1", "0.005"],
	},
	"whatYouOwn.LIST.grams": { grams: ["20", "512.4"] },
	"whatYouOwn.LIST.epfAccounts": { accounts: [12_345_600, 2_000_000, 100_000] },
	"whatYouOwn.LIST.epfAccounts55": { accounts: [30_000_000, 0] },
	"whatYouOwn.LIST.editNotEntered": { name: ["EPF"] },
	"whatYouOwn.LIST.voluntary": {
		topup: [50_000, "topup"],
		simpan: [50_000, "simpan"],
	},
	"whatYouOwn.LIST.invest": { invest: [1_000_000, "2026-11"] },
	// #314: a share, "Yours after the loan" above and below zero, and a loan to link.
	"whatYouOwn.LIST.share": {
		half: [5000, 90_000_000],
		decimals: [3333, 4_500_000],
	},
	"whatYouOwn.LIST.owed": { owed: [38_200_000] },
	"whatYouOwn.FORM.loanOption": {
		named: ["Rumah Kajang", 38_200_000],
		ended: ["House loan", 0],
	},
	"whatYouOwn.FORM.loanOptionNotGiven": { named: ["Myvi"] },
	// #315: keeping it current: an old value, a deposit's rate and maturity, and the year's amounts.
	"whatYouOwn.LIST.stale": { month: ["2026-06"] },
	"whatYouOwn.LIST.rate": { rate: [385], none: [0] },
	"whatYouOwn.LIST.matures": { month: ["2027-03"] },
	"whatYouOwn.LIST.matured": { month: ["2026-09"] },
	"whatYouOwn.LIST.paidIn": { paid: [2026, 300_000], none: [2025, 0] },
	"whatYouOwn.LIST.takenOut": { taken: [2026, 50_000] },
	"whatYouOwn.LIST.paidInEpf": { paid: [2026, 1_200_000] },
	"whatYouOwn.LIST.newYear": { year: [2027] },
	"whatYouOwn.FORM.paidIn": { year: [2026] },
	"whatYouOwn.FORM.takenOut": { year: [2026] },
	"whatYouOwn.EPF.paidIn": { year: [2026] },
	"whatYouOwn.EPF.yearLimit": { yearly: [12_000_000] },
	"whatYouOwn.EPF.errors.account": { typed: ["RM 5,000,000.01"] },
	"whatYouOwn.EPF.errors.monthly": { typed: ["RM 100,000.01"] },
	// #316: projections: a range on each record, an own rate below zero, a deposit, and the lines.
	"whatYouOwn.PROJECTION.range": {
		range: [8_000_000, 12_000_000],
		same: [800_000, 800_000],
		less: [0, 0],
	},
	"whatYouOwn.PROJECTION.onRecord": {
		basis: ["KWSP 2016"],
	},
	"whatYouOwn.PROJECTION.onOwn": { rate: [385], below: [-300] },
	"whatYouOwn.PROJECTION.onDeposit": { rate: [385] },
	"whatYouOwn.PROJECTION.basis": {
		epf: ["epf", false, { from: 2016, to: 2025 }],
		asnb: ["asnb", false, { from: 2016, to: 2025 }],
		classB: ["asnb", true, { from: 2016, to: 2025 }],
		th: ["th", false, { from: 2019, to: 2025 }],
		sspn: ["sspn", false, { from: 2016, to: 2025 }],
		bank: ["bank", false, { from: 2016, to: 2025 }],
	},
	"whatYouOwn.PROJECTION.needsRate": { age: [60] },
	"whatYouOwn.PROJECTION.needsDepositRate": { age: [60] },
	"whatYouOwn.PROJECTION.latest": {
		asnb: ["asnb", 575, 2025, "2025-12-19", false],
		classB: ["asnb", 575, 2025, "2025-12-19", true],
		th: ["th", 350, 2025, "2026-03-18", false],
		sspn: ["sspn", 410, 2025, "2026-05-06", false],
	},
	"whatYouOwn.PROJECTION.below": { rate: [100, 177] },
	"whatYouOwn.PROJECTION.belowRecord": { rate: [104, 177] },
	"whatYouOwn.PROJECTION.uses": { age: [60] },
	"whatYouOwn.PROJECTION.todaysMoney": { inflation: [177] },
	"whatYouOwn.PROJECTION.ageReached": {
		salary: [60, 60, "salary"],
		epf: [65, 60, "epf"],
	},
	"whatYouOwn.PROJECTION.working.inflation": {
		rate: [177, { from: 2016, to: 2025 }],
	},
	"whatYouOwn.PROJECTION.working.epf": { age: [60] },
	"whatYouOwn.PROJECTION.working.year": { age: [60] },
	"whatYouOwn.PROJECTION.working.bank": { years: [{ from: 2016, to: 2025 }] },
	"whatYouOwn.PROJECTION.working.checked": { day: ["2026-12-12"] },
	"whatYouOwn.PROJECTION.form.ownRateHelpRecord": {
		basis: ["ASB 2016"],
	},
	// #312: net worth above and below zero, one loan not counted and more, and the split's shares.
	"whatYouOwn.HERO.ownOwe": {
		some: [63_108_800, 38_200_000],
		none: [0, 0],
	},
	"whatYouOwn.HERO.uncounted": { one: [1], two: [2] },
	// #313: the measures, with and without a figure past a thousand, and 0.0.
	"whatYouOwn.MEASURES.months": { some: [46], none: [0], many: [123_456] },
	"whatYouOwn.MEASURES.monthsWorking": {
		some: [1_850_050, 400_000],
		none: [0, 100_000],
	},
	"whatYouOwn.MEASURES.times": { yours: [3], households: [21] },
	"whatYouOwn.MEASURES.percent": { yours: [50], households: [1313] },
	"whatYouOwn.MEASURES.notShown": { one: [1], two: [2] },
	"whatYouOwn.MEASURES.saving": { some: [1171], none: [0] },
	"whatYouOwn.HERO.addOn": { one: [1], two: [2] },
	"whatYouOwn.SPLIT.percent": { share: [4951], none: [0], all: [10_000] },
	"whatYouOwn.SPLIT.bar": {
		mixed: [
			63_108_800,
			{ now: 6_334_800, set: 1_000_000, locked: 9_774_000, things: 46_000_000 },
			{ now: 1004, set: 158, locked: 1549, things: 7289 },
		],
		one: [
			500,
			{ now: 500, set: 0, locked: 0, things: 0 },
			{ now: 10_000, set: 0, locked: 0, things: 0 },
		],
	},
	// #227: the day the links were checked.
	"commitments.LEARN_MORE.checked": { day: ["2026-12-11"] },
	// A source with no Malay version (#225): the policy document, by its English title.
	"guides.GUIDE_TEXT.englishOnly": {
		pd: ["Personal Financing policy document"],
	},
	// A source with only a Malay page (#308): Tabung Haji's savings page, by its Malay title.
	"guides.GUIDE_TEXT.malayOnly": { th: ["Simpanan"] },
	// One year's tax, step by step (#371): the counter and what the live region reads.
	"guides.RELIEFS.walk.counter": { third: [3, 12] },
	"guides.RELIEFS.walk.announce": { third: [3, 12, "Less tax reliefs"] },
	"guides.RELIEFS.walk.drawing.share": { pcb: ["4.0%", "RM 78,000"] },
	"guides.RELIEFS.walk.drawing.shareBefore": { tax: ["3.4%", "RM 78,000"] },
	"map.basicSavingsLine": {
		rising: [basicSavingsFor(2026), LAST_PUBLISHED_BASIC_SAVINGS],
		last: [basicSavingsFor(2030), LAST_PUBLISHED_BASIC_SAVINGS],
		latest: [basicSavingsFor(2031), LAST_PUBLISHED_BASIC_SAVINGS],
	},
	// Two ages, so an age written into the words can't pass (QA112-3).
	"map.CHART.label": { age: [30], age57: [57] },
	"map.CHART.start": { age: [30], age57: [57] },
	"map.CHART.lines": { rates: [RATES] },
	"map.CHART.tiers.basic": TIER_AMOUNTS,
	"map.CHART.tiers.adequate": TIER_AMOUNTS,
	"map.CHART.tiers.enhanced": TIER_AMOUNTS,
	"map.CHART.age": { age: [45], age57: [57] },
	// Your map's overview (#419, CR419-3): the About line for each status and 0, 1 and 2 children.
	// The status is Salary's label, passed in: its Malay one, as the Malay page passes, so the walk
	// reads the line as /ms shows it.
	"overview.ABOUT.line": Object.fromEntries(
		STATUSES.flatMap((status) =>
			[0, 1, 2].map((children) => [
				`${status}-${children}`,
				[
					{
						age: 30,
						status: salaryMs.STATUS_LABEL[status],
						children,
						year: 2026,
					},
				],
			]),
		),
	),
	"overview.LEFT.ndi": { usual: [428_453], under: [62_720] },
	"overview.TAKE_HOME.from": { usual: [500_000] },
	"overview.TAKE_HOME.fromTotal": { usual: [550_000] },
	"overview.TAKE_HOME.strip": {
		otherPay: [550_000, [{ label: "PCB", amount: 14_715 }], true],
		usual: [
			500_000,
			[
				{ label: "Take-home", amount: 426_820 },
				{ label: "EPF", amount: 55_000 },
				{ label: "SOCSO", amount: 2_475 },
				{ label: "EIS", amount: 990 },
				{ label: "PCB", amount: 14_715 },
			],
		],
	},
	// #420: Safety buffer's months (none, usual, one, past the 12 cells), What you owe's count and
	// Net worth's line without EPF, below zero too.
	"overview.BUFFER.covers": { none: [0], usual: [25], one: [10], many: [153] },
	"overview.BUFFER.cells": { none: [0], usual: [25], full: [120], past: [153] },
	"overview.OWE.from": { one: [1], many: [3] },
	"overview.RETIRE.about": {
		under55: [false, "conventional"],
		from55: [true, "conventional"],
		syariah: [false, "syariah"],
	},
	"overview.RETIRE.assumptions": {
		usual: [
			{
				pay: 500_000,
				otherPay: false,
				rulesYear: 2026,
				rates: { low: 520, high: 690 },
				savings: "conventional",
				dividendYears: { from: 2016, to: 2025 },
				inflation: 177,
				priceYears: { from: 2016, to: 2025 },
			},
		],
		syariah: [
			{
				pay: 170_000,
				otherPay: true,
				rulesYear: 2026,
				rates: { low: 475, high: 640 },
				savings: "syariah",
				dividendYears: { from: 2017, to: 2025 },
				inflation: 177,
				priceYears: { from: 2016, to: 2025 },
			},
		],
	},
	"overview.RETIRE.source": {
		usual: ["EPF", "Retirement Income Adequacy, 2026", "2026-12-03"],
	},
	"overview.RETIRE.curve": { usual: [30, 4_500_000, 28_700_000, 27_000_000] },
	"overview.NET_WORTH.withoutEpf": {
		usual: [13_630_051],
		below: [-8_749_950],
	},
	// #422: Tax relief this year.
	"overview.TAX.refund": { usual: [2026, false], link: [2026, true] },
	"overview.TAX.reliefs": { usual: [2_435_000] },
	"overview.TAX.room": {
		oneRoom: [1, 1],
		oneFull: [0, 1],
		noneRoom: [0, 3],
		allRoom: [3, 3],
		someRoom: [3, 4],
		oneOfMany: [1, 4],
	},
	"overview.TAX.marks": { one: [1, 1], usual: [3, 4], none: [0, 2] },
	"overview.TAX.nothingAdded": { usual: [2026] },
	// #317: the Simulator's settings, result and chart.
	"simulator.SETTINGS.retireHelp": { age: [30] },
	"simulator.SETTINGS.raiseHelp": { wage: [294_000, 2025] },
	"simulator.SETTINGS.inflationHelp": { rate: [177, { from: 2016, to: 2025 }] },
	"simulator.RESULT.at": { age: [60], early: [50] },
	"simulator.RESULT.range": { range: [75_393_732, 106_201_974] },
	"simulator.RESULT.nominal": { amount: [150_000_000, 2056] },
	"simulator.RESULT.nominalBeyond": { year: [2056] },
	"simulator.RESULT.count": {
		one: [1, false],
		many: [3, false],
		withSalary: [2, true],
		salaryOnly: [0, true],
	},
	"simulator.RESULT.yourMap": {
		persaraan: [30_100_000, 35_200_000, false],
		from55: [30_100_000, 35_200_000, true],
	},
	"simulator.RESULT.yourMapNone": { persaraan: [false], from55: [true] },
	// #424: arranging Your map's tiles.
	"arrange.MENU.options": { usual: ["Net worth"] },
	"arrange.SAID.where": { usual: ["Net worth", 2, 3, "small"] },
	"arrange.SAID.picked": { usual: ["Net worth"] },
	"arrange.SAID.dropped": { usual: ["Net worth"] },
	"arrange.SAID.cancelled": { usual: ["Net worth"] },
	"arrange.SAID.hidden": { usual: ["Net worth"] },
	"arrange.SAID.shown": { usual: ["Net worth"] },
	"arrange.SAID.layoutChanged": { usual: ["Net worth"] },
	"arrange.SAID.edge.left": { usual: ["Net worth"] },
	"arrange.SAID.edge.right": { usual: ["Net worth"] },
	"arrange.SAID.edge.up": { usual: ["Net worth"] },
	"arrange.SAID.edge.down": { usual: ["Net worth"] },
	"arrange.SAID.dragging": { usual: ["Net worth"] },
	"arrange.SAID.holding": { usual: ["Net worth"] },
	"arrange.SAID.overHidden": { usual: ["Net worth"] },
	"arrange.SAID.stillHidden": { usual: ["Net worth"] },
	"arrange.SAID.resizing": { usual: ["Net worth"] },
	"arrange.SAID.holdResizing": { usual: ["Net worth"] },
	"arrange.SAID.resized": { usual: ["Net worth"] },
	"arrange.SAID.resizeCancelled": { usual: ["Net worth"] },
	"arrange.SAID.dragStopped": { usual: ["Net worth"] },
	"arrange.SAID.otherTab": { usual: ["Net worth"] },
	"simulator.RESULT.before55": { epf: [67_153_711, 80_115_021] },
	"simulator.RESULT.epfAlone": { range: [74_838_260, 105_557_364] },
	"simulator.RESULT.benchmarkSource": { year: [2026] },
	"simulator.CHART.label": { age: [60] },
	"simulator.CHART.start": { age: [30] },
	"simulator.CHART.end": { age: [60] },
	"simulator.CHART.keyTiers": { year: [2026] },
	"simulator.CHART.tiers.basic": TIER_AMOUNTS,
	"simulator.CHART.tiers.adequate": TIER_AMOUNTS,
	"simulator.CHART.tiers.enhanced": TIER_AMOUNTS,
	"simulator.CHART.tiers.short": TIER_AMOUNTS,
	"simulator.CHART.age": { age: [45] },
	"simulator.CHART.reading": {
		projected: [READING, true],
		now: [READING, false],
		withEpf: [{ ...READING, also: "RM 1,055,574" }, true],
		withEpfNow: [{ ...READING, also: "RM 45,000" }, false],
	},
	"simulator.SOURCES.wages": { year: [2025] },
	// #318: the amount to compare with and what's in it.
	"simulator.RESULT.compare": { amount: [150_000_000] },
	"simulator.RESULT.reached": { age: [52] },
	"simulator.RESULT.notReached": { age: [60] },
	"simulator.RESULT.reachedNow": { age: [60] },
	"simulator.PARTS.tryOtherLabel": { name: ["EPF"] },
	"simulator.PARTS.extraError": { most: [10_000_000], epf: [5_000_000] },
	"simulator.PARTS.include": { name: ["EPF"] },
	"simulator.PARTS.monthly": { amount: [50_000] },
	"simulator.PARTS.extra": { amount: [20_000] },
	"simulator.PARTS.columns.at": { age: [60] },
	"simulator.PARTS.at": {
		amount: [120_000_000],
		less: [0],
		beyond: [100_000_000_000_000],
	},
	"simulator.PARTS.notProjected": { names: ["Apartment"] },
	"simulator.PARTS.record": { basis: ["dividen KWSP dari 2016 hingga 2025"] },
	"simulator.PARTS.own": { rate: [400] },
	"simulator.PARTS.whatIf": { rate: [550] },
	"simulator.PARTS.deposit": { rate: [300] },
	"simulator.PARTS.editLabel": { name: ["EPF"] },
	"simulator.PARTS.rateError": { market: [-5_000, 5_000], scheme: [0, 1_500] },
	"map.CHART.reading": {
		projected: [READING, true],
		now: [READING, false],
	},
	// Every publisher the data files name, from the files (CR112-1).
	"map.WORKING.sources.publisher": Object.fromEntries(
		[...new Set(Object.values(DATA_SOURCES).map((s) => s.publisher))].map(
			(publisher) => [publisher.toLowerCase(), [publisher]],
		),
	),
	"map.WORKING.sources.dividends": {
		conventional: ["conventional", { from: 2016, to: 2025 }],
		syariah: ["syariah", { from: 2017, to: 2025 }],
	},
	"map.WORKING.sources.basicSavings": { year: [2026] },
	"map.WORKING.sources.prices": { years: [{ from: 2016, to: 2025 }] },
	"map.STATES.sixtyOrOver": { from60: [false], from75: [true] },
	// Tax relief's tiles (#325): each relief's figures in both years, and each sub-limit.
	"tax.RELIEFS.voluntaryEpf.hint": {
		epf: [{ year: 2026, cap: 400_000, overflowCap: 300_000 }],
	},
	"tax.RELIEFS.tourismAdmission.hint": {
		y2026: [{ year: 2026, cap: 100_000, overflowCap: 0 }],
	},
	"tax.RELIEFS.alimony.hint": {
		spouse: [{ year: 2025, cap: 400_000, overflowCap: 0 }],
	},
	"tax.KINDS.vaccination.name": { cap: [100_000] },
	"tax.KINDS.dental.name": { cap: [100_000] },
	"tax.KINDS.checkupMentalHealthTests.name": { cap: [100_000] },
	"tax.KINDS.learningDisabilityChild.name": {
		y2025: [600_000],
		y2026: [1_000_000],
	},
	"tax.KINDS.parentsFullCheckupVaccination.name": { cap: [100_000] },
	"tax.KINDS.upskilling.name": { cap: [200_000] },
	"tax.KINDS.postnatalCare.name": { cap: [300_000] },
	"tax.KINDS.breastfeedingEquipment.name": { cap: [100_000] },
	"tax.KINDS.otherCourses.name": { cap: [200_000] },
	"tax.KINDS.sportsShoes.name": { cap: [30_000] },
	"tax.DONATION_CHOICES.approvedBody": { tenth: [10] },
	// The list, the add sheet and Limits used (#327).
	"tax.ENTRIES.heading": Object.fromEntries(YEARS.map((y) => [y, [y]])),
	"tax.ENTRIES.empty": Object.fromEntries(YEARS.map((y) => [y, [y]])),
	"tax.ENTRIES.edit": { named: ["Klinik gigi"] },
	"tax.ENTRIES.full": { max: [50] },
	// Other reliefs, kinds and year changes (#328).
	"tax.ENTRIES.notThisYear": { y2025: [2025] },
	"tax.ENTRIES.notThisYearNote": { y2025: [2025] },
	"tax.SHEET.subLimit": {
		dental: ["Dental", 100_000],
		upskilling: ["Up-skilling courses", 200_000],
	},
	"tax.LIMITS.subReached": { dental: ["Dental", 100_000] },
	"tax.LIMITS.spouseFromSalary": { spouse: [400_000, 400_000] },
	"tax.SHEET.spouseFromSalary": {
		whole: [400_000, 400_000],
		part: [300_000, 400_000],
	},
	"tax.SHEET.fixed": { oku: [700_000] },
	"tax.RESULT.alimonyRebate": { rebate: [40_000, 3_500_000] },
	"tax.SHEET.amount": Object.fromEntries(YEARS.map((y) => [y, [y]])),
	"tax.SHEET.limit": { cap: [250_000] },
	"tax.SHEET.epfLimit": { epf: [400_000, 300_000] },
	"tax.SHEET.epfFromSalary": { epf: [400_000, 400_000] },
	"tax.SHEET.removeConfirm": { named: ["Klinik gigi"] },
	"tax.SHEET.donationLimit": { tenth: [7_200_000, 720_000] },
	"tax.LIMITS.row": { part: [150_000, 250_000] },
	"tax.LIMITS.over": { over: [50_000] },
	"tax.LIMITS.shared": { s49: [700_000] },
	"tax.LIMITS.fromSalary": { epf: [264_000, 400_000] },
	"tax.LIMITS.here": { named: ["Klinik gigi", 30_000] },
	"tax.LIMITS.spilled": { spill: [100_000] },
	"tax.LIMITS.donations": { part: [100_000, 720_000] },
	"tax.LIMITS.donationsNoSalary": { entered: [100_000] },
	"tax.LIMITS.donationsGov": { gov: [50_000] },
	// From Commitments (#330).
	"tax.LIMITS.commitments": { named: ["Taska", 300_000] },
	"tax.SHEET.fromCommitments": {
		named: ["Takaful Ibu", true],
		kind: ["Takaful", false],
	},
	"tax.ZAKAT_ONCE.addedUnder": { y2026: [2026] },
	"tax.FROM_COMMITMENTS.toCheck": { one: [1], three: [3] },
	"tax.FROM_COMMITMENTS.columns.year": { y2026: [2026] },
	"tax.FROM_COMMITMENTS.worked": {
		monthly: [45_000, 1],
		quarterly: [45_000, 3],
		halfYearly: [60_000, 6],
		yearly: [120_000, 12],
	},
	"tax.FROM_COMMITMENTS.change": Object.fromEntries(YEARS.map((y) => [y, [y]])),
	"tax.FROM_COMMITMENTS.changeField": Object.fromEntries(
		YEARS.map((y) => [y, [y]]),
	),
	"tax.FROM_COMMITMENTS.changeDone": {
		monthly: [45_000, 1],
		quarterly: [45_000, 3],
		halfYearly: [60_000, 6],
		yearly: [120_000, 12],
	},
	"tax.FROM_COMMITMENTS.changeDoneSalary": {
		month: [13_075, 2026, 1],
		yearly: [156_900, 2026, 12],
	},
	"tax.FROM_COMMITMENTS.zero": { y2025: [2025] },
	"tax.FROM_COMMITMENTS.today": { y2025: [2025] },
	"tax.FROM_COMMITMENTS.notThisYear": { y2025: [2025] },
	"tax.FROM_COMMITMENTS.donation": {
		named: ["Derma", "LHDN"],
	},
	// From What you own (#439).
	"tax.LIMITS.whatYouOwn": { named: ["PRS", 300_000] },
	"tax.FROM_WHAT_YOU_OWN.yearFigure": { year: [250_000, 2026] },
	"tax.FROM_WHAT_YOU_OWN.sspnNet": { net: [300_000, 50_000] },
	// A first home's loan interest (#331).
	"tax.LIMITS.commitmentsEstimate": { named: ["Rumah Kajang", 700_000] },
	"tax.FROM_COMMITMENTS.house.yes": { from: ["1.1.2025"] },
	"tax.FROM_COMMITMENTS.house.before": { from: ["1.1.2025"] },
	"tax.FROM_COMMITMENTS.house.price.low": { cap: [700_000] },
	"tax.FROM_COMMITMENTS.house.price.mid": { cap: [500_000] },
	"tax.FROM_COMMITMENTS.house.interestField": Object.fromEntries(
		YEARS.map((y) => [y, [y]]),
	),
	"tax.FROM_COMMITMENTS.house.estimate": { y2026: [1_379_128, 2026] },
	"tax.FROM_COMMITMENTS.house.neededEarlier": { y2025: [2025, 2026] },
	"tax.FROM_COMMITMENTS.house.noEstimate": {
		short: [200_000, 12, 42_000_000],
		even: [100_000, 1, 100_000],
	},
	"tax.FROM_COMMITMENTS.house.figureEstimate": { amount: [1_379_128] },
};

const isElement = (value: object) => "$$typeof" in value;
/**
 * A note's id (`notes`), a relief's (`pcbText`), or a walkthrough step's (#371): a key the screen
 * reads, not words.
 */
export const isId = (path: string) =>
	/^salary\.notes\(.*\.id$/.test(path) ||
	/^guides\.RELIEFS\.walk\.steps\[\d+\]\.(?:id|sums\[\d+\]\.value)$/.test(
		path,
	) ||
	/^education\.pcbText\(.*\)\.reliefs\[\d+\]\.id$/.test(path);

/** Every string in a module, by its path: in objects and arrays, and in what functions return. */
export function strings(module: object, root: string): Map<string, string> {
	const out = new Map<string, string>();
	const walk = (value: unknown, path: string, samplePath: string) => {
		if (typeof value === "string") out.set(path, value);
		else if (typeof value === "function") {
			const samples = SAMPLES[samplePath];
			if (!samples) throw new Error(`No samples for ${samplePath}`);
			for (const [label, args] of Object.entries(samples))
				walk(value(...args), `${path}(${label})`, `${samplePath}()`);
		} else if (Array.isArray(value))
			value.forEach((v, i) => {
				walk(v, `${path}[${i}]`, samplePath);
			});
		else if (value !== null && typeof value === "object" && !isElement(value))
			for (const [key, inner] of Object.entries(value))
				walk(inner, `${path}.${key}`, `${samplePath}.${key}`);
	};
	walk(module, root, root);
	return out;
}

export const pairs = Object.entries(MODULES).map(
	([name, [en, ms]]) => [name, strings(en, name), strings(ms, name)] as const,
);

/**
 * The figures in a string, in order of size: "11%", "RM 4,305.35" as "4,305.35", "2026". Malay
 * writes numbers as English does (brand.md, "Money and numbers": ms-MY's Intl formats match), so
 * no format is converted; a Malay string has its English one's figures, perhaps in another order.
 */
export const figures = (text: string) =>
	(text.match(/\d+(?:[.,]\d+)*%?/g) ?? []).sort();

/**
 * The paths whose Malay string has other figures than its English one (QA111-2). For the paths in
 * `once`, a figure the English repeats may be said once in Malay ("pada umur itu"), so only which
 * figures are there counts.
 */
export function figuresDiffer(
	en: Map<string, string>,
	ms: Map<string, string>,
	once: ReadonlySet<string> = new Set(),
): string[] {
	const said = (path: string, text: string) => {
		const found = figures(text);
		return (once.has(path) ? [...new Set(found)] : found).join(" ");
	};
	return [...en]
		.filter(
			([path, text]) => said(path, text) !== said(path, ms.get(path) ?? ""),
		)
		.map(([path]) => path);
}

/**
 * English function words, whole words, case ignored: none is a Malay word, so one in a Malay
 * string is English left in a sentence, even where a date or figure in it is Malay (QA111-3).
 * "a" and "by" are left out: Malay writes "Bahagian A", and "CC BY 4.0" is a licence's name.
 */
const ENGLISH_FUNCTION_WORDS =
	/\b(?:the|and|of|you|your|until|with|from|is|are|for|to|in|on|or|at|an|this|that|it|be|not|can|if|will|would|was|has|have)\b/giu;

/**
 * LHDN's forms named by their letters, as LHDN names them in Malay too: "Borang BE" isn't the
 * English "be" ("Memahami pelepasan cukai", #334). Only after "Borang", in capitals.
 */
const LHDN_FORM_NAMES = /\bBorang BE\b/gu;

/** The English function words in a Malay string, lower case. */
export const englishFunctionWords = (text: string) =>
	[
		...text.replace(LHDN_FORM_NAMES, "Borang").matchAll(ENGLISH_FUNCTION_WORDS),
	].map(([word]) => word.toLowerCase());
