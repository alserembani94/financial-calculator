// Pay changes in Malay (spec #575): drafts written from the meaning, for the owner to read.

import { formatRinggit, type Sen } from "#/design-system/lib/money";
import { formatMonthName, shortMonthName, type Words } from "#/site/language";
import type { LinkSentence } from "#/site/link-sentence";
import type { Month } from "./changes";
import type * as en from "./wording";
import type { Change, Payslip } from "./year";

const monthName = (month: Month) => formatMonthName(month, "ms");

const months = (from: Month, to: Month) =>
	from === to ? monthName(from) : `${monthName(from)} hingga ${monthName(to)}`;

const howLong = (from: Month, to: Month) => `${to - from + 1} bulan`;

const bare = (sen: Sen) => formatRinggit(sen).replace(/RM\s*/u, "");

export const PAGE: Words<typeof en.PAGE> = {
	heading: "Perubahan gaji",
	intro:
		"Lihat kesannya pada gaji bersih anda, bulan demi bulan, apabila gaji naik, turun atau terhenti seketika.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-\u2060mana.",
	noSalary: {
		title: "Mulakan dengan gaji anda",
		line: "Halaman ini bermula daripada gaji anda di halaman Gaji. Kemudian, tambah apa yang berbeza sepanjang tahun.",
		button: "Masukkan gaji",
	},
	estimate: (year) =>
		`Semua ini anggaran, menggunakan peraturan tahun ${year}. Apa yang anda tambah di sini tidak mengubah halaman Gaji atau halaman lain.`,
};

export const LIST: Words<typeof en.LIST> = {
	heading: (year) => `Gaji anda pada tahun ${year}`,
	intro:
		"Senarai ini bermula daripada gaji anda di halaman Gaji. Tambah apa yang berubah sepanjang tahun.",
	when: (from, to) =>
		from === 1 && to === 12
			? "Sepanjang tahun"
			: `${months(from, to)}, ${howLong(from, to)}`,
	kind: {
		earlier: "Gaji terdahulu",
		today: "Gaji sekarang",
		later: "Gaji baharu",
		none: "Tiada gaji",
	},
	editLabel: (kind, from, to) =>
		`Edit ${kind.charAt(0).toLowerCase()}${kind.slice(1)}, ${months(from, to)}`,
	todayUnused: (pay, year) =>
		`Gaji di halaman Gaji, ${formatRinggit(pay)}, tiada dalam senarai ini kerana gaji yang anda tambah sudah meliputi seluruh tahun ${year}.`,
	otherPay: "Bayaran tambahan dari halaman Gaji, setiap bulan",
	toSalary: "Ubah di halaman Gaji",
	add: "Tambah perubahan",
	full: (most) =>
		`Anda sudah menambah ${most} gaji, iaitu had senarai ini. Buang satu untuk menambah yang lain.`,
	reset: "Kosongkan perubahan",
	resetConfirm:
		"Buang semua perubahan yang anda tambah di halaman ini? Halaman Gaji dan halaman lain tidak berubah.",
	resetYes: "Kosongkan",
	resetKeep: "Kekalkan",
	saved: "Disimpan pada peranti ini.",
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi apa yang anda tambah di sini kekal selagi tab ini dibuka sahaja.",
};

export const SHEET: Words<typeof en.SHEET> = {
	pickTitle: (year) =>
		`Apakah yang berubah, atau akan berubah, pada tahun ${year}?`,
	pick: {
		earlier: {
			name: "Gaji saya berbeza sebelum ini",
			help: "Sebelum gaji naik atau turun, atau semasa tiada gaji.",
		},
		later: {
			name: "Gaji saya akan berubah",
			help: "Gaji baharu yang akan bermula pada tahun ini. Halaman Gaji kekal dengan gaji sekarang.",
		},
	},
	title: {
		add: { earlier: "Tambah gaji terdahulu", later: "Tambah gaji baharu" },
		edit: { earlier: "Edit gaji terdahulu", later: "Edit gaji baharu" },
	},
	back: "Kembali ke jenis perubahan",
	pay: { earlier: "Gaji bulanan ketika itu", later: "Gaji bulanan baharu" },
	payHelp: {
		earlier: () =>
			"Sebelum potongan, tanpa bayaran tambahan. Masukkan 0 bagi bulan tanpa gaji.",
		later: (now) =>
			`Sebelum potongan, tanpa bayaran tambahan. Gaji anda sekarang ${formatRinggit(now)}.`,
	},
	month: {
		earlier: "Bulan terakhir dengan gaji itu",
		later: "Bulan pertama dengan gaji itu",
	},
	choose: "Pilih bulan",
	monthName,
	monthOption: (from, to) => `${monthName(to)}, ${howLong(from, to)}`,
	nextYear: (year) => `Januari ${year + 1} atau kemudian`,
	monthHelp: {
		earlier: (from, to, paidAfter) =>
			`${months(from, to)}, ${howLong(from, to)}. ${paidAfter ? "Gaji seterusnya" : "Tempoh tanpa gaji"} bermula pada bulan ${monthName(to + 1)}.`,
		later: (from, to) => `${months(from, to)}, ${howLong(from, to)}.`,
	},
	payErrors: {
		empty: "Sila masukkan gaji",
		belowMinimum:
			"Sila masukkan sekurang-\u2060kurangnya RM1,700, iaitu gaji minimum",
		tooLarge: "Sila masukkan jumlah tidak melebihi RM100,000",
	},
	belowMinimumOrNone:
		"Sila masukkan sekurang-\u2060kurangnya RM1,700, iaitu gaji minimum, atau 0 jika tiada gaji",
	monthError: (type, problem, year) => {
		switch (problem.why) {
			case "empty":
				return "Sila pilih bulan";
			case "taken":
				return type === "earlier"
					? "Sudah ada gaji terdahulu yang berakhir pada bulan itu. Sila pilih bulan lain."
					: "Sudah ada gaji baharu yang bermula pada bulan itu. Sila pilih bulan lain.";
			case "december":
				return "Sila pilih November atau lebih awal. Gaji hingga Disember ialah gaji sepanjang tahun, jadi tempatnya di halaman Gaji.";
			case "january":
				return "Sila pilih Februari atau kemudian. Gaji dari Januari ialah gaji sepanjang tahun, jadi tempatnya di halaman Gaji.";
			case "overlaps":
				return type === "earlier"
					? `Gaji baharu anda bermula pada bulan ${monthName(problem.month)}. Sila pilih bulan sebelum itu.`
					: `Gaji terdahulu anda berakhir pada bulan ${monthName(problem.month)}. Sila pilih bulan selepas itu.`;
			case "nextYear":
				return `Halaman ini untuk tahun ${year} sahaja.`;
		}
	},
	nextYearSalary: [
		"Untuk melihat setahun penuh dengan gaji baharu, masukkan gaji itu di ",
		"halaman Gaji",
		".",
	] as LinkSentence,
	saveAdd: "Tambah",
	saveEdit: "Simpan perubahan",
	cancel: "Batal",
	remove: "Buang gaji ini",
	removeConfirm: (from, to, pay) =>
		`Buang ${formatRinggit(pay)}, ${months(from, to)}?`,
	removeYes: "Buang",
	removeKeep: "Kekalkan",
};

export const RESULT: Words<typeof en.RESULT> = {
	in: (month) => `Gaji bersih anda pada bulan ${monthName(month)}`,
	everyMonth: "Gaji bersih anda setiap bulan",
	usualMonth: "Gaji bersih anda pada bulan biasa",
	nothingYet:
		"Gaji sama setiap bulan. Tambah perubahan untuk melihat kesannya pada gaji bersih anda.",
	than: (difference, month) =>
		difference === 0
			? `Sama seperti bulan ${monthName(month)}`
			: `${difference > 0 ? "Lebih" : "Kurang"} ${formatRinggit(Math.abs(difference))} berbanding bulan ${monthName(month)}`,
};

const inBoth = ([a, b]: readonly [Sen, Sen], first: Month, second: Month) =>
	`${formatRinggit(a)} pada bulan ${monthName(first)} dan ${formatRinggit(b)} pada bulan ${monthName(second)}`;

const payParts = (m: Payslip) => {
	const other = m.pay - m.salary - m.bonus;
	const parts = [
		m.salary > 0 ? `gaji ${formatRinggit(m.salary)}` : "",
		other > 0 ? `bayaran tambahan ${formatRinggit(other)}` : "",
		m.bonus > 0 ? `bonus ${formatRinggit(m.bonus)}` : "",
	].filter(Boolean);
	return `${monthName(m.month)}: ${parts.join(" + ") || "tiada gaji"}.`;
};

const moreOrLess = (what: string, difference: Sen) =>
	difference === 0
		? `${what} sama`
		: `${what} ${difference > 0 ? "bertambah" : "berkurang"} ${formatRinggit(Math.abs(difference))}`;

const ROW: Words<typeof en.COMPARE.row> = {
	pay: "Gaji",
	epf: "KWSP",
	socso: "PERKESO",
	eis: "SIP",
	pcb: "PCB",
	takeHome: "Gaji bersih",
	intoEpf: "Masuk ke KWSP",
};

export const COMPARE: Words<typeof en.COMPARE> = {
	heading: (first, second) =>
		`${monthName(first)} dan ${monthName(second)}, bersebelahan`,
	note: "Dalam ringgit. Buka satu baris untuk melihat sebab ia berubah.",
	jump: "Pergi ke satu perubahan",
	change: (changes, month) =>
		`${changes.map(changeName).join(", ")}, ${monthName(month)}`,
	first: "Bandingkan",
	second: "Dengan",
	column: { figure: "Perkara", change: "Beza" },
	monthName,
	shortMonth: (month) => shortMonthName(month, "ms"),
	row: ROW,
	withEmployer: "dengan majikan",
	bare,
	difference: (sen) =>
		sen === 0 ? "Sama" : `${sen > 0 ? "+" : ""}${bare(sen)}`,
	reason: (row, reason, first, second) => {
		const name = ROW[row];
		switch (reason.why) {
			case "unpaid":
				return `Tiada gaji pada bulan ${monthName(reason.month)}, jadi tiada potongan atau caruman.`;
			case "pay":
				return reason.months.map(payParts).join(" ");
			case "age":
				return `Tiada mulai umur ${reason.from}.`;
			case "underAge":
				return "Tiada bagi umur bawah 18 tahun.";
			case "epf":
				return `Bahagian anda ialah 11% daripada gaji yang dikira oleh KWSP: ${inBoth(reason.counted, first, second)}.`;
			case "limit":
				return reason.same
					? `Caruman ${name} tidak naik lagi apabila gaji melebihi ${formatRinggit(reason.limit)}, jadi jumlahnya sama pada kedua-\u2060dua bulan.`
					: `Caruman ${name} tidak naik lagi apabila gaji melebihi ${formatRinggit(reason.limit)}, jadi hanya sebahagian daripada beza gaji dikira.`;
			case "counted":
				return `Caruman ${name} mengikut gaji yang dikira: ${inBoth(reason.counted, first, second)}. Caruman tidak naik lagi apabila gaji melebihi ${formatRinggit(reason.limit)}.`;
			case "noTax":
				return "Tiada PCB pada kedua-\u2060dua bulan. PCB tidak dipotong jika jumlahnya untuk sebulan kurang daripada RM10.";
			case "pcb": {
				const how = `Gaji yang dikenakan cukai ialah ${inBoth(reason.taxed, first, second)}. PCB membahagikan cukai setahun kepada setiap bulan. Jumlah sebulan dikira daripada gaji anda setakat itu, dengan anggapan gaji pada bulan-\u2060bulan yang berbaki tetap sama.`;
				if (reason.year === "more")
					return `${how} Apabila gaji naik, cukai setahun turut naik, dan sebahagiannya mungkin dikenakan kadar yang lebih tinggi.`;
				if (reason.year === "less")
					return `${how} Apabila gaji turun, cukai setahun turut turun.`;
				return `${how} Gaji pada bulan-\u2060bulan sebelumnya turut dikira, jadi PCB tidak semestinya naik atau turun mengikut gaji.`;
			}
			case "takeHome":
				return `${moreOrLess("Gaji anda", reason.pay)}, dan ${moreOrLess("potongan", reason.deductions)}.`;
			case "intoEpf":
				return `Daripada gaji anda: ${inBoth(reason.you, first, second)}. Daripada majikan: ${inBoth(reason.employer, first, second)}. ${reason.rates ? "Kadar minimum majikan ialah 13% jika gaji yang dikira oleh KWSP RM5,000 atau kurang, dan 12% jika lebih. " : ""}Ada majikan yang mencarum lebih daripada kadar minimum.`;
		}
	},
	fullYear: (pcb, takeHome, lowerNow, year) =>
		`Jika gaji ini diterima selama setahun penuh, PCB ialah ${formatRinggit(pcb)} sebulan dan gaji bersih anda ${formatRinggit(takeHome)}, menggunakan peraturan tahun ${year}. PCB bagi baki tahun ini lebih ${lowerNow ? "rendah" : "tinggi"} kerana gaji pada bulan-\u2060bulan sebelumnya turut dikira.`,
};

function changeName(change: Change): string {
	switch (change.type) {
		case "salary":
			if (change.after === 0) return "Tiada gaji";
			if (change.before === 0) return "Gaji bermula semula";
			if (change.newEmployer) return "Majikan baharu";
			if (change.after === change.before) return "Gaji sama";
			return change.after > change.before ? "Gaji naik" : "Gaji turun";
		case "allowance":
			return "Elaun bermula";
		case "allowance-stops":
			return "Elaun terhenti";
		case "one-month":
			return {
				bonus: "Bonus",
				overtime: "Bayaran kerja lebih masa",
				commission: "Komisen",
			}[change.kind];
	}
}
