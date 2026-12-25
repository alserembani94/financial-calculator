// Simulator dalam bahasa Melayu (#317, #318): setiap rentetan daripada
// docs/research/what-you-own-copy.md §11, §12 dan §13, ditulis daripada maksudnya (brand.md, suara
// Melayu). Yang bertanda draf ada dalam §27 (#317) dan §28 (#318) salinan itu, untuk semakan pemilik.

import { formatBasisPoints, formatRinggit, type Sen } from "#/design-system";
import { SHOWN_TO } from "#/projection";
import { PROJECTION_MAX } from "#/projection/item";
import type { Words } from "#/site/language";
import { COMPARE_MAX } from "./limits";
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

/** Jumlah yang dibundarkan: di bawah RM1,000, "kurang daripada RM 1,000", bukan "kira-kira RM 0" (CR438-1). Draf. */
const about = (sen: Sen) =>
	sen < SHOWN_TO
		? `kurang daripada ${amount(SHOWN_TO)}`
		: `kira-⁠kira ${amount(sen)}`;

export const PAGE: Words<typeof en.PAGE> = {
	heading: "Simulator",
	intro:
		"Berdasarkan apa yang telah anda tambah di Harta anda, cuba umur persaraan dan kenaikan gaji yang berbeza, serta jumlah untuk dibandingkan. Semua angka dalam nilai wang hari ini. Peta anda tetap menggunakan andaian KWSP sendiri.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-⁠mana.",
	// Draf (§27).
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi perubahan anda di sini kekal selagi tab ini dibuka sahaja.",
	// Draf (§28): kini termasuk jumlah untuk dibandingkan dan kotak item, jadi tidak lagi menyenaraikan
	// tiga tetapan.
	newer:
		"Pilihan anda di halaman ini disimpan oleh versi Petawang yang lebih baharu, jadi perubahan anda kekal selagi tab ini dibuka sahaja.",
};

export const SETTINGS: Words<typeof en.SETTINGS> = {
	heading: "Tetapan anda",
	retire: "Umur persaraan",
	retireHelp: (age) => `Melebihi umur anda (${age}), sehingga 100.`,
	// Draf (§27).
	retireError: "Sila masukkan umur sebagai nombor bulat, dari 1 hingga 100.",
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
	compare: "Jumlah untuk dibandingkan (pilihan)",
	compareHelp:
		"Apa-⁠apa jumlah yang anda fikirkan, dalam nilai wang hari ini, contohnya jumlah yang ingin anda miliki menjelang umur persaraan. Carta akan menandakan jumlah itu dan menunjukkan pada umur berapa ia dicapai. Petawang tidak menilai sama ada ia mencukupi.",
	// Draf (§28).
	compareError: `Sila masukkan jumlah lebih daripada ${formatRinggit(0)} dan tidak melebihi ${formatRinggit(COMPARE_MAX)}.`,
	compareRemove: "Buang jumlah ini",
	// Draf (#526).
	sources: "Tentang angka DOSM",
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
	range: (low, high) =>
		low < SHOWN_TO
			? `Antara ${about(low)} dan ${about(high)}`
			: `Antara ${amount(low)} dan ${amount(high)}`,
	// Draf (#438).
	moreThan: "Lebih daripada",
	// Draf (CR438-1).
	lessThan: "Kurang daripada",
	// Draf (§27).
	nominal: (sen, year) =>
		`Dalam ringgit tahun ${year}, sebelum mengambil kira inflasi: ${about(sen)}`,
	// Draf (#438).
	nominalBeyond: (year) =>
		`Dalam ringgit tahun ${year}, sebelum mengambil kira inflasi: lebih daripada ${amount(PROJECTION_MAX)}`,
	// Draf (§27).
	count: (n, fromSalary) =>
		n === 0
			? "Jumlah ini hanya merangkumi KWSP daripada jumlah gaji anda."
			: fromSalary
				? `Jumlah ini merangkumi ${n} item daripada Harta anda serta KWSP daripada jumlah gaji anda.`
				: `Jumlah ini merangkumi ${n} item daripada Harta anda.`,
	// Draf (§27).
	skipped:
		"Hartanah, kenderaan dan seumpamanya, serta item yang tiada kadar, tidak dimasukkan dalam unjuran.",
	notAbove:
		"Umur persaraan mesti lebih tinggi daripada umur anda. Ubah umur persaraan untuk melihat unjuran.",
	compare: (sen) => `Jumlah untuk dibandingkan: ${formatRinggit(sen)}`,
	reached: (age) => `Dicapai pada umur ${age} dalam senario pertengahan.`,
	// Draf (§28).
	reachedNow: (age) =>
		`Sudah dicapai sekarang, dan kekal begitu hingga umur ${age} dalam senario pertengahan.`,
	notReached: (age) =>
		`Belum dicapai pada umur ${age} dalam senario pertengahan.`,
	// Draf (§28).
	allOff:
		"Tiada apa-⁠apa untuk dijumlahkan kerana tiada kotak yang ditanda di bawah Kandungannya.",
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
	fromZero: `Belum ada simpanan KWSP di Harta anda, jadi KWSP di sini bermula daripada ${formatRinggit(0)} dan hanya mengira caruman daripada jumlah gaji anda.`,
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
	yourAmount: "Jumlah anda",
	// Draf (§28).
	keyCompare: "Garis putus-⁠putus melintang: jumlah anda untuk dibandingkan.",
	// Draf (§28).
	yourAmountAbove: "Jumlah anda, di atas carta",
	// Draf (§28).
	keyCompareAbove:
		"Jumlah anda untuk dibandingkan jauh lebih tinggi daripada angka lain dalam carta, jadi ia hanya dicatatkan di bahagian atasnya, tanpa garis.",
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
	// Draf (PM438-1).
	beyond: `Lebih daripada ${amount(PROJECTION_MAX)}`,
	reading: ({ age, low, median, high, also, beyond }, projected) =>
		beyond !== undefined
			? also === undefined
				? `Umur ${age}: rendah, pertengahan dan tinggi lebih daripada ${beyond}`
				: `Umur ${age}: rendah, pertengahan dan tinggi lebih daripada ${beyond}; KWSP sahaja kira-⁠kira ${also}`
			: projected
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

export const PARTS: Words<typeof en.PARTS> = {
	heading: "Kandungannya",
	reset: "Kembali kepada angka Harta anda",
	include: (name) => `Sertakan ${name}`,
	// Draf (#527).
	columns: {
		include: "Dikira dalam jumlah",
		item: "Item",
		now: "Kini",
		at: (age) => `Anggaran pertengahan pada umur ${age}`,
		tryOther: "Cuba angka lain",
	},
	// Draf (#527).
	monthly: (sen) => `Ditambah ${formatRinggit(sen)} sebulan`,
	// Draf (#527).
	extra: (sen) => `Andaian: tambahan ${formatRinggit(sen)} sebulan`,
	// Draf (#527).
	at: (sen) =>
		sen >= PROJECTION_MAX
			? `Lebih daripada ${amount(PROJECTION_MAX)}`
			: sen < SHOWN_TO
				? `Kurang daripada ${amount(SHOWN_TO)}`
				: amount(sen),
	// Draf (#527).
	noRate: "Belum ada kadar",
	// Draf (§28).
	out: "Tidak disertakan dalam jumlah.",
	// Draf (§28): asasnya seperti di Harta anda, dengan tahun rekod itu sendiri.
	record: (basis) => `Berdasarkan ${basis}`,
	own: (rate) => `Pada kadar anda ${formatBasisPoints(rate)} setahun`,
	whatIf: (rate) => `Pada kadar andaian ${formatBasisPoints(rate)} setahun`,
	// Draf (§28), seperti di Harta anda.
	deposit: (rate) =>
		`Pada kadar deposit ${formatBasisPoints(rate)} setahun, dengan andaian deposit itu diperbaharui pada kadar yang sama`,
	noRecord: "Tiada rekod awam: masukkan kadar di sini atau di Harta anda",
	// Draf (§28).
	noDepositRate: "Masukkan kadar deposit di sini atau di Harta anda",
	// Draf (#527).
	notProjected: (names) => `Tidak diunjurkan: ${names}`,
	// Draf (#451).
	sspn: "Simpanan SSPN biasanya dikeluarkan untuk pendidikan anak.",
	edit: "Ubah di Harta anda",
	// Draf (§28).
	editLabel: (name) => `Ubah di Harta anda: ${name}`,
	tryOther: "Cuba angka lain di sini",
	// Draf (§28).
	tryOtherLabel: (name) => `Cuba angka lain di sini: ${name}`,
	extraLabel: "Tambahan sebulan",
	rateLabel: "Kadar setahun",
	note: "Angka ini hanya untuk dicuba di sini. Angka di Harta anda tidak berubah.",
	// Draf (§28).
	extraError: (max) =>
		`Sila masukkan jumlah dari ${formatRinggit(0)} hingga ${formatRinggit(max)} sebulan.`,
	// Draf (§28).
	rateError: (min, max) =>
		`Sila masukkan kadar dari ${formatBasisPoints(min)} hingga ${formatBasisPoints(max)} setahun.`,
};
