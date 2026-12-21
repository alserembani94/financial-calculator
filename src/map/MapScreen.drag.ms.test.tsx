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
		"Dengan tetikus: seret petak untuk mengalihkannya, seret sudutnya untuk menukar saiz, atau seret ke Petak tersembunyi untuk menyembunyikannya. Seret petak itu keluar semula untuk memaparkannya.",
	spot: "Akan diletakkan di sini",
	dropToHide: "Lepaskan di sini untuk menyembunyikan petak itu.",
	where: (title, row, col, size) =>
		`${title}, baris ${row} lajur ${col}, saiz ${size}.`,
	small: "kecil",
	dragging: (title) =>
		`${title} diangkat. Lepaskan untuk meletakkannya, atau tekan Escape untuk mengembalikannya ke tempat asal.`,
	holding: (title) =>
		`${title} diangkat. Gerakkan jari untuk mengalihkannya, kemudian lepaskan untuk meletakkannya.`,
	holdHelp:
		"Pada skrin sentuh: tekan dan tahan petak untuk mengangkatnya, kemudian gerakkan jari untuk mengalihkannya, atau lepaskan di Petak tersembunyi untuk menyembunyikannya. Untuk memaparkannya semula, tekan dan tahan petak itu, kemudian seret keluar.",
	dropped: (title) => `${title} diletakkan.`,
	cancelled: (title) => `${title} dikembalikan ke tempat asalnya.`,
	overHidden: (title) => `Lepaskan untuk menyembunyikan ${title}.`,
	hidden: (title) =>
		`${title} disembunyikan dan dialihkan ke Petak tersembunyi.`,
	shown: (title) => `${title} dipaparkan semula.`,
	stillHidden: (title) => `${title} kekal tersembunyi.`,
	resizing: (title) =>
		`Menukar saiz ${title}. Lepaskan untuk mengekalkan saiz baharu, atau tekan Escape untuk mengembalikan saiz asalnya.`,
	holdResizing: (title) =>
		`Menukar saiz ${title}. Gerakkan jari untuk mengubah saiznya, kemudian lepaskan untuk mengekalkan saiz baharu.`,
	resized: (title) => `Saiz ${title} ditukar.`,
	dragStopped: (title) =>
		`${title} dikembalikan ke tempat asalnya kerana susunan petak berubah mengikut lebar skrin.`,
	resizeCancelled: (title) => `Saiz ${title} kekal seperti asal.`,
	resetName: "Kembalikan susunan asal",
	otherTab: (title) =>
		`${title} berhenti diseret kerana petak diubah dalam tab lain. Susunan petak kini mengikut tab itu.`,
});
