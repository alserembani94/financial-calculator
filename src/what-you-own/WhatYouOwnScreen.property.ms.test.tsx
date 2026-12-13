// A property's share and its loan link (#314), What you own and Commitments in Malay: every
// expected word typed from docs/research/what-you-own-copy.md (§5, §9, §10.2, §23) and Commitments'
// Malay copy, so a Malay screen never shows an English string. The cases are
// ./test/property-cases.tsx; the English twin is WhatYouOwnScreen.property.test.tsx.

import { vi } from "vitest";
import { propertyCases } from "./test/property-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

propertyCases({
	ownPath: "/ms/what-you-own",
	commitmentsPath: "/ms/commitments",
	addOwn: "Tambah harta",
	property: "Hartanah",
	vehicle: "Kenderaan",
	noteButton: (kind) => `Apa ini? ${kind}`,
	propertyNote:
		"Rumah atau tanah milik anda, dinilai pada harga jualannya hari ini, mengikut anggaran anda sendiri. Jika ada pinjaman di Komitmen, pautkannya.",
	valueThing: "Harga jualannya hari ini",
	share: "Bahagian anda",
	shareHelp:
		"Jika dimiliki bersama, bahagian milik anda, dalam peratus, sehingga 2 tempat perpuluhan.",
	shareValue: "Nilai bahagian anda",
	loanQuestion: "Adakah ia mempunyai pinjaman?",
	noLoan: "Tiada pinjaman",
	loanOption: (name, owed) => `${name} (baki hutang ${owed})`,
	loanOptionNotGiven: (name) => `${name} (baki hutang tidak dimasukkan)`,
	noLoans: {
		property:
			"Untuk memautkan pinjaman rumah, tambahkannya di Komitmen dahulu.",
		vehicle:
			"Untuk memautkan pinjaman kereta atau motosikal, tambahkannya di Komitmen dahulu.",
	},
	afterLoan: "Milik anda selepas pinjaman",
	loansUnreadable:
		"Komitmen menyimpan sesuatu yang tidak dapat dibaca oleh versi Petawang ini, jadi pinjaman tidak dapat dipautkan buat masa ini.",
	save: "Simpan",
	editLabel: (name, value) => `Ubah ${name}, ${value}`,
	remove: "Buang",
	removeConfirm: (name) => `Buang ${name}?`,
	removeLabel: (name, value) => `Buang ${name}, ${value}`,
	shareLine: (share, value) => `Bahagian anda: ${share}% daripada ${value}`,
	afterLoanLine: (after, owed) =>
		`Milik anda selepas pinjaman: ${after} (baki hutang ${owed})`,
	afterLoanNotGiven:
		"Dipautkan kepada pinjaman di Komitmen. Masukkan baki hutangnya di sana untuk melihat milik anda selepas pinjaman.",
	errorShareNotNumber: "Sila masukkan nombor, contohnya 50 atau 33.33.",
	errorShareDecimals: "Sila gunakan sehingga 2 tempat perpuluhan.",
	errorShareRange:
		"Sila masukkan bahagian melebihi 0% dan tidak lebih daripada 100%.",
	hero: "Nilai bersih",
	addCommitment: "Tambah komitmen",
	houseLoan: "Pinjaman rumah",
	carLoan: "Pinjaman kereta atau motosikal",
	personalLoan: "Pinjaman peribadi",
	editHouseLoan: "Edit pinjaman rumah",
	removeCommitment: "Buang komitmen ini",
	removeYes: "Buang",
	removeHouseLoan: "Buang pinjaman rumah?",
	offerQuestion: {
		property: "Tambah hartanah ini ke Harta anda?",
		vehicle: "Tambah kenderaan ini ke Harta anda?",
	},
	offerHelp:
		"Anda masukkan nilainya di sana, mengikut anggaran anda sendiri. Selepas disimpan, pinjaman ini kekal di sini dan dipautkan kepadanya.",
	offerAdd: "Tambah di Harta anda",
	offerClose: "Tutup",
});
