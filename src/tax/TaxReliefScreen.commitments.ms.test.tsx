// Tax relief with Commitments lines (#330), the whole page on its Malay address: the twin of
// TaxReliefScreen.commitments.test.tsx, every expected word typed from
// docs/research/tax-relief-copy.md's Malay, and no English from the wording modules left on the
// page. React Aria keeps the table it first reads for the page's life, so this file gives it the
// Malay one first, as src/main.tsx does.

import { vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { englishIn } from "#/site/test/english-in";
import * as siteMs from "#/site/wording.ms";
import { commitmentsCases } from "./test/commitments-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

commitmentsCases({
	path: "/ms/tax-relief",
	commitmentsPath: "/ms/commitments",
	heading: "Daripada Komitmen",
	toCheck: (n) => `${n} baris untuk disemak`,
	checked: "Sudah disemak",
	unanswered: "Tidak dikira sehingga anda memilih.",
	countsAs: "Dikira sebagai",
	columns: (year) => ["Baris", `Pada tahun ${year}`, "Dikira sebagai"],
	monthly: (monthly) => `${monthly} sebulan × 12`,
	change: (year) => `Tukar angka bagi tahun ${year}`,
	changeField: (year) => `Dibayar pada tahun ${year}`,
	changeDone: (monthly) =>
		`Ditukar di sini. Komitmen masih menunjukkan ${monthly} sebulan.`,
	halfYearly: "RM 600.00 setiap 6 bulan × 2",
	halfYearlyChanged:
		"Ditukar di sini. Komitmen masih menunjukkan RM 600.00 setiap 6 bulan.",
	reset: "Guna angka Komitmen",
	today: (year) =>
		`Ini komitmen anda hari ini. Jika tahun ${year} berbeza, tukar angka bagi tahun ${year}.`,
	noRelief:
		"Pinjaman kereta, peribadi dan pendidikan, kad kredit, beli sekarang bayar kemudian, pinjaman lain, sewa, cukai jalan dan caj hartanah tidak mempunyai pelepasan cukai.",
	zakat:
		'Baris zakat dikira sekali, sebagai rebat, di bawah "Bagaimana zakat anda dibayar?".',
	empty: "Belum ada apa-apa disimpan dalam Komitmen.",
	emptyLink: "Masukkan komitmen",
	save: "Simpan",
	cancel: "Batal",
	lifeAnswer: "Insurans hayat atau takaful keluarga",
	medicalAnswer: "Insurans perubatan atau pendidikan",
	insuranceNone: "Tidak dikira: kenderaan, rumah, perjalanan atau lain-lain",
	childcareAnswer: "Asuhan anak di TASKA, TADIKA atau pusat jagaan berdaftar",
	sportsAnswer: "Sukan: yuran gimnasium atau latihan",
	plainNone: "Tidak dikira",
	mainReliefs: [
		"Rawatan perubatan",
		"Penjagaan ibu bapa dan datuk nenek",
		"Yuran pengajian sendiri",
		"Buku, gajet dan internet",
		"Sukan",
		"Asuhan anak",
		"Insurans hayat atau takaful keluarga",
		"Insurans perubatan atau pendidikan",
		"Simpanan SSPN",
		"Skim Persaraan Swasta (PRS)",
		"Caruman sukarela KWSP",
	],
	donationChoices: [
		"Kepada badan yang diluluskan LHDN (sehingga 10% daripada gaji bercukai setahun)",
		"Kepada kerajaan atau pihak berkuasa tempatan (tiada had)",
	],
	limitsCommitments: (name, amount) => `Daripada Komitmen: ${name}, ${amount}`,
	limitsHere: (name, amount) => `Ditambah di sini: ${name}, ${amount}`,
	add: "Tambah pelepasan",
	donationsTile: "Derma",
	rider:
		"Polisi hayat dengan rider perubatan: premium rider dikira sebagai insurans perubatan. Penyata tahunan syarikat insurans menunjukkan pecahannya.",
	lifeTile: "Insurans hayat atau takaful keluarga",
	sheetNote: (name) => `${name} anda daripada Komitmen sudah dikira di sini.`,
	year: "Tahun",
	advice:
		/\b(?:tambah lagi|baki had|gunakan baki|masih boleh dituntut|top up|anda patut)\b/i,
	englishIn,
});
