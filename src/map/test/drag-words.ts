// Tests only (#425, #426): the words the drag and hold tests expect, typed from the issues and the
// copy, never imported from the wording modules, so a change of wording fails a test.

import type { DragWords } from "./drag-setup";

export const EN: DragWords = {
	prefix: "",
	overview: "Overview",
	titles: {
		left: "Left after commitments",
		takehome: "Take-home",
		buffer: "Safety buffer",
		networth: "Net worth",
		owe: "What you owe",
	},
	start: "Arrange tiles",
	hiddenHeading: "Hidden tiles",
	addBack: (title) => `Add back ${title}`,
	dragHelp:
		"With a mouse: drag a tile to move it, drag its corner to change its size, or drag it onto Hidden tiles to hide it. Drag it out again to bring it back.",
	spot: "Drops here",
	dropToHide: "Let go here to hide the tile.",
	where: (title, row, col, size) =>
		`${title}, row ${row} column ${col}, size ${size}.`,
	small: "small",
	dragging: (title) =>
		`${title} picked up. Let go to put it down, or press Escape to put it back.`,
	holding: (title) =>
		`${title} picked up. Move your finger to move it, and let go to put it down.`,
	holdHelp:
		"On a touch screen: press and hold a tile to pick it up, then move your finger to move it, or let go over Hidden tiles to hide it. Press and hold a hidden tile and drag it out to bring it back.",
	dropped: (title) => `${title} put down.`,
	cancelled: (title) => `Move cancelled. ${title} is back where it was.`,
	overHidden: (title) => `Let go to hide ${title}.`,
	hidden: (title) => `${title} hidden. It's in Hidden tiles.`,
	shown: (title) => `${title} added back.`,
	stillHidden: (title) => `${title} stays hidden.`,
	resizing: (title) =>
		`Changing the size of ${title}. Let go to keep it, or press Escape to put it back.`,
	holdResizing: (title) =>
		`Changing the size of ${title}. Move your finger to change it, and let go to keep it.`,
	resized: (title) => `${title} resized.`,
	dragStopped: (title) =>
		`${title} is back where it was, because the screen's width changed the layout.`,
	resizeCancelled: (title) =>
		`Size change cancelled. ${title} keeps the size it had.`,
	resetName: "Back to the usual order",
	otherTab: (title) =>
		`Moving ${title} stopped, because the tiles were changed in another tab. They're shown as that tab left them.`,
};

export const MS: DragWords = {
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
};
