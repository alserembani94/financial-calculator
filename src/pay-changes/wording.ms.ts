// Pay changes in Malay (spec #575): drafts written from the meaning, for the owner to read.

import type { AllowanceKind, Year } from "#/breakdown";
import { formatRinggit, type Sen } from "#/design-system/lib/money";
import { taxFreeLimit } from "#/salary/facts";
import { otherPayName } from "#/salary/wording.ms";
import { formatMonthName, shortMonthName, type Words } from "#/site/language";
import type { LinkSentence } from "#/site/link-sentence";
import { lowerFirst } from "#/site/lower-first";
import type { Month } from "./changes";
import type { Moment } from "./months";
import type * as en from "./wording";
import type { Payslip } from "./year";

const monthName = (month: Month) => formatMonthName(month, "ms");

const months = (from: Month, to: Month) =>
	from === to ? monthName(from) : `${monthName(from)} hingga ${monthName(to)}`;

const howLong = (from: Month, to: Month) => `${to - from + 1} bulan`;

const yearlyLimit = (kind: AllowanceKind, year: Year) =>
	formatRinggit((taxFreeLimit(kind, year) ?? 0) * 12);

const bare = (sen: Sen) => formatRinggit(sen).replace(/RM\s*/u, "");

const ONCE: Words<typeof en.LIST.once> = {
	bonus: "Bonus",
	// As in Salary's own list, which it sits under.
	overtime: "Kerja lebih masa",
	commission: "Komisen",
};

export const PAGE: Words<typeof en.PAGE> = {
	heading: "Perubahan gaji",
	intro:
		"Lihat kesannya pada gaji bersih anda, bulan demi bulan, apabila gaji naik, anda bertukar kerja, menerima bonus atau tiada gaji seketika.",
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
	introLink:
		"Senarai ini bermula daripada gaji dalam pautan yang anda buka, yang belum disimpan. Apa yang anda tambah di sini hanya disimpan jika anda menyimpan butiran daripada pautan itu.",
	when: (from, to) =>
		from === 1 && to === 12
			? "Sepanjang tahun"
			: `${months(from, to)}, ${howLong(from, to)}`,
	kind: {
		earlier: "Gaji terdahulu",
		today: "Gaji sekarang",
		onSalary: "Gaji di halaman Gaji",
		before: "Gaji ketika itu",
		later: "Gaji baharu",
		unpaid: "Tiada gaji",
	},
	editLabel: (what, from, to) =>
		`Edit ${lowerFirst(what)}, ${months(from, to)}`,
	newEmployer: "Majikan baharu",
	once: ONCE,
	belowMinimum: (least) =>
		`Di bawah gaji minimum, iaitu ${formatRinggit(least)} sebulan`,
	minimumWage:
		"Gaji minimum ialah kadar untuk kerja sepenuh masa (Perintah Gaji Minimum 2024). Potongan di sini dikira atas gaji yang anda masukkan.",
	extra: (amount) => `Elaun lain di sana: ${formatRinggit(amount)} sebulan`,
	onSalary: (runs) => {
		if (runs.length === 0)
			return "Tidak dibayar pada mana-\u2060mana bulan di sini";
		const [[from, to]] = runs;
		return from === 1 && to === 12
			? "Setiap bulan, dari halaman Gaji"
			: `${runs.map((run) => months(...run)).join(", ")}. Jumlahnya di halaman Gaji.`;
	},
	inMonth: (month, usual) =>
		usual > 0
			? `${monthName(month)}, menggantikan jumlah biasa ${formatRinggit(usual)}`
			: monthName(month),
	unpaidMonth: "Tiada gaji pada bulan itu, jadi bayaran ini tidak dikira.",
	unpaidMonths: "Bulan tanpa gaji tidak dikira.",
	limit: ({ kind, paid, limit, over }, year) =>
		`LHDN tidak mengenakan cukai ke atas ${formatRinggit(limit)} pertama setahun bagi ${kind === "travel" ? "elaun perjalanan untuk tugas rasmi" : "elaun penjagaan anak"}. Jumlah elaun anda ${formatRinggit(paid)} pada tahun ${year}, jadi ${formatRinggit(over)} dikenakan cukai, dibahagikan antara bulan anda menerimanya.`,
	todayUnused: (pay, year) =>
		`Gaji di halaman Gaji, ${formatRinggit(pay)}, tiada dalam senarai ini kerana gaji yang anda tambah sudah meliputi seluruh tahun ${year}.`,
	otherPay: "Elaun dan bayaran tambahan",
	toSalary: "Ubah di halaman Gaji",
	add: "Tambah perubahan",
	full: (most) =>
		`Anda sudah menambah ${most} perubahan, iaitu had senarai ini. Buang satu untuk menambah yang lain.`,
	reset: "Kosongkan perubahan",
	resetConfirm:
		"Buang semua perubahan yang anda tambah di halaman ini? Halaman Gaji dan halaman lain tidak berubah.",
	resetYes: "Kosongkan",
	resetKeep: "Kekalkan",
	saved: "Disimpan pada peranti ini.",
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi apa yang anda tambah di sini kekal selagi tab ini dibuka sahaja.",
};

export const CHANGED: Words<typeof en.CHANGED> = {
	heading: (year) => `Adakah gaji anda berubah pada tahun ${year}?`,
	since: (now, was) =>
		`Gaji di halaman Gaji sekarang ${formatRinggit(now)}. Semasa anda menambah perubahan di sini, gaji itu ${formatRinggit(was)}.`,
	yesKeeps: (was) =>
		was === 0
			? "Jika berubah, bulan-\u2060bulan sebelumnya boleh kekal di sini sebagai bulan tanpa gaji."
			: `Jika berubah, ${formatRinggit(was)} boleh kekal di sini sebagai gaji terdahulu.`,
	yes: "Ya, gaji berubah",
	no: "Tidak, jangan tambah",
};

export const OLD_YEAR: Words<typeof en.OLD_YEAR> = {
	heading: (year) => `Halaman ini masih untuk tahun ${year}`,
	ready: (year, next) =>
		`Perubahan anda kekal di sini sehingga anda mahu bermula dengan tahun ${next}. Untuk bermula, gunakan "${LIST.reset}" di bawah. Apa yang anda tambah untuk tahun ${year} akan dibuang.`,
	waiting: (thisYear) =>
		`Petawang belum ada peraturan tahun ${thisYear}. Apabila sudah ada, anda boleh bermula dengan tahun ${thisYear} di sini. Apa yang anda tambah kekal sehingga anda tekan "${LIST.reset}".`,
	kept: (pay, now) =>
		`Halaman ini menggunakan ${formatRinggit(pay)}, iaitu gaji anda semasa menambah perubahan ini. Gaji di halaman Gaji sekarang ${formatRinggit(now)}.`,
};

export const SHEET: Words<typeof en.SHEET> = {
	pickTitle: (year) => `Apakah yang berubah pada tahun ${year}?`,
	pick: {
		earlier: {
			name: "Gaji saya berbeza sebelum ini",
			help: "Sebelum gaji naik, turun atau bertukar kerja.",
		},
		later: {
			name: "Gaji saya akan berubah",
			help: "Gaji akan naik atau anda akan bertukar kerja pada tahun ini. Halaman Gaji kekal dengan gaji sekarang.",
		},
		unpaid: {
			name: "Bulan tanpa gaji",
			help: "Semasa tidak bekerja atau bercuti tanpa gaji, pada mana-\u2060mana bulan dalam setahun.",
		},
		bonus: {
			name: "Bonus",
			help: "Dibayar sekali, seperti bonus tahunan.",
		},
		part: {
			name: "Elaun untuk sebahagian tahun",
			help: "Elaun yang bermula kemudian, atau sudah berhenti.",
		},
		start: {
			name: "Elaun di halaman Gaji yang bermula tahun ini",
			help: "Jumlahnya kekal di halaman Gaji. Anda tambah bulan pertamanya.",
		},
		overtime: {
			name: "Bayaran kerja lebih masa untuk satu bulan",
			help: "Bulan yang berbeza daripada biasa.",
		},
		commission: {
			name: "Komisen untuk satu bulan",
			help: "Bulan yang berbeza daripada biasa.",
		},
	},
	salariesFull: (most) =>
		`Anda sudah menambah ${most} gaji, iaitu had halaman ini. Buang satu untuk menambah yang lain.`,
	allowanceTitle: "Apakah jenis elaun itu?",
	backToAllowances: "Kembali ke jenis elaun",
	title: {
		add: {
			earlier: "Tambah gaji terdahulu",
			later: "Tambah gaji baharu",
			unpaid: "Tambah bulan tanpa gaji",
			bonus: "Tambah bonus",
			part: "Tambah elaun",
			start: "Tambah bulan pertama elaun",
			overtime: "Tambah bayaran kerja lebih masa",
			commission: "Tambah komisen",
		},
		edit: {
			earlier: "Edit gaji terdahulu",
			later: "Edit gaji baharu",
			unpaid: "Edit bulan tanpa gaji",
			bonus: "Edit bonus",
			part: "Edit elaun",
			start: "Edit bulan pertama elaun",
			overtime: "Edit bayaran kerja lebih masa",
			commission: "Edit komisen",
		},
		oldSalary: "Tambah gaji terdahulu anda",
	},
	fromPlan: (from) =>
		`Gaji ini menggantikan gaji baharu yang anda rancang mulai ${monthName(from)}, kerana gaji itu sudah ada di halaman Gaji.`,
	back: "Kembali ke jenis perubahan",
	pay: { earlier: "Gaji bulanan ketika itu", later: "Gaji bulanan baharu" },
	payHelp: {
		earlier: () => "Sebelum potongan, tanpa bayaran tambahan.",
		later: (now) =>
			`Sebelum potongan, tanpa bayaran tambahan.${now === null ? "" : ` Gaji di halaman Gaji ${formatRinggit(now)}.`}`,
	},
	/** In place of the help once RM0 is typed (#593). */
	noPay: "RM0 dikira sebagai bulan tanpa gaji.",
	month: {
		earlier: "Bulan terakhir dengan gaji itu",
		later: "Bulan pertama dengan gaji itu",
	},
	choose: "Pilih bulan",
	monthName,
	monthOption: (from, to) => `${monthName(to)}, ${howLong(from, to)}`,
	nextYear: (year) => `Januari ${year + 1} atau kemudian`,
	monthHelp: {
		earlier: (from, to, next) =>
			`${months(from, to)}, ${howLong(from, to)}.${next ? ` ${next === "pay" ? "Gaji seterusnya" : "Tempoh tanpa gaji"} bermula pada bulan ${monthName(to + 1)}.` : ""}`,
		later: (from, to) => `${months(from, to)}, ${howLong(from, to)}.`,
	},
	payErrors: {
		empty: "Sila masukkan gaji",
		negative: "Sila masukkan RM0 atau lebih",
		tooLarge: "Sila masukkan jumlah tidak melebihi RM100,000",
	},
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
			case "noPay":
				return SHEET.unpaidErrors.wholeYear;
		}
	},
	nextYearSalary: [
		"Untuk melihat setahun penuh dengan gaji baharu, masukkan gaji itu di ",
		"halaman Gaji",
		".",
	] as LinkSentence,
	employer: {
		label: {
			earlier: "Apakah yang berlaku selepas itu?",
			later: "Mengapa gaji berubah?",
		},
		same: {
			earlier: "Gaji berubah, majikan sama",
			later: "Gaji berubah, majikan sama",
		},
		moved: {
			earlier: "Saya berpindah ke majikan baharu",
			later: "Saya akan berpindah ke majikan baharu",
		},
	},
	keeps: {
		earlier: "Antara elaun ini, yang mana anda terima juga di sana?",
		later: "Antara elaun ini, yang mana anda akan terima juga di sana?",
	},
	keepsHelp: "Ini elaun anda di halaman Gaji.",
	extra: "Elaun lain di sana, sebulan (pilihan)",
	extraHelp:
		"Satu jumlah untuk semuanya. Petawang mengiranya untuk KWSP, PERKESO, SIP dan cukai.",
	usualThere:
		"Bayaran kerja lebih masa dan komisen biasa dari halaman Gaji turut dikira di sana. Anda boleh menambah bulan yang berbeza.",
	partMonth:
		"Jika anda mula bekerja di pertengahan bulan, slip gaji anda yang pertama mungkin lebih kecil. Halaman ini mengira bulan penuh.",
	firstMonth: "Bulan pertama",
	lastMonth: "Bulan terakhir",
	monthsErrors: {
		empty: "Sila pilih bulan",
		backwards: "Sila pilih bulan pertama atau bulan selepasnya",
		wholeYear: "Elaun untuk 12 bulan penuh tempatnya di halaman Gaji",
	},
	unpaidHelp:
		"Jika ada bulan selepas itu, gaji anda dikira seperti biasa. Jika gaji atau majikan sudah berbeza ketika itu, tambah perubahan itu juga.",
	unpaidErrors: {
		empty: "Sila pilih bulan",
		backwards: "Sila pilih bulan pertama atau bulan selepasnya",
		taken:
			"Anda sudah menambah bulan tanpa gaji dalam tempoh ini. Sila pilih bulan lain, atau edit yang sedia ada.",
		noPay:
			"Sebahagian bulan ini memang tiada gaji kerana gajinya RM0. Sila pilih bulan lain.",
		wholeYear: "Sekurang-\u2060kurangnya satu bulan perlu ada gaji",
	},
	which: "Elaun yang mana?",
	startMonth: "Bulan pertama anda menerimanya",
	startAmount: (amount): LinkSentence => [
		`${formatRinggit(amount)} sebulan. Jumlahnya boleh diubah di `,
		"halaman Gaji",
		".",
	],
	taxedHelp: (kind, year) => {
		const limit = yearlyLimit(kind, year);
		if (kind === "travel")
			return `LHDN tidak mengenakan cukai ke atas ${limit} pertama setahun bagi elaun untuk tugas rasmi. Dengan jawapan Tidak, hanya jumlah yang melebihinya dalam tahun itu dikenakan cukai.`;
		if (kind === "childcare")
			return `LHDN tidak mengenakan cukai ke atas ${limit} pertama setahun, untuk anak berumur hingga 12 tahun. Dengan jawapan Tidak, hanya jumlah yang melebihinya dalam tahun itu dikenakan cukai.`;
	},
	nameHelp: "Contohnya Perumahan atau Telefon.",
	onceAmount: {
		bonus: "Bonus sebelum potongan",
		overtime: "Bayaran kerja lebih masa pada bulan itu",
		commission: "Komisen pada bulan itu",
	},
	onceHelp: (kind, usual) =>
		kind === "bonus"
			? "PERKESO dan SIP tidak dipotong daripada bonus. Jika bonus anda dibayar lebih daripada sekali setahun, tambah sebagai komisen."
			: `Jumlah penuh untuk bulan itu, atau 0 jika tiada.${usual > 0 ? ` Ia menggantikan jumlah biasa ${formatRinggit(usual)}.` : ""}`,
	onceMonth: "Bulan ia dibayar",
	onceErrors: {
		empty: "Sila masukkan jumlah",
		zero: "Sila masukkan jumlah melebihi RM0",
		tooLarge: "Sila masukkan jumlah tidak melebihi RM100,000",
		bonusTooLarge: "Sila masukkan jumlah tidak melebihi RM1,000,000",
	},
	onceMonthErrors: {
		empty: "Sila pilih bulan",
		taken:
			"Anda sudah menambah bayaran ini untuk bulan itu. Sila pilih bulan lain, atau edit yang sedia ada.",
		unpaid: "Tiada gaji pada bulan itu. Sila pilih bulan yang bergaji.",
	},
	removeOther: "Buang perubahan ini",
	removeOtherConfirm: (what, from, to) =>
		`Buang ${lowerFirst(what)}, ${months(from, to)}?`,
	removeUnpaidConfirm: (from, to) =>
		`Buang bulan tanpa gaji, ${months(from, to)}?`,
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

const when = ([first]: readonly Moment[], month: Month) =>
	first?.type === "unpaid" ? months(first.month, first.to) : monthName(month);

export const COMPARE: Words<typeof en.COMPARE> = {
	heading: (first, second) =>
		`${monthName(first)} dan ${monthName(second)}, bersebelahan`,
	note: "Dalam ringgit. Buka satu baris untuk melihat sebab ia berubah.",
	jump: "Pergi ke satu perubahan",
	change: (changes, month) =>
		`${changes
			.map((change, i) =>
				i === 0 || ("item" in change && "name" in change.item)
					? changeName(change)
					: lowerFirst(changeName(change)),
			)
			.join(", ")}, ${when(changes, month)}`,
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
		const bonus =
			"bonus" in reason && reason.bonus
				? ` Caruman ${name} tidak dipotong daripada bonus.`
				: "";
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
					? `Caruman ${name} tidak naik lagi apabila gaji melebihi ${formatRinggit(reason.limit)}, jadi jumlahnya sama pada kedua-\u2060dua bulan.${bonus}`
					: `Caruman ${name} tidak naik lagi apabila gaji melebihi ${formatRinggit(reason.limit)}, jadi hanya sebahagian daripada beza gaji dikira.${bonus}`;
			case "counted":
				return `Caruman ${name} mengikut gaji yang dikira: ${inBoth(reason.counted, first, second)}. Caruman tidak naik lagi apabila gaji melebihi ${formatRinggit(reason.limit)}.${bonus}`;
			case "noTax":
				return "Tiada PCB pada kedua-\u2060dua bulan. PCB tidak dipotong jika jumlahnya untuk sebulan kurang daripada RM10.";
			case "pcb": {
				const how = `Gaji yang dikenakan cukai ialah ${inBoth(reason.taxed, first, second)}. PCB membahagikan cukai setahun kepada setiap bulan. Jumlah sebulan dikira daripada gaji anda setakat itu, dengan anggapan gaji pada bulan-\u2060bulan yang berbaki tetap sama.`;
				if (reason.year === "more")
					return `${how} Apabila gaji naik, cukai setahun turut naik, dan sebahagiannya mungkin dikenakan kadar yang lebih tinggi.`;
				if (reason.year === "less")
					return `${how} Apabila gaji turun, cukai setahun turut turun.`;
				return `${how} Gaji pada bulan-\u2060bulan sebelumnya turut dikira, begitu juga bulan tanpa gaji, jadi PCB tidak semestinya naik atau turun mengikut gaji.`;
			}
			case "bonusPcb":
				return `Gaji yang dikenakan cukai ialah ${inBoth(reason.taxed, first, second)}. PCB bagi bonus dikira berasingan, iaitu cukai setahun dengan bonus, tolak cukai setahun tanpa bonus. Jumlahnya ditambah kepada PCB biasa bulan itu sekali gus.`;
			case "takeHome":
				return `${moreOrLess("Gaji anda", reason.pay)}, dan ${moreOrLess("potongan", reason.deductions)}.`;
			case "intoEpf":
				return `Daripada gaji anda: ${inBoth(reason.you, first, second)}. Daripada majikan: ${inBoth(reason.employer, first, second)}. ${reason.rates ? "Kadar minimum majikan ialah 13% jika gaji yang dikira oleh KWSP, tanpa bonus, RM5,000 atau kurang, dan 12% jika lebih. " : ""}Ada majikan yang mencarum lebih daripada kadar minimum.`;
		}
	},
	fullYear: (pcb, takeHome, lowerNow, year) =>
		`Jika gaji ini diterima selama setahun penuh, PCB ialah ${formatRinggit(pcb)} sebulan dan gaji bersih anda ${formatRinggit(takeHome)}, menggunakan peraturan tahun ${year}. PCB bagi baki tahun ini lebih ${lowerNow ? "rendah" : "tinggi"} kerana gaji pada bulan-\u2060bulan sebelumnya turut dikira.`,
};

export const TP3: Words<typeof en.TP3> = {
	heading: "Dengan dan tanpa Borang TP3",
	intro:
		"Borang TP3 memberitahu majikan baharu tentang gaji anda sebelum itu pada tahun yang sama, serta KWSP dan PCB yang sudah dipotong. Angka di halaman ini mengambil kira borang itu.",
	row: "Perkara",
	with: "Dengan borang",
	without: "Tanpa borang",
	pcb: (month) => `PCB pada bulan ${monthName(month)}`,
	yearEnd: "Selepas tahun berakhir",
	settled: (sen) =>
		sen === 0 ? "Tiada baki" : sen > 0 ? "dipulangkan" : "perlu dibayar",
	why: "Tanpa borang itu, majikan baharu mengira PCB seolah-\u2060olah anda tiada gaji sebelum ini. Jumlahnya mungkin terlalu sedikit bagi gaji setahun, dan baki cukai diselesaikan semasa anda mengemukakan borang cukai.",
	reliefs:
		'Cukai di sini hanya mengambil kira pelepasan yang dikira dalam PCB, jadi pelepasan PERKESO dan SIP, serta pelepasan lain yang anda tuntut, akan mengurangkannya. "Semak butiran" mengambil kira semua itu.',
};

export const ADDS: Words<typeof en.ADDS> = {
	heading: (year) => `Kesan semua perubahan pada tahun ${year}`,
	difference: (sen) =>
		sen === 0
			? "Gaji bersih anda tahun ini sama seperti jika tiada perubahan."
			: `Gaji bersih anda tahun ini ${sen > 0 ? "lebih" : "kurang"} ${formatRinggit(Math.abs(sen))} berbanding jika tiada perubahan.`,
	unchanged: "Jika tiada perubahan",
	unchangedBasis: (from) =>
		from === 1
			? "Gaji Januari untuk 12 bulan"
			: `Gaji pertama anda tahun ini, iaitu gaji ${monthName(from)}, untuk 12 bulan`,
	list: "Kesan setiap perubahan",
	total: (year) => `Gaji bersih anda pada tahun ${year}`,
	split: (pay) =>
		pay === 0
			? "Gaji setahun sebelum potongan tidak berubah. Yang berubah:"
			: `Gaji setahun sebelum potongan ${pay > 0 ? "bertambah" : "berkurang"} ${formatRinggit(Math.abs(pay))}. Kesannya:`,
	epf: (now, more) =>
		`${formatRinggit(now)} masuk ke KWSP anda tahun ini, ${more === 0 ? "sama seperti" : `${more > 0 ? "lebih" : "kurang"} ${formatRinggit(Math.abs(more))} berbanding`} jika tiada perubahan.`,
	epfNote:
		"Jumlah ini ialah caruman anda dan majikan. Ini bukan simpanan KWSP anda, yang turut merangkumi simpanan terdahulu dan dividen.",
};

export const CHART: Words<typeof en.CHART> = {
	heading: (year) => `Gaji anda pada tahun ${year}, bulan demi bulan`,
	part: {
		takeHome: "Gaji bersih",
		epf: "KWSP",
		socsoEis: "PERKESO dan SIP",
		pcb: "PCB",
	},
	line: (sen, exact) =>
		`Gaji bersih jika tiada perubahan: ${exact ? "" : "kira-\u2060kira "}${formatRinggit(sen)} sebulan`,
	month: (m) =>
		m.pay === 0
			? `${monthName(m.month)}: tiada gaji`
			: `${monthName(m.month)}: gaji bersih ${formatRinggit(m.takeHome)}, KWSP ${formatRinggit(m.epf)}, PERKESO dan SIP ${formatRinggit(m.socso + m.eis)}, PCB ${formatRinggit(m.pcb)}`,
};

export const CHECK: Words<typeof en.CHECK> = {
	title: "Semak butiran",
	settled: {
		title: (back, year) =>
			back < 0
				? `Cukai yang perlu dibayar bagi tahun ${year}`
				: `Anggaran bayaran balik bagi tahun ${year}`,
		pcb: "PCB setahun",
		pcbWith: {
			tp1: "Termasuk pelepasan dalam Borang TP1, seperti jawapan anda di halaman Pelepasan cukai. Pecahan gaji di halaman ini tidak mengiranya.",
			withoutTp1:
				"Termasuk pelepasan orang kurang upaya, yang dikira dalam PCB selepas majikan mengetahuinya. Pecahan gaji di halaman ini tidak mengiranya.",
		},
		tax: "Cukai setahun",
		withReliefs: (year) =>
			`Selepas pelepasan yang anda tambah bagi tahun ${year} di halaman Pelepasan cukai, serta pelepasan berdasarkan gaji dan keluarga anda`,
		noReliefs: (year) =>
			`Selepas pelepasan berdasarkan gaji dan keluarga anda. Anda belum menambah pelepasan lain bagi tahun ${year} di halaman Pelepasan cukai`,
		result: (back) => (back < 0 ? "Perlu dibayar" : "Anggaran bayaran balik"),
		estimate:
			"Ini anggaran sahaja. LHDN menentukan apa yang dikira apabila menyemak borang cukai anda.",
		sameAllYear:
			"Bayaran balik di halaman Pelepasan cukai menggunakan gaji di halaman Gaji untuk kesemua 12 bulan, jadi jumlahnya mungkin berbeza.",
		noZakat:
			"Zakat anda tidak dikira di halaman ini, tetapi dikira di halaman Pelepasan cukai.",
		edit: [
			// "halaman" stays out of the link, which doesn't wrap: with it, it runs past a 320px phone (#584).
			"Tambah atau ubah pelepasan anda di halaman ",
			"Pelepasan cukai",
			".",
		] as LinkSentence,
	},
	payslips: {
		title: "Pecahan gaji bulanan",
		months: "Bulan",
		when: months,
		rounding:
			"PCB bagi bulan-\u2060bulan yang gajinya sama mungkin berbeza beberapa sen, kerana PCB setiap bulan dibundarkan ke atas kepada 5 sen.",
		lindung:
			"LINDUNG 24 Jam hanya bermula pada Jun 2026. Ia tidak dipotong daripada gaji dari Januari hingga Mei, jadi potongan PERKESO lebih rendah sedikit dan gaji bersih lebih tinggi sedikit daripada angka di sini.",
	},
	toDate: {
		title: "Jumlah setakat ini",
		upTo: "Hingga akhir bulan",
	},
	differs: {
		title: "Mengapa slip gaji anda mungkin berbeza",
		reasons: [
			"Anda mula bekerja, berhenti atau mengambil cuti tanpa gaji di pertengahan bulan. Halaman ini mengira bulan penuh.",
			"Slip gaji anda ada bayaran yang tiada di halaman ini, seperti tuntutan, tunggakan gaji atau manfaat berupa barangan.",
			"Anda atau majikan mencarum lebih daripada kadar minimum KWSP.",
			"PCB dalam slip gaji anda mungkin mengambil kira pelepasan dalam Borang TP1, atau zakat yang dipotong daripada gaji. Pecahan gaji di sini tidak mengiranya.",
		],
	},
};

function changeName(change: Moment): string {
	switch (change.type) {
		case "salary":
			if (change.newEmployer) return "Majikan baharu";
			if (change.after === change.before) return "Gaji sama";
			return change.after > change.before ? "Gaji naik" : "Gaji turun";
		case "unpaid":
			return "Tiada gaji";
		case "pay-starts":
			return "Gaji bermula";
		case "allowance":
			return `${otherPayName(change.item)} bermula`;
		case "allowance-stops":
			return `${otherPayName(change.item)} tamat`;
		case "one-month":
			return ONCE[change.kind];
	}
}
