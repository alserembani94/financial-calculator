// Halaman Harta anda dalam bahasa Melayu (#307): setiap rentetan daripada
// docs/research/what-you-own-copy.md, ditulis daripada maksudnya (brand.md, suara Melayu). Yang
// bertanda draf ada dalam §17 salinan itu, untuk semakan pemilik.

import { formatRinggit } from "#/design-system";
import { formatMonth, formatMonthName, type Words } from "#/site/language";
import { ITEMS_MAX, VALUE_MAX } from "./index";
import { DECIMALS_MAX, formatPrice, formatQuantity } from "./units";
import type * as en from "./wording";

export const PAGE: Words<typeof en.PAGE> = {
	heading: "Harta anda",
	intro:
		"Apa yang anda ada dalam akaun, skim dan pelaburan, serta barang milik anda, berbanding hutang anda.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-⁠mana.",
	add: "Tambah harta",
	// Draf (§17).
	empty:
		"Belum ada apa-⁠apa. Tambah akaun bank atau harta lain yang anda miliki.",
	full: `Anda telah menambah ${ITEMS_MAX} item, had maksimum halaman ini. Buang satu untuk menambah yang lain.`,
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi apa yang anda tambah di sini kekal hanya selagi tab ini dibuka.",
};

// Draf (§17).
export const HERO: Words<typeof en.HERO> = {
	label: "Jumlah harta anda",
};

export const KINDS: Words<typeof en.KINDS> = {
	bank: { name: "Akaun bank", line: "Akaun simpanan atau semasa" },
	fd: { name: "Deposit tetap", line: "Wang disimpan untuk tempoh tetap" },
	epf: { name: "KWSP", line: "Persaraan, Sejahtera dan Fleksibel" },
	asnb: { name: "Unit amanah ASNB", line: "ASB, ASM dan dana ASNB lain" },
	th: { name: "Tabung Haji", line: "Simpanan dengan Lembaga Tabung Haji" },
	sspn: { name: "SSPN", line: "Simpanan pendidikan dengan PTPTN" },
	prs: { name: "PRS", line: "Skim Persaraan Swasta" },
	unittrust: { name: "Unit amanah", line: "Dana unit amanah lain" },
	shares: {
		name: "Saham, ETF atau REIT",
		line: "Di Bursa Malaysia atau luar negara",
	},
	gold: { name: "Emas", line: "Jongkong, syiling atau akaun emas" },
	otherinvest: {
		name: "Pelaburan lain",
		line: "Apa-⁠apa yang tiada di atas",
	},
	property: { name: "Hartanah", line: "Rumah, pangsapuri atau tanah" },
	vehicle: { name: "Kenderaan", line: "Kereta atau motosikal" },
	other: {
		name: "Barang lain milik anda",
		line: "Barang kemas, wang dipinjamkan dan lain-⁠lain",
	},
};

export const itemName: Words<typeof en.itemName> = (kind, name) =>
	name || KINDS[kind].name;

export const GROUPS: Words<typeof en.GROUPS> = {
	money: "Wang dan skim",
	investments: "Pelaburan",
	things: "Barang",
};

export const LIST: Words<typeof en.LIST> = {
	heading: "Harta anda",
	edit: "Ubah",
	// Draf (§17).
	editLabel: (name, value) => `Ubah ${name}, ${formatRinggit(value)}`,
	asAt: (month) => `Pada ${formatMonth(month, "ms")}`,
	// "unit" tidak berubah bagi satu unit.
	units: (units, price) =>
		`${formatQuantity(units)} unit pada harga ${formatPrice(price)}`,
	grams: (grams, price) =>
		`${formatQuantity(grams)} g pada harga ${formatPrice(price)} segram`,
};

export const PICKER: Words<typeof en.PICKER> = {
	title: "Apa yang anda mahu tambah?",
	cancel: "Batal",
};

export const FORM: Words<typeof en.FORM> = {
	// Draf (§17).
	back: "Kembali ke senarai jenis harta",
	name: "Nama (pilihan)",
	nameHelp: "Apa-⁠apa yang membantu anda mengenalinya.",
	value: "Nilai",
	valueThing: "Harga jualannya hari ini",
	valueThingHelp: "Anggaran anda sendiri.",
	units: "Unit",
	grams: "Gram",
	priceUnit: "Harga seunit",
	priceGram: "Harga segram",
	// Draf (§18): cadangan perubahan pada §10.2 yang diluluskan, "dalam ringgit" (CR310-2).
	unitsHelp: `Sehingga ${DECIMALS_MAX} tempat perpuluhan. Taip harga yang anda lihat hari ini, dalam ringgit: Petawang tidak mencari harga.`,
	total: "Jumlah",
	asAt: "Pada",
	asAtHelp: "Bulan nilai ini betul. Bulan ini, kecuali anda mengubahnya.",
	// Draf (§17).
	month: "Bulan",
	year: "Tahun",
	monthName: (month) => formatMonthName(month, "ms"),
	save: "Simpan",
	cancel: "Batal",
	remove: "Buang",
	// Draf (§17).
	removeLabel: (name, value) => `Buang ${name}, ${formatRinggit(value)}`,
	// Draf (§17), seperti soalan Komitmen dan Pelepasan cukai.
	removeConfirm: (name) => `Buang ${name}?`,
	removeKeep: "Kekalkan",
	errors: {
		empty: "Sila masukkan nilai, atau buang item ini.",
		zero: `Sila masukkan jumlah melebihi ${formatRinggit(0)}, atau buang item ini.`,
		"too-large": (typed) =>
			`${typed} melebihi had halaman ini (${formatRinggit(VALUE_MAX)} setiap item).`,
		future: "Sila pilih bulan ini atau lebih awal.",
		"not-number": "Sila masukkan nombor, contohnya 20 atau 12.5.",
		decimals: `Sila gunakan sehingga ${DECIMALS_MAX} tempat perpuluhan.`,
		// Draf (§18).
		"not-above-zero": "Sila masukkan nombor melebihi 0.",
		// Draf (§18).
		"total-zero": `Jumlahnya kurang daripada ${formatRinggit(1)}. Sila semak kedua-⁠dua nombor, atau buang item ini.`,
	},
	// Draf (§17).
	errorsAdding: {
		empty: "Sila masukkan nilai.",
		zero: `Sila masukkan jumlah melebihi ${formatRinggit(0)}.`,
		// Draf (§18).
		"total-zero": `Jumlahnya kurang daripada ${formatRinggit(1)}. Sila semak kedua-⁠dua nombor.`,
	},
};
