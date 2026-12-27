// Malay for the unsaved details band (#180), written from the meaning (docs/brand.md, Malay voice),
// typed as the English with every string widened.

import type { Words } from "#/site/language";
import type * as en from "./wording";

export const BAND: Words<typeof en.BAND> = {
	title: "Butiran ini daripada pautan",
	lineNew:
		"Butiran ini belum disimpan. Jika anda menyimpannya, ia kekal pada peranti ini. Tahun tidak disimpan.",
	lineReplace:
		"Butiran ini belum disimpan. Jika anda menggantikan butiran yang disimpan, apa-\u2060apa yang tiada dalam pautan ini turut dikosongkan. Tahun tidak disimpan.",
	lineKeepRest:
		"Butiran ini belum disimpan. Jika anda menyimpannya, butiran lain yang telah disimpan tidak berubah. Tahun tidak disimpan.",
	save: "Simpan sebagai butiran saya",
	replace: "Gantikan butiran saya",
	discard: "Buang",
	unusable: "Sebahagian nilai dalam pautan tidak dapat digunakan.",
	year: (asked: number, used: number) =>
		`Pautan ini meminta peraturan tahun ${asked}, yang tiada dalam Petawang, jadi peraturan tahun ${used} digunakan.`,
	newer:
		"Pautan ini dibuat untuk versi Petawang yang lebih baharu, jadi tiada apa-\u2060apa daripadanya digunakan.",
	blocked:
		"Pelayar ini tidak membenarkan Petawang menyimpan butiran, jadi butiran ini hilang apabila anda menutupnya.",
	askSpouse:
		"Untuk menyimpannya, pilih dahulu di halaman Gaji sama ada pasangan anda bekerja.",
	toSalary: "Pilih di halaman Gaji",
	lineCommitments:
		"Halaman ini menunjukkan komitmen daripada pautan. Komitmen ini belum disimpan.",
	replaceCommitments:
		"Menyimpan akan menggantikan seluruh senarai komitmen anda.",
	replaceOtherPay:
		"Menyimpan akan turut mengosongkan elaun, bayaran kerja lebih masa dan komisen yang anda simpan sebelum ini.",
	seeCommitments: "Lihat komitmen ini di halaman Komitmen.",
	askSpouseHere:
		"Untuk menyimpannya, pilih dahulu sama ada pasangan anda bekerja.",
	lineOwn:
		"Pautan ini mengandungi senarai harta anda. Senarai ini belum disimpan.",
	lineCommitmentsOwn:
		"Pautan ini mengandungi komitmen dan senarai harta anda. Semuanya belum disimpan.",
	replaceOwn: "Menyimpan akan menggantikan seluruh senarai di Harta anda.",
	replaceOwnButEpf:
		"Menyimpan akan menggantikan semua item di Harta anda kecuali KWSP.",
	replaceEpf:
		"Menyimpan akan menggantikan akaun KWSP yang disimpan sebelum ini dengan akaun daripada pautan ini.",
	seeOwn: "Lihat senarai daripada pautan ini di halaman Harta anda.",
};

export const SIMULATOR_LINK: Words<typeof en.SIMULATOR_LINK> = {
	line: "Halaman ini menggunakan senarai harta anda daripada pautan. Senarai ini belum disimpan.",
	link: "Simpan atau buang senarai ini di halaman Harta anda",
};

export const DONE: Words<typeof en.DONE> = {
	saved: "Disimpan sebagai butiran anda pada peranti ini",
	discarded: "Butiran daripada pautan dibuang.",
	showingSaved: "Butiran yang disimpan dipaparkan.",
};

export const CARD: Words<typeof en.CARD> = {
	fromLink: "Menggunakan butiran daripada pautan. Belum disimpan.",
};
