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
	refund: (year, fromLink) =>
		`Anggaran bayaran balik semasa mengisi borang cukai bagi tahun ${year}, dikira daripada ${fromLink ? "gaji dalam pautan" : "apa yang anda simpan"}.`,
	aboutYears: {
		link2025:
			"· peraturan tahun 2026 (peraturan tahun 2025 bagi Simpanan persaraan KWSP dan Pelepasan cukai tahun ini)",
		latest: "· peraturan tahun 2026",
	},
	reliefs: (amount) => `Pelepasan cukai yang dikira: ${amount}`,
	room: {
		twoOfThree: "2 daripada 3 had yang digunakan belum dicapai.",
		oneOfThree: "1 daripada 3 had yang digunakan belum dicapai.",
		oneOfTwo: "1 daripada 2 had yang digunakan belum dicapai.",
		noneOfTwo: "Kesemua 2 had yang digunakan sudah dicapai.",
		allThree: "Kesemua 3 had yang digunakan belum dicapai.",
		oneWithRoom: "1 had yang digunakan belum dicapai.",
		oneFull: "1 had yang digunakan sudah dicapai.",
	},
	marksTwoOfThree: "3 had yang digunakan: 2 belum dicapai, 1 sudah dicapai.",
	nothingAdded: (year) =>
		`Belum ada pelepasan bagi tahun ${year} yang ditambah di Pelepasan cukai.`,
	noSalary:
		"Masukkan gaji dan umur untuk melihat anggaran bayaran balik cukai.",
	needsSalary: "Anggaran bayaran balik memerlukan gaji dan umur di Gaji.",
	none: "Tiada bayaran balik daripada apa yang dimasukkan di sini.",
	tp1Yes:
		"Pelepasan anda sudah diambil kira dalam PCB bulanan melalui Borang TP1, jadi bayaran balik di sini hanya datang daripada derma dan zakat yang dibayar di luar potongan gaji.",
	clear: "Kosongkan butiran yang disimpan",
	save: "Simpan sebagai butiran saya",
	discard: "Buang",
	reached: "Had dicapai",
	never:
		/gaya hidup|perubatan|sukan|kurang upaya|insurans|derma|PRS|SSPN|anuiti|anda patut|beli|tuntut|cadang|terbaik|\b(See|Add|refund|relief)\b/i,
});
