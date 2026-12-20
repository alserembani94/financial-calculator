// Menyusun petak Peta anda (#424), dalam Bahasa Melayu: the Malay twin of
// MapScreen.arrange.test.tsx, every expected word typed from the Malay copy.

import { vi } from "vitest";
import { mapArrangeCases } from "./test/arrange-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

mapArrangeCases({
	prefix: "/ms",
	overview: "Gambaran keseluruhan",
	titles: {
		left: "Baki selepas komitmen",
		takehome: "Gaji bersih",
		buffer: "Simpanan kecemasan",
		retire: "Simpanan persaraan KWSP",
		owe: "Jumlah yang anda berhutang",
		networth: "Nilai bersih",
		tax: "Pelepasan cukai tahun ini",
	},
	start: "Susun petak",
	done: "Selesai",
	reset: "Kembalikan susunan asal",
	help: "Tekan kekunci Space untuk mengangkat petak, alihkannya dengan kekunci anak panah, kemudian tekan Space sekali lagi untuk meletakkannya. Tekan Escape untuk mengembalikannya ke tempat asal. Butang pilihan pada setiap petak juga boleh mengalihkan petak itu, menukar saiznya atau menyembunyikannya.",
	hiddenHeading: "Petak tersembunyi",
	noneHidden:
		"Tiada petak tersembunyi. Petak yang anda sembunyikan akan muncul di sini.",
	addBack: (title) => `Papar semula ${title}`,
	options: (title) => `Pilihan untuk ${title}`,
	earlier: "Alih setapak ke depan",
	later: "Alih setapak ke belakang",
	size: "Saiz",
	sizes: {
		small: "Kecil",
		wide: "Lebar",
		large: "Besar",
		full: "Lebar penuh",
		tall: "Tinggi",
	},
	hide: "Sembunyikan",
	where: (title, row, col, size) =>
		`${title}, baris ${row} lajur ${col}, saiz ${size}.`,
	picked: (title) =>
		`${title} diangkat. Alihkan dengan kekunci anak panah, kemudian tekan Space untuk meletakkannya atau Escape untuk mengembalikannya.`,
	dropped: (title) => `${title} diletakkan.`,
	layoutChanged: (title) =>
		`${title} diletakkan kerana susunan petak berubah mengikut lebar skrin. Tekan Space untuk mengangkatnya semula.`,
	cancelled: (title) => `${title} dikembalikan ke tempat asalnya.`,
	hidden: (title) =>
		`${title} disembunyikan dan dialihkan ke Petak tersembunyi.`,
	shown: (title) => `${title} dipaparkan semula.`,
	edge: {
		left: (title) => `${title} tidak dapat dialihkan lagi ke depan.`,
		right: (title) => `${title} tidak dapat dialihkan lagi ke belakang.`,
		up: (title) => `${title} tidak dapat dialihkan lagi ke atas.`,
		down: (title) => `${title} tidak dapat dialihkan lagi ke bawah.`,
	},
	dsrMarker: "BNM 60%",
	allHidden:
		"Semua petak tersembunyi. Pilih Susun petak untuk memaparkannya semula.",
	notKept:
		"Susunan ini tidak dapat disimpan pada peranti ini, jadi ia akan hilang apabila anda menutup halaman.",
	resetSaid: "Semua petak kembali ke susunan asal.",
	clear: "Kosongkan butiran yang disimpan",
});
