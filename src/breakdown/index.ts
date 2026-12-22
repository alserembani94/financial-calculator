// The app's one calculator (spec #13 §7). Amounts are whole sen. It returns figures and reason
// codes; the screen supplies the words. Locked by tests/ to the research script.

import { CONFIG, isYear, LATEST_YEAR, YEARS, type Year } from "./data";
import {
	AGE_60,
	CATEGORY,
	type Details,
	EIS_FROM_AGE,
	EPF_STOPS_AT_AGE,
	isMaritalStatus,
	type MaritalStatus,
	type Options,
} from "./details";
import type { Sen } from "./money";
import { divHalfUp } from "./money";
import {
	annualTax,
	type Contribution,
	EPF_FORMULA_ABOVE,
	EPF_NONE_UP_TO,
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
	CHILDREN_MAX,
	checkDetails,
	DEFAULT_OPTIONS,
	type Details,
	type DetailsError,
	type DetailsInput,
	isComplete,
	type Options,
	SALARY_MAX,
	SALARY_MIN,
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

export type EpfReason = "wage-floor" | "above-20000" | "age-60" | "age-75";
export type SocsoReason = "ceiling" | "age-60";
export type EisReason = "ceiling" | "under-18" | "age-60";
export type PcbReason = "none" | "under-minimum" | "year-under-minimum";

export interface Part<Reason extends string> extends Contribution {
	/** Why the figure isn't the usual rate, in the order the rules apply. Empty when it is. */
	reasons: Reason[];
}

export interface Breakdown {
	grossSalary: Sen;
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
	reasons: "below-nisab"[];
}

const married = (status: MaritalStatus) =>
	status === "married-spouse-working" ||
	status === "married-spouse-not-working";

/** Works out the breakdown. Expects Details that pass `checkDetails`. */
export function breakdown(details: Details, options: Options): Breakdown {
	const { salary, age, status } = details;
	const { year } = options;
	const cfg = CONFIG[year];
	const children = CATEGORY[status] === 1 ? 0 : details.children;
	const optedOut = !options.skbbk;

	const e = epf(salary, age, year);
	const s = socso(salary, age, year, optedOut);
	const i = eis(salary, age);
	const tax = annualTax({
		salary,
		employeeEpf: e.employee,
		year,
		status,
		children,
	});
	const pcb = pcbPayable(tax);
	const totalDeductions = e.employee + s.employee + i.employee + pcb;
	const takeHome = salary - totalDeductions;

	const epfReasons: EpfReason[] = [];
	if (age >= EPF_STOPS_AT_AGE) epfReasons.push("age-75");
	else {
		if (age >= AGE_60) epfReasons.push("age-60");
		// Only when EPF really is worked out on the floor: at RM10 or less there's no EPF at all,
		// before the floor (rules.ts, epf.md §3.2).
		if (salary > EPF_NONE_UP_TO && salary < cfg.epfWageFloor)
			epfReasons.push("wage-floor");
		if (salary > EPF_FORMULA_ABOVE) epfReasons.push("above-20000");
	}
	const socsoReasons: SocsoReason[] = [];
	if (salary > cfg.socsoCeiling) socsoReasons.push("ceiling");
	if (age >= AGE_60) socsoReasons.push("age-60");
	const eisReasons: EisReason[] = [];
	if (age < EIS_FROM_AGE) eisReasons.push("under-18");
	else if (age >= AGE_60) eisReasons.push("age-60");
	else if (salary > cfg.eisCeiling) eisReasons.push("ceiling");

	const result: Breakdown = {
		grossSalary: salary,
		epf: { ...e, reasons: epfReasons },
		socso: {
			...s,
			skbbk:
				cfg.hasSkbbk && !optedOut
					? s.employee - socso(salary, age, year, true).employee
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
		employerCost: salary + e.employer + s.employer + i.employer,
	};

	if (options.zakat) {
		const wife = options.wifeDeduction && married(status);
		const annual = zakatAnnual(salary, e.employee, year, children, wife);
		const monthly = divHalfUp(annual, 12);
		const rebate = Math.min(annual, tax);
		result.zakat = {
			monthly,
			annual,
			leftAfterZakat: takeHome - monthly,
			rebate,
			notRefunded: annual - rebate,
			counted: zakatCounted(salary, e.employee, year, children, wife),
			nisab: cfg.zakatNisab,
			reasons: annual === 0 ? ["below-nisab"] : [],
		};
	}
	return result;
}

/** A year's facts the screen's wording names: its limits, and whether SOCSO includes SKBBK. */
export interface YearFacts {
	/** EPF is worked out on at least this wage. */
	minimumWage: Sen;
	/** Above this salary, EPF is 11% rounded up to the next ringgit. */
	epfRoundsUpAbove: Sen;
	socsoCeiling: Sen;
	eisCeiling: Sen;
	/** Whether SOCSO includes LINDUNG 24 Jam (SKBBK), and so whether it can be switched off. */
	hasSkbbk: boolean;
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
	};
}
