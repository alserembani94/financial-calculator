// The independent sweep (spec #305 testing decision 2, #335): the year's tax worked out here from
// the year files' brackets, reliefs and rebates alone, never from the PCB table, `annualTax()` or
// the page's relief list, and compared with the tax module across salaries, family types and
// reliefs for each year. An error in either shows in the other. Prior art: tests/pcb.test.ts,
// which rebuilds the PCB table from the same brackets.
//
// Only the contributions come from Salary (EPF, and SOCSO with EIS, a month): they're Salary's own
// tested figures, and the page takes them as given. Every relief limit, bracket and rebate below
// is read from docs/research/data/tax-ya<year>.json.

import { describe, expect, it } from "vitest";
import type { Details, Year } from "#/breakdown";
import file2025 from "../../docs/research/data/tax-ya2025.json";
import file2026 from "../../docs/research/data/tax-ya2026.json";
import { type FromSalary, fromSalary, workOut, zakatFor } from "./calculate";
import type { Source } from "./lines";
import { firstHomeCap } from "./reliefs";

const FILES = { 2025: file2025, 2026: file2026 } as const;
const SWEEP_YEARS = [2025, 2026] as const satisfies readonly Year[];

/** Ringgit in the file to whole sen. */
const sen = (rm: number) => Math.round(rm * 100);

/** A relief's limit in the year file, in sen. */
function fileCap(year: Year, id: string, sub?: string): number {
	const relief = FILES[year as 2025 | 2026].reliefs.find((r) => r.id === id);
	if (!relief) throw new Error(`${id} isn't in ${year}'s file`);
	const capRm = sub
		? (relief.subCaps as { id: string; capRm: number | null }[]).find(
				(s) => s.id === sub,
			)?.capRm
		: relief.capRm;
	if (capRm == null) throw new Error(`${id} ${sub ?? ""} has no limit`);
	return sen(capRm);
}

/** One person's year as the sweep describes it: what's entered, in sen for the year. */
interface Case {
	lifeInsurance?: number;
	/** To an approved body: limited to 10% of the year's income. */
	approvedDonation?: number;
	/** To the government or a local council: no limit. */
	governmentDonation?: number;
	/** Zakat paid in the year, by the person (a rebate). */
	zakat?: number;
	alimony?: number;
	disabledSelf?: boolean;
	/** A first home's loan interest for the year, and its price band. */
	firstHome?: { interest: number; price: "low" | "mid" };
}

/**
 * The year's tax after reliefs and rebates, from the year file only. Chargeable income is the
 * year's salary less gifts (Form BE's aggregate to total income) less reliefs; the bracket is
 * chosen on its whole-ringgit part (LHDN's computerised method: chargeable income is in whole
 * ringgit), the rate applied to what's above the bracket's lower limit, truncated to the sen. The
 * RM400 rebate, and the spouse RM400 with a spouse at home or alimony allowed, apply at RM35,000
 * or less; zakat is a rebate; the rebates are pooled and never take the tax below 0 (s.6A(4)).
 */
function fileTax(year: Year, from: FromSalary, c: Case) {
	const file = FILES[year as 2025 | 2026];
	const salaryYear = from.salary * 12;
	const spouseAtHome = from.status === "married-spouse-not-working";
	const children = from.status === "single" ? 0 : from.children;

	const gifts =
		Math.min(
			c.approvedDonation ?? 0,
			Math.floor(
				salaryYear * file.giftDeductions.sharedCap.rateOfAggregateIncome,
			),
		) + (c.governmentDonation ?? 0);
	const totalIncome = salaryYear - gifts;

	const childUnit = sen(
		file.reliefs.find((r) => r.id === "children")?.childUnits?.under18
			.annualRm ?? Number.NaN,
	);
	const spouseCap = fileCap(year, "spouse");
	const spouse = spouseAtHome ? spouseCap : 0;
	// Spouse relief and alimony share one limit (s.47(3)).
	const alimony = Math.min(c.alimony ?? 0, spouseCap - spouse);
	const reliefs =
		fileCap(year, "self") +
		Math.min(from.employeeEpf * 12, fileCap(year, "epf")) +
		Math.min(from.socsoEis * 12, fileCap(year, "socsoEis")) +
		spouse +
		childUnit * children +
		alimony +
		Math.min(c.lifeInsurance ?? 0, fileCap(year, "lifeInsurance")) +
		(c.disabledSelf ? fileCap(year, "disabledSelf") : 0) +
		(c.firstHome
			? Math.min(
					c.firstHome.interest,
					fileCap(
						year,
						"firstHomeLoanInterest",
						c.firstHome.price === "low" ? "homeUpTo500k" : "home500kTo750k",
					),
				)
			: 0);

	const P = Math.max(0, totalIncome - reliefs);
	const whole = Math.trunc(P / 100) * 100;
	// The last bracket whose lower limit the whole-ringgit part is above.
	const bracket = [...file.residentBrackets]
		.reverse()
		.find((b) => whole > sen(b.fromExclusive));
	const atRates = bracket
		? sen(bracket.taxAtLowerBound) +
			Math.floor(
				((P - sen(bracket.fromExclusive)) * Math.round(bracket.rate * 10_000)) /
					10_000,
			)
		: 0;
	const inRebateBand = whole <= sen(file.rebates.chargeableIncomeThresholdRm);
	const rebates =
		(inRebateBand
			? sen(file.rebates.individual.amountRm) +
				(spouseAtHome || alimony > 0 ? sen(file.rebates.spouse.amountRm) : 0)
			: 0) + (c.zakat ?? 0);
	return { chargeable: P, atRates, taxAfter: Math.max(0, atRates - rebates) };
}

/** The same case as the page holds it: entries added, a first home's line, zakat answered. */
function moduleTax(year: Year, from: FromSalary, c: Case) {
	const entries: Source[] = [];
	let id = 1;
	const add = (entry: Omit<Source, "id" | "name">) =>
		entries.push({ id: id++, name: "", ...entry });
	if (c.lifeInsurance)
		add({ relief: "lifeInsurance", amount: c.lifeInsurance });
	if (c.approvedDonation)
		add({
			relief: "donations",
			amount: c.approvedDonation,
			donation: "approvedBody",
		});
	if (c.governmentDonation)
		add({
			relief: "donations",
			amount: c.governmentDonation,
			donation: "government",
		});
	if (c.alimony) add({ relief: "alimony", amount: c.alimony });
	if (c.disabledSelf)
		add({ relief: "disabledSelf", amount: fileCap(year, "disabledSelf") });
	if (c.firstHome) {
		const cap = firstHomeCap(year, c.firstHome.price);
		if (cap === null) throw new Error(`No first-home limit in ${year}`);
		add({ relief: "firstHomeLoanInterest", amount: c.firstHome.interest, cap });
	}
	const zakat = c.zakat
		? zakatFor(year, null, [
				{
					id: 1,
					kind: "otherPayment",
					purpose: "zakat",
					often: "yearly",
					amount: c.zakat,
					zakatPaid: "self",
					name: "",
					enteredIn: "2026-01",
				},
			])
		: null;
	const result = workOut(from, entries, { zakat });
	return {
		chargeable: result.working.chargeable,
		atRates: result.working.taxAtRates,
		taxAfter: result.taxAfter,
	};
}

/** Salaries a month, in sen: RM1,700 to RM100,000, and closer together around the RM400 rebate's end. */
const SALARIES = [
	...Array.from({ length: 142 }, (_, i) => 170_000 + i * 69_917),
	...Array.from({ length: 160 }, (_, i) => 350_000 + i * 1_259),
	10_000_000,
];

const FAMILIES: Pick<Details, "status" | "children">[] = [
	{ status: "single", children: 0 },
	{ status: "married-spouse-not-working", children: 2 },
	{ status: "married-spouse-working", children: 1 },
	{ status: "divorced-or-widowed", children: 3 },
];

/** The reliefs each salary is swept with; donations are a share of the year's salary. */
const CASES: [
	string,
	(salaryYear: number, edge: (P: number) => number) => Case,
][] = [
	["nothing entered", () => ({})],
	["life insurance under its limit", () => ({ lifeInsurance: 180_050 })],
	["life insurance over its limit", () => ({ lifeInsurance: 520_000 })],
	[
		"a donation under 10% of income",
		(y) => ({ approvedDonation: Math.floor(y * 0.04) + 37 }),
	],
	[
		"a donation over 10% of income",
		(y) => ({ approvedDonation: Math.floor(y * 0.17) }),
	],
	[
		"donations to an approved body and the government",
		(y) => ({
			approvedDonation: Math.floor(y * 0.12),
			governmentDonation: 250_000,
		}),
	],
	["zakat under the tax", () => ({ zakat: 60_000 })],
	["zakat over the tax", () => ({ zakat: 1_500_000 })],
	["alimony under the spouse limit", () => ({ alimony: 300_000 })],
	["alimony over the spouse limit", () => ({ alimony: 650_000 })],
	["a registered disabled person", () => ({ disabledSelf: true })],
	[
		"a first home up to RM500,000",
		() => ({ firstHome: { interest: 812_345, price: "low" } }),
	],
	[
		"a first home of RM500,001 to RM750,000",
		() => ({ firstHome: { interest: 412_345, price: "mid" } }),
	],
	// A gift to the government (no limit) that lands chargeable income on the RM400 rebate's end:
	// RM35,000.99 still has it, its whole-ringgit part being RM35,000; RM35,001 doesn't.
	[
		"a donation to RM35,000.99 of chargeable income",
		(_, edge) => ({ governmentDonation: edge(3_500_099) }),
	],
	[
		"a donation to RM35,001 of chargeable income",
		(_, edge) => ({ governmentDonation: edge(3_500_100) }),
	],
	// RM38,000 before alimony's RM3,000, so RM35,000 after it: the spouse rebate alimony earns too.
	// With a spouse at home, alimony adds nothing (one shared limit), so it stays at RM38,000.
	[
		"alimony and a donation to RM35,000 of chargeable income",
		(_, edge) => ({ alimony: 300_000, governmentDonation: edge(3_800_000) }),
	],
	[
		"everything together",
		(y) => ({
			lifeInsurance: 300_000,
			approvedDonation: Math.floor(y * 0.06),
			governmentDonation: 10_000,
			zakat: 120_000,
			alimony: 200_000,
			disabledSelf: true,
			firstHome: { interest: 900_000, price: "mid" },
		}),
	],
];

describe("the tax module against the year files' brackets and rebates (#335)", () => {
	const froms = new Map<string, FromSalary>();
	const from = (year: Year, salary: number, family: (typeof FAMILIES)[0]) => {
		const key = `${year}-${salary}-${family.status}`;
		let found = froms.get(key);
		if (!found) {
			found = fromSalary(
				{ salary, otherPay: [], age: 30, ...family },
				{ skbbk: true },
				year,
			);
			froms.set(key, found);
		}
		return found;
	};

	for (const year of SWEEP_YEARS)
		for (const [name, make] of CASES)
			it(`${year}: ${name}, RM1,700 to RM100,000 a month, every family type`, () => {
				let rebateBand = 0;
				let aboveBand = 0;
				let taxed = 0;
				for (const family of FAMILIES)
					for (const salary of SALARIES) {
						const f = from(year, salary, family);
						// The government donation that brings chargeable income down to P, or none.
						const before = fileTax(year, f, {}).chargeable;
						const c = make(salary * 12, (P) => Math.max(0, before - P));
						const expected = fileTax(year, f, c);
						const label = `${year} ${family.status} RM${salary / 100} ${name}`;
						expect(moduleTax(year, f, c), label).toEqual(expected);
						if (expected.chargeable > 0 && expected.chargeable <= 3_500_099)
							rebateBand++;
						else if (expected.chargeable > 3_500_099) aboveBand++;
						if (expected.taxAfter > 0) taxed++;
					}
				// The sweep reached both sides of the RM400 rebate's end, and tax above 0.
				expect(rebateBand).toBeGreaterThan(0);
				if (!name.includes("RM35,000.99")) expect(aboveBand).toBeGreaterThan(0);
				expect(taxed).toBeGreaterThan(0);
			});

	it("the files' brackets and rebates are what the sweep assumes: whole-ringgit limits, one rebate line", () => {
		for (const year of SWEEP_YEARS) {
			const file = FILES[year];
			for (const b of file.residentBrackets)
				expect(Number.isInteger(b.fromExclusive), `${year}`).toBe(true);
			expect(file.rebates.chargeableIncomeThresholdRm).toBe(35_000);
		}
	});
});
