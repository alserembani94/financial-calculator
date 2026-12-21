// Tax relief with donations, the TP1 question and zakat (#329), the whole page on its Malay address:
// the twin of TaxReliefScreen.answers.test.tsx, every expected word typed from
// docs/research/tax-relief-copy.md's Malay, and no English from the wording modules left on the
// page. React Aria keeps the table it first reads for the page's life, so this file gives it the
// Malay one first, as src/main.tsx does.

import { expect, vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { answersCases } from "./test/answers-cases";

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
		"Kepada badan yang diluluskan LHDN (sehingga 10% daripada gaji setahun)",
	government: "Kepada kerajaan atau pihak berkuasa tempatan (tiada had)",
	errorKind: "Sila pilih jenisnya",
	errorEmpty: "Sila masukkan jumlahnya",
	donationLimit: (salaryYear, cap) => `10% daripada ${salaryYear} ialah ${cap}`,
	donationNoSalary: "Had 10% dikira setelah gaji anda disimpan.",
	limitsDonations: (used, cap) =>
		`Derma kepada badan yang diluluskan: ${used} daripada ${cap} (10% daripada gaji setahun)`,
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
	zakatAmount: (zakat) => `Zakat, sebagai rebat: ${zakat}`,
	zakatQuestion: "Bagaimana zakat anda dibayar?",
	zakatPayroll:
		"Majikan menolaknya daripada PCB saya (melalui potongan gaji atau Borang TP1)",
	zakatSelf: "Saya bayar sendiri",
	zakatOnce:
		"Zakat ditolak terus daripada cukai, sekali sahaja: daripada Gaji atau Komitmen, bukan kedua-duanya.",
	zakatAmountUnanswered: (zakat) =>
		`Zakat: ${zakat}, tidak dikira sehingga anda memilih cara ia dibayar`,
	zakatWorking: (monthly, months) => `${monthly} sebulan × ${months}`,
	zakatPayrollNote:
		"Majikan anda memotongnya bersama PCB, jadi PCB anda sudah berkurang sebanyak itu, dan ia tidak menambah bayaran balik.",
	zakatSelfNote:
		"Ia ditolak terus daripada cukai semasa anda mengisi borang cukai, tetapi tidak melebihi cukai anda bagi tahun itu.",
	taxAfterNote: "Selepas pelepasan, derma dan rebat anda",
	taxAfterNoteZakat: "Selepas pelepasan, derma dan rebat anda, termasuk zakat",
	sourcesChecked: "Disemak 12 Disember 2026.",
	ppzSource:
		"PPZ, Zakat pendapatan dan nisab tahunan (dibuka dalam tab baharu)",
	ppzChecked: "Disemak 5 November 2026.",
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
	englishIn: (text) => {
		expect(ENGLISH.length).toBeGreaterThan(500);
		return ENGLISH.filter((words) => text.includes(words));
	},
});
