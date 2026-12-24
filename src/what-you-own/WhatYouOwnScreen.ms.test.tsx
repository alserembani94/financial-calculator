// What you own (#307), the whole page on its Malay address: the twin of WhatYouOwnScreen.test.tsx,
// every expected word typed from docs/research/what-you-own-copy.md's Malay (and its §17 drafts),
// and no English from the wording modules left on the page. React Aria keeps the table it first
// reads for the page's life, so this file gives it the Malay one first, as src/main.tsx does.

import { expect, vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { pageCases } from "./test/page-cases";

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

pageCases({
	path: "/ms/what-you-own",
	title: "Harta anda · Petawang",
	heading: "Harta anda",
	intro:
		"Apa yang anda ada dalam akaun, skim dan pelaburan, serta barang milik anda, berbanding hutang anda.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-⁠mana.",
	hero: "Nilai bersih",
	heroLine: (own, owe) => `Harta anda ${own}, tolak hutang anda ${owe}`,
	withoutEpf: "Tanpa KWSP",
	listHeading: "Harta anda",
	empty:
		"Mulakan dengan KWSP, kemudian tambah akaun bank atau apa-apa lagi milik anda.",
	add: "Tambah harta",
	full: "Anda telah menambah 50 item, had maksimum halaman ini. Buang satu untuk menambah yang lain.",
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi apa yang anda tambah di sini kekal hanya selagi tab ini dibuka. Jika anda menukar bahasa, halaman ini dimuatkan semula dan apa yang anda tambah akan hilang.",
	pickerTitle: "Apa yang anda mahu tambah?",
	groups: [
		[
			"Wang dan skim",
			[
				["Akaun bank", "Akaun simpanan atau semasa"],
				["Deposit tetap", "Wang disimpan untuk tempoh tetap"],
				["KWSP", "Persaraan, Sejahtera dan Fleksibel"],
				["Unit amanah ASNB", "ASB, ASM dan dana ASNB lain"],
				["Tabung Haji", "Simpanan dengan Lembaga Tabung Haji"],
				["SSPN", "Simpanan pendidikan dengan PTPTN"],
				["PRS", "Skim Persaraan Swasta"],
			],
		],
		[
			"Pelaburan",
			[
				["Unit amanah", "Dana unit amanah lain"],
				["Saham, ETF atau REIT", "Di Bursa Malaysia atau luar negara"],
				["Emas", "Jongkong, syiling atau akaun emas"],
				["Pelaburan lain", "Apa-⁠apa yang tiada di atas"],
			],
		],
		[
			"Barang",
			[
				["Hartanah", "Rumah, pangsapuri atau tanah"],
				["Kenderaan", "Kereta atau motosikal"],
				[
					"Barang lain milik anda",
					"Barang kemas, wang dipinjamkan dan lain-⁠lain",
				],
			],
		],
	],
	noteButton: "Apa ini?",
	noteName: (kind) => `Apa ini? ${kind}`,
	guides: "Baca lebih lanjut dalam panduan Simpanan dan pelaburan",
	guidesHref: "/ms/savings-and-investments",
	newTab: "(dibuka dalam tab baharu)",
	notes: {
		"Akaun bank": {
			note: "Wang dalam akaun simpanan atau semasa. Boleh dikeluarkan bila-bila masa. PIDM melindungi deposit sehingga RM 250,000.00 bagi setiap pendeposit di setiap bank ahli.",
			// The register is in English only, so the Malay page says so.
			check: [
				"Adakah bank ini berlesen?",
				"Senarai Bank Negara Malaysia (dalam bahasa Inggeris)",
			],
		},
		"Deposit tetap": {
			note: "Wang disimpan di bank untuk tempoh dan kadar yang tetap. Pengeluaran awal boleh mengurangkan faedah atau keuntungan.",
			// The guide's own line, as the bank account's (CR309-2, #309).
			check: [
				"Adakah bank ini berlesen?",
				"Senarai Bank Negara Malaysia (dalam bahasa Inggeris)",
			],
		},
		KWSP: {
			note: "Simpanan KWSP anda bagi setiap akaun, seperti yang dipaparkan dalam aplikasi KWSP. Caruman daripada gaji anda dikira di halaman Gaji.",
		},
		"Unit amanah ASNB": {
			note: "Unit dalam dana yang diuruskan oleh Amanah Saham Nasional Berhad. Dana harga tetap kekal pada harga RM 1.00 seunit dan membayar agihan setiap tahun.",
		},
		"Tabung Haji": {
			note: "Simpanan dengan Lembaga Tabung Haji, yang membayar agihan keuntungan setiap tahun. Sebahagiannya mungkin dikhaskan untuk haji.",
		},
		SSPN: {
			note: "Simpanan untuk pengajian tinggi anak, dikendalikan oleh PTPTN, yang membayar dividen setiap tahun. Jumlah yang anda simpan boleh layak untuk pelepasan cukai.",
		},
		PRS: {
			// Draf (#309).
			note: "Dana persaraan sukarela. 70% daripada setiap caruman disimpan hingga umur 55. Baki 30% boleh dikeluarkan setahun sekali, mulai setahun selepas menjadi ahli, dengan penalti cukai 8%, atau tanpa penalti jika untuk perumahan atau penjagaan kesihatan. Caruman anda boleh layak untuk pelepasan cukai.",
			check: [
				"Penyedia PRS:",
				"senarai Pentadbir Pencen Swasta (dalam bahasa Inggeris)",
			],
		},
		"Unit amanah": {
			note: "Unit dalam dana yang mengumpulkan wang ramai pelabur. Harganya naik turun mengikut nilai pelaburan dana itu.",
			check: [
				"Semak syarikat:",
				"Investment Checker Suruhanjaya Sekuriti (dalam bahasa Inggeris)",
			],
		},
		"Saham, ETF atau REIT": {
			note: "Bahagian pemilikan dalam syarikat, dana atau amanah pelaburan hartanah, yang dibeli dan dijual di bursa saham. Harganya berubah setiap hari dagangan.",
			check: [
				"Semak syarikat:",
				"Investment Checker Suruhanjaya Sekuriti (dalam bahasa Inggeris)",
			],
		},
		Emas: {
			note: "Emas dalam simpanan anda, atau emas yang disimpan untuk anda dalam akaun. Masukkan jumlah gram dan harga segram yang anda lihat hari ini.",
		},
		"Pelaburan lain": {
			note: "Pelaburan yang tiada dalam senarai ini, seperti kripto atau saham syarikat persendirian.",
			check: [
				"Sebelum membuat bayaran:",
				"Senarai Amaran Pelabur Suruhanjaya Sekuriti (dalam bahasa Inggeris)",
			],
		},
		Hartanah: {
			// Draf (#309).
			note: "Rumah atau tanah milik anda, dinilai pada harga jualannya hari ini, mengikut anggaran anda sendiri. Jika pinjamannya ada di Komitmen, pautkannya.",
		},
		Kenderaan: {
			note: "Kereta atau motosikal milik anda, dinilai pada harga jualannya hari ini, mengikut anggaran anda sendiri. Jika pinjamannya ada di Komitmen, pautkannya.",
		},
		"Barang lain milik anda": {
			note: "Barang lain yang boleh dijual, atau wang yang terhutang kepada anda.",
		},
	},
	epfName: "KWSP",
	notEntered: "Belum dimasukkan",
	epfEditNotEntered: "Ubah KWSP, belum dimasukkan",
	cancel: "Batal",
	back: "Kembali ke senarai jenis harta",
	name: "Nama (pilihan)",
	nameHelp: "Apa-apa yang membantu anda mengenalinya. Sehingga 40 aksara.",
	value: "Nilai",
	valueThing: "Harga jualannya hari ini",
	valueThingHelp: "Anggaran anda sendiri.",
	asAt: "Pada",
	asAtHelp: "Bulan nilai ini betul. Bulan ini, kecuali anda mengubahnya.",
	month: "Bulan",
	year: "Tahun",
	monthName: (month) => MONTHS[month - 1],
	save: "Simpan",
	edit: "Ubah",
	editLabel: (name, value) => `Ubah ${name}, ${value}`,
	remove: "Buang",
	removeLabel: (name, value) => `Buang ${name}, ${value}`,
	removeConfirm: (name) => `Buang ${name}?`,
	keep: "Kekalkan",
	tableHead: "Item Pada Kini Pada umur 60, dalam nilai wang hari ini Ubah",
	notProjected: "Tidak diunjurkan",
	noLoan: "Tiada pinjaman dipautkan",
	staleLine: (monthYear) => `Kemas kini terakhir ${monthYear}. Elok disemak.`,
	monthYear: (month, year) => `${MONTHS[month - 1]} ${year}`,
	errorEmpty: "Sila masukkan nilai, atau buang item ini.",
	errorZero: "Sila masukkan jumlah melebihi RM 0.00, atau buang item ini.",
	errorEmptyAdding: "Sila masukkan nilai.",
	errorZeroAdding: "Sila masukkan jumlah melebihi RM 0.00.",
	errorNegative: "Sila masukkan jumlah RM 0.00 atau lebih.",
	errorTooLarge: (typed) =>
		`${typed} melebihi had halaman ini (RM 100,000,000.00 setiap item).`,
	errorFuture: "Sila pilih bulan ini atau lebih awal.",
	units: "Unit",
	grams: "Gram",
	priceUnit: "Harga seunit",
	priceGram: "Harga segram",
	unitsHelp:
		"Sehingga 4 tempat perpuluhan. Taip harga yang anda lihat hari ini, dalam ringgit: Petawang tidak mencari harga.",
	total: "Jumlah",
	unitsLine: (units, price) => `${units} unit pada harga ${price}`,
	gramsLine: (grams, price) => `${grams} g pada harga ${price} segram`,
	errorNotNumber: "Sila masukkan nombor, contohnya 20 atau 12.5.",
	errorDecimals: "Sila gunakan sehingga 4 tempat perpuluhan.",
	errorNotAboveZero: "Sila masukkan nombor melebihi 0.",
	errorTotalZero:
		"Jumlahnya kurang daripada RM 0.01. Sila semak kedua-⁠dua nombor, atau buang item ini.",
	errorTotalZeroAdding:
		"Jumlahnya kurang daripada RM 0.01. Sila semak kedua-⁠dua nombor.",
	englishIn: (text) => {
		expect(ENGLISH.length).toBeGreaterThan(500);
		return ENGLISH.filter((words) => text.includes(words));
	},
});
