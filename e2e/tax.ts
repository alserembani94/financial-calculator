// Saved details for the Tax relief section's stress and accessibility pair (#335): what fills its
// page most, shared by stress.spec.ts and a11y.spec.ts. tax-relief.ts has what its own specs save.

import type { Page } from "@playwright/test";
import { YEARS } from "../src/breakdown/years";
import { savedRecord } from "./map";
import { fixClock, SALARY_KEY } from "./page";

/**
 * The clock fixed, and Tax relief opened on 2026: the year the specs that use this save entries for
 * and worked their figures out for. Without it the page opens on the latest year with rules.
 * Kept as a person's choice is, so a test can still change the year.
 */
export async function openOn2026(page: Page) {
	await fixClock(page);
	await page.addInitScript(() => {
		if (!sessionStorage.getItem("petawang-tax-year"))
			sessionStorage.setItem("petawang-tax-year", "2026");
	});
}

/** Entries with long names and the largest amounts, over their limits, with donations of each kind. */
const ENTRIES = [
	{
		id: 1,
		relief: "medical",
		amount: 99_999_999,
		name: "Rawatan pergigian keluarga di klinik",
		kind: "dental",
	},
	{ id: 2, relief: "lifestyle", amount: 120_000, name: "" },
	{ id: 3, relief: "voluntaryEpf", amount: 99_999_999, name: "" },
	{
		id: 4,
		relief: "lifeInsurance",
		amount: 250_000,
		name: "Pelan perlindungan keluarga utama",
	},
	{
		id: 5,
		relief: "donations",
		amount: 99_999_999,
		name: "Tabung pembinaan masjid dan sekolah agama",
		donation: "approvedBody",
	},
	{
		id: 6,
		relief: "donations",
		amount: 99_999_999,
		name: "",
		donation: "government",
	},
	{ id: 7, relief: "disabledSelf", amount: 700_000, name: "" },
	{ id: 8, relief: "alimony", amount: 500_000, name: "" },
];

/** Commitments lines: one answered as life insurance, one still to check, both long. */
const LINES = [
	{
		id: 1,
		kind: "insurance",
		amount: 100_000_000,
		name: "Takaful keluarga Mak Ayah dan adik",
	},
	{
		id: 2,
		kind: "otherPayment",
		purpose: "childcare",
		amount: 99_999_999,
		name: "Taska dan tadika anak-anak berdekatan",
	},
	{
		id: 3,
		kind: "otherPayment",
		purpose: "zakat",
		zakatPaid: "self",
		amount: 10_000,
		name: "",
	},
];

/**
 * On every load: RM100,000 a month with a spouse at home and two children, the lines above, and
 * the same entries and answers in each offered year, so the page's default year (which depends on
 * the day, #290) has them.
 */
export const seedTaxRelief = (page: Page) =>
	page.addInitScript(
		([salaryKey, salary, lines, tax]) => {
			const today = new Date();
			const enteredIn = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
			localStorage.setItem(salaryKey, salary);
			localStorage.setItem(
				"petawang-commitments",
				JSON.stringify({
					lines: (JSON.parse(lines) as object[]).map((each) => ({
						enteredIn,
						...each,
					})),
				}),
			);
			localStorage.setItem("petawang-tax", tax);
		},
		[
			SALARY_KEY,
			savedRecord({
				salary: 10_000_000,
				status: "married-spouse-not-working",
				children: 2,
			}),
			JSON.stringify(LINES),
			JSON.stringify({
				version: 1,
				lines: [{ line: 1, kind: "insurance", countsAs: "lifeInsurance" }],
				years: Object.fromEntries(
					YEARS.map((year) => [
						String(year),
						{ tp1: "notSure", entries: ENTRIES },
					]),
				),
			}),
		] as const,
	);

/** The Tax relief page's disclosures, in its language: opened for the checks. */
export const TAX_OPEN = {
	"/tax-relief": ["See what's included", "How this is worked out"],
	"/ms/tax-relief": ["Lihat apa yang termasuk", "Cara ia dikira"],
} as const;
