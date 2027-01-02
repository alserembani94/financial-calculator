// Malay words for Commitments (#218, #219, #220): docs/research/commitments-copy.md (#198), word
// for word, as approved by Atif on 2026-12-11, but for the lines marked as drafts. Written from
// the meaning, not line by line (docs/brand.md, Malay voice), with CONTEXT.md's Malay terms
// (komitmen, pinjaman dan kredit, bayaran bulanan lain, gaji bersih). Each export is typed as its
// English one with every string widened (`Words`), so a Malay string that's missing fails `tsc`.

import { formatBasisPoints, formatRinggit } from "#/design-system/lib/money";
import { NAME_MAX } from "#/site/device-list";
import { formatDate, formatMonth, type Words } from "#/site/language";
import { HIGH, LOW, PIDM_FROM, PIDM_TO, wholeRinggit } from "./benchmark-text";
import {
	AMOUNT_MAX,
	CARD_MINIMUM_FLOOR,
	FLAT_RATE_MAX,
	FLAT_RATE_MIN,
	flatExample,
	type Kind,
	LINES_MAX,
	MONTHS_MAX,
	MONTHS_MIN,
	OWED_MAX,
	PAYMENTS_LEFT_MAX,
	PAYMENTS_LEFT_MIN,
} from "./index";
import { BENCHMARKS, FSR_2024_H1, PIDM_DSR } from "./sources";
import type * as en from "./wording";

/** A share in hundredths of a percent: 4951 is "49.51%". */
const percent = formatBasisPoints;

export const PAGE: Words<typeof en.PAGE> = {
	heading: "Komitmen anda",
	intro:
		"Pinjaman dan bayaran bulanan lain anda, serta baki gaji bersih selepas semuanya dibayar.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-\u2060mana.",
	add: "Tambah komitmen",
	empty:
		"Belum ada apa-\u2060apa. Tambah pinjaman, kad kredit atau bayaran yang anda buat setiap bulan.",
	emptyCcris:
		"Tidak pasti apa yang anda berhutang? Laporan CCRIS daripada Bank Negara Malaysia menyenaraikan pinjaman yang direkodkan oleh bank, dan boleh disemak secara percuma di eCCRIS.",
	full: `Anda sudah menambah ${LINES_MAX} baris, had maksimum senarai ini. Buang satu untuk menambah yang lain.`,
	removeAll: "Buang semua komitmen",
	removeAllConfirm: (count) =>
		`Buang kesemua ${count} komitmen? Tindakan ini tidak boleh dibatalkan.`,
};

export const KIND_NAMES: Words<typeof en.KIND_NAMES> = {
	house: "Pinjaman rumah",
	car: "Pinjaman kereta atau motosikal",
	personal: "Pinjaman peribadi",
	card: "Kad kredit",
	bnpl: "Beli sekarang, bayar kemudian",
	ptptn: "PTPTN atau pinjaman pendidikan",
	otherLoan: "Pinjaman lain",
	rent: "Sewa",
	insurance: "Insurans atau takaful",
	otherPayment: "Bayaran tetap lain",
};

/** A kind's name inside a sentence: "Tambah pinjaman rumah", with an acronym kept ("PTPTN"). */
const inSentence = (name: string) =>
	/^\p{Lu}\p{Ll}/u.test(name)
		? name.charAt(0).toLocaleLowerCase("ms") + name.slice(1)
		: name;

export const lineName: Words<typeof en.lineName> = (kind, name) =>
	name || KIND_NAMES[kind];

const lineInSentence = (kind: Kind, name: string) =>
	name || inSentence(KIND_NAMES[kind]);

/** A name's hint: only for the person, an example, and the most it keeps (#437). */
const nameHint = (example: string) =>
	`Untuk rujukan anda sahaja, contohnya "${example}". Sehingga ${NAME_MAX} aksara.`;

export const PICKER: Words<typeof en.PICKER> = {
	title: "Tambah komitmen",
	question: "Apakah jenis komitmen ini?",
	groups: {
		loans: {
			heading: "Pinjaman dan kredit",
			note: "Dikira dalam nisbah khidmat hutang (DSR) anda.",
		},
		payments: {
			heading: "Bayaran bulanan lain",
			note: "Tidak dikira dalam DSR.",
		},
	},
	examples: {
		house: "Pembiayaan perumahan",
		car: "Sewa beli",
		personal: "Pembiayaan peribadi, pinjaman tunai",
		card: "Termasuk kad caj",
		bnpl: "Bayar ansuran semasa membeli",
		ptptn: "Pinjaman dan pembiayaan pendidikan",
		otherLoan: "Koperasi, keluarga atau pinjaman lain",
		rent: "Bilik, rumah atau kedai",
		insurance: "Hayat, perubatan, kenderaan",
		otherPayment: "Asuhan anak, sara keluarga, langganan",
	},
	cancel: "Batal",
};

export const FORM: Words<typeof en.FORM> = {
	title: {
		add: (kind) => `Tambah ${inSentence(KIND_NAMES[kind])}`,
		edit: (kind) => `Edit ${inSentence(KIND_NAMES[kind])}`,
	},
	back: "Kembali ke jenis komitmen",
	amount: {
		house: "Ansuran bulanan",
		car: "Ansuran bulanan",
		personal: "Ansuran bulanan",
		card: "Jumlah terhutang dalam penyata terkini",
		bnpl: "Jumlah setiap bayaran",
		ptptn: "Ansuran bulanan",
		otherLoan: "Jumlah setiap bulan",
		rent: "Jumlah setiap bulan",
		insurance: "Jumlah",
		otherPayment: "Jumlah",
	},
	hint: {
		house: "Jumlah yang anda bayar setiap bulan, seperti dalam penyata.",
		card: `Dikira sebagai bayaran minimum: 5% daripada jumlah terhutang atau ${formatRinggit(CARD_MINIMUM_FLOOR)}, mengikut mana yang lebih tinggi. Ini anggaran. Ansuran pelan bayaran mudah ditambah di atasnya.`,
		ptptn:
			"Bayaran balik bulanan anda, termasuk ujrah 1%. Jika dipotong daripada gaji, masukkan jumlah yang sama.",
		otherPayment:
			"Bayaran tetap yang anda setuju untuk terus dibuat. Perbelanjaan harian seperti makanan dan minyak tidak dikira di sini.",
	},
	cardSource: `Sumber: BNM, dokumen dasar Kad Kredit dan Kad Kredit-i, 19 Disember 2025. ${formatRinggit(CARD_MINIMUM_FLOOR)} diambil daripada contoh pengiraannya.`,
	statement: "Bulan penyata",
	month: (month) => formatMonth(month, "ms"),
	paymentsLeft: "Baki bayaran",
	often: {
		// Not in the copy's columns (its "Field" column names it): written from the meaning.
		label: "Kekerapan",
		bnpl: { monthly: "Bulanan", fortnightly: "Setiap dua minggu" },
		byMonths: {
			monthly: "Setiap bulan",
			quarterly: "Setiap 3 bulan",
			halfYearly: "Setiap 6 bulan",
			yearly: "Setiap tahun",
		},
	},
	// Draft (#638).
	due: {
		label: "Bulan bayaran seterusnya (pilihan)",
		none: "Belum ditetapkan",
		after: (month, apart) =>
			apart === 12
				? "Selepas itu, pada bulan yang sama setiap tahun."
				: `Selepas itu, ${formatMonth(month, "ms")} dan setiap ${apart} bulan seterusnya.`,
	},
	countedAs: (monthly) => `Dikira sebagai ${formatRinggit(monthly)} sebulan.`,
	purpose: {
		label: "Untuk apa",
		// Draft (#637).
		hint: 'Cukai pintu, cukai tanah dan yuran penyelenggaraan termasuk dalam "Caj hartanah".',
		names: {
			zakat: "Zakat yang dibayar sendiri",
			childcare: "Asuhan anak atau yuran sekolah",
			family: "Sara keluarga",
			utilities: "Utiliti dan telefon",
			subscriptions: "Langganan",
			roadTax: "Cukai jalan",
			property: "Caj hartanah",
			other: "Lain-\u2060lain",
		},
	},
	interest: {
		label: "Bagaimana faedah dikira?",
		names: { balance: "Atas baki", flat: "Kadar rata" },
		lines: {
			car: {
				balance:
					"Faedah dikira atas jumlah yang belum dibayar sahaja, jadi ia berkurang apabila anda membayar. Peraturan bagi pinjaman kereta baharu sejak Jun 2026.",
				flat: "Faedah dikira sekali atas jumlah penuh, untuk seluruh tempoh pinjaman. Kebanyakan pinjaman kereta yang ditandatangani sebelum Jun 2026.",
			},
			personal: {
				balance:
					"Faedah dikira atas jumlah yang belum dibayar sahaja, jadi ia berkurang apabila anda membayar. Bank tidak boleh menawarkan pinjaman peribadi kadar rata mulai Januari 2027.",
				flat: "Faedah dikira sekali atas jumlah penuh, untuk seluruh tempoh pinjaman. Biasa bagi pinjaman lama, serta pinjaman koperasi dan pemberi pinjam wang.",
			},
		},
		olderCar:
			"Pinjaman yang ditandatangani sebelum Jun 2026 biasanya berkadar rata. Perjanjian atau Lembaran Penjelasan Produk anda menyatakannya.",
		difference: "Apa bezanya?",
		example: (() => {
			const { principal, years, flatRate, interest, onBalance } = flatExample();
			return `Bagi ${formatRinggit(principal)} selama ${years} tahun, kadar rata ${percent(flatRate)} mengenakan faedah ${formatRinggit(interest)}, iaitu lebih kurang ${percent(onBalance)} setahun atas baki. Jika pinjaman dijelaskan awal, pinjaman kadar rata memberi rebat yang dikira dengan Peraturan 78, jadi jumlah yang dijimatkan lebih kecil berbanding pinjaman atas baki.`;
		})(),
		guide: "Baca cara faedah pinjaman dikira",
		flatRate: "Kadar rata setahun (pilihan)",
		// From the meaning, as the English. Draft, #222 owner question 1 (copy §5.2).
		agreementMonths: "Tempoh perjanjian dalam bulan (pilihan)",
		onBalance: (bp) => `Itu lebih kurang ${percent(bp)} setahun atas baki.`,
		// Draft (#453), written from the meaning.
		monthsNeeded:
			"Masukkan tempoh perjanjian dalam bulan untuk melihat kadar itu setahun atas baki.",
	},
	details: {
		toggle: "Tambah butiran pinjaman (pilihan)",
		note: "Dengan butiran ini, baris ini dikira hingga bulan terakhirnya.",
		monthsLeft: "Baki bulan",
		monthsLeftHint:
			"Ada pada penyata terkini, atau tempoh dalam perjanjian tolak bulan yang sudah dibayar.",
		owed: "Baki yang masih terhutang (pilihan)",
		bothGiven: "Anda memasukkan jumlah bulanan, jadi jumlah itu yang dikira.",
		// Draft (#437).
		owedOverPayments: (monthly, months, owed) =>
			`${formatRinggit(monthly)} sebulan selama ${months} bulan berjumlah ${formatRinggit(monthly * months)}, kurang daripada baki ${formatRinggit(owed)} yang masih terhutang. Pinjaman yang bayaran akhirnya lebih besar, atau yang bayarannya berubah, boleh menunjukkan angka begini. Jika tidak, semak baki bulan dan baki terhutang.`,
		contract: {
			label: "Islam atau konvensional? (pilihan)",
			names: {
				islamic: "Islam",
				conventional: "Konvensional",
				notSure: "Tidak pasti",
			},
		},
		lender: {
			label: "Pemberi pinjaman (pilihan)",
			names: {
				cooperative: "Koperasi",
				moneylender: "Pemberi pinjam wang berlesen",
				family: "Keluarga atau kawan",
				other: "Lain-\u2060lain",
			},
		},
	},
	name: "Nama (pilihan)",
	// Draft (#437): an example for each kind, with no brand or product in it.
	nameHint: {
		house: nameHint("Rumah keluarga"),
		car: nameHint("Kereta harian"),
		personal: nameHint("Ubah suai rumah"),
		card: nameHint("Kad barang dapur"),
		bnpl: nameHint("Telefon baharu"),
		ptptn: nameHint("Pinjaman ijazah"),
		otherLoan: nameHint("Pinjaman koperasi"),
		rent: nameHint("Bilik dekat tempat kerja"),
		insurance: nameHint("Kad perubatan"),
		otherPayment: nameHint("Yuran gim"),
	},
	saveAdd: "Simpan komitmen",
	saveEdit: "Simpan perubahan",
	cancel: "Batal",
	remove: "Buang komitmen ini",
	removeConfirm: (kind, name) => `Buang ${lineInSentence(kind, name)}?`,
	// Draft (#437).
	removeGoes: {
		tax: "Jawapannya di Pelepasan cukai turut dibuang.",
		own: (kind, name) =>
			name
				? `"${name}" kekal di Harta anda, tetapi tidak lagi dipautkan.`
				: kind === "property"
					? "Hartanah itu kekal di Harta anda, tetapi tidak lagi dipautkan."
					: "Kenderaan itu kekal di Harta anda, tetapi tidak lagi dipautkan.",
	},
	removeYes: "Buang",
	removeKeep: "Kekalkan",
	kindFixed: "Untuk menukar jenis, buang yang ini dan tambah yang baharu.",
	errors: {
		empty: "Sila masukkan jumlahnya",
		zero: `Sila masukkan jumlah melebihi ${formatRinggit(0)}`,
		"too-large": `Sila masukkan jumlah sehingga ${formatRinggit(AMOUNT_MAX)}`,
		// "Nombor bulat" since a decimal point can be typed (#436, CR436-2). Draf.
		paymentsLeft: `Sila masukkan baki bayaran sebagai nombor bulat, dari ${PAYMENTS_LEFT_MIN} hingga ${PAYMENTS_LEFT_MAX}`,
		monthsLeft: `Sila masukkan baki bulan sebagai nombor bulat, dari ${MONTHS_MIN} hingga ${MONTHS_MAX}`,
		flatRate: `Sila masukkan kadar dari ${FLAT_RATE_MIN / 100}% hingga ${FLAT_RATE_MAX / 100}%`,
		// As months left's. Draft, #222 owner question 1 (copy §5.3).
		agreementMonths: `Sila masukkan tempoh perjanjian sebagai nombor bulat, dari ${MONTHS_MIN} hingga ${MONTHS_MAX} bulan`,
		// Draft (#437).
		monthsOverAgreement: (agreement) =>
			`Sila masukkan baki bulan sehingga ${agreement} bulan, iaitu tempoh perjanjian`,
		// Draft, awaiting Atif (PM222-3).
		owedTooLarge: `Sila masukkan baki terhutang sehingga ${formatRinggit(OWED_MAX)}`,
	},
};

/** What a payment that isn't monthly counts a month, after its amount; "" for no share shown (#638). */
const countedShare = (monthly: number | null) =>
	monthly === null ? "" : `, dikira sebagai ${formatRinggit(monthly)} sebulan`;

export const LISTS: Words<typeof en.LISTS> = {
	titles: {
		loans: "Pinjaman dan kredit",
		payments: "Bayaran bulanan lain",
	},
	total: "Jumlah sebulan",
	edit: (kind, name) => `Edit ${lineInSentence(kind, name)}`,
	facts: {
		card: (owed, statement) =>
			`Minimum: 5% daripada ${formatRinggit(owed)}${statement ? `\u00a0· Penyata ${formatMonth(statement, "ms")}` : ""}`,
		bnpl: (left) => `Tinggal ${left} bayaran`,
		// Draft (#637).
		everyMonths: (amount, months, monthly) =>
			`${formatRinggit(amount)} ${months === 12 ? "setahun" : `setiap ${months} bulan`}${countedShare(monthly)}`,
		// Draft (#638).
		nextDue: (month) => `Seterusnya ${formatMonth(month, "ms")}`,
		dueNow: "Perlu dibayar bulan ini",
		flatRate: (bp) => `Kadar rata ${percent(bp)}`,
		ends: (month) => `Tamat ${formatMonth(month, "ms")}`,
	},
	ended: {
		line: (month) => `Dijadual tamat pada ${formatMonth(month, "ms")}`,
		note: "Tidak dikira dalam jumlah sejak itu.",
		remove: "Buang",
		stillPaying: "Masih membayar",
	},
	reminders: {
		stillSame: (month) =>
			`Dimasukkan pada ${formatMonth(month, "ms")}. Masih sama?`,
		statement: (month) =>
			`Penyata ${formatMonth(month, "ms")}. Penyata yang lebih baharu mungkin menunjukkan jumlah berbeza.`,
	},
};

const ZAKAT_KINDS = {
	pendapatan: "Zakat pendapatan",
	fitrah: "Zakat fitrah",
	savings: "Zakat wang simpanan",
	gold: "Zakat emas",
	shares: "Zakat saham dan pelaburan",
	digital: "Zakat aset digital",
	business: "Zakat perniagaan",
	other: "Zakat lain",
};

export const ZAKAT: Words<typeof en.ZAKAT> = {
	name: "Zakat",
	hint: "Fitrah, wang simpanan, emas dan zakat lain yang anda bayar",
	title: "Zakat yang anda bayar",
	intro:
		"Tambah setiap jenis yang anda bayar secara berkala. Zakat yang dibayar sekali sahaja dimasukkan di halaman Pelepasan cukai.",
	add: "Tambah zakat",
	// Draft (#651).
	back: "Kembali ke zakat yang anda bayar",
	backToKinds: "Kembali ke jenis zakat",
	counted: "Dikira sebulan",
	year: "Zakat setahun",
	fromSalary: "Daripada pecahan gaji anda",
	noneDue: "Tiada zakat, di bawah nisab",
	change: "Ubah di halaman Gaji",
	typeOwn: "Taip jumlah saya sendiri",
	insteadOf: (monthly) =>
		`Menggantikan ${formatRinggit(monthly)} daripada halaman Gaji`,
	replaces: (monthly) =>
		`Jumlah ini menggantikan ${formatRinggit(monthly)} sebulan daripada pecahan gaji anda.`,
	estimate: "Halaman Gaji boleh menganggarkannya untuk anda",
	backToSalary: "Guna angka Gaji",
	// More than two is a draft (#652).
	backToSalaryConfirm: (count) =>
		`Buang ${count === 2 ? "kedua-\u2060dua" : `kesemua ${count}`} jumlah yang anda taip dan guna angka Gaji?`,
	keepOwn: "Kekalkan jumlah saya",
	paid: {
		question: "Bagaimana zakat ini dibayar?",
		payroll: "Melalui majikan (potongan gaji atau Borang TP1)",
		self: "Saya bayar sendiri",
		error: "Sila pilih cara zakat ini dibayar",
		missing: "Pilih cara ia dibayar. Sementara itu, semuanya dikira di sini.",
	},
	covered: {
		all: (covered) =>
			`${formatRinggit(covered)} sudah ditampung oleh PCB yang lebih rendah`,
		more: (covered) =>
			`${formatRinggit(covered)} lagi sudah ditampung oleh PCB yang lebih rendah`,
		total: "Ditampung oleh PCB yang lebih rendah",
		noSalary:
			"Tambah gaji anda untuk melihat jumlah yang ditampung oleh PCB yang lebih rendah.",
	},
	chooseKind: "Pilih jenis zakat ini",
	which: "Zakat jenis apa?",
	kinds: ZAKAT_KINDS,
	short: ZAKAT_KINDS,
	due: {
		next: (name, month) => `Seterusnya: ${name}, ${formatMonth(month, "ms")}`,
		now: (name, amount) =>
			`Perlu dibayar bulan ini: ${name}, ${formatRinggit(amount)}`,
	},
	islamic:
		"Jika anda mengikut kalendar Islam, semak bulan ini setiap tahun, kerana tarikhnya lebih awal kira-\u2060kira 11 hari.",
	// The kinds' own names already say zakat.
	inSentence: ZAKAT_KINDS,
	otherHint:
		"Seperti zakat perak, tanaman atau ternakan. Sedekah, wakaf, fidyah dan kaffarah bukan zakat, jadi tidak dimasukkan di sini.",
	// Draft (#651).
	nameHint: nameHint("Untuk ibu bapa"),
	salaryCounts: (monthly) =>
		`Zakat daripada pecahan gaji anda, ${formatRinggit(monthly)} sebulan, akan dikira juga.`,
};

export const HERO: Words<typeof en.HERO> = {
	label: "Baki selepas komitmen sebulan",
	from: (takeHome, total) =>
		`Daripada gaji bersih ${formatRinggit(takeHome)}, selepas komitmen ${formatRinggit(total)}`,
	over: (over) =>
		`Komitmen anda ${formatRinggit(over)} sebulan lebih daripada gaji bersih.`,
	// Draft (#639).
	due: (name, amount, monthly) =>
		`Perlu dibayar bulan ini: ${name}, ${formatRinggit(amount)}. Dalam kiraan di atas, ${formatRinggit(monthly)} sebulan.`,
	dueMany: (count, amount, monthly) =>
		`Perlu dibayar bulan ini: ${count} bayaran, berjumlah ${formatRinggit(amount)}. Dalam kiraan di atas, ${formatRinggit(monthly)} sebulan.`,
	dueCovered: (name, amount) =>
		`Perlu dibayar bulan ini: ${name}, ${formatRinggit(amount)}. Sebahagian atau semuanya ditampung oleh PCB yang lebih rendah.`,
	dueManyCovered: (count, amount) =>
		`Perlu dibayar bulan ini: ${count} bayaran, berjumlah ${formatRinggit(amount)}. Sebahagian atau semua zakat ditampung oleh PCB yang lebih rendah.`,
	parts: {
		loans: "Pinjaman dan kredit",
		payments: "Bayaran bulanan lain",
		left: "Baki selepas semua ini",
	},
	percent,
	share: (bp) => `${percent(bp)} daripada gaji bersih`,
	bar: ({ takeHome, amounts, shares }) =>
		shares === null
			? `Gaji bersih ${formatRinggit(takeHome)}: pinjaman dan kredit ${formatRinggit(amounts.loans)}, bayaran bulanan lain ${formatRinggit(amounts.payments)}, baki ${formatRinggit(amounts.left)}.`
			: `Daripada gaji bersih ${formatRinggit(takeHome)}: pinjaman dan kredit ${formatRinggit(amounts.loans)} (${percent(shares.loans)}), bayaran bulanan lain ${formatRinggit(amounts.payments)} (${percent(shares.payments)}), baki ${formatRinggit(amounts.left)} (${percent(shares.left)}).`,
	noMeasures: "DSR dan NDI hanya dapat dikira jika gaji bersih melebihi RM0.",
	rules: (year) =>
		`Gaji bersih menggunakan peraturan tahun ${year}, daripada gaji yang anda simpan.`,
	/** Draft (#229), written from the meaning: not in the copy. */
	rulesFromLink: (year) =>
		`Gaji bersih menggunakan peraturan tahun ${year}, daripada gaji dalam pautan.`,
	noSalary: {
		title: "Masukkan gaji untuk membandingkan",
		line: "Komitmen anda disenaraikan bersama jumlahnya. Masukkan gaji untuk melihat baki selepas semuanya dibayar.",
		link: "Masukkan gaji",
	},
};

export const DEVICE: Words<typeof en.DEVICE> = {
	saved: "Disimpan pada peranti ini.",
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi komitmen anda kekal selagi tab ini dibuka sahaja.",
	/** Draft (QA218-3), written from the meaning: not in the copy. */
	blockedLanguage:
		"Jika anda menukar bahasa, halaman ini dimuatkan semula dan komitmen anda akan hilang.",
};

// Draf (what-you-own-copy.md §23, #314), kecuali soalan, iaitu §10.2.
export const ASSET_OFFER: Words<typeof en.ASSET_OFFER> = {
	question: {
		property: "Tambah hartanah ini ke Harta anda?",
		vehicle: "Tambah kenderaan ini ke Harta anda?",
	},
	help: "Masukkan nilainya di sana, mengikut anggaran anda sendiri. Setelah disimpan, harta itu dipautkan kepada pinjaman ini, yang kekal di Komitmen.",
	add: "Tambah ke Harta anda",
	close: "Tutup",
};

const { belanjawanku } = BENCHMARKS;
const FSR = `${FSR_2024_H1.title.ms}, ${FSR_2024_H1.issue.ms}`;

const WORKING_TITLE = "Cara ia dikira";

const dsrFigure = (bp: number) =>
	`${percent(bp)} daripada gaji bersih anda digunakan untuk pinjaman dan kredit.`;
const DSR_MARKER = `BNM ${HIGH}`;
const DSR_BAND = `PIDM ${PIDM_FROM} hingga ${PIDM_TO}`;

export const DSR: Words<typeof en.DSR> = {
	title: "Nisbah khidmat hutang (DSR)",
	percent,
	figure: dsrFigure,
	signal: {
		below: `Di bawah garis DSR tinggi ${HIGH} BNM`,
		above: `Melebihi garis DSR tinggi ${HIGH} BNM`,
	},
	above: `Ujian tekanan BNM mendapati peminjam dengan DSR melebihi ${HIGH} sehingga 5.5 kali lebih berkemungkinan gagal membayar dalam kemelesetan yang teruk.`,
	marker: DSR_MARKER,
	band: DSR_BAND,
	scale: (bp) => `${dsrFigure(bp)} ${DSR_MARKER}. ${DSR_BAND}.`,
	pidm: `Menurut PIDM, perbadanan insurans deposit Malaysia, DSR antara ${PIDM_FROM} hingga ${PIDM_TO} adalah "wajar" (perkataan PIDM dalam bahasa Inggeris: advisable). Ini bukan had pinjaman: setiap pemberi pinjaman menetapkan hadnya sendiri.`,
	ccris:
		"Pemberi pinjaman biasanya mengiranya berdasarkan pinjaman dalam laporan CCRIS anda.",
	workingTitle: WORKING_TITLE,
	working: (loans, takeHome) =>
		`Pinjaman dan kredit sebulan (${formatRinggit(loans)}) dibahagi dengan gaji bersih (${formatRinggit(takeHome)}). Gaji bersih ialah gaji selepas KWSP, PERKESO, SIP dan PCB, kerana BNM dan PIDM menggunakan pendapatan bersih. Bayaran bulanan lain tidak dikira.`,
	sources: {
		fsr: `${FSR}, rencana "${FSR_2024_H1.box}"`,
		pidm: `"${PIDM_DSR.title.ms}" (dalam bahasa Inggeris)`,
	},
	none: "Tambah pinjaman atau kad untuk melihat DSR anda.",
};

export const NDI: Words<typeof en.NDI> = {
	title: "Pendapatan boleh guna bersih (NDI)",
	figure: (ndi) =>
		`${formatRinggit(ndi)} sebulan berbaki selepas pinjaman dan kredit.`,
	// Draft, awaiting Atif's approval (PM220-1).
	over: (over) =>
		`Pinjaman dan kredit anda ${formatRinggit(over)} sebulan lebih daripada gaji bersih.`,
	signal: {
		clear: "Di luar kumpulan yang ditandakan oleh analisis BNM",
		concern: `Di bawah ${LOW} dengan DSR melebihi ${HIGH}, gandingan yang ditandakan oleh analisis BNM`,
		neutral: `Analisis BNM melihat NDI di bawah ${LOW} bersama DSR melebihi ${HIGH}.`,
	},
	concern:
		"Dalam analisis BNM, pinjaman milik peminjam yang mempunyai kedua-\u2060duanya lebih berkemungkinan tertunggak atau memerlukan bantuan bayaran balik dalam tempoh 12 bulan.",
	workingTitle: WORKING_TITLE,
	working: (takeHome, loans) =>
		`Gaji bersih (${formatRinggit(takeHome)}) tolak pinjaman dan kredit sebulan (${formatRinggit(loans)}). Ini ukuran Bank Negara Malaysia, jadi bayaran bulanan lain seperti sewa tidak ditolak. Itu dikira dalam "Baki selepas komitmen".`,
	// Draf (#448): ayat selepas julat, ditulis daripada maksudnya.
	belanjawanku: `BNM juga menyatakan bahawa ${LOW} jauh lebih rendah daripada perbelanjaan yang digariskan oleh Belanjawanku KWSP (${belanjawanku.year}) bagi seorang bujang di bandar besar: ${wholeRinggit(belanjawanku.low)} hingga ${wholeRinggit(belanjawanku.high)} sebulan. Jumlah itu untuk seorang sahaja, bukan seisi rumah. Belanjawanku juga mempunyai angka bagi jenis isi rumah yang berbeza.`,
	lenders:
		"Pemberi pinjaman menetapkan NDI minimum masing-\u2060masing. Itu amalan mereka, bukan penanda aras.",
	source: FSR,
};

export const CCRIS: Words<typeof en.CCRIS> = {
	tags: {
		shows: "Tersenarai dalam CCRIS",
		mayNot: "Mungkin tiada dalam CCRIS",
		depends: "Bergantung pada pemberi pinjaman",
	},
	tagLines: {
		shows:
			"Pemberi pinjaman yang menyertai CCRIS melaporkan jenis pinjaman ini, bersama rekod bayaran 12 bulan.",
		mayNot:
			"Pelan daripada bank dilaporkan. Penyedia lain mungkin melapor kepada biro kredit swasta sahaja.",
		depends:
			"Sesetengah pinjaman koperasi tersenarai dalam CCRIS, bergantung pada siapa yang membiayainya. Pinjaman daripada keluarga tidak tersenarai.",
	},
	summary: (kinds, loans) =>
		`${kinds} daripada ${loans} pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS, bersama rekod bayaran 12 bulan lepas.`,
	check: "Semak secara percuma di eCCRIS.",
	guarantor: {
		question: "Adakah anda penjamin pinjaman orang lain?",
		/** Draft, awaiting Atif (#226): not in the copy. */
		answers: { yes: "Ya", no: "Tidak" },
		yes: "Pinjaman yang anda jamin juga tersenarai dalam laporan CCRIS anda, walaupun anda tidak membayarnya. Ia tidak dikira di sini.",
	},
	card: {
		title: "Apa yang pemberi pinjaman boleh lihat dalam CCRIS",
		subtitle: "Mengikut jenis pinjaman. Petawang tidak melihat laporan anda.",
		groups: {
			shows: "Tersenarai dalam CCRIS, bersama rekod bayaran 12 bulan",
			mayNot: "Mungkin tiada",
			depends: "Bergantung pada pemberi pinjaman",
			notPart: "Bukan sebahagian daripada CCRIS",
		},
		notPartNote: "Sewa, insurans dan bayaran lain bukan pinjaman.",
		// Draft (PM226-2): the kind, then the person's own name in brackets, as in English.
		line: (kind, name) =>
			name ? `${KIND_NAMES[kind]} (${name})` : KIND_NAMES[kind],
		link: "Semak laporan anda secara percuma di eCCRIS",
	},
	explainer: {
		open: "Apa itu CCRIS?",
		lines: [
			"Pemberi pinjaman menyemaknya apabila seseorang memohon pinjaman atau kad kredit.",
			"Sesiapa sahaja boleh melihat laporan sendiri secara percuma di eCCRIS, laman web Bank Negara Malaysia.",
			"Maklumat yang salah dibetulkan oleh pemberi pinjaman yang melaporkannya.",
			"Petawang tidak pernah melihat laporan anda. Petawang hanya menunjukkan jenis pinjaman yang biasanya tersenarai di situ.",
		],
		guide: "Baca panduan penuh",
		close: "Tutup",
	},
};

const LEARN_MORE_LINES: Words<typeof en.LEARN_MORE.lines> = {
	akpk: "AKPK, yang ditubuhkan oleh Bank Negara Malaysia, menyediakan khidmat kaunseling percuma tentang pengurusan wang dan hutang.",
	eccris:
		"eCCRIS, daripada Bank Negara Malaysia, memaparkan laporan CCRIS anda secara percuma.",
	// Draft (#227): PIDM's Malay page lists English articles, so the line says so, right after the
	// thing that is in English, as the DSR card's PIDM source does.
	pidm: "Halaman celik kewangan PIDM (dalam bahasa Inggeris) menerangkan pinjaman, kad kredit dan DSR.",
	bnmlink:
		"BNMLINK menerima pertanyaan dan aduan tentang bank dan penyedia perkhidmatan kewangan lain.",
	// Draft, awaiting Atif (#227): FMOS by the Malay name BNM's Complaints or Appeals page
	// (`/bm/hubungi-kami/pertanyaan-atau-aduan/aduan-atau-rayuan/`) gives it.
	ombudsman:
		"Perkhidmatan Ombudsman Pasaran Kewangan (FMOS) menyelesaikan pertikaian dengan bank dan syarikat insurans secara percuma.",
};

export const TO_TAX_RELIEF: Words<typeof en.TO_TAX_RELIEF> = [
	"Sesetengah komitmen ini mungkin dikira untuk pelepasan cukai. Lihat ",
	"Pelepasan cukai",
	".",
];

export const LEARN_MORE: Words<typeof en.LEARN_MORE> = {
	title: "Ketahui lebih lanjut",
	lines: LEARN_MORE_LINES,
	checked: (iso) => `Pautan disemak ${formatDate(iso, "ms")}.`,
};

export const ON_SALARY: Words<typeof en.ON_SALARY> = {
	title: "Komitmen anda",
	figures: (loans, payments, left) => [
		loans,
		" sebulan digunakan untuk pinjaman dan kredit dan ",
		payments,
		" untuk bayaran bulanan lain, dengan baki ",
		left,
		".",
	],
	// Draft (#228): the copy's sentence up to "dengan baki", for when HERO.over follows it.
	totals: (loans, payments) => [
		loans,
		" sebulan digunakan untuk pinjaman dan kredit dan ",
		payments,
		" untuk bayaran bulanan lain.",
	],
	link: "Lihat komitmen anda",
	none: "Masukkan komitmen anda untuk melihat baki selepas semuanya dibayar.",
	add: "Masukkan komitmen",
};
