// Which two months the page sets side by side, and the facts behind each difference (#578, #579).
// It returns facts; the wording turns them into sentences.

import { type Details, type Sen, type Year, yearFacts } from "#/breakdown";
import { EPF_BONUS_NOTE } from "#/breakdown/rules";
import { type Month, NO_CHANGES } from "./changes";
import {
	type Change,
	type Payslip,
	workOutYear,
	type YearWorked,
} from "./year";

export interface Pair {
	first: Month;
	second: Month;
}

/**
 * The month a change starts and the one before it. After months without pay it's the last paid
 * month, so a new job is compared with the old one and not with nothing.
 */
export function pairAround(months: readonly Payslip[], month: Month): Pair {
	// January has none before it, so its bonus is set against the next month with pay (#582).
	if (month === 1)
		return {
			first: months.find((m) => m.month > 1 && m.pay > 0)?.month ?? 2,
			second: 1,
		};
	const paid = months.filter((m) => m.month < month && m.pay > 0).at(-1)?.month;
	return {
		first: months[month - 1].pay > 0 && paid ? paid : month - 1,
		second: month,
	};
}

/** What a payslip shows changing: a change, or its end. */
export type Moment =
	| Change
	/** Pay after months without it, when no salary change says so already (#593). */
	| { type: "pay-again"; id: number; month: Month };

/** Whether a change shows in the month it starts: in one with no pay, only pay stopping does. */
const shows = (change: Moment, months: readonly Payslip[]) =>
	change.type === "unpaid" || months[change.month - 1].pay > 0;

/** The changes in date order, with the month an allowance for some months, or no pay, ends. */
function moments({ steps, months }: Shown): Moment[] {
	const changes = steps.map(({ change }) => change);
	return changes
		.flatMap((change): Moment[] => {
			if (!("to" in change) || change.to === null || change.to === 12)
				return [change];
			const { id, to } = change;
			const month = to + 1;
			if (change.type === "allowance")
				return [
					change,
					{ type: "allowance-stops", id, month, item: change.item },
				];
			return changes.some((c) => c.type === "salary" && c.month === month)
				? [change]
				: [change, { type: "pay-again", id, month }];
		})
		.filter((change) => shows(change, months))
		.sort((a, b) => a.month - b.month);
}
type Shown = Pick<YearWorked, "steps" | "months">;

/** Changes to the salary itself: another one, none, or one again. */
const ABOUT_SALARY: ReadonlySet<Moment["type"]> = new Set([
	"salary",
	"unpaid",
	"pay-again",
]);

/**
 * The pair the page opens on: around the latest change to the salary, else the latest other change.
 * A year that only starts without pay has no change to add up, so it's around the first pay. Null
 * when every month is the same.
 */
export function openingPair(worked: Shown): Pair | null {
	const { months, steps } = worked;
	const all = moments(worked);
	const latest =
		all.filter(({ type }) => ABOUT_SALARY.has(type)).at(-1) ??
		// Where an allowance starts, not where it stops.
		steps
			.map(({ change }) => change)
			.filter((change) => shows(change, months))
			.at(-1);
	if (latest) return pairAround(months, latest.month);
	const from = months.find(({ pay }) => pay > 0)?.month ?? 1;
	return from > 1 ? pairAround(months, from) : null;
}

/** The changes, and where some of them end, grouped by month for a button each. */
export function changesByMonth(worked: Shown): {
	month: Month;
	changes: Moment[];
}[] {
	const groups: { month: Month; changes: Moment[] }[] = [];
	for (const change of moments(worked)) {
		const last = groups.at(-1);
		if (last?.month === change.month) last.changes.push(change);
		else groups.push({ month: change.month, changes: [change] });
	}
	return groups;
}

/** Months in a row whose payslips are the same to the sen (#584). */
export function samePayslips(
	months: readonly Payslip[],
): { from: Month; to: Month; slip: Payslip }[] {
	const groups: { from: Month; to: Month; slip: Payslip }[] = [];
	for (const slip of months) {
		const last = groups.at(-1);
		if (last && PRINTED.every((row) => last.slip[row] === slip[row]))
			last.to = slip.month;
		else groups.push({ from: slip.month, to: slip.month, slip });
	}
	return groups;
}
const PRINTED = [
	"salary",
	"bonus",
	"pay",
	"epf",
	"socso",
	"eis",
	"pcb",
] as const;

/** Whether the year has a shape to draw: a bonus, months without pay, or two changes. One raise is only two levels (#583). */
export const hasChart = ({ steps }: Pick<YearWorked, "steps">) =>
	steps.length > 1 ||
	steps.some(
		({ change }) =>
			change.type === "unpaid" ||
			(change.type === "one-month" && change.kind === "bonus"),
	);

/** The rows of the two payslips, in order. */
export const ROWS = [
	"pay",
	"epf",
	"socso",
	"eis",
	"pcb",
	"takeHome",
	"intoEpf",
] as const;
export type Row = (typeof ROWS)[number];

export const amountOf = (row: Row, m: Payslip): Sen =>
	row === "intoEpf" ? m.epf + m.employerEpf : m[row];

/** What EPF counts without a bonus, which never moves an employer off 13% (`EPF_BONUS_NOTE`). */
const usual = (m: Payslip) => m.epfPay - m.bonus;

const deductions = (m: Payslip) => m.pay - m.takeHome;

/** Why a row differs between two months, or doesn't. */
export type Reason =
	/** One of the two months has no pay, so nothing is taken in it. */
	| { why: "unpaid"; month: Month }
	| { why: "pay"; months: [Payslip, Payslip] }
	/** Nothing is taken in either month because of the person's age. */
	| { why: "age"; from: 60 | 75 }
	| { why: "underAge" }
	| { why: "epf"; counted: [Sen, Sen] }
	/** `bonus`: one of the months has one, which SOCSO and EIS leave out (#582). They stop rising at `limit`: the two months are the same, or only part of the rise counts. */
	| { why: "limit"; limit: Sen; same: boolean; bonus: boolean }
	/** They follow the pay they count, up to `limit`. */
	| { why: "counted"; counted: [Sen, Sen]; limit: Sen; bonus: boolean }
	| { why: "noTax" }
	/** `year`: how the tax for the year moved with this month's pay; null when neither explains it. */
	| { why: "pcb"; taxed: [Sen, Sen]; year: "more" | "less" | null }
	/** A month with a bonus, or both: its PCB has a part of its own. */
	| { why: "bonusPcb"; taxed: [Sen, Sen] }
	| { why: "takeHome"; pay: Sen; deductions: Sen }
	/** `rates`: the pay EPF counts went over, or under, the line where the employer's minimum rate changes. */
	| {
			why: "intoEpf";
			you: [Sen, Sen];
			employer: [Sen, Sen];
			rates: boolean;
	  };

export function reasonFor(
	row: Row,
	a: Payslip,
	b: Payslip,
	{ age, year }: { age: number; year: Year },
): Reason {
	const unpaid = [a, b].find((m) => m.pay === 0);
	if (row === "pay") return { why: "pay", months: [a, b] };
	if (unpaid) return { why: "unpaid", month: unpaid.month };
	switch (row) {
		case "epf":
			return a.epf + b.epf === 0 && age >= 60
				? { why: "age", from: age >= 75 ? 75 : 60 }
				: { why: "epf", counted: [a.epfPay, b.epfPay] };
		case "socso":
		case "eis": {
			if (a[row] + b[row] === 0 && age >= 60) return { why: "age", from: 60 };
			if (a[row] + b[row] === 0 && age < 18) return { why: "underAge" };
			const { socsoCeiling, eisCeiling } = yearFacts(year);
			const limit = row === "socso" ? socsoCeiling : eisCeiling;
			const counted: [Sen, Sen] = [a.socsoEisPay, b.socsoEisPay];
			const bonus = a.bonus + b.bonus > 0;
			// A salary just under the limit already pays the most, so the amounts decide, not the pay.
			return counted.some((pay) => pay > limit)
				? { why: "limit", limit, same: a[row] === b[row], bonus }
				: { why: "counted", counted, limit, bonus };
		}
		case "pcb": {
			if (a.pcb + b.pcb === 0) return { why: "noTax" };
			if (a.bonus + b.bonus > 0)
				return { why: "bonusPcb", taxed: [a.taxed, b.taxed] };
			const pay = Math.sign(b.taxed - a.taxed);
			const same = pay === Math.sign(b.pcb - a.pcb);
			return {
				why: "pcb",
				taxed: [a.taxed, b.taxed],
				year: same && pay !== 0 ? (pay > 0 ? "more" : "less") : null,
			};
		}
		case "takeHome":
			return {
				why: "takeHome",
				pay: b.pay - a.pay,
				deductions: deductions(b) - deductions(a),
			};
		case "intoEpf":
			return {
				why: "intoEpf",
				you: [a.epf, b.epf],
				employer: [a.employerEpf, b.employerEpf],
				rates:
					age < 60 &&
					usual(a) > EPF_BONUS_NOTE.upTo !== usual(b) > EPF_BONUS_NOTE.upTo,
			};
	}
}

/** Two sums rounded to 5 sen apart: closer than this, a full year's PCB isn't different. */
const ROUNDING = 10;

/**
 * A full year on the pay the year ends with, when its PCB isn't what `second` has: this year's PCB
 * also counts what was paid before (#579). Null when it's the same, or `second` has other
 * pay, or a full year would pass a yearly allowance limit this one doesn't: that, and not the months
 * before, is then why PCB differs (#581).
 */
export function fullYear(
	{ months, steps }: YearWorked,
	second: Payslip,
	details: Details,
	options: { year: Year; skbbk: boolean },
): Payslip | null {
	const last = months[11];
	/** Pay in one month only isn't what a full year would have. */
	const oneOff = (m: Payslip) =>
		steps.some(
			({ change }) => change.type === "one-month" && change.month === m.month,
		);
	if (
		oneOff(second) ||
		oneOff(last) ||
		second.pay !== last.pay ||
		second.salary !== last.salary ||
		last.pay === 0
	)
		return null;
	const [month] = workOutYear(
		{ ...details, salary: last.salary, otherPay: last.otherPay },
		NO_CHANGES,
		options,
	).months;
	return month.taxed === second.taxed &&
		Math.abs(month.pcb - second.pcb) > ROUNDING
		? month
		: null;
}
