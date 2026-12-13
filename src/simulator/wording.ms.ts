// Simulator dalam bahasa Melayu (#317): setiap rentetan daripada docs/research/what-you-own-copy.md
// §11 dan §12, ditulis daripada maksudnya (brand.md, suara Melayu). Yang bertanda draf ada dalam §27
// salinan itu, untuk semakan pemilik.

import { formatBasisPoints, formatRinggit, type Sen } from "#/design-system";
import type { Words } from "#/site/language";
import type * as en from "./wording";

/**
 * Jumlah tahap dalam label carta, dalam bentuk pendek yang biasa dibaca dalam bahasa Melayu, seperti
 * Peta anda: "RM 290 ribu", atau "RM 1.3 juta". Ruang tidak putus mengekalkan jumlah pada satu baris.
 */
function shortRinggit(sen: Sen) {
	const thousands = Number((sen / 100_000).toFixed(1));
	return thousands >= 1_000
		? `RM\u00a0${Number((sen / 100_000_000).toFixed(2))}\u00a0juta`
		: `RM\u00a0${thousands}\u00a0ribu`;
}

/** Jumlah unjuran dalam baris keputusan, ringgit penuh: skrin membundarkannya kepada RM1,000. */
const amount = (sen: Sen) => formatRinggit(sen, { whole: true });

export const PAGE: Words<typeof en.PAGE> = {
	heading: "Simulator",
	// Draf (§27).
	intro:
		"Cuba umur persaraan dan kenaikan gaji yang berbeza, berdasarkan apa yang telah anda tambah di Harta anda. Semua angka dalam nilai wang hari ini. Peta anda tetap menggunakan andaian KWSP sendiri.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-⁠mana.",
	// Draf (§27).
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi perubahan anda di sini kekal selagi tab ini dibuka sahaja.",
	// Draf (§27).
	newer:
		"Umur persaraan, kenaikan gaji dan inflasi ini disimpan oleh versi Petawang yang lebih baharu, jadi perubahan anda kekal selagi tab ini dibuka sahaja.",
};

export const SETTINGS: Words<typeof en.SETTINGS> = {
	heading: "Tetapan anda",
	retire: "Umur persaraan",
	retireHelp: (age) => `Melebihi umur anda (${age}), sehingga 100.`,
	// Draf (§27).
	retireError: "Sila masukkan umur sebagai nombor bulat, sehingga 100.",
	raise: "Kenaikan gaji setahun",
	// Draf (§27).
	raiseHelp: (amount, year) =>
		`Sebagai rujukan, gaji bulanan median warganegara Malaysia pada tahun ${year} ialah ${formatRinggit(amount)} (DOSM). Ini bukan ramalan.`,
	// Draf (§27).
	raiseNote:
		"Jika kenaikan gaji lebih rendah daripada inflasi, setiap tahun gaji anda membeli semakin sedikit apabila harga naik. Sebab itu KWSP di sini boleh lebih rendah daripada di Harta anda, yang menganggap kuasa beli gaji anda kekal seperti hari ini.",
	// Draf (§27).
	raiseError: "Sila masukkan kenaikan dari 0.00% hingga 20.00% setahun.",
	inflation: "Inflasi setahun",
	inflationHelp: (rate, years) =>
		`Digunakan untuk memaparkan semua angka dalam nilai wang hari ini. Kadar asalnya ${formatBasisPoints(rate)}, iaitu purata kadar inflasi tahunan DOSM dari ${years.from} hingga ${years.to}.`,
	// Draf (§27).
	inflationError: "Sila masukkan kadar dari 0.00% hingga 20.00% setahun.",
	rules:
		"Peraturan KWSP hari ini dianggap kekal setiap tahun, dan tiada pengeluaran dibuat sebelum umur persaraan.",
};

export const NO_SALARY: Words<typeof en.NO_SALARY> = {
	// Draf (§27).
	title: "Masukkan gaji untuk mengira KWSP",
	line: "Caruman KWSP hanya dikira jika gaji dimasukkan. Item yang tidak bergantung pada gaji tetap dipaparkan.",
	// Draf (§27).
	noAge: "Masukkan gaji dan umur untuk melihat unjuran di sini.",
	button: "Masukkan gaji",
};

export const NOTHING: Words<typeof en.NOTHING> = {
	line: "Tambah harta anda untuk melihatnya di sini.",
	// Draf (§27).
	link: "Pergi ke Harta anda",
};

export const RESULT: Words<typeof en.RESULT> = {
	at: (age) => `Pada umur ${age}, dalam nilai wang hari ini`,
	range: (low, high) => `Antara ${amount(low)} dan ${amount(high)}`,
	// Draf (§27).
	nominal: (sen, year) =>
		`Dalam ringgit tahun ${year}, sebelum mengambil kira inflasi: kira-⁠kira ${amount(sen)}`,
	// Draf (§27).
	count: (n, fromSalary) =>
		n === 0
			? "Jumlah ini hanya merangkumi KWSP daripada gaji anda."
			: fromSalary
				? `Jumlah ini merangkumi ${n} item daripada Harta anda serta KWSP daripada gaji anda.`
				: `Jumlah ini merangkumi ${n} item daripada Harta anda.`,
	// Draf (§27).
	skipped:
		"Hartanah, kenderaan dan seumpamanya, serta item yang tiada kadar, tidak dimasukkan dalam unjuran.",
	notAbove:
		"Umur persaraan mesti lebih tinggi daripada umur anda. Ubah umur persaraan untuk melihat unjuran.",
	before55: (at55, at60) =>
		`KWSP terus bertambah melalui dividen sahaja: kira-⁠kira ${amount(at55)} pada umur 55 dan ${amount(at60)} pada umur 60, apabila simpanan itu boleh dikeluarkan.`,
	benchmarkOnly60:
		"Penanda aras KWSP ditetapkan untuk umur 60, jadi ia hanya dipaparkan apabila umur persaraan 60.",
	above75:
		"Caruman KWSP berhenti pada umur 75; selepas itu simpanan hanya bertambah melalui dividen.",
	// Draf (§27).
	epfAlone: (low, high) =>
		`KWSP sahaja (semua akaun) pada umur 60: antara ${amount(low)} dan ${amount(high)}.`,
	// Draf (§27).
	yourMap: (low, high, from55) =>
		`Penanda aras KWSP dibandingkan dengan simpanan persaraan KWSP seperti di Peta anda, iaitu ${from55 ? "Akaun 55 dan Akaun Emas" : "Akaun Persaraan"} sahaja, berdasarkan andaian KWSP sendiri. Pada umur 60, simpanan itu antara ${amount(low)} dan ${amount(high)}.`,
	// Draf (§27).
	yourMapNone: (from55) =>
		`Penanda aras KWSP dibandingkan dengan simpanan persaraan KWSP seperti di Peta anda, iaitu ${from55 ? "Akaun 55 dan Akaun Emas" : "Akaun Persaraan"} sahaja, bukan dengan jumlah ini.`,
	// Draf (§27).
	fromZero: `Belum ada simpanan KWSP di Harta anda, jadi KWSP di sini bermula daripada ${formatRinggit(0)} dan hanya mengira caruman daripada gaji anda.`,
	// Draf (§27).
	fromZeroLink: "Masukkan simpanan KWSP di Harta anda",
	benchmarkSource: (year) =>
		`Penanda aras KWSP pada umur 60 (KWSP, angka ${year})`,
	benchmarks: {
		basic: "Simpanan Asas",
		adequate: "Simpanan Mencukupi",
		enhanced: "Simpanan Dipertingkat",
	},
	// Draf (§27).
	beyond:
		"Sesetengah angka di sini berhenti pada RM 1,000,000,000,000, iaitu had kiraan halaman ini.",
	estimate:
		"Ini anggaran, bukan ramalan. Ia menggunakan andaian yang ditunjukkan, dan hasil sebenar akan berbeza.",
};

export const CHART: Words<typeof en.CHART> = {
	label: (age) => `Unjuran hingga umur ${age}`,
	start: (age) => `Kini, ${age}`,
	end: (age) => `Bersara pada umur ${age}`,
	lines: { low: "Rendah", median: "Pertengahan", high: "Tinggi" },
	also: "KWSP sahaja",
	// Draf (§27).
	key: "Garis penuh: anggaran pertengahan bagi semua yang dikira. Kawasan berlorek: julat rendah hingga tinggi.",
	// Draf (§27).
	keyAlso:
		"Garis bertitik: anggaran pertengahan bagi KWSP sahaja, semua akaun.",
	// Draf (§27).
	key55:
		"Garis pada umur 55: simpanan KWSP mula boleh dikeluarkan pada umur ini.",
	// Draf (§27).
	keyTiers: (year) =>
		`Tanda pendek pada umur 60: penanda aras KWSP (KWSP, angka ${year}) diukur dengan simpanan persaraan KWSP seperti di Peta anda (Akaun Persaraan), bukan dengan semua akaun atau jumlah keseluruhan.`,
	tiers: {
		basic: (amount) => `Simpanan Asas ${shortRinggit(amount)}`,
		adequate: (amount) => `Simpanan Mencukupi ${shortRinggit(amount)}`,
		enhanced: (amount) => `Simpanan Dipertingkat ${shortRinggit(amount)}`,
		short: (amount) => shortRinggit(amount),
	},
	reader: "Umur",
	age: (age) => `Umur ${age}`,
	reading: ({ age, low, median, high, also }, projected) =>
		projected
			? also === undefined
				? `Umur ${age}: rendah kira-⁠kira ${low}, pertengahan kira-⁠kira ${median}, tinggi kira-⁠kira ${high}`
				: `Umur ${age}: rendah kira-⁠kira ${low}, pertengahan kira-⁠kira ${median}, tinggi kira-⁠kira ${high}; KWSP sahaja kira-⁠kira ${also}`
			: also === undefined
				? `Umur ${age}: rendah ${low}, pertengahan ${median}, tinggi ${high}`
				: `Umur ${age}: rendah ${low}, pertengahan ${median}, tinggi ${high}; KWSP sahaja ${also}`,
	table: {
		caption: "Mengikut umur, dalam nilai wang hari ini",
		columns: {
			age: "Umur",
			low: "Rendah",
			median: "Pertengahan",
			high: "Tinggi",
		},
	},
};

// Draf (§27): tajuk laporan DOSM dalam bahasa Inggeris, ditanda begitu, seperti panduan lain
// (CR317-6), sehingga tajuk Melayu DOSM sendiri disemak.
export const SOURCES: Words<typeof en.SOURCES> = {
	wages: (year) =>
		`"Salaries and Wages Survey Report, ${year}" (dalam bahasa Inggeris)`,
};
