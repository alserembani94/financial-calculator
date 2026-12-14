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
		"Rumah atau tanah milik anda, dinilai pada harga jualannya hari ini, mengikut anggaran anda sendiri. Jika pinjamannya ada di Komitmen, pautkannya.",
	valueThing: "Harga jualannya hari ini",
	share: "Bahagian anda",
	shareHelp:
		"Jika anda memilikinya bersama orang lain, masukkan peratus bahagian anda, sehingga 2 tempat perpuluhan.",
	shareValue: "Nilai bahagian anda",
	loanQuestion: "Adakah terdapat pinjaman untuknya?",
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
		"Senarai yang disimpan di Komitmen mengandungi baris yang tidak dapat dibaca oleh versi Petawang ini. Oleh itu, pinjaman tidak dapat dipautkan buat masa ini.",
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
		"Masukkan nilainya di sana, mengikut anggaran anda sendiri. Setelah disimpan, harta itu dipautkan kepada pinjaman ini, yang kekal di Komitmen.",
	offerAdd: "Tambah ke Harta anda",
	offerClose: "Tutup",
});
