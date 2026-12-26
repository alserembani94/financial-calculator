// A calendar year where pay changes, month by month (spec #575, #576): pure, in whole sen. The
// rules are Salary's own (src/breakdown); what's new here is how one month follows another. It
// returns figures and facts; the page supplies the words. Expects Details that pass `checkDetails`
// and changes whose months don't overlap. A bonus in a month without pay counts for nothing, so the
// page has to stop one being entered (#582).

import {
	countedPay,
	type Details,
	type Options,
	type OtherPay,
	type Sen,
	varies,
	type Year,
} from "#/breakdown";
import { CONFIG } from "#/breakdown/data";
import {
	eis,
	epf,
	epfWithBonus,
	pcbForChangingPay,
	personalReliefs,
	socso,
	taxOn,
} from "#/breakdown/rules";
import type { Month, OneMonthPay, PayChanges } from "./changes";

/** A month's payslip, and what the employer adds to EPF. */
export interface Payslip {
	month: Month;
	salary: Sen;
	otherPay: readonly OtherPay[];
	bonus: Sen;
	/** The salary, other pay and bonus. */
	pay: Sen;
	/** What EPF, and SOCSO and EIS, are worked out on. Only EPF counts a bonus. */
	epfPay: Sen;
	socsoEisPay: Sen;
	/** What's taxed, a bonus too. */
	taxed: Sen;
	epf: Sen;
	socso: Sen;
	eis: Sen;
	pcb: Sen;
	takeHome: Sen;
	employerEpf: Sen;
}

const SUMMED = [
	"pay",
	"taxed",
	"epf",
	"socso",
	"eis",
	"pcb",
	"takeHome",
	"employerEpf",
] as const;
export type Totals = Record<(typeof SUMMED)[number], Sen>;

/** One thing that changed, in the order the year met it. */
export type Change =
	| {
			type: "salary";
			id: number;
			month: Month;
			before: Sen;
			after: Sen;
			newEmployer: boolean;
	  }
	/** An allowance that starts after January; `source` says whose id it is. */
	| {
			type: "allowance";
			id: number;
			source: "salary" | "part";
			month: Month;
			/** The last month of one for part of the year; Salary's own goes on. */
			to: Month | null;
			item: OtherPay;
	  }
	/** An allowance there since January that stops before December. */
	| { type: "allowance-stops"; id: number; month: Month; item: OtherPay }
	/** `usual` is what Salary has for the kind, which this month's amount replaces. */
	| {
			type: "one-month";
			id: number;
			month: Month;
			kind: OneMonthPay["kind"];
			amount: Sen;
			usual: Sen;
	  };

export interface YearWorked {
	/** The 12 months as they were, with Form TP3 given to a new employer. */
	months: Payslip[];
	/**
	 * "If nothing had changed": January's usual pay for 12 months. Someone without pay in January
	 * gets their first pay from the month it came, not a year of nothing.
	 */
	unchanged: Payslip[];
	/** Each change in date order, and what it adds to the year on top of the ones before it. */
	steps: { change: Change; adds: Totals }[];
	/** The year's tax with only the reliefs PCB counts. */
	tax: Sen;
	/**
	 * The latest new employer: the 12 months had it not known the earlier pay. Null without a new
	 * employer, or with no pay before it.
	 */
	withoutTp3: { from: Month; months: Payslip[] } | null;
}

/** An allowance LHDN limits by the year, added up over it, and how much of it is above the limit. */
export interface YearLimit {
	kind: "travel" | "childcare";
	paid: Sen;
	limit: Sen;
	over: Sen;
}

type YearOptions = Pick<Options, "year" | "skbbk"> & {
	/** Reliefs PCB counts beyond its usual ones, for the year's refund (#584). */
	pcbRelief?: Sen;
};

/** Added up over the months given. */
export function totals(months: readonly Payslip[]): Totals {
	const sum = (key: keyof Totals) => months.reduce((t, m) => t + m[key], 0);
	return Object.fromEntries(SUMMED.map((key) => [key, sum(key)])) as Totals;
}

/** A stretch of months on one salary, and the other pay that belongs to its employer. */
export interface Stretch {
	/** The entry's id, or `TODAY` for Salary's own. */
	id: number;
	from: Month;
	to: Month;
	pay: Sen;
	otherPay: readonly OtherPay[];
	/** A new employer since the stretch before it. */
	moved: boolean;
}

/** Today's salary among the stretches: the entries' own ids start at 1. */
export const TODAY = 0;

/** The year as stretches of one salary each: the earlier ones, today's, then the later ones. */
export function stretches(
	details: Pick<Details, "salary" | "otherPay">,
	changes: PayChanges,
): Stretch[] {
	const past = [...changes.past].sort((a, b) => a.until - b.until);
	const later = [...changes.later].sort((a, b) => a.from - b.from);
	/** Another employer pays the allowances said to be there. Usual overtime and commission stay. */
	const elsewhere = (id: number, keeps: readonly number[], extra: Sen | null) =>
		details.otherPay
			.filter((pay) => varies(pay) || keeps.includes(pay.id))
			.concat(
				extra
					? {
							id: -id,
							kind: "allowance",
							amount: extra,
							epf: true,
							taxed: true,
						}
					: [],
			);

	const all: Stretch[] = [
		{
			id: TODAY,
			from: (past.at(-1)?.until ?? 0) + 1,
			to: (later[0]?.from ?? 13) - 1,
			pay: details.salary,
			otherPay: details.otherPay,
			moved: past.at(-1)?.moved ?? false,
		},
	];
	// Back from today, then on from it: the same employer as the stretch beside it unless they moved.
	for (const [i, p] of [...past.entries()].reverse())
		all.unshift({
			id: p.id,
			from: (past[i - 1]?.until ?? 0) + 1,
			to: p.until,
			pay: p.pay,
			otherPay: p.moved ? elsewhere(p.id, p.keeps, p.extra) : all[0].otherPay,
			moved: past[i - 1]?.moved ?? false,
		});
	for (const [i, l] of later.entries())
		all.push({
			id: l.id,
			from: l.from,
			to: (later[i + 1]?.from ?? 13) - 1,
			pay: l.pay,
			otherPay: l.moved
				? elsewhere(l.id, l.keeps, l.extra)
				: all[all.length - 1].otherPay,
			moved: l.moved,
		});
	// Today's salary has no month of its own when an earlier one runs right up to a later one. A move
	// between them then belongs to the later one.
	return all.flatMap((s, i) => {
		if (s.from > s.to) return [];
		const skipped = i > 0 && all[i - 1].from > all[i - 1].to;
		return { ...s, moved: s.moved || (skipped && all[i - 1].moved) };
	});
}

/** The months one of Salary's allowances is paid in, as runs: another employer may not pay it (#580). */
export function runsOf(
	item: number,
	list: readonly Stretch[],
	start: Month = 1,
): [from: Month, to: Month][] {
	const runs: [Month, Month][] = [];
	for (const { from, to, pay, otherPay } of list) {
		if (pay === 0 || to < start || otherPay.every(({ id }) => id !== item))
			continue;
		const last = runs.at(-1);
		if (last?.[1] === from - 1) last[1] = to;
		else runs.push([Math.max(from, start), to]);
	}
	return runs;
}

/** The stretch the year is compared from: the first with pay. */
const firstPaid = (list: readonly Stretch[]) =>
	Math.max(
		0,
		list.findIndex((s) => s.pay > 0),
	);

/** The changes in date order. In one month, pay from then on comes before that month's own pay. */
function changesIn(
	list: readonly Stretch[],
	details: Details,
	changes: PayChanges,
): Change[] {
	const first = firstPaid(list);
	const salaries = list.slice(first + 1).map(
		(s, i): Change => ({
			type: "salary",
			id: s.id,
			month: s.from,
			before: list[first + i].pay,
			after: s.pay,
			newEmployer: s.moved,
		}),
	);
	const onSalary = details.otherPay.flatMap((item): Change[] => {
		const month = changes.starts[item.id] ?? 1;
		return month > 1
			? [
					{
						type: "allowance",
						id: item.id,
						source: "salary",
						month,
						to: null,
						item,
					},
				]
			: [];
	});
	const parts = changes.parts.flatMap(({ id, item, from, to }): Change[] =>
		from > 1
			? [{ type: "allowance", id, source: "part", month: from, to, item }]
			: to < 12
				? [{ type: "allowance-stops", id, month: to + 1, item }]
				: [],
	);
	const once = changes.once.map(
		({ id, month, kind, amount }): Change => ({
			type: "one-month",
			id,
			month,
			kind,
			amount,
			usual: details.otherPay.find((pay) => pay.kind === kind)?.amount ?? 0,
		}),
	);
	return [...salaries, ...onSalary, ...parts, ...once].sort(
		(a, b) => a.month - b.month,
	);
}

interface MonthPay {
	salary: Sen;
	otherPay: readonly OtherPay[];
	bonus: Sen;
}

/** The 12 months' pay with only the changes in `on`: with none, `unchanged`'s. */
function payWith(
	on: ReadonlySet<Change>,
	list: readonly Stretch[],
	changes: PayChanges,
): MonthPay[] {
	const has = (type: Change["type"], id: number, source?: "salary" | "part") =>
		[...on].some(
			(c) =>
				c.type === type &&
				c.id === id &&
				(c.type !== "allowance" || c.source === source),
		);
	const first = firstPaid(list);
	return Array.from({ length: 12 }, (_, i): MonthPay => {
		const month = i + 1;
		const job = list.reduce((at, s, n) =>
			s.from <= month && (n <= first || has("salary", s.id)) ? s : at,
		);
		if (job.pay === 0) return { salary: 0, otherPay: [], bonus: 0 };
		const once = changes.once.filter(
			(o) => o.month === month && has("one-month", o.id),
		);
		const usual = job.otherPay.filter((pay) => {
			const from = changes.starts[pay.id] ?? 1;
			return (
				(from === 1 || (month >= from && has("allowance", pay.id, "salary"))) &&
				!once.some((o) => o.kind === pay.kind)
			);
		});
		const parts = changes.parts.filter(({ id, from, to }) =>
			from > 1
				? month >= from && month <= to && has("allowance", id, "part")
				: month <= to || !has("allowance-stops", id),
		);
		return {
			salary: job.pay,
			otherPay: [
				...usual,
				...parts.map((p) => p.item),
				...once.flatMap(({ id, kind, amount }) =>
					kind === "bonus" ? [] : { id, kind, amount },
				),
			],
			bonus: once.reduce((t, o) => (o.kind === "bonus" ? t + o.amount : t), 0),
		};
	});
}

/** An untaxed allowance LHDN limits by the year: travel and childcare (pcb.md §3.14). */
const limited = (pay: OtherPay, kind: "travel" | "childcare") =>
	pay.kind === kind && !pay.taxed;

const paidUntaxed = (
	{ otherPay }: Pick<MonthPay, "otherPay">,
	kind: YearLimit["kind"],
) => otherPay.reduce((t, pay) => (limited(pay, kind) ? t + pay.amount : t), 0);

/** The yearly limits the year's untaxed allowances go past (#581). */
export const limitsPassed = (
	months: readonly Pick<MonthPay, "otherPay">[],
	year: Year,
): YearLimit[] =>
	(["travel", "childcare"] as const).flatMap((kind) => {
		const paid = months.reduce((t, m) => t + paidUntaxed(m, kind), 0);
		const limit = CONFIG[year].taxFreeMonthly[kind] * 12;
		return paid > limit ? [{ kind, paid, limit, over: paid - limit }] : [];
	});

/**
 * Each month's taxed pay without the bonus. The travel and childcare limits are the year's (#575):
 * what the year's allowances come to above one is taxed, shared over the months by what each paid.
 * So a few months of a large allowance aren't taxed too early, and one that's the same all year is
 * taxed as Salary has it.
 */
function taxedByMonth(year: readonly MonthPay[], options: YearOptions): Sen[] {
	const taxed = year.map(({ salary, otherPay }) =>
		otherPay.reduce(
			(t, pay) => t + ("taxed" in pay && !pay.taxed ? 0 : pay.amount),
			salary,
		),
	);
	for (const { kind, paid: all, over } of limitsPassed(year, options.year)) {
		const paid = year.map((month) => paidUntaxed(month, kind));
		// Shared on the running total, so the shares add up to `over` to the sen.
		let soFar = 0;
		let shared = 0;
		paid.forEach((amount, i) => {
			soFar += amount;
			const upTo = Math.round(over * (soFar / all));
			taxed[i] += upTo - shared;
			shared = upTo;
		});
	}
	return taxed;
}

/** The 12 months' payslips. */
function payslips(
	year: readonly MonthPay[],
	details: Details,
	options: YearOptions,
	/** The first month at an employer that doesn't know what was paid before it. */
	restart: Month = 1,
): Payslip[] {
	const { age, status, children } = details;
	const taxed = taxedByMonth(year, options);
	const worked = year.map(({ salary, otherPay, bonus }, i) => {
		const counted = countedPay({ ...details, salary, otherPay }, options.year);
		const usual = epf(counted.epf, age, options.year);
		const both = bonus
			? epfWithBonus(counted.epf, bonus, age, options.year)
			: usual;
		return {
			month: i + 1,
			salary,
			otherPay,
			bonus,
			pay: counted.total + bonus,
			epfPay: counted.epf + bonus,
			socsoEisPay: counted.socsoEis,
			taxed: taxed[i] + bonus,
			epf: both.employee,
			employerEpf: both.employer,
			socso: socso(counted.socsoEis, age, options.year, !options.skbbk)
				.employee,
			eis: eis(counted.socsoEis, age).employee,
			forPcb: {
				taxed: taxed[i],
				epf: usual.employee,
				bonus,
				bonusEpf: both.employee - usual.employee,
			},
		};
	});
	const run = (from: number, to: number) =>
		pcbForChangingPay(
			worked.slice(from).map((m) => m.forPcb),
			options.year,
			status,
			children,
			options.pcbRelief,
		).slice(0, to - from);
	const pcb = [...run(0, restart - 1), ...run(restart - 1, 12)];
	return worked.map(({ forPcb: _, ...m }, i) => ({
		...m,
		pcb: pcb[i],
		takeHome: m.pay - m.epf - m.socso - m.eis - pcb[i],
	}));
}

/** The year's tax on these months, with only the reliefs PCB counts. */
function yearTax(
	months: readonly Payslip[],
	{ status, children }: Details,
	year: Year,
): Sen {
	const { taxed, epf: paid } = totals(months);
	const counted = Math.min(paid, CONFIG[year].epfRelief);
	return taxOn(
		taxed - counted - personalReliefs(year, status, children),
		year,
		status,
	);
}

/** Works out the year. */
export function workOutYear(
	details: Details,
	changes: PayChanges,
	options: YearOptions,
): YearWorked {
	const list = stretches(details, changes);
	const on = new Set<Change>();
	const worked = () => payslips(payWith(on, list, changes), details, options);

	const unchanged = worked();
	let months = unchanged;
	const steps = changesIn(list, details, changes).map((change) => {
		on.add(change);
		const before = totals(months);
		months = worked();
		const after = totals(months);
		const adds = Object.fromEntries(
			SUMMED.map((key) => [key, after[key] - before[key]]),
		) as Totals;
		return { change, adds };
	});

	// The latest move: a new employer whose first paid month has pay before it. Months without pay
	// in between don't hide the move, whichever side of them it was entered on.
	let from: Month | null = null;
	let moved = false;
	let paidBefore = false;
	for (const s of list) {
		moved ||= s.moved;
		if (s.pay === 0) continue;
		if (moved && paidBefore) from = s.from;
		moved = false;
		paidBefore = true;
	}
	return {
		months,
		unchanged,
		steps,
		tax: yearTax(months, details, options.year),
		withoutTp3:
			from === null
				? null
				: {
						from,
						months: payslips(
							payWith(on, list, changes),
							details,
							options,
							from,
						),
					},
	};
}
