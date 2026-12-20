// Your map's Net worth tile (#420; the net worth card, #319) and its link to the Simulator, on its
// Malay address: the twin
// of MapScreen.net-worth.test.tsx, every expected word typed from
// docs/research/what-you-own-copy.md §14's Malay and Your map's Malay copy. React Aria keeps the
// table it first reads for the page's life, so this file gives it the Malay one first, as
// src/main.tsx does.

import { vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import * as siteMs from "#/site/wording.ms";
import { mapNetWorthCases } from "./test/net-worth-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

mapNetWorthCases({
	prefix: "/ms",
	heading: "Nilai bersih",
	withoutEpf: (amount) => `Tanpa KWSP: ${amount}`,
	noBenchmark:
		"Tiada penanda aras yang diterbitkan untuk nilai bersih, jadi tiada isyarat.",
	negative: "Hutang anda lebih daripada harta yang anda senaraikan.",
	bar: { own: "Harta anda", owe: "Jumlah yang anda berhutang" },
	ownOwe: (own, owe) => `Harta anda ${own}, tolak hutang anda ${owe}`,
	prompt: "Tambah harta anda untuk melihat angka ini.",
	link: "Lihat Harta anda",
	simulator: "Cuba angka anda sendiri dalam Simulator",
	measure: "Simpanan persaraan KWSP pada umur 60",
	working: "Cara ini dikira",
	field: "Baki Akaun Persaraan sekarang",
	clear: "Kosongkan butiran yang disimpan",
	discard: "Buang",
	empty: "Peta anda masih kosong",
	intro:
		"Setiap angka diambil daripada halaman yang memaparkan butirannya. Penanda aras ditunjukkan, bersama sumbernya, hanya jika ada badan awam yang menerbitkannya. Angka-angka ini tidak digabungkan menjadi satu angka yang menilai kewangan anda.",
});
