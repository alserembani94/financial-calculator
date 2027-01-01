// Tax relief with donations, the TP1 question and zakat (#329), the whole page on its Malay address:
// the twin of TaxReliefScreen.answers.test.tsx, every expected word typed from
// docs/research/tax-relief-copy.md's Malay, and no English from the wording modules left on the
// page. React Aria keeps the table it first reads for the page's life, so this file gives it the
// Malay one first, as src/main.tsx does.

import { vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { englishIn } from "#/site/test/english-in";
import * as siteMs from "#/site/wording.ms";
import { answersCases } from "./test/answers-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

answersCases({
	path: "/ms/tax-relief",
	add: "Tambah pelepasan",
	save: "Simpan",
	saveChanges: "Simpan perubahan",
	amount: (year) => `Dibayar pada tahun ${year}`,
	edit: (name) => `Edit ${name}`,
	year: "Tahun",
	limitsTitle: "Had yang digunakan",
	donations: "Derma",
	donationsHint:
		"Wang yang diberi kepada badan yang diluluskan LHDN, atau kepada kerajaan. Hanya dikira semasa anda mengisi borang cukai.",
	donationsNote:
		"Wang yang diberi kepada individu, atau kepada tabung yang tidak diluluskan LHDN, tidak dikira. Simpan resit rasmi.",
	kind: "Jenis apa?",
	approved:
		"Kepada badan yang diluluskan LHDN (sehingga 10% daripada gaji bercukai setahun)",
	government: "Kepada kerajaan atau pihak berkuasa tempatan (tiada had)",
	errorKind: "Sila pilih jenisnya",
	errorEmpty: "Sila masukkan jumlahnya",
	donationLimit: (salaryYear, cap) => `10% daripada ${salaryYear} ialah ${cap}`,
	donationNoSalary: "Had 10% dikira setelah gaji anda disimpan.",
	limitsDonations: (used, cap) =>
		`Derma kepada badan yang diluluskan: ${used} daripada ${cap} (10% daripada gaji bercukai setahun)`,
	limitsDonationsNoSalary: (amount) =>
		`Derma kepada badan yang diluluskan: ${amount}`,
	limitsDonationsGov: (amount) =>
		`Derma kepada kerajaan atau pihak berkuasa tempatan: ${amount}, tiada had`,
	reached: "Had dicapai",
	over: (over) => `${over} yang melebihi had tidak dikira`,
	here: (name, amount) => `Ditambah di sini: ${name}, ${amount}`,
	tp1Question:
		"Adakah anda menyerahkan Borang TP1 kepada majikan untuk pelepasan ini?",
	tp1Yes: "Ya",
	tp1No: "Tidak",
	tp1NotSure: "Tidak pasti",
	tp1What:
		"Borang TP1 ialah borang yang diserahkan kepada majikan supaya PCB bulanan mengambil kira pelepasan seperti insurans, kos perubatan atau asuhan anak.",
	tp1NotSureNote:
		"Dikira sebagai Tidak. Bahagian gaji majikan anda boleh memberitahunya.",
	tp1Donations:
		"Derma tidak boleh dimasukkan dalam Borang TP1, jadi ia hanya dikira semasa anda mengisi borang cukai.",
	resultTp1Yes:
		"Pelepasan anda sudah diambil kira dalam PCB bulanan melalui Borang TP1, jadi bayaran balik di sini hanya datang daripada derma dan zakat yang dibayar di luar potongan gaji.",
	resultNone: "Tiada bayaran balik daripada apa yang dimasukkan di sini.",
	pcbYear: "PCB setahun",
	pcbSalary: (pcb) =>
		`Daripada Gaji: ${pcb} sebulan; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen`,
	pcbTp1: (pcb) =>
		`${pcb} sebulan dengan pelepasan dalam Borang TP1 anda; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen`,
	pcbZakat: (pcb, zakat) =>
		`${pcb} sebulan, tolak zakat ${zakat} yang dipotong oleh majikan; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen`,
	zakat: "Zakat",
	zakatIntro: "Zakat ditolak terus daripada cukai, sebagai rebat.",
	zakatQuestion: "Bagaimana zakat ini dibayar?",
	zakatPayroll: "Melalui majikan (potongan gaji atau Borang TP1)",
	zakatSelf: "Saya bayar sendiri",
	zakatSalaryRow:
		"Zakat pendapatan Daripada pecahan gaji anda RM 108.50 sebulan × 12",
	zakatSalaryName: "Zakat pendapatan",
	zakatTotals: {
		payroll:
			"Zakat pada tahun 2026 RM 1,302.00 Melalui majikan RM 1,302.00 PCB anda sudah berkurang sebanyak itu, jadi ia tidak menambah bayaran balik.",
		self: "Zakat pada tahun 2026 RM 1,302.00 Dibayar sendiri RM 1,302.00 Ditolak daripada cukai semasa anda mengisi borang cukai, tetapi tidak melebihi cukai setahun.",
		unanswered:
			"Zakat pada tahun 2026 RM 1,302.00 RM 1,302.00, tidak dikira sehingga anda memilih cara ia dibayar",
	},
	zakatChange: {
		button: "Tukar angka bagi tahun 2026",
		field: "Dibayar pada tahun 2026",
		zero: "Masukkan RM 0 jika anda tidak membayarnya pada tahun 2026.",
		doneSalary:
			"Ditukar di sini. Berdasarkan gaji anda, jumlahnya RM 108.50 sebulan pada tahun 2026.",
		doneLine: "Ditukar di sini. Komitmen masih menunjukkan RM 120.00 sebulan.",
		toSalary: "Guna angka Gaji",
		toCommitments: "Guna angka Komitmen",
	},
	zakatOnce: {
		tile: "Zakat yang dibayar sekali",
		hint: "Seperti zakat fitrah, wang simpanan atau pengeluaran KWSP",
		regular:
			"Bayar zakat ini setiap bulan atau setiap tahun? Tambah di halaman Komitmen.",
		which: "Zakat jenis apa?",
		kinds: [
			"Zakat fitrah",
			"Zakat wang simpanan",
			"Zakat emas",
			"Zakat saham dan pelaburan",
			"Zakat aset digital",
			"Zakat perniagaan",
			"Zakat pengeluaran KWSP",
			"Qadha zakat",
			"Zakat ASNB Kelas B",
			"Zakat lain",
		],
		asnbHint:
			"Ikut tahun pada resit. Zakat ASB bagi tahun 2026 ditolak pada 1 Januari 2027, jadi ia dikira pada tahun 2027.",
		kwsp: "KWSP memberikan resit bagi zakat yang ditolak daripada dividen Simpanan Shariah anda, tetapi kami tidak menemui kenyataan rasmi bahawa ia mengurangkan cukai, jadi ia tidak dikira di sini.",
		tabungHaji:
			"Tabung Haji membayar zakat sebelum mengagihkan keuntungan. Kami tidak menemui kenyataan rasmi bahawa anda boleh menuntutnya, jadi ia tidak dikira di sini.",
		cardRow:
			'Zakat pengeluaran KWSP Melalui majikan (potongan gaji atau Borang TP1) Ditambah di bawah "Dibayar pada tahun 2026" RM 600.00',
	},
	zakatMany: [
		"Zakat",
		"Zakat ditolak terus daripada cukai, sebagai rebat.",
		"Tabung Zakat wang simpanan RM 3,000.00 setahun",
		"Tabung: Bagaimana zakat ini dibayar? Saya bayar sendiri Tabung: Tukar angka bagi tahun 2026 RM 3,000.00",
		"Zakat perniagaan RM 150.00 setiap 3 bulan × 4",
		"Zakat perniagaan: Bagaimana zakat ini dibayar? Melalui majikan (potongan gaji atau Borang TP1) Zakat perniagaan: Tukar angka bagi tahun 2026 RM 600.00",
		"Zakat fitrah RM 120.00 setahun Zakat fitrah: Tukar angka bagi tahun 2026 RM 120.00",
		"Zakat pada tahun 2026 RM 3,720.00",
		"Melalui majikan RM 600.00 PCB anda sudah berkurang sebanyak itu, jadi ia tidak menambah bayaran balik. Jika anda memaklumkannya kepada majikan pada akhir tahun, bayaran balik anda mungkin lebih tinggi.",
		"Dibayar sendiri RM 3,120.00 Ditolak daripada cukai semasa anda mengisi borang cukai, tetapi tidak melebihi cukai setahun.",
		"Zakat anda melebihi cukai setahun. Lebihannya tidak dipulangkan.",
	],
	taxAfterNote: "Selepas pelepasan, derma dan rebat anda",
	taxAfterNoteZakat: "Selepas pelepasan, derma dan rebat anda, termasuk zakat",
	sourcesChecked: "Disemak 12 Disember 2026.",
	ppzSource:
		"PPZ, Zakat pendapatan dan nisab tahunan (dibuka dalam tab baharu)",
	ppzChecked: "Disemak 5 November 2026.",
	formBe:
		"LHDN, Nota Penerangan Borang BE 2025: zakat dan fitrah (dibuka dalam tab baharu) ASNB, Zakat Khultah (Kelas B) (dibuka dalam tab baharu) Disemak 1 Januari 2027.",
	working: "Cara ia dikira",
	rebates: {
		none: "Tolak rebat",
		self: "Tolak rebat (RM400)",
		withSpouse: "Tolak rebat (RM800)",
		zakat: "Tolak rebat (zakat)",
	},
	workingRows: (
		[
			salary,
			donations,
			total,
			reliefs,
			chargeable,
			tax,
			rebates,
			after,
			pcb,
			refund,
		],
		rebatesLabel,
	) =>
		[
			`Gaji setahun (RM 6,000.00 × 12) ${salary}`,
			`Tolak derma ${donations}`,
			`Jumlah pendapatan ${total}`,
			`Tolak pelepasan cukai ${reliefs}`,
			`Pendapatan bercukai ${chargeable}`,
			`Cukai mengikut kadar tahun 2026 ${tax}`,
			`${rebatesLabel} ${rebates}`,
			`Cukai selepas pelepasan ${after}`,
			`PCB setahun ${pcb}`,
			`Anggaran bayaran balik ${refund}`,
			"Gaji sahaja: tanpa bonus, elaun atau wang lain yang diterima.",
		].join(" "),
	advice:
		/\b(?:tambah lagi|baki had|gunakan baki|masih boleh dituntut|top up|anda patut)\b/i,
	englishIn,
});
