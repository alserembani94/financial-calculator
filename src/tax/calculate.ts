// The Tax relief page's working-out (spec #305, decided on #297): pure, in whole sen. It reads
// Salary's figures for the year and never changes them: the year's tax comes from Salary's own
// `annualTax()`, given through its `extraRelief` only what Salary's `reliefs()` doesn't already
// count. This first part (#326) counts what Salary already knows: yourself, your spouse, your
// children, EPF, and the SOCSO and EIS relief Salary's PCB leaves out. The reliefs the page adds
// later join through `extraRelief` the same way. Zakat isn't counted here yet: it comes with
// Commitments' zakat rule and the payroll question (#329).

import {
	breakdown,
	type Details,
	type Options,
	type Sen,
	type Year,
} from "#/breakdown";
import { CONFIG } from "#/breakdown/data";
import { rm } from "#/breakdown/money";
import {
	annualTax,
	CATEGORY,
	type MaritalStatus,
	reliefs,
} from "#/breakdown/rules";
import { fileRelief } from "./reliefs";

/** The SOCSO and EIS relief's limit for the year (ITA s.46(1)(n)), from the year file (#325). */
export function socsoEisCap(year: Year): Sen {
	const capRm = fileRelief(year, "socsoEis")?.capRm;
	if (capRm == null) throw new Error(`socsoEis has no cap in ${year}'s file`);
	return rm(capRm);
}

/** The Salary options the year's figures depend on: SKBBK. */
export type SalaryOptions = Pick<Options, "skbbk">;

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
}

/** Salary's figures for these Details under `year`'s rules, with the saved options. */
export function fromSalary(
	details: Details,
	options: SalaryOptions,
	year: Year,
): FromSalary {
	const b = breakdown(details, {
		...options,
		year,
		zakat: false,
		wifeDeduction: false,
	});
	return {
		year,
		salary: details.salary,
		status: details.status,
		children: CATEGORY[details.status] === 1 ? 0 : details.children,
		employeeEpf: b.epf.employee,
		socsoEis: b.socso.employee - b.socso.skbbk + b.eis.employee,
		pcb: b.pcb.amount,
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
	/** The reliefs above together, as Salary's `reliefs()` counts them with the SOCSO and EIS. */
	total: Sen;
}

/** The year's figures. */
export interface TaxYear {
	/** Salary's PCB a month. */
	pcb: Sen;
	/** Salary's PCB a month × 12. */
	pcbYear: Sen;
	/** The year's tax with every relief counted, never below 0. */
	taxAfter: Sen;
	/** PCB for the year less tax after reliefs, never below 0: never "pay more". */
	refund: Sen;
	counted: AlreadyCounted;
}

/** The year's figures from Salary's, with nothing else entered. */
export function workOut(from: FromSalary): TaxYear {
	const { year, salary, status, children, employeeEpf } = from;
	const cfg = CONFIG[year];
	const cap = socsoEisCap(year);
	const socsoEis = Math.min(from.socsoEis * 12, cap);
	const epf = Math.min(employeeEpf * 12, cfg.epfRelief);
	const spouse = CATEGORY[status] === 2 ? cfg.spouseRelief : null;
	const input = {
		salary,
		employeeEpf,
		year,
		status,
		children,
		extraRelief: socsoEis,
	};
	const taxAfter = annualTax(input);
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
			total: reliefs(input),
		},
	};
}
