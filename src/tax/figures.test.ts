// The Tax relief page's figures for a year (#422): what the page and Your map's tile both call.
// `withRoom` is the tile's count; `yearFigures` is the page's working, moved here unchanged.

import { describe, expect, it } from "vitest";
import { DEFAULT_OPTIONS } from "#/breakdown";
import type { ValueItem } from "#/what-you-own/index";
import type { LimitUsed } from "./calculate";
import { fromSalary, limitsUsed, workOut } from "./calculate";
import { withRoom, yearFigures } from "./figures";
import { ownRows, ownSources } from "./own";
import {
	emptyRecord,
	type PaidEntry,
	type TaxRecord,
	type YearEntry,
	type ZakatEntry,
} from "./storage";

const SALARY = {
	details: {
		salary: 500_000,
		otherPay: [],
		age: 30,
		status: "single" as const,
		children: 0,
	},
	options: DEFAULT_OPTIONS,
};
const entry = (
	id: number,
	relief: PaidEntry["relief"],
	amount: number,
): PaidEntry => ({ id, relief, amount, name: "" });
const record = (entries: YearEntry[], year = 2026): TaxRecord => ({
	...emptyRecord(),
	years: { [year]: { entries } },
});
const limit = (part: Partial<LimitUsed>): LimitUsed => ({
	relief: "lifestyle",
	cap: 250_000,
	used: 0,
	over: 0,
	fromSalary: 0,
	fromSalaryOf: null,
	entries: [],
	spilled: 0,
	sharedCap: null,
	subLimits: [],
	fixed: false,
	notApplied: false,
	...part,
});

describe("withRoom: the relief types in Limits used still below their limit (decision #401)", () => {
	it("counts a limit used below its cap, by one sen too", () => {
		expect(withRoom([limit({ used: 249_999 })])).toHaveLength(1);
		expect(withRoom([limit({ used: 0 })])).toHaveLength(1);
	});

	it("leaves out a limit reached, and one above it (counted up to the cap)", () => {
		expect(withRoom([limit({ used: 250_000 })])).toHaveLength(0);
		expect(withRoom([limit({ used: 250_000, over: 50_000 })])).toHaveLength(0);
	});

	it("leaves out a yes-or-no relief: a fixed amount, no limit to fill, even when it counts nothing", () => {
		expect(
			withRoom([
				limit({
					relief: "disabledSelf",
					cap: 700_000,
					used: 700_000,
					fixed: true,
				}),
				limit({
					relief: "disabledSpouse",
					cap: 600_000,
					used: 0,
					fixed: true,
					notApplied: true,
				}),
			]),
		).toHaveLength(0);
	});

	it("keeps Limits used's order and rows", () => {
		const rows = [
			limit({ relief: "medical", cap: 1_000_000, used: 300_000 }),
			limit({ relief: "lifestyle", used: 250_000 }),
			limit({ relief: "sports", cap: 100_000, used: 50_000 }),
		];
		expect(withRoom(rows).map(({ relief }) => relief)).toEqual([
			"medical",
			"sports",
		]);
	});

	it("EPF's shared row counts what Salary's EPF uses: room only below the cap", () => {
		const rows = limitsUsed(2026, [entry(1, "voluntaryEpf", 10_000)], 390_000);
		expect(rows).toHaveLength(1);
		expect(rows[0].used).toBe(400_000);
		expect(withRoom(rows)).toHaveLength(0);
		expect(
			withRoom(limitsUsed(2026, [entry(1, "voluntaryEpf", 10_000)], 300_000)),
		).toHaveLength(1);
	});
});

describe("yearFigures: the page's figures for a year", () => {
	it("counts What you own's figure for the year and sets aside an entry for the same relief (#439)", () => {
		const entries = [entry(1, "prsDeferredAnnuity", 100_000)];
		const prs: ValueItem = {
			id: 4,
			kind: "prs",
			name: "",
			asAt: "2026-12",
			value: 800_000,
			paidThisYear: { year: 2026, amount: 150_000 },
		};
		const got = yearFigures({
			year: 2026,
			record: record(entries),
			lineRecord: record(entries),
			lines: [],
			salary: SALARY,
			salaryPaid: null,
			earlier: false,
			ownItems: [prs],
			ownChild: undefined,
		});
		const from = fromSalary(SALARY.details, SALARY.options, 2026);
		// The typed RM 1,000 stays listed but isn't counted: What you own's RM 1,500 is.
		expect(got.setAside).toEqual(["prsDeferredAnnuity"]);
		expect(got.figures).toEqual(
			workOut(from, ownSources(ownRows([prs], 2026, undefined)), {}),
		);
	});

	it("with a salary: workOut on the year's entries, and its limits and donations", () => {
		const entries = [
			entry(1, "lifestyle", 250_000),
			entry(2, "medical", 300_000),
		];
		const got = yearFigures({
			year: 2026,
			record: record(entries),
			lineRecord: record(entries),
			lines: [],
			salary: SALARY,
			salaryPaid: null,
			earlier: false,
			ownItems: [],
			ownChild: undefined,
		});
		const from = fromSalary(SALARY.details, SALARY.options, 2026);
		const expected = workOut(from, entries, {});
		expect(got.figures).toEqual(expected);
		expect(got.limits).toBe(got.figures?.limits);
		expect(got.donations).toBe(got.figures?.donations);
		expect(got.entries).toEqual(entries);
	});

	it("without a salary: no figures, and the limits with no EPF from a salary", () => {
		const entries = [entry(1, "voluntaryEpf", 10_000)];
		const got = yearFigures({
			year: 2026,
			record: record(entries),
			lineRecord: record(entries),
			lines: [],
			salary: null,
			salaryPaid: null,
			earlier: false,
			ownItems: [],
			ownChild: undefined,
		});
		expect(got.figures).toBeNull();
		expect(got.from).toBeNull();
		expect(got.limits).toEqual(limitsUsed(2026, entries, 0));
		expect(got.donations.approved).toBe(0);
	});

	it("only the year's own entries: another year's don't count", () => {
		const got = yearFigures({
			year: 2026,
			record: record([entry(1, "lifestyle", 250_000)], 2025),
			lineRecord: emptyRecord(),
			lines: [],
			salary: SALARY,
			salaryPaid: null,
			earlier: false,
			ownItems: [],
			ownChild: undefined,
		});
		expect(got.entries).toEqual([]);
		expect(got.limits).toEqual([]);
	});

	it("reads the answers about lines from the line record (a link's, #332), the entries from the record", () => {
		const lines = [
			{
				id: 3,
				kind: "insurance" as const,
				name: "",
				amount: 25_000,
				enteredIn: "2026-01",
			},
		];
		const answered: TaxRecord = {
			...emptyRecord(),
			lines: [{ line: 3, kind: "insurance", countsAs: "lifeInsurance" }],
		};
		const got = yearFigures({
			year: 2026,
			record: emptyRecord(),
			lineRecord: answered,
			lines,
			salary: SALARY,
			salaryPaid: null,
			earlier: false,
			ownItems: [],
			ownChild: undefined,
		});
		expect(got.limits.map(({ relief, used }) => [relief, used])).toEqual([
			["lifeInsurance", 300_000],
		]);
		const none = yearFigures({
			year: 2026,
			record: answered,
			lineRecord: emptyRecord(),
			lines,
			salary: SALARY,
			salaryPaid: null,
			earlier: false,
			ownItems: [],
			ownChild: undefined,
		});
		expect(none.limits).toEqual([]);
	});
});

describe("zakat paid once (#656)", () => {
	const once = (
		id: number,
		zakatKind: ZakatEntry["zakatKind"],
		amount: number,
		zakatPaid?: ZakatEntry["zakatPaid"],
	): ZakatEntry => ({
		id,
		relief: "zakat",
		name: "",
		amount,
		zakatKind,
		...(zakatPaid && { zakatPaid }),
	});
	const figures = (entries: YearEntry[], salary: typeof SALARY | null) =>
		yearFigures({
			year: 2026,
			record: record(entries),
			lineRecord: record(entries),
			lines: [],
			salary,
			salaryPaid: null,
			earlier: false,
			ownItems: [],
			ownChild: undefined,
		});
	const ZAKATS = [
		once(1, "fitrah", 1_400),
		once(2, "fitrah", 1_400),
		once(3, "asnb", 3_001),
		once(4, "savings", 20_000, "self"),
		once(5, "epfWithdrawal", 100_000, "payroll"),
		once(6, "arrears", 5_000),
	];

	it("counts whole in the year by how it's paid: fitrah, twice too, and ASNB's always by the person; through the employer over 12 months", () => {
		const { zakat } = figures(ZAKATS, SALARY);
		expect(zakat).toMatchObject({
			year: 130_801,
			self: 25_801,
			payroll: 100_000,
			unanswered: 5_000,
		});
		// RM1,000 over 12 months: RM83.33, and RM83.37 in December.
		expect(zakat?.payrollByMonth).toEqual([...Array(11).fill(8_333), 8_337]);
	});

	it("never reaches a relief's sum or limit, and counts nothing without a salary", () => {
		const medical = entry(7, "medical", 50_000);
		const withZakat = figures([...ZAKATS, medical], SALARY);
		const without = figures([medical], SALARY);
		expect(withZakat.counting).toEqual([medical]);
		expect(withZakat.limits).toEqual(without.limits);
		expect(withZakat.figures?.counted).toEqual(without.figures?.counted);
		expect(figures(ZAKATS, null).zakat).toBeNull();
	});
});

describe("Salary's zakat paid once a year (#657)", () => {
	it("counts Salary's own yearly figure, not 12 of its month's share", () => {
		// RM5,100 a month: RM61,200 less EPF RM6,732 and PPZ's RM12,000 is RM42,468, and 2.5% of it
		// RM1,061.70; a month RM88.48, which 12 times over is RM1,061.76.
		const year = (
			salaryPaid: Parameters<typeof yearFigures>[0]["salaryPaid"],
		) =>
			yearFigures({
				year: 2026,
				record: emptyRecord(),
				lineRecord: emptyRecord(),
				lines: [],
				salary: {
					details: { ...SALARY.details, salary: 510_000 },
					options: { ...SALARY.options, zakat: true },
				},
				salaryPaid,
				earlier: false,
				ownItems: [],
				ownChild: undefined,
			}).zakat?.self;
		expect(year("self")).toBe(106_176);
		expect(year({ paid: "self", often: "yearly" })).toBe(106_170);
	});
});
