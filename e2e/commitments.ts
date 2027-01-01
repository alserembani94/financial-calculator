// Commitments' words, saved items and steps, for commitments.spec.ts and its -large-text and -axe
// specs.

import type { Page } from "@playwright/test";
import { expect } from "./fixtures";
import { savedRecord } from "./map";
import { pick, SALARY_KEY, seedOnce } from "./page";
import { settle } from "./settle";

export const KEY = "petawang-commitments";

/** A line as the page stores it. */
export const line = (
	id: number,
	kind: string,
	amount: number,
	name = "",
): Record<string, unknown> => ({
	id,
	kind,
	amount,
	name,
});

/**
 * Saved lines, put in storage before the page reads them, on the first load only. A line with no
 * month entered is dated to this month by the browser's own clock as the page loads, so it has no
 * reminder and nothing counted down (#223), even in a run that crosses a month's end (CR223-8).
 * The tests of counting down give their months, and fix the browser's clock (`fixClock`).
 */
export async function seedLines(page: Page, lines: Record<string, unknown>[]) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("seeded")) {
				const today = new Date();
				const enteredIn = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
				const saved = JSON.parse(value) as { lines: object[] };
				localStorage.setItem(
					key,
					JSON.stringify({
						lines: saved.lines.map((each) => ({ enteredIn, ...each })),
					}),
				);
				sessionStorage.setItem("seeded", "1");
			}
		},
		[KEY, JSON.stringify({ lines })],
	);
}

export const region = (page: Page, name: string) =>
	page.getByRole("region", { name });

/** Saved Salary details, on the first load only: RM 5,000.00 at 30 is RM 4,268.20 take-home. */
export const seedSalary = (page: Page, salary = 500_000, zakat = false) =>
	seedOnce(
		page,
		SALARY_KEY,
		savedRecord({ salary, zakat, savedOn: "2026-06-05" }),
	);

// #221: the card's statement month, BNPL every two weeks, yearly insurance, what an other payment
// is for, and Salary's zakat.
export const FORMS_221 = {
	en: {
		path: "/commitments",
		save: "Save commitment",
		card: "Credit card",
		bnpl: "Buy now, pay later",
		insurance: "Insurance or takaful",
		other: "Other regular payment",
		statement: /Statement month$/,
		purpose: /What it's for$/,
		zakat: "Zakat",
		addZakat: "Add zakat",
		useSalary: "Use Salary's figure",
		typeOwn: "Type my own amount",
		otherZakat: "Other zakat",
		fortnightly: "Every two weeks",
		error: "Please enter a whole number of payments left, from 1 to 60",
	},
	ms: {
		path: "/ms/commitments",
		save: "Simpan komitmen",
		card: "Kad kredit",
		bnpl: "Beli sekarang, bayar kemudian",
		insurance: "Insurans atau takaful",
		other: "Bayaran tetap lain",
		statement: /Bulan penyata$/,
		purpose: /Untuk apa$/,
		zakat: "Zakat",
		addZakat: "Tambah zakat",
		useSalary: "Guna angka Gaji",
		typeOwn: "Taip jumlah saya sendiri",
		otherZakat: "Zakat lain",
		fortnightly: "Setiap dua minggu",
		error: "Sila masukkan baki bayaran sebagai nombor bulat, dari 1 hingga 60",
	},
} as const;

// #222: how a car or personal loan's interest is charged, the flat rate's rate on the balance, and
// "Add loan details (optional)".
export const FORMS_222 = {
	en: {
		path: "/commitments",
		add: "Add a commitment",
		save: "Save commitment",
		car: "Car or motorbike loan",
		otherLoan: "Other loan",
		flat: "Flat rate",
		difference: "What's the difference?",
		rate: "Flat rate a year (optional)",
		months: "Months in the agreement (optional)",
		details: "Add loan details (optional)",
		left: "Months left",
		owed: "Amount still owed (optional)",
		lender: /Who lends \(optional\)$/,
		error: "Please enter a whole number of months left, from 1 to 420",
	},
	ms: {
		path: "/ms/commitments",
		add: "Tambah komitmen",
		save: "Simpan komitmen",
		car: "Pinjaman kereta atau motosikal",
		otherLoan: "Pinjaman lain",
		flat: "Kadar rata",
		difference: "Apa bezanya?",
		rate: "Kadar rata setahun (pilihan)",
		months: "Tempoh perjanjian dalam bulan (pilihan)",
		details: "Tambah butiran pinjaman (pilihan)",
		left: "Baki bulan",
		owed: "Baki yang masih terhutang (pilihan)",
		lender: /Pemberi pinjaman \(pilihan\)$/,
		error: "Sila masukkan baki bulan sebagai nombor bulat, dari 1 hingga 420",
	},
} as const;

/** Opens a kind's form with everything #222 adds open: Flat rate, the example and the details. */
export async function openAll222(
	page: Page,
	W: (typeof FORMS_222)["en" | "ms"],
	kind: string,
) {
	await page.locator("#commitment-add").click();
	const dialog = page.getByRole("dialog");
	await dialog.getByRole("button", { name: kind, exact: true }).click();
	await settle(page);
	if (kind === W.car) {
		await pick(page, W.flat, "radio");
		await dialog.getByRole("textbox", { name: W.rate }).fill("30");
		await dialog.getByRole("textbox", { name: W.months }).fill("420");
		await dialog.getByRole("textbox", { name: W.months }).press("Tab");
		await dialog.getByRole("button", { name: W.difference }).click();
	}
	await dialog.getByRole("button", { name: W.details }).click();
	await dialog.getByRole("textbox", { name: W.owed }).fill("999999.99");
	await settle(page);
	return dialog;
}

// #223: keeping the list current. The browser's clock is fixed at 10 December 2026, so lines
// entered in earlier months count down, end and remind as they would by then.
export const WORDS_223 = {
	en: {
		path: "/commitments",
		salaryPath: "/salary",
		remove: "Remove",
		removeAll: "Remove all commitments",
		clear: "Clear saved details",
		clearQuestion: /^This clears everything Petawang keeps about you/,
		cleared: "Cleared from this device",
	},
	ms: {
		path: "/ms/commitments",
		salaryPath: "/ms/salary",
		remove: "Buang",
		removeAll: "Buang semua komitmen",
		clear: "Kosongkan butiran yang disimpan",
		clearQuestion: /^Ini mengosongkan semua yang Petawang simpan/,
		cleared: "Dikosongkan daripada peranti ini",
	},
} as const;

/** An ended loan, one counting down, an old statement, and a line unchanged for 6 months. */
export const LINES_223 = [
	{ ...line(1, "car", 70_670, "Myvi"), monthsLeft: 2, enteredIn: "2026-10" },
	{ ...line(2, "ptptn", 17_813), monthsLeft: 3, enteredIn: "2026-11" },
	{ ...line(3, "card", 300_000), statement: "2026-09", enteredIn: "2026-09" },
	{ ...line(4, "rent", 90_000, "Room"), enteredIn: "2026-06" },
];

// #226: CCRIS on Commitments: the tags, the summary line, the card and the explainer.
export const CCRIS_226 = {
	en: {
		path: "/commitments",
		what: "What is CCRIS?",
		card: "What lenders can see in CCRIS",
		yes: "Yes",
		tags: /^(?:Shows in CCRIS|May not show in CCRIS|Depends on the lender)$/,
	},
	ms: {
		path: "/ms/commitments",
		what: "Apa itu CCRIS?",
		card: "Apa yang pemberi pinjaman boleh lihat dalam CCRIS",
		yes: "Ya",
		tags: /^(?:Tersenarai dalam CCRIS|Mungkin tiada dalam CCRIS|Bergantung pada pemberi pinjaman)$/,
	},
} as const;

export const LINES_226 = [
	line(1, "car", 70_670, "Myvi"),
	line(2, "ptptn", 17_813),
	line(3, "card", 300_000),
	{ ...line(4, "bnpl", 12_000), paymentsLeft: 4 },
	{ ...line(5, "otherLoan", 20_000), lender: "cooperative" },
	line(6, "rent", 90_000),
	line(7, "insurance", 10_000),
];

/** How many of those lines have a "may be on CCRIS" explanation to open. */
export const TAGS_226 = 5;

// #227: "Where to learn more", the last card before the page's foot. Its words, links and order are
// in the screen tests.
export const LEARN_227 = {
	en: { path: "/commitments", title: "Where to learn more" },
	ms: { path: "/ms/commitments", title: "Ketahui lebih lanjut" },
} as const;

/** After a new house or car loan: the offer to add it to What you own (#314; copy §10.2, §23). */
export const OFFER = {
	"/commitments": {
		add: "Add a commitment",
		house: "House loan",
		car: "Car or motorbike loan",
		amount: "Monthly instalment",
		save: "Save commitment",
		property: "Add this property to What you own?",
		link: "Add on What you own",
		close: "Close",
	},
	"/ms/commitments": {
		add: "Tambah komitmen",
		house: "Pinjaman rumah",
		car: "Pinjaman kereta atau motosikal",
		amount: "Ansuran bulanan",
		save: "Simpan komitmen",
		property: "Tambah hartanah ini ke Harta anda?",
		link: "Tambah ke Harta anda",
		close: "Tutup",
	},
} as const;

/** Adds a loan of a kind through the sheet, with its monthly amount. */
export async function addLoan(
	page: Page,
	O: (typeof OFFER)[keyof typeof OFFER],
	kind: string,
) {
	const dialog = page.getByRole("dialog");
	await page.getByRole("button", { name: O.add }).click();
	await dialog.getByRole("button", { name: kind }).click();
	await dialog.getByRole("textbox", { name: O.amount }).fill("1850");
	await dialog.getByRole("button", { name: O.save }).click();
	await expect(dialog).toHaveCount(0);
}

/** Two zakat lines for its sheet (#651): one with a name and a due month, one from before kinds. */
export const ZAKAT_651 = [
	{
		...line(21, "otherPayment", 99_999_999, "Majlis Agama Islam Negeri"),
		purpose: "zakat",
		zakatKind: "shares",
		// Lower PCB covers part of it, or with no salary the row says what to add (#654).
		zakatPaid: "payroll",
		often: "halfYearly",
		nextDue: "2026-12",
	},
	{ ...line(22, "otherPayment", 10_000), purpose: "zakat" },
];

/** Opens the Zakat sheet at each of its steps, and checks each: its list, the kinds, and a form. */
export async function eachZakatStep(
	page: Page,
	W: (typeof FORMS_221)["en" | "ms"],
	check: (at: string) => Promise<void>,
) {
	await page.locator("#commitment-zakat-edit").click();
	const dialog = page.getByRole("dialog");
	await expect(dialog.locator('[data-zakat="none"]')).toBeVisible();
	await settle(page);
	await check("zakat list");
	await dialog.getByRole("button", { name: W.addZakat }).click();
	await dialog.getByRole("button", { name: W.otherZakat }).waitFor();
	await settle(page);
	await check("zakat kinds");
	await dialog.getByRole("button", { name: W.otherZakat }).click();
	await expect(dialog.locator("#commitment-amount")).toBeFocused();
	await settle(page);
	await check("zakat form");
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toHaveCount(0);
}
