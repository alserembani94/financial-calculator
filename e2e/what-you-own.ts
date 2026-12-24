// What you own's words, saved items and steps, for what-you-own.spec.ts and its -large-text and -axe
// specs.

import type { Page } from "@playwright/test";
import { escapeRegExp } from "../src/escape-reg-exp";
import { expect } from "./fixtures";
import { SALARY_KEY, seedOnce } from "./page";

export const KEY = "petawang-what-you-own";

export const WORDS = {
	en: {
		path: "/what-you-own",
		from: "/salary",
		title: "What you own · Petawang",
		list: "What you own",
		add: "Add what you own",
		picker: "What do you want to add?",
		bank: "Bank account",
		property: "Property",
		gold: "Gold",
		epf: "EPF",
		grams: "Grams",
		priceGram: "Price a gram",
		unitsTotal: "Total",
		goldLine: "20 g at RM 512.40 a gram",
		shares: "Shares, ETFs or REITs",
		units: "Units",
		priceUnit: "Price a unit",
		errorNotNumber: "Please enter a number, such as 20 or 12.5.",
		name: "Name (optional)",
		value: "Value",
		valueThing: "What it would sell for today",
		month: "Month",
		save: "Save",
		edit: (name: string) => `Edit ${name}`,
		remove: (name: string) => `Remove ${name}`,
		yes: "Remove",
		errorEmpty: "Please enter the value.",
		asAt: "December 2026",
		needsAge: "Needs your age",
		noLoan: "No loan to take off",
		empty: "Start with EPF, then add a bank account or anything else you own.",
		notEntered: "Not entered yet",
		epfEdit: "Edit EPF",
		age: "Your age",
		persaraan: "Akaun Persaraan",
		sejahtera: "Akaun Sejahtera",
		fleksibel: "Akaun Fleksibel",
		monthly: "Voluntary contribution a month (optional)",
		invest: "Value of i\u2060-\u2060Invest units (optional)",
		errorAge: "Enter your age",
		errorNegative: "Please enter an amount of RM 0.00 or more.",
		errorAccount:
			"RM 5,000,000.01 is more than this page can keep (RM 5,000,000.00 an account).",
		errorRoute: "Please choose how it's paid.",
		yearLimit:
			"That's RM 108,000.00 a year. EPF's limit for voluntary contributions such as i\u2060-\u2060Simpan is RM 100,000.00 a year.",
		map: "/map",
		noteName: (kind: string) => `What is this? ${kind}`,
		guidesHref: "/savings-and-investments",
	},
	ms: {
		path: "/ms/what-you-own",
		from: "/ms/salary",
		title: "Harta anda · Petawang",
		list: "Harta anda",
		add: "Tambah harta",
		picker: "Apa yang anda mahu tambah?",
		bank: "Akaun bank",
		property: "Hartanah",
		gold: "Emas",
		epf: "KWSP",
		grams: "Gram",
		priceGram: "Harga segram",
		unitsTotal: "Jumlah",
		goldLine: "20 g pada harga RM 512.40 segram",
		shares: "Saham, ETF atau REIT",
		units: "Unit",
		priceUnit: "Harga seunit",
		errorNotNumber: "Sila masukkan nombor, contohnya 20 atau 12.5.",
		name: "Nama (pilihan)",
		value: "Nilai",
		valueThing: "Harga jualannya hari ini",
		month: "Bulan",
		save: "Simpan",
		edit: (name: string) => `Ubah ${name}`,
		remove: (name: string) => `Buang ${name}`,
		yes: "Buang",
		errorEmpty: "Sila masukkan nilai.",
		asAt: "Disember 2026",
		needsAge: "Perlu umur anda",
		noLoan: "Tiada pinjaman untuk ditolak",
		empty:
			"Mulakan dengan KWSP, kemudian tambah akaun bank atau apa-apa lagi milik anda.",
		notEntered: "Belum dimasukkan",
		epfEdit: "Ubah KWSP",
		age: "Umur anda",
		persaraan: "Akaun Persaraan",
		sejahtera: "Akaun Sejahtera",
		fleksibel: "Akaun Fleksibel",
		monthly: "Caruman sukarela sebulan (pilihan)",
		invest: "Nilai unit i\u2060-\u2060Invest (pilihan)",
		errorAge: "Sila masukkan umur anda",
		errorNegative: "Sila masukkan jumlah RM 0.00 atau lebih.",
		errorAccount:
			"RM 5,000,000.01 melebihi had halaman ini (RM 5,000,000.00 setiap akaun).",
		errorRoute: "Sila pilih cara caruman ini dibayar.",
		yearLimit:
			"Ini bersamaan RM 108,000.00 setahun. Had KWSP bagi caruman sukarela seperti i\u2060-\u2060Simpan ialah RM 100,000.00 setahun.",
		map: "/ms/map",
		noteName: (kind: string) => `Apa ini? ${kind}`,
		guidesHref: "/ms/savings-and-investments",
	},
} as const;

export type Lang = keyof typeof WORDS;

export const LANGS = Object.keys(WORDS) as Lang[];

/**
 * A picker tile, by its kind's name: its name for screen readers is the kind's name, then its
 * line (QA307-4).
 */
export const tileName = (kind: string) => new RegExp(`^${escapeRegExp(kind)} `);

/** Saved items, on the first load only, so a reload reads what the page saved. */
export async function seedItems(page: Page, items: Record<string, unknown>[]) {
	await seedOnce(page, KEY, JSON.stringify({ version: 2, items }));
}

/** Salary's saved details at an age, on the first load only, as the Salary screen keeps them. */
export const seedSalary = (page: Page, age: number) =>
	seedOnce(page, SALARY_KEY, JSON.stringify(salaryAt(age)));

export const salaryAt = (age: number) => ({
	salary: 500_000,
	age,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-12-01",
});

export const total = (page: Page) =>
	page.locator('[data-figure="own"]').getAttribute("data-sen");

/**
 * Where the text of each element matching `selector` wraps onto a new line: "before|after", four
 * characters each side. An amount should wrap only after a thousands comma, never between two of
 * its digits (QA307-5).
 */
export const wrapsIn = (page: Page, selector: string) =>
	page.locator(selector).evaluateAll((elements) =>
		elements.flatMap((element) => {
			const chars: { ch: string; top: number }[] = [];
			const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
			for (let node = walker.nextNode(); node; node = walker.nextNode()) {
				const text = node.textContent ?? "";
				for (let i = 0; i < text.length; i++) {
					const range = document.createRange();
					range.setStart(node, i);
					range.setEnd(node, i + 1);
					const rect = range.getClientRects()[0];
					if (rect && rect.width > 0)
						chars.push({ ch: text[i], top: rect.top });
				}
			}
			const wraps: string[] = [];
			for (let i = 1; i < chars.length; i++)
				if (chars[i].top > chars[i - 1].top + 2)
					wraps.push(
						`${chars
							.slice(Math.max(0, i - 4), i)
							.map(({ ch }) => ch)
							.join("")}|${chars
							.slice(i, i + 4)
							.map(({ ch }) => ch)
							.join("")}`,
					);
			return wraps;
		}),
	);

/** A wrap between two of an amount's digits, or a digit and its decimal point. */
export const midAmount = (wrap: string) => /[\d.]\|[\d.]/.test(wrap);

/** Adds gold through the picker: grams and a price a gram, with the total shown as they're typed. */
export async function addGold(
	page: Page,
	W: (typeof WORDS)[Lang],
	grams: string,
	price: string,
	total: string,
) {
	await page.getByRole("button", { name: W.add }).click();
	const sheet = page.getByRole("dialog");
	await sheet.getByRole("button", { name: tileName(W.gold) }).click();
	await expect(sheet).toHaveAccessibleName(W.gold);
	await expect(sheet.getByRole("textbox", { name: W.name })).toBeFocused();
	await sheet.getByRole("textbox", { name: W.grams, exact: true }).fill(grams);
	await sheet.getByRole("textbox", { name: W.priceGram }).fill(price);
	await expect(sheet.locator('[data-figure="total"]')).toHaveText(
		`${W.unitsTotal}${total}`,
	);
	await sheet.getByRole("button", { name: W.save }).click();
	await expect(page.getByRole("dialog")).toHaveCount(0);
}

/** Adds an item through the picker: its tile, a name if given, and its value. */
export async function add(
	page: Page,
	W: (typeof WORDS)[Lang],
	tile: string,
	value: string,
	{ name, label = W.value }: { name?: string; label?: string } = {},
) {
	await page.getByRole("button", { name: W.add }).click();
	const sheet = page.getByRole("dialog");
	await expect(sheet).toHaveAccessibleName(W.picker);
	await sheet.getByRole("button", { name: tileName(tile) }).click();
	await expect(sheet).toHaveAccessibleName(tile);
	await expect(sheet.getByRole("textbox", { name: W.name })).toBeFocused();
	if (name) await page.keyboard.type(name);
	await sheet.getByRole("textbox", { name: label }).fill(value);
	await sheet.getByRole("button", { name: W.save }).click();
	await expect(page.getByRole("dialog")).toHaveCount(0);
}

// #312: net worth, the split by when money can be used and what's owed from Commitments.
export const COMMITMENTS_KEY = "petawang-commitments";

export const NW = {
	en: {
		hero: "Net worth",
		split: "By when you can use it",
		owe: "What you owe",
		negative: "You owe more than you've listed as owned.",
		commitments: "/commitments",
		addCommitment: "Add a commitment",
		card: "Credit card",
		cardAmount: "Amount owed on your latest statement",
		saveCommitment: "Save commitment",
	},
	ms: {
		hero: "Nilai bersih",
		split: "Mengikut bila boleh digunakan",
		owe: "Hutang anda",
		negative: "Hutang anda lebih daripada harta yang anda senaraikan.",
		commitments: "/ms/commitments",
		addCommitment: "Tambah komitmen",
		card: "Kad kredit",
		cardAmount: "Jumlah terhutang dalam penyata terkini",
		saveCommitment: "Simpan komitmen",
	},
} as const;

/** The worked case: EPF by account, a bank account, PRS and a house, RM 542,500.50 in all. */
export const NW_ITEMS = [
	{
		id: 1,
		kind: "epf",
		name: "",
		asAt: "2026-12",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
		enteredOn: "2026-12-01",
	},
	{
		id: 2,
		kind: "bank",
		name: "Salary account",
		asAt: "2026-12",
		value: 1_250_050,
	},
	{ id: 3, kind: "prs", name: "", asAt: "2026-12", value: 1_000_000 },
	{ id: 4, kind: "property", name: "", asAt: "2026-12", value: 46_000_000 },
];

/** Against a house loan, rent (owes nothing), a card and a personal loan with no amount owed. */
export const NW_LINES = [
	{
		id: 1,
		kind: "house",
		amount: 185_000,
		name: "Rumah Kajang",
		enteredIn: "2026-12",
		owed: 38_200_000,
	},
	{ id: 2, kind: "rent", amount: 150_000, name: "", enteredIn: "2026-12" },
	{ id: 3, kind: "card", amount: 620_000, name: "", enteredIn: "2026-12" },
	{ id: 4, kind: "personal", amount: 42_000, name: "", enteredIn: "2026-12" },
];

/** Commitments' saved lines, on the first load only. */
export const seedCommitments = (page: Page, lines: Record<string, unknown>[]) =>
	seedOnce(page, COMMITMENTS_KEY, JSON.stringify({ lines }));

/** #313's words, typed from the copy (§3, §7, §8, §22). */
export const MW = {
	en: {
		months: "Months of commitments covered",
		working: "How it's worked out",
		firstWorking:
			"Each value is the one you typed, at its own date. Petawang doesn't grow it to today or look up prices.",
	},
	ms: {
		months: "Komitmen yang boleh ditampung",
		working: "Cara ia dikira",
		firstWorking:
			"Setiap nilai ialah angka yang anda masukkan, pada tarikh angka itu. Petawang tidak menyelaraskannya kepada nilai hari ini dan tidak mencari harga semasa.",
	},
} as const;

/** #312's worked case with RM 500.00 a month paid into EPF on top: saving and investing. */
export const MW_ITEMS = [
	{ ...NW_ITEMS[0], monthly: 50_000, route: "simpan" },
	...NW_ITEMS.slice(1),
];

/** #314's words, typed from the copy (§5, §10.2, §23). */
export const PW = {
	en: {
		loanQuestion: "Is there a loan on it?",
		owed: (owed: string) => `(owed ${owed})`,
		edit: (name: string, value: string) => `Edit ${name}, ${value}`,
	},
	ms: {
		loanQuestion: "Adakah terdapat pinjaman untuknya?",
		owed: (owed: string) => `(baki hutang ${owed})`,
		edit: (name: string, value: string) => `Ubah ${name}, ${value}`,
	},
} as const;

/** What you own's items at version 3, with a share (#314), on the first load only. */
export async function seedShared(page: Page, items: Record<string, unknown>[]) {
	await seedOnce(page, KEY, JSON.stringify({ version: 3, items }));
}

/** The longest a linked property's row and form get: RM 100,000,000.00 at 33.33%, long names. */
export const LINKED = [
	{
		id: 1,
		kind: "property",
		name: "Rumah teres dua tingkat, Seri Kembangan",
		asAt: "2026-12",
		value: 10_000_000_000,
		share: 3333,
	},
];

export const LINKED_LINES = [
	{
		id: 1,
		kind: "house",
		amount: 10_000_000,
		name: "Pinjaman perumahan kerajaan di Putrajaya",
		enteredIn: "2026-12",
		owed: 1_000_000_000,
		assetId: 1,
	},
	{
		id: 2,
		kind: "house",
		amount: 10_000_000,
		name: "Pembiayaan semula rumah di Seri Kembangan",
		enteredIn: "2026-12",
	},
];

/** #315's words, typed from the copy (§5, §10, §14, §24). */
export const CW = {
	en: {
		fd: "Fixed deposit",
		rateField: "Rate a year (optional)",
		placed: "Placed in (optional)",
		matures: "Matures on (optional)",
		month: "Month",
		jan: "January",
		errorMatures: "Please choose a date after the deposit was placed.",
		edit: (name: string, value: string) => `Edit ${name}, ${value}`,
	},
	ms: {
		fd: "Deposit tetap",
		rateField: "Kadar setahun (pilihan)",
		placed: "Bermula pada (pilihan)",
		matures: "Matang pada (pilihan)",
		month: "Bulan",
		jan: "Januari",
		errorMatures: "Sila pilih bulan selepas deposit bermula.",
		edit: (name: string, value: string) => `Ubah ${name}, ${value}`,
	},
} as const;

/** An old bank account, a matured deposit with a long name, SSPN and EPF with this year's amounts. */
export const CURRENT_ITEMS = [
	{
		id: 1,
		kind: "bank",
		name: "Old account",
		asAt: "2026-05",
		value: 1_000_000,
	},
	{
		id: 2,
		kind: "fd",
		name: "Twelve-month deposit renewed",
		asAt: "2026-09",
		value: 9_999_999_999,
		rate: 385,
		placed: "2025-10",
		maturity: "2026-10",
	},
	{
		id: 3,
		kind: "sspn",
		name: "",
		asAt: "2026-12",
		value: 1_200_000,
		paidThisYear: { year: 2026, amount: 300_000 },
		takenOutThisYear: { year: 2026, amount: 50_000 },
	},
	{
		id: 4,
		kind: "epf",
		name: "",
		asAt: "2026-12",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
		enteredOn: "2026-12-01",
		paidThisYear: { year: 2026, amount: 9_999_999_999 },
	},
];

/** What you own's items at version 4 (#315), on the first load only. */
export async function seedCurrent(
	page: Page,
	items: Record<string, unknown>[],
) {
	await seedOnce(page, KEY, JSON.stringify({ version: 4, items }));
}

/** #316's words, typed from the copy (§5, §10, §25), never imported from the wording modules. */
export const PJ = {
	en: {
		ownRate: "Your rate a year (optional)",
		asnb: "ASNB unit trust",
		edit: (name: string, value: string) => `Edit ${name}, ${value}`,
	},
	ms: {
		ownRate: "Kadar anda setahun (pilihan)",
		asnb: "Unit amanah ASNB",
		edit: (name: string, value: string) => `Ubah ${name}, ${value}`,
	},
} as const;

/** A scheme of each kind, a bank account, a PRS without a rate, a deposit with its rate, and EPF. */
export const PROJECTED_ITEMS = [
	{ id: 1, kind: "asnb", name: "", asAt: "2026-12", value: 2_000_000 },
	{ id: 2, kind: "th", name: "", asAt: "2026-12", value: 1_000_000 },
	{ id: 3, kind: "sspn", name: "", asAt: "2026-12", value: 500_000 },
	{ id: 4, kind: "bank", name: "", asAt: "2026-12", value: 800_000 },
	{ id: 5, kind: "prs", name: "", asAt: "2026-12", value: 1_500_000 },
	{
		id: 6,
		kind: "fd",
		name: "Twelve-month deposit renewed",
		asAt: "2026-12",
		value: 9_999_999_999,
		rate: 385,
	},
	{
		id: 7,
		kind: "epf",
		name: "",
		asAt: "2026-12",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
		enteredOn: "2026-12-01",
	},
];

/** What you own's items at version 5 (#316), on the first load only. */
export async function seedProjected(
	page: Page,
	items: Record<string, unknown>[],
) {
	await seedOnce(page, KEY, JSON.stringify({ version: 5, items }));
}
