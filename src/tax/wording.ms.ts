// Halaman Pelepasan cukai dalam bahasa Melayu (#326): setiap rentetan daripada
// docs/research/tax-relief-copy.md, ditulis daripada maksudnya (brand.md, suara Melayu).

import { formatRinggit } from "#/design-system";
import { formatDate, type Words } from "#/site/language";
import type * as en from "./wording";

export const PAGE: Words<typeof en.PAGE> = {
	heading: "Pelepasan cukai",
	intro:
		"Pelepasan cukai anda bagi setahun berbanding setiap had, dan anggaran jumlah yang mungkin dipulangkan semasa anda mengisi borang cukai.",
	onlyWorking:
		"Petawang hanya membuat kiraan. Ia bukan e-Filing dan tidak menyimpan resit atau rekod anda untuk LHDN, dan tiada apa-⁠apa di sini dihantar kepada LHDN. Anda mengisi borang cukai sendiri di MyTax, dan menyimpan resit anda sendiri.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-⁠mana.",
};

export const YEAR: Words<typeof en.YEAR> = {
	filingSeason: (year) =>
		`Kebanyakan orang mengisi borang cukai bagi tahun ${year} sebelum 30 April.`,
	resident: "Dikira bagi pemastautin cukai Malaysia.",
};

export const RESULT: Words<typeof en.RESULT> = {
	title: "Anggaran bayaran balik semasa mengisi borang cukai",
	pcbYear: "PCB setahun",
	pcbYearNote: (pcb) => `Daripada Gaji: ${formatRinggit(pcb)} sebulan × 12`,
	taxAfter: "Cukai selepas pelepasan",
	taxAfterNote: "Selepas pelepasan, derma dan rebat anda, termasuk zakat",
	estimate:
		"Ini anggaran. LHDN yang menentukan apa yang diterima semasa menilai borang cukai anda.",
	payslipGap:
		"PCB dalam slip gaji anda dikira bulan demi bulan dengan kaedah dan pembundaran LHDN, jadi PCB sebenar bagi setahun mungkin berbeza sedikit.",
	none: "Tiada bayaran balik daripada apa yang dimasukkan di sini.",
	mayOwe:
		"Cukai tambahan masih boleh dikenakan semasa anda mengisi borang cukai, atas sebab yang Petawang tidak tahu, seperti bonus, elaun, sewa yang diterima, atau PCB yang dipotong terlalu rendah.",
	takeHome:
		"Gaji bersih di halaman Gaji tidak berubah: ia sama dengan slip gaji anda.",
	rules: (year) =>
		`Menggunakan peraturan tahun ${year}, daripada gaji yang anda simpan.`,
	noSalary: {
		title: "Masukkan gaji untuk melihat cukainya",
		line: "Pelepasan anda dan hadnya disenaraikan di bawah. Cukai dan anggaran bayaran balik memerlukan gaji anda.",
		button: "Masukkan gaji",
	},
};

export const COUNTED: Words<typeof en.COUNTED> = {
	line: (total) => `${formatRinggit(total)} sudah dikira daripada Gaji`,
	open: "Lihat apa yang termasuk",
	self: "Diri sendiri",
	spouse: "Pasangan yang tiada pendapatan",
	children: (count, perChild) =>
		count === 1
			? `1 anak bawah 18 tahun, ${formatRinggit(perChild)}`
			: `${count} anak bawah 18 tahun, ${formatRinggit(perChild)} setiap seorang`,
	epf: (used, cap) =>
		`KWSP: ${formatRinggit(used)} daripada ${formatRinggit(cap)}`,
	socsoEis: (used, cap) =>
		`PERKESO dan SIP: ${formatRinggit(used)} daripada ${formatRinggit(cap)}`,
	socsoEisNote:
		"Caruman PERKESO dan SIP anda bagi setahun, tanpa LINDUNG 24 Jam. Kebanyakan majikan tidak memasukkan pelepasan ini dalam PCB, jadi ia dikira di sini kecuali anda menyerahkan Borang TP1.",
	zakat: (zakat) => `Zakat, sebagai rebat: ${formatRinggit(zakat)}`,
	zakatNote:
		"Zakat ditolak terus daripada cukai, sekali sahaja: daripada Gaji atau Komitmen, bukan kedua-⁠duanya.",
	inPcb:
		"Diri sendiri, pasangan, anak dan KWSP sudah diambil kira dalam PCB di halaman Gaji.",
	edit: "Ubah di halaman Gaji",
};

export const KNOW: Words<typeof en.KNOW> = {
	title: "Untuk makluman",
	lines: [
		"Simpan resit selama 7 tahun selepas tamat tahun yang berkenaan. LHDN boleh meminta untuk melihatnya, dan pelepasan tanpa resit boleh tidak dibenarkan.",
		"Derma hanya dikira semasa anda mengisi borang cukai. Ia tidak boleh dimasukkan dalam Borang TP1.",
		"Pelepasan diberi kepada orang yang membayar. Pasangan suami isteri tidak boleh kedua-⁠duanya menuntut pelepasan anak yang sama sepenuhnya.",
		"Petawang mengiranya bagi pemastautin cukai Malaysia. Bukan pemastautin tidak mendapat pelepasan.",
	],
};

export const SOURCES: Words<typeof en.SOURCES> = {
	titles: {
		act: "LHDN, Akta Cukai Pendapatan 1967, versi dalam talian setakat 1 Januari 2026 (dalam bahasa Inggeris)",
		act874: "Akta Kewangan 2025 (Akta 874) (dalam bahasa Inggeris)",
		tp1: "LHDN, Nota Penerangan Borang TP1, 2026",
		pr: "LHDN, Ketetapan Umum No. 7/2025, Pencukaian Individu Bermastautin Bahagian I, 5 Disember 2025",
		reliefs: "LHDN, halaman Pelepasan Cukai",
	},
	checked: (iso) => `Disemak ${formatDate(iso, "ms")}.`,
};
