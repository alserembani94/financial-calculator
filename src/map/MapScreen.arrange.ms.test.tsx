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
	reset: "Kembali ke susunan asal",
	help: "Tekan Space untuk mengangkat petak. Kekunci anak panah mengalihkannya, Space meletakkannya, dan Escape mengembalikannya ke tempat asal. Butang pilihan pada setiap petak boleh mengalihkannya, menukar saiznya atau menyembunyikannya.",
	hiddenHeading: "Petak tersembunyi",
	noneHidden:
		"Tiada petak tersembunyi. Petak yang anda sembunyikan akan menunggu di sini.",
	addBack: (title) => `Papar semula ${title}`,
	options: (title) => `Pilihan untuk ${title}`,
	earlier: "Alih ke depan",
	later: "Alih ke belakang",
	size: "Saiz",
	sizes: {
		small: "Kecil",
		wide: "Lebar",
		large: "Besar",
		full: "Selebar penuh",
		tall: "Tinggi",
	},
	hide: "Sembunyikan",
	where: (title, row, col, size) =>
		`${title}, baris ${row} lajur ${col}, saiz ${size}.`,
	picked: (title) =>
		`${title} diangkat. Kekunci anak panah mengalihkannya, Space meletakkannya, Escape mengembalikannya.`,
	dropped: (title) => `${title} diletakkan.`,
	cancelled: (title) =>
		`Alihan dibatalkan. ${title} kembali ke tempat asalnya.`,
	hidden: (title) => `${title} disembunyikan. Ia ada dalam Petak tersembunyi.`,
	shown: (title) => `${title} dipaparkan semula di hujung.`,
	resetSaid: "Petak kembali ke susunan asal.",
	clear: "Kosongkan butiran yang disimpan",
});
