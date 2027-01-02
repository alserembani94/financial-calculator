// Halaman Pelepasan cukai dalam bahasa Melayu (#326): setiap rentetan daripada
// docs/research/tax-relief-copy.md, ditulis daripada maksudnya (brand.md, suara Melayu).

import { PCB_MINIMUM } from "#/breakdown";
import { AMOUNT_MAX } from "#/commitments";
import { formatRinggit, type Sen } from "#/design-system";
import { NAME_MAX } from "#/site/device-list";
import { formatDate, type Words } from "#/site/language";
import type * as en from "./wording";

/** Kekerapan bayaran komitmen, selepas jumlahnya. Draf bagi setiap 3 dan 6 bulan (#637). */
const often = (apart: number) =>
	apart === 1 ? "sebulan" : apart === 12 ? "setahun" : `setiap ${apart} bulan`;

export const PAGE: Words<typeof en.PAGE> = {
	heading: "Pelepasan cukai",
	intro:
		"Pelepasan cukai anda bagi setahun berbanding setiap had, dan anggaran jumlah yang mungkin dipulangkan semasa anda mengisi borang cukai.",
	onlyWorking:
		"Petawang hanya membuat kiraan. Ia bukan e-Filing dan tidak menyimpan resit atau rekod anda untuk LHDN, dan tiada apa-⁠apa di sini dihantar kepada LHDN. Anda mengisi borang cukai sendiri di MyTax, dan menyimpan resit anda sendiri.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-⁠mana.",
	toGuide: "Memahami pelepasan cukai",
	// Draf (#528).
	whatCounts: (year) => `Yang dikira bagi tahun ${year}`,
	howPaid: "Cara cukai anda dibayar",
};

export const YEAR: Words<typeof en.YEAR> = {
	filingSeason: (year) =>
		`Kebanyakan orang mengisi borang cukai bagi tahun ${year} sebelum 30 April.`,
	resident: "Dikira bagi pemastautin cukai Malaysia.",
};

export const RESULT: Words<typeof en.RESULT> = {
	title: "Anggaran bayaran balik semasa mengisi borang cukai",
	about: "Lebih kurang",
	pcbYear: "PCB setahun",
	pcbYearNote: (pcb, how) => {
		const zakat =
			how.payrollZakat === null
				? ""
				: `, tolak zakat ${formatRinggit(how.payrollZakat)} yang dipotong oleh majikan`;
		const months =
			pcb === 0
				? ""
				: `; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen${
						pcb < PCB_MINIMUM
							? `, dan tiada potongan pada bulan yang PCBnya kurang daripada ${formatRinggit(PCB_MINIMUM)}, jadi cukai itu dipotong pada bulan-bulan berikutnya`
							: ""
					}`;
		return how.from === "tp1"
			? `${formatRinggit(pcb)} sebulan dengan pelepasan dalam Borang TP1 anda${zakat}${months}`
			: how.from === "withoutTp1"
				? `${formatRinggit(pcb)} sebulan dengan pelepasan yang dikira dalam PCB tanpa Borang TP1${zakat}${months}`
				: how.payrollZakat !== null
					? `${formatRinggit(pcb)} sebulan${zakat}${months}`
					: how.link
						? `Daripada gaji dalam pautan: ${formatRinggit(pcb)} sebulan${months}`
						: `Daripada Gaji: ${formatRinggit(pcb)} sebulan${months}`;
	},
	taxAfter: "Cukai selepas pelepasan",
	taxAfterNote: "Selepas pelepasan, derma dan rebat anda",
	taxAfterNoteZakat: "Selepas pelepasan, derma dan rebat anda, termasuk zakat",
	// Draf (#439).
	zakatCoversTax:
		"Zakat anda sudah mengurangkan cukai kepada RM\u00a00, jadi pelepasan tambahan tidak mengubah cukai selepas pelepasan.",
	disabledInPcb:
		"PCB di sini mengambil kira pelepasan orang kurang upaya, seperti dalam potongan gaji setelah majikan anda dimaklumkan. Jika majikan tidak dimaklumkan, PCB dalam slip gaji anda lebih tinggi, dan lebih banyak mungkin dikembalikan semasa anda mengisi borang cukai.",
	estimate:
		"Ini anggaran. LHDN yang menentukan apa yang diterima semasa menilai borang cukai anda.",
	payslipGap:
		"PCB dalam slip gaji anda masih boleh berbeza sedikit daripada kiraan Petawang, contohnya dalam cara pelepasan KWSP diagihkan sepanjang tahun.",
	none: "Tiada bayaran balik daripada apa yang dimasukkan di sini.",
	tp1Yes:
		"Pelepasan anda sudah diambil kira dalam PCB bulanan melalui Borang TP1, jadi bayaran balik di sini hanya datang daripada derma dan zakat yang dibayar di luar potongan gaji.",
	tp1YesAlimonyRebate:
		"Pelepasan anda sudah diambil kira dalam PCB bulanan melalui Borang TP1, jadi bayaran balik di sini hanya datang daripada derma, zakat yang dibayar di luar potongan gaji, dan rebat pasangan yang diperoleh melalui alimoni.",
	alimonyRebate: (rebate, threshold) =>
		`Cukai selepas pelepasan termasuk rebat pasangan ${formatRinggit(rebate)}, yang diperoleh melalui alimoni apabila pendapatan bercukai ${formatRinggit(threshold)} atau kurang. PCB tidak mengambil kira rebat ini, jadi ia boleh dikembalikan semasa anda mengisi borang cukai.`,
	mayOweOtherPay:
		"Cukai tambahan masih boleh dikenakan semasa anda mengisi borang cukai, atas sebab yang Petawang tidak tahu, seperti bonus, sewa yang diterima, atau PCB yang dipotong terlalu rendah.",
	mayOwe:
		"Cukai tambahan masih boleh dikenakan semasa anda mengisi borang cukai, atas sebab yang Petawang tidak tahu, seperti bonus, elaun, sewa yang diterima, atau PCB yang dipotong terlalu rendah.",
	takeHome:
		"Gaji bersih di halaman Gaji tidak berubah. Angka itu ialah purata sebulan: dengan kaedah bulan demi bulan LHDN, PCB dalam slip gaji anda, dan gaji bersihnya, boleh berbeza dari bulan ke bulan.",
	rules: (year) =>
		`Menggunakan peraturan tahun ${year}, daripada gaji yang anda simpan.`,
	rulesFromLink: (year) =>
		`Menggunakan peraturan tahun ${year}, daripada gaji dalam pautan.`,
	noSalary: {
		title: "Masukkan gaji untuk melihat cukainya",
		line: "Pelepasan anda dan hadnya disenaraikan di bawah. Cukai dan anggaran bayaran balik memerlukan gaji anda.",
		button: "Masukkan gaji",
	},
};

export const TP1: Words<typeof en.TP1> = {
	question:
		"Adakah anda menyerahkan Borang TP1 kepada majikan untuk pelepasan ini?",
	yes: "Ya",
	no: "Tidak",
	notSure: "Tidak pasti",
	what: "Borang TP1 ialah borang yang diserahkan kepada majikan supaya PCB bulanan mengambil kira pelepasan seperti insurans, kos perubatan atau asuhan anak.",
	notSureNote:
		"Dikira sebagai Tidak. Bahagian gaji majikan anda boleh memberitahunya.",
	donations:
		"Derma tidak boleh dimasukkan dalam Borang TP1, jadi ia hanya dikira semasa anda mengisi borang cukai.",
};

export const ZAKAT: Words<typeof en.ZAKAT> = {
	heading: "Zakat",
	intro: "Zakat ditolak terus daripada cukai, sebagai rebat.",
	total: (year) => `Zakat pada tahun ${year}`,
	payroll: "Melalui majikan",
	payrollNote:
		"PCB anda sudah berkurang sebanyak itu, jadi ia tidak menambah bayaran balik.",
	self: "Dibayar sendiri",
	selfNote:
		"Ditolak daripada cukai semasa anda mengisi borang cukai, tetapi tidak melebihi cukai setahun.",
	unanswered: (zakat) =>
		`${formatRinggit(zakat)}, tidak dikira sehingga anda memilih cara ia dibayar`,
	overTax: "Zakat anda melebihi cukai setahun. Lebihannya tidak dipulangkan.",
	late: "Jika anda memaklumkannya kepada majikan pada akhir tahun, bayaran balik anda mungkin lebih tinggi.",
};

export const ZAKAT_ONCE: Words<typeof en.ZAKAT_ONCE> = {
	name: "Zakat yang dibayar sekali",
	hint: "Seperti zakat fitrah, wang simpanan atau pengeluaran KWSP",
	regular: {
		start: "Bayar zakat ini setiap bulan atau setiap tahun?",
		link: "Tambah di halaman Komitmen.",
	},
	kinds: {
		epfWithdrawal: "Zakat pengeluaran KWSP",
		arrears: "Qadha zakat",
		asnb: "Zakat ASNB Kelas B",
	},
	asnbHint:
		"Ikut tahun pada resit. Zakat ASB bagi tahun 2026 ditolak pada 1 Januari 2027, jadi ia dikira pada tahun 2027.",
	kwsp: "KWSP memberikan resit bagi zakat yang ditolak daripada dividen Simpanan Shariah anda, tetapi kami tidak menemui kenyataan rasmi bahawa ia mengurangkan cukai, jadi ia tidak dikira di sini.",
	tabungHaji:
		"Tabung Haji membayar zakat sebelum mengagihkan keuntungan. Kami tidak menemui kenyataan rasmi bahawa anda boleh menuntutnya, jadi ia tidak dikira di sini.",
	addedUnder: (year) => `Ditambah di bawah "Dibayar pada tahun ${year}"`,
};

export const WORKING: Words<typeof en.WORKING> = {
	title: "Cara ia dikira",
	salary: (gross) => `Gaji setahun (${formatRinggit(gross)} × 12)`,
	taxedPay: (pay) => `Gaji bercukai setahun (${formatRinggit(pay)} × 12)`,
	donations: "Tolak derma",
	totalIncome: "Jumlah pendapatan",
	reliefs: "Tolak pelepasan cukai",
	chargeable: "Pendapatan bercukai",
	tax: (year) => `Cukai mengikut kadar tahun ${year}`,
	rebates: (parts) =>
		parts.personal === null
			? parts.zakat
				? "Tolak rebat (zakat)"
				: "Tolak rebat"
			: parts.personal === "self"
				? parts.zakat
					? "Tolak rebat (RM400 dan zakat)"
					: "Tolak rebat (RM400)"
				: parts.zakat
					? "Tolak rebat (RM800 dan zakat)"
					: "Tolak rebat (RM800)",
	taxAfter: "Cukai selepas pelepasan",
	pcb: "PCB setahun",
	refund: "Anggaran bayaran balik",
	salaryOnly: "Gaji sahaja: tanpa bonus, elaun atau wang lain yang diterima.",
	payOnly:
		"Gaji, elaun dan bayaran tambahan sahaja: tanpa bonus atau wang lain yang diterima.",
};

export const COUNTED: Words<typeof en.COUNTED> = {
	line: (total) => `${formatRinggit(total)} sudah dikira daripada Gaji`,
	open: "Lihat apa yang termasuk",
	self: "Diri sendiri",
	spouse: "Pasangan yang tiada pendapatan",
	children: (count, perChild) =>
		count === 1
			? "1 anak bawah 18 tahun"
			: `${count} anak bawah 18 tahun, ${formatRinggit(perChild)} setiap seorang`,
	epf: "KWSP",
	socsoEis: "PERKESO dan SIP",
	usedOf: (used, cap) =>
		`${formatRinggit(used)} daripada ${formatRinggit(cap)}`,
	lindung: "LINDUNG 24 Jam",
	lindungNote:
		"Bahagian LINDUNG 24 Jam dalam PERKESO ada had sendiri mulai tahun 2027. Di sini, ia dikira seperti PERKESO dan SIP.",
	socsoEisNote:
		"Caruman PERKESO dan SIP anda bagi setahun, tanpa LINDUNG 24 Jam. Kebanyakan majikan tidak memasukkan pelepasan ini dalam PCB, jadi ia dikira di sini kecuali anda menyerahkan Borang TP1.",
	inPcb:
		"Diri sendiri, pasangan, anak dan KWSP sudah diambil kira dalam PCB di halaman Gaji.",
	edit: "Ubah di halaman Gaji",
};

export const ENTRIES: Words<typeof en.ENTRIES> = {
	heading: (year) => `Dibayar pada tahun ${year}`,
	empty: (year) =>
		`Belum ada apa-⁠apa. Tambah bayaran pada tahun ${year} untuk rawatan perubatan, kursus, buku dan gajet, derma dan lain-⁠lain.`,
	add: "Tambah pelepasan",
	edit: (name) => `Edit ${name}`,
	full: (max) =>
		`Anda sudah menambah ${max} catatan, had maksimum senarai ini. Buang satu untuk menambah yang lain.`,
	saved: "Disimpan pada peranti ini.",
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi apa yang anda tambah di sini kekal selagi tab ini dibuka sahaja.",
	notThisYear: (year) => `Bukan pelepasan bagi tahun ${year}`,
	notThisYearNote: (year) =>
		`Disimpan, tetapi tidak dikira bagi tahun ${year}.`,
	// Draf (#439).
	fromWhatYouOwn:
		"Disimpan, tetapi tidak dikira: angka dalam Harta anda dikira bagi pelepasan ini.",
};

export const SHEET: Words<typeof en.SHEET> = {
	title: "Tambah pelepasan",
	question: "Apa yang anda bayar?",
	other: "Pelepasan lain",
	back: "Kembali ke senarai pelepasan",
	amount: (year) => `Dibayar pada tahun ${year}`,
	name: "Nama (pilihan)",
	nameHint: `Untuk rujukan anda sahaja, contohnya "Klinik gigi". Sehingga ${NAME_MAX} aksara.`,
	limit: (cap) => `Had ${ringgit(cap)} setahun`,
	fixed: (amount) => `Jumlah tetap ${ringgit(amount)} setahun`,
	spouseNotApplied:
		"Pelepasan pasangan tidak terpakai bagi status yang disimpan dalam Gaji, jadi jawapan ya di sini tidak dikira.",
	spouseFromSalary: (used, cap) =>
		used >= cap
			? `Pelepasan pasangan anda daripada Gaji sudah menggunakan keseluruhan ${ringgit(cap)}, jadi alimoni tidak menambah pelepasan anda.`
			: `Pelepasan pasangan anda daripada Gaji sudah menggunakan ${formatRinggit(used)} daripada ${ringgit(cap)}.`,
	epfLimit: (cap, overflowCap) =>
		`Berkongsi ${ringgit(cap)} dengan KWSP anda, kemudian ${ringgit(overflowCap)} dengan insurans hayat`,
	epfNoSalary:
		"Dikira seolah-⁠olah tiada KWSP daripada gaji. Simpan gaji anda untuk melihat pembahagian penuh.",
	epfFromSalary: (used, cap) =>
		`Caruman KWSP anda daripada Gaji sudah menggunakan ${formatRinggit(used)} daripada ${ringgit(cap)}.`,
	kind: "Jenis apa?",
	subLimit: (kind, cap) =>
		`Dalam had itu, ${inSentence(kind)} sehingga ${ringgit(cap)}`,
	donationLimit: (salaryYear, cap) =>
		`10% daripada ${formatRinggit(salaryYear)} ialah ${formatRinggit(cap)}`,
	fromCommitments: (name) =>
		`${name} anda daripada Komitmen sudah dikira di sini.`,
	// Draf (#439).
	fromWhatYouOwn:
		"Angka dalam Harta anda sudah dikira bagi pelepasan ini. Entri di sini disimpan, tetapi tidak dikira.",
	donationNoSalary: "Had 10% dikira setelah gaji anda disimpan.",
	save: "Simpan",
	saveChanges: "Simpan perubahan",
	cancel: "Batal",
	remove: "Buang catatan ini",
	removeConfirm: (name) => `Buang ${name}?`,
	removeYes: "Buang",
	removeKeep: "Kekalkan",
	errors: {
		empty: "Sila masukkan jumlahnya",
		zero: `Sila masukkan jumlah melebihi ${formatRinggit(0)}`,
		"too-large": `Sila masukkan jumlah sehingga ${formatRinggit(AMOUNT_MAX)}`,
		kind: "Sila pilih jenisnya",
	},
};

export const FROM_COMMITMENTS: Words<typeof en.FROM_COMMITMENTS> = {
	heading: "Daripada Komitmen",
	toCheck: (n) => `${n} baris untuk disemak`,
	checked: "Sudah disemak",
	unanswered: "Tidak dikira sehingga anda memilih.",
	// Draf (#529).
	columns: { line: "Baris", year: (year) => `Pada tahun ${year}` },
	countsAs: "Dikira sebagai",
	worked: (amount, apart) =>
		apart === 12
			? `${formatRinggit(amount)} setahun`
			: `${formatRinggit(amount)} ${often(apart)} × ${12 / apart}`,
	change: (year) => `Tukar angka bagi tahun ${year}`,
	changeField: (year) => `Dibayar pada tahun ${year}`,
	changeDone: (amount, apart) =>
		`Ditukar di sini. Komitmen masih menunjukkan ${formatRinggit(amount)} ${often(apart)}.`,
	changeDoneSalary: (amount, year, apart) =>
		`Ditukar di sini. Berdasarkan gaji anda, jumlahnya ${formatRinggit(amount)} ${often(apart)} pada tahun ${year}.`,
	zero: (year) =>
		`Masukkan ${formatRinggit(0, { whole: true })} jika anda tidak membayarnya pada tahun ${year}.`,
	reset: "Guna angka Komitmen",
	today: (year) =>
		`Ini komitmen anda hari ini. Jika tahun ${year} berbeza, tukar angka bagi tahun ${year}.`,
	noRelief:
		"Pinjaman kereta, peribadi dan pendidikan, kad kredit, beli sekarang bayar kemudian, pinjaman lain, sewa, cukai jalan dan caj hartanah tidak mempunyai pelepasan cukai.",
	zakat: "Zakat dikira sekali, sebagai rebat, dalam kad Zakat.",
	fromLink:
		"Jawapan di sini kekal bersama butiran pautan sehingga anda menyimpannya.",
	empty: "Belum ada apa-\u2060apa disimpan dalam Komitmen.",
	emptyLink: "Masukkan komitmen",
	notThisYear: (year) => `Bukan pelepasan bagi tahun ${year}`,
	answers: {
		insurance: {
			life: "Insurans hayat atau takaful keluarga",
			medical: "Insurans perubatan atau pendidikan",
		},
		childcare: {
			yes: "Asuhan anak di TASKA, TADIKA atau pusat jagaan berdaftar",
		},
		family: {
			parents:
				"Rawatan perubatan, keperluan khas atau penjaga untuk ibu bapa atau datuk nenek",
		},
		subscriptions: {
			sports: "Sukan: yuran gimnasium atau latihan",
			lifestyle:
				"Buku, gajet dan internet: internet atas nama anda, buku, majalah atau akhbar",
		},
		utilities: { internet: "Internet atas nama anda sendiri" },
	},
	none: {
		insurance:
			"Tidak dikira: kenderaan, rumah, perjalanan atau lain-\u2060lain",
		childcare:
			"Tidak dikira: yuran sekolah, pengasuh atau pusat yang tidak berdaftar",
		family: "Tidak dikira: wang sara hidup",
		plain: "Tidak dikira",
	},
	rider:
		"Polisi hayat dengan rider perubatan: premium rider dikira sebagai insurans perubatan. Penyata tahunan syarikat insurans menunjukkan pecahannya.",
	donation: (relief, choice) => `${relief}: ${choice}`,
	house: {
		yes: (from) =>
			`Faedah pinjaman rumah pertama: rumah pertama saya, yang saya diami dan tidak disewakan, dengan perjanjian jual beli ditandatangani pada atau selepas ${from}`,
		who: "Untuk warganegara Malaysia, bagi satu rumah sahaja.",
		before: (from) =>
			`Pinjaman rumah yang perjanjiannya ditandatangani sebelum ${from} tidak mempunyai pelepasan.`,
		priceQuestion: "Harga dalam perjanjian jual beli",
		price: {
			low: (cap) => `Sehingga ${ringgit(50_000_000)}: had ${ringgit(cap)}`,
			mid: (cap) =>
				`${ringgit(50_000_100)} hingga ${ringgit(75_000_000)}: had ${ringgit(cap)}`,
			high: `Melebihi ${formatRinggit(75_000_000, { whole: true })}: tiada pelepasan`,
		},
		interestField: (year) => `Faedah yang dibayar pada tahun ${year}`,
		interestHint:
			"Daripada penyata tahunan bank anda. Hanya faedah yang dikira, bukan seluruh ansuran.",
		// Draf (#436).
		interestNegative: `Sila masukkan jumlah melebihi ${formatRinggit(0)}, atau biarkan kosong.`,
		islamic:
			"Bagi pembiayaan perumahan Islam, keuntungan yang dibayar dikira dengan cara yang sama.",
		estimate: (interest, year) =>
			`Anggaran: faedah lebih kurang ${formatRinggit(interest)} pada tahun ${year}, daripada baki terhutang, ansuran dan baki bulan dalam Komitmen. Penyata tahunan bank anda menunjukkan angka sebenar.`,
		needed:
			"Untuk mengira pelepasan ini, masukkan faedah daripada penyata tahunan bank anda, atau tambah baki terhutang dan baki bulan dalam Komitmen.",
		// Draft (#437).
		noEstimate: (monthly, months, owed) =>
			`Tiada anggaran: ${formatRinggit(monthly)} sebulan selama ${months} bulan berjumlah ${formatRinggit(monthly * months)}, tidak melebihi baki ${formatRinggit(owed)} yang terhutang dalam Komitmen, jadi faedah tidak dapat dikira daripada angka ini. Masukkan faedah daripada penyata tahunan bank anda.`,
		checkLink: "Semak butiran pinjaman dalam Komitmen",
		neededEarlier: (year, thisYear) =>
			`Untuk mengira pelepasan ini bagi tahun ${year}, masukkan faedah daripada penyata bank anda bagi tahun ${year}. Anggaran hanya dibuat bagi tahun ${thisYear}, daripada komitmen anda hari ini.`,
		// Draf (#529).
		noFigure: "Tiada angka faedah",
		figureEstimate: (amount) => `Anggaran ${formatRinggit(amount)}`,
		shared:
			"Bagi pinjaman bersama, had dibahagi antara peminjam mengikut bahagian faedah yang dibayar oleh setiap orang.",
		link: "Tambah butiran pinjaman dalam Komitmen",
	},
};

// Draf (#439).
export const FROM_WHAT_YOU_OWN: Words<typeof en.FROM_WHAT_YOU_OWN> = {
	heading: "Daripada Harta anda",
	names: {
		sspn: "SSPN",
		prs: "PRS",
		epfVoluntary: "Caruman sukarela KWSP",
	},
	yearFigure: (amount, year) => `${formatRinggit(amount)} pada tahun ${year}`,
	sspnNet: (paidIn, takenOut) =>
		`${formatRinggit(paidIn)} dibayar, tolak ${formatRinggit(takenOut)} yang dikeluarkan`,
	ownChild: "Untuk anak anda sendiri?",
	yes: "Ya",
	no: "Tidak",
	unanswered: "Tidak dikira sehingga anda memilih.",
	notOwnChild:
		"Tidak dikira: pelepasan SSPN hanya untuk simpanan bagi anak anda sendiri.",
	withdrawnToZero:
		"Tidak dikira: pengeluaran menjadikannya RM\u00a00. Pengeluaran untuk pengajian tinggi anak tidak mengurangkan pelepasan, jadi amaun SSPN yang anda isi di halaman ini dikira.",
	change: { start: "Ubah", end: "di halaman Harta anda" },
};

export const LIMITS: Words<typeof en.LIMITS> = {
	title: "Had yang digunakan",
	epfRow: "KWSP (gaji dan sukarela)",
	row: (used, cap) => `${formatRinggit(used)} daripada ${formatRinggit(cap)}`,
	reached: "Had dicapai",
	subReached: (kind, cap) => `${kind}: had ${formatRinggit(cap)} dicapai`,
	over: (over) => `${formatRinggit(over)} yang melebihi had tidak dikira`,
	shared: (cap) =>
		`KWSP dan insurans hayat berkongsi ${formatRinggit(cap)} kesemuanya`,
	fromSalary: (used, cap) =>
		`Caruman KWSP anda daripada Gaji sudah menggunakan ${formatRinggit(used)} daripada ${formatRinggit(cap)}.`,
	spouseFromSalary: (used, cap) =>
		`Pelepasan pasangan anda daripada Gaji sudah menggunakan ${formatRinggit(used)} daripada ${formatRinggit(cap)}.`,
	notApplied:
		"Tidak dikira: pelepasan pasangan tidak terpakai bagi status yang disimpan dalam Gaji.",
	here: (name, amount) => `Ditambah di sini: ${name}, ${formatRinggit(amount)}`,
	commitments: (name, amount) =>
		`Daripada Komitmen: ${name}, ${formatRinggit(amount)}`,
	commitmentsEstimate: (name, amount) =>
		`Daripada Komitmen: ${name}, anggaran ${formatRinggit(amount)}`,
	// Draf (#439).
	whatYouOwn: (name, amount) =>
		`Daripada Harta anda: ${name}, ${formatRinggit(amount)}`,
	spilled: (amount) =>
		`Daripada caruman sukarela KWSP, melebihi had pelepasan KWSP: ${formatRinggit(amount)}`,
	empty:
		"Belum ada apa-⁠apa. Setiap pelepasan dipaparkan di sini bersama hadnya setelah anda menambahnya.",
	donations: (used, cap) =>
		`Derma kepada badan yang diluluskan: ${formatRinggit(used)} daripada ${formatRinggit(cap)} (10% daripada gaji bercukai setahun)`,
	donationsNoSalary: (amount) =>
		`Derma kepada badan yang diluluskan: ${formatRinggit(amount)}`,
	donationsGov: (amount) =>
		`Derma kepada kerajaan atau pihak berkuasa tempatan: ${formatRinggit(amount)}, tiada had`,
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
		act890:
			"Akta Kewangan 2026 (Akta 890), yang mengubah pelepasan dan kadar cukai bagi tahun 2027 (dalam bahasa Inggeris)",
		pcb2027:
			"LHDN, Spesifikasi PCB bagi tahun 2027, termasuk pelepasan dalam Borang TP1",
	},
	ppz: "PPZ, Zakat pendapatan dan nisab tahunan",
	formBe: "LHDN, Nota Penerangan Borang BE 2025: zakat dan fitrah",
	asnb: "ASNB, Zakat Khultah (Kelas B)",
	checked: (iso) => `Disemak ${formatDate(iso, "ms")}.`,
};

// --- Setiap pelepasan: nama, petunjuk dan jenisnya (#325), daripada salinan §8.

const ringgit = (sen: Sen) => formatRinggit(sen, { whole: true });

/** A kind's name inside a sentence, as the English has it: "Pergigian" reads "pergigian". */
const inSentence = (name: string) =>
	/^\p{Lu}\p{Ll}/u.test(name)
		? name.charAt(0).toLowerCase() + name.slice(1)
		: name;

export const RELIEFS: Words<typeof en.RELIEFS> = {
	medical: {
		name: "Rawatan perubatan",
		hint: "Untuk anda, pasangan atau anak: penyakit serius, rawatan kesuburan, vaksinasi, pergigian, pemeriksaan dan kesihatan mental, serta masalah pembelajaran anak.",
	},
	healthCosts: {
		name: "Kos kesihatan dan perubatan",
		hint: "Untuk anda, pasangan atau anak: penyakit serius, rawatan kesuburan, vaksinasi, pergigian, pemeriksaan dan kesihatan mental, masalah pembelajaran anak, penjagaan selepas bersalin, serta peralatan penyusuan susu ibu.",
	},
	parentsMedical: {
		name: "Penjagaan ibu bapa dan datuk nenek",
		hint: "Rawatan perubatan, keperluan khas dan kos penjaga. Wang sara hidup mereka tidak dikira.",
	},
	educationSelf: {
		name: "Yuran pengajian sendiri",
		hint: "Yuran pengajian anda sendiri di institusi atau badan yang diiktiraf.",
	},
	educationWithClasses: {
		name: "Yuran kursus dan kelas",
		hint: "Pengajian anda sendiri di institusi yang diiktiraf, kursus kemahiran dan kelas di luar bidang kerja untuk anda atau pasangan, serta kelas STEM, seni, bahasa atau agama untuk anak.",
	},
	lifestyle: {
		name: "Buku, gajet dan internet",
		hint: "Buku, majalah dan akhbar, komputer, telefon pintar atau tablet untuk kegunaan sendiri, internet atas nama anda, dan kursus peningkatan diri. Untuk anda, pasangan atau anak.",
	},
	lifestyleWithPets: {
		name: "Buku, gajet, internet dan haiwan peliharaan",
		hint: "Buku, majalah dan akhbar, komputer, telefon pintar atau tablet untuk kegunaan sendiri, internet atas nama anda, langganan aplikasi AI, serta kos mengambil haiwan peliharaan daripada pusat perlindungan, vaksinasi dan pemandulannya. Untuk anda, pasangan atau anak.",
	},
	sports: {
		name: "Sukan",
		hint: "Peralatan, sewa kemudahan, yuran pertandingan, dan yuran gimnasium atau latihan. Untuk anda, pasangan, anak atau ibu bapa.",
	},
	sportsWithShoes: {
		name: "Sukan",
		hint: "Peralatan, kasut sukan, sewa kemudahan, yuran pertandingan, dan yuran gimnasium atau latihan. Untuk anda, pasangan, anak atau ibu bapa.",
	},
	childcareTaskaTadika: {
		name: "Asuhan anak",
		hint: "Yuran di TASKA atau TADIKA berdaftar bagi anak berumur 6 tahun dan ke bawah.",
	},
	childcareWithCareCentres: {
		name: "Asuhan anak",
		hint: "Yuran di TASKA atau TADIKA berdaftar bagi anak berumur 6 tahun dan ke bawah, atau di pusat jagaan berdaftar bagi anak berumur 12 tahun dan ke bawah.",
	},
	lifeInsuranceSelfSpouse: {
		name: "Insurans hayat atau takaful keluarga",
		hint: "Premium untuk anda atau pasangan, bagi polisi yang tiada dalam Komitmen.",
	},
	lifeInsuranceWithChild: {
		name: "Insurans hayat atau takaful keluarga",
		hint: "Premium untuk anda, pasangan atau anak, bagi polisi yang tiada dalam Komitmen.",
	},
	educationMedicalInsurance: {
		name: "Insurans perubatan atau pendidikan",
		hint: "Premium untuk anda, pasangan atau anak, bagi polisi yang tiada dalam Komitmen. Bagi rider perubatan, hanya premium rider yang dikira.",
	},
	sspn: {
		name: "Simpanan SSPN",
		hint: "Simpanan pada tahun itu tolak pengeluaran, untuk anak anda sendiri. Pengeluaran untuk pengajian tinggi anak tidak mengurangkannya.",
		note: "Hadnya sama walau berapa ramai anak. Pasangan suami isteri yang ditaksir berasingan: hanya seorang boleh menuntutnya.",
	},
	prsDeferredAnnuity: {
		name: "Skim Persaraan Swasta (PRS)",
		hint: "Caruman kepada PRS, dan premium anuiti tertangguh.",
	},
	voluntaryEpf: {
		name: "Caruman sukarela KWSP",
		hint: (f) =>
			`Berkongsi had ${ringgit(f.cap)} pelepasan KWSP dengan caruman KWSP daripada gaji anda. Selebihnya boleh menggunakan had ${ringgit(f.overflowCap)} insurans hayat.`,
	},
	donations: {
		name: "Derma",
		hint: "Wang yang diberi kepada badan yang diluluskan LHDN, atau kepada kerajaan. Hanya dikira semasa anda mengisi borang cukai.",
		note: "Wang yang diberi kepada individu, atau kepada tabung yang tidak diluluskan LHDN, tidak dikira. Simpan resit rasmi.",
	},
	disabledSelf: {
		name: "Anda orang kurang upaya (OKU) berdaftar",
		hint: "Berdaftar dengan Jabatan Kebajikan Masyarakat (JKM). Tambahan kepada pelepasan untuk diri sendiri.",
		answer: "Ya, saya berdaftar",
	},
	disabledSpouse: {
		name: "Pasangan anda orang kurang upaya (OKU) berdaftar",
		hint: "Hanya jika pelepasan pasangan dibenarkan: pasangan tiada pendapatan, atau anda ditaksir bersama.",
		answer: "Ya, berdaftar",
	},
	supportingEquipment: {
		name: "Peralatan sokongan untuk ahli keluarga OKU",
		hint: "Peralatan sokongan asas untuk anda, pasangan, anak atau ibu bapa yang kurang upaya.",
	},
	breastfeeding: {
		name: "Peralatan penyusuan susu ibu",
		hint: "Untuk ibu yang bekerja dengan anak berumur 2 tahun dan ke bawah. Tidak boleh dituntut pada tahun selepas tuntutan sebelumnya.",
	},
	evCompost: {
		name: "Pengecas EV atau mesin kompos",
		hint: "Membeli, memasang, menyewa atau melanggan kemudahan pengecasan EV di rumah, atau membeli mesin kompos sisa makanan isi rumah.",
		note: "Mesin kompos boleh dituntut pada satu tahun sahaja sepanjang tempoh pelepasan ini.",
	},
	evCompostGrinderCctv: {
		name: "Pengecas EV, mesin kompos, pengisar sisa makanan atau CCTV rumah",
		hint: "Membeli, memasang, menyewa atau melanggan kemudahan pengecasan EV di rumah, atau membeli mesin kompos atau pengisar sisa makanan isi rumah, atau CCTV rumah.",
		note: "Mesin kompos, pengisar atau CCTV boleh dituntut pada satu tahun sahaja sepanjang tempoh pelepasan ini.",
	},
	tourismAdmission: {
		name: "Tarikan pelancongan dan acara kebudayaan",
		hint: (f) =>
			`Bayaran masuk ke tarikan pelancongan, dan tiket acara kebudayaan atau kesenian. Bagi tahun ${f.year} sahaja.`,
	},
	alimony: {
		name: "Alimoni kepada bekas isteri",
		hint: (f) => `Berkongsi had ${ringgit(f.cap)} dengan pelepasan pasangan.`,
	},
	firstHomeLoanInterest: {
		name: "Faedah pinjaman rumah pertama",
		hint: "Daripada penyata tahunan bank anda. Hanya faedah yang dikira, bukan seluruh ansuran.",
	},
};

export const KINDS: Words<typeof en.KINDS> = {
	seriousDisease: { name: "Penyakit serius", short: "Penyakit serius" },
	fertility: {
		name: "Rawatan kesuburan, bagi pasangan berkahwin",
		short: "Rawatan kesuburan",
	},
	vaccination: {
		name: (cap) => `Vaksinasi, sehingga ${ringgit(cap)}`,
		short: "Vaksinasi",
	},
	dental: {
		name: (cap) =>
			`Pemeriksaan dan rawatan pergigian, sehingga ${ringgit(cap)}`,
		short: "Pergigian",
	},
	checkupMentalHealthTests: {
		name: (cap) =>
			`Pemeriksaan penuh, kesihatan mental, ujian pengesanan penyakit dan kit ujian kendiri, sehingga ${ringgit(cap)}`,
		short: "Pemeriksaan dan ujian",
	},
	learningDisabilityChild: {
		name: (cap) =>
			`Masalah pembelajaran anak berumur 18 tahun dan ke bawah: diagnosis, intervensi awal atau terapi, sehingga ${ringgit(cap)}`,
		short: "Masalah pembelajaran anak",
	},
	postnatalCare: {
		name: (cap) =>
			`Penjagaan selepas bersalin, di pusat jagaan atau oleh penjaga berdaftar, sehingga ${ringgit(cap)}`,
		short: "Penjagaan selepas bersalin",
	},
	breastfeedingEquipment: {
		name: (cap) =>
			`Peralatan penyusuan susu ibu, bagi anak berumur 2 tahun dan ke bawah, sehingga ${ringgit(cap)}`,
		short: "Peralatan penyusuan susu ibu",
	},
	parentsCare: {
		name: "Rawatan, keperluan khas atau penjaga",
		short: "Rawatan, keperluan khas atau penjaga",
	},
	parentsFullCheckupVaccination: {
		name: (cap) => `Pemeriksaan penuh atau vaksinasi, sehingga ${ringgit(cap)}`,
		short: "Pemeriksaan atau vaksinasi",
	},
	courseLawTechnical: {
		name: "Kursus hingga peringkat ijazah dalam bidang undang-\u2060undang, perakaunan, kewangan Islam, teknikal, vokasional, industri, sains atau teknologi",
		short: "Kursus hingga peringkat ijazah",
	},
	coursePostgraduate: {
		name: "Ijazah sarjana atau doktor falsafah, apa-\u2060apa bidang",
		short: "Ijazah sarjana atau doktor falsafah",
	},
	upskilling: {
		name: (cap) =>
			`Kursus peningkatan kemahiran yang diiktiraf oleh Jabatan Pembangunan Kemahiran, sehingga ${ringgit(cap)}`,
		short: "Kursus peningkatan kemahiran",
	},
	recognisedCourse: {
		name: "Sijil, diploma, ijazah, sarjana atau doktor falsafah anda sendiri, apa-\u2060apa bidang",
		short: "Kursus sendiri yang diiktiraf",
	},
	otherCourses: {
		name: (cap) =>
			`Kelas di luar bidang kerja untuk anda atau pasangan, atau kelas STEM, seni, bahasa atau agama untuk anak, sehingga ${ringgit(cap)}`,
		short: "Kelas di luar bidang kerja dan kelas anak",
	},
	sportsActivities: {
		name: "Peralatan, kemudahan, pertandingan, gimnasium atau latihan",
		short: "Peralatan, kemudahan, pertandingan, gimnasium atau latihan",
	},
	sportsShoes: {
		name: (cap) => `Kasut sukan, sehingga ${ringgit(cap)}`,
		short: "Kasut sukan",
	},
};

export const DONATION_CHOICES: Words<typeof en.DONATION_CHOICES> = {
	approvedBody: (percent) =>
		`Kepada badan yang diluluskan LHDN (sehingga ${percent}% daripada gaji bercukai setahun)`,
	government: "Kepada kerajaan atau pihak berkuasa tempatan (tiada had)",
};
