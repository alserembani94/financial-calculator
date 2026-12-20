// Commitments' checks on a loan's figures and what a remove says (#437), on the Malay page: the
// twin of CommitmentsScreen.checks.test.tsx, every expected word typed in Malay. React Aria keeps
// the table it first reads for the page's life, so this file gives it the Malay one first, as
// src/main.tsx does.

import { vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import * as siteMs from "#/site/wording.ms";
import { checksCases } from "./test/checks-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const hint = (example: string) =>
	`Untuk rujukan anda sahaja, contohnya "${example}". Sehingga 40 aksara.`;

checksCases({
	path: "/ms/commitments",
	kinds: {
		house: "Pinjaman rumah",
		car: "Pinjaman kereta atau motosikal",
		personal: "Pinjaman peribadi",
		card: "Kad kredit",
		bnpl: "Beli sekarang, bayar kemudian",
		ptptn: "PTPTN atau pinjaman pendidikan",
		otherLoan: "Pinjaman lain",
		rent: "Sewa",
		insurance: "Insurans atau takaful",
		otherPayment: "Bayaran tetap lain",
	},
	nameHints: {
		house: hint("Rumah keluarga"),
		car: hint("Kereta harian"),
		personal: hint("Ubah suai rumah"),
		card: hint("Kad barang dapur"),
		bnpl: hint("Telefon baharu"),
		ptptn: hint("Pinjaman ijazah"),
		otherLoan: hint("Pinjaman koperasi"),
		rent: hint("Bilik dekat tempat kerja"),
		insurance: hint("Kad perubatan"),
		otherPayment: hint("Yuran gim"),
	},
	name: "Nama (pilihan)",
	flat: "Kadar rata",
	balance: "Atas baki",
	agreementMonths: "Tempoh perjanjian dalam bulan (pilihan)",
	details: "Tambah butiran pinjaman (pilihan)",
	monthsLeft: "Baki bulan",
	owed: "Baki yang masih terhutang (pilihan)",
	save: "Simpan komitmen",
	saveEdit: "Simpan perubahan",
	monthsLeftRange:
		"Sila masukkan baki bulan sebagai nombor bulat, dari 1 hingga 420",
	agreementRange:
		"Sila masukkan tempoh perjanjian sebagai nombor bulat, dari 1 hingga 420 bulan",
	owedTooLarge: "Sila masukkan baki terhutang sehingga RM\u00a010,000,000.00",
	overAgreement: (agreement) =>
		`Sila masukkan baki bulan sehingga ${agreement} bulan, iaitu tempoh perjanjian`,
	owedOver: (monthly, months, total, owed) =>
		`${monthly} sebulan selama ${months} bulan berjumlah ${total}, kurang daripada baki ${owed} yang masih terhutang. Pinjaman yang bayaran akhirnya lebih besar, atau yang bayarannya berubah, boleh menunjukkan angka begini. Jika tidak, semak baki bulan dan baki terhutang.`,
	edit: (name) => `Edit ${name}`,
	inSentence: {
		house: "pinjaman rumah",
		car: "pinjaman kereta atau motosikal",
	},
	remove: "Buang komitmen ini",
	endedRemove: "Buang",
	removeConfirm: (name) => `Buang ${name}?`,
	removeYes: "Buang",
	removeTax: "Jawapannya di Pelepasan cukai turut dibuang.",
	removeOwnNamed: (name) =>
		`"${name}" kekal di Harta anda, tetapi tidak lagi dipautkan.`,
	removeOwnProperty:
		"Hartanah itu kekal di Harta anda, tetapi tidak lagi dipautkan.",
	removeOwnVehicle:
		"Kenderaan itu kekal di Harta anda, tetapi tidak lagi dipautkan.",
});
