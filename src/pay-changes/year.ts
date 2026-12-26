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
import {
	type Month,
	noPay,
	type OneMonthPay,
	type PayChanges,
	TODAY,
} from "./changes";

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
	/** Months without pay, up to `to`; the first pay after them is part of the same change (#593). */
	| { type: "unpaid"; id: number; month: Month; to: Month }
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
	 * gets their first pay for all 12, not a year of nothing.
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
	/** The entry's id, or `TODAY` for Salary's own. `paidRuns` gives months without pay theirs. */
	id: number;
	from: Month;
	to: Month;
	pay: Sen;
	otherPay: readonly OtherPay[];
	/** A new employer since the stretch before it. */
	moved: boolean;
}

/**
 * The year as stretches of one salary each: the earlier ones, today's, then the later ones. Months
 * without pay are still in them (`paidRuns` takes those out).
 */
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
	// Today's salary has no month of its own when an earlier one runs right up to a later one.
	return withMoves(all, ({ from, to }) => from <= to);
}

/** The stretches that pass; a move to one that doesn't belongs to the next that does. */
function withMoves(
	all: readonly Stretch[],
	passes: (stretch: Stretch) => boolean,
): Stretch[] {
	let moved = false;
	return all.flatMap((s) => {
		moved ||= s.moved;
		if (!passes(s)) return [];
		const own = { ...s, moved };
		moved = false;
		return own;
	});
}

/** The change that takes a month's pay away, if one does. */
const unpaidIn = (month: Month, { unpaid }: Pick<PayChanges, "unpaid">) =>
	unpaid.find(({ from, to }) => from <= month && month <= to);

const MONTHS: readonly Month[] = Array.from({ length: 12 }, (_, i) => i + 1);

/**
 * The stretches cut where pay stops, with the months without pay as stretches of their own at RM0
 * (#593). A salary that goes on after them has its id twice.
 */
export function paidRuns(
	list: readonly Stretch[],
	changes: Pick<PayChanges, "unpaid">,
): Stretch[] {
	const runs: Stretch[] = [];
	let moved = false;
	for (const month of MONTHS) {
		const gap = unpaidIn(month, changes);
		const on = list.find(({ from, to }) => from <= month && month <= to);
		// A move into months without pay shows on the first pay after them.
		if (on?.from === month) moved ||= on.moved;
		const id = gap?.id ?? on?.id;
		const last = runs.at(-1);
		if (last && last.id === id) last.to = month;
		else if (gap)
			runs.push({
				id: gap.id,
				from: month,
				to: month,
				pay: 0,
				otherPay: [],
				moved: false,
			});
		else if (on) {
			runs.push({ ...on, from: month, to: month, moved });
			moved = false;
		}
	}
	return runs;
}

/** The months one of Salary's allowances is paid in, as runs: another employer may not pay it (#580). */
export function runsOf(
	item: number,
	/** From `paidRuns`. */
	list: readonly Stretch[],
	start: Month = 1,
): [from: Month, to: Month][] {
	const runs: [Month, Month][] = [];
	for (const { from, to, otherPay } of list) {
		if (to < start || otherPay.every(({ id }) => id !== item)) continue;
		const last = runs.at(-1);
		if (last?.[1] === from - 1) last[1] = to;
		else runs.push([Math.max(from, start), to]);
	}
	return runs;
}

/** The first month from `from` with pay, or null. */
const firstPaid = (
	{ from, to }: Pick<Stretch, "from" | "to">,
	changes: Pick<PayChanges, "unpaid">,
) => MONTHS.find((m) => m >= from && m <= to && !unpaidIn(m, changes)) ?? null;

/** The year's first month with pay: what's paid in it is what the year is compared with (#593). */
const startOf = (changes: Pick<PayChanges, "unpaid">) =>
	firstPaid({ from: 1, to: 12 }, changes) ?? 1;

/**
 * The changes in date order. In one month, pay from then on comes before that month's own pay. One
 * that falls in months without pay counts from the first pay after them, and not at all when there's
 * none (#593).
 */
function changesIn(
	list: readonly Stretch[],
	details: Details,
	changes: PayChanges,
): Change[] {
	const salaries = list.slice(1).flatMap((s, i): Change[] => {
		const month = firstPaid(s, changes) ?? s.from;
		const before = list[i].pay;
		// The same pay again after months without any is pay starting, not a change of salary (#593).
		return before === s.pay && !s.moved && unpaidIn(month - 1, changes)
			? []
			: [
					{
						type: "salary",
						id: s.id,
						month,
						before,
						after: s.pay,
						newEmployer: s.moved,
					},
				];
	});
	const start = startOf(changes);
	const unpaid = changes.unpaid.map(
		({ id, from, to }): Change => ({ type: "unpaid", id, month: from, to }),
	);
	const onSalary = details.otherPay.flatMap((item): Change[] => {
		const from = changes.starts[item.id] ?? 1;
		const month = firstPaid({ from, to: 12 }, changes);
		return month && month > start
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
	const parts = changes.parts.flatMap(({ id, item, from, to }): Change[] => {
		const month = firstPaid({ from, to }, changes);
		if (month === null) return [];
		if (month > start)
			return [{ type: "allowance", id, source: "part", month, to, item }];
		const stops = firstPaid({ from: to + 1, to: 12 }, changes);
		return stops ? [{ type: "allowance-stops", id, month: stops, item }] : [];
	});
	const once = changes.once.flatMap(({ id, month, kind, amount }): Change[] =>
		unpaidIn(month, changes)
			? []
			: [
					{
						type: "one-month",
						id,
						month,
						kind,
						amount,
						usual:
							details.otherPay.find((pay) => pay.kind === kind)?.amount ?? 0,
					},
				],
	);
	return [...salaries, ...unpaid, ...onSalary, ...parts, ...once].sort(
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
	const start = startOf(changes);
	const allowances = changes.parts.filter((p) => firstPaid(p, changes));
	return MONTHS.map((month): MonthPay => {
		const job = list.reduce((at, s) =>
			s.from <= month && has("salary", s.id) ? s : at,
		);
		const gap = unpaidIn(month, changes);
		// By its month: a salary of RM0 can be more than one of these (#596).
		if (gap && [...on].some((c) => c.type === "unpaid" && c.month === gap.from))
			return { salary: 0, otherPay: [], bonus: 0 };
		const once = changes.once.filter(
			(o) => o.month === month && has("one-month", o.id),
		);
		const usual = job.otherPay.filter((pay) => {
			const from = changes.starts[pay.id] ?? 1;
			return (
				(from <= start ||
					(month >= from && has("allowance", pay.id, "salary"))) &&
				!once.some((o) => o.kind === pay.kind)
			);
		});
		const parts = allowances.filter(({ id, from, to }) =>
			from > start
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
		const usual = epf(counted.epf, age);
		const both = bonus ? epfWithBonus(counted.epf, bonus, age) : usual;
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
	// A salary with none of its months paid changes nothing.
	const paid = withMoves(
		stretches(details, changes),
		(s) => firstPaid(s, changes) !== null,
	);
	// Removing a salary can leave a year with no pay at all, which is compared with Salary's (#593).
	const list = paid.length
		? paid
		: [
				{
					id: TODAY,
					from: 1,
					to: 12,
					pay: details.salary,
					otherPay: details.otherPay,
					moved: false,
				},
			];
	const on = new Set<Change>();
	const worked = () => payslips(payWith(on, list, changes), details, options);

	const unchanged = worked();
	let months = unchanged;
	// With no pay on Salary either, there's nothing for a change to be set against (#596).
	const none = paid.length === 0 && noPay(details);
	const happened = none ? [] : changesIn(list, details, changes);
	const steps = happened.map((change) => {
		on.add(change);
		const before = totals(months);
		months = worked();
		const after = totals(months);
		const adds = Object.fromEntries(
			SUMMED.map((key) => [key, after[key] - before[key]]),
		) as Totals;
		return { change, adds };
	});

	// The latest move with pay before it, from the new employer's first pay.
	const move = list
		.slice(1)
		.filter((s) => s.moved)
		.at(-1);
	const from = move ? firstPaid(move, changes) : null;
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
