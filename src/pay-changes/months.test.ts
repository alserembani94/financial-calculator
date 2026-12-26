import { describe, expect, it } from "vitest";
import type { Details } from "#/breakdown";
import { type EarlierSalary, NO_CHANGES, type PayChanges } from "./changes";
import {
	changesByMonth,
	fullYear,
	openingPair,
	pairAround,
	type Row,
	reasonFor,
} from "./months";
import { workOutYear } from "./year";

const OPTIONS = { year: 2026, skbbk: true } as const;
const details = (more: Partial<Details> = {}): Details => ({
	salary: 600_000,
	otherPay: [],
	age: 30,
	status: "single",
	children: 0,
	...more,
});
const earlier = (id: number, pay: number, until: number): EarlierSalary => ({
	id,
	pay,
	until,
	moved: false,
	keeps: [],
	extra: null,
});
const none = (id: number, from: number, to: number) => ({ id, from, to });
const work = (d: Details, changes: Partial<PayChanges>) => {
	const all = { ...NO_CHANGES, ...changes };
	return { worked: workOutYear(d, all, OPTIONS) };
};
const why = (
	row: Row,
	d: Details,
	past: EarlierSalary[],
	[first, second]: [number, number],
	unpaid: PayChanges["unpaid"] = [],
) => {
	const { months } = work(d, { past, unpaid }).worked;
	return reasonFor(row, months[first - 1], months[second - 1], {
		age: d.age,
		year: 2026,
	});
};

const childcare = {
	id: 9,
	kind: "childcare",
	amount: 50_000,
	epf: false,
	taxed: false,
} as const;

describe("the two months set side by side (#578)", () => {
	it("are the ones around the latest salary change", () => {
		const past = [earlier(1, 400_000, 3), earlier(2, 500_000, 6)];
		const { worked } = work(details(), { past });
		expect(openingPair(worked)).toEqual({ first: 6, second: 7 });
	});

	it("skip the months without pay before a new salary", () => {
		const { worked } = work(details(), {
			past: [earlier(1, 500_000, 4)],
			unpaid: [none(2, 5, 6)],
		});
		expect(openingPair(worked)).toEqual({ first: 4, second: 7 });
		// Pay stopping is compared with the month just before it.
		expect(pairAround(worked.months, 5)).toEqual({ first: 4, second: 5 });
	});

	it("are around the first pay in a year that starts without any", () => {
		const { worked } = work(details(), { unpaid: [none(1, 1, 3)] });
		expect(openingPair(worked)).toEqual({ first: 3, second: 4 });
	});

	it("are around pay starting again, or around it stopping when it doesn't (#593)", () => {
		const pair = (from: number, to: number) =>
			openingPair(work(details(), { unpaid: [none(1, from, to)] }).worked);
		expect(pair(5, 6)).toEqual({ first: 4, second: 7 });
		expect(pair(10, 12)).toEqual({ first: 9, second: 10 });
		// Never two months without pay beside each other.
		const { worked } = work(details(), {
			unpaid: [none(1, 9, 10), none(2, 11, 12)],
		});
		expect(openingPair(worked)).toEqual({ first: 8, second: 11 });
		const start = work(details(), { unpaid: [none(1, 1, 2), none(2, 3, 3)] });
		expect(pairAround(start.worked.months, 3)).toEqual({ first: 4, second: 3 });
		// A year with no pay at all still compares two months.
		const never = work(details(), { unpaid: [none(1, 1, 1), none(2, 2, 12)] });
		expect(openingPair(never.worked)).toEqual({ first: 1, second: 2 });
		// The salary counts before a later bonus, from the first pay too.
		const starts = work(details(), {
			unpaid: [none(1, 1, 3)],
			once: [{ id: 2, kind: "bonus", amount: 100_000, month: 8 }],
		});
		expect(openingPair(starts.worked)).toEqual({ first: 3, second: 4 });
		// The latest of them: pay stopping after a raise.
		const stops = work(details(), {
			past: [earlier(1, 500_000, 6)],
			unpaid: [none(2, 10, 12)],
		});
		expect(openingPair(stops.worked)).toEqual({ first: 9, second: 10 });
	});

	it("are none with no changes", () => {
		const { worked } = work(details(), {});
		expect(openingPair(worked)).toBeNull();
	});

	it("come from the latest other change when no salary changed", () => {
		const once = [{ id: 1, kind: "bonus", amount: 100_000, month: 9 }] as const;
		const { worked } = work(details(), { once });
		expect(openingPair(worked)).toEqual({ first: 8, second: 9 });
	});

	it("set January's bonus against the next month with pay", () => {
		const once = [{ id: 2, kind: "bonus", amount: 100_000, month: 1 }] as const;
		const { worked } = work(details(), { once });
		expect(openingPair(worked)).toEqual({ first: 2, second: 1 });
	});

	it("have a group for the month an allowance stops, too", () => {
		const { worked } = work(details(), {
			parts: [{ id: 1, item: childcare, from: 3, to: 5 }],
		});
		expect(
			changesByMonth(worked).map(({ month, changes }) => [
				month,
				changes[0].type,
			]),
		).toEqual([
			[3, "allowance"],
			[6, "allowance-stops"],
		]);
	});

	it("have pay stopping, and starting again unless a new salary says so (#593)", () => {
		const groups = (changes: Partial<PayChanges>) =>
			changesByMonth(work(details(), changes).worked).map(
				({ month, changes }) => [month, changes.map(({ type }) => type)],
			);
		const unpaid = [none(2, 5, 6)];
		expect(groups({ unpaid })).toEqual([
			[5, ["unpaid"]],
			[7, ["pay-starts"]],
		]);
		// The new salary's own first month, May, has no pay.
		expect(groups({ unpaid, past: [earlier(1, 500_000, 4)] })).toEqual([
			[5, ["unpaid"]],
			[7, ["salary"]],
		]);
		// Two in a row: pay is only back after the second.
		expect(groups({ unpaid: [none(1, 5, 6), none(2, 7, 7)] })).toEqual([
			[5, ["unpaid"]],
			[7, ["unpaid"]],
			[8, ["pay-starts"]],
		]);
		// An allowance that stops in them stops with the first pay after them, if there's any.
		const parts = [{ id: 1, item: childcare, from: 3, to: 5 }];
		expect(groups({ parts, unpaid })).toEqual([
			[3, ["allowance"]],
			[5, ["unpaid"]],
			[7, ["allowance-stops", "pay-starts"]],
		]);
		expect(groups({ parts, unpaid: [none(2, 5, 12)] })).toEqual([
			[3, ["allowance"]],
			[5, ["unpaid"]],
		]);
	});

	it("have one group for each month something changed in", () => {
		const { worked } = work(details(), {
			past: [earlier(1, 500_000, 6)],
			once: [
				{ id: 2, kind: "bonus", amount: 100_000, month: 7 },
				{ id: 3, kind: "bonus", amount: 100_000, month: 12 },
			],
		});
		expect(
			changesByMonth(worked).map(({ month, changes }) => [
				month,
				changes.map(({ id }) => id),
			]),
		).toEqual([
			[7, [0, 2]],
			[12, [3]],
		]);
	});
});

describe("why a row differs (#579)", () => {
	const raise = [earlier(1, 500_000, 6)];

	it("says SOCSO and EIS stop at RM6,000 when one month, or both, go over it", () => {
		const d = details({ salary: 700_000 });
		expect(why("socso", d, raise, [6, 7])).toEqual({
			why: "limit",
			limit: 600_000,
			same: false,
			bonus: false,
		});
		// RM6,000 already pays the most, so nothing of a raise to RM7,000 counts.
		for (const before of [650_000, 600_000])
			expect(why("eis", d, [earlier(1, before, 6)], [6, 7])).toEqual({
				why: "limit",
				limit: 600_000,
				same: true,
				bonus: false,
			});
		// RM6,000 exactly isn't above it.
		expect(why("socso", details(), raise, [6, 7])).toMatchObject({
			why: "counted",
			counted: [500_000, 600_000],
		});
	});

	it("says the year's tax is higher after a raise and lower after a cut", () => {
		expect(why("pcb", details(), raise, [6, 7])).toEqual({
			why: "pcb",
			taxed: [500_000, 600_000],
			year: "more",
		});
		expect(
			why("pcb", details(), [earlier(1, 900_000, 6)], [6, 7]),
		).toMatchObject({ year: "less" });
	});

	it("doesn't put PCB down to the month's pay when they move apart", () => {
		// The same salary before and after two months without pay: less tax for the year.
		expect(why("pcb", details(), [], [4, 7], [none(1, 5, 6)])).toMatchObject({
			taxed: [600_000, 600_000],
			year: null,
		});
	});

	it("says there was no tax when neither month has PCB", () => {
		const d = details({ salary: 250_000 });
		expect(why("pcb", d, [earlier(1, 200_000, 6)], [6, 7])).toEqual({
			why: "noTax",
		});
	});

	it("says a month had no pay, whichever side it's on", () => {
		const unpaid = [none(1, 5, 6)];
		expect(why("epf", details(), [], [4, 5], unpaid)).toEqual({
			why: "unpaid",
			month: 5,
		});
		expect(why("socso", details(), [], [6, 7], unpaid)).toEqual({
			why: "unpaid",
			month: 6,
		});
	});

	it("gives the age that stops EPF and EIS", () => {
		expect(why("epf", details({ age: 60 }), raise, [6, 7])).toEqual({
			why: "age",
			from: 60,
		});
		expect(why("epf", details({ age: 75 }), raise, [6, 7])).toEqual({
			why: "age",
			from: 75,
		});
		expect(why("eis", details({ age: 60 }), raise, [6, 7])).toEqual({
			why: "age",
			from: 60,
		});
		expect(why("eis", details({ age: 17 }), raise, [6, 7])).toEqual({
			why: "underAge",
		});
	});

	it("names the employer's two EPF rates only when RM5,000 is crossed", () => {
		expect(why("intoEpf", details(), raise, [6, 7])).toMatchObject({
			// 11% and 13% of RM5,000, then 11% and 12% of RM6,000.
			you: [55_000, 66_000],
			employer: [65_000, 72_000],
			rates: true,
		});
		const both = [earlier(1, 550_000, 6)];
		expect(why("intoEpf", details(), both, [6, 7])).toMatchObject({
			rates: false,
		});
		expect(why("intoEpf", details({ age: 60 }), raise, [6, 7])).toMatchObject({
			rates: false,
		});
	});

	it("splits take-home into pay and deductions", () => {
		// #575's example: RM1,000 more pay is RM790.50 more take-home, so RM209.50 more is taken.
		expect(why("takeHome", details(), raise, [6, 7])).toEqual({
			why: "takeHome",
			pay: 100_000,
			deductions: 20_950,
		});
	});
});

describe("a month with a bonus (#582)", () => {
	const once = [{ id: 2, kind: "bonus", amount: 600_000, month: 12 }] as const;
	const { worked } = work(details({ salary: 500_000 }), { once });
	const [november, december] = worked.months.slice(10);
	const reason = (row: Row) =>
		reasonFor(row, november, december, { age: 30, year: 2026 });

	it("says its PCB is worked out separately, and SOCSO and EIS leave it out", () => {
		expect(reason("pcb")).toEqual({
			why: "bonusPcb",
			taxed: [500_000, 1_100_000],
		});
		expect(reason("socso")).toMatchObject({
			counted: [500_000, 500_000],
			bonus: true,
		});
	});

	it("keeps the employer's EPF rate, as the usual wage decides it", () => {
		// 13% of RM11,000: RM5,000 without the bonus.
		expect(reason("intoEpf")).toMatchObject({
			employer: [65_000, 143_000],
			rates: false,
		});
	});

	it("isn't what a full year would have", () => {
		expect(fullYear(worked, december, details(), OPTIONS)).toBeNull();
	});
});

describe("a full year on the new pay (#579)", () => {
	const d = details();
	const { worked } = work(d, { past: [earlier(1, 500_000, 6)] });

	it("has a higher PCB than the rest of a year with a raise in it", () => {
		const whole = fullYear(worked, worked.months[6], d, OPTIONS);
		expect(whole?.pay).toBe(600_000);
		// RM72,000 less RM9,000 and RM4,000 of reliefs is RM59,000 taxed: RM1,500 + 11% of RM9,000,
		// in 12 parts.
		expect(whole?.pcb).toBe(20_750);
		expect(worked.months[6].pcb).toBeLessThan(20_750);
	});

	it("isn't given when a full year would pass an allowance's yearly limit and this one doesn't", () => {
		// RM500 for six months is RM3,000, all of it untaxed; for twelve, RM3,000 is over (#581).
		const year = work(d, {
			parts: [{ id: 1, item: childcare, from: 7, to: 12 }],
		}).worked;
		expect(fullYear(year, year.months[6], d, OPTIONS)).toBeNull();
	});

	it("isn't given for a month on another salary, or a year that didn't change", () => {
		expect(fullYear(worked, worked.months[5], d, OPTIONS)).toBeNull();
		const same = work(d, {}).worked;
		expect(fullYear(same, same.months[6], d, OPTIONS)).toBeNull();
	});
});
