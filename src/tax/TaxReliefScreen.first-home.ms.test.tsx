// Tax relief with a house loan (#331), the whole page on its Malay address: the twin of
// TaxReliefScreen.first-home.test.tsx, every expected word typed from
// docs/research/tax-relief-copy.md §6.3's Malay, and no English from the wording modules left on
// the page. React Aria keeps the table it first reads for the page's life, so this file gives it
// the Malay one first, as src/main.tsx does.

import { expect, vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { firstHomeCases } from "./test/first-home-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				ms.get(path) !== words && /\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([, words]) => norm(words)),
);

firstHomeCases({
	path: "/ms/tax-relief",
	commitmentsPath: "/ms/commitments",
	heading: "Daripada Komitmen",
	countsAs: "Dikira sebagai",
	yearFigure: (amount, year) => `${amount} pada tahun ${year}`,
	yes: "Faedah pinjaman rumah pertama: rumah pertama saya, yang saya diami dan tidak disewakan, dengan perjanjian jual beli ditandatangani pada atau selepas 1 Januari 2025",
	none: "Tidak dikira",
	who: "Untuk warganegara Malaysia, bagi satu rumah sahaja.",
	before:
		"Pinjaman rumah yang perjanjiannya ditandatangani sebelum 1 Januari 2025 tidak mempunyai pelepasan.",
	priceQuestion: "Harga dalam perjanjian jual beli",
	prices: [
		"Sehingga RM 500,000: had RM 7,000",
		"RM 500,001 hingga RM 750,000: had RM 5,000",
		"Melebihi RM 750,000: tiada pelepasan",
	],
	interestField: (year) => `Faedah yang dibayar pada tahun ${year}`,
	interestHint:
		"Daripada penyata tahunan bank anda. Hanya faedah yang dikira, bukan seluruh ansuran.",
	interestNegative:
		"Sila masukkan jumlah melebihi RM 0.00, atau biarkan kosong.",
	islamic:
		"Bagi pembiayaan perumahan Islam, keuntungan yang dibayar dikira dengan cara yang sama.",
	estimate: (interest, year) =>
		`Anggaran: faedah lebih kurang ${interest} pada tahun ${year}, daripada baki terhutang, ansuran dan baki bulan dalam Komitmen. Penyata tahunan bank anda menunjukkan angka sebenar.`,
	needed:
		"Untuk mengira pelepasan ini, masukkan faedah daripada penyata tahunan bank anda, atau tambah baki terhutang dan baki bulan dalam Komitmen.",
	noEstimate: (monthly, months, total, owed) =>
		`Tiada anggaran: ${monthly} sebulan selama ${months} bulan berjumlah ${total}, tidak melebihi baki ${owed} yang terhutang dalam Komitmen, jadi faedah tidak dapat dikira daripada angka ini. Masukkan faedah daripada penyata tahunan bank anda.`,
	checkLink: "Semak butiran pinjaman dalam Komitmen",
	shared:
		"Bagi pinjaman bersama, had dibahagi antara peminjam mengikut bahagian faedah yang dibayar oleh setiap orang.",
	link: "Tambah butiran pinjaman dalam Komitmen",
	figureEstimate: (amount) => `Anggaran ${amount}`,
	neededEarlier: (year, thisYear) =>
		`Untuk mengira pelepasan ini bagi tahun ${year}, masukkan faedah daripada penyata bank anda bagi tahun ${year}. Anggaran hanya dibuat bagi tahun ${thisYear}, daripada komitmen anda hari ini.`,
	today: (year) =>
		`Ini komitmen anda hari ini. Jika tahun ${year} berbeza, tukar angka bagi tahun ${year}.`,
	limitsEstimate: (name, amount) =>
		`Daripada Komitmen: ${name}, anggaran ${amount}`,
	limitsCommitments: (name, amount) => `Daripada Komitmen: ${name}, ${amount}`,
	advice:
		/\b(?:tambah lagi|baki had|gunakan baki|masih boleh dituntut|top up|anda patut)\b/i,
	englishIn: (text) => {
		expect(ENGLISH.length).toBeGreaterThan(500);
		return ENGLISH.filter((words) => text.includes(words));
	},
});
