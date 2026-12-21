// Tax relief's Other reliefs, kinds and year changes (#328), the whole page on its Malay address:
// the twin of TaxReliefScreen.other.test.tsx, every expected word typed from
// docs/research/tax-relief-copy.md's Malay, and no English from the wording modules left on the
// page. React Aria keeps the table it first reads for the page's life, so this file gives it the
// Malay one first, as src/main.tsx does.

import { expect, vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { otherCases } from "./test/other-cases";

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

const OTHER_2025 = [
	"Anda orang kurang upaya (OKU) berdaftar",
	"Pasangan anda orang kurang upaya (OKU) berdaftar",
	"Peralatan sokongan untuk ahli keluarga OKU",
	"Peralatan penyusuan susu ibu",
	"Pengecas EV atau mesin kompos",
	"Alimoni kepada bekas isteri",
];

otherCases({
	path: "/ms/tax-relief",
	heading: (year) => `Dibayar pada tahun ${year}`,
	add: "Tambah pelepasan",
	question: "Apa yang anda bayar?",
	other: "Pelepasan lain",
	back: "Kembali ke senarai pelepasan",
	otherTiles: {
		2025: OTHER_2025,
		2026: [
			...OTHER_2025.slice(0, 4),
			"Pengecas EV, mesin kompos, pengisar sisa makanan atau CCTV rumah",
			"Tarikan pelancongan dan acara kebudayaan",
			"Alimoni kepada bekas isteri",
		],
	},
	amount: (year) => `Dibayar pada tahun ${year}`,
	save: "Simpan",
	cancel: "Batal",
	edit: (name) => `Edit ${name}`,
	remove: "Buang catatan ini",
	removeYes: "Buang",
	kind: "Jenis apa?",
	errorKind: "Sila pilih jenisnya",
	errorZero: "Sila masukkan jumlah melebihi RM 0.00",
	medical: "Rawatan perubatan",
	dental: /^Pemeriksaan dan rawatan pergigian, sehingga RM\s1,000$/,
	dentalShort: "Pergigian",
	vaccination: /^Vaksinasi, sehingga RM\s1,000$/,
	vaccinationShort: "Vaksinasi",
	subLimit: "Dalam had itu, pergigian sehingga RM 1,000",
	subReached: "Pergigian: had RM 1,000.00 dicapai",
	disabledSelf: "Anda orang kurang upaya (OKU) berdaftar",
	yes: "Ya, saya berdaftar",
	fixed: "Jumlah tetap RM 7,000 setahun",
	disabledSpouse: "Pasangan anda orang kurang upaya (OKU) berdaftar",
	yesSpouse: "Ya, berdaftar",
	spouseNotApplied:
		"Pelepasan pasangan tidak terpakai bagi status yang disimpan dalam Gaji, jadi jawapan ya di sini tidak dikira.",
	notApplied:
		"Tidak dikira: pelepasan pasangan tidak terpakai bagi status yang disimpan dalam Gaji.",
	disabledInPcb:
		"PCB di sini mengambil kira pelepasan orang kurang upaya, seperti dalam potongan gaji setelah majikan anda dimaklumkan. Jika majikan tidak dimaklumkan, PCB dalam slip gaji anda lebih tinggi, dan lebih banyak mungkin dikembalikan semasa anda mengisi borang cukai.",
	tourism: "Tarikan pelancongan dan acara kebudayaan",
	notThisYear: (year) => `Bukan pelepasan bagi tahun ${year}`,
	notThisYearNote: (year) =>
		`Disimpan, tetapi tidak dikira bagi tahun ${year}.`,
	alimony: "Alimoni kepada bekas isteri",
	spouseFromSalary:
		"Pelepasan pasangan anda daripada Gaji sudah menggunakan RM 4,000.00 daripada RM 4,000.00.",
	sheetSpouseFromSalary:
		"Pelepasan pasangan anda daripada Gaji sudah menggunakan keseluruhan RM 4,000, jadi alimoni tidak menambah pelepasan anda.",
	limitsTitle: "Had yang digunakan",
	limitsEmpty:
		"Belum ada apa-apa. Setiap pelepasan dipaparkan di sini bersama hadnya setelah anda menambahnya.",
	row: (used, cap) => `${used} daripada ${cap}`,
	reached: "Had dicapai",
	over: (over) => `${over} yang melebihi had tidak dikira`,
	here: (name, amount) => `Ditambah di sini: ${name}, ${amount}`,
	year: "Tahun",
	advice:
		/\b(?:tambah lagi|baki had|gunakan baki|masih boleh dituntut|top up)\b/i,
	englishIn: (text) => {
		expect(ENGLISH.length).toBeGreaterThan(500);
		return ENGLISH.filter((words) => text.includes(words));
	},
});
