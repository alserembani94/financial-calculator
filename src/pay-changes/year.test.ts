// A year where pay changes (#576). PCB against LHDN's own results is in tests/lhdn-calculator.test.ts;
// the figures here are the spec's (#575) or worked out by hand from docs/research.

import { describe, expect, it } from "vitest";
import type { Details, OtherPay, Sen } from "#/breakdown";
import { rm } from "#/breakdown/money";
import type {
	EarlierSalary,
	LaterSalary,
	OneMonthPay,
	PartYearAllowance,
	PayChanges,
	UnpaidMonths,
} from "./changes";
import { type Allowance, NO_CHANGES, TODAY } from "./changes";
import {
	limitsPassed,
	type Payslip,
	paidRuns,
	runsOf,
	stretches,
	totals,
	workOutYear,
} from "./year";

const details = (salary: number, more: Partial<Details> = {}): Details => ({
	salary: rm(salary),
	otherPay: [],
	age: 30,
	status: "single",
	children: 0,
	...more,
});
const year = (who: Details, changes: Partial<PayChanges> = {}) =>
	workOutYear(who, { ...NO_CHANGES, ...changes }, { year: 2026, skbbk: true });

const job = { moved: false, keeps: [], extra: null };
const past = (
	id: number,
	pay: number,
	until: number,
	more: Partial<EarlierSalary> = {},
): EarlierSalary => ({ id, pay: rm(pay), until, ...job, ...more });
const later = (
	id: number,
	pay: number,
	from: number,
	more: Partial<LaterSalary> = {},
): LaterSalary => ({ id, pay: rm(pay), from, ...job, ...more });
const allowance = (
	id: number,
	amount: number,
	kind: "allowance" | "travel" | "childcare" = "allowance",
): Allowance => ({
	id,
	kind,
	amount: rm(amount),
	epf: kind === "allowance",
	taxed: kind === "allowance",
});
const usual = (
	id: number,
	kind: "overtime" | "commission",
	amount: number,
): OtherPay => ({ id, kind, amount: rm(amount) });
const part = (
	id: number,
	item: Allowance,
	from: number,
	to: number,
): PartYearAllowance => ({ id, item, from, to });
const none = (id: number, from: number, to: number): UnpaidMonths => ({
	id,
	from,
	to,
});
const once = (
	id: number,
	kind: OneMonthPay["kind"],
	amount: number,
	month: number,
): OneMonthPay => ({ id, kind, amount: rm(amount), month });

const each = (months: readonly Payslip[] | undefined, key: keyof Payslip) =>
	months?.map((month) => month[key]);
/** The same figure in months in a row: [figure in ringgit, months]. */
const runs = (...parts: [number, number][]): Sen[] =>
	parts.flatMap(([amount, months]) => Array<Sen>(months).fill(rm(amount)));

describe("the year adds up", () => {
	it("the spec's example: a raise in July, an allowance from September and a bonus in December", () => {
		const { unchanged, steps, months } = year(
			details(6000, { otherPay: [allowance(1, 300)] }),
			{
				past: [past(1, 5000, 6)],
				starts: { 1: 9 },
				once: [once(2, "bonus", 6000, 12)],
			},
		);
		expect(totals(unchanged).takeHome).toBe(rm(51_218.4));
		expect(
			steps.map(({ change, adds }) => [change.type, adds.takeHome]),
		).toEqual([
			["salary", rm(4743)],
			["allowance", rm(936)],
			["one-month", rm(4680)],
		]);
		expect(totals(months).takeHome).toBe(rm(61_577.4));
	});

	it("each step comes in date order, and they sum to the year whatever changed", () => {
		const { unchanged, steps, months } = year(
			details(5500, {
				otherPay: [allowance(1, 500), usual(2, "overtime", 300)],
			}),
			{
				// Entered out of order, and one-off pay in the same month as a new salary.
				later: [later(4, 7000, 10, { moved: true, keeps: [1] })],
				past: [past(3, 4800, 5, { moved: true }), past(2, 5000, 3)],
				parts: [
					part(5, allowance(5, 200), 1, 4),
					part(6, allowance(6, 700, "travel"), 6, 12),
				],
				once: [
					once(8, "bonus", 5500, 10),
					once(7, "overtime", 0, 6),
					once(9, "commission", 800, 2),
				],
				starts: { 1: 7 },
			},
		);
		expect(
			steps.map(({ change }) => [change.month, change.type, change.id]),
		).toEqual([
			[2, "one-month", 9],
			[4, "salary", 3],
			[5, "allowance-stops", 5],
			[6, "salary", 0],
			[6, "allowance", 6],
			[6, "one-month", 7],
			[7, "allowance", 1],
			[10, "salary", 4],
			[10, "one-month", 8],
		]);
		const start = totals(unchanged);
		const end = totals(months);
		for (const key of [
			"pay",
			"epf",
			"socso",
			"eis",
			"pcb",
			"takeHome",
		] as const)
			expect(steps.reduce((sum, { adds }) => sum + adds[key], start[key])).toBe(
				end[key],
			);
	});

	// PCB is the month's own deduction. Salary shows the average month, which differs when a month
	// comes to under RM10 (#443).
	it("with no changes, each month is Salary's", () => {
		const { months, unchanged, steps, withoutTp3 } = year(details(5000));
		// Salary's RM5,000 example: EPF 550.00, SOCSO with LINDUNG 24 Jam, EIS and PCB 110.00.
		expect(each(months, "takeHome")).toEqual(runs([4268.2, 12]));
		expect(each(months, "pcb")).toEqual(runs([110, 12]));
		expect(unchanged).toEqual(months);
		expect([steps, withoutTp3]).toEqual([[], null]);
	});
});

describe("months without pay", () => {
	it("have nothing in them, and PCB after them expects the new pay to the end of the year", () => {
		const { months } = year(details(6000), {
			past: [past(1, 5000, 4)],
			unpaid: [none(2, 5, 6)],
		});
		for (const key of [
			"pay",
			"epf",
			"socso",
			"eis",
			"pcb",
			"takeHome",
		] as const)
			expect([months[4][key], months[5][key]]).toEqual([0, 0]);
		// Four months at 5,000 and six at 6,000 less 4,000 and 9,000 of relief: 43,000 taxed,
		// 600 + 8,000 × 6% = 1,080. Less 440 already deducted, over 6 months, up to 5 sen.
		expect(months[6].pcb).toBe(rm(106.7));
	});

	it("a year that starts without pay is compared with its first pay", () => {
		const { months, unchanged, steps, withoutTp3 } = year(
			details(6000, { otherPay: [allowance(1, 300)] }),
			{
				past: [past(2, 5000, 8)],
				unpaid: [none(1, 1, 2), none(3, 3, 3)],
				// It starts with the first pay, so it's in it.
				starts: { 1: 4 },
				// This one ends before there's any pay.
				parts: [{ id: 4, item: allowance(4, 100), from: 1, to: 2 }],
			},
		);
		expect(each(unchanged, "pay")).toEqual(runs([5300, 12]));
		expect(each(months, "pay")).toEqual(runs([0, 3], [5300, 5], [6300, 4]));
		expect(steps.map(({ change, adds }) => [change.month, adds.pay])).toEqual([
			[1, rm(-10_600)],
			[3, rm(-5300)],
			[9, rm(4000)],
		]);
		expect(withoutTp3).toBeNull();
	});

	it("move a change that starts in them to the first pay after them (#593)", () => {
		const item = allowance(4, 100);
		const { months, steps } = year(
			details(6000, { otherPay: [allowance(1, 300)] }),
			{
				unpaid: [none(2, 4, 6), none(3, 11, 12)],
				starts: { 1: 5 },
				parts: [
					{ id: 4, item, from: 6, to: 8 },
					// Stops in them, and one that's never paid.
					{ id: 5, item, from: 1, to: 4 },
					{ id: 6, item, from: 5, to: 6 },
					{ id: 7, item, from: 1, to: 11 },
				],
			},
		);
		expect(each(months, "pay")).toEqual(
			runs([6200, 3], [0, 3], [6500, 2], [6400, 2], [0, 2]),
		);
		expect(
			steps.map(({ change }) => [change.type, change.id, change.month]),
		).toEqual([
			["unpaid", 2, 4],
			["allowance", 1, 7],
			["allowance", 4, 7],
			["allowance-stops", 5, 7],
			["unpaid", 3, 11],
		]);
	});

	it("are one change wherever they are, for the months they take away (#593)", () => {
		const bonus = once(2, "bonus", 1000, 5);
		const { months, steps } = year(
			details(6000, { otherPay: [allowance(1, 300)] }),
			{ unpaid: [none(1, 5, 6), none(3, 10, 12)], once: [bonus] },
		);
		expect(each(months, "pay")).toEqual(
			runs([6300, 4], [0, 2], [6300, 3], [0, 3]),
		);
		expect(steps.map(({ change, adds }) => [change, adds.pay])).toEqual([
			[{ type: "unpaid", id: 1, month: 5, to: 6 }, rm(-12_600)],
			// A bonus in them isn't counted, and has no line.
			[{ type: "unpaid", id: 3, month: 10, to: 12 }, rm(-18_900)],
		]);
	});

	it("leave out a salary with none of its months paid, but not a move to it (#593)", () => {
		const { steps, withoutTp3 } = year(details(6000), {
			past: [past(1, 5000, 4, { moved: true }), past(2, 4000, 6)],
			unpaid: [none(3, 5, 6)],
		});
		expect(steps.map(({ change }) => change)).toEqual([
			{ type: "unpaid", id: 3, month: 5, to: 6 },
			expect.objectContaining({
				type: "salary",
				month: 7,
				before: rm(5000),
				newEmployer: true,
			}),
		]);
		expect(withoutTp3?.from).toBe(7);
	});

	it("before the same salary again are pay starting, not a change of salary (#593)", () => {
		const { steps } = year(details(6000), {
			later: [later(1, 0, 6), later(2, 6000, 10)],
			unpaid: [none(1, 6, 9)],
		});
		expect(steps.map(({ change }) => change.type)).toEqual(["unpaid"]);
	});

	it("can be the whole year once a salary is removed (#593)", () => {
		const { months, unchanged } = year(details(6000), {
			past: [past(1, 0, 6)],
			unpaid: [none(2, 7, 12), none(1, 1, 6)],
		});
		expect(each(months, "takeHome")).toEqual(runs([0, 12]));
		expect(each(unchanged, "pay")).toEqual(runs([6000, 12]));
	});

	it("of one salary, in two stretches, each take away their own (#596)", () => {
		const { steps } = year(details(0), {
			past: [past(1, 5000, 6)],
			unpaid: [none(TODAY, 7, 7), none(2, 8, 9), none(TODAY, 10, 12)],
		});
		expect(steps.map(({ adds }) => adds.pay)).toEqual([
			rm(-5000),
			rm(-10_000),
			rm(-15_000),
		]);
	});

	it("change nothing in a year with no pay on Salary either (#596)", () => {
		const { months, unchanged, steps } = year(details(0), {
			unpaid: [none(TODAY, 1, 12)],
		});
		expect(steps).toEqual([]);
		expect(totals([...months, ...unchanged])).toMatchObject({
			pay: 0,
			takeHome: 0,
		});
	});

	it("cut the salaries around them into runs, each with its own months (#593)", () => {
		const changes = {
			...NO_CHANGES,
			past: [past(1, 5000, 4, { moved: true })],
			unpaid: [none(2, 5, 6), none(3, 9, 9)],
		};
		const cut = paidRuns(stretches(details(6000), changes), changes);
		expect(cut.map(({ id, from, to, moved }) => [id, from, to, moved])).toEqual(
			[
				[1, 1, 4, false],
				[2, 5, 6, false],
				[TODAY, 7, 8, true],
				[3, 9, 9, false],
				[TODAY, 10, 12, false],
			],
		);
		expect(cut[1].pay).toBe(0);
		// An allowance isn't paid in them, so its months are cut there too.
		const paying = stretches(details(6000, { otherPay: [allowance(1, 300)] }), {
			...NO_CHANGES,
			unpaid: changes.unpaid,
		});
		expect(runsOf(1, paidRuns(paying, changes))).toEqual([
			[1, 4],
			[7, 8],
			[10, 12],
		]);
		// The move belongs to the next salary when the one moved to is never paid.
		const never = {
			...changes,
			past: [past(1, 5000, 4, { moved: true }), past(4, 4000, 6)],
		};
		expect(
			paidRuns(stretches(details(6000), never), never)
				.filter(({ moved }) => moved)
				.map(({ id, from }) => [id, from]),
		).toEqual([[TODAY, 7]]);
	});
});

describe("a salary below the minimum wage (#596)", () => {
	it("has its deductions on the pay itself, beside one above it", () => {
		const { months } = year(details(6000), { past: [past(1, 1000, 6)] });
		// 11% of RM1,000, not of RM1,700; SOCSO with LINDUNG 24 Jam and EIS are the bands' for RM1,000.
		expect(months[0]).toMatchObject({ pay: rm(1000), epf: rm(110), pcb: 0 });
		expect(months[0].employerEpf).toBe(rm(130));
		expect(months[6].epf).toBe(rm(660));
	});
});

describe("a new employer", () => {
	it("starts from zero without Form TP3, and the months before it stay as they were", () => {
		const { months, withoutTp3, tax } = year(details(5000), {
			later: [later(1, 6500, 7, { moved: true })],
		});
		expect(withoutTp3?.from).toBe(7);
		expect(each(withoutTp3?.months, "pcb")).toEqual(runs([110, 6], [0, 6]));
		// 69,000 less 13,000: 1,500 on the first 50,000, then 6,000 × 11%.
		expect(tax).toBe(rm(2160));
		expect(totals(months).pcb).toBe(tax);
		expect(tax - totals(withoutTp3?.months ?? []).pcb).toBe(rm(1500));
	});

	it("after months without pay, starts from its first pay", () => {
		const { withoutTp3, steps } = year(details(6000), {
			past: [past(1, 5000, 4, { moved: true })],
			unpaid: [none(2, 5, 6)],
		});
		expect(withoutTp3?.from).toBe(7);
		expect(steps.map(({ change }) => change.month)).toEqual([5, 7]);
	});

	it("with no pay before it has nothing for Form TP3 to carry", () => {
		const { withoutTp3 } = year(details(6000), {
			past: [past(1, 5000, 3, { moved: true })],
			unpaid: [none(2, 1, 3)],
		});
		expect(withoutTp3).toBeNull();
	});

	it("a move from an earlier salary straight to a later one is still a move", () => {
		const { withoutTp3, steps } = year(details(5000), {
			past: [past(1, 4000, 6, { moved: true })],
			later: [later(2, 6000, 7)],
		});
		expect(steps.map(({ change }) => change)).toMatchObject([
			{ before: rm(4000), after: rm(6000), newEmployer: true },
		]);
		expect(withoutTp3?.from).toBe(7);
	});

	it("a pay change after it isn't another move", () => {
		const { withoutTp3 } = year(details(6000), {
			past: [past(1, 5000, 3, { moved: true })],
			later: [later(2, 7000, 10)],
		});
		expect(withoutTp3?.from).toBe(4);
	});

	it("only the latest one counts when there were two", () => {
		const { withoutTp3 } = year(details(6000), {
			past: [past(1, 5000, 3, { moved: true })],
			later: [later(2, 7000, 10, { moved: true })],
		});
		expect(withoutTp3?.from).toBe(10);
	});

	it("pays only the allowances said to be there, with usual overtime and one other amount", () => {
		const otherPay = [
			allowance(1, 300),
			allowance(2, 100),
			usual(3, "overtime", 200),
		];
		const { months } = year(details(5000, { otherPay }), {
			past: [
				past(1, 3000, 2),
				past(2, 4000, 4, { moved: true, keeps: [1], extra: rm(50) }),
			],
			later: [later(3, 6000, 9, { moved: true }), later(4, 6500, 11)],
		});
		expect(each(months, "pay")).toEqual(
			runs(
				[3000 + 300 + 200 + 50, 2], // the same employer as the salary after it
				[4000 + 300 + 200 + 50, 2],
				[5000 + 300 + 100 + 200, 4],
				[6000 + 200, 2],
				[6500 + 200, 2],
			),
		);
		// EPF counts the other amount, and never overtime.
		expect(months[2].epfPay).toBe(rm(4350));
	});
});

describe("pay in one month", () => {
	it("a bonus counts for EPF and tax, never for SOCSO and EIS", () => {
		const { months } = year(details(4000), {
			once: [once(1, "bonus", 4000, 6)],
		});
		const [may, june] = [months[4], months[5]];
		expect([june.pay, june.taxed, june.epfPay]).toEqual(runs([8000, 3]));
		expect([june.epf, june.employerEpf]).toEqual([rm(880), rm(1040)]);
		expect([june.socso, june.eis]).toEqual([may.socso, may.eis]);
	});

	it("a bonus that adds under RM10 of PCB adds none", () => {
		const { months } = year(details(5000), {
			once: [once(1, "bonus", 100, 6)],
		});
		expect(months[5].pcb).toBe(rm(110));
	});

	it("a bonus uses up EPF relief, so the year's PCB still comes to its tax", () => {
		const { months, tax } = year(details(5000), {
			once: [once(1, "bonus", 9000, 1)],
		});
		// 69,000 less 13,000: 1,500 on the first 50,000, then 6,000 × 11%.
		expect([totals(months).pcb, tax]).toEqual([rm(2160), rm(2160)]);
	});

	it("overtime and commission replace the usual amount, and RM0.00 takes it out", () => {
		const otherPay = [usual(1, "overtime", 300), usual(2, "commission", 400)];
		const { months, steps } = year(details(5000, { otherPay }), {
			once: [
				once(3, "overtime", 900, 2),
				once(4, "commission", 0, 3),
				once(5, "overtime", 0, 3),
			],
		});
		expect(each(months.slice(0, 4), "pay")).toEqual(
			[5700, 6300, 5000, 5700].map(rm),
		);
		expect(steps[0].change).toMatchObject({
			amount: rm(900),
			usual: rm(300),
		});
	});
});

describe("an allowance for part of the year", () => {
	it("one from January would have gone on if nothing had changed", () => {
		const { months, unchanged } = year(details(5000), {
			parts: [part(1, allowance(1, 300), 1, 4)],
		});
		expect(each(unchanged, "pay")).toEqual(runs([5300, 12]));
		expect(each(months, "pay")).toEqual(runs([5300, 4], [5000, 8]));
	});
});

it("a month whose PCB comes to under RM10 has none, and a later one takes it in", () => {
	// 44,400 less 13,000 is 31,400: 150 + 11,400 × 3%, less the RM400 rebate, is 92 for the year.
	// Over 12, 11 and 10 months that's under RM10; over 9 it's 10.22, up to 10.25.
	const { months } = year(details(3700));
	expect(each(months.slice(0, 4), "pcb")).toEqual(runs([0, 3], [10.25, 1]));
});

it("leaves LINDUNG 24 Jam out when Salary does", () => {
	const socso = (skbbk: boolean) =>
		workOutYear(details(5000), NO_CHANGES, { year: 2026, skbbk }).months[0]
			.socso;
	// The RM4,900 to RM5,000 row of 2026's table, with and without it (docs/research/socso.md).
	expect([socso(true), socso(false)]).toEqual([rm(61.9), rm(24.75)]);
});

describe("the yearly tax-free limits", () => {
	const taxedFrom = (item: Allowance, from: number, to: number) =>
		year(details(5000), { parts: [part(1, item, from, to)] })
			.months.slice(from - 1, to)
			.map((month) => month.taxed - rm(5000));

	it("travel: RM6,000 in the year is tax-free however few months it was paid in", () => {
		expect(taxedFrom(allowance(1, 1500, "travel"), 1, 4)).toEqual(runs([0, 4]));
		expect(taxedFrom(allowance(1, 1600, "travel"), 1, 4)).toEqual(
			runs([100, 4]),
		);
	});

	it("childcare: RM3,000, and what's above it is shared to the sen", () => {
		expect(taxedFrom(allowance(1, 750, "childcare"), 9, 12)).toEqual(
			runs([0, 4]),
		);
		const shares = taxedFrom(allowance(1, 571.43, "childcare"), 6, 12);
		// 7 × 571.43 = 4,000.01, so 1,000.01 is taxed.
		expect(shares.reduce((a, b) => a + b)).toBe(rm(1000.01));
		expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1);
	});

	it("an allowance on Salary and one for part of the year share a limit", () => {
		const { months } = year(
			details(5000, { otherPay: [allowance(1, 400, "travel")] }),
			{ parts: [part(2, allowance(2, 900, "travel"), 11, 12)] },
		);
		// 4,800 + 1,800 = 6,600: 600 is taxed, shared by what each month paid.
		expect(totals(months).taxed).toBe(rm(60_600));
	});

	it("an allowance that's the same all year is taxed as Salary has it", () => {
		const { months } = year(
			details(5000, { otherPay: [allowance(1, 700, "travel")] }),
		);
		expect(each(months, "taxed")).toEqual(runs([5200, 12]));
	});
});

describe("age", () => {
	it("from 60 no EPF or EIS is taken, and from 75 the employer pays no EPF either", () => {
		const at = (age: number) =>
			year(details(5000, { age }), { later: [later(1, 6000, 7)] }).months[6];
		expect([at(60).epf, at(60).eis, at(60).employerEpf]).toEqual([
			0,
			0,
			rm(240),
		]);
		expect([at(75).epf, at(75).employerEpf]).toEqual([0, 0]);
	});
});

describe("the yearly limits passed (#581)", () => {
	it("are added up over the year, for allowances said to be untaxed", () => {
		const months = (from: number, to: number, taxed = false) =>
			year(details(5000), {
				parts: [
					part(1, { ...allowance(1, 1000, "travel"), taxed }, from, to),
					part(2, allowance(2, 500, "childcare"), 1, 6),
				],
			}).months;
		// RM7,000 of travel against RM6,000. Childcare is RM3,000, its limit to the sen.
		expect(limitsPassed(months(2, 8), 2026)).toEqual([
			{ kind: "travel", paid: rm(7000), limit: rm(6000), over: rm(1000) },
		]);
		expect(limitsPassed(months(2, 7), 2026)).toEqual([]);
		expect(limitsPassed(months(2, 8, true), 2026)).toEqual([]);
	});
});
