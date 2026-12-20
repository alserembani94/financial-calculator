// EPF on What you own, and the one figure it shares with Your map (#311), on the Malay address:
// the twin of WhatYouOwnScreen.epf.test.tsx, every expected word typed from
// docs/research/what-you-own-copy.md's Malay (and its §19 drafts), and no English from the
// wording modules left on the page. React Aria gets the Malay table first, as src/main.tsx does.

import { expect, vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { epfCases } from "./test/epf-cases";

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

epfCases({
	path: "/ms/what-you-own",
	mapPath: "/ms/map",
	listHeading: "Harta anda",
	hero: "Nilai bersih",
	heroLine: (own, owe) => `Harta anda ${own}, tolak hutang anda ${owe}`,
	withoutEpf: "Tanpa KWSP",
	heroLeft: "Baki bulan ini selepas simpanan dan pelaburan",
	add: "Tambah harta",
	pickerTitle: "Apa yang anda mahu tambah?",
	moneyGroup: "Wang dan skim",
	edit: "Ubah",
	save: "Simpan",
	cancel: "Batal",
	back: "Kembali ke senarai jenis harta",
	remove: "Buang",
	epfName: "KWSP",
	epfLine: "Persaraan, Sejahtera dan Fleksibel",
	notEntered: "Belum dimasukkan",
	editNotEntered: "Ubah KWSP, belum dimasukkan",
	editLabel: (value) => `Ubah KWSP, ${value}`,
	asAtLine: (monthYear) => `Pada ${monthYear}`,
	monthYear: (month, year) => `${MONTHS[month - 1]} ${year}`,
	total: "Jumlah",
	intro:
		"Seperti dalam aplikasi KWSP anda. Akaun Persaraan ialah angka yang sama di Peta anda.",
	intro55:
		"Seperti dalam aplikasi KWSP anda. Jumlah Akaun 55 dan Akaun Emas ialah angka yang sama di Peta anda.",
	persaraan: "Akaun Persaraan",
	sejahtera: "Akaun Sejahtera",
	fleksibel: "Akaun Fleksibel",
	akaun55: "Akaun 55",
	emas: "Akaun Emas",
	note: "KWSP sentiasa kekal dalam senarai. Jika akaun kosong, biarkan pada 0.00.",
	age: "Umur anda",
	ageHelp: "Akaun KWSP berubah pada umur 55, jadi borang ini memerlukannya.",
	monthly: "Caruman sukarela sebulan (pilihan)",
	monthlyHelp:
		"Hanya yang anda tambah sendiri, selain KWSP daripada gaji yang diambil daripada Gaji.",
	route: "Cara caruman ini dibayar",
	topup: "i\u2060-\u2060Topup, melalui potongan gaji oleh majikan",
	simpan: "i\u2060-\u2060Simpan, anda bayar sendiri",
	yearLimit: (yearly) =>
		`Ini bersamaan ${yearly} setahun. Had KWSP bagi caruman sukarela seperti i\u2060-\u2060Simpan ialah RM 100,000.00 setahun.`,
	invest: "Nilai unit i\u2060-\u2060Invest (pilihan)",
	investHelp:
		"Nilai unit yang anda beli melalui i\u2060-\u2060Invest. Wang itu telah dipindahkan daripada Akaun Persaraan, jadi tidak termasuk dalam akaun di atas atau dalam jumlah semua akaun KWSP.",
	investHelp55:
		"Nilai unit yang anda beli melalui i\u2060-\u2060Invest. Unit ini tidak termasuk dalam akaun di atas atau dalam jumlah semua akaun KWSP.",
	investAsAt: "Nilai unit i\u2060-\u2060Invest pada",
	moved:
		"Pada umur 55, KWSP telah memindahkan simpanan ketiga-tiga akaun anda ke Akaun 55. Kemas kini angka ini berdasarkan i\u2060-\u2060Akaun.",
	combined:
		"Ini ialah satu angka yang anda masukkan di Peta anda bagi gabungan Akaun 55 dan Akaun Emas. Jika anda tahu baki setiap akaun, masukkan baki itu secara berasingan.",
	errAccount: (typed) =>
		`${typed} melebihi had halaman ini (RM 5,000,000.00 setiap akaun).`,
	errMonthly: (typed) =>
		`${typed} melebihi had halaman ini (RM 100,000.00 sebulan).`,
	errItem: (typed) =>
		`${typed} melebihi had halaman ini (RM 100,000,000.00 setiap item).`,
	errRoute: "Sila pilih cara caruman ini dibayar.",
	errAgeRequired: "Sila masukkan umur anda",
	errAgeRange: "Sila masukkan umur dari 15 hingga 99",
	errAgeNotWhole: "Sila masukkan umur anda dalam tahun penuh",
	errNegative: "Sila masukkan jumlah RM 0.00 atau lebih.",
	accountsLine: (p, s, f) => `Persaraan ${p} · Sejahtera ${s} · Fleksibel ${f}`,
	accounts55Line: (a, e) => `Akaun 55 ${a} · Akaun Emas ${e}`,
	voluntaryLine: (amount, route) =>
		`Menambah ${amount} sebulan melalui ${route}`,
	investLine: (value, monthYear) =>
		`Unit i\u2060-\u2060Invest bernilai ${value} pada ${monthYear}. Tidak dikira dalam jumlah semua akaun KWSP.`,
	mapPersaraan: "Baki Akaun Persaraan sekarang",
	mapEditOnOwn: "Ubah di Harta anda",
	mapAlsoShown:
		"Juga dipaparkan di Harta anda, bersama akaun KWSP anda yang lain.",
	englishIn: (text) => {
		expect(ENGLISH.length).toBeGreaterThan(500);
		return ENGLISH.filter((words) => text.includes(words));
	},
});
