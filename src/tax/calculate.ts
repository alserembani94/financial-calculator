// The Tax relief page's working-out (spec #305, decided on #297): pure, in whole sen. It reads
// Salary's figures for the year and never changes them: the year's tax comes from Salary's own
// `annualTax()`, given through its `extraRelief` only what Salary's `reliefs()` doesn't already
// count. It counts what Salary already knows (#326): yourself, your spouse, your children, EPF,
// and the SOCSO and EIS relief Salary's PCB leaves out; and what the person paid in the year
// (#327), each relief up to its limit, joining through `extraRelief` the same way; and (#329)
// donations, the TP1 answer, and zakat as a rebate, counted once by Commitments' calculation; and (#330)
// the Commitments lines answered on the page, each under its relief beside what's added there; and
// (#331) a first home's loan interest from a house loan's row, up to its price band's limit; and
// (#328) Other reliefs, a kind's sub-limit, a registered disabled person's yes, alimony sharing the
// spouse relief's limit, and an entry that isn't a relief in the chosen year, counting nothing.
//
// A registered disabled person's relief and PCB (#328): payroll counts it in PCB without Form TP1
// (Du, Su) once the employer knows. Salary doesn't ask, so Salary's PCB leaves it out. The page
// counts it in PCB (`inPcbWithoutTp1`, "withoutTp1"), as payroll does, and says so on the result:
// that never overstates the refund. Were the employer not told, PCB was higher and more comes back,
// which the line says as a fact.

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
	pcbMonths,
	pcbPayable,
	personalReliefs,
	reliefs,
	taxOn,
	taxRow,
} from "#/breakdown/rules";
import {
	acrossYear,
	eachZakat,
	type Line,
	type SalaryPaid,
	type ZakatInYear,
	type ZakatPaid,
	zakatInYear,
} from "#/commitments";
import { asksPaid, type ReliefId } from "./ids";
import type { Source } from "./lines";
import {
	fileRelief,
	RELIEF_LISTS,
	reliefFor,
	reliefsFor,
	spouseRebate,
	taxBrackets,
	type YearReliefs,
} from "./reliefs";
import type { Tp1Answer, ZakatEntry } from "./storage";
import type { KindId } from "./wording";

/** The SOCSO and EIS relief's limit for the year (ITA s.46(1)(n)), from the year file (#325). */
export function socsoEisCap(year: Year): Sen {
	const capRm = fileRelief(year, "socsoEis")?.capRm;
	if (capRm == null) throw new Error(`socsoEis has no cap in ${year}'s file`);
	return rm(capRm);
}

/**
 * LINDUNG 24 Jam's own relief limit (ITA s.46(1)(n)(ii)), from the year file: 0 before 2027, when
 * only the one SOCSO and EIS limit was there. Whether what's above it can use room under the SOCSO
 * and EIS limit isn't stated, so it doesn't: never overstate the refund.
 */
export const lindungCap = (year: Year): Sen =>
	rm(fileRelief(year, "socsoEis")?.nonEmploymentInjury?.capRm ?? 0);

/**
 * The Salary options the year's figures depend on: SKBBK, and Salary's zakat option with its
 * wife's deduction (#329), both off when not given.
 */
export type SalaryOptions = Pick<Options, "skbbk"> &
	Partial<Pick<Options, "zakat" | "wifeDeduction">>;

/**
 * What Salary works out for the year, the part the page needs: its own figures, never a copy of
 * its rules. Every amount is whole sen.
 */
export interface FromSalary {
	year: Year;
	/** Taxed pay a month: the salary with other pay, less an allowance's tax-free part (#561). */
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
	/** The LINDUNG 24 Jam (SKBBK) part of SOCSO a month, which has its own limit from 2027. */
	lindung: Sen;
	/** Salary's PCB a month. */
	pcb: Sen;
	/**
	 * Salary's zakat a month, when its zakat option is on and zakat is due (#329): what Commitments
	 * counts as Salary's zakat line; null otherwise.
	 */
	zakat: Sen | null;
	/** The same for the year, as Salary shows it: what's paid when it's once a year (#657). */
	zakatYear: Sen | null;
}

/** Salary's figures for these Details under `year`'s rules, with the saved options. */
export function fromSalary(
	details: Details,
	options: SalaryOptions,
	year: Year,
): FromSalary {
	const b = breakdown(details, {
		skbbk: options.skbbk,
		year,
		zakat: options.zakat ?? false,
		wifeDeduction: options.wifeDeduction ?? false,
	});
	return {
		year,
		salary: b.pay.taxed,
		status: details.status,
		children: CATEGORY[details.status] === 1 ? 0 : details.children,
		employeeEpf: b.epf.employee,
		socsoEis: b.socso.employee - b.socso.skbbk + b.eis.employee,
		lindung: b.socso.skbbk,
		pcb: b.pcb.amount,
		zakat: b.zakat && b.zakat.monthly > 0 ? b.zakat.monthly : null,
		zakatYear: b.zakat?.annual ?? null,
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
	/** SOCSO and EIS for the year, against the RM350: Salary's PCB leaves it out. */
	socsoEis: Used;
	/** LINDUNG 24 Jam for the year, against its own limit: also left out. Null without one. */
	lindung: Used | null;
	/** The reliefs above together, as Salary's `reliefs()` counts them with what it leaves out. */
	total: Sen;
}

// --- Where an entry counts in a year (#328) ----------------------------------------------------

/**
 * Where an entry counts in a year's list (#293.5): under its relief, or, for a kind that moved
 * that year (`kindMoves`), under the relief it moved to; null where it isn't a relief that year
 * ("Not a relief in {year}"): its relief isn't in the list, or its kind isn't one the relief has.
 * An entry without a kind (one saved before kinds were asked) counts against its relief's own
 * limit only. Takes the year's list, so a move can be tested with a list of its own.
 */
export function placeIn(
	list: YearReliefs,
	entry: Pick<Source, "relief" | "kind">,
): ReliefId | null {
	const moved = entry.kind ? list.kindMoves[entry.kind] : undefined;
	const id = moved ?? entry.relief;
	const relief = list.reliefs.find((r) => r.id === id);
	if (!relief) return null;
	if (entry.kind && !relief.kinds.some((k) => k.id === entry.kind)) return null;
	return id;
}

/** Whether an entry counts in the year: false shows "Not a relief in {year}". */
export const countsIn = (
	year: Year,
	entry: Pick<Source, "relief" | "kind">,
): boolean => placeIn(RELIEF_LISTS[year], entry) !== null;

/**
 * What counts in the year, each where it counts: an entry that isn't a relief that year is left
 * out, and one whose kind moved is filed under its new relief. The entry itself is kept as it is
 * (a copy, never a change to the one given), so it still shows under the name it was added with.
 */
export function inYear(
	year: Year,
	sources: readonly Source[],
	list: YearReliefs = RELIEF_LISTS[year],
): Source[] {
	return sources.flatMap((source) => {
		const relief = placeIn(list, source);
		if (relief === null) return [];
		return [relief === source.relief ? source : { ...source, relief }];
	});
}

/** A kind's sub-limit as its entries use it (#328, copy §9). */
export interface SubLimitUsed {
	kind: KindId;
	cap: Sen;
	/** What counts of the kind's entries: never above its sub-limit. */
	used: Sen;
	/** What was entered for the kind above its sub-limit, which isn't counted. */
	over: Sen;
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
	/** What was entered above the limit, or above a kind's sub-limit, which isn't counted; 0 for none. */
	over: Sen;
	/**
	 * Within `used`, what Salary already counts: the EPF from the salary, on the EPF relief that
	 * voluntary EPF shares (s.49); the spouse relief, on alimony's, which shares its limit
	 * (s.47(3)); 0 on every other relief. `fromSalaryOf` says which.
	 */
	fromSalary: Sen;
	fromSalaryOf: "epf" | "spouse" | null;
	/**
	 * What counts toward it, as entered: the entries added on the page, then the answered
	 * Commitments lines' figures (#330), each listed under its relief.
	 */
	entries: readonly Source[];
	/** Voluntary EPF above the EPF relief's limit, counted in this one: life insurance's (s.49). */
	spilled: Sen;
	/** Where voluntary EPF reaches into life insurance's limit, the two limits together; else null. */
	sharedCap: Sen | null;
	/** Each kind with a sub-limit that its entries use (#328): shown once reached (#293.3). */
	subLimits: readonly SubLimitUsed[];
	/** A relief answered yes or no (a registered disabled person's): a fixed amount, not a limit. */
	fixed: boolean;
	/**
	 * A disabled spouse's relief answered yes where spouse relief doesn't apply to the status saved
	 * on Salary (s.47(1)(b): no spouse at home, or a spouse assessed separately): it counts nothing.
	 */
	notApplied: boolean;
}

/** What Salary's saved details tell the limits (none without a salary). */
export interface SalaryFacts {
	/** The EPF relief Salary already counts for the year. */
	epf: Sen;
	/** The spouse relief Salary already counts: a spouse at home (category 2); else 0. */
	spouse: Sen;
}

/**
 * Each relief that what's entered uses, in the year's list order, against its limit. An entry for
 * a relief that isn't in the year's list counts nothing here (`inYear`); donations count apart
 * (`donationsIn`). `epfFromSalary` is the EPF relief Salary already counts for the year (0 without
 * a salary); `salary` is what else Salary's details say, null without a salary.
 *
 * s.49 (#297.1): voluntary EPF shares the one EPF relief with the EPF from the salary; what's
 * above that relief's limit goes into the limit it overflows into (life insurance's), alongside
 * the life insurance entered there, and above both isn't counted.
 *
 * Sub-limits (#328): a kind with its own sub-limit (dental, up-skilling courses) counts up to it,
 * and the relief's kinds together up to the relief's limit.
 *
 * Yes or no (#328): a registered disabled person's relief is its fixed amount, once however often
 * it's answered. A disabled spouse's counts only where spouse relief applies (s.47(1)(b)): with a
 * salary, a spouse at home (category 2); without one, the page can't tell, so it's listed as
 * answered, and nothing is worked out without a salary anyway.
 *
 * Alimony (s.47(3)): shares the spouse relief's limit, so the spouse relief Salary counts uses it
 * first.
 */
export function limitsUsed(
	year: Year,
	all: readonly Source[],
	epfFromSalary: Sen,
	salary: { spouse: Sen } | null = null,
): LimitUsed[] {
	const entries = inYear(year, all);
	// A relief counted from a Commitments line only (a first home's loan interest, #331) has its
	// line's limit: the price band's. With two such lines, the lower one (never overstate).
	const list = reliefsFor(year)
		.filter(
			(r) =>
				(r.input === "amount" || r.input === "line" || r.input === "yesNo") &&
				r.cap !== null,
		)
		.map((r) => {
			if (r.input !== "line") return r;
			const caps = entries.flatMap((e) =>
				e.relief === r.id && e.cap !== undefined ? [e.cap] : [],
			);
			return caps.length > 0 ? { ...r, cap: Math.min(...caps) } : r;
		});
	const paid = (id: ReliefId) => entries.filter((e) => e.relief === id);
	const sum = (each: readonly Source[]) =>
		each.reduce((total, e) => total + e.amount, 0);
	const blank = {
		over: 0,
		fromSalary: 0,
		fromSalaryOf: null,
		spilled: 0,
		sharedCap: null,
		subLimits: [],
		fixed: false,
		notApplied: false,
	} as const;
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
			...blank,
			relief: relief.id,
			cap: relief.cap,
			used: fromSalary + inOwn,
			fromSalary,
			fromSalaryOf: "epf",
			entries: own,
			sharedCap,
		});
	}
	for (const relief of list) {
		if (relief.overflow || relief.cap === null) continue;
		const own = paid(relief.id);
		const spill = spills.get(relief.id);
		if (own.length === 0 && !spill) continue;
		if (relief.input === "yesNo") {
			const notApplied =
				relief.id === "disabledSpouse" &&
				salary !== null &&
				salary.spouse === 0;
			rows.set(relief.id, {
				...blank,
				relief: relief.id,
				cap: relief.cap,
				used: notApplied ? 0 : relief.cap,
				entries: own,
				fixed: true,
				notApplied,
			});
			continue;
		}
		// Each kind with a sub-limit counts up to it; the rest as entered.
		const subLimits = relief.kinds.flatMap((kind): SubLimitUsed[] => {
			if (kind.cap === null) return [];
			const ofKind = own.filter((e) => e.kind === kind.id);
			if (ofKind.length === 0) return [];
			const entered = sum(ofKind);
			const used = Math.min(entered, kind.cap);
			return [{ kind: kind.id, cap: kind.cap, used, over: entered - used }];
		});
		const subOver = subLimits.reduce((total, k) => total + k.over, 0);
		const typed = sum(own) + (spill?.spilled ?? 0);
		// Alimony shares the spouse relief's limit (s.47(3)): what Salary counts of it comes first.
		const fromSalary =
			relief.id === "alimony" && salary !== null
				? Math.min(salary.spouse, relief.cap)
				: 0;
		const room = relief.cap - fromSalary;
		const inOwn = Math.min(typed - subOver, room);
		rows.set(relief.id, {
			...blank,
			relief: relief.id,
			cap: relief.cap,
			used: fromSalary + inOwn,
			over: typed - inOwn,
			fromSalary,
			fromSalaryOf: fromSalary > 0 ? "spouse" : null,
			entries: own,
			spilled: spill?.spilled ?? 0,
			sharedCap: spill?.sharedCap ?? null,
			subLimits,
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

// --- Donations (#329) -------------------------------------------------------------------------

/**
 * The year's donations (#293): to an LHDN-approved body, up to 10% of the salary for the year (the
 * page has no other income), and to the government or a local council, with no limit. Taken off
 * the year's income before reliefs; they only count when the person files, never in PCB.
 */
export interface Donations {
	/** Entered to approved bodies, as typed. */
	approved: Sen;
	/** Their limit, 10% of the salary for the year; null without a salary. */
	approvedCap: Sen | null;
	/** What counts of them: up to the limit; 0 without a salary, when there's no tax to show. */
	approvedUsed: Sen;
	/** Entered to the government or a local council: it all counts. */
	government: Sen;
	/** What comes off the year's income: both together. */
	counted: Sen;
	/** The entries to approved bodies, as entered, with Commitments lines answered so (#330). */
	approvedEntries: readonly Source[];
	/** The entries to the government or a local council, as entered, with Commitments lines. */
	governmentEntries: readonly Source[];
}

/**
 * The donations entered for a year. `salary` is the salary a month, or null without one. An entry
 * without a choice (none can be saved without one) counts nothing.
 */
export const donationsIn = (
	year: Year,
	entries: readonly Source[],
	salary: Sen | null,
): Donations =>
	donationsFrom(year, entries, salary === null ? null : salary * 12);

/** The same from the year's income, for a year whose pay changes (#584). */
function donationsFrom(
	year: Year,
	entries: readonly Source[],
	income: Sen | null,
): Donations {
	const own = (choice: string) =>
		entries.filter((e) => e.relief === "donations" && e.donation === choice);
	const sum = (each: readonly Source[]) =>
		each.reduce((total, e) => total + e.amount, 0);
	const approvedEntries = own("approvedBody");
	const governmentEntries = own("government");
	const approved = sum(approvedEntries);
	const government = sum(governmentEntries);
	const bp = reliefFor(year, "donations")?.choices.find(
		(c) => c.id === "approvedBody",
	)?.shareOfIncomeBp;
	if (bp == null) throw new Error(`No limit for approved donations in ${year}`);
	const approvedCap =
		income === null ? null : Math.floor((income * bp) / 10_000);
	const approvedUsed =
		approvedCap === null ? 0 : Math.min(approved, approvedCap);
	return {
		approved,
		approvedCap,
		approvedUsed,
		government,
		counted: approvedUsed + government,
		approvedEntries,
		governmentEntries,
	};
}

// --- Zakat (#329) -----------------------------------------------------------------------------

/** A zakat in the year, with the year's own figure in place of Commitments' or Salary's (#655). */
export interface YearsZakat extends ZakatInYear {
	/** What it comes to from Commitments, or from Salary for Salary's. */
	unchanged: Sen;
	/** Its figure was changed for this year, so RM 0 is an answer: it wasn't paid. */
	changed: boolean;
}

/** Zakat for the year, each kind counted once (#297.3): a rebate, taken off the tax itself. */
export interface ZakatYear {
	/** Each zakat with its months of the year, Salary's first. */
	each: readonly YearsZakat[];
	/** Zakat paid once in the year (#656), whole. */
	once: readonly ZakatEntry[];
	/** All of it: the three parts below together. */
	year: Sen;
	/** Through the employer, so PCB is already lower by it. */
	payroll: Sen;
	/** The same, in each month of the year, January first. */
	payrollByMonth: readonly Sen[];
	/** Paid by the person: it comes off the tax when they file. */
	self: Sen;
	/** Not answered yet: it counts nothing to a refund, which is never overstated. */
	unanswered: Sen;
}

/** How zakat paid once is paid (#656): by the person where it isn't asked; null until answered. */
export const oncePaid = ({
	zakatKind,
	zakatPaid,
}: ZakatEntry): ZakatPaid | null =>
	asksPaid(zakatKind) ? (zakatPaid ?? null) : "self";

/**
 * The year's zakat for the page, from the one calculation every page reads (`eachZakat`, #650),
 * split by how each is paid (#653); null without any. A zakat comes to the same for the year
 * however it's paid. `changedTo` gives a zakat's own figure for the year (#655), Salary's for a null
 * line: spread over the 12 months, as zakat that isn't monthly is. So is zakat paid once (`once`,
 * #656) through the employer.
 */
export function zakatFor(
	year: Year,
	salaryZakat: Sen | null,
	lines: readonly Line[],
	salaryPaid: SalaryPaid | null = null,
	changedTo: (line: Line | null) => Sen | null | undefined = () => null,
	once: readonly ZakatEntry[] = [],
	salaryYear: Sen | null = null,
): ZakatYear | null {
	const each = zakatInYear(
		eachZakat(lines, salaryZakat, salaryPaid, salaryYear),
		year,
	)
		.map((zakat): YearsZakat => {
			const figure = changedTo(zakat.line) ?? null;
			if (figure === null)
				return { ...zakat, unchanged: zakat.year, changed: false };
			return {
				...zakat,
				byMonth: acrossYear(figure),
				year: figure,
				unchanged: zakat.year,
				changed: true,
			};
		})
		.filter((zakat) => zakat.year > 0 || zakat.changed);
	if (each.length + once.length === 0) return null;
	const all = [
		...each,
		...once.map((entry) => ({
			paid: oncePaid(entry),
			byMonth: acrossYear(entry.amount),
			year: entry.amount,
		})),
	];
	const paid = (how: ZakatPaid | null) =>
		all.filter((zakat) => zakat.paid === how);
	const total = (some: readonly Pick<ZakatInYear, "year">[]) =>
		some.reduce((sum, zakat) => sum + zakat.year, 0);
	return {
		each,
		once,
		year: total(all),
		payroll: total(paid("payroll")),
		payrollByMonth: Array.from({ length: 12 }, (_, month) =>
			paid("payroll").reduce((sum, { byMonth }) => sum + byMonth[month], 0),
		),
		self: total(paid("self")),
		unanswered: total(paid(null)),
	};
}

/**
 * A refund under this is rounding, so it's none (#653): each month's PCB is rounded up to 5 sen, the
 * last one too, and zakat that isn't monthly leaves its odd sen to December (`zakatInYear`). So the
 * year's PCB can pass the tax by a few sen with nothing to come back.
 */
const REFUND_MIN: Sen = 10;

// --- The year's figures -----------------------------------------------------------------------

/** What the person answered for the year (#329), and the zakat the page found. */
export interface Answers {
	/** None, No and Not sure all count as No. */
	tp1?: Tp1Answer;
	zakat?: ZakatYear | null;
}

/** "How this is worked out" (copy §10): each step, in whole sen. */
export interface Working {
	/** Salary for the year: a month × 12. */
	salaryYear: Sen;
	/** Less donations. */
	donations: Sen;
	/** Total income: the salary for the year less donations. */
	totalIncome: Sen;
	/** Less tax reliefs: Salary's, SOCSO and EIS, and what was paid in the year. */
	reliefs: Sen;
	/** Chargeable income, never below 0. */
	chargeable: Sen;
	/** Tax at the year's rates, before rebates. */
	taxAtRates: Sen;
	/** Less rebates: the RM400 (RM800 with a spouse at home) and zakat, as far as the tax goes. */
	rebates: Sen;
	/**
	 * Which rebates are in `rebates`, for its label: the RM400 ("self") or RM800 ("withSpouse")
	 * when it takes anything off, null when not; and whether zakat does.
	 */
	rebateParts: { personal: "self" | "withSpouse" | null; zakat: boolean };
}

/** The year's figures. */
export interface TaxYear {
	/** PCB a month: Salary's, or with every TP1 relief when TP1 is Yes; before payroll zakat. */
	pcb: Sen;
	/**
	 * Where `pcb` comes from: Salary's own; worked out with the reliefs on Form TP1 (TP1 Yes); or
	 * worked out with the reliefs PCB counts without TP1 (a disabled person's), so not Salary's.
	 */
	pcbFrom: "salary" | "tp1" | "withoutTp1";
	/**
	 * A registered disabled person's relief counts (CR328-2): payroll counts it in PCB only once the
	 * employer knows, TP1 or not (it has no TP1 item), so the result says so either way.
	 */
	disabledInPcb: boolean;
	/**
	 * PCB for the year: the 12 months LHDN's method deducts on `pcb`'s tax, each less that month's
	 * zakat taken through payroll, never below 0 (`pcbMonths`).
	 */
	pcbYear: Sen;
	/** The year's tax with every relief, donation and rebate counted, never below 0. */
	taxAfter: Sen;
	/** PCB for the year less tax after reliefs, never below 0 (never "pay more"), nor only rounding. */
	refund: Sen;
	counted: AlreadyCounted;
	/** Each relief what's entered uses, against its limit (Limits used). */
	limits: LimitUsed[];
	/** What the entries add to Salary's reliefs, each up to its limit: through `extraRelief`. */
	added: Sen;
	donations: Donations;
	/** TP1 answered Yes. */
	tp1: boolean;
	/** The year's zakat, each counted once, and how it's paid; null without any. */
	zakat: ZakatYear | null;
	/** Zakat taken off the tax as a rebate, before the tax's floor at 0: all that's answered. */
	zakatRebate: Sen;
	/**
	 * The zakat rebate is at least the tax before it (#439): zakat alone brings the tax to RM 0, so
	 * more reliefs don't change the refund. False with no tax before zakat: zakat isn't why.
	 */
	zakatCoversTax: boolean;
	/** The zakat rebate is more than the tax before it (#631): the rest isn't refunded. */
	zakatOverTax: boolean;
	/**
	 * The spouse rebate alimony earns (s.6A(2)(c), CR328-3) outside category 2, at chargeable income
	 * of RM35,000 or less, as far as the tax goes; 0 otherwise. Not in PCB: Salary's table has it for
	 * a spouse at home only.
	 */
	alimonyRebate: Sen;
	working: Working;
}

/** Tax at the year's rates on chargeable income `P`, before rebates: the row as `annualTax()` picks it. */
export function taxAtRates(year: Year, P: Sen): Sen {
	const row = taxRow(taxBrackets(year), P, (b) => b.above);
	if (!row) return 0;
	return (
		Math.floor(((P - row.above) * row.rateBp) / 10_000) + row.taxAtLowerBound
	);
}

/** What a year's pay came to, for its tax: Salary's month × 12, or Pay changes' 12 months (#584). */
export interface YearPaid {
	year: Year;
	status: MaritalStatus;
	children: number;
	/** Taxed pay. */
	taxed: Sen;
	/** The employee's EPF. */
	epf: Sen;
	/** SOCSO without LINDUNG 24 Jam, plus EIS. */
	socsoEis: Sen;
	/** The LINDUNG 24 Jam part of SOCSO. */
	lindung: Sen;
}

/**
 * The year's tax on what was paid, with every relief and donation entered, before zakat. One rule
 * for Tax relief, whose pay is the same all year, and Pay changes, whose isn't (#584).
 */
export function taxWith(
	{ year, status, children, ...paid }: YearPaid,
	entries: readonly Source[],
	tp1: boolean,
) {
	const cfg = CONFIG[year];
	const socsoEis = Math.min(paid.socsoEis, socsoEisCap(year));
	const lindung = Math.min(paid.lindung, lindungCap(year));
	const epf = Math.min(paid.epf, cfg.epfRelief);
	const spouse = CATEGORY[status] === 2 ? cfg.spouseRelief : null;
	const limits = limitsUsed(year, entries, epf, { spouse: spouse ?? 0 });
	const added = addedRelief(limits);
	const donations = donationsFrom(year, inYear(year, entries), paid.taxed);
	/** Every relief, donations apart. */
	const allReliefs =
		epf + personalReliefs(year, status, children) + socsoEis + lindung + added;
	const income = paid.taxed - donations.counted - allReliefs;
	const tax = taxOn(income, year, status);
	const atRates = taxAtRates(year, income);
	// The RM400 (RM800) is inside `tax`, Salary's: its table takes it off only up to RM35,000 of
	// chargeable income, so the tax being below the tax at rates says the rebate band applies.
	const personal = atRates - tax > 0;
	// Alimony allowed under s.47 earns the spouse rebate too (s.6A(2)(c); the year file's
	// `rebates.spouse`). Category 2 has it in Salary's table already; one spouse rebate only.
	const alimony = limits.find((l) => l.relief === "alimony");
	const alimonyRebate =
		personal &&
		CATEGORY[status] !== 2 &&
		alimony !== undefined &&
		alimony.used - alimony.fromSalary > 0
			? Math.min(spouseRebate(year), tax)
			: 0;
	// What PCB counts of what's entered: with TP1, every relief (each one the page takes, but
	// donations, has a TP1 item: reliefs.test.ts checks it), SOCSO, EIS and LINDUNG 24 Jam; without, only a
	// relief PCB counts anyway.
	const inPcb = limits.filter(
		(l) => reliefFor(year, l.relief)?.inPcbWithoutTp1,
	);
	const pcbRelief = tp1 ? added + socsoEis + lindung : addedRelief(inPcb);
	return {
		socsoEis,
		lindung,
		epf,
		spouse,
		limits,
		added,
		donations,
		allReliefs,
		tax,
		atRates,
		personal,
		alimonyRebate,
		/** The rebates are pooled, never above the tax (s.6A(4)). */
		beforeZakat: Math.max(0, tax - alimonyRebate),
		/** The relief PCB takes off the year beyond Salary's own. */
		pcbRelief,
		disabledInPcb: addedRelief(inPcb) > 0,
	};
}

/**
 * The year's figures from Salary's, with what was paid in the year (that year's entries only, and
 * the answered Commitments lines' figures for it, ./lines.ts `commitmentSources`) and the year's
 * answers. With nothing entered or answered, the tax is Salary's own, but for the SOCSO
 * and EIS relief.
 *
 * - Donations come off the income before reliefs (`donationsIn`), through the same `extraRelief`.
 * - TP1 Yes (#297.4): PCB a month is worked out as Salary works it (`pcbPayable(annualTax())`)
 *   with every relief TP1 can carry (all but donations) and SOCSO and EIS, so a refund comes only
 *   from donations and zakat paid outside payroll. A relief PCB counts without TP1
 *   (`inPcbWithoutTp1`) is in PCB either way.
 * - Zakat is a rebate, counted once. Taken off PCB by the employer (through payroll, or declared
 *   on Form TP1, CR329-1), each month's PCB is lower by that month's zakat, never below 0, as
 *   payroll does (`pcbMonths`), and the tax after reliefs is lower by the year's zakat, so it adds nothing to the
 *   refund. Paid by the person, the tax after reliefs is lower by the same year's zakat. Not yet
 *   answered, it counts nothing: never overstate the refund.
 */
export function workOut(
	from: FromSalary,
	entries: readonly Source[] = [],
	answers: Answers = {},
): TaxYear {
	const { year, salary, status, children, employeeEpf } = from;
	const cfg = CONFIG[year];
	const input = { salary, employeeEpf, year, status, children };
	const tp1 = answers.tp1 === "yes";
	const {
		socsoEis,
		lindung,
		epf,
		spouse,
		limits,
		added,
		donations,
		allReliefs,
		tax,
		atRates,
		personal,
		alimonyRebate,
		beforeZakat,
		pcbRelief,
		disabledInPcb,
	} = taxWith(
		{
			year,
			status,
			children,
			taxed: salary * 12,
			epf: employeeEpf * 12,
			socsoEis: from.socsoEis * 12,
			lindung: from.lindung * 12,
		},
		entries,
		tp1,
	);
	// The year's tax PCB is worked out on: Salary's own when nothing more counts in PCB.
	const pcbTax = annualTax({ ...input, extraRelief: pcbRelief });
	const pcb = pcbRelief === 0 ? from.pcb : pcbPayable(pcbTax);
	const pcbFrom = tp1 ? "tp1" : pcbRelief === 0 ? "salary" : "withoutTp1";

	const zakat = answers.zakat ?? null;
	const zakatRebate = zakat ? zakat.payroll + zakat.self : 0;
	// The 12 deductions as LHDN's method takes them, each month evening out what's been deducted
	// (`pcbMonths`), so rounding never adds to the refund (CR443-2). Through payroll, each month's
	// PCB is lower by that month's zakat, never below 0, before the round-up to 5 sen.
	const pcbYear = pcbMonths(pcbTax, zakat?.payrollByMonth).reduce(
		(total, month) => total + month,
		0,
	);

	const salaryYear = salary * 12;
	const totalIncome = salaryYear - donations.counted;
	const chargeable = Math.max(0, totalIncome - allReliefs);
	const taxAfter = Math.max(0, beforeZakat - zakatRebate);
	const back = pcbYear - taxAfter;
	return {
		pcb,
		pcbFrom,
		disabledInPcb,
		pcbYear,
		taxAfter,
		refund: back < REFUND_MIN ? 0 : back,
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
			socsoEis: { used: socsoEis, cap: socsoEisCap(year) },
			lindung: lindung > 0 ? { used: lindung, cap: lindungCap(year) } : null,
			total: reliefs({ ...input, extraRelief: socsoEis + lindung }),
		},
		limits,
		added,
		donations,
		tp1,
		zakat,
		zakatRebate,
		zakatCoversTax: beforeZakat > 0 && zakatRebate >= beforeZakat,
		zakatOverTax: zakatRebate > beforeZakat,
		alimonyRebate,
		working: {
			salaryYear,
			donations: donations.counted,
			totalIncome,
			reliefs: allReliefs,
			chargeable,
			taxAtRates: atRates,
			rebates: atRates - taxAfter,
			rebateParts: {
				personal: personal
					? CATEGORY[status] === 2 || alimonyRebate > 0
						? "withSpouse"
						: "self"
					: null,
				zakat: tax - alimonyRebate - taxAfter > 0,
			},
		},
	};
}
