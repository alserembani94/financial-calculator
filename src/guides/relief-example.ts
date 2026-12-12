// "How tax relief works" (#334, copy §15): the figures its words name, worked out from the year's
// rules, never typed in. The worked example's tax is Salary's own `annualTax()` (spec #305, "Guide
// page"), as the Tax relief page's is; the limits, the rebate and the donations' share come from
// the year files Salary and the Tax relief page read. Money is whole sen.

import { CONFIG } from "#/breakdown/data";
import { rm, type Sen } from "#/breakdown/money";
import { annualTax, epf, reliefs, taxRow } from "#/breakdown/rules";
import type { Year } from "#/breakdown/years";
import { formatBasisPoints, formatRinggit } from "#/design-system";
import { donationsIn } from "#/tax/calculate";
import { fileRelief, reliefFor, selfRebate, taxBrackets } from "#/tax/reliefs";

/**
 * The example's own choices (copy §15): someone single, aged 30, earning RM6,000 a month, and the
 * same RM1,000 three ways. Everything else is worked out from them.
 */
export const RELIEF_EXAMPLE = {
	salary: rm(6_000),
	age: 30,
	amount: rm(1_000),
} as const;

/**
 * The tax for a year on chargeable income `P`, single, as Salary's `annualTax()` works it out: a
 * salary whose year, less the self relief and the few sen `extraRelief` makes up, is exactly `P`.
 */
export function taxOnChargeable(year: Year, P: Sen): Sen {
	const self = CONFIG[year].selfRelief;
	const salary = Math.ceil((P + self) / 12);
	return annualTax({
		salary,
		employeeEpf: 0,
		year,
		extraRelief: salary * 12 - self - P,
	});
}

/** The rate on the top part of chargeable income `P`, in basis points, from the year's rates. */
const topRate = (year: Year, P: Sen): number =>
	taxRow(taxBrackets(year), P, (b) => b.above)?.rateBp ?? 0;

/** Everything "How tax relief works" names for a year, in whole sen (rates in basis points). */
export interface ReliefsGuideFigures {
	year: Year;
	/** A life insurance relief's limit: "such as RM3,000 for life insurance". */
	lifeInsuranceCap: Sen;
	/** The EPF relief's limit, which PCB counts. */
	epfCap: Sen;
	/** Donations to approved bodies: their share of the year's income, in basis points. */
	donationShareBp: number;
	/** The rebate (s.6A(2)(a)), and the chargeable income it applies up to. */
	rebate: Sen;
	rebateUpTo: Sen;
	/** The worked example: the salary a month, the RM1,000, and what each does. */
	salary: Sen;
	amount: Sen;
	chargeable: Sen;
	tax: Sen;
	/** The rate on the top part of the example's chargeable income. */
	rateBp: number;
	/** How much lower the tax is with the RM1,000 as more relief, as a donation, and as zakat. */
	lessByRelief: Sen;
	lessByDonation: Sen;
	lessByZakat: Sen;
	/** Near the rebate's line: the chargeable income just above it, its tax, and the RM1,000's effect. */
	edge: { from: Sen; taxFrom: Sen; to: Sen; taxTo: Sen; less: Sen };
}

/**
 * The guide's figures under `year`'s rules: the limits it names, and the worked example's tax with
 * RM1,000 more of relief (through `extraRelief`), RM1,000 to an approved body (counted as the Tax
 * relief page counts it, `donationsIn`, then through the same `extraRelief`), and RM1,000 of zakat
 * (a rebate, taken off the tax, never below 0). Near the line: chargeable income RM1,000 above the
 * rebate's line, and RM1,000 of relief bringing it to the line.
 */
export function reliefsGuideFigures(year: Year): ReliefsGuideFigures {
	const { salary, age, amount } = RELIEF_EXAMPLE;
	const input = {
		salary,
		employeeEpf: epf(salary, age, year).employee,
		year,
		status: "single",
	} as const;
	const chargeable = salary * 12 - reliefs(input);
	const tax = annualTax(input);
	const donation = donationsIn(
		year,
		[
			{
				id: 1,
				relief: "donations",
				amount,
				name: "",
				donation: "approvedBody",
			},
		],
		salary,
	).counted;
	const lifeInsuranceCap = fileRelief(year, "lifeInsurance")?.capRm;
	const donationShareBp = reliefFor(year, "donations")?.choices.find(
		(c) => c.id === "approvedBody",
	)?.shareOfIncomeBp;
	if (lifeInsuranceCap == null || donationShareBp == null)
		throw new Error(`No life insurance or donation limit in ${year}`);
	const { amount: rebate, upTo } = selfRebate(year);
	const from = upTo + amount;
	const taxFrom = taxOnChargeable(year, from);
	const to = from - amount;
	const taxTo = taxOnChargeable(year, to);
	return {
		year,
		lifeInsuranceCap: rm(lifeInsuranceCap),
		epfCap: CONFIG[year].epfRelief,
		donationShareBp,
		rebate,
		rebateUpTo: upTo,
		salary,
		amount,
		chargeable,
		tax,
		rateBp: topRate(year, chargeable),
		lessByRelief: tax - annualTax({ ...input, extraRelief: amount }),
		lessByDonation: tax - annualTax({ ...input, extraRelief: donation }),
		lessByZakat: tax - Math.max(0, tax - amount),
		edge: { from, taxFrom, to, taxTo, less: taxFrom - taxTo },
	};
}

/**
 * Money in "How tax relief works" (#334): whole ringgit when there are no sen, as every figure the
 * guide names is ("RM 2,490"), and with its sen otherwise, so nothing is ever rounded away.
 */
export const guideMoney = (sen: Sen): string =>
	formatRinggit(sen, { whole: sen % 100 === 0 });

/** A rate in "How tax relief works" (#334): "11%", or with its decimals when it has any. */
export const guideRate = (bp: number): string =>
	bp % 100 === 0 ? `${bp / 100}%` : formatBasisPoints(bp);
