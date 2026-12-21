// The statutory rules, one function per scheme, ported from docs/research/data/v1-baseline.py
// and locked to it by tests/ (including the research script's golden cases).

import {
	CONFIG,
	EIS_BANDS,
	EPF_PART_A,
	EPF_PART_E,
	LATEST_YEAR,
	type SocsoBand,
	type Year,
} from "./data";
import { ceilToRinggit, divHalfUp, type Sen } from "./money";

export type MaritalStatus =
	| "single"
	| "married-spouse-not-working"
	| "married-spouse-working"
	| "divorced-or-widowed";

export const CATEGORY: Record<MaritalStatus, 1 | 2 | 3> = {
	single: 1,
	"married-spouse-not-working": 2,
	"married-spouse-working": 3,
	"divorced-or-widowed": 3,
};

/** EIS starts at this age. */
export const EIS_FROM_AGE = 18;
/** From this age: no employee EPF (employer 4%), SOCSO employment injury only, no EIS. */
export const AGE_60 = 60;
/**
 * SOCSO's second category also covers someone who first joined at this age or older, with no
 * contribution payable before it (Act 4, First Schedule; docs/research/socso.md §2.2). The
 * calculator doesn't ask when someone joined, so it uses the first category below AGE_60.
 */
export const SOCSO_SECOND_CATEGORY_IF_JOINED_FROM_AGE = 55;
/** EPF stops entirely at this age. */
export const EPF_STOPS_AT_AGE = 75;
/**
 * From this age EPF holds retirement savings in Akaun 55 and Akaun Emas, and every contribution
 * counts toward them; before it, Akaun Persaraan gets 75% (#61).
 */
export const EPF_ACCOUNTS_CHANGE_AT_AGE = 55;

/** Whether a value (say, one restored from storage) is a known marital status. */
export function isMaritalStatus(value: unknown): value is MaritalStatus {
	return typeof value === "string" && Object.hasOwn(CATEGORY, value);
}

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

/** EPF: Third Schedule lookup on max(salary, wage floor); formula above RM20,000. */
export function epf(
	salary: Sen,
	age: number,
	year: Year = LATEST_YEAR,
): Contribution {
	if (salary <= EPF_NONE_UP_TO || age >= EPF_STOPS_AT_AGE)
		return { employee: 0, employer: 0 };
	const base = Math.max(salary, CONFIG[year].epfWageFloor);
	const under60 = age < AGE_60;
	if (base <= EPF_FORMULA_ABOVE) {
		const table = under60 ? EPF_PART_A : EPF_PART_E;
		const row = table.find((r) => r.from <= base && base <= r.to);
		if (!row) throw new Error(`No EPF row for ${base} sen`);
		return { employee: row.employee, employer: row.employer };
	}
	// Above RM20,000: the total is rounded up, and the employee/employer split is provisional (EPF4).
	const bp = EPF_FORMULA_BP[under60 ? "partA" : "partE"];
	const total = ceilToRinggit(base, bp.employee + bp.employer);
	const employee = ceilToRinggit(base, bp.employee);
	return { employee, employer: total - employee };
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

/** Annual tax for a resident: (P - M) x R + B, row chosen on the whole-ringgit part of P. */
export function annualTax(input: TaxInput): Sen {
	const { salary, year, status = "single" } = input;
	const P = salary * 12 - reliefs(input);
	const row = taxRow(CONFIG[year].taxTable, P, (r) => r.M);
	if (!row) return 0;
	const onTop = Math.floor(((P - row.M) * row.rateBp) / 10000);
	return Math.max(0, onTop + row.B[CATEGORY[status]]);
}

/**
 * Below this a month, PCB isn't deducted (LHDN's PCB specification §E.2; Income Tax (Deduction
 * from Remuneration) Rules 1994, Schedule para 5(4)). docs/research/pcb.md §3.6.
 */
export const PCB_MINIMUM: Sen = 1000;

/**
 * A steady salary's PCB for an average month: the year's tax ÷ 12, cut to the sen, rounded up to
 * the next 5 sen (docs/research/pcb.md §3.6). Not zeroed under `PCB_MINIMUM`: LHDN deducts nothing
 * in a month under it, but the months after take it in (§3.11), so the average stays the year's
 * figure. `pcbMonths` gives the 12 deductions themselves.
 */
export function pcbPayable(annualTax: Sen): Sen {
	return Math.ceil(Math.floor(annualTax / 12) / 5) * 5;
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
			raw < PCB_MINIMUM ? 0 : Math.ceil(Math.max(0, raw - zakat) / 5) * 5;
		deducted += payable;
		zakatSoFar += zakat;
		return payable;
	});
}

/**
 * What PPZ counts for zakat in a year: the year's salary less EPF and PPZ's allowances (yourself,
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
