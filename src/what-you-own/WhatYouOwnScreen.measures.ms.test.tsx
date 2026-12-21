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
	commitmentsPath: "/ms/commitments",
	heroLeft: "Baki bulan ini selepas simpanan dan pelaburan",
	heading: "Berbanding komitmen anda",
	monthsLabel: "Komitmen yang boleh ditampung",
	months: (n) => `${n} bulan`,
	monthsWorking: (a, c) => `Boleh guna sekarang ${a} ÷ komitmen ${c} sebulan.`,
	noCommitments:
		"Tiada komitmen bagi bulan ini di Komitmen, oleh itu tiada bilangan bulan untuk ditunjukkan.",
	householdsHeading: "Berbanding isi rumah Malaysia secara keseluruhan",
	yours: "Anda",
	households: "Isi rumah",
	financial: "Aset kewangan berbanding hutang",
	liquid: "Aset kewangan mudah tunai berbanding hutang",
	times: (n) => `${n} kali`,
	householdsSource:
		"Isi rumah: Bank Negara Malaysia, Tinjauan Kestabilan Kewangan, separuh kedua tahun 2025 (31 Mac 2026). Sebagai rujukan, bukan sasaran.",
	householdsAsAt:
		"Angka isi rumah ialah kedudukan pada akhir 2025. Ini data awalan yang mungkin disemak semula oleh BNM.",
	notShown: (count) =>
		`Tidak dipaparkan kerana baki hutang bagi ${count} pinjaman belum dimasukkan.`,
	addOn: () => "Tambah di Komitmen",
	sourceNote:
		"Sumber: BNM, Tinjauan Kestabilan Kewangan, separuh kedua tahun 2025, Tambahan, Jadual A.1 (dibuka dalam tab baharu) . Disemak 12 Disember 2026.",
	takeHome: "Gaji bersih",
	commitments: "Komitmen",
	saving: (share) => `Simpanan dan pelaburan (${share} daripada gaji bersih)`,
	rulesFromLink:
		"Gaji bersih menggunakan peraturan tahun 2026, daripada gaji dalam pautan.",
	left: "Baki selepas simpanan dan pelaburan",
	negative: "Komitmen dan simpanan anda melebihi gaji bersih.",
	noSalary:
		"Masukkan gaji untuk melihat komitmen dan simpanan anda berbanding gaji bersih.",
	noSalaryLink: "Masukkan gaji",
	working: "Cara ia dikira",
	workingLines: [
		"Setiap nilai ialah angka yang anda masukkan, pada tarikh angka itu. Petawang tidak menyelaraskannya kepada nilai hari ini dan tidak mencari harga semasa.",
		"Hutang anda diambil daripada Komitmen: baki hutang setiap pinjaman dan kad. Bagi beli sekarang, bayar kemudian, ia ialah baki bayaran didarab dengan jumlah setiap bayaran.",
		"KWSP dibahagikan mengikut akaun: Fleksibel boleh guna sekarang, Sejahtera untuk tujuan tertentu, Persaraan terkunci hingga umur 55.",
		"Mulai umur 55, Akaun 55 boleh guna sekarang dan Akaun Emas terkunci hingga umur 60.",
		"PRS dibahagikan seperti yang ditetapkan skim: 70% terkunci hingga umur 55 dan 30% untuk tujuan tertentu.",
		"Komitmen yang boleh ditampung ialah jumlah boleh guna sekarang dibahagi dengan komitmen anda sebulan, seperti yang dijumlahkan di Komitmen. Angka ini hasil kiraan semata-\u2060mata.",
		"Aset kewangan ialah semua yang anda senaraikan, termasuk KWSP, kecuali hartanah, kenderaan dan barang lain. Setiap nisbah ialah aset tersebut dibahagi dengan jumlah terhutang anda.",
		'"Mudah tunai", seperti yang dikira oleh Bank Negara Malaysia: deposit, unit amanah dan saham. Bukan KWSP.',
		'"Mudah tunai" tidak sama dengan "Boleh guna sekarang": deposit tetap dikira sebagai mudah tunai, manakala Tabung Haji, SSPN, PRS, emas dan pelaburan lain dikira sebagai aset kewangan tetapi bukan aset mudah tunai.',
		"Angka isi rumah ialah jumlah bagi semua isi rumah di Malaysia digabungkan, termasuk isi rumah yang tiada pinjaman. Angka ini bukan gambaran sebuah isi rumah biasa.",
		"Simpanan dan pelaburan ialah hasil tambah semua jumlah bulanan yang anda masukkan bagi harta anda. Buat masa ini, hanya caruman sukarela KWSP yang mempunyai jumlah bulanan.",
		"Gaji bersih dikira mengikut peraturan tahun ini, daripada gaji yang anda simpan di halaman Gaji. Komitmen ialah jumlah sebulan di Komitmen.",
		"Bulan dan nisbah dibundarkan kepada satu tempat perpuluhan, dengan 0.05 dibundarkan ke atas. Peratusan simpanan daripada gaji bersih dibundarkan kepada dua tempat perpuluhan.",
		"Unjuran dibuat dalam nilai wang hari ini, berdasarkan rekod yang diterbitkan oleh setiap skim (paling banyak 10 tahun terakhir) atau kadar yang anda masukkan.",
		"Nilai wang hari ini mengambil kira inflasi 1.8% setahun, iaitu purata yang dikira oleh Petawang daripada kadar inflasi tahunan DOSM dari 2016 hingga 2025.",
		"Julat setiap rekod ialah daripada kadar tahunan yang terendah hingga yang tertinggi dalam rekod itu. Kadar yang lalu tidak menjanjikan kadar yang sama pada masa depan.",
		"Unjuran bermula dengan nilai yang anda masukkan, tanpa diubah. Nilai itu dikira setahun demi setahun hingga umur 60 dan dibundarkan kepada sen terdekat setiap tahun. Jumlah bulanan yang dimasukkan sepanjang tahun dikira mendapat separuh daripada kadar setahun.",
		"Kelas B: ASNB belum menerbitkan kadar ASB selepas zakat, jadi kadar yang diisytiharkan bagi setiap tahun ditolak zakat 2.57%, mengikut kadar potongan ASNB.",
		"Akaun bank menggunakan kadar simpanan purata bank perdagangan konvensional. Kadar simpanan purata perbankan Islam yang diterbitkan BNM lebih rendah bagi setiap tahun dari 2016 hingga 2025.",
		"Unjuran KWSP merangkumi semua akaun KWSP dan caruman sukarela anda. Jika gaji disimpan, caruman daripada gaji itu ditambah setiap tahun mengikut peraturan caruman semasa, dengan andaian kuasa beli gaji anda kekal seperti hari ini dan tiada pengeluaran sebelum umur 60. Angka KWSP pada umur 60 di Peta anda hanya mengira Akaun Persaraan, manakala halaman ini mengira semua akaun KWSP, jadi kedua-dua angka itu berbeza.",
		"Rekod skim yang digunakan di sini disemak kali terakhir pada 12 Disember 2026.",
	],
	workingTakeHomeFromLink:
		"Gaji bersih dikira mengikut peraturan tahun ini, daripada gaji dalam pautan yang anda buka. Komitmen ialah jumlah sebulan di Komitmen.",
});
