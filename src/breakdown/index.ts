// The app's one calculator (spec #13 §7). Amounts are whole sen. It returns figures and reason
// codes; the screen supplies the words. Locked by tests/ to the research script.

import {
	CONFIG,
	isYear,
	LATEST_YEAR,
	LINDUNG_24_JAM_FROM,
	YEARS,
	type Year,
} from "./data";
import {
	AGE_60,
	CATEGORY,
	type Details,
	EIS_FROM_AGE,
	EPF_STOPS_AT_AGE,
	isMaritalStatus,
	type MaritalStatus,
	type Options,
	type OtherPay,
	varies,
} from "./details";
import type { Sen } from "./money";
import { divHalfUp } from "./money";
import {
	annualTax,
	type Contribution,
	EPF_FORMULA_ABOVE,
	eis,
	epf,
	PCB_MINIMUM,
	pcbMonths,
	pcbPayable,
	socso,
	zakatAnnual,
	zakatCounted,
} from "./rules";

export {
	AGE_MAX,
	AGE_MIN,
	type AllowanceKind,
	CHILDREN_MAX,
	checkDetails,
	DEFAULT_OPTIONS,
	type Details,
	type DetailsError,
	type DetailsInput,
	isComplete,
	type Options,
	OTHER_ALLOWANCES_MAX,
	OTHER_PAY_KIND_MAX,
	OTHER_PAY_MAX,
	type OtherPay,
	type OtherPayKind,
	SALARY_MAX,
	type VaryingKind,
	varies,
} from "./details";
export {
	PPZ_SOURCE,
	type Source,
	type SourceId,
	sources,
} from "./sources";
export type { MaritalStatus, Sen };
export {
	isMaritalStatus,
	isYear,
	LATEST_YEAR,
	PCB_MINIMUM,
	pcbMonths,
	pcbPayable,
	YEARS,
	type Year,
};

export type EpfReason = "above-20000" | "age-60" | "age-75";
export type SocsoReason = "ceiling" | "age-60";
export type EisReason = "ceiling" | "under-18" | "age-60";
export type PcbReason = "none" | "under-minimum" | "year-under-minimum";

export interface Part<Reason extends string> extends Contribution {
	/** Why the figure isn't the usual rate, in the order the rules apply. Empty when it is. */
	reasons: Reason[];
}

/**
 * A usual month's pay, and how much of it each deduction counts: not every kind of other pay is in
 * each (docs/research: epf.md §3.3, socso.md §2.4, eis.md §2.1, pcb.md §3.14).
 */
export interface CountedPay {
	/** The salary and all other pay. */
	total: Sen;
	/** EPF: not overtime, nor an allowance the person says EPF isn't taken from. */
	epf: Sen;
	/** SOCSO and EIS: the same, with overtime. */
	socsoEis: Sen;
	/** PCB: not the tax-free part of an allowance. */
	taxed: Sen;
}

export interface Breakdown {
	/** Basic monthly pay, without other pay. */
	grossSalary: Sen;
	pay: CountedPay;
	/** As `belowMinimumWage` says. */
	belowMinimumWage: boolean;
	epf: Part<EpfReason>;
	/** `skbbk` is the employee's LINDUNG 24 Jam share inside `employee` (0 when not included). */
	socso: Part<SocsoReason> & { skbbk: Sen };
	eis: Part<EisReason>;
	/**
	 * "none": no tax for the year. "under-minimum": some tax, but the year's tax ÷ 12 is under
	 * `PCB_MINIMUM`, so LHDN deducts nothing in such a month and takes it later in the year.
	 * "year-under-minimum": the whole year's tax is under `PCB_MINIMUM`, so no month reaches it
	 * and nothing is deducted all year (Atif, 2026-12-21). `amount` is still the average month.
	 */
	pcb: { amount: Sen; annualTax: Sen; reasons: PcbReason[] };
	totalDeductions: Sen;
	takeHome: Sen;
	/** What goes into the EPF account each month, from both sides. */
	intoEpf: Sen;
	employerCost: Sen;
	zakat?: Zakat;
}

export interface Zakat {
	monthly: Sen;
	annual: Sen;
	/** Take-home less the monthly zakat, for someone paying it themselves. */
	leftAfterZakat: Sen;
	/** Claimable as a tax rebate, up to the year's tax. */
	rebate: Sen;
	/** Zakat above the year's tax: not refunded. */
	notRefunded: Sen;
	/** What PPZ counts in the year, and the year's nisab it's measured against. */
	counted: Sen;
	nisab: Sen;
	/** The year that nisab was announced for: the year before, until PPZ announces this one's. */
	nisabFrom: Year;
	reasons: "below-nisab"[];
}

const married = (status: MaritalStatus) =>
	status === "married-spouse-working" ||
	status === "married-spouse-not-working";

/** The part of this pay that's taxed: all of it, or what's above its tax-free limit, if it has one. */
export function taxedPart(pay: OtherPay, year: Year): Sen {
	if (!("taxed" in pay) || pay.taxed) return pay.amount;
	const free = CONFIG[year].taxFreeMonthly;
	return pay.kind === "travel" || pay.kind === "childcare"
		? Math.max(0, pay.amount - free[pay.kind])
		: 0;
}

/** The one place other pay is added up for each deduction. */
export function countedPay(
	{ salary, otherPay }: Details,
	year: Year,
): CountedPay {
	const add = (part: (pay: OtherPay) => Sen) =>
		otherPay.reduce((sum, pay) => sum + part(pay), salary);
	return {
		total: add((pay) => pay.amount),
		epf: add((pay) =>
			pay.kind === "overtime" || ("epf" in pay && !pay.epf) ? 0 : pay.amount,
		),
		socsoEis: add((pay) => ("epf" in pay && !pay.epf ? 0 : pay.amount)),
		taxed: add((pay) => taxedPart(pay, year)),
	};
}

/**
 * Whether this pay is below the minimum wage, which is for basic pay: other pay doesn't lift a
 * salary over it. Someone with no salary and only commission has the same rate for the commission
 * (Minimum Wages Order 2024, P.U.(A) 376/2024, para 3(2)). No pay at all is no job, so it isn't.
 */
export function belowMinimumWage(
	{ salary, otherPay }: Pick<Details, "salary" | "otherPay">,
	year: Year,
): boolean {
	if (salary === 0 && otherPay.length === 0) return false;
	const commission = otherPay.find(({ kind }) => kind === "commission");
	return (salary || (commission?.amount ?? 0)) < CONFIG[year].epfWageFloor;
}

/** The same Details in a month without overtime and commission. */
export const withoutVarying = <D extends Pick<Details, "otherPay">>(
	details: D,
): D => ({
	...details,
	otherPay: details.otherPay.filter((pay) => !varies(pay)),
});

/** Works out the breakdown. Expects Details that pass `checkDetails`. */
export function breakdown(details: Details, options: Options): Breakdown {
	const { salary, age, status } = details;
	const { year } = options;
	const cfg = CONFIG[year];
	const children = CATEGORY[status] === 1 ? 0 : details.children;
	const optedOut = !options.skbbk;

	const pay = countedPay(details, year);
	const e = epf(pay.epf, age);
	const s = socso(pay.socsoEis, age, year, optedOut);
	const i = eis(pay.socsoEis, age);
	const tax = annualTax({
		salary: pay.taxed,
		employeeEpf: e.employee,
		year,
		status,
		children,
	});
	const pcb = pcbPayable(tax);
	const totalDeductions = e.employee + s.employee + i.employee + pcb;
	const takeHome = pay.total - totalDeductions;

	const epfReasons: EpfReason[] = [];
	if (age >= EPF_STOPS_AT_AGE) epfReasons.push("age-75");
	else {
		if (age >= AGE_60) epfReasons.push("age-60");
		if (pay.epf > EPF_FORMULA_ABOVE) epfReasons.push("above-20000");
	}
	const socsoReasons: SocsoReason[] = [];
	if (pay.socsoEis > cfg.socsoCeiling) socsoReasons.push("ceiling");
	if (age >= AGE_60) socsoReasons.push("age-60");
	const eisReasons: EisReason[] = [];
	if (age < EIS_FROM_AGE) eisReasons.push("under-18");
	else if (age >= AGE_60) eisReasons.push("age-60");
	else if (pay.socsoEis > cfg.eisCeiling) eisReasons.push("ceiling");

	const result: Breakdown = {
		grossSalary: salary,
		pay,
		belowMinimumWage: belowMinimumWage(details, year),
		epf: { ...e, reasons: epfReasons },
		socso: {
			...s,
			skbbk:
				cfg.hasSkbbk && !optedOut
					? s.employee - socso(pay.socsoEis, age, year, true).employee
					: 0,
			reasons: socsoReasons,
		},
		eis: { ...i, reasons: eisReasons },
		pcb: {
			amount: pcb,
			annualTax: tax,
			reasons:
				tax === 0
					? ["none"]
					: tax < PCB_MINIMUM
						? ["year-under-minimum"]
						: Math.floor(tax / 12) < PCB_MINIMUM
							? ["under-minimum"]
							: [],
		},
		totalDeductions,
		takeHome,
		intoEpf: e.employee + e.employer,
		employerCost: pay.total + e.employer + s.employer + i.employer,
	};

	if (options.zakat) {
		// PPZ counts overtime, commission and allowances, tax-free ones too (docs/research/zakat.md §2.1).
		const wife = options.wifeDeduction && married(status);
		const annual = zakatAnnual(pay.total, e.employee, year, children, wife);
		const monthly = divHalfUp(annual, 12);
		const rebate = Math.min(annual, tax);
		result.zakat = {
			monthly,
			annual,
			leftAfterZakat: takeHome - monthly,
			rebate,
			notRefunded: annual - rebate,
			counted: zakatCounted(pay.total, e.employee, year, children, wife),
			nisab: cfg.zakatNisab,
			nisabFrom: cfg.nisabFrom,
			reasons: annual === 0 ? ["below-nisab"] : [],
		};
	}
	return result;
}

/** A year's facts the screen's wording names: its limits, and whether SOCSO includes SKBBK. */
export interface YearFacts {
	/** A month's minimum wage for full-time work. */
	minimumWage: Sen;
	/** Above this salary, EPF is 11% rounded up to the next ringgit. */
	epfRoundsUpAbove: Sen;
	socsoCeiling: Sen;
	eisCeiling: Sen;
	/** Whether SOCSO includes LINDUNG 24 Jam (SKBBK), and so whether it can be switched off. */
	hasSkbbk: boolean;
	/** LINDUNG 24 Jam began partway through the year, so its early payslips didn't have it. */
	skbbkBegan: boolean;
}

/** The facts for a year. The thresholds live with the rules; the words live in the screen. */
export function yearFacts(year: Year): YearFacts {
	const cfg = CONFIG[year];
	return {
		minimumWage: cfg.epfWageFloor,
		epfRoundsUpAbove: EPF_FORMULA_ABOVE,
		socsoCeiling: cfg.socsoCeiling,
		eisCeiling: cfg.eisCeiling,
		hasSkbbk: cfg.hasSkbbk,
		skbbkBegan: LINDUNG_24_JAM_FROM.startsWith(`${year}-`),
	};
}
