// Keeping What you own current (#315) in Malay: every expected word typed from
// docs/research/what-you-own-copy.md (§5, §9, §10, §14 and §24's drafts). The cases are
// ./test/current-cases.tsx; the English twin is WhatYouOwnScreen.current.test.tsx.

import { vi } from "vitest";
import { currentCases } from "./test/current-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

const MONTHS = [
	"Januari",
	"Februari",
	"Mac",
	"April",
	"Mei",
	"Jun",
	"Julai",
	"Ogos",
	"September",
	"Oktober",
	"November",
	"Disember",
];

currentCases({
	path: "/ms/what-you-own",
	listHeading: "Harta anda",
	add: "Tambah harta",
	save: "Simpan",
	value: "Nilai",
	edit: (name, value) => `Ubah ${name}, ${value}`,
	editEpf: (value) => `Ubah KWSP, ${value}`,
	month: "Bulan",
	year: "Tahun",
	monthYear: (month, year) => `${MONTHS[month - 1]} ${year}`,
	monthName: (month) => MONTHS[month - 1],
	asAtLine: (monthYear) => `Pada ${monthYear}`,
	staleLine: (monthYear) => `Kemas kini terakhir ${monthYear}. Elok disemak.`,
	fd: ["Deposit tetap", "Wang disimpan untuk tempoh tetap"],
	sspn: ["SSPN", "Simpanan pendidikan dengan PTPTN"],
	prs: ["PRS", "Skim Persaraan Swasta"],
	rate: "Kadar setahun (pilihan)",
	placed: "Bermula pada (pilihan)",
	matures: "Matang pada (pilihan)",
	maturedNote:
		"Bulan deposit ini matang. Selepas bulan itu, Petawang menganggap deposit ini diperbaharui pada kadar yang sama. Anda boleh mengubah kadar atau bulan ini pada bila-⁠bila masa.",
	notGiven: "Tidak dinyatakan",
	rateLine: (rate) => `${rate} setahun`,
	maturesLine: (monthYear) => `Akan matang pada ${monthYear}`,
	maturedLine: (monthYear) =>
		`Telah matang pada ${monthYear}; dianggap diperbaharui pada kadar yang sama`,
	paidIn: (year) => `Jumlah dibayar bagi tahun ${year} setakat ini (pilihan)`,
	takenOut: (year) =>
		`Jumlah dikeluarkan bagi tahun ${year} setakat ini (pilihan)`,
	paidInHelp: "Direkodkan mengikut tahun.",
	paidInEpf: (year) =>
		`Caruman sukarela bagi tahun ${year} setakat ini (pilihan)`,
	paidLine: (year, amount) =>
		`Jumlah dibayar bagi tahun ${year} setakat ini: ${amount}`,
	takenLine: (year, amount) =>
		`Jumlah dikeluarkan bagi tahun ${year} setakat ini: ${amount}`,
	paidEpfLine: (year, amount) =>
		`Caruman sukarela bagi tahun ${year} setakat ini: ${amount}`,
	newYear: (year) =>
		`Tahun baharu: masukkan jumlah yang anda bayar bagi tahun ${year}.`,
	errorFuture: "Sila pilih bulan ini atau lebih awal.",
	errorMaturesBefore: "Sila pilih bulan selepas deposit bermula.",
	errorRate: "Sila masukkan kadar antara 0.00% hingga 50.00% setahun.",
	errorYearTooLarge: (typed) =>
		`${typed} melebihi had halaman ini (RM 100,000,000.00).`,
	errorNegative: "Sila masukkan jumlah RM 0.00 atau lebih.",
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi apa yang anda tambah di sini kekal hanya selagi tab ini dibuka. Jika anda menukar bahasa, halaman ini dimuatkan semula dan apa yang anda tambah akan hilang.",
});
