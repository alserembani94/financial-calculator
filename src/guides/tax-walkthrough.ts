// "One year's tax, step by step" on "How tax relief works" (spec #370, ticket #371): the figures
// for every step of the walkthrough, worked out from the year's rules, never typed in. Built from
// the parts Tax relief's `workOut()` uses (Salary's own figures, the reliefs' limits, donations,
// the tax at the year's rates and its rows), so the two never disagree; `workOut()` itself is
// unchanged. Money is whole sen; shares are basis points.

import { CONFIG } from "#/breakdown/data";
import { rm, type Sen } from "#/breakdown/money";
import { annualTax, epf, pcbMonths } from "#/breakdown/rules";
import type { Year } from "#/breakdown/years";
import {
	donationsIn,
	fromSalary,
	lindungCap,
	socsoEisCap,
	taxAtRates,
} from "#/tax/calculate";
import { fileRelief, reliefFor, selfRebate, taxBrackets } from "#/tax/reliefs";

/**
 * The walkthrough's one example, the same for everyone (#358): someone single, aged 30, earning
 * RM6,000 a month, with a RM6,000 bonus, a RM1,000 donation to an approved body, RM3,000 of life
 * insurance and RM600 of zakat. No saved figures are read.
 */
export const TAX_WALKTHROUGH_EXAMPLE = {
	salary: rm(6_000),
	age: 30,
	bonus: rm(6_000),
	donation: rm(1_000),
	lifeInsurance: rm(3_000),
	zakat: rm(600),
} as const;

export type WalkthroughExample = {
	readonly [K in keyof typeof TAX_WALKTHROUGH_EXAMPLE]: number;
};

/** One band's slice of chargeable income, and the tax on it. */
export interface Slice {
	/** Where the slice starts: the band's lower bound (where #372's drawing places it). */
	from: Sen;
	/** How much of chargeable income falls in the band. */
	width: Sen;
	rateBp: number;
	/** The tax on this slice alone. */
	tax: Sen;
	/** The tax on this slice and every slice below it. */
	taxSoFar: Sen;
}

/** Every figure the walkthrough shows, in whole sen (rates and shares in basis points). */
export interface WalkthroughFigures {
	year: Year;
	/** Step 1: the year's income. */
	salary: Sen;
	salaryYear: Sen;
	bonus: Sen;
	income: Sen;
	/** Step 2: the donation that counts, its limit's share of income, and what's left. */
	donation: Sen;
	donationShareBp: number;
	afterDonations: Sen;
	/** Step 3: each relief, as far as its limit goes, and its limit. */
	reliefs: {
		self: Sen;
		epf: Sen;
		epfCap: Sen;
		socsoEis: Sen;
		socsoEisCap: Sen;
		/** LINDUNG 24 Jam, which has its own limit from 2027: 0 before. */
		lindung: Sen;
		lindungCap: Sen;
		lifeInsurance: Sen;
		lifeInsuranceCap: Sen;
		total: Sen;
	};
	chargeable: Sen;
	/** Steps 4 to 9: one slice per band chargeable income reaches, lowest first. */
	slices: readonly Slice[];
	/** Step 10: the slices' tax together, before rebates. */
	taxAtRates: Sen;
	/** Step 11: the year's own rebate (taken only up to its line), zakat, and the year's tax. */
	rebate: { amount: Sen; upTo: Sen; taken: Sen };
	zakat: Sen;
	taxForYear: Sen;
	/** Step 12: PCB a month on salary (Salary's own), on the bonus, and for the year. */
	pcbMonth: Sen;
	pcbOnSalary: Sen;
	pcbOnBonus: Sen;
	pcbForYear: Sen;
	/** PCB for the year less the year's tax, when PCB is more; else 0. */
	refund: Sen;
	/** The year's tax less PCB for the year, when PCB is less; else 0. */
	balance: Sen;
	/** Shares of the year's income, in basis points. */
	shares: { pcbBp: number; taxAtRatesBp: number; taxForYearBp: number };
}

/**
 * Tax on chargeable income `P` as PCB's method counts it: the tax at the year's rates, less the
 * year's own rebate when `P` is up to its line, never below 0.
 */
function taxBeforeZakat(year: Year, P: Sen): Sen {
	const { amount, upTo } = selfRebate(year);
	return Math.max(0, taxAtRates(year, P) - (P <= upTo ? amount : 0));
}

/**
 * PCB on a bonus by the shortcut (#359): the year's tax, counting only what PCB counts (the self
 * relief and EPF up to its limit), with the bonus less the same without it. It matches LHDN's
 * method to the sen above about RM4,010 a month, where the rebate, the under-RM10 rule and EPF on
 * the bonus stop mattering; below that it can be far off, so it's used only for this example, whose
 * salary a test holds in that range. Not for Salary or Tax relief.
 */
export function bonusPcbByShortcut(
	year: Year,
	salaryYear: Sen,
	bonus: Sen,
	epfYear: { withoutBonus: Sen; withBonus: Sen },
): Sen {
	const { selfRelief, epfRelief } = CONFIG[year];
	const chargeable = (income: Sen, epfPaid: Sen) =>
		Math.max(0, income - selfRelief - Math.min(epfPaid, epfRelief));
	return (
		taxBeforeZakat(year, chargeable(salaryYear + bonus, epfYear.withBonus)) -
		taxBeforeZakat(year, chargeable(salaryYear, epfYear.withoutBonus))
	);
}

/** Chargeable income `P` cut into the year's bands, each slice with its own tax. */
export function slicesOf(year: Year, P: Sen): Slice[] {
	const bands = taxBrackets(year);
	const slices: Slice[] = [];
	let taxSoFar = 0;
	for (const [i, band] of bands.entries()) {
		if (P <= band.above) break;
		const next = bands[i + 1];
		const top = next && P > next.above ? next.above : P;
		const width = top - band.above;
		// A whole band's tax is the difference of the rows' own figures, as the year file gives
		// them; the top slice is worked out as `taxAtRates()` works it out.
		const tax =
			top === P
				? taxAtRates(year, P) - band.taxAtLowerBound
				: (next?.taxAtLowerBound ?? 0) - band.taxAtLowerBound;
		taxSoFar += tax;
		slices.push({
			from: band.above,
			width,
			rateBp: band.rateBp,
			tax,
			taxSoFar,
		});
	}
	return slices;
}

/** `part` as a share of `whole`, in basis points (0 when `whole` is 0). */
export const shareBp = (part: Sen, whole: Sen) =>
	whole === 0 ? 0 : Math.round((part * 10_000) / whole);

/**
 * The walkthrough's figures under `year`'s rules, for `example` (the fixed one by default; a test
 * passes others). The donation counts as the Tax relief page counts it (`donationsIn`), each relief
 * up to its limit, salary and bonus EPF together under the EPF limit, SOCSO and EIS on salary only.
 */
export function walkthroughFigures(
	year: Year,
	example: WalkthroughExample = TAX_WALKTHROUGH_EXAMPLE,
): WalkthroughFigures {
	const { salary, age, bonus, donation, lifeInsurance, zakat } = example;
	const salaryFigures = fromSalary(
		{ salary, otherPay: [], age, status: "single", children: 0 },
		{ skbbk: lindungCap(year) > 0 },
		year,
	);
	const salaryYear = salary * 12;
	const income = salaryYear + bonus;

	const counted = donationsIn(
		year,
		[
			{
				id: 1,
				relief: "donations",
				amount: donation,
				name: "",
				donation: "approvedBody",
			},
		],
		salary,
	);
	const donationShareBp =
		reliefFor(year, "donations")?.choices.find((c) => c.id === "approvedBody")
			?.shareOfIncomeBp ?? 0;
	const afterDonations = income - counted.counted;

	const cfg = CONFIG[year];
	const epfWithoutBonus = salaryFigures.employeeEpf * 12;
	const epfOnBonus =
		bonus === 0
			? 0
			: epf(salary + bonus, age).employee - salaryFigures.employeeEpf;
	const epfWithBonus = epfWithoutBonus + epfOnBonus;
	const socsoEisCapYear = socsoEisCap(year);
	const lifeCapRm = fileRelief(year, "lifeInsurance")?.capRm;
	if (lifeCapRm == null) throw new Error(`No life insurance limit in ${year}`);
	const lifeInsuranceCap = rm(lifeCapRm);
	const reliefs = {
		self: cfg.selfRelief,
		epf: Math.min(epfWithBonus, cfg.epfRelief),
		epfCap: cfg.epfRelief,
		socsoEis: Math.min(salaryFigures.socsoEis * 12, socsoEisCapYear),
		socsoEisCap: socsoEisCapYear,
		lindung: Math.min(salaryFigures.lindung * 12, lindungCap(year)),
		lindungCap: lindungCap(year),
		lifeInsurance: Math.min(lifeInsurance, lifeInsuranceCap),
		lifeInsuranceCap,
		total: 0,
	};
	reliefs.total =
		reliefs.self +
		reliefs.epf +
		reliefs.socsoEis +
		reliefs.lindung +
		reliefs.lifeInsurance;
	const chargeable = Math.max(0, afterDonations - reliefs.total);

	const slices = slicesOf(year, chargeable);
	const atRates = taxAtRates(year, chargeable);
	const { amount, upTo } = selfRebate(year);
	const taken = chargeable <= upTo ? Math.min(amount, atRates) : 0;
	const taxForYear = Math.max(0, atRates - taken - zakat);

	const pcbMonth = salaryFigures.pcb;
	// The 12 deductions LHDN's method makes on Salary's tax, not the average × 12, so rounding
	// adds nothing to the refund (CR443-4).
	const pcbOnSalary = pcbMonths(
		annualTax({ salary, employeeEpf: salaryFigures.employeeEpf, year }),
	).reduce((total, month) => total + month, 0);
	const pcbOnBonus =
		bonus === 0
			? 0
			: bonusPcbByShortcut(year, salaryYear, bonus, {
					withoutBonus: epfWithoutBonus,
					withBonus: epfWithBonus,
				});
	const pcbForYear = pcbOnSalary + pcbOnBonus;

	return {
		year,
		salary,
		salaryYear,
		bonus,
		income,
		donation: counted.counted,
		donationShareBp,
		afterDonations,
		reliefs,
		chargeable,
		slices,
		taxAtRates: atRates,
		rebate: { amount, upTo, taken },
		zakat: Math.min(zakat, atRates - taken),
		taxForYear,
		pcbMonth,
		pcbOnSalary,
		pcbOnBonus,
		pcbForYear,
		refund: Math.max(0, pcbForYear - taxForYear),
		balance: Math.max(0, taxForYear - pcbForYear),
		shares: {
			pcbBp: shareBp(pcbForYear, income),
			taxAtRatesBp: shareBp(atRates, income),
			taxForYearBp: shareBp(taxForYear, income),
		},
	};
}

/** One line of a walkthrough step's sums: a label and its amount; the last is the step's total. */
export interface SumLine {
	label: string;
	value: string;
	total?: true;
}

/** One step of "One year's tax, step by step": its heading, the sentence read out, and its sums. */
export interface WalkStep {
	/** Stable across languages: "income", "slice-2", "pcb". */
	id: string;
	heading: string;
	sentence: string;
	sums: readonly SumLine[];
	/** Small text under the sums, not read out (the refund's timing, on the last step). */
	small?: string;
}

/** A deduction in a step's sums: "− RM 1,000", with a minus sign. */
export const less = (text: string): string => `\u2212 ${text}`;
