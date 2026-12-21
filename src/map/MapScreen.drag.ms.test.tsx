// Menyeret petak Peta anda dengan tetikus (#425), dalam Bahasa Melayu: the Malay twin of
// MapScreen.drag.test.tsx, every expected word typed from the Malay copy.

import { vi } from "vitest";
import { mapDragCases } from "./test/drag-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

mapDragCases({
	prefix: "/ms",
	overview: "Gambaran keseluruhan",
	titles: {
		left: "Baki selepas komitmen",
		takehome: "Gaji bersih",
		buffer: "Simpanan kecemasan",
		networth: "Nilai bersih",
		owe: "Jumlah yang anda berhutang",
	},
	start: "Susun petak",
	hiddenHeading: "Petak tersembunyi",
	addBack: (title) => `Papar semula ${title}`,
	dragHelp:
		"Dengan tetikus: seret petak untuk mengalihkannya, seret sudutnya untuk menukar saiznya, atau seret ke Petak tersembunyi untuk menyembunyikannya. Seret keluar semula untuk memaparkannya.",
	spot: "Diletakkan di sini",
	dropToHide: "Lepaskan di sini untuk menyembunyikan petak.",
	where: (title, row, col, size) =>
		`${title}, baris ${row} lajur ${col}, saiz ${size}.`,
	small: "kecil",
	dragging: (title) =>
		`${title} diangkat. Lepaskan untuk meletakkannya, atau tekan Escape untuk mengembalikannya.`,
	dropped: (title) => `${title} diletakkan.`,
	cancelled: (title) => `${title} dikembalikan ke tempat asalnya.`,
	overHidden: (title) => `Lepaskan untuk menyembunyikan ${title}.`,
	hidden: (title) =>
		`${title} disembunyikan dan dialihkan ke Petak tersembunyi.`,
	shown: (title) => `${title} dipaparkan semula.`,
	stillHidden: (title) => `${title} kekal disembunyikan.`,
	resizing: (title) =>
		`Menukar saiz ${title}. Lepaskan untuk mengekalkannya, atau tekan Escape untuk mengembalikannya.`,
	resized: (title) => `Saiz ${title} ditukar.`,
	dragStopped: (title) =>
		`${title} dikembalikan ke tempat asalnya kerana susunan petak berubah mengikut lebar skrin.`,
});
