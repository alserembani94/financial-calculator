// Menyusun petak Peta anda (#424): Bahasa Melayu, ditulis daripada maksud (brand.md), untuk semakan
// pakar bahasa Melayu. "Petak", bukan "kad": "kad" di Peta anda ialah kad kredit.

import type { Words } from "#/site/language";
import type * as en from "./arrange-wording";

export const ARRANGE: Words<typeof en.ARRANGE> = {
	start: "Susun petak",
	done: "Selesai",
	reset: "Kembali ke susunan asal",
	help: "Tekan Space untuk mengangkat petak. Kekunci anak panah mengalihkannya, Space meletakkannya, dan Escape mengembalikannya ke tempat asal. Butang pilihan pada setiap petak boleh mengalihkannya, menukar saiznya atau menyembunyikannya.",
};

export const HIDDEN: Words<typeof en.HIDDEN> = {
	heading: "Petak tersembunyi",
	none: "Tiada petak tersembunyi. Petak yang anda sembunyikan akan menunggu di sini.",
	addBack: "Papar semula",
};

export const MENU: Words<typeof en.MENU> = {
	options: (title: string) => `Pilihan untuk ${title}`,
	earlier: "Alih ke depan",
	later: "Alih ke belakang",
	size: "Saiz",
	hide: "Sembunyikan",
};

export const SIZE_NAMES: Words<typeof en.SIZE_NAMES> = {
	"1x1": "Kecil",
	"2x1": "Lebar",
	"2x2": "Besar",
	"1x2": "Tinggi",
	full: "Selebar penuh",
};

export const SAID: Words<typeof en.SAID> = {
	where: (title: string, row: number, col: number, size: string) =>
		`${title}, baris ${row} lajur ${col}, saiz ${size}.`,
	picked: (title: string) =>
		`${title} diangkat. Kekunci anak panah mengalihkannya, Space meletakkannya, Escape mengembalikannya.`,
	dropped: (title: string) => `${title} diletakkan.`,
	cancelled: (title: string) =>
		`Alihan dibatalkan. ${title} kembali ke tempat asalnya.`,
	hidden: (title: string) =>
		`${title} disembunyikan. Ia ada dalam Petak tersembunyi.`,
	shown: (title: string) => `${title} dipaparkan semula di hujung.`,
	reset: "Petak kembali ke susunan asal.",
};
