// "Against your commitments", the hero's monthly line and "How it's worked out" (#313), the whole
// page on its Malay address: the twin of WhatYouOwnScreen.measures.test.tsx, every expected word
// typed from docs/research/what-you-own-copy.md's Malay (§3, §7, §8 and §22's drafts). React Aria
// keeps the table it first reads for the page's life, so this file gives it the Malay one first,
// as src/main.tsx does.

import { vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import * as siteMs from "#/site/wording.ms";
import { measuresCases } from "./test/measures-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

measuresCases({
	path: "/ms/what-you-own",
	salaryPath: "/ms/salary",
	heroLeft: "Baki selepas simpanan dan pelaburan, bulan ini",
	heading: "Berbanding komitmen anda",
	monthsLabel: "Bulan komitmen yang boleh ditampung",
	months: (n) => `${n} bulan`,
	monthsWorking: (a, c) => `Boleh guna sekarang ${a} ÷ komitmen ${c} sebulan.`,
	noCommitments:
		"Tiada komitmen disenaraikan di Komitmen, jadi tiada bulan untuk dikira.",
	householdsHeading: "Berbanding isi rumah Malaysia keseluruhan",
	yours: "Anda",
	households: "Isi rumah",
	financial: "Aset kewangan berbanding hutang",
	liquid: "Aset kewangan cair berbanding hutang",
	times: (n) => `${n} kali`,
	householdsSource:
		"Isi rumah: Bank Negara Malaysia, Tinjauan Kestabilan Kewangan, separuh kedua 2025 (31 Mac 2026). Sebagai rujukan sahaja.",
	householdsAsAt:
		"Angka isi rumah adalah bagi akhir 2025, dan masih data permulaan.",
	sourceNote:
		"Sumber: BNM, Tinjauan Kestabilan Kewangan, separuh kedua 2025, Lampiran, Jadual A.1 (dibuka dalam tab baharu) . Disemak 12 Disember 2026.",
	takeHome: "Gaji bersih",
	commitments: "Komitmen",
	saving: (share) => `Simpanan dan pelaburan (${share} daripada gaji bersih)`,
	left: "Baki selepas simpanan dan pelaburan",
	negative: "Komitmen dan simpanan anda melebihi gaji bersih.",
	noSalary: "Masukkan gaji untuk melihatnya berbanding gaji bersih.",
	noSalaryLink: "Masukkan gaji",
	working: "Cara ia dikira",
	workingLines: [
		"Setiap nilai ialah yang anda taip, pada tarikhnya sendiri. Petawang tidak menaikkannya ke hari ini atau mencari harga.",
		"Hutang anda diambil daripada Komitmen: baki hutang setiap pinjaman dan kad.",
		"KWSP dibahagi mengikut akaun: Fleksibel boleh guna sekarang, Sejahtera untuk tujuan tertentu, Persaraan terkunci hingga umur 55.",
		"Mulai umur 55, Akaun 55 boleh guna sekarang dan Akaun Emas terkunci hingga umur 60.",
		"PRS dibahagi 70% terkunci hingga umur 55 dan 30% untuk tujuan tertentu, seperti yang ditetapkan skim.",
		"Bulan komitmen yang boleh ditampung ialah jumlah boleh guna sekarang dibahagi dengan komitmen anda sebulan, seperti yang dijumlahkan di Komitmen. Ia hanya kiraan.",
		"Aset kewangan ialah semua yang anda senaraikan kecuali hartanah, kenderaan dan barang lain, termasuk KWSP. Setiap nisbah ialah aset itu dibahagi dengan jumlah yang anda berhutang.",
		'"Cair", seperti dikira Bank Negara Malaysia: deposit, unit amanah dan saham. Bukan KWSP.',
		"Simpanan dan pelaburan ialah jumlah bulanan yang anda masukkan pada harta anda, seperti caruman sukarela KWSP.",
		"Gaji bersih ialah gaji bersih tahun ini, daripada gaji yang anda simpan di halaman Gaji. Komitmen ialah jumlah sebulan di Komitmen.",
		"Bulan dan nisbah dibundarkan kepada satu tempat perpuluhan, separuh ke atas. Bahagian simpanan daripada gaji bersih dibundarkan kepada dua tempat perpuluhan.",
	],
});
