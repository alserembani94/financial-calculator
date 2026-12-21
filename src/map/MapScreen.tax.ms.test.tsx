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
		`Anggaran bayaran balik semasa mengisi borang cukai bagi tahun ${year}, dikira daripada apa yang anda simpan.`,
	reliefs: (amount) => `Pelepasan cukai yang dikira: ${amount}`,
	room: {
		twoOfFour:
			"2 daripada 4 jenis pelepasan yang anda tambah masih di bawah had.",
		oneOfThree:
			"1 daripada 3 jenis pelepasan yang anda tambah masih di bawah had.",
		noneOfTwo: "Kesemua 2 jenis pelepasan yang anda tambah sudah mencapai had.",
		allThree: "Kesemua 3 jenis pelepasan yang anda tambah masih di bawah had.",
		oneWithRoom: "1 jenis pelepasan yang anda tambah masih di bawah hadnya.",
		oneFull: "1 jenis pelepasan yang anda tambah sudah mencapai hadnya.",
	},
	marksTwoOfFour:
		"4 jenis pelepasan ditambah: 2 masih di bawah had, 2 sudah mencapai had.",
	nothingAdded: (year) =>
		`Belum ada pelepasan bagi tahun ${year} yang ditambah di Pelepasan cukai.`,
	noSalary:
		"Masukkan gaji dan umur untuk melihat anggaran bayaran balik cukai.",
	clear: "Kosongkan butiran yang disimpan",
	save: "Simpan sebagai butiran saya",
	reached: "Had dicapai",
	never:
		/gaya hidup|perubatan|sukan|kurang upaya|insurans|derma|PRS|SSPN|anuiti|anda patut|beli|tuntut|cadang|terbaik|\b(See|Add|refund|relief)\b/i,
});
