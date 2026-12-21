// Your map's Safety buffer and What you owe tiles (#420), on the Malay address: the twin of
// MapScreen.tiles.test.tsx, every expected word typed from decisions #403 and #405's Malay, What
// you own's and Commitments' Malay copy. React Aria keeps the table it first reads for the page's
// life, so this file gives it the Malay one first, as src/main.tsx does.

import { vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import * as siteMs from "#/site/wording.ms";
import { mapTileCases } from "./test/tile-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

mapTileCases({
	prefix: "/ms",
	buffer: {
		title: "Simpanan kecemasan",
		unit: "bulan",
		covers: (months) =>
			`Cukup untuk lebih kurang ${months} bulan komitmen anda`,
		working: (available, commitments) =>
			`Boleh guna sekarang ${available} ÷ komitmen ${commitments} sebulan.`,
		cells: (months) => `${months} daripada 12 kotak bulan diisi`,
		cellsPast: (months) => `${months} bulan: melebihi kesemua 12 kotak bulan`,
		cellsEnd: "12 bulan",
		addCommitments:
			"Tambah komitmen untuk melihat berapa bulan harta boleh guna sekarang dapat menampungnya.",
		noCommitments: "Tiada komitmen untuk ditampung bulan ini.",
		nothingNow:
			"Tiada harta boleh guna sekarang untuk menampung komitmen anda.",
	},
	owe: {
		title: "Jumlah yang anda berhutang",
		from: (count) =>
			count === 1
				? "Daripada 1 pinjaman atau kad di Komitmen"
				: `Daripada ${count} pinjaman dan kad di Komitmen`,
		none: "Tiada pinjaman atau kad yang masih berbaki di Komitmen.",
		uncounted: (count) => `${count} pinjaman tanpa baki hutang tidak dikira.`,
		kinds: "Jumlah yang anda berhutang mengikut jenis",
		house: "Pinjaman rumah",
		card: "Kad kredit",
		car: "Pinjaman kereta atau motosikal",
		prompt: "Tambah pinjaman anda di Komitmen untuk melihat angka ini.",
	},
	see: { commitments: "Lihat Komitmen", whatYouOwn: "Lihat Harta anda" },
});
