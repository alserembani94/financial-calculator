// Halaman Harta anda dalam bahasa Melayu (#307): setiap rentetan daripada
// docs/research/what-you-own-copy.md, ditulis daripada maksudnya (brand.md, suara Melayu). Yang
// bertanda draf ada dalam §17 salinan itu, untuk semakan pemilik.

import { formatBasisPoints, formatRinggit } from "#/design-system/lib/money";
import { ASNB_FIXED_PRICE, PIDM_LIMIT } from "#/guides/savings-sources";
import { SHOWN_TO } from "#/projection";
import type { Span } from "#/projection/data";
import { PROJECTION_MAX } from "#/projection/item";
import { CLASS_B_ZAKAT_BP } from "#/projection/schemes";
import { VARYING } from "#/salary/wording.ms";
import { NAME_MAX } from "#/site/device-list";
import {
	formatDate,
	formatMonth,
	formatMonthName,
	type Words,
} from "#/site/language";
import { EPF_ACCOUNT_MAX, VOLUNTARY_MAX, VOLUNTARY_YEAR_LIMIT } from "./epf";
import { FD_RATE_MAX, FD_RATE_MIN, ITEMS_MAX, VALUE_MAX } from "./index";
import { formatTenths } from "./measures";
import { FSR_2025_H2 } from "./sources";
import {
	DECIMALS_MAX,
	formatPrice,
	formatQuantity,
	formatShare,
	SHARE_DECIMALS_MAX,
} from "./units";
import type * as en from "./wording";

export const PAGE: Words<typeof en.PAGE> = {
	heading: "Harta anda",
	intro:
		"Apa yang anda ada dalam akaun, skim dan pelaburan, serta barang milik anda, berbanding hutang anda.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-⁠mana.",
	add: "Tambah harta",
	empty:
		"Mulakan dengan KWSP, kemudian tambah akaun bank atau apa-⁠apa lagi milik anda.",
	full: `Anda telah menambah ${ITEMS_MAX} item, had maksimum halaman ini. Buang satu untuk menambah yang lain.`,
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi apa yang anda tambah di sini kekal hanya selagi tab ini dibuka.",
	// Draf (§24, #315), seperti baris Komitmen (QA218-3).
	blockedLanguage:
		"Jika anda menukar bahasa, halaman ini dimuatkan semula dan apa yang anda tambah akan hilang.",
};

export const HERO: Words<typeof en.HERO> = {
	label: "Nilai bersih",
	ownOwe: (own, owe) =>
		`Harta anda ${formatRinggit(own)}, tolak hutang anda ${formatRinggit(owe)}`,
	withoutEpf: "Tanpa KWSP",
	negative: "Hutang anda lebih daripada harta yang anda senaraikan.",
	// Bahasa Melayu tidak menukar kata nama mengikut bilangan: satu ayat untuk 1 dan lebih.
	uncounted: (count) => `${count} pinjaman tanpa baki hutang tidak dikira.`,
	addOn: () => "Tambah di Komitmen",
	left: "Baki bulan ini selepas simpanan dan pelaburan",
};

export const ACCESS: Words<typeof en.ACCESS> = {
	now: {
		name: "Boleh guna sekarang",
		note: "Wang yang boleh dikeluarkan atau dijual dalam beberapa hari.",
	},
	set: {
		name: "Untuk tujuan tertentu atau kemudian",
		note: "Boleh digunakan untuk tujuan tertentu seperti perumahan atau pendidikan, atau selepas tempoh tertentu.",
	},
	locked: {
		name: "Terkunci hingga umur 55 atau 60",
		note: "Tidak boleh dikeluarkan sehingga umur 55 atau 60, kecuali dalam keadaan yang ditetapkan skim.",
	},
	things: {
		name: "Hartanah dan barang",
		note: "Bernilai harga jualannya, mengikut anggaran anda sendiri.",
	},
};

export const SPLIT: Words<typeof en.SPLIT> = {
	heading: "Mengikut bila boleh digunakan",
	percent: formatBasisPoints,
	bar: (own, groups, shares) =>
		`Daripada harta ${formatRinggit(own)}: boleh guna sekarang ${formatRinggit(groups.now)} (${formatBasisPoints(shares.now)}), untuk tujuan tertentu atau kemudian ${formatRinggit(groups.set)} (${formatBasisPoints(shares.set)}), terkunci hingga umur 55 atau 60 ${formatRinggit(groups.locked)} (${formatBasisPoints(shares.locked)}), hartanah dan barang ${formatRinggit(groups.things)} (${formatBasisPoints(shares.things)}).`,
};

export const OWE: Words<typeof en.OWE> = {
	heading: "Hutang anda",
	notGiven: "Baki hutang tidak dimasukkan",
	change: "Ubah di Komitmen",
	none: "Tiada hutang disenaraikan. Pinjaman dan kad yang anda tambah di Komitmen dipaparkan di sini.",
};

const FSR = `${FSR_2025_H2.title.ms}, ${FSR_2025_H2.issue.ms}`;

// Draf (§22) bertanda di bawah.
export const MEASURES: Words<typeof en.MEASURES> = {
	monthsLabel: "Komitmen yang boleh ditampung",
	months: (tenths) => `${formatTenths(tenths)} bulan`,
	monthsWorking: (available, commitments) =>
		`Boleh guna sekarang ${formatRinggit(available)} ÷ komitmen ${formatRinggit(commitments)} sebulan.`,
	// Draf (§22).
	noCommitments:
		"Tiada komitmen bagi bulan ini di Komitmen, oleh itu tiada bilangan bulan untuk ditunjukkan.",
	householdsHeading: "Berbanding isi rumah Malaysia secara keseluruhan",
	yours: "Anda",
	households: "Isi rumah",
	financial: "Aset kewangan berbanding hutang",
	liquid: "Aset kewangan mudah tunai berbanding hutang",
	// Draf (§22).
	times: (tenths) => `${formatTenths(tenths)} kali`,
	percent: (tenths) => `${formatTenths(tenths)}%`,
	// Draf (#438). Bahasa Melayu tidak menukar kata nama mengikut bilangan: satu ayat untuk 1 dan lebih.
	notShown: (count) =>
		`Tidak dipaparkan kerana baki hutang bagi ${count} pinjaman belum dimasukkan.`,
	householdsSource: `Isi rumah: Bank Negara Malaysia, ${FSR} (${formatDate(FSR_2025_H2.dated, "ms")}). Sebagai rujukan, bukan sasaran.`,
	// Draf (§22).
	householdsAsAt:
		"Angka isi rumah ialah kedudukan pada akhir 2025. Ini data awalan yang mungkin disemak semula oleh BNM.",
	// Draf (§22).
	sourceTitle: `${FSR}, Tambahan, Jadual A.1`,
	takeHome: "Gaji bersih",
	commitments: "Komitmen",
	saving: (share) =>
		share === null
			? "Simpanan dan pelaburan"
			: `Simpanan dan pelaburan (${formatBasisPoints(share)} daripada gaji bersih)`,
	left: "Baki selepas simpanan dan pelaburan",
	negative: "Komitmen dan simpanan anda melebihi gaji bersih.",
	noSalary:
		"Masukkan gaji untuk melihat komitmen dan simpanan anda berbanding gaji bersih.",
	noSalaryLink: "Masukkan gaji",
};

export const WORKING: Words<typeof en.WORKING> = {
	heading: "Cara ia dikira",
	values:
		"Setiap nilai ialah angka yang anda masukkan, pada tarikh angka itu. Petawang tidak menyelaraskannya kepada nilai hari ini dan tidak mencari harga semasa.",
	// Ayat kedua draf (#446, PM446-1).
	owe: "Hutang anda diambil daripada Komitmen: baki hutang setiap pinjaman dan kad. Bagi beli sekarang, bayar kemudian, ia ialah baki bayaran didarab dengan jumlah setiap bayaran.",
	epf: "KWSP dibahagikan mengikut akaun: Fleksibel boleh guna sekarang, Sejahtera untuk tujuan tertentu, Persaraan terkunci hingga umur 55.",
	// Draf (§22).
	epf55:
		"Mulai umur 55, Akaun 55 boleh guna sekarang dan Akaun Emas terkunci hingga umur 60.",
	prs: "PRS dibahagikan seperti yang ditetapkan skim: 70% terkunci hingga umur 55 dan 30% untuk tujuan tertentu.",
	// Draf (§22).
	months:
		"Komitmen yang boleh ditampung ialah jumlah boleh guna sekarang dibahagi dengan komitmen anda sebulan, seperti yang dijumlahkan di Komitmen. Angka ini hasil kiraan semata-\u2060mata.",
	// Draf (§22).
	financial:
		"Aset kewangan ialah semua yang anda senaraikan, termasuk KWSP, kecuali hartanah, kenderaan dan barang lain. Setiap nisbah ialah aset tersebut dibahagi dengan jumlah terhutang anda.",
	liquid:
		'"Mudah tunai", seperti yang dikira oleh Bank Negara Malaysia: deposit, unit amanah dan saham. Bukan KWSP.',
	// Draf (§22).
	liquidNotNow:
		'"Mudah tunai" tidak sama dengan "Boleh guna sekarang": deposit tetap dikira sebagai mudah tunai, manakala Tabung Haji, SSPN, PRS, emas dan pelaburan lain dikira sebagai aset kewangan tetapi bukan aset mudah tunai.',
	// Draf (§22).
	households:
		"Angka isi rumah ialah jumlah bagi semua isi rumah di Malaysia digabungkan, termasuk isi rumah yang tiada pinjaman. Angka ini bukan gambaran sebuah isi rumah biasa.",
	// Draf (§22).
	saving:
		"Simpanan dan pelaburan ialah hasil tambah semua jumlah bulanan yang anda masukkan bagi harta anda. Buat masa ini, hanya caruman sukarela KWSP yang mempunyai jumlah bulanan.",
	// Draf (§22).
	takeHome:
		"Gaji bersih dikira mengikut peraturan tahun ini, daripada gaji yang anda simpan di halaman Gaji. Komitmen ialah jumlah sebulan di Komitmen.",
	// Draf (§22): daripada gaji dalam pautan yang belum disimpan (#229).
	takeHomeFromLink:
		"Gaji bersih dikira mengikut peraturan tahun ini, daripada gaji dalam pautan yang anda buka. Komitmen ialah jumlah sebulan di Komitmen.",
	// Draf (§23, #314).
	shares:
		'Hartanah atau kenderaan yang anda miliki bersama orang lain dikira mengikut bahagian anda sahaja. "Milik anda selepas pinjaman" ialah nilai bahagian anda tolak baki pinjaman yang dipautkan kepada harta itu. Nilai bersih hanya mengira pinjaman itu sekali, di bawah "Hutang anda".',
	// Draf (§22).
	rounding:
		"Bulan dan nisbah dibundarkan kepada satu tempat perpuluhan, dengan 0.05 dibundarkan ke atas. Peratusan simpanan daripada gaji bersih dibundarkan kepada dua tempat perpuluhan.",
};

export const KINDS: Words<typeof en.KINDS> = {
	bank: { name: "Akaun bank", line: "Akaun simpanan atau semasa" },
	fd: { name: "Deposit tetap", line: "Wang disimpan untuk tempoh tetap" },
	epf: { name: "KWSP", line: "Persaraan, Sejahtera dan Fleksibel" },
	asnb: { name: "Unit amanah ASNB", line: "ASB, ASM dan dana ASNB lain" },
	th: { name: "Tabung Haji", line: "Simpanan dengan Lembaga Tabung Haji" },
	sspn: { name: "SSPN", line: "Simpanan pendidikan dengan PTPTN" },
	prs: { name: "PRS", line: "Skim Persaraan Swasta" },
	unittrust: { name: "Unit amanah", line: "Dana unit amanah lain" },
	shares: {
		name: "Saham, ETF atau REIT",
		line: "Di Bursa Malaysia atau luar negara",
	},
	gold: { name: "Emas", line: "Jongkong, syiling atau akaun emas" },
	otherinvest: {
		name: "Pelaburan lain",
		line: "Apa-⁠apa yang tiada di atas",
	},
	property: { name: "Hartanah", line: "Rumah, pangsapuri atau tanah" },
	vehicle: { name: "Kenderaan", line: "Kereta atau motosikal" },
	other: {
		name: "Barang lain milik anda",
		line: "Barang kemas, wang dipinjamkan dan lain-⁠lain",
	},
};

export const itemName: Words<typeof en.itemName> = (kind, name) =>
	name || KINDS[kind].name;

export const GROUPS: Words<typeof en.GROUPS> = {
	money: "Wang dan skim",
	investments: "Pelaburan",
	things: "Barang",
};

export const LIST: Words<typeof en.LIST> = {
	heading: "Harta anda",
	edit: "Ubah",
	// Draf (§17).
	editLabel: (name, value) => `Ubah ${name}, ${formatRinggit(value)}`,
	// Draf (#521).
	columns: {
		item: "Item",
		asAt: "Pada",
		now: "Kini",
		at: (age) => `Pada umur ${age}, dalam nilai wang hari ini`,
		afterLoan: "Milik anda selepas pinjaman",
	},
	month: (month) => formatMonth(month, "ms"),
	// Draf (#525).
	noLoan: "Tiada pinjaman untuk ditolak",
	loanUnread: "Pinjaman tidak dapat dibaca di sini",
	owedNotGiven: "Baki pinjaman belum dimasukkan",
	owed: (owed) => `(baki hutang ${formatRinggit(owed)})`,
	stale: (month) =>
		`Kemas kini terakhir ${formatMonth(month, "ms")}. Elok disemak.`,
	// Draf (§24, #315).
	rate: (bp) => `${formatBasisPoints(bp)} setahun`,
	// Draf (§24, #315).
	matures: (month) => `Akan matang pada ${formatMonth(month, "ms")}`,
	// Pakar bahasa Melayu (#315): "Telah" ditambah, berbeza dengan "Akan matang" (§5).
	matured: (month) =>
		`Telah matang pada ${formatMonth(month, "ms")}; dianggap diperbaharui pada kadar yang sama`,
	// Draf (§24, #315).
	paidIn: (year, amount) =>
		`Jumlah dibayar bagi tahun ${year} setakat ini: ${formatRinggit(amount)}`,
	// Draf (§24, #315).
	takenOut: (year, amount) =>
		`Jumlah dikeluarkan bagi tahun ${year} setakat ini: ${formatRinggit(amount)}`,
	// Draf (§24, #315).
	paidInEpf: (year, amount) =>
		`Caruman sukarela bagi tahun ${year} setakat ini: ${formatRinggit(amount)}`,
	// Pakar bahasa Melayu (#315): "masukkan", kerana "tambah jumlah" boleh bermaksud menambah jumlah itu (§14).
	newYear: (year) =>
		`Tahun baharu: masukkan jumlah yang anda bayar bagi tahun ${year}.`,
	// "unit" tidak berubah bagi satu unit.
	units: (units, price) =>
		`${formatQuantity(units)} unit pada harga ${formatPrice(price)}`,
	grams: (grams, price) =>
		`${formatQuantity(grams)} g pada harga ${formatPrice(price)} segram`,
	epfAccounts: (persaraan, sejahtera, fleksibel) =>
		`Persaraan ${formatRinggit(persaraan)} · Sejahtera ${formatRinggit(sejahtera)} · Fleksibel ${formatRinggit(fleksibel)}`,
	// Draf (§19).
	epfAccounts55: (akaun55, emas) =>
		`Akaun 55 ${formatRinggit(akaun55)} · Akaun Emas ${formatRinggit(emas)}`,
	notEntered: "Belum dimasukkan",
	// Draf (§19).
	editNotEntered: (name) => `Ubah ${name}, belum dimasukkan`,
	// Draf (§19).
	voluntary: (amount, route) =>
		`Menambah ${formatRinggit(amount)} sebulan melalui ${route === "topup" ? "i\u2060-\u2060Topup" : "i\u2060-\u2060Simpan"}`,
	// Draf (§19).
	invest: (value, month) =>
		`Unit i\u2060-\u2060Invest bernilai ${formatRinggit(value)} pada ${formatMonth(month, "ms")}. Tidak dikira dalam jumlah semua akaun KWSP.`,
	// Draf (§23, #314).
	share: (share, value) =>
		`Bahagian anda: ${formatShare(share)}% daripada ${formatRinggit(value)}`,
	// Draf (§23, #314).
	afterLoanNotGiven:
		"Dipautkan kepada pinjaman di Komitmen. Masukkan baki hutangnya di sana untuk melihat milik anda selepas pinjaman.",
};

export const EPF: Words<typeof en.EPF> = {
	dividends: {
		label: "Dividen untuk",
		conventional: "Simpanan Konvensional",
		syariah: "Simpanan Shariah",
	},
	intro:
		"Seperti dalam aplikasi KWSP anda. Peta anda mengunjurkan baki Akaun Persaraan ini hingga umur 60.",
	// Draf (§19).
	intro55:
		"Seperti dalam aplikasi KWSP anda. Peta anda mengunjurkan jumlah baki Akaun 55 dan Akaun Emas ini hingga umur 60.",
	persaraan: "Akaun Persaraan",
	sejahtera: "Akaun Sejahtera",
	fleksibel: "Akaun Fleksibel",
	akaun55: "Akaun 55",
	emas: "Akaun Emas",
	note: "KWSP sentiasa kekal dalam senarai. Jika akaun kosong, biarkan ruangan itu kosong.",
	age: "Umur anda",
	ageHelp: "Akaun KWSP berubah pada umur 55, jadi borang ini memerlukannya.",
	monthly: "Caruman sukarela sebulan (pilihan)",
	monthlyHelp:
		"Hanya yang anda tambah sendiri, selain KWSP daripada gaji yang diambil daripada Gaji.",
	// Draf (§19).
	route: "Cara caruman ini dibayar",
	routes: {
		topup: "i\u2060-\u2060Topup, melalui potongan gaji oleh majikan",
		simpan: "i\u2060-\u2060Simpan, anda bayar sendiri",
	},
	// Draf (§19).
	yearLimit: (yearly) =>
		`Ini bersamaan ${formatRinggit(yearly)} setahun. Had KWSP bagi caruman sukarela seperti i\u2060-\u2060Simpan ialah ${formatRinggit(VOLUNTARY_YEAR_LIMIT)} setahun.`,
	// Draf (§19).
	invest: "Nilai unit i\u2060-\u2060Invest (pilihan)",
	// Draf (§19).
	investHelp:
		"Nilai unit yang anda beli melalui i\u2060-\u2060Invest. Wang itu telah dipindahkan daripada Akaun Persaraan, jadi tidak termasuk dalam akaun di atas atau dalam jumlah semua akaun KWSP.",
	// Draf (§19).
	investHelp55:
		"Nilai unit yang anda beli melalui i\u2060-\u2060Invest. Unit ini tidak termasuk dalam akaun di atas atau dalam jumlah semua akaun KWSP.",
	// Draf (§19).
	investAsAt: "Nilai unit i\u2060-\u2060Invest pada",
	// Draf (§24, #315).
	paidIn: (year) => `Caruman sukarela bagi tahun ${year} setakat ini (pilihan)`,
	// Draf (§19).
	moved:
		"Pada umur 55, KWSP telah memindahkan simpanan ketiga-⁠tiga akaun anda ke Akaun 55. Kemas kini angka ini berdasarkan i\u2060-\u2060Akaun.",
	// Draf (§19).
	combined:
		"Angka ini diberikan sebagai satu jumlah gabungan bagi Akaun 55 dan Akaun Emas. Jika anda tahu baki setiap akaun, masukkan baki itu secara berasingan.",
	errors: {
		account: (typed) =>
			`${typed} melebihi had halaman ini (${formatRinggit(EPF_ACCOUNT_MAX)} setiap akaun).`,
		// Draf (§19).
		monthly: (typed) =>
			`${typed} melebihi had halaman ini (${formatRinggit(VOLUNTARY_MAX)} sebulan).`,
		// Draf (§19).
		route: "Sila pilih cara caruman ini dibayar.",
		ageRequired: "Sila masukkan umur anda",
		ageRange: "Sila masukkan umur dari 15 hingga 99",
		ageNotWhole: "Sila masukkan umur genap anda",
	},
};

export const PICKER: Words<typeof en.PICKER> = {
	title: "Apa yang anda mahu tambah?",
	cancel: "Batal",
	note: "Apa ini?",
	guides: "Baca lebih lanjut dalam panduan Simpanan dan pelaburan",
};

// Draf (§21, #309): PRS menyebut bila tiada penalti, seperti panduan; hartanah tanpa ayat pautan pinjaman.
export const NOTES: Words<typeof en.NOTES> = {
	bank: `Wang dalam akaun simpanan atau semasa. Boleh dikeluarkan bila-⁠bila masa. PIDM melindungi deposit sehingga ${formatRinggit(PIDM_LIMIT.amount)} bagi setiap pendeposit di setiap bank ahli.`,
	fd: "Wang disimpan di bank untuk tempoh dan kadar yang tetap. Pengeluaran awal boleh mengurangkan faedah atau keuntungan.",
	epf: "Simpanan KWSP anda bagi setiap akaun, seperti yang dipaparkan dalam aplikasi KWSP. Caruman daripada gaji anda dikira di halaman Gaji.",
	asnb: `Unit dalam dana yang diuruskan oleh Amanah Saham Nasional Berhad. Dana harga tetap kekal pada harga ${formatRinggit(ASNB_FIXED_PRICE.amount)} seunit dan membayar agihan setiap tahun.`,
	th: "Simpanan dengan Lembaga Tabung Haji, yang membayar agihan keuntungan setiap tahun. Sebahagiannya mungkin dikhaskan untuk haji.",
	sspn: "Simpanan untuk pengajian tinggi anak, dikendalikan oleh PTPTN, yang membayar dividen setiap tahun. Jumlah yang anda simpan boleh layak untuk pelepasan cukai.",
	prs: "Dana persaraan sukarela. 70% daripada setiap caruman disimpan hingga umur 55. Baki 30% boleh dikeluarkan setahun sekali, mulai setahun selepas menjadi ahli, dengan penalti cukai 8%, atau tanpa penalti jika untuk perumahan atau penjagaan kesihatan. Caruman anda boleh layak untuk pelepasan cukai.",
	unittrust:
		"Unit dalam dana yang mengumpulkan wang ramai pelabur. Harganya naik turun mengikut nilai pelaburan dana itu.",
	shares:
		"Bahagian pemilikan dalam syarikat, dana atau amanah pelaburan hartanah, yang dibeli dan dijual di bursa saham. Harganya berubah setiap hari dagangan.",
	gold: "Emas dalam simpanan anda, atau emas yang disimpan untuk anda dalam akaun. Masukkan jumlah gram dan harga segram yang anda lihat hari ini.",
	otherinvest:
		"Pelaburan yang tiada dalam senarai ini, seperti kripto atau saham syarikat persendirian.",
	// Ayat pinjaman §9 kembali dengan #314 (§23).
	property:
		"Rumah atau tanah milik anda, dinilai pada harga jualannya hari ini, mengikut anggaran anda sendiri. Jika pinjamannya ada di Komitmen, pautkannya.",
	// Draf (§23): ayat pinjaman harta, untuk kenderaan juga.
	vehicle:
		"Kereta atau motosikal milik anda, dinilai pada harga jualannya hari ini, mengikut anggaran anda sendiri. Jika pinjamannya ada di Komitmen, pautkannya.",
	other: "Barang lain yang boleh dijual, atau wang yang terhutang kepada anda.",
};

export const FORM: Words<typeof en.FORM> = {
	// Draf (§17).
	back: "Kembali ke senarai jenis harta",
	name: "Nama (pilihan)",
	nameHelp: `Apa-⁠apa yang membantu anda mengenalinya. Sehingga ${NAME_MAX} aksara.`,
	value: "Nilai",
	valueThing: "Harga jualannya hari ini",
	valueThingHelp: "Anggaran anda sendiri.",
	units: "Unit",
	grams: "Gram",
	priceUnit: "Harga seunit",
	priceGram: "Harga segram",
	// Draf (§18): cadangan perubahan pada §10.2 yang diluluskan, "dalam ringgit" (CR310-2).
	unitsHelp: `Sehingga ${DECIMALS_MAX} tempat perpuluhan. Taip harga yang anda lihat hari ini, dalam ringgit: Petawang tidak mencari harga.`,
	total: "Jumlah",
	asAt: "Pada",
	asAtHelp: "Bulan nilai ini betul. Bulan ini, kecuali anda mengubahnya.",
	share: "Bahagian anda",
	// Draf (§23): bantuan §10.2, dengan cara menaipnya.
	shareHelp: `Jika anda memilikinya bersama orang lain, masukkan peratus bahagian anda, sehingga ${SHARE_DECIMALS_MAX} tempat perpuluhan.`,
	// Draf (§23).
	shareValue: "Nilai bahagian anda",
	loanQuestion: "Adakah terdapat pinjaman untuknya?",
	noLoan: "Tiada pinjaman",
	loanOption: (name, owed) => `${name} (baki hutang ${formatRinggit(owed)})`,
	// Draf (§23), seperti "Baki hutang tidak dimasukkan" §6.
	loanOptionNotGiven: (name) => `${name} (baki hutang tidak dimasukkan)`,
	// Draf (§23).
	noLoans: {
		property:
			"Untuk memautkan pinjaman rumah, tambahkannya di Komitmen dahulu.",
		vehicle:
			"Untuk memautkan pinjaman kereta atau motosikal, tambahkannya di Komitmen dahulu.",
	},
	afterLoan: "Milik anda selepas pinjaman",
	// Draf (§23, CR314-4).
	loansUnreadable:
		"Senarai yang disimpan di Komitmen mengandungi baris yang tidak dapat dibaca oleh versi Petawang ini. Oleh itu, pinjaman tidak dapat dipautkan buat masa ini.",
	// Draf (§30, #320).
	loansFromLink:
		"Senarai ini daripada pautan dan belum disimpan. Pinjaman boleh dipautkan di sini selepas senarai ini disimpan.",
	// Draf (§24, #315): "(pilihan)" ditambah.
	rate: "Kadar setahun (pilihan)",
	// Draf (§24, #315).
	placed: "Bermula pada (pilihan)",
	// Draf (§24, #315): "(pilihan)" ditambah.
	matures: "Matang pada (pilihan)",
	// Draf (§24, PM315-4).
	maturedNote:
		"Bulan deposit ini matang. Selepas bulan itu, Petawang menganggap deposit ini diperbaharui pada kadar yang sama. Anda boleh mengubah kadar atau bulan ini pada bila-⁠bila masa.",
	// Draf (§24, #315).
	notGiven: "Tidak dinyatakan",
	// Pakar bahasa Melayu (#315): §10.1 dan §10.2, susunan seperti "bagi tahun" KWSP.
	paidIn: (year) => `Jumlah dibayar bagi tahun ${year} setakat ini (pilihan)`,
	takenOut: (year) =>
		`Jumlah dikeluarkan bagi tahun ${year} setakat ini (pilihan)`,
	// Draf (§24, PM315-2): bantuan §10.1 belum benar.
	paidInHelp: "Direkodkan mengikut tahun.",
	// Draf (§17).
	month: "Bulan",
	year: "Tahun",
	monthName: (month) => formatMonthName(month, "ms"),
	save: "Simpan",
	cancel: "Batal",
	remove: "Buang",
	// Draf (§17).
	removeLabel: (name, value) => `Buang ${name}, ${formatRinggit(value)}`,
	// Draf (§17), seperti soalan Komitmen dan Pelepasan cukai.
	removeConfirm: (name) => `Buang ${name}?`,
	removeKeep: "Kekalkan",
	errors: {
		empty: "Sila masukkan nilai, atau buang item ini.",
		zero: `Sila masukkan jumlah melebihi ${formatRinggit(0)}, atau buang item ini.`,
		// Draf (#436).
		negative: `Sila masukkan jumlah ${formatRinggit(0)} atau lebih.`,
		"too-large": (typed) =>
			`${typed} melebihi had halaman ini (${formatRinggit(VALUE_MAX)} setiap item).`,
		// Draf (§24, QA315-4).
		"year-too-large": (typed) =>
			`${typed} melebihi had halaman ini (${formatRinggit(VALUE_MAX)}).`,
		future: "Sila pilih bulan ini atau lebih awal.",
		"not-number": "Sila masukkan nombor, contohnya 20 atau 12.5.",
		decimals: `Sila gunakan sehingga ${DECIMALS_MAX} tempat perpuluhan.`,
		// Draf (§18).
		"not-above-zero": "Sila masukkan nombor melebihi 0.",
		// Draf (§18).
		"total-zero": `Jumlahnya kurang daripada ${formatRinggit(1)}. Sila semak kedua-⁠dua nombor, atau buang item ini.`,
		// Draf (§23, #314).
		"share-not-number": "Sila masukkan nombor, contohnya 50 atau 33.33.",
		"share-decimals": `Sila gunakan sehingga ${SHARE_DECIMALS_MAX} tempat perpuluhan.`,
		"share-range":
			"Sila masukkan bahagian melebihi 0% dan tidak lebih daripada 100%.",
		// Draf (§24, #315, #444): had 15.00% ditetapkan pemilik, bukan daripada spesifikasi.
		rate: `Sila masukkan kadar antara ${formatBasisPoints(FD_RATE_MIN)} hingga ${formatBasisPoints(FD_RATE_MAX)} setahun.`,
		// Pakar bahasa Melayu (#315): §10.3, sepadan dengan label "Bermula pada".
		"matures-before": "Sila pilih bulan selepas deposit bermula.",
	},
	// Draf (§17).
	errorsAdding: {
		empty: "Sila masukkan nilai.",
		zero: `Sila masukkan jumlah melebihi ${formatRinggit(0)}.`,
		// Draf (§18).
		"total-zero": `Jumlahnya kurang daripada ${formatRinggit(1)}. Sila semak kedua-⁠dua nombor.`,
	},
};

/** Kadar dalam perseratus sen seunit, seperti yang diisytiharkan ASNB: "5.75 sen seunit". */
const senAUnit = (hundredths: number) =>
	`${Math.floor(hundredths / 100)}.${String(hundredths % 100).padStart(2, "0")}`;

/** Tahun-⁠tahun sesuatu julat, "2016 hingga 2025". */
const yearsSpan = (years: Span) => `${years.from} hingga ${years.to}`;

/** Unjuran dibundarkan kepada RM1,000: di bawah RM1,000, "kurang daripada RM 1,000" (CR438-1). Draf. */
const about = (sen: number) =>
	sen < SHOWN_TO
		? `kurang daripada ${formatRinggit(SHOWN_TO, { whole: true })}`
		: `kira-⁠kira ${formatRinggit(sen, { whole: true })}`;

/** Julat yang dibundarkan: satu angka apabila kedua-⁠dua hujungnya sama (CR438-1). */
const aboutRange = (low: number, high: number) =>
	low === high
		? about(low)
		: low < SHOWN_TO
			? `${about(low)} hingga ${about(high)}`
			: `kira-⁠kira ${formatRinggit(low, { whole: true })} hingga ${formatRinggit(high, { whole: true })}`;

/** Frasa yang berdiri sendiri dalam satu petak jadual bermula dengan huruf besar. */
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Inflasi kepada satu tempat perpuluhan, "1.8%", seperti di Peta anda (CR316-5). */
const inflationShown = (bp: number) =>
	`${(Math.round(bp / 10) / 10).toFixed(1)}%`;

// Unjuran di Harta anda (§5, §8, §10.1 hingga §10.3; #316). Yang bertanda draf ada dalam §25.
export const PROJECTION: Words<typeof en.PROJECTION> = {
	// Draf (#525).
	range: (low, high) => sentence(aboutRange(low, high)),
	beyond: `Lebih daripada ${formatRinggit(PROJECTION_MAX, { whole: true })}`,
	beyondNote: "Unjuran ini melebihi had kiraan halaman ini.",
	onRecord: (basis) => `Diunjurkan berdasarkan ${basis}`,
	onOwn: (rate) =>
		`Diunjurkan pada kadar anda ${formatBasisPoints(rate)} setahun`,
	onDeposit: (rate) =>
		`Diunjurkan pada kadar deposit ${formatBasisPoints(rate)} setahun, dengan andaian deposit itu diperbaharui pada kadar yang sama`,
	needsAge: "Perlu umur anda",
	reached: "Umur persaraan sudah dicapai",
	// Draf (§25).
	basis: (record, classB, years) =>
		record === "epf"
			? `dividen KWSP dari ${yearsSpan(years)}`
			: record === "asnb"
				? classB
					? `rekod agihan dan bonus ASB dari ${yearsSpan(years)}, selepas potongan zakat ${formatBasisPoints(CLASS_B_ZAKAT_BP)} (Kelas B)`
					: `rekod agihan dan bonus ASB dari ${yearsSpan(years)}`
				: record === "th"
					? `rekod agihan keuntungan Tabung Haji dari ${yearsSpan(years)}`
					: record === "sspn"
						? `rekod dividen SSPN dari ${yearsSpan(years)}`
						: `kadar simpanan purata bank perdagangan konvensional (BNM) dari ${yearsSpan(years)}`,
	needsRate: (age) => `Masukkan kadar anda untuk melihatnya pada umur ${age}`,
	// Draf (§25).
	needsDepositRate: (age) =>
		`Masukkan kadar deposit untuk melihatnya pada umur ${age}`,
	// Kelas B: draf (§25).
	latest: (scheme, rate, year, declared, classB) =>
		scheme === "asnb"
			? classB
				? `ASB membayar agihan dan bonus ${senAUnit(rate)} sen seunit bagi tahun ${year}, sebelum potongan zakat (PNB, ${formatDate(declared, "ms")})`
				: `ASB membayar agihan dan bonus ${senAUnit(rate)} sen seunit bagi tahun ${year} (PNB, ${formatDate(declared, "ms")})`
			: scheme === "th"
				? `Tabung Haji membayar agihan keuntungan ${formatBasisPoints(rate)} bagi tahun ${year} (Tabung Haji, ${formatDate(declared, "ms")})`
				: `SSPN membayar dividen ${formatBasisPoints(rate)} bagi tahun ${year} (PTPTN, ${formatDate(declared, "ms")})`,
	below: (rate, inflation) =>
		`Dalam nilai wang hari ini, jumlah ini menurun kerana kadar ${formatBasisPoints(rate)} lebih rendah daripada kadar inflasi yang digunakan (${inflationShown(inflation)}).`,
	// Draf (§25).
	belowRecord: (rate, inflation) =>
		`Dalam nilai wang hari ini, jumlah ini menurun kerana kadar tertinggi dalam rekod itu (${formatBasisPoints(rate)}) masih lebih rendah daripada kadar inflasi yang digunakan (${inflationShown(inflation)}).`,
	// Draf (#445).
	epfYearCap: `Dalam unjuran ini, caruman sukarela dikira hanya sehingga had tahunan KWSP, iaitu ${formatRinggit(VOLUNTARY_YEAR_LIMIT)}.`,
	epfMinimum:
		"Simpanan KWSP Konvensional mempunyai dividen minimum 2.50% setahun mengikut undang-⁠undang.",
	// Draf (§25).
	epfCommission: VARYING.epf,
	epfNoSalary:
		"Tiada gaji yang disimpan, jadi unjuran ini tidak mengambil kira caruman KWSP daripada gaji.",
	// Draf (#438).
	epfInvest: "Unit i\u2060-\u2060Invest tidak termasuk dalam unjuran ini.",
	uses: (age) => `Unjuran menggunakan umur persaraan ${age}.`,
	// Draf (§27).
	changeAge: "Ubah umur persaraan di Simulator",
	// Draf (§25).
	todaysMoney: (inflation) =>
		`Nilai wang hari ini menunjukkan apa yang boleh dibeli dengan jumlah itu sekarang, selepas mengambil kira kenaikan harga ${inflationShown(inflation)} setahun.`,
	// Draf (§25).
	noAge: "Unjuran memerlukan umur yang disimpan bersama gaji anda.",
	noAgeLink: "Masukkan gaji",
	// Draf (§25).
	ageReached: (age, retire, from) =>
		from === "salary"
			? `Umur anda yang disimpan di halaman Gaji (${age}) sudah mencapai atau melebihi umur persaraan yang digunakan (${retire}), jadi tiada unjuran ditunjukkan.`
			: `Umur yang dimasukkan dalam borang KWSP (${age}) sudah mencapai atau melebihi umur persaraan yang digunakan (${retire}), jadi tiada unjuran ditunjukkan.`,
	working: {
		// §8, diubah dalam semakan #316 (PM316-3, CR316-8).
		projections:
			"Unjuran dibuat dalam nilai wang hari ini, berdasarkan rekod yang diterbitkan oleh setiap skim (paling banyak 10 tahun terakhir) atau kadar yang anda masukkan.",
		// Draf (§25): purata Petawang, bukan angka DOSM.
		inflation: (rate, years) =>
			`Nilai wang hari ini mengambil kira inflasi ${inflationShown(rate)} setahun, iaitu purata yang dikira oleh Petawang daripada kadar inflasi tahunan DOSM dari ${yearsSpan(years)}.`,
		// Draf (§25).
		range:
			"Julat setiap rekod ialah daripada kadar tahunan yang terendah hingga yang tertinggi dalam rekod itu. Kadar yang lalu tidak menjanjikan kadar yang sama pada masa depan.",
		// Draf (§25).
		year: (retire) =>
			`Unjuran bermula dengan nilai yang anda masukkan, tanpa diubah. Nilai itu dikira setahun demi setahun hingga umur ${retire} dan dibundarkan kepada sen terdekat setiap tahun. Jumlah bulanan yang dimasukkan sepanjang tahun dikira mendapat separuh daripada kadar setahun.`,
		// Draf (§25).
		classB: `Kelas B: ASNB belum menerbitkan kadar ASB selepas zakat, jadi kadar yang diisytiharkan bagi setiap tahun ditolak zakat ${formatBasisPoints(CLASS_B_ZAKAT_BP)}, mengikut kadar potongan ASNB.`,
		// Draf (§25).
		bank: (years) =>
			`Akaun bank menggunakan kadar simpanan purata bank perdagangan konvensional. Kadar simpanan purata perbankan Islam yang diterbitkan BNM lebih rendah bagi setiap tahun dari ${yearsSpan(years)}.`,
		// Draf (§25).
		epf: (retire) =>
			`Unjuran KWSP merangkumi semua akaun KWSP dan caruman sukarela anda. Jika gaji disimpan, caruman daripada gaji itu ditambah setiap tahun mengikut peraturan caruman semasa, dengan andaian kuasa beli gaji anda kekal seperti hari ini dan tiada pengeluaran sebelum umur ${retire}. Angka KWSP pada umur 60 di Peta anda hanya mengira Akaun Persaraan, manakala halaman ini mengira semua akaun KWSP, jadi kedua-⁠dua angka itu berbeza.`,
		// Draf (§25).
		checked: (day) =>
			`Rekod skim yang digunakan di sini disemak kali terakhir pada ${formatDate(day, "ms")}.`,
	},
	form: {
		ownRate: "Kadar anda setahun (pilihan)",
		ownRateHelp:
			"Petawang tidak mencadangkan kadar. Tanpanya, item ini tidak diunjurkan.",
		// Draf (§25).
		ownRateHelpRecord: (basis) => `Biarkan kosong untuk menggunakan ${basis}.`,
		backToRecord: "Guna rekod yang diterbitkan",
		classB: "Kelas B, dibayar selepas zakat?",
		classBHelp: "Sesetengah akaun ASNB menerima agihan selepas zakat ditolak.",
		// Draf (§25).
		yes: "Ya",
		no: "Tidak",
		rateMarket: "Sila masukkan kadar antara −50.00% hingga 50.00% setahun.",
		// Draf (§24, #444), had 15.00% seperti kadar deposit tetap.
		rateScheme: `Sila masukkan kadar antara ${formatBasisPoints(0)} hingga ${formatBasisPoints(FD_RATE_MAX)} setahun.`,
	},
};
