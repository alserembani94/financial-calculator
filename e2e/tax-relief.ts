// Tax relief's words, saved details and steps, for tax-relief.spec.ts and its -large-text and -axe
// specs. What stress.spec.ts and a11y.spec.ts save is in tax.ts.

import type { Page } from "@playwright/test";
import { savedRecord } from "./map";
import { SALARY_KEY, seedOnce, WHAT_YOU_OWN_KEY } from "./page";

export const PATHS = ["/tax-relief", "/ms/tax-relief"] as const;

export type Path = (typeof PATHS)[number];

/** The words each test reads, from docs/research/tax-relief-copy.md. */
export const WORDS = {
	"/tax-relief": {
		result: "Possible refund when you file",
		year: "Financial year",
		open: "See what's included",
	},
	"/ms/tax-relief": {
		result: "Anggaran bayaran balik semasa mengisi borang cukai",
		year: "Tahun",
		open: "Lihat apa yang termasuk",
	},
} satisfies Record<Path, unknown>;

/** Saved Salary details, on the first load only: RM 6,000.00 at 30, single. */
export const seedSalary = (
	page: Page,
	salary = 600_000,
	extra: Record<string, unknown> = {},
) =>
	seedOnce(
		page,
		SALARY_KEY,
		savedRecord({ salary, zakat: false, savedOn: "2026-06-05", ...extra }),
	);

// --- Paid in the year (#327) -----------------------------------------------------------------
export const TAX_KEY = "petawang-tax";

/** The words the #327 tests read, from copy §7 to §9. */
export const PAID = {
	"/tax-relief": {
		add: "Add a relief",
		heading: (year: number) => `Paid in ${year}`,
		sports: "Sports",
		voluntaryEpf: "Voluntary EPF",
		amount: (year: number) => `Paid in ${year}`,
		save: "Save",
		remove: "Remove this entry",
		yes: "Remove",
		back: "Back to the reliefs",
		edit: (name: string) => `Edit ${name}`,
		limits: "Limits used",
	},
	"/ms/tax-relief": {
		add: "Tambah pelepasan",
		heading: (year: number) => `Dibayar pada tahun ${year}`,
		sports: "Sukan",
		voluntaryEpf: "Caruman sukarela KWSP",
		amount: (year: number) => `Dibayar pada tahun ${year}`,
		save: "Simpan",
		remove: "Buang catatan ini",
		yes: "Buang",
		back: "Kembali ke senarai pelepasan",
		edit: (name: string) => `Edit ${name}`,
		limits: "Had yang digunakan",
	},
} satisfies Record<Path, unknown>;

/** Saved entries for 2026, on the first load only. */
export async function seedPaid(page: Page, entries: object[]) {
	await seedOnce(
		page,
		TAX_KEY,
		JSON.stringify({ version: 1, years: { 2026: { entries } } }),
	);
}

/** Entries with long names and large amounts, over and under their limits, and voluntary EPF's spill. */
export const LONG = [
	{
		id: 1,
		relief: "medical",
		amount: 99_999_999,
		name: "Rawatan pergigian keluarga di klinik",
	},
	{ id: 2, relief: "lifestyle", amount: 120_000, name: "" },
	{ id: 3, relief: "voluntaryEpf", amount: 99_999_999, name: "" },
	{
		id: 4,
		relief: "lifeInsurance",
		amount: 250_000,
		name: "Pelan perlindungan keluarga utama",
	},
	{ id: 5, relief: "prsDeferredAnnuity", amount: 99_999_999, name: "" },
];

// --- Donations, TP1 and zakat (#329) ---------------------------------------------------------

/** The words the #329 tests read, from copy §3, §4, §4.1, §8 and §10. */
export const ANSWERS = {
	"/tax-relief": {
		donations: "Donations",
		approved:
			"To an LHDN-approved body (up to 10% of your taxed pay for the year)",
		tp1: "Did you give your employer Form TP1 for these?",
		yes: "Yes",
		tp1Yes:
			"Your reliefs are already in your monthly PCB through Form TP1, so a refund here comes only from donations and from zakat paid outside payroll.",
		working: "How this is worked out",
	},
	"/ms/tax-relief": {
		donations: "Derma",
		approved:
			"Kepada badan yang diluluskan LHDN (sehingga 10% daripada gaji bercukai setahun)",
		tp1: "Adakah anda menyerahkan Borang TP1 kepada majikan untuk pelepasan ini?",
		yes: "Ya",
		tp1Yes:
			"Pelepasan anda sudah diambil kira dalam PCB bulanan melalui Borang TP1, jadi bayaran balik di sini hanya datang daripada derma dan zakat yang dibayar di luar potongan gaji.",
		working: "Cara ia dikira",
	},
} satisfies Record<Path, unknown>;

/**
 * Each number in "How this is worked out" that breaks across lines, by its text: none should
 * (QA329-1). A number on one line has one box; one broken inside has one per line.
 */
export const brokenAmounts = (page: Page) =>
	page.evaluate(() =>
		[...document.querySelectorAll("[data-working] [data-number]")]
			.filter((amount) => amount.getClientRects().length !== 1)
			.map((amount) => amount.textContent ?? ""),
	);

/**
 * The Zakat card with every part of it (#653): one through the employer yearly, one the person pays
 * and one not answered, past the year's tax, beside Salary's own.
 */
export const ZAKATS = [
	{
		id: 31,
		kind: "otherPayment",
		purpose: "zakat",
		zakatKind: "shares",
		often: "yearly",
		zakatPaid: "payroll",
		amount: 99_999_999,
		name: "Majlis Agama Islam Negeri",
	},
	{
		id: 32,
		kind: "otherPayment",
		purpose: "zakat",
		zakatKind: "digital",
		often: "quarterly",
		zakatPaid: "self",
		amount: 99_999_999,
		name: "",
	},
];

/** Saved answers and long entries for 2026, on the first load only, for the stress pair. */
export async function seedAnswers(page: Page) {
	await seedOnce(
		page,
		TAX_KEY,
		JSON.stringify({
			version: 1,
			years: {
				2026: {
					tp1: "notSure",
					entries: [
						...LONG,
						{
							id: 6,
							relief: "donations",
							amount: 99_999_999,
							name: "Tabung pembinaan masjid dan sekolah agama",
							donation: "approvedBody",
						},
						{
							id: 7,
							relief: "donations",
							amount: 99_999_999,
							name: "",
							donation: "government",
						},
					],
				},
			},
		}),
	);
}

// --- From Commitments (#330) ----------------------------------------------------------------
export const COMMITMENTS_KEY = "petawang-commitments";

/** Saved commitments, on the first load only. */
export const seedCommitments = (page: Page, lines: unknown[]) =>
	seedOnce(page, COMMITMENTS_KEY, JSON.stringify({ lines }));

/** Long names and the largest amounts. */
export const LONG_LINES = [
	{
		id: 1,
		kind: "insurance",
		amount: 100_000_000,
		name: "Takaful keluarga Mak Ayah dan adik",
		enteredIn: "2026-12",
	},
	{
		id: 2,
		kind: "otherPayment",
		purpose: "other",
		amount: 100_000_000,
		often: "yearly",
		name: "Yuran kelas renang anak-anak",
		enteredIn: "2026-12",
	},
	{
		id: 3,
		kind: "otherPayment",
		purpose: "subscriptions",
		amount: 99_999_999,
		name: "Langganan gimnasium dan internet",
		enteredIn: "2026-12",
	},
	{
		id: 4,
		kind: "otherPayment",
		purpose: "zakat",
		amount: 10_000,
		name: "",
		enteredIn: "2026-12",
	},
	{ id: 5, kind: "ptptn", amount: 20_000, name: "", enteredIn: "2026-12" },
];

/** "From What you own" (#439) with its longest rows: SSPN, less what was taken out, and PRS. */
export async function seedOwn(page: Page) {
	const asAt = "2026-12";
	await page.addInitScript(
		([key, value]) => localStorage.setItem(key, value),
		[
			WHAT_YOU_OWN_KEY,
			JSON.stringify({
				version: 5,
				items: [
					{
						id: 1,
						kind: "sspn",
						name: "",
						asAt,
						value: 99_999_999,
						paidThisYear: { year: 2026, amount: 99_999_999 },
						takenOutThisYear: { year: 2026, amount: 11_111_111 },
					},
					{
						id: 2,
						kind: "prs",
						name: "",
						asAt,
						value: 99_999_999,
						paidThisYear: { year: 2026, amount: 99_999_999 },
					},
				],
			}),
		],
	);
}

export const LINES_WORDS = {
	"/tax-relief": {
		heading: "From Commitments",
		countsAs: "Counts as",
		life: "Life insurance or family takaful",
		change: "Change the figure for 2026",
		save: "Save",
	},
	"/ms/tax-relief": {
		heading: "Daripada Komitmen",
		countsAs: "Dikira sebagai",
		life: "Insurans hayat atau takaful keluarga",
		change: "Tukar angka bagi tahun 2026",
		save: "Simpan",
	},
} satisfies Record<Path, unknown>;

export const lineRow = (page: Page, id: number) =>
	page.locator(`[data-row="${id}"]`);

export const HOUSE_WORDS = {
	"/tax-relief": {
		heading: "From Commitments",
		countsAs: "Counts as",
		price: "Price in the sale and purchase agreement",
	},
	"/ms/tax-relief": {
		heading: "Daripada Komitmen",
		countsAs: "Dikira sebagai",
		price: "Harga dalam perjanjian jual beli",
	},
} satisfies Record<Path, unknown>;

/** A house loan answered as a first home up to RM500,000, on the first load only. */
export async function seedFirstHome(page: Page, statement: number | null) {
	await seedOnce(
		page,
		TAX_KEY,
		JSON.stringify({
			version: 1,
			lines: [
				{
					line: 1,
					kind: "house",
					countsAs: "firstHomeLoanInterest",
					price: "low",
				},
			],
			years:
				statement === null
					? {}
					: {
							2026: {
								entries: [],
								statementInterest: [
									{ line: 1, kind: "house", amount: statement },
								],
							},
						},
		}),
	);
}

// --- Other reliefs, kinds and year changes (#328) ---------------------------------------------

/** The words the #328 tests read, from copy §7, §8 and §9. */
export const OTHER = {
	"/tax-relief": {
		other: "Other reliefs",
		tourism: "Tourist attractions and cultural events",
		notThisYear: "Not a relief in 2025",
	},
	"/ms/tax-relief": {
		other: "Pelepasan lain",
		tourism: "Tarikan pelancongan dan acara kebudayaan",
		notThisYear: "Bukan pelepasan bagi tahun 2025",
	},
} satisfies Record<Path, unknown>;

/** Saved entries by year, on the first load only. */
export async function seedYears(page: Page, years: Record<string, object[]>) {
	await seedOnce(
		page,
		TAX_KEY,
		JSON.stringify({
			version: 1,
			years: Object.fromEntries(
				Object.entries(years).map(([y, entries]) => [y, { entries }]),
			),
		}),
	);
}

/** A 2025 list with tourism (2026 only), and 2026's with kinds, a yes and a sub-limit reached. */
export const YEAR_CHANGE = {
	2025: [{ id: 1, relief: "tourismAdmission", amount: 99_999_999, name: "" }],
	2026: [
		{
			id: 1,
			relief: "medical",
			amount: 99_999_999,
			name: "Rawatan pergigian keluarga di klinik",
			kind: "dental",
		},
		{
			id: 2,
			relief: "educationSelf",
			amount: 300_000,
			name: "",
			kind: "upskilling",
		},
		{ id: 3, relief: "disabledSelf", amount: 700_000, name: "" },
		{ id: 4, relief: "alimony", amount: 500_000, name: "" },
	],
};
