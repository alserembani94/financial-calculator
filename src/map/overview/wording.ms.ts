// Malay words for Your map's overview (#419). Written from the meaning with CONTEXT.md's Malay
// terms (the tile titles, gaji bersih, komitmen, pelepasan cukai) and docs/brand.md's Malay voice
// (anda, no English words in a Malay sentence), reviewed by the Malay specialist. Each export is
// typed as its English one (`Words`), so a missing string fails `tsc`.
//
// "Add" is said as the other pages say it: "Masukkan" for one amount typed into a field (gaji,
// simpanan KWSP: Salary's, Tax relief's and the Simulator's "Masukkan gaji"), "Tambah" for items put
// on a list (komitmen, pinjaman, harta, pelepasan: Commitments' "Tambah komitmen", What you own's
// "Tambah harta", Tax relief's "Tambah pelepasan"). "Add your salary" is "Masukkan gaji" on every page.

import { formatBasisPoints, formatRinggit } from "#/design-system";
import { formatDate, type Words } from "#/site/language";
import { CONTROLS } from "#/site/wording.ms";
import { formatTenths } from "#/what-you-own/measures";
import type * as en from "./wording";

export const TITLE: Words<typeof en.TITLE> = {
	left: "Baki selepas komitmen",
	takehome: "Gaji bersih",
	buffer: "Simpanan kecemasan",
	retire: "Simpanan persaraan KWSP",
	owe: "Jumlah yang anda berhutang",
	networth: "Nilai bersih",
	tax: "Pelepasan cukai tahun ini",
};

export const OVERVIEW: Words<typeof en.OVERVIEW> = "Gambaran keseluruhan";

export const ABOUT: Words<typeof en.ABOUT> = {
	line: ({ age, status, children, year, linkYear }) =>
		`Tentang anda: umur ${age} · ${status} · ${
			children === 0 ? "tiada anak" : `${children} anak`
		} · peraturan tahun ${year}${
			// The tax tile by its page's name: its title's "tahun ini" beside an earlier year reads as a clash.
			linkYear === undefined || linkYear === year
				? ""
				: ` (peraturan tahun ${linkYear} bagi ${TITLE.retire} dan Pelepasan cukai)`
		}`,
};

export const WELCOME: Words<typeof en.WELCOME> = {
	title: "Peta anda masih kosong",
	body: "Peta anda menghimpunkan apa yang anda masukkan di setiap halaman. Mulakan dengan Gaji.",
	list: "Apa yang akan dipaparkan di sini",
	link: "Masukkan gaji",
};

export const A_MONTH: Words<typeof en.A_MONTH> = "sebulan";

export const SEE: Words<typeof en.SEE> = {
	commitments: "Lihat Komitmen",
	salary: "Lihat Gaji",
	whatYouOwn: "Lihat Harta anda",
	taxRelief: "Lihat Pelepasan cukai",
	simulator: "Lihat Simulator",
};

export const LEFT: Words<typeof en.LEFT> = {
	noSalary: "Masukkan gaji dan umur untuk melihat baki selepas komitmen.",
	beforeCommitments: "Gaji bersih, sebelum komitmen",
	addCommitments: "Tambah komitmen untuk melihat bakinya.",
	split: { commitments: "Komitmen", left: "Baki" },
	sources: "Sumber: BNM, PIDM",
	ndi: (sen) =>
		`Pendapatan boleh guna bersih (NDI), ukuran BNM yang menolak pinjaman dan kredit sahaja: ${formatRinggit(sen)} sebulan`,
};

export const TAKE_HOME: Words<typeof en.TAKE_HOME> = {
	noSalary: "Masukkan gaji dan umur untuk melihat gaji bersih anda.",
	from: (gross) => `Daripada gaji kasar ${formatRinggit(gross)}`,
	fromTotal: (pay) => `Daripada jumlah gaji ${formatRinggit(pay)}`,
	strip: (pay, parts, otherPay = false) =>
		`Daripada ${otherPay ? "jumlah gaji" : "gaji kasar"} ${formatRinggit(pay)}: ${parts
			.map(({ label, amount }) => `${label} ${formatRinggit(amount)}`)
			.join(", ")}.`,
};

export const BUFFER: Words<typeof en.BUFFER> = {
	unit: "bulan",
	covers: (tenths) =>
		`Cukup untuk lebih kurang ${formatTenths(tenths)} bulan komitmen anda`,
	cells: (tenths) =>
		tenths > 120
			? `${formatTenths(tenths)} bulan: melebihi kesemua 12 kotak bulan`
			: `${formatTenths(tenths)} daripada 12 kotak bulan diisi`,
	cellsEnd: "12 bulan",
	addCommitments:
		"Tambah komitmen untuk melihat berapa bulan harta boleh guna sekarang dapat menampungnya.",
	noCommitments: "Tiada komitmen untuk ditampung bulan ini.",
	nothingNow: "Tiada harta boleh guna sekarang untuk menampung komitmen anda.",
};

export const OWE: Words<typeof en.OWE> = {
	from: (count) =>
		count === 1
			? "Daripada 1 pinjaman atau kad di Komitmen"
			: `Daripada ${count} pinjaman dan kad di Komitmen`,
	none: "Tiada pinjaman atau kad yang masih berbaki di Komitmen.",
	kinds: "Jumlah yang anda berhutang mengikut jenis",
};

export const NET_WORTH: Words<typeof en.NET_WORTH> = {
	withoutEpf: (amount) => `Tanpa KWSP: ${formatRinggit(amount)}`,
	noBenchmark:
		"Tiada penanda aras yang diterbitkan untuk nilai bersih, jadi tiada isyarat.",
	bar: { own: "Harta anda", owe: "Jumlah yang anda berhutang" },
};

/** Ringgit penuh, seperti "RM 287,000", sama seperti bahasa Inggeris. */
const wholeRinggit = (sen: number) => formatRinggit(sen, { whole: true });

/** Kadar dalam mata asas kepada dua tempat perpuluhan ("5.20%") dan satu ("1.8%"), seperti dahulu. */
const twoDecimals = formatBasisPoints;
const oneDecimal = (bp: number) => `${(Math.round(bp / 10) / 10).toFixed(1)}%`;

/** Nama rekod dividen KWSP, seperti KWSP menamakannya (PM421-4). */
const RECORD = {
	conventional: "Simpanan Konvensional",
	syariah: "Simpanan Shariah",
} as const;

export const RETIRE: Words<typeof en.RETIRE> = {
	unit: "pada umur 60",
	to: "hingga",
	about: (from55, savings) =>
		`${from55 ? "Akaun 55 dan Akaun Emas" : "Akaun Persaraan"} sahaja, berdasarkan dividen KWSP terendah hingga tertinggi untuk ${RECORD[savings]}, dalam nilai wang hari ini.`,
	source: (publisher, title, checkedOn) =>
		`${CONTROLS.source}: ${publisher}, ${title}. ${CONTROLS.checked} ${formatDate(checkedOn, "ms")}.`,
	assumptions: ({
		pay,
		otherPay,
		wageFloor,
		rulesYear,
		rates,
		savings,
		dividendYears,
		inflation,
		priceYears,
	}) =>
		`Andaian: ${otherPay ? `gaji, elaun dan bayaran tambahan yang dikira untuk KWSP, ${formatRinggit(pay)} sebulan,` : `gaji anda ${formatRinggit(pay)} sebulan`} naik seiring harga sahaja; kadar caruman KWSP tahun ${rulesYear}${wageFloor === null ? "" : ` atas gaji minimum ${formatRinggit(wageFloor)}`}, 75% ke Akaun Persaraan sebelum umur 55, kemudian semuanya ke Akaun Emas; dividen ${twoDecimals(rates.low)} hingga ${twoDecimals(rates.high)}, kadar terendah dan tertinggi KWSP untuk ${RECORD[savings]}, ${dividendYears.from} hingga ${dividendYears.to}; harga naik ${oneDecimal(inflation)} setahun, purata DOSM, ${priceYears.from} hingga ${priceYears.to}.`,
	curve: (age, now, at60, basic) =>
		`Simpanan persaraan KWSP anda, berdasarkan dividen median: ${wholeRinggit(now)} sekarang, pada umur ${age}, dan lebih kurang ${wholeRinggit(at60)} pada umur 60. Garis putus-\u2060putus menunjukkan Simpanan Asas KWSP pada umur 60, iaitu ${wholeRinggit(basic)}.`,
	allAccounts:
		"Angka KWSP di Harta anda berbeza: ia mengambil kira semua akaun KWSP, serta umur persaraan dan maklumat lain di halaman itu.",
	noPersaraan:
		"Masukkan baki Akaun Persaraan di Harta anda untuk melihat angka ini.",
	noSalary:
		"Masukkan gaji untuk melihat anggaran simpanan persaraan KWSP anda pada umur 60.",
};

// Tax relief this year (#422): "had" is the page's limit (Had yang digunakan, Had dicapai), so the
// count says how many "had yang digunakan" are "belum dicapai" or "sudah dicapai" (fix-round
// drafts, for the Malay specialist); "bayaran balik", "semasa mengisi borang cukai" and "gaji dalam
// pautan" as Tax relief's result says them.
export const TAX: Words<typeof en.TAX> = {
	refund: (year, fromLink) =>
		`Anggaran bayaran balik semasa mengisi borang cukai bagi tahun ${year}, dikira daripada ${fromLink ? "gaji dalam pautan" : "apa yang anda simpan"}.`,
	reliefs: (sen) => `Pelepasan cukai yang dikira: ${formatRinggit(sen)}`,
	room: (room, of) =>
		of === 1
			? room === 1
				? "1 had yang digunakan belum dicapai."
				: "1 had yang digunakan sudah dicapai."
			: room === 0
				? `Kesemua ${of} had yang digunakan sudah dicapai.`
				: room === of
					? `Kesemua ${of} had yang digunakan belum dicapai.`
					: `${room} daripada ${of} had yang digunakan belum dicapai.`,
	marks: (room, of) =>
		`${of} had yang digunakan: ${room} belum dicapai, ${of - room} sudah dicapai.`,
	nothingAdded: (year) =>
		`Belum ada pelepasan bagi tahun ${year} yang ditambah di Pelepasan cukai.`,
	noSalary:
		"Masukkan gaji dan umur untuk melihat anggaran bayaran balik cukai.",
	needsSalary: "Anggaran bayaran balik memerlukan gaji dan umur di Gaji.",
};

export const PROMPT: Words<typeof en.PROMPT> = {
	retire: "Masukkan simpanan KWSP di Harta anda untuk melihat angka ini.",
	owe: "Tambah pinjaman anda di Komitmen untuk melihat angka ini.",
	networth: "Tambah harta anda untuk melihat angka ini.",
};
