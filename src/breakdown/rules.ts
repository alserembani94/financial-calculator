// The statutory rules, one function per scheme, ported from docs/research/data/v1-baseline.py
// and locked to it by tests/ (including the research script's golden cases).

import {
	CONFIG,
	EIS_BANDS,
	EPF_PART_A,
	EPF_PART_E,
	type SocsoBand,
	type Year,
} from "./data";
import {
	AGE_60,
	CATEGORY,
	EIS_FROM_AGE,
	EPF_STOPS_AT_AGE,
	type MaritalStatus,
} from "./details";
import { ceilToRinggit, divHalfUp, type Sen } from "./money";

export {
	AGE_60,
	CATEGORY,
	EIS_FROM_AGE,
	EPF_ACCOUNTS_CHANGE_AT_AGE,
	EPF_STOPS_AT_AGE,
	isMaritalStatus,
	type MaritalStatus,
	SOCSO_SECOND_CATEGORY_IF_JOINED_FROM_AGE,
} from "./details";

export interface Contribution {
	employee: Sen;
	employer: Sen;
}

/** EPF is nothing on RM10 or less. */
export const EPF_NONE_UP_TO: Sen = 1000;
/** Above RM20,000, EPF is worked out by formula, rounded up to the ringgit. */
export const EPF_FORMULA_ABOVE: Sen = 2_000_000;
/** The rates above RM20,000, in basis points: Part A (under 60) and Part E (from 60). */
export const EPF_FORMULA_BP = {
	partA: { employee: 1100, employer: 1200 },
	partE: { employee: 0, employer: 400 },
} as const;

/**
 * EPF: Third Schedule lookup on the pay itself; formula above RM20,000. The law's minimum for a full
 * month (EPF Act s.43(1A)) isn't put in, because the hours aren't known and part-time pay under the
 * minimum wage is lawful: `Breakdown` gives that minimum beside it (Atif, 2026-12-26, #595).
 */
export function epf(salary: Sen, age: number): Contribution {
	if (salary <= EPF_NONE_UP_TO || age >= EPF_STOPS_AT_AGE)
		return { employee: 0, employer: 0 };
	const under60 = age < AGE_60;
	if (salary <= EPF_FORMULA_ABOVE) {
		const table = under60 ? EPF_PART_A : EPF_PART_E;
		const row = table.find((r) => r.from <= salary && salary <= r.to);
		if (!row) throw new Error(`No EPF row for ${salary} sen`);
		return { employee: row.employee, employer: row.employer };
	}
	// Above RM20,000: the total is rounded up, and the employee/employer split is provisional (EPF4).
	const bp = EPF_FORMULA_BP[under60 ? "partA" : "partE"];
	const total = ceilToRinggit(salary, bp.employee + bp.employer);
	const employee = ceilToRinggit(salary, bp.employee);
	return { employee, employer: total - employee };
}

/** The bonus note's rate and the most wages it covers (docs/research/epf.md §3.4). */
export const EPF_BONUS_NOTE = { employerBp: 1300, upTo: 500_000 } as const;

/**
 * EPF for a month with a bonus: worked out on both together. The Third Schedule's note keeps the
 * employer at 13% of the whole when the wage without the bonus is RM5,000 or less and the bonus
 * takes it above. Only under 60 (Part A); a commission doesn't bring the note in. Above RM20,000
 * the total is what's rounded up, as `epf` does (§3).
 */
export function epfWithBonus(wage: Sen, bonus: Sen, age: number): Contribution {
	const both = epf(wage + bonus, age);
	const { employerBp, upTo } = EPF_BONUS_NOTE;
	const all = wage + bonus;
	if (age >= AGE_60 || wage > upTo || all <= upTo) return both;
	const employer =
		all > EPF_FORMULA_ABOVE
			? ceilToRinggit(all, EPF_FORMULA_BP.partA.employee + employerBp) -
				both.employee
			: ceilToRinggit(all, employerBp);
	return { employee: both.employee, employer };
}

function band<T extends { above: Sen; upTo: Sen | null }>(
	bands: T[],
	wage: Sen,
): T | undefined {
	return bands.find(
		(b) => b.above < wage && (b.upTo === null || wage <= b.upTo),
	);
}

/** SOCSO: table lookup. Category 2 from 60. 2026 on adds SKBBK unless opted out. */
export function socso(
	salary: Sen,
	age: number,
	year: Year,
	optedOut = false,
): Contribution {
	const cfg = CONFIG[year];
	const b: SocsoBand | undefined = band(cfg.socso, salary);
	if (!b) return { employee: 0, employer: 0 };
	const cat = age >= AGE_60 ? b.second : b.first;
	const employeeRm = cfg.hasSkbbk
		? cat[optedOut ? "employeeWithoutNEI" : "employeeWithNEI"]
		: (cat.employee ?? cat.employeeInvalidity ?? 0);
	return {
		employee: Math.round(employeeRm * 100),
		employer: Math.round(cat.employer * 100),
	};
}

/** EIS: table lookup, ages 18 to 59. */
export function eis(salary: Sen, age: number): Contribution {
	if (age < EIS_FROM_AGE || age >= AGE_60) return { employee: 0, employer: 0 };
	const b = band(EIS_BANDS, salary);
	if (!b) return { employee: 0, employer: 0 };
	return { employee: b.employee, employer: b.employer };
}

export interface TaxInput {
	/** Taxed pay a month. */
	salary: Sen;
	employeeEpf: Sen;
	year: Year;
	status?: MaritalStatus;
	children?: number;
	/** Extra relief in sen, e.g. the RM350 SOCSO + EIS relief (left out of v1, V3). */
	extraRelief?: Sen;
}

export function reliefs({
	employeeEpf,
	year,
	status = "single",
	children = 0,
	extraRelief = 0,
}: TaxInput): Sen {
	const cfg = CONFIG[year];
	const cat = CATEGORY[status];
	const kids = cat === 1 ? 0 : children;
	return (
		Math.min(employeeEpf * 12, cfg.epfRelief) +
		cfg.selfRelief +
		(cat === 2 ? cfg.spouseRelief : 0) +
		cfg.childRelief * kids +
		extraRelief
	);
}

/** The reliefs that don't depend on pay: yourself, a spouse at home and children. */
export const personalReliefs = (
	year: Year,
	status: MaritalStatus,
	children: number,
): Sen => reliefs({ salary: 0, employeeEpf: 0, year, status, children });

/**
 * The tax row chargeable income `P` falls in: the last whose lower bound (`M`, exclusive) the
 * whole-ringgit part of P is above; none below the first. Tax relief's tax at the year's rates
 * (#329) picks its row the same way.
 */
export function taxRow<Row>(
	rows: readonly Row[],
	P: Sen,
	lowerBound: (row: Row) => Sen,
): Row | undefined {
	const whole = Math.trunc(P / 100) * 100;
	let row: Row | undefined;
	for (const r of rows) if (whole > lowerBound(r)) row = r;
	return row;
}

/** The year's tax on chargeable income P: (P - M) x R + B, row chosen on P's whole ringgit. */
export function taxOn(
	P: Sen,
	year: Year,
	status: MaritalStatus = "single",
): Sen {
	const row = taxRow(CONFIG[year].taxTable, P, (r) => r.M);
	if (!row) return 0;
	const onTop = Math.floor(((P - row.M) * row.rateBp) / 10000);
	return Math.max(0, onTop + row.B[CATEGORY[status]]);
}

/** Annual tax for a resident paid the same every month. */
export function annualTax(input: TaxInput): Sen {
	return taxOn(input.salary * 12 - reliefs(input), input.year, input.status);
}

/**
 * Below this a month, PCB isn't deducted (LHDN's PCB specification §E.2; Income Tax (Deduction
 * from Remuneration) Rules 1994, Schedule para 5(4)). docs/research/pcb.md §3.6.
 */
export const PCB_MINIMUM: Sen = 1000;

/** PCB's rounding: up to the next 5 sen. */
const upToFiveSen = (amount: Sen): Sen => Math.ceil(amount / 5) * 5;

/** One month of a year where pay can change, as PCB sees it. */
export interface PcbMonth {
	/** The month's usual pay that's taxed, without a bonus. */
	taxed: Sen;
	/** The employee's EPF on it. */
	epf: Sen;
	bonus: Sen;
	/** The employee's EPF the bonus adds. */
	bonusEpf: Sen;
}

/**
 * PCB for months in a row up to December, as LHDN's computerised method takes them when pay changes
 * (docs/research/pcb.md §3.2, and §3.8 for a bonus; #576). Each month takes the year so far, expects
 * the months left to be like this one, and spreads what's left of the year's tax over them. A bonus
 * then adds the tax it brings to the year. A month without pay has no PCB. Starting from zero in a
 * month after January is what a new employer does without Form TP3.
 */
export function pcbForChangingPay(
	months: readonly PcbMonth[],
	year: Year,
	status: MaritalStatus,
	children: number,
	/** Reliefs for the year beyond the ones PCB always counts, such as those on Form TP1. */
	extraRelief: Sen = 0,
): Sen[] {
	const cap = CONFIG[year].epfRelief;
	const personal = personalReliefs(year, status, children) + extraRelief;
	let net = 0; // ∑(Y−K): taxed pay so far, less the EPF counted
	let counted = 0; // K: EPF counted so far, up to the relief's limit
	let deducted = 0; // X
	return months.map(({ taxed, epf, bonus, bonusEpf }, i) => {
		const left = months.length - 1 - i;
		const epfNow = Math.min(epf, cap - counted);
		const bonusEpfNow = Math.min(bonusEpf, cap - counted - epfNow);
		const yearTax = (extra: Sen, extraEpf: Sen) => {
			const room = cap - counted - epfNow - extraEpf;
			const epfLater = left ? Math.min(Math.floor(room / left), epfNow) : 0;
			return taxOn(
				net +
					(taxed - epfNow) +
					(taxed - epfLater) * left +
					(extra - extraEpf) -
					personal,
				year,
				status,
			);
		};
		let pcb = 0;
		if (taxed > 0 || bonus > 0) {
			const raw = Math.floor((yearTax(0, 0) - deducted) / (left + 1));
			const usual = raw < PCB_MINIMUM ? 0 : raw;
			const onBonus = bonus
				? yearTax(bonus, bonusEpfNow) - (deducted + usual * (left + 1))
				: 0;
			// Rounded once, on the two together (§3.6).
			pcb = upToFiveSen(usual + (onBonus < PCB_MINIMUM ? 0 : onBonus));
		}
		net += taxed - epfNow + bonus - bonusEpfNow;
		counted += epfNow + bonusEpfNow;
		deducted += pcb;
		return pcb;
	});
}

/**
 * A steady salary's PCB for an average month: the year's tax ÷ 12, cut to the sen, rounded up to
 * the next 5 sen (docs/research/pcb.md §3.6). Not zeroed under `PCB_MINIMUM`: LHDN deducts nothing
 * in a month under it, but the months after take it in (§3.11), so the average stays the year's
 * figure. `pcbMonths` gives the 12 deductions themselves.
 */
export function pcbPayable(annualTax: Sen): Sen {
	return upToFiveSen(Math.floor(annualTax / 12));
}

/**
 * A steady salary's 12 months of PCB, January first, as LHDN's computerised method takes them
 * (docs/research/pcb.md §3.2 steps 5–8): each month the year's tax less what's been deducted and
 * the zakat taken so far, ÷ the months left, cut to the sen; nothing when that is under
 * `PCB_MINIMUM`, tested before zakat and rounding; less the month's zakat through payroll, never
 * below 0; rounded up to the next 5 sen, once.
 */
export function pcbMonths(
	annualTax: Sen,
	zakatByMonth: readonly Sen[] = Array(12).fill(0),
): Sen[] {
	let deducted = 0;
	let zakatSoFar = 0;
	return zakatByMonth.map((zakat, month) => {
		const raw = Math.floor(
			(annualTax - (zakatSoFar + deducted)) / (zakatByMonth.length - month),
		);
		const payable =
			raw < PCB_MINIMUM ? 0 : upToFiveSen(Math.max(0, raw - zakat));
		deducted += payable;
		zakatSoFar += zakat;
		return payable;
	});
}

/**
 * What PPZ counts for zakat in a year: the year's pay less EPF and PPZ's allowances (yourself,
 * each child, a wife). Never below 0.
 */
export function zakatCounted(
	salary: Sen,
	employeeEpf: Sen,
	year: Year,
	children = 0,
	wifeDeduction = false,
): Sen {
	const cfg = CONFIG[year];
	return Math.max(
		0,
		salary * 12 -
			cfg.zakatSelf -
			employeeEpf * 12 -
			cfg.zakatChild * children -
			(wifeDeduction ? cfg.zakatWife : 0),
	);
}

/** Zakat for the year: 2.5% of what's counted, once it reaches the year's nisab. */
export function zakatAnnual(
	salary: Sen,
	employeeEpf: Sen,
	year: Year,
	children = 0,
	wifeDeduction = false,
): Sen {
	const counted = zakatCounted(
		salary,
		employeeEpf,
		year,
		children,
		wifeDeduction,
	);
	return counted >= CONFIG[year].zakatNisab ? divHalfUp(counted, 40) : 0; // 2.5% = 1/40
}
