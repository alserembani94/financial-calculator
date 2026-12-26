// Malay words for the Salary screen (#105, #110). Drafted with CONTEXT.md's Malay terms (butiran,
// pilihan, gaji kasar, gaji bersih, pecahan gaji, peraturan tahun, jumlah kos majikan) and
// docs/brand.md's Malay voice (anda, Sila, the Malay scheme name then its Malay acronym),
// reviewed by Atif and launched in #114 (9 December 2026). Each
// export is typed as its English one with every string widened (`Words`), so a Malay string
// that's missing, or a function with other arguments, fails `tsc`. Malay has no plural forms, so
// "1 anak" and "2 anak" need no second wording.

import {
	type Breakdown,
	LATEST_YEAR,
	type OtherPay,
	type OtherPayKind,
	PCB_MINIMUM,
	yearFacts,
} from "#/breakdown";
import { EPF_NONE_UP_TO } from "#/breakdown/rules";
import { formatRinggit } from "#/design-system/lib/money";
import { formatDate, type Words } from "#/site/language";
import { CONTROLS, sourcePublisher, sourceTitle } from "#/site/wording.ms";
import {
	EPF_ROUNDING_GAP,
	hasOtherPay,
	sharePercent,
	taxFreeLimit,
	taxTreatment,
	type Varying,
} from "./facts";
import type * as en from "./wording";

export { ASSUMPTIONS, DEVICE, PRIVACY, TERMS } from "./shared/wording.ms";

export const STATUS_LABEL: Words<typeof en.STATUS_LABEL> = {
	single: "Bujang",
	"married-spouse-working": "Berkahwin, pasangan bekerja",
	"married-spouse-not-working": "Berkahwin, pasangan tidak bekerja",
	"divorced-or-widowed": "Bercerai atau kematian pasangan",
};

export const OTHER_PAY_NAME: Words<typeof en.OTHER_PAY_NAME> = {
	travel: "Elaun perjalanan",
	meal: "Elaun makan",
	parking: "Elaun parkir",
	childcare: "Elaun penjagaan anak",
	allowance: "Elaun",
	overtime: "Kerja lebih masa",
	commission: "Komisen",
};

export const otherPayBasis: Words<typeof en.otherPayBasis> = (pay, year) => {
	if (!("epf" in pay))
		return pay.kind === "overtime" ? "Tiada KWSP" : undefined;
	const tax = taxTreatment(pay, year);
	const parts: string[] = [];
	if (!pay.epf) parts.push("Tiada KWSP, PERKESO dan SIP");
	if (tax === "not-taxed") parts.push("Tidak dikenakan cukai");
	else if (tax !== "taxed")
		parts.push(`Dikenakan cukai bagi jumlah melebihi ${formatRinggit(tax)}`);
	return parts.length > 0 ? parts.join(". ") : undefined;
};

export const otherPayName: Words<typeof en.otherPayName> = (pay) =>
	("name" in pay && pay.name) || OTHER_PAY_NAME[pay.kind];

/** A kind in a sentence, where overtime is the money and not the hours. */
const kindInSentence = (kind: OtherPayKind) =>
	kind === "overtime"
		? "bayaran kerja lebih masa"
		: OTHER_PAY_NAME[kind].toLowerCase();
const payInSentence = (pay: OtherPay) =>
	("name" in pay && pay.name) || kindInSentence(pay.kind);

const EPF_USUALLY =
	"Biasanya ya. Slip gaji anda menunjukkan amalan majikan anda.";

// Draf (#567, #569).
export const OTHER_PAY: Words<typeof en.OTHER_PAY> = {
	heading: "Elaun dan bayaran tambahan setiap bulan",
	add: "Tambah bayaran tambahan",
	full: "Anda sudah menambah semua jenis bayaran yang boleh disenaraikan. Buang satu untuk menambah yang lain.",
	edit: (pay) => `Edit ${payInSentence(pay)}, ${formatRinggit(pay.amount)}`,
	pickTitle: "Apakah yang anda terima setiap bulan?",
	pickNote:
		"Tambah bayaran yang ada dalam slip gaji anda pada bulan biasa. Jangan masukkan tuntutan bayaran balik atau bonus tahunan.",
	// Draf (#586).
	pickBonus: ["Tambah bonus di halaman ", "Perubahan gaji", "."],
	pickName: { ...OTHER_PAY_NAME, allowance: "Elaun lain" },
	pickHelp: {
		travel: "Jumlah tetap untuk perjalanan, petrol atau kereta.",
		meal: "Jumlah tetap untuk makan.",
		parking: "Jumlah tetap untuk parkir.",
		childcare: "Jumlah tetap untuk penjagaan anak anda.",
		allowance: "Perumahan, telefon, syif atau kos sara hidup.",
		overtime: "Hanya jika anda menerimanya pada kebanyakan bulan.",
		commission: "Hanya jika anda menerimanya pada kebanyakan bulan.",
	},
	formTitle: {
		add: (kind) => `Tambah ${kindInSentence(kind)}`,
		edit: (kind) => `Edit ${kindInSentence(kind)}`,
	},
	back: "Kembali ke jenis bayaran",
	amount: {
		travel: "Elaun perjalanan sebulan",
		meal: "Elaun makan sebulan",
		parking: "Elaun parkir sebulan",
		childcare: "Elaun penjagaan anak sebulan",
		allowance: "Elaun sebulan",
		overtime: "Bayaran kerja lebih masa pada bulan biasa",
		commission: "Komisen pada bulan biasa",
	},
	amountHelp: (kind) => {
		if (kind === "overtime")
			return "Jumlah yang biasa anda terima. KWSP tidak dipotong daripada bayaran kerja lebih masa. Bonus tahunan tidak dimasukkan di sini.";
		if (kind === "commission")
			return "Jumlah yang biasa anda terima. Bonus tahunan tidak dimasukkan di sini.";
		return "Sebelum potongan. Jangan masukkan tuntutan bayaran balik.";
	},
	epf: "Adakah KWSP dipotong daripada bayaran ini?",
	epfHelp: (kind) =>
		`${
			{
				travel:
					"Undang-\u2060undang KWSP mengecualikan elaun perjalanan, tetapi amalan majikan berbeza-\u2060beza bagi elaun yang tetap setiap bulan. Slip gaji anda menunjukkan amalan majikan anda.",
				parking:
					"Amalan majikan berbeza-\u2060beza bagi elaun parkir yang tetap. Slip gaji anda menunjukkan amalan majikan anda.",
				meal: EPF_USUALLY,
				childcare: EPF_USUALLY,
				allowance: EPF_USUALLY,
			}[kind]
		} Petawang menggunakan jawapan yang sama untuk PERKESO dan SIP.`,
	taxed: "Adakah bayaran ini dikenakan cukai?",
	taxedHelp: (kind, year) => {
		const limit = taxFreeLimit(kind, year) ?? 0;
		const limits = `${formatRinggit(limit)} pertama sebulan (${formatRinggit(limit * 12)} setahun)`;
		return {
			travel: `LHDN tidak mengenakan cukai ke atas ${limits} bagi elaun untuk tugas rasmi. Dengan jawapan Tidak, hanya jumlah yang melebihinya dikenakan cukai.`,
			meal: "Biasanya tidak, setakat jumlah yang anda belanjakan, jika kadarnya sama untuk semua pekerja atau ditetapkan secara bertulis oleh majikan.",
			parking:
				"Biasanya tidak, setakat jumlah yang anda belanjakan untuk parkir.",
			childcare: `LHDN tidak mengenakan cukai ke atas ${limits}, untuk anak berumur hingga 12 tahun. Dengan jawapan Tidak, hanya jumlah yang melebihinya dikenakan cukai.`,
			allowance: "Biasanya ya.",
		}[kind];
	},
	yes: "Ya",
	no: "Tidak",
	name: "Nama (pilihan)",
	nameHelp:
		"Contohnya Perumahan atau Telefon. Nama ini dipaparkan dalam pecahan gaji anda.",
	saveAdd: "Tambah",
	saveEdit: "Simpan perubahan",
	cancel: "Batal",
	remove: (pay) => `Buang ${payInSentence(pay)}`,
	removeConfirm: (pay) =>
		`Buang ${payInSentence(pay)}, ${formatRinggit(pay.amount)}?`,
	removeYes: "Buang",
	removeKeep: "Kekalkan",
	errors: {
		empty: "Sila masukkan jumlahnya",
		zero: "Sila masukkan jumlah melebihi RM0",
		tooLarge: "Sila masukkan jumlah tidak melebihi RM100,000",
	},
};

export const FIELDS: Words<typeof en.FIELDS> = {
	salary: {
		label: "Gaji bulanan",
		help: "Gaji sahaja, sebelum sebarang potongan.",
	},
	age: { label: "Umur", help: "Umur genap anda sekarang." },
	status: {
		label: "Taraf perkahwinan",
		notWorkingHelp:
			"Pasangan anda tiada pendapatan, atau anda memilih taksiran bersama.",
		/** Draf (#447). */
		divorcedHelp:
			"Juga untuk orang bujang yang mempunyai anak angkat: LHDN meletakkan mereka sekumpulan dengan orang yang bercerai atau kematian pasangan.",
	},
	children: {
		label: "Anak bawah 18 tahun",
		help: "Kira anak yang anda tuntut pelepasan cukainya. Pelepasan lebih tinggi bagi anak dewasa yang masih belajar, atau anak kurang upaya, belum diambil kira.",
	},
};

export const salaryError: Words<typeof en.salaryError> = (errors) => {
	if (errors.includes("salary-required"))
		return "Sila masukkan gaji bulanan anda";
	if (errors.includes("salary-negative")) return "Sila masukkan RM0 atau lebih";
	if (errors.includes("salary-over-max"))
		return "Sila masukkan jumlah sehingga RM100,000";
	return undefined;
};

export const ageError: Words<typeof en.ageError> = (errors) => {
	if (errors.includes("age-required")) return "Sila masukkan umur anda";
	if (errors.includes("age-not-whole")) return "Sila masukkan umur genap anda";
	if (errors.includes("age-out-of-range"))
		return "Sila masukkan umur dari 15 hingga 99";
	return undefined;
};

export const outOfDate: Words<typeof en.outOfDate> = (salaryBad, ageBad) => {
	if (salaryBad && ageBad)
		return "Angka belum dikemas kini. Semak gaji dan umur anda.";
	if (salaryBad) return "Angka belum dikemas kini. Semak gaji anda.";
	return "Angka belum dikemas kini. Semak umur anda.";
};

export const summary: Words<typeof en.summary> = (
	salary,
	age,
	status,
	children,
	otherPay = 0,
) => {
	const parts = [`${formatRinggit(salary)} sebulan`];
	if (otherPay > 0)
		parts.push(`elaun dan bayaran tambahan ${formatRinggit(otherPay)}`);
	parts.push(`umur ${age}`);
	parts.push(STATUS_LABEL[status]);
	if (status !== "single") parts.push(`${children} anak`);
	return parts.join(" · ");
};

/** The share of the pay, to one decimal place: "85.4%", as in English (brand.md). */
export const percent: Words<typeof en.percent> = (part, whole) =>
	`${sharePercent(part, whole).toLocaleString("ms-MY")}%`;

export const takeHomeSecondLine: Words<typeof en.takeHomeSecondLine> = (
	status,
	children,
	options,
) => {
	const parts: string[] = [];
	if (status !== "single") {
		parts.push(STATUS_LABEL[status]);
		if (children > 0) parts.push(`${children} anak bawah 18 tahun`);
	}
	if (yearFacts(options.year).hasSkbbk && !options.skbbk)
		parts.push("Tanpa LINDUNG 24 Jam");
	return parts.length > 0 ? parts.join(" · ") : undefined;
};

export const yearButton: Words<typeof en.yearButton> = (year) => ({
	text: `Peraturan tahun ${year}`,
	label: `Peraturan tahun ${year}, tukar tahun`,
});

export const yearHelp: Words<typeof en.yearHelp> = (calendarYear) => {
	const help =
		"Tahun peraturan KWSP, PERKESO, SIP dan cukai yang digunakan dalam kiraan ini.";
	return calendarYear > LATEST_YEAR
		? `${help} Peraturan tahun ${calendarYear} akan ditambah setelah disahkan.`
		: help;
};

export const epfBasis: Words<typeof en.epfBasis> = (b) => {
	const { reasons } = b.epf;
	const pay = formatRinggit(b.pay.epf);
	const partOfPay = b.pay.epf !== b.pay.total;
	if (reasons.includes("age-75")) return "Tiada caruman mulai umur 75";
	if (b.pay.epf <= EPF_NONE_UP_TO)
		return partOfPay
			? `Tiada caruman bagi ${pay} yang dikira untuk KWSP`
			: `Tiada caruman bagi gaji ${formatRinggit(EPF_NONE_UP_TO)} atau kurang`;
	if (reasons.includes("age-60"))
		return "Tiada caruman mulai umur 60. Majikan anda masih membayar 4%";
	if (reasons.includes("above-20000"))
		return partOfPay
			? `11% daripada ${pay} yang dikira untuk KWSP, dibundarkan ke atas kepada ringgit berikutnya`
			: "11%, dibundarkan ke atas kepada ringgit berikutnya";
	return partOfPay
		? `11% daripada ${pay} yang dikira untuk KWSP`
		: `11% daripada ${pay}`;
};

const yourPay = (b: Breakdown) =>
	hasOtherPay(b) ? "jumlah gaji anda" : "gaji anda";

export const socsoBasis: Words<typeof en.socsoBasis> = (b, options) => {
	const facts = yearFacts(options.year);
	const { reasons } = b.socso;
	if (b.pay.socsoEis === 0)
		return "Tiada caruman kerana tiada gaji yang dikira untuk PERKESO";
	const lines: string[] = [];
	if (reasons.includes("ceiling"))
		lines.push(
			`Tidak bertambah bagi gaji melebihi ${formatRinggit(facts.socsoCeiling)}`,
		);
	if (reasons.includes("age-60"))
		lines.push(
			facts.hasSkbbk && options.skbbk
				? "Mulai umur 60, anda hanya membayar LINDUNG 24 Jam. Majikan anda masih mencarum untuk kecederaan kerja"
				: "Tiada caruman mulai umur 60. Majikan anda masih membayar bagi kecederaan kerja",
		);
	const counted = `${formatRinggit(b.pay.socsoEis)} yang dikira untuk PERKESO`;
	const partOfPay = b.pay.socsoEis !== b.pay.total;
	if (lines.length === 0 && !facts.hasSkbbk)
		return `Lebih kurang 0.5% daripada ${partOfPay ? counted : yourPay(b)}`;
	if (lines.length === 0)
		lines.push(
			options.skbbk
				? `Termasuk LINDUNG 24 Jam, ${formatRinggit(b.socso.skbbk)}`
				: "Tidak termasuk LINDUNG 24 Jam",
		);
	if (partOfPay && b.socso.employee > 0 && !reasons.includes("ceiling"))
		lines.push(`Berdasarkan ${counted}`);
	return lines.join(". ");
};

export const eisBasis: Words<typeof en.eisBasis> = (b, year) => {
	const { reasons } = b.eis;
	if (reasons.includes("under-18")) return "Tiada caruman bawah umur 18";
	if (reasons.includes("age-60")) return "Tiada caruman mulai umur 60";
	if (b.pay.socsoEis === 0)
		return "Tiada caruman kerana tiada gaji yang dikira untuk SIP";
	if (reasons.includes("ceiling"))
		return `Tidak bertambah bagi gaji melebihi ${formatRinggit(yearFacts(year).eisCeiling)}`;
	return b.pay.socsoEis !== b.pay.total
		? `Lebih kurang 0.2% daripada ${formatRinggit(b.pay.socsoEis)} yang dikira untuk SIP`
		: `Lebih kurang 0.2% daripada ${yourPay(b)}`;
};

/** Draft (#443): the rounding and minimum lines are for Atif to settle. */
export const pcbBasis: Words<typeof en.pcbBasis> = (b, year) => {
	const { reasons } = b.pcb;
	if (reasons.includes("none"))
		return hasOtherPay(b)
			? "Tiada cukai pada jumlah gaji ini"
			: "Tiada cukai pada gaji ini";
	const source = `${CONTROLS.source}: ${sourcePublisher("lhdn")}, ${sourceTitle("lhdn", year)}`;
	const taxed =
		b.pay.taxed === b.pay.total
			? ""
			: `Berdasarkan ${formatRinggit(b.pay.taxed)} sebulan yang dikenakan cukai. `;
	const basis = `${taxed}Cukai setahun anda ÷ 12, dibundarkan ke atas kepada 5 sen berikutnya (${source})`;
	if (reasons.includes("year-under-minimum"))
		return `${basis}. LHDN tidak memotong PCB apabila PCB sebulan kurang daripada ${formatRinggit(PCB_MINIMUM)}. Cukai setahun anda pun kurang daripada jumlah itu, jadi tiada PCB dipotong tahun ini. Cukai ini dikira semasa anda mengisi borang cukai.`;
	if (reasons.includes("under-minimum"))
		return `${basis}. LHDN tidak memotong PCB apabila PCB sebulan kurang daripada ${formatRinggit(PCB_MINIMUM)}, jadi cukai ini dipotong pada bulan-bulan berikutnya.`;
	return basis;
};

/** Draft, written from the meaning. */
export const fullTimeEpf: Words<typeof en.fullTimeEpf> = ({ epf, pay }) => {
	if (!epf.fullTimeMinimum) return "";
	const { employee, employer } = epf.fullTimeMinimum;
	const base =
		pay.epf === pay.total
			? "gaji sebenar anda"
			: "jumlah gaji yang dikira untuk KWSP";
	const least =
		employee > 0
			? `caruman anda sekurang-\u2060kurangnya ${formatRinggit(employee)}`
			: `caruman majikan anda sekurang-\u2060kurangnya ${formatRinggit(employer)}`;
	return ` Di sini, KWSP dikira atas ${base}. Bagi kerja sepenuh masa, ${least} sebulan.`;
};

/** The notes that change this result, in the English module's order, under the same ids. */
export const notes: Words<typeof en.notes> = (b, options, calendarYear) => {
	const facts = yearFacts(options.year);
	const list: en.Note[] = [];
	if (calendarYear > LATEST_YEAR)
		list.push({
			id: "calendar",
			title: `Peraturan tahun ${calendarYear} belum ada dalam Petawang`,
			sentence: `Pecahan ini menggunakan peraturan tahun ${options.year}, jadi slip gaji anda bagi ${calendarYear} mungkin berbeza.`,
		});
	if (b.pay.total > 0 && b.grossSalary < facts.minimumWage)
		list.push({
			id: "below-minimum-wage",
			title: `Gaji ini di bawah gaji minimum, iaitu ${formatRinggit(facts.minimumWage)} sebulan`,
			sentence: `Kadar ini untuk kerja sepenuh masa (Perintah Gaji Minimum 2024).${fullTimeEpf(b)}`,
		});
	if (b.takeHome < 0)
		list.push({
			id: "take-home-below-zero",
			title: "Jumlah potongan melebihi gaji anda",
			sentence: "Jadi, gaji bersih di bawah sifar.",
		});
	if (b.eis.reasons.includes("under-18"))
		list.push({ id: "under-18", title: "Tiada SIP bawah umur 18" });
	if (
		b.epf.reasons.includes("age-60") ||
		b.socso.reasons.includes("age-60") ||
		b.eis.reasons.includes("age-60")
	)
		list.push({
			id: "age-60",
			title: "Peraturan umur 60 digunakan untuk sepanjang tahun",
		});
	if (b.epf.reasons.includes("age-75"))
		list.push({ id: "age-75", title: "KWSP berhenti mulai umur 75" });
	if (b.socso.skbbk > 0)
		list.push({
			id: "skbbk",
			title: "LINDUNG 24 Jam dikira untuk kesemua 12 bulan",
			sentence: `Ia bermula pada Jun ${options.year}.`,
		});
	if (b.epf.reasons.includes("above-20000"))
		list.push({
			id: "above-20000",
			title: `KWSP dibundarkan ke atas melebihi ${formatRinggit(facts.epfRoundsUpAbove)}`,
			sentence: `Slip gaji anda mungkin berbeza sehingga ${formatRinggit(EPF_ROUNDING_GAP)}.`,
		});
	return list;
};

export const zakatNoneBasis: Words<typeof en.zakatNoneBasis> = (
	counted,
	nisab,
	year,
	otherPay = false,
) =>
	`Tiada. Selepas ditolak KWSP dan potongan lain yang dibenarkan PPZ, ${otherPay ? "jumlah gaji" : "gaji"} setahun anda yang dikira untuk zakat ialah ${formatRinggit(counted)}. Jumlah ini di bawah nisab tahun ${year}, iaitu ${formatRinggit(nisab)}, had paling rendah yang dikenakan zakat.`;

export const OPTIONS_TEXT: Words<typeof en.OPTIONS_TEXT> = {
	skbbk: {
		label: "Sertakan LINDUNG 24 Jam (SKBBK)",
		help: "Kebanyakan pekerja membayarnya. Tempoh menarik diri telah tamat pada 31 Ogos 2026, dan pekerja yang mencarum buat kali pertama wajib menyertainya. Matikan pilihan ini hanya untuk membuat perbandingan, atau jika anda sudah menarik diri.",
	},
	zakat: {
		label: "Tunjukkan zakat",
		help: "Untuk pekerja Islam di KL, Putrajaya atau Labuan. Menunjukkan zakat atas gaji ini, tanpa menolaknya daripada gaji bersih anda.",
		helpOtherPay:
			"Untuk pekerja Islam di KL, Putrajaya atau Labuan. Menunjukkan zakat atas jumlah gaji anda, tanpa menolaknya daripada gaji bersih.",
	},
	wife: {
		label: "Sertakan potongan untuk isteri",
		/** Ayat kedua ialah draf (#447). */
		help: "PPZ membenarkan suami menolak RM\u00a05,000 setahun untuk isterinya. PPZ tidak menyediakan potongan untuk suami.",
	},
};

export const GROSS_BASIS: Words<typeof en.GROSS_BASIS> =
	"Sebelum potongan, tanpa elaun";

export const GROSS_BASIS_LISTED: Words<typeof en.GROSS_BASIS_LISTED> =
	"Sebelum potongan";

export const EMPLOYER_CAPTION: Words<typeof en.EMPLOYER_CAPTION> =
	"Caruman anda dan majikan setiap bulan";

export const SCREEN: Words<typeof en.SCREEN> = { heading: "Pecahan gaji" };

export const DETAILS: Words<typeof en.DETAILS> = {
	heading: "Butiran anda",
	done: "Selesai",
	edit: "Edit butiran",
	savedOn: (iso) => `Butiran ini disimpan pada ${formatDate(iso, "ms")}`,
	checkAge: "Pastikan umur anda masih betul.",
	editAge: "Edit umur anda",
	takeHome: "Gaji bersih sebulan",
	takeHomeUsual: "Gaji bersih pada bulan biasa",
	seeBreakdown: "Lihat pecahan gaji",
};

export const BREAKDOWN: Words<typeof en.BREAKDOWN> = {
	name: "Pecahan gaji anda",
	takeHome: "Gaji bersih sebulan",
	takeHomeUsual: "Gaji bersih pada bulan biasa",
	share: (takeHome, pay) =>
		`${percent(takeHome, pay)} daripada ${formatRinggit(pay)}`,
	year: "Tahun",
	where: "Ke mana perginya gaji anda",
	totalPay: "Jumlah gaji",
	whereUsual: "Ke mana perginya gaji anda pada bulan biasa",
	bar: {
		takehome: "Gaji bersih",
		epf: "KWSP",
		socso: "PERKESO",
		eis: "SIP",
		pcb: "PCB",
	},
	rows: {
		gross: "Gaji kasar",
		epf: "Kumpulan Wang Simpanan Pekerja (KWSP)",
		socso: "Keselamatan Sosial (PERKESO)",
		eis: "Sistem Insurans Pekerjaan (SIP)",
		pcb: "Cukai pendapatan (PCB)",
		total: "Jumlah potongan",
	},
	zakat: {
		heading: "Zakat, untuk makluman",
		overTax: {
			title: "Zakat anda melebihi cukai pendapatan anda",
			body: "Bahagian yang melebihi cukai anda tidak dipulangkan.",
		},
		monthly: "Zakat sebulan",
		left: "Baki sebulan selepas zakat",
		annual: "Zakat setahun",
		rebate: "Rebat cukai yang boleh dituntut, setahun",
		notRefunded: "Tidak dipulangkan, setahun",
		explanation:
			"Setiap ringgit zakat atas gaji anda mengurangkan cukai pendapatan sebanyak satu ringgit, tetapi tidak melebihi cukai anda bagi tahun itu. Anda menuntutnya semasa mengisi borang cukai, atau majikan anda boleh memotongnya setiap bulan melalui PPZ, yang merendahkan PCB anda.",
	},
	employer: {
		heading: "Apa yang majikan anda bayar",
		intoEpf: (total, you, employer) =>
			`${formatRinggit(total)} sebulan masuk ke akaun KWSP anda: ${formatRinggit(you)} daripada anda dan ${formatRinggit(employer)} daripada majikan anda.`,
		scheme: "Skim",
		you: "Anda",
		yourEmployer: "Majikan anda",
		schemes: { epf: "KWSP", socso: "PERKESO", eis: "SIP" },
		totalCost: (cost) =>
			`Jumlah kos majikan anda: ${formatRinggit(cost)} sebulan.`,
	},
	// Draf (#522).
	elsewhere: "Di halaman lain",
	working: {
		heading: "Cara ini dikira",
		rules: (year) =>
			`Mengikut peraturan tahun ${year}. Slip gaji anda yang lama mungkin mengikut peraturan sebelumnya.`,
		reliefs:
			"Cukai anda mungkin lebih rendah selepas pelepasan dituntut dalam borang cukai.",
		epfRounding: (gap) =>
			`KWSP mungkin berbeza daripada slip gaji anda sehingga ${formatRinggit(gap)}.`,
	},
};

export const OTHER_PAY_ASSUMPTIONS: Words<typeof en.OTHER_PAY_ASSUMPTIONS> = {
	samePay: "Jumlah gaji yang sama setiap bulan, Januari hingga Disember.",
	otherPay:
		"Elaun dan bayaran tambahan seperti yang anda masukkan, untuk bulan biasa. Tiada bonus.",
};

export const SOURCES: Words<typeof en.SOURCES> = { heading: "Sumber" };

/** The empty state. Scheme names: the Malay name, its Malay acronym, then the English one (brand.md). */
export const EMPTY: Words<typeof en.EMPTY> = {
	title: "Lihat ke mana perginya gaji anda",
	line: "Masukkan gaji bulanan dan umur anda. Gaji bersih, setiap potongan dan caruman majikan anda akan dipaparkan di sini.",
	explanation: (year) => [
		`Petawang mengira pecahan gaji bulanan di Malaysia, menggunakan peraturan tahun ${year}.`,
		"Ia menunjukkan Kumpulan Wang Simpanan Pekerja (KWSP, atau EPF), Keselamatan Sosial (PERKESO, atau SOCSO), Sistem Insurans Pekerjaan (SIP, atau EIS) dan cukai pendapatan (PCB).",
		"Caruman majikan juga ditunjukkan.",
		"Setiap angka disertakan peraturan yang digunakan.",
		"Sumbernya disenaraikan di bawah.",
	],
};

// Draf (#586).
export const TO_PAY_CHANGES: Words<typeof en.TO_PAY_CHANGES> = [
	"Gaji anda berubah tahun ini? Lihat kesannya di halaman ",
	"Perubahan gaji",
	".",
];

export const TO_TAX_RELIEF: Words<typeof en.TO_TAX_RELIEF> = (year) => [
	`PCB hanya mengambil kira sebahagian pelepasan. Lihat pelepasan lain bagi tahun ${year} di halaman `,
	"Pelepasan cukai",
	".",
];

export const SALARY_CARD: Words<typeof en.SALARY_CARD> = {
	title: "Simpanan anda pada umur 60",
	body: (intoEpf) =>
		`${formatRinggit(intoEpf)} sebulan masuk ke KWSP. Peta anda menunjukkan anggaran simpanan persaraan KWSP anda menjelang umur 60, berbanding Simpanan Asas KWSP.`,
	link: "Lihat Peta anda",
};

const VARYING_NAME: Record<Varying, string> = {
	overtime: "bayaran kerja lebih masa",
	commission: "komisen",
	both: "bayaran kerja lebih masa dan komisen",
};

const VARYING_CARD_TITLE: Record<Varying, string> = {
	overtime: "Bayaran kerja lebih masa boleh berubah setiap bulan",
	commission: "Komisen boleh berubah setiap bulan",
	both: "Bayaran kerja lebih masa dan komisen boleh berubah setiap bulan",
};

// Draf (#568, #569).
export const VARYING: Words<typeof en.VARYING> = {
	counted: (kinds) =>
		`Termasuk ${VARYING_NAME[kinds]} yang biasa anda terima. Jumlahnya boleh berubah setiap bulan.`,
	without: (kinds, figure) =>
		`Pada bulan tanpa ${VARYING_NAME[kinds]}: ${figure}.`,
	card: {
		title: (kinds) => VARYING_CARD_TITLE[kinds],
		note: "Angka lain di halaman ini adalah untuk bulan biasa.",
		without: (kinds) => `Gaji bersih tanpa ${VARYING_NAME[kinds]}`,
		difference: "Beza dengan bulan biasa",
	},
	epf: "Anggaran ini mengira komisen seolah-\u2060olah anda menerima jumlah yang biasa setiap bulan.",
};
