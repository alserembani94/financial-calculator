// Tax relief with what was paid in the year (#327), the whole page on its Malay address: the twin
// of TaxReliefScreen.paid.test.tsx, every expected word typed from docs/research/tax-relief-copy.md's
// Malay, and no English from the wording modules left on the page. React Aria keeps the table it
// first reads for the page's life, so this file gives it the Malay one first, as src/main.tsx does.

import { expect, vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { paidCases } from "./test/paid-cases";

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

paidCases({
	path: "/ms/tax-relief",
	heading: (year) => `Dibayar pada tahun ${year}`,
	empty: (year) =>
		`Belum ada apa-apa. Tambah bayaran pada tahun ${year} untuk rawatan perubatan, kursus, buku dan gajet, derma dan lain-lain.`,
	add: "Tambah pelepasan",
	sheetTitle: "Tambah pelepasan",
	question: "Apa yang anda bayar?",
	tiles: [
		[
			"Rawatan perubatan",
			"Untuk anda, pasangan atau anak: penyakit serius, rawatan kesuburan, vaksinasi, pergigian, pemeriksaan dan kesihatan mental, serta masalah pembelajaran anak. Had RM 10,000 setahun",
		],
		[
			"Penjagaan ibu bapa dan datuk nenek",
			"Rawatan perubatan, keperluan khas dan kos penjaga. Wang sara hidup mereka tidak dikira. Had RM 8,000 setahun",
		],
		[
			"Yuran pengajian sendiri",
			"Yuran pengajian anda sendiri di institusi atau badan yang diiktiraf. Had RM 7,000 setahun",
		],
		[
			"Buku, gajet dan internet",
			"Buku, majalah dan akhbar, komputer, telefon pintar atau tablet untuk kegunaan sendiri, internet atas nama anda, dan kursus peningkatan diri. Untuk anda, pasangan atau anak. Had RM 2,500 setahun",
		],
		[
			"Sukan",
			"Peralatan, sewa kemudahan, yuran pertandingan, dan yuran gimnasium atau latihan. Untuk anda, pasangan, anak atau ibu bapa. Had RM 1,000 setahun",
		],
		[
			"Asuhan anak",
			"Yuran di TASKA atau TADIKA berdaftar bagi anak berumur 6 tahun dan ke bawah, atau di pusat jagaan berdaftar bagi anak berumur 12 tahun dan ke bawah. Had RM 3,000 setahun",
		],
		[
			"Insurans hayat atau takaful keluarga",
			"Premium untuk anda, pasangan atau anak, bagi polisi yang tiada dalam Komitmen. Had RM 3,000 setahun",
		],
		[
			"Insurans perubatan atau pendidikan",
			"Premium untuk anda, pasangan atau anak, bagi polisi yang tiada dalam Komitmen. Bagi rider perubatan, hanya premium rider yang dikira. Had RM 4,000 setahun",
		],
		[
			"Simpanan SSPN",
			"Simpanan pada tahun itu tolak pengeluaran, untuk anak anda sendiri. Pengeluaran untuk pengajian tinggi anak tidak mengurangkannya. Had RM 8,000 setahun",
		],
		[
			"Skim Persaraan Swasta (PRS)",
			"Caruman kepada PRS, dan premium anuiti tertangguh. Had RM 3,000 setahun",
		],
		[
			"Caruman sukarela KWSP",
			"Berkongsi had RM 4,000 pelepasan KWSP dengan caruman KWSP daripada gaji anda. Selebihnya boleh menggunakan had RM 3,000 insurans hayat. Berkongsi RM 4,000 dengan KWSP anda, kemudian RM 3,000 dengan insurans hayat",
		],
		[
			"Derma",
			"Wang yang diberi kepada badan yang diluluskan LHDN, atau kepada kerajaan. Hanya dikira semasa anda mengisi borang cukai.",
		],
	],
	amount: (year) => `Dibayar pada tahun ${year}`,
	name: "Nama (pilihan)",
	save: "Simpan",
	saveChanges: "Simpan perubahan",
	cancel: "Batal",
	back: "Kembali ke senarai pelepasan",
	edit: (name) => `Edit ${name}`,
	remove: "Buang catatan ini",
	removeConfirm: (name) => `Buang ${name}?`,
	removeYes: "Buang",
	removeKeep: "Kekalkan",
	errorEmpty: "Sila masukkan jumlahnya",
	errorZero: "Sila masukkan jumlah melebihi RM 0.00",
	saved: "Disimpan pada peranti ini.",
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi apa yang anda tambah di sini kekal selagi tab ini dibuka sahaja.",
	limitsTitle: "Had yang digunakan",
	limitsEmpty:
		"Belum ada apa-apa. Setiap pelepasan dipaparkan di sini bersama hadnya setelah anda menambahnya.",
	row: (used, cap) => `${used} daripada ${cap}`,
	reached: "Had dicapai",
	over: (over) => `${over} yang melebihi had tidak dikira`,
	shared: "KWSP dan insurans hayat berkongsi RM 7,000.00 kesemuanya",
	here: (name, amount) => `Ditambah di sini: ${name}, ${amount}`,
	spilled: (amount) =>
		`Daripada caruman sukarela KWSP, melebihi had pelepasan KWSP: ${amount}`,
	epfFromSalary:
		"Caruman KWSP anda daripada Gaji sudah menggunakan RM 4,000.00 daripada RM 4,000.",
	limitsFromSalary:
		"Caruman KWSP anda daripada Gaji sudah menggunakan RM 4,000.00 daripada RM 4,000.00.",
	epfNoSalary:
		"Dikira seolah-olah tiada KWSP daripada gaji. Simpan gaji anda untuk melihat pembahagian penuh.",
	epfRow: "KWSP (gaji dan sukarela)",
	epfLimit:
		"Berkongsi RM 4,000 dengan KWSP anda, kemudian RM 3,000 dengan insurans hayat",
	life: "Insurans hayat atau takaful keluarga",
	medicalInsurance: "Insurans perubatan atau pendidikan",
	sports: "Sukan",
	voluntaryEpf: "Caruman sukarela KWSP",
	year: "Tahun",
	noSalary: "Masukkan gaji untuk melihat cukainya",
	advice:
		/\b(?:tambah lagi|baki had|gunakan baki|masih boleh dituntut|top up)\b/i,
	englishIn: (text) => {
		expect(ENGLISH.length).toBeGreaterThan(500);
		return ENGLISH.filter((words) => text.includes(words));
	},
});
