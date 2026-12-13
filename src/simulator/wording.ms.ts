// Simulator dalam bahasa Melayu (#317): setiap rentetan daripada docs/research/what-you-own-copy.md
// §11 dan §12, ditulis daripada maksudnya (brand.md, suara Melayu). Yang bertanda draf ada dalam §27
// salinan itu, untuk semakan pemilik.

import { formatBasisPoints, formatRinggit, type Sen } from "#/design-system";
import type { Words } from "#/site/language";
import type * as en from "./wording";

/** Jumlah tahap dalam label carta, bentuk pendek, seperti Peta anda: RM 290k, atau RM 1.3m. */
function shortRinggit(sen: Sen) {
	const thousands = Number((sen / 100_000).toFixed(1));
	return thousands >= 1_000
		? `RM ${Number((sen / 100_000_000).toFixed(2))}m`
		: `RM ${thousands}k`;
}

/** Jumlah unjuran dalam baris keputusan: hingga sen, seperti Harta anda. */
const amount = (sen: Sen) => formatRinggit(sen);

export const PAGE: Words<typeof en.PAGE> = {
	heading: "Simulator",
	// Draf (§27).
	intro:
		"Cuba umur persaraan dan kenaikan gaji, menggunakan apa yang anda tambah di Harta anda. Semuanya dalam nilai wang hari ini. Peta anda kekal dengan andaian KWSP sendiri.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-⁠mana.",
	// Draf (§27).
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi apa yang anda ubah di sini kekal hanya selagi tab ini dibuka.",
};

export const SETTINGS: Words<typeof en.SETTINGS> = {
	heading: "Tetapan anda",
	retire: "Umur persaraan",
	retireHelp: (age) => `Melebihi umur anda (${age}), sehingga 100.`,
	// Draf (§27).
	retireError: "Masukkan umur dalam tahun penuh, sehingga 100.",
	raise: "Kenaikan gaji setahun",
	// Draf (§27).
	raiseHelp: (amount, year) =>
		`Sebagai rujukan: gaji bulanan median warganegara Malaysia ialah ${formatRinggit(amount)} pada ${year} (DOSM). Bukan ramalan.`,
	// Draf (§27).
	raiseError: "Masukkan kenaikan antara 0.00% dan 20.00% setahun.",
	inflation: "Inflasi setahun",
	inflationHelp: (rate, years) =>
		`Digunakan untuk menunjukkan semuanya dalam nilai wang hari ini. Bermula pada ${formatBasisPoints(rate)}: purata kadar inflasi tahunan DOSM dari ${years.from} hingga ${years.to}.`,
	// Draf (§27).
	inflationError: "Masukkan kadar antara 0.00% dan 20.00% setahun.",
	rules:
		"Menganggap peraturan KWSP hari ini untuk setiap tahun. Tiada pengeluaran sebelum umur persaraan.",
};

export const NO_SALARY: Words<typeof en.NO_SALARY> = {
	// Draf (§27).
	title: "Masukkan gaji untuk mengira KWSP",
	line: "Masukkan gaji untuk mengira caruman KWSP. Item yang tidak bergantung pada gaji masih dipaparkan.",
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
	nominal: (sen) => `Dalam ringgit tahun tersebut: kira-⁠kira ${amount(sen)}`,
	notAbove:
		"Umur persaraan anda mesti melebihi umur anda. Ubahnya untuk melihat unjuran.",
	before55: (at55, at60) =>
		`KWSP terus bertambah dengan dividen sahaja: kira-⁠kira ${amount(at55)} pada umur 55 dan ${amount(at60)} pada umur 60, apabila boleh dikeluarkan.`,
	benchmarkOnly60:
		"Penanda aras KWSP adalah untuk umur 60, jadi ia hanya dipaparkan apabila umur persaraan ialah 60.",
	above75:
		"Caruman KWSP berhenti pada umur 75; selepas itu ia bertambah dengan dividen sahaja.",
	// Draf (§27).
	epfAlone: (low, high) =>
		`KWSP sahaja pada umur 60: antara ${amount(low)} dan ${amount(high)}.`,
	benchmarkSource: (year) =>
		`Penanda aras KWSP pada umur 60 (KWSP, angka ${year})`,
	benchmarks: {
		basic: "Simpanan Asas",
		adequate: "Simpanan Mencukupi",
		enhanced: "Simpanan Dipertingkat",
	},
	// Draf (§27).
	beyond:
		"Sesetengah angka di sini mencecah RM 1,000,000,000,000 dan berhenti di situ: melebihi apa yang dikira oleh halaman ini.",
	estimate:
		"Ini anggaran, bukan ramalan. Ia menggunakan andaian yang ditunjukkan, dan hasil sebenar akan berbeza.",
};

export const CHART: Words<typeof en.CHART> = {
	label: (age) => `Unjuran hingga umur ${age}`,
	start: (age) => `Kini, ${age}`,
	end: (age) => `Bersara pada umur ${age}`,
	lines: { low: "Rendah", median: "Pertengahan", high: "Tinggi" },
	// Draf (§27).
	key: "Garis: semua yang dimasukkan, pertengahan. Kawasan berlorek: rendah hingga tinggi.",
	// Draf (§27).
	keyTiers: (year) =>
		`Garis putus-⁠putus: penanda aras KWSP pada umur 60 (KWSP, angka ${year}).`,
	tiers: {
		basic: (amount) => `Simpanan Asas ${shortRinggit(amount)}`,
		adequate: (amount) => `Simpanan Mencukupi ${shortRinggit(amount)}`,
		enhanced: (amount) => `Simpanan Dipertingkat ${shortRinggit(amount)}`,
	},
	reader: "Umur",
	age: (age) => `Umur ${age}`,
	reading: ({ age, low, median, high }, projected) =>
		projected
			? `Umur ${age}: rendah kira-⁠kira ${low}, pertengahan kira-⁠kira ${median}, tinggi kira-⁠kira ${high}`
			: `Umur ${age}: rendah ${low}, pertengahan ${median}, tinggi ${high}`,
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

// Draf (§27): tajuk laporan DOSM dalam bahasa Melayu.
export const SOURCES: Words<typeof en.SOURCES> = {
	wages: (year) => `Laporan Survei Gaji & Upah, ${year}`,
};
