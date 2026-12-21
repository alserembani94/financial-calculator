// Menyusun petak Peta anda (#424): Bahasa Melayu, ditulis daripada maksud (brand.md), untuk semakan
// pakar bahasa Melayu. "Petak", bukan "kad": "kad" di Peta anda ialah kad kredit.

import type { Words } from "#/site/language";
import type * as en from "./arrange-wording";

export const ARRANGE: Words<typeof en.ARRANGE> = {
	start: "Susun petak",
	done: "Selesai",
	reset: "Kembalikan susunan asal",
	notKept:
		"Susunan ini tidak dapat disimpan pada peranti ini, jadi ia akan hilang apabila anda menutup halaman.",
	help: "Tekan kekunci Space untuk mengangkat petak, alihkannya dengan kekunci anak panah, kemudian tekan Space sekali lagi untuk meletakkannya. Tekan Escape untuk mengembalikannya ke tempat asal. Butang pilihan pada setiap petak juga boleh mengalihkan petak itu, menukar saiznya atau menyembunyikannya.",
	dragHelp:
		"Dengan tetikus: seret petak untuk mengalihkannya, seret sudutnya untuk menukar saiz, atau seret ke Petak tersembunyi untuk menyembunyikannya. Seret petak itu keluar semula untuk memaparkannya.",
	holdHelp:
		"Pada skrin sentuh: tekan dan tahan petak untuk mengangkatnya, kemudian gerakkan jari untuk mengalihkannya, atau lepaskan di Petak tersembunyi untuk menyembunyikannya. Untuk memaparkannya semula, tekan dan tahan petak itu, kemudian seret keluar.",
};

export const DRAG: Words<typeof en.DRAG> = {
	spot: "Akan diletakkan di sini",
	dropToHide: "Lepaskan di sini untuk menyembunyikan petak itu.",
};

export const HIDDEN: Words<typeof en.HIDDEN> = {
	heading: "Petak tersembunyi",
	none: "Tiada petak tersembunyi. Petak yang anda sembunyikan akan muncul di sini.",
	addBack: "Papar semula",
	all: "Semua petak tersembunyi. Pilih Susun petak untuk memaparkannya semula.",
};

export const MENU: Words<typeof en.MENU> = {
	options: (title: string) => `Pilihan untuk ${title}`,
	earlier: "Alih setapak ke depan",
	later: "Alih setapak ke belakang",
	size: "Saiz",
	hide: "Sembunyikan",
};

export const SIZE_NAMES: Words<typeof en.SIZE_NAMES> = {
	"1x1": "Kecil",
	"2x1": "Lebar",
	"2x2": "Besar",
	"1x2": "Tinggi",
	full: "Lebar penuh",
};

export const SAID: Words<typeof en.SAID> = {
	where: (title: string, row: number, col: number, size: string) =>
		`${title}, baris ${row} lajur ${col}, saiz ${size}.`,
	picked: (title: string) =>
		`${title} diangkat. Alihkan dengan kekunci anak panah, kemudian tekan Space untuk meletakkannya atau Escape untuk mengembalikannya.`,
	dropped: (title: string) => `${title} diletakkan.`,
	layoutChanged: (title: string) =>
		`${title} diletakkan kerana susunan petak berubah mengikut lebar skrin. Tekan Space untuk mengangkatnya semula.`,
	cancelled: (title: string) => `${title} dikembalikan ke tempat asalnya.`,
	hidden: (title: string) =>
		`${title} disembunyikan dan dialihkan ke Petak tersembunyi.`,
	shown: (title: string) => `${title} dipaparkan semula.`,
	edge: {
		left: (title: string) => `${title} tidak dapat dialihkan lagi ke depan.`,
		right: (title: string) =>
			`${title} tidak dapat dialihkan lagi ke belakang.`,
		up: (title: string) => `${title} tidak dapat dialihkan lagi ke atas.`,
		down: (title: string) => `${title} tidak dapat dialihkan lagi ke bawah.`,
	},
	reset: "Semua petak kembali ke susunan asal.",
	dragging: (title: string) =>
		`${title} diangkat. Lepaskan untuk meletakkannya, atau tekan Escape untuk mengembalikannya ke tempat asal.`,
	holding: (title: string) =>
		`${title} diangkat. Gerakkan jari untuk mengalihkannya, kemudian lepaskan untuk meletakkannya.`,
	overHidden: (title: string) => `Lepaskan untuk menyembunyikan ${title}.`,
	stillHidden: (title: string) => `${title} kekal tersembunyi.`,
	resizing: (title: string) =>
		`Menukar saiz ${title}. Lepaskan untuk mengekalkan saiz baharu, atau tekan Escape untuk mengembalikan saiz asalnya.`,
	holdResizing: (title: string) =>
		`Menukar saiz ${title}. Gerakkan jari untuk mengubah saiznya, kemudian lepaskan untuk mengekalkan saiz baharu.`,
	resized: (title: string) => `Saiz ${title} ditukar.`,
	resizeCancelled: (title: string) => `Saiz ${title} kekal seperti asal.`,
	dragStopped: (title: string) =>
		`${title} dikembalikan ke tempat asalnya kerana susunan petak berubah mengikut lebar skrin.`,
	otherTab: (title: string) =>
		`${title} berhenti diseret kerana petak diubah dalam tab lain. Susunan petak kini mengikut tab itu.`,
};
