// Your map's net worth card and its link to the Simulator (#319), on its Malay address: the twin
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
	link: "Lihat Harta anda",
	simulator: "Cuba angka anda sendiri dalam Simulator",
	measure: "Simpanan persaraan KWSP pada umur 60",
	working: "Cara ini dikira",
	field: "Baki Akaun Persaraan sekarang",
	clear: "Kosongkan butiran yang disimpan",
	discard: "Buang",
	empty: "Peta anda masih kosong",
	intro:
		"Setiap angka datang daripada halaman yang memaparkan butirannya. Jika ada badan awam yang menerbitkan penanda aras untuknya, penanda aras itu ditunjukkan bersama sumbernya. Angka-angka ini tidak digabungkan menjadi satu angka keseluruhan.",
	introNetWorth:
		"Nilai bersih di hujung halaman ialah angka daripada Harta anda: tiada penanda aras untuknya, jadi tiada isyarat.",
});
