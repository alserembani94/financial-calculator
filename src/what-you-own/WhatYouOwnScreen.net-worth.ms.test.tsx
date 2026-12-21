// Net worth, the split and what's owed (#312), the whole page on its Malay address: the twin of
// WhatYouOwnScreen.net-worth.test.tsx, every expected word typed from
// docs/research/what-you-own-copy.md's Malay (§3, §4, §6) and Commitments' Malay copy. React Aria
// keeps the table it first reads for the page's life, so this file gives it the Malay one first,
// as src/main.tsx does.

import { vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import * as siteMs from "#/site/wording.ms";
import { netWorthCases } from "./test/net-worth-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

netWorthCases({
	path: "/ms/what-you-own",
	commitmentsPath: "/ms/commitments",
	hero: "Nilai bersih",
	heroLine: (own, owe) => `Harta anda ${own}, tolak hutang anda ${owe}`,
	withoutEpf: "Tanpa KWSP",
	heroLeft: "Baki bulan ini selepas simpanan dan pelaburan",
	negative: "Hutang anda lebih daripada harta yang anda senaraikan.",
	uncounted: (count) => `${count} pinjaman tanpa baki hutang tidak dikira.`,
	addOn: () => "Tambah di Komitmen",
	splitHeading: "Mengikut bila boleh digunakan",
	groups: [
		[
			"Boleh guna sekarang",
			"Wang yang boleh dikeluarkan atau dijual dalam beberapa hari.",
		],
		[
			"Untuk tujuan tertentu atau kemudian",
			"Boleh digunakan untuk tujuan tertentu seperti perumahan atau pendidikan, atau selepas tempoh tertentu.",
		],
		[
			"Terkunci hingga umur 55 atau 60",
			"Tidak boleh dikeluarkan sehingga umur 55 atau 60, kecuali dalam keadaan yang ditetapkan skim.",
		],
		[
			"Hartanah dan barang",
			"Bernilai harga jualannya, mengikut anggaran anda sendiri.",
		],
	],
	bar: (own, [a, b, c, d]) =>
		`Daripada harta ${own}: boleh guna sekarang ${a[0]} (${a[1]}), untuk tujuan tertentu atau kemudian ${b[0]} (${b[1]}), terkunci hingga umur 55 atau 60 ${c[0]} (${c[1]}), hartanah dan barang ${d[0]} (${d[1]}).`,
	oweHeading: "Hutang anda",
	notGiven: "Baki hutang tidak dimasukkan",
	change: "Ubah di Komitmen",
	none: "Tiada hutang disenaraikan. Pinjaman dan kad yang anda tambah di Komitmen dipaparkan di sini.",
	kinds: {
		house: "Pinjaman rumah",
		card: "Kad kredit",
		personal: "Pinjaman peribadi",
		bnpl: "Beli sekarang, bayar kemudian",
	},
	listHeading: "Harta anda",
	againstHeading: "Berbanding komitmen anda",
	workingHeading: "Cara ia dikira",
});
