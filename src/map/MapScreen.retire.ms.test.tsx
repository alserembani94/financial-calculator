// Your map's EPF retirement savings tile (#421), on the Malay address: the twin of
// MapScreen.retire.test.tsx, every expected word typed from Your map's Malay copy and the owner's
// Q18, never imported from the wording modules. React Aria keeps the table it first reads for the
// page's life, so this file gives it the Malay one first, as src/main.tsx does.

import { vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import * as siteMs from "#/site/wording.ms";
import { mapRetireCases } from "./test/retire-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const basic = (line: string) =>
	`KWSP menetapkan Simpanan Asas sebagai jumlah untuk persaraan asas: ${line}`;

mapRetireCases({
	prefix: "/ms",
	title: "Simpanan persaraan KWSP",
	unit: "pada umur 60",
	to: "hingga",
	about: {
		under55:
			"Akaun Persaraan sahaja, berdasarkan dividen KWSP terendah hingga tertinggi untuk Simpanan Konvensional, dalam nilai wang hari ini.",
		from55:
			"Akaun 55 dan Akaun Emas sahaja, berdasarkan dividen KWSP terendah hingga tertinggi untuk Simpanan Konvensional, dalam nilai wang hari ini.",
		syariah:
			"Akaun Persaraan sahaja, berdasarkan dividen KWSP terendah hingga tertinggi untuk Simpanan Shariah, dalam nilai wang hari ini.",
	},
	signal: {
		above: "Melebihi Simpanan Asas KWSP pada umur 60 dalam ketiga-tiga senario",
		below: "Di bawah Simpanan Asas KWSP pada umur 60 dalam ketiga-tiga senario",
		depends:
			"Melebihi atau di bawah Simpanan Asas KWSP pada umur 60, bergantung pada dividen",
	},
	basic: {
		y2026: basic(
			"RM 270,000 pada umur 60 bagi tahun 2026, dan meningkat kepada RM 390,000 menjelang 2030.",
		),
		y2029: basic(
			"RM 360,000 pada umur 60 bagi tahun 2029, dan meningkat kepada RM 390,000 menjelang 2030.",
		),
		y2030: basic("RM 390,000 pada umur 60 bagi tahun 2030."),
		y2031: basic(
			"RM 390,000 pada umur 60, iaitu angka terbaharu yang diterbitkan oleh KWSP, bagi tahun 2030.",
		),
	},
	source: (year) =>
		`Sumber: KWSP, Kecukupan Pendapatan Persaraan, ${year}. Disemak 5 November 2026.`,
	estimate:
		"Ini anggaran, bukan ramalan. Ia menggunakan andaian yang ditunjukkan, dan hasil sebenar akan berbeza.",
	estimateShort: "Ini anggaran, bukan ramalan.",
	assumptions: {
		conventional:
			"Andaian: gaji anda RM 5,000.00 sebulan naik seiring harga sahaja; kadar caruman KWSP tahun 2026, 75% ke Akaun Persaraan sebelum umur 55, kemudian semuanya ke Akaun Emas; dividen 5.20% hingga 6.90%, kadar terendah dan tertinggi KWSP untuk Simpanan Konvensional, 2016 hingga 2025; harga naik 1.8% setahun, purata DOSM, 2016 hingga 2025. Sumber: KWSP, Kadar dividen, 2016 hingga 2025. Disemak 7 Disember 2026. Sumber: DOSM, Indeks Harga Pengguna, 2016 hingga 2025. Disemak 7 Disember 2026.",
		syariah:
			"Andaian: gaji anda RM 5,000.00 sebulan naik seiring harga sahaja; kadar caruman KWSP tahun 2026, 75% ke Akaun Persaraan sebelum umur 55, kemudian semuanya ke Akaun Emas; dividen 4.75% hingga 6.40%, kadar terendah dan tertinggi KWSP untuk Simpanan Shariah, 2017 hingga 2025; harga naik 1.8% setahun, purata DOSM, 2016 hingga 2025. Sumber: KWSP, Kadar dividen Simpanan Shariah, 2017 hingga 2025. Disemak 7 Disember 2026. Sumber: DOSM, Indeks Harga Pengguna, 2016 hingga 2025. Disemak 7 Disember 2026.",
	},
	curve: (age, now, at60, basic) =>
		`Simpanan persaraan KWSP anda, berdasarkan dividen median: ${now} sekarang, pada umur ${age}, dan lebih kurang ${at60} pada umur 60. Garis putus-putus menunjukkan Simpanan Asas KWSP pada umur 60, iaitu ${basic}.`,
	allAccounts:
		"Angka KWSP di Harta anda berbeza: ia mengambil kira semua akaun KWSP, serta umur persaraan dan maklumat lain di halaman itu.",
	noSalary:
		"Masukkan gaji untuk melihat anggaran simpanan persaraan KWSP anda pada umur 60.",
	promptEpf: "Masukkan simpanan KWSP di Harta anda untuk melihat angka ini.",
	sixtyOrOver: {
		from60:
			"Tiada unjuran mulai umur 60, kerana tahap simpanan KWSP diukur pada umur itu. Kini anda tidak lagi mencarum, dan majikan anda mencarum 4%.",
		from75:
			"Tiada unjuran mulai umur 60, kerana tahap simpanan KWSP diukur pada umur itu. Mulai umur 75, tiada caruman KWSP langsung.",
	},
	see: {
		simulator: "Lihat Simulator",
		whatYouOwn: "Lihat Harta anda",
		salary: "Lihat Gaji",
	},
	simulatorYourMap:
		/^Penanda aras KWSP dibandingkan dengan simpanan persaraan KWSP seperti di Peta anda, iaitu Akaun Persaraan sahaja, berdasarkan andaian KWSP sendiri\. Pada umur 60, simpanan itu antara RM [\d,]+ dan RM [\d,]+\.$/,
	field: "Baki Akaun Persaraan sekarang",
	dividends: "Dividen untuk",
});
