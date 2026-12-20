// Malay words for Your map (#105, #112). Written from each line's meaning, in Malay word order,
// with CONTEXT.md's Malay terms (peta anda, unjuran, nilai wang hari ini, simpanan persaraan KWSP,
// senario, penanda aras, isyarat) and docs/brand.md's Malay voice, reviewed by Atif and launched in #114 (9 December 2026). KWSP's own Malay names: Simpanan
// Asas, Simpanan Mencukupi and Simpanan Dipertingkat for its tiers, Simpanan Konvensional and
// Simpanan Shariah for its two records. Each export is typed as its English one with every string
// widened (`Words`), so a Malay string that's missing, or a function with other arguments, fails
// `tsc`. Every amount, rate, age and year still comes from the projection, as in English.

import { formatBasisPoints, formatRinggit, type Sen } from "#/design-system";
import type { Publisher } from "#/projection";
import { formatDate, type Words } from "#/site/language";
import type * as en from "./wording";

export const PAGE: Words<typeof en.PAGE> = {
	back: "Kembali ke pecahan gaji",
	heading: "Peta anda",
	intro:
		"Setiap ukuran dibandingkan dengan penanda aras yang diterbitkan, dan setiap satu ada isyaratnya sendiri. Ukuran-\u2060ukuran ini tidak digabungkan menjadi satu angka.",
	netWorth:
		"Nilai bersih di hujung halaman ialah angka daripada Harta anda: tiada penanda aras untuknya, jadi tiada isyarat.",
	simulator: "Cuba angka anda sendiri dalam Simulator",
};

export const FIELD: Words<typeof en.FIELD> = {
	heading: "Simpanan persaraan KWSP anda",
	label: (from55) =>
		from55
			? "Baki Akaun 55 dan Akaun Emas sekarang"
			: "Baki Akaun Persaraan sekarang",
	help: (from55) =>
		from55
			? "Jumlahkan baki kedua-\u2060dua akaun."
			: "Ada di skrin utama aplikasi KWSP dan di bahagian Simpanan, atau dalam i\u2060-\u2060Akaun.",
	overLimit: "Sila masukkan jumlah sehingga RM5,000,000",
	negative: "Sila masukkan jumlah RM0 atau lebih",
	entered: (enteredOn, stale) =>
		stale
			? `Dimasukkan pada ${formatDate(enteredOn, "ms")}. Penyata KWSP anda mungkin menunjukkan jumlah yang lebih baharu.`
			: `Dimasukkan pada ${formatDate(enteredOn, "ms")}`,
	savings: {
		label: "Dividen untuk",
		conventional: "Simpanan Konvensional",
		syariah: "Simpanan Shariah",
	},
	// Draf (§19).
	moved:
		"Pada umur 55, KWSP telah memindahkan simpanan ketiga-\u2060tiga akaun anda ke Akaun 55. Kemas kini angka ini berdasarkan i\u2060-\u2060Akaun.",
	alsoShown:
		"Juga dipaparkan di Harta anda, bersama akaun KWSP anda yang lain.",
	notEntered: "Belum dimasukkan",
	editOnOwn: "Ubah di Harta anda",
};

export const MEASURE_TITLE: Words<typeof en.MEASURE_TITLE> =
	"Simpanan persaraan KWSP pada umur 60";

/** Whole ringgit, as "RM 691,000", the same as English. */
const wholeRinggit = (sen: Sen) => formatRinggit(sen, { whole: true });

/** brand.md's Malay projection: "lebih kurang RM 310,000 hingga RM 420,000". */
export const figure: Words<typeof en.figure> = (low, high) =>
	`Lebih kurang ${wholeRinggit(low)} hingga ${wholeRinggit(high)}`;

export const condition: Words<typeof en.condition> = (yearAt60) =>
	`Dengan andaian kuasa beli gaji anda kekal seperti hari ini dan peraturan KWSP tidak berubah. Angka ini untuk tahun ${yearAt60}, dalam nilai wang hari ini.`;

/** brand.md's Malay signal: "Di bawah Simpanan Asas KWSP untuk umur 30". The number, never the person. */
export const SIGNAL: Words<typeof en.SIGNAL> = {
	"above-all":
		"Melebihi Simpanan Asas KWSP pada umur 60 dalam ketiga-\u2060tiga senario",
	"below-all":
		"Di bawah Simpanan Asas KWSP pada umur 60 dalam ketiga-\u2060tiga senario",
	depends:
		"Melebihi atau di bawah Simpanan Asas KWSP pada umur 60, bergantung pada dividen",
};

const BASIC_SAVINGS =
	"KWSP menetapkan Simpanan Asas sebagai jumlah untuk persaraan asas";

export const basicSavingsLine: Words<typeof en.basicSavingsLine> = (
	basic,
	last,
) => {
	const amount = wholeRinggit(basic.amount);
	if (basic.latestPublished)
		return `${BASIC_SAVINGS}: ${amount} pada umur 60, iaitu angka terbaharu yang diterbitkan oleh KWSP, bagi tahun ${basic.year}.`;
	if (basic.year >= last.year)
		return `${BASIC_SAVINGS}: ${amount} pada umur 60 bagi tahun ${basic.year}.`;
	return `${BASIC_SAVINGS}: ${amount} pada umur 60 bagi tahun ${basic.year}, dan meningkat kepada ${wholeRinggit(last.amount)} menjelang ${last.year}.`;
};

/** A rate in basis points with two decimals: 520 is "5.20%", the same as English. */
const twoDecimals = formatBasisPoints;
/** A rate in basis points to one decimal: 177 is "1.8%". */
const oneDecimal = (bp: number) => `${(Math.round(bp / 10) / 10).toFixed(1)}%`;

/**
 * A tier's amount in a chart label, short form, as Malay readers know it: "RM 270 ribu", or
 * "RM 1.3 juta" from what would read as RM 1000 ribu, at English's "k" and "m" edges. No-break
 * spaces keep the amount whole; a label too wide for the chart puts it under its name (#112).
 * Chart labels only; everywhere else amounts are written in full.
 */
function shortRinggit(sen: Sen) {
	const thousands = Number((sen / 100_000).toFixed(1));
	return thousands >= 1_000
		? `RM\u00a0${Number((sen / 100_000_000).toFixed(2))}\u00a0juta`
		: `RM\u00a0${thousands}\u00a0ribu`;
}

export const CHART: Words<typeof en.CHART> = {
	label: (age) =>
		`Simpanan persaraan KWSP anda dari umur ${age} hingga 60, dalam nilai wang hari ini`,
	start: (age) => `Umur sekarang, ${age}`,
	lines: (rates) => ({
		low: `Dividen rendah, ${twoDecimals(rates.low)}`,
		median: `Median, ${twoDecimals(rates.median)}`,
		high: `Tinggi, ${twoDecimals(rates.high)}`,
	}),
	tiers: {
		basic: (amount) => `Asas ${shortRinggit(amount)}`,
		adequate: (amount) => `Mencukupi ${shortRinggit(amount)}`,
		enhanced: (amount) => `Dipertingkat ${shortRinggit(amount)}`,
	},
	key: "Kawasan berlorek: dari dividen rendah hingga tinggi. Garis: median. Garis putus-\u2060putus: tahap simpanan KWSP pada umur 60.",
	table: {
		caption: "Simpanan persaraan KWSP mengikut umur, dalam nilai wang hari ini",
		columns: { age: "Umur", low: "Rendah", median: "Median", high: "Tinggi" },
	},
	reader: "Umur",
	age: (age) => `Umur ${age}`,
	reading: ({ age, low, median, high }, projected) =>
		projected
			? `Umur ${age}: rendah lebih kurang ${low}, median lebih kurang ${median}, tinggi lebih kurang ${high}`
			: `Umur ${age}: rendah ${low}, median ${median}, tinggi ${high}`,
};

/** brand.md's Malay line next to a projection, word for word. */
export const ESTIMATE: Words<typeof en.ESTIMATE> =
	"Ini anggaran, bukan ramalan. Ia menggunakan andaian yang ditunjukkan, dan hasil sebenar akan berbeza.";

/**
 * Each data file's publisher in Malay: KWSP is EPF's Malay acronym; DOSM is the acronym in both
 * languages. Complete over the files' publishers, so a new one fails `tsc` until it has a name here.
 */
const PUBLISHERS: Record<Publisher, string> = { EPF: "KWSP", DOSM: "DOSM" };

export const WORKING: Words<typeof en.WORKING> = {
	heading: "Cara ini dikira",
	salary: (salary) =>
		`Gaji anda kekal ${formatRinggit(salary)} sebulan dalam nilai wang hari ini, iaitu naik seiring harga sehingga umur 60.`,
	rules: (rulesYear) =>
		`Kadar caruman KWSP tahun ${rulesYear} digunakan untuk setiap tahun.`,
	accounts:
		"Sebelum umur 55, 75% caruman masuk ke Akaun Persaraan. Mulai umur 55, semuanya masuk ke Akaun Emas. Akaun Sejahtera dan Akaun Fleksibel tidak diambil kira.",
	dividends: (rates, savings, years) => {
		const [low, median, high] = [rates.low, rates.median, rates.high].map(
			twoDecimals,
		);
		const record =
			savings === "syariah" ? "Simpanan Shariah" : "Simpanan Konvensional";
		return `Dividen ${low}, ${median} dan ${high}: kadar terendah, median dan tertinggi yang diisytiharkan oleh KWSP untuk ${record} dari ${years.from} hingga ${years.to}. Dividen yang lalu tidak menjanjikan dividen yang sama pada masa depan.`;
	},
	halfYear: "Caruman sepanjang tahun dikira mendapat dividen setengah tahun.",
	prices: (inflation, years) =>
		`Harga naik ${oneDecimal(inflation)} setahun, iaitu purata indeks harga pengguna DOSM dari ${years.from} hingga ${years.to}. Nilai wang hari ini sudah mengambil kira kenaikan itu.`,
	sources: {
		publisher: (publisher) => PUBLISHERS[publisher],
		dividends: (savings, years) =>
			savings === "syariah"
				? `Kadar dividen Simpanan Shariah, ${years.from} hingga ${years.to}`
				: `Kadar dividen, ${years.from} hingga ${years.to}`,
		basicSavings: (year) => `Kecukupan Pendapatan Persaraan, ${year}`,
		prices: (years) =>
			`Indeks Harga Pengguna, ${years.from} hingga ${years.to}`,
	},
};

export const STATES: Words<typeof en.STATES> = {
	noSavings: (from55) =>
		from55
			? "Masukkan baki Akaun 55 dan Akaun Emas di atas untuk melihat anggaran simpanan persaraan KWSP anda menjelang umur 60."
			: "Masukkan baki Akaun Persaraan di atas untuk melihat anggaran simpanan persaraan KWSP anda menjelang umur 60.",
	// Draf (§19).
	noSavingsOnOwn:
		"Masukkan baki Akaun 55 dan Akaun Emas di Harta anda untuk melihat anggaran simpanan persaraan KWSP anda menjelang umur 60.",
	sixtyOrOver: (from75) =>
		from75
			? "Tiada unjuran mulai umur 60, kerana tahap simpanan KWSP diukur pada umur itu. Mulai umur 75, tiada caruman KWSP langsung."
			: "Tiada unjuran mulai umur 60, kerana tahap simpanan KWSP diukur pada umur itu. Kini anda tidak lagi mencarum, dan majikan anda mencarum 4%.",
	empty: {
		title: "Peta anda bermula dengan gaji anda",
		body: "Masukkan gaji dan umur anda. Peta anda akan menunjukkan anggaran simpanan persaraan KWSP anda menjelang umur 60, berbanding Simpanan Asas KWSP.",
		link: "Masukkan gaji anda",
	},
};
