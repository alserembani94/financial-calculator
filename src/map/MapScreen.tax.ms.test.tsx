// Your map's Tax relief this year tile (#422) on its Malay address: the twin of
// MapScreen.tax.test.tsx, every expected word typed from Your map's Malay copy. React Aria keeps
// the table it first reads for the page's life, so this file gives it the Malay one first, as
// src/main.tsx does.

import { vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import * as siteMs from "#/site/wording.ms";
import { mapTaxCases } from "./test/tax-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

mapTaxCases({
	prefix: "/ms",
	heading: "Pelepasan cukai tahun ini",
	link: "Lihat Pelepasan cukai",
	salaryLink: "Lihat Gaji",
	refund: (year) =>
		`Anggaran bayaran balik semasa mengisi borang cukai bagi ${year}. Ini anggaran daripada apa yang disimpan.`,
	reliefs: (amount) => `Pelepasan cukai yang dikira: ${amount}`,
	room: {
		twoOfFour: "2 daripada 4 jenis pelepasan yang anda tambah masih ada ruang.",
		oneOfThree:
			"1 daripada 3 jenis pelepasan yang anda tambah masih ada ruang.",
		noneOfTwo: "Kesemua 2 jenis pelepasan yang anda tambah sudah mencapai had.",
		allThree: "Kesemua 3 jenis pelepasan yang anda tambah masih ada ruang.",
		oneWithRoom: "1 jenis pelepasan yang anda tambah masih ada ruang.",
		oneFull: "1 jenis pelepasan yang anda tambah sudah mencapai hadnya.",
	},
	marksTwoOfFour:
		"4 jenis pelepasan ditambah: 2 masih ada ruang, 2 sudah mencapai had.",
	nothingAdded: (year) =>
		`Belum ada pelepasan ditambah di Pelepasan cukai bagi ${year}.`,
	noSalary:
		"Masukkan gaji dan umur untuk melihat anggaran bayaran balik cukai anda.",
	notYet: (year) =>
		`Pelepasan cukai bagi ${year} belum dikira: peraturannya dimasukkan ke Petawang setelah menjadi undang-undang.`,
	clear: "Kosongkan butiran yang disimpan",
	save: "Simpan sebagai butiran saya",
	reached: "Had dicapai",
	never:
		/gaya hidup|perubatan|sukan|kurang upaya|insurans|derma|PRS|SSPN|anuiti|anda patut|beli|tuntut|cadang|terbaik|\b(See|Add|refund|relief)\b/i,
});
