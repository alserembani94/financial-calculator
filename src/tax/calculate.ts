// The Tax relief page's working-out (spec #305, decided on #297): pure, in whole sen. It reads
// Salary's figures for the year and never changes them: the year's tax comes from Salary's own
// `annualTax()`, given through its `extraRelief` only what Salary's `reliefs()` doesn't already
// count. This first part (#326) counts what Salary already knows: yourself, your spouse, your
// children, EPF, and the SOCSO and EIS relief Salary's PCB leaves out; and Salary's zakat as a
// rebate. The reliefs the page adds later join through `extraRelief` the same way.

import {
	breakdown,
	type Details,
	type Options,
	type Sen,
	type Year,
} from "#/breakdown";
import { CONFIG } from "#/breakdown/data";
import { rm } from "#/breakdown/money";
import { annualTax, CATEGORY, type MaritalStatus } from "#/breakdown/rules";

/**
 * The SOCSO and EIS relief's limit a year (ITA s.46(1)(n)), as Salary's own relief figures are
 * kept (`CONFIG`). Not read from the year's data file: its entry for this relief carries an open
 * question (SKBBK, #294), and the build keeps anything that isn't law out of the app's scripts.
 * A test holds it to each year file's `capRm`.
 */
export const SOCSO_EIS_CAP: Readonly<Record<Year, Sen>> = Object.freeze({
	2025: rm(350),
	2026: rm(350),
});

/** The Salary options the year's figures depend on: SKBBK, and zakat with the wife's deduction. */
export type SalaryOptions = Pick<Options, "skbbk" | "zakat" | "wifeDeduction">;

/**
 * What Salary works out for the year, the part the page needs: its own figures, never a copy of
 * its rules. Every amount is whole sen.
 */
export interface FromSalary {
	year: Year;
	/** Gross salary a month. */
	salary: Sen;
	status: MaritalStatus;
	/** Children under 18, as Salary counts them: 0 for a single person. */
	children: number;
	/** The employee's EPF a month. */
	employeeEpf: Sen;
	/**
	 * The employee's SOCSO (Act 4) without the LINDUNG 24 Jam (SKBBK) part, plus EIS, a month
	 * (#294: SKBBK stays out of the RM350 until LHDN confirms it counts).
	 */
	socsoEis: Sen;
	/** Salary's PCB a month. */
	pcb: Sen;
	/**
	 * Salary's zakat for the year when its zakat option is on and the income reaches the nisab;
	 * null otherwise, as nothing is due.
	 */
	zakat: Sen | null;
}

/** Salary's figures for these Details under `year`'s rules, with the saved options. */
export function fromSalary(
	details: Details,
	options: SalaryOptions,
	year: Year,
): FromSalary {
	const b = breakdown(details, { ...options, year });
	return {
		year,
		salary: details.salary,
		status: details.status,
		children: CATEGORY[details.status] === 1 ? 0 : details.children,
		employeeEpf: b.epf.employee,
		socsoEis: b.socso.employee - b.socso.skbbk + b.eis.employee,
		pcb: b.pcb.amount,
		zakat: b.zakat && b.zakat.annual > 0 ? b.zakat.annual : null,
	};
}

/** A relief used against its limit. */
export interface Used {
	used: Sen;
	cap: Sen;
}

/** What Salary already counts, row by row ("Already counted from Salary", copy §5). */
export interface AlreadyCounted {
	self: Sen;
	/** The spouse relief, only for a spouse with no income (category 2); null otherwise. */
	spouse: Sen | null;
	/** Each child's relief and how many; null without children. */
	children: { count: number; each: Sen; total: Sen } | null;
	/** EPF from the salary for the year, against the EPF relief's limit. */
	epf: Used;
	/** SOCSO and EIS for the year, against the RM350: the one row Salary's PCB leaves out. */
	socsoEis: Used;
	/** The reliefs above together. Zakat isn't one: it comes off the tax, not the income. */
	total: Sen;
}

/** The year's figures. */
export interface TaxYear {
	/** Salary's PCB a month. */
	pcb: Sen;
	/** Salary's PCB a month × 12. */
	pcbYear: Sen;
	/** The year's tax with every relief counted, less zakat, never below 0. */
	taxAfter: Sen;
	/** PCB for the year less tax after reliefs, never below 0: never "pay more". */
	refund: Sen;
	counted: AlreadyCounted;
	/** Salary's zakat for the year, taken off the tax as a rebate; null when Salary's option is off. */
	zakat: Sen | null;
}

/** The year's figures from Salary's, with nothing else entered. */
export function workOut(from: FromSalary): TaxYear {
	const { year, salary, status, children, employeeEpf } = from;
	const cfg = CONFIG[year];
	const cap = SOCSO_EIS_CAP[year];
	const socsoEis = Math.min(from.socsoEis * 12, cap);
	const epf = Math.min(employeeEpf * 12, cfg.epfRelief);
	const spouse = CATEGORY[status] === 2 ? cfg.spouseRelief : null;
	const tax = annualTax({
		salary,
		employeeEpf,
		year,
		status,
		children,
		extraRelief: socsoEis,
	});
	const taxAfter = Math.max(0, tax - (from.zakat ?? 0));
	const pcbYear = from.pcb * 12;
	return {
		pcb: from.pcb,
		pcbYear,
		taxAfter,
		refund: Math.max(0, pcbYear - taxAfter),
		counted: {
			self: cfg.selfRelief,
			spouse,
			children:
				children > 0
					? {
							count: children,
							each: cfg.childRelief,
							total: cfg.childRelief * children,
						}
					: null,
			epf: { used: epf, cap: cfg.epfRelief },
			socsoEis: { used: socsoEis, cap },
			total:
				cfg.selfRelief +
				(spouse ?? 0) +
				cfg.childRelief * children +
				epf +
				socsoEis,
		},
		zakat: from.zakat,
	};
}
