// Malay words for the Salary screen (#105, #110). Drafted with CONTEXT.md's Malay terms (butiran,
// pilihan, gaji kasar, gaji bersih, pecahan gaji, peraturan tahun, jumlah kos majikan) and
// docs/brand.md's Malay voice (anda, Sila, the Malay scheme name then its Malay acronym), for
// Atif's review; Malay pages stay behind the launch switch until then (launch-switch.ts). Each
// export is typed as its English one with every string widened (`Words`), so a Malay string
// that's missing, or a function with other arguments, fails `tsc`. Malay has no plural forms, so
// "1 anak" and "2 anak" need no second wording.

import { LATEST_YEAR, yearFacts } from "#/breakdown";
import { formatRinggit } from "#/design-system";
import { formatDate, type Words } from "#/site/language";
import { EPF_ROUNDING_GAP } from "./facts";
import type * as en from "./wording";

export { ASSUMPTIONS, DEVICE, PRIVACY, TERMS } from "./shared/wording.ms";

export const STATUS_LABEL: Words<typeof en.STATUS_LABEL> = {
	single: "Bujang",
	"married-spouse-working": "Berkahwin, pasangan bekerja",
	"married-spouse-not-working": "Berkahwin, pasangan tidak bekerja",
	"divorced-or-widowed": "Bercerai atau kematian pasangan",
};

export const FIELDS: Words<typeof en.FIELDS> = {
	salary: {
		label: "Gaji bulanan",
		help: "Sebelum potongan. Jangan masukkan elaun, kerja lebih masa dan bonus.",
	},
	age: { label: "Umur", help: "Dalam tahun penuh." },
	status: {
		label: "Taraf perkahwinan",
		notWorkingHelp:
			"Pasangan anda tiada pendapatan, atau cukai anda ditaksir bersama.",
	},
	children: {
		label: "Anak bawah 18 tahun",
		help: "Kira anak yang anda tuntut pelepasannya. Anak lebih dewasa yang masih belajar, dan anak kurang upaya, boleh mendapat pelepasan lebih, tetapi ini belum diambil kira.",
	},
};

export const salaryError: Words<typeof en.salaryError> = (errors) => {
	if (errors.includes("salary-required"))
		return "Sila masukkan gaji bulanan anda";
	if (errors.includes("salary-below-minimum"))
		return "Sila masukkan jumlah mulai RM1,700, iaitu gaji minimum";
	if (errors.includes("salary-over-max"))
		return "Sila masukkan jumlah sehingga RM100,000";
	return undefined;
};

export const ageError: Words<typeof en.ageError> = (errors) => {
	if (errors.includes("age-required")) return "Sila masukkan umur anda";
	if (errors.includes("age-out-of-range"))
		return "Sila masukkan umur dari 15 hingga 99";
	return undefined;
};

export const outOfDate: Words<typeof en.outOfDate> = (salaryBad, ageBad) => {
	if (salaryBad && ageBad)
		return "Tidak dikemas kini. Semak gaji dan umur anda.";
	if (salaryBad) return "Tidak dikemas kini. Semak gaji anda.";
	return "Tidak dikemas kini. Semak umur anda.";
};

export const summary: Words<typeof en.summary> = (
	salary,
	age,
	status,
	children,
) => {
	const parts = [`${formatRinggit(salary)} sebulan`, `umur ${age}`];
	parts.push(STATUS_LABEL[status]);
	if (status !== "single") parts.push(`${children} anak`);
	return parts.join(" · ");
};

/** The share of the gross salary, to one decimal place: "85.4%", as in English (brand.md). */
export const percent: Words<typeof en.percent> = (part, whole) =>
	`${(Math.round((part / whole) * 1000) / 10).toLocaleString("ms-MY")}%`;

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
		"Tahun bagi peraturan KWSP, PERKESO, SIP dan cukai yang digunakan.";
	return calendarYear > LATEST_YEAR
		? `${help} Peraturan tahun ${calendarYear} akan ditambah setelah disahkan.`
		: help;
};

export const epfBasis: Words<typeof en.epfBasis> = (b, year) => {
	const { reasons } = b.epf;
	if (reasons.includes("age-75")) return "Tiada caruman mulai umur 75";
	if (reasons.includes("age-60"))
		return "Tiada caruman mulai umur 60. Majikan anda masih membayar 4%";
	if (reasons.includes("above-20000"))
		return "11%, dibundarkan ke atas kepada ringgit berikutnya";
	if (reasons.includes("wage-floor"))
		return `11% daripada gaji minimum ${formatRinggit(yearFacts(year).minimumWage)}`;
	return `11% daripada ${formatRinggit(b.grossSalary)}`;
};

export const socsoBasis: Words<typeof en.socsoBasis> = (b, options) => {
	const facts = yearFacts(options.year);
	const { reasons } = b.socso;
	const lines: string[] = [];
	if (reasons.includes("ceiling"))
		lines.push(
			`Tidak bertambah bagi gaji melebihi ${formatRinggit(facts.socsoCeiling)}`,
		);
	if (reasons.includes("age-60"))
		lines.push(
			facts.hasSkbbk && options.skbbk
				? "Mulai umur 60, semuanya bagi LINDUNG 24 Jam. Majikan anda masih membayar bagi kecederaan kerja"
				: "Tiada caruman mulai umur 60. Majikan anda masih membayar bagi kecederaan kerja",
		);
	if (lines.length > 0) return lines.join(". ");
	if (!facts.hasSkbbk) return "Lebih kurang 0.5% daripada gaji anda";
	return options.skbbk
		? `Termasuk LINDUNG 24 Jam, ${formatRinggit(b.socso.skbbk)}`
		: "Tidak termasuk LINDUNG 24 Jam";
};

export const eisBasis: Words<typeof en.eisBasis> = (b, year) => {
	const { reasons } = b.eis;
	if (reasons.includes("under-18")) return "Tiada caruman bawah umur 18";
	if (reasons.includes("age-60")) return "Tiada caruman mulai umur 60";
	if (reasons.includes("ceiling"))
		return `Tidak bertambah bagi gaji melebihi ${formatRinggit(yearFacts(year).eisCeiling)}`;
	return "Lebih kurang 0.2% daripada gaji anda";
};

export const pcbBasis: Words<typeof en.pcbBasis> = (b) =>
	b.pcb.reasons.includes("none")
		? "Tiada cukai pada gaji ini"
		: "Cukai setahun anda ÷ 12";

/** The notes that change this result, in the English module's order, under the same ids. */
export const notes: Words<typeof en.notes> = (b, options, calendarYear) => {
	const facts = yearFacts(options.year);
	const list: en.Note[] = [];
	if (calendarYear > LATEST_YEAR)
		list.push({
			id: "calendar",
			title: `Peraturan tahun ${calendarYear} belum ada dalam Petawang`,
			sentence: `Ini menggunakan peraturan tahun ${options.year}, jadi slip gaji ${calendarYear} anda mungkin berbeza.`,
		});
	if (b.epf.reasons.includes("wage-floor"))
		list.push({
			id: "wage-floor",
			title: `KWSP dikira atas gaji minimum ${formatRinggit(facts.minimumWage)}`,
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
	if (facts.hasSkbbk && options.skbbk)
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
) =>
	`Tiada. PPZ mengira ${formatRinggit(counted)} daripada gaji setahun anda, selepas ditolak KWSP dan potongan yang dibenarkan PPZ. Jumlah itu di bawah nisab, iaitu jumlah paling rendah yang dikenakan zakat: ${formatRinggit(nisab)} bagi tahun ${year}.`;

export const OPTIONS_TEXT: Words<typeof en.OPTIONS_TEXT> = {
	skbbk: {
		label: "Sertakan LINDUNG 24 Jam (SKBBK)",
		help: "Kebanyakan pekerja membayarnya. Tempoh menarik diri telah tamat pada 31 Ogos 2026, dan pekerja yang mencarum buat kali pertama wajib menyertainya. Matikan pilihan ini hanya untuk membuat perbandingan, atau jika anda sudah menarik diri.",
	},
	zakat: {
		label: "Tunjukkan zakat",
		help: "Bagi orang Islam yang bekerja di KL, Putrajaya atau Labuan. Menunjukkan zakat yang akan anda bayar pada gaji ini. Ia tidak ditolak daripada gaji bersih anda.",
	},
	wife: {
		label: "Sertakan potongan untuk isteri",
		help: "PPZ membenarkan suami menolak RM5,000 setahun untuk isterinya.",
	},
};

export const GROSS_BASIS: Words<typeof en.GROSS_BASIS> =
	"Sebelum potongan, tanpa elaun";

export const EMPLOYER_CAPTION: Words<typeof en.EMPLOYER_CAPTION> =
	"Apa yang anda dan majikan anda bayar setiap bulan";

export const SCREEN: Words<typeof en.SCREEN> = { heading: "Pecahan gaji" };

export const DETAILS: Words<typeof en.DETAILS> = {
	heading: "Butiran anda",
	done: "Selesai",
	edit: "Edit butiran",
	savedOn: (iso) => `Anda menyimpan butiran ini pada ${formatDate(iso, "ms")}`,
	checkAge: "Semak sama ada umur anda masih betul.",
	editAge: "Edit umur anda",
	takeHome: "Gaji bersih sebulan",
	seeBreakdown: "Lihat pecahan gaji",
};

export const BREAKDOWN: Words<typeof en.BREAKDOWN> = {
	name: "Pecahan gaji anda",
	takeHome: "Gaji bersih sebulan",
	share: (takeHome, gross) =>
		`${percent(takeHome, gross)} daripada ${formatRinggit(gross)}`,
	year: "Tahun",
	where: "Ke mana gaji anda pergi",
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
		heading: "Zakat, sebagai maklumat",
		overTax: {
			title: "Zakat anda melebihi cukai pendapatan anda",
			body: "Bahagian yang melebihi cukai anda tidak dipulangkan.",
		},
		monthly: "Zakat sebulan",
		left: "Baki selepas membayar zakat, sebulan",
		annual: "Zakat setahun",
		rebate: "Boleh dituntut sebagai rebat cukai, setahun",
		notRefunded: "Tidak dipulangkan, setahun",
		explanation:
			"Zakat yang dibayar atas gaji anda mengurangkan cukai pendapatan anda dengan jumlah yang sama, sehingga cukai anda untuk tahun itu. Anda menuntutnya semasa mengisi borang cukai, atau majikan anda boleh memotongnya setiap bulan melalui PPZ, yang merendahkan PCB anda.",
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
	working: {
		heading: "Cara ini dikira",
		rules: (year) =>
			`Peraturan tahun ${year}. Slip gaji yang lebih lama mungkin menggunakan peraturan terdahulu.`,
		reliefs:
			"PCB mungkin lebih rendah setelah pelepasan anda dikira semasa anda mengisi borang cukai.",
		epfRounding: (gap) =>
			`KWSP mungkin berbeza daripada slip gaji anda sehingga ${formatRinggit(gap)}.`,
	},
};

export const SOURCES: Words<typeof en.SOURCES> = { heading: "Sumber" };

/** The empty state. Scheme names: the Malay name, its Malay acronym, then the English one (brand.md). */
export const EMPTY: Words<typeof en.EMPTY> = {
	title: "Lihat ke mana gaji anda pergi",
	line: "Masukkan gaji bulanan dan umur anda. Gaji bersih, setiap potongan dan apa yang majikan anda bayar akan ditunjukkan di sini.",
	explanation: (year) => [
		`Petawang mengira pecahan gaji bulanan di Malaysia, menggunakan peraturan tahun ${year}.`,
		"Ia menunjukkan Kumpulan Wang Simpanan Pekerja (KWSP, atau EPF), Keselamatan Sosial (PERKESO, atau SOCSO), Sistem Insurans Pekerjaan (SIP, atau EIS) dan cukai pendapatan (PCB).",
		"Ia juga menunjukkan apa yang majikan bayar.",
		"Setiap angka disertakan dengan peraturan di sebaliknya.",
		"Sumbernya di bawah.",
	],
};

export const SALARY_CARD: Words<typeof en.SALARY_CARD> = {
	title: "Hasilnya menjelang umur 60",
	body: (intoEpf) =>
		`${formatRinggit(intoEpf)} sebulan masuk ke KWSP. Peta anda menunjukkan anggaran simpanan persaraan KWSP anda menjelang umur 60, di sebelah Simpanan Asas KWSP.`,
	link: "Lihat Peta anda",
};
