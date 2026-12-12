// The Tax relief page's working-out (spec #305, decided on #297): pure, in whole sen. It reads
// Salary's figures for the year and never changes them: the year's tax comes from Salary's own
// `annualTax()`, given through its `extraRelief` only what Salary's `reliefs()` doesn't already
// count. It counts what Salary already knows (#326): yourself, your spouse, your children, EPF,
// and the SOCSO and EIS relief Salary's PCB leaves out; and what the person paid in the year
// (#327), each relief up to its limit, joining through `extraRelief` the same way. Zakat isn't
// counted here yet: it comes with Commitments' zakat rule and the payroll question (#329).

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
import type { ReliefId } from "./ids";
import { fileRelief, reliefsFor } from "./reliefs";
import type { PaidEntry } from "./storage";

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

/**
 * One relief's limit as what's entered uses it ("Limits used", copy §9): facts only, never what's
 * left to spend. Every amount is whole sen for the year.
 */
export interface LimitUsed {
	relief: ReliefId;
	/** The relief's limit for the year. */
	cap: Sen;
	/** What counts against the limit, from every source: never above it. */
	used: Sen;
	/** What was entered above the limit, which isn't counted; 0 for none. */
	over: Sen;
	/**
	 * Within `used`, what Salary already counts: the EPF from the salary, on the EPF relief that
	 * voluntary EPF shares (s.49); 0 on every other relief.
	 */
	fromSalary: Sen;
	/** The entries added on the page for this relief, as entered. */
	entries: readonly PaidEntry[];
	/** Voluntary EPF above the EPF relief's limit, counted in this one: life insurance's (s.49). */
	spilled: Sen;
	/** Where voluntary EPF reaches into life insurance's limit, the two limits together; else null. */
	sharedCap: Sen | null;
}

/**
 * Each relief that what's entered uses, in the year's list order, against its limit. An entry for
 * a relief that isn't in the year's list, or that isn't entered as an amount (a yes or no, a
 * donation), counts nothing here. `epfFromSalary` is the EPF relief Salary already counts for the
 * year (0 without a salary).
 *
 * s.49 (#297.1): voluntary EPF shares the one EPF relief with the EPF from the salary; what's
 * above that relief's limit goes into the limit it overflows into (life insurance's), alongside
 * the life insurance entered there, and above both isn't counted.
 */
export function limitsUsed(
	year: Year,
	entries: readonly PaidEntry[],
	epfFromSalary: Sen,
): LimitUsed[] {
	const list = reliefsFor(year).filter(
		(r) => r.input === "amount" && r.cap !== null,
	);
	const paid = (id: ReliefId) => entries.filter((e) => e.relief === id);
	const sum = (each: readonly PaidEntry[]) =>
		each.reduce((total, e) => total + e.amount, 0);
	// What spills into each relief from one that overflows into it.
	const spills = new Map<ReliefId, { spilled: Sen; sharedCap: Sen }>();
	const rows = new Map<ReliefId, LimitUsed>();
	// The one relief that overflows is voluntary EPF (./reliefs.ts), whose own limit is the EPF
	// relief's, shared with the EPF from the salary.
	for (const relief of list) {
		if (!relief.overflow || relief.cap === null) continue;
		const own = paid(relief.id);
		if (own.length === 0) continue;
		const room = Math.max(0, relief.cap - epfFromSalary);
		const entered = sum(own);
		const inOwn = Math.min(entered, room);
		const spilled = entered - inOwn;
		const sharedCap = spilled > 0 ? relief.cap + relief.overflow.cap : null;
		if (spilled > 0 && sharedCap !== null)
			spills.set(relief.overflow.into, { spilled, sharedCap });
		const fromSalary = Math.min(epfFromSalary, relief.cap);
		rows.set(relief.id, {
			relief: relief.id,
			cap: relief.cap,
			used: fromSalary + inOwn,
			over: 0,
			fromSalary,
			entries: own,
			spilled: 0,
			sharedCap,
		});
	}
	for (const relief of list) {
		if (relief.overflow || relief.cap === null) continue;
		const own = paid(relief.id);
		const spill = spills.get(relief.id);
		if (own.length === 0 && !spill) continue;
		const entered = sum(own) + (spill?.spilled ?? 0);
		const used = Math.min(entered, relief.cap);
		rows.set(relief.id, {
			relief: relief.id,
			cap: relief.cap,
			used,
			over: entered - used,
			fromSalary: 0,
			entries: own,
			spilled: spill?.spilled ?? 0,
			sharedCap: spill?.sharedCap ?? null,
		});
	}
	return list.flatMap((relief) => {
		const row = rows.get(relief.id);
		return row ? [row] : [];
	});
}

/** What the limits used add to Salary's reliefs: each one's use, less what Salary counts already. */
export const addedRelief = (limits: readonly LimitUsed[]): Sen =>
	limits.reduce((total, l) => total + l.used - l.fromSalary, 0);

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
	/** Each relief what's entered uses, against its limit (Limits used). */
	limits: LimitUsed[];
	/** What the entries add to Salary's reliefs, each up to its limit: through `extraRelief`. */
	added: Sen;
}

/**
 * The year's figures from Salary's, with what was paid in the year (that year's entries only).
 * With no entries, the tax is Salary's own, but for the SOCSO and EIS relief.
 */
export function workOut(
	from: FromSalary,
	entries: readonly PaidEntry[] = [],
): TaxYear {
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
	const limits = limitsUsed(year, entries, epf);
	const added = addedRelief(limits);
	const taxAfter = annualTax({ ...input, extraRelief: socsoEis + added });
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
		limits,
		added,
	};
}
