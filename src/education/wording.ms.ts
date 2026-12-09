// Malay words for the education pages (#105, #111). Drafted with CONTEXT.md's Malay terms and
// docs/brand.md's Malay voice, with the schemes, Acts and tax terms as the publishers write them
// in Malay (KWSP, PERKESO, SIP, LHDN; Jadual Ketiga, pendapatan bercukai, pelepasan, rebat), for
// Atif's review; Malay pages stay behind the launch switch until then (launch-switch.ts). Each
// export is typed as its English one with every string widened (`Words`), so a Malay string
// that's missing, or a function with other arguments, fails `tsc`. Every rate, amount, age and
// date still comes from the rules, as in English.

import { formatRinggit, type Sen } from "#/design-system";
import { formatDate, type Words } from "#/site/language";
import { employerStep, rowPercent } from "./examples";
import type * as en from "./wording";

/** One amount as a share of another, to the hundredth of a percent, as in English. */
const share = (part: Sen, whole: Sen) => Math.round((part / whole) * 1e4) / 1e4;

/** "1 Jun 2026", for a YYYY-MM-DD day. */
const longDay = (iso: string) => formatDate(iso, "ms");

/** A rate as a percentage: "11%", "1.75%", the same as English (brand.md). */
export const percent: Words<typeof en.percent> = (fraction) =>
	new Intl.NumberFormat("ms-MY", {
		style: "percent",
		maximumFractionDigits: 2,
	}).format(fraction);

export const bandLabel: Words<typeof en.bandLabel> = ({ above, upTo }) =>
	upTo === null
		? `Melebihi ${formatRinggit(above)}`
		: `Melebihi ${formatRinggit(above)}, sehingga ${formatRinggit(upTo)}`;

export const rowLabel: Words<typeof en.rowLabel> = ({ from, to }) =>
	`${formatRinggit(from)} hingga ${formatRinggit(to)}`;

export const PAGE_TEXT: Words<typeof en.PAGE_TEXT> = {
	whatItIs: "Apakah ia",
	whoPays: "Siapa membayar dan berapa",
	ages: "Peraturan umur",
	examples: "Beberapa baris jadual",
	wage: "Gaji",
	sources: "Sumber",
	// CONTEXT.md: "tahun", never tahun kewangan or tahun taksiran.
	year: "Tahun",
	you: "Anda",
	employer: "Majikan anda",
	toSalary: "Lihat apa yang dipotong daripada gaji",
	licence: [
		"Teks ini dan peraturan di halaman ini dikongsi di bawah ",
		"CC BY 4.0",
		".",
	],
	updated: (iso) => `Halaman dikemas kini ${longDay(iso)}.`,
	rulesFile: {
		epf: [
			"Setiap baris, bagi setiap tahun yang ditawarkan, ada dalam ",
			"fail peraturan",
			" Petawang.",
		],
		socso: [
			"Setiap baris jadual, bagi setiap tahun yang ditawarkan, ada dalam ",
			"fail peraturan",
			" Petawang.",
		],
		eis: [
			"Setiap baris jadual, bagi setiap tahun yang ditawarkan, ada dalam ",
			"fail peraturan",
			" Petawang.",
		],
		pcb: [
			"Pelepasan dan jadual ini, bagi setiap tahun yang ditawarkan, juga ada dalam ",
			"fail peraturan",
			" Petawang.",
		],
	},
	proposal: {
		// brand.md's Malay wording for what isn't law yet.
		title:
			"Dicadangkan dalam Belanjawan 2027, belum menjadi undang-\u2060undang",
		body: "Tidak digunakan dalam angka Petawang.",
	},
};

export const PROPOSALS: Words<typeof en.PROPOSALS> = {
	pcb: "Jika diluluskan, Belanjawan 2027 akan menaikkan pelepasan untuk diri sendiri dan mengubah kadar bagi beberapa banjaran pendapatan bercukai.",
};

/** The Acts by their Malay titles, as their publishers write them. */
export const WHAT_IT_IS: Words<typeof en.WHAT_IT_IS> = {
	epf: [
		"Jumlahnya ditetapkan oleh Jadual Ketiga Akta Kumpulan Wang Simpanan Pekerja 1991.",
	],
	socso: [
		"Jumlahnya ditetapkan oleh jadual caruman Akta Keselamatan Sosial Pekerja 1969.",
	],
	eis: [
		"Jumlahnya ditetapkan oleh jadual caruman Akta Sistem Insurans Pekerjaan dan Perkhidmatan Pekerjaan 2017.",
	],
	pcb: [
		"Apabila anda mengemukakan borang nyata cukai pendapatan, cukai yang masih belum dibayar dijelaskan ketika itu, dan cukai yang terlebih bayar dikembalikan.",
	],
};

export const epfText: Words<typeof en.epfText> = (r, year) => {
	const last = r.partA[r.partA.length - 1];
	const step = employerStep(r.partA);
	const age = r.ages.partEFromAge;
	return {
		scope: `Ini kadar bagi warganegara Malaysia: Bahagian A Jadual Ketiga bagi pekerja berumur bawah ${age} tahun, dan Bahagian E mulai umur ${age}.`,
		table: `Bagi gaji sehingga ${formatRinggit(r.aboveTable.above)} sebulan, Jadual Ketiga memberikan setiap bahagian dalam ringgit penuh, dalam satu baris bagi setiap julat gaji.`,
		rates: step
			? `Anda membayar lebih kurang ${rowPercent(last.employee, last)}% daripada gaji anda. Majikan anda membayar lebih kurang ${step.below}% bagi gaji sehingga ${formatRinggit(step.upTo)}, dan lebih kurang ${step.above}% bagi gaji melebihinya.`
			: `Anda membayar lebih kurang ${rowPercent(last.employee, last)}% daripada gaji anda, dan majikan anda lebih kurang ${rowPercent(last.employer, last)}%.`,
		above: `Bagi gaji melebihi ${formatRinggit(r.aboveTable.above)}, anda membayar ${percent(r.aboveTable.partA.employee)} dan majikan anda ${percent(r.aboveTable.partA.employer)}, dan jumlahnya dibundarkan ke atas kepada ringgit berikutnya.`,
		floor: `Bagi kerja sebulan penuh, gaji bawah ${formatRinggit(r.wageFloor)}, iaitu gaji minimum, dikira sebagai ${formatRinggit(r.wageFloor)}. Petawang mengiranya begini bagi setiap bulan tahun ${year}.`,
		ages: [
			`Anda tidak mencarum mulai umur ${r.ages.partEFromAge}. Majikan anda masih membayar ${percent(r.aboveTable.partE.employer)}.`,
			`Tiada caruman mulai umur ${r.ages.noneFromAge}, daripada anda atau majikan anda.`,
		],
		examples: "Beberapa baris Jadual Ketiga",
		caption: `KWSP setiap bulan bagi pekerja berumur bawah ${age} tahun pada tahun ${year}, bagi beberapa baris Jadual Ketiga`,
	};
};

export const socsoText: Words<typeof en.socsoText> = (r, year) => {
	const top = r.bands[r.bands.length - 1];
	const first = top.firstCategory as { employee: Sen; employer: Sen };
	const lindung =
		"employeeLindung24Jam" in top.firstCategory
			? top.firstCategory.employeeLindung24Jam
			: undefined;
	const age = r.ages.secondCategoryFromAge;
	const joined = r.ages.secondCategoryIfJoinedFromAge;
	const secondPaysLindungOnly =
		"employeeLindung24Jam" in top.secondCategory &&
		top.secondCategory.employee === top.secondCategory.employeeLindung24Jam;
	return {
		categories: `Bagi pekerja berumur bawah ${age} tahun, kategori pertama melindungi kecederaan semasa bekerja atau dalam perjalanan, dan keilatan. Mulai umur ${age}, atau jika anda mula mencarum dengan PERKESO pada umur ${joined} atau lebih, kategori kedua melindungi kecederaan semasa bekerja atau dalam perjalanan.`,
		rates: `Anda membayar lebih kurang ${percent(share(first.employee, top.assumedWage))} daripada gaji anda, dan majikan anda lebih kurang ${percent(share(first.employer, top.assumedWage))}.`,
		ceiling: `Caruman tidak bertambah bagi gaji melebihi ${formatRinggit(r.ceiling)}.`,
		lindung:
			lindung !== undefined && r.lindung24JamFrom
				? [
						`Mulai ${longDay(r.lindung24JamFrom)}, bahagian anda termasuk LINDUNG 24 Jam, lebih kurang ${percent(share(lindung, top.assumedWage))} daripada gaji anda. Ia turut melindungi kemalangan di luar kerja, seperti di rumah atau di jalan raya.`,
						...(r.lindung24JamOptOutClosed
							? [
									`Tempoh untuk pekerja tempatan menarik diri daripadanya telah tamat pada ${longDay(r.lindung24JamOptOutClosed)}. Kebanyakan pekerja membayarnya, dan pekerja yang mencarum buat kali pertama wajib menyertainya.`,
								]
							: []),
						`Angka Petawang mengambil kira caruman ini bagi setiap bulan tahun ${year}.`,
					]
				: undefined,
		ages: [
			secondPaysLindungOnly
				? `Mulai umur ${age}, semua yang anda bayar adalah bagi LINDUNG 24 Jam. Majikan anda masih membayar bagi kecederaan kerja.`
				: `Anda tidak mencarum mulai umur ${age}. Majikan anda masih membayar bagi kecederaan kerja.`,
		],
		caption: `PERKESO setiap bulan bagi pekerja berumur bawah ${age} tahun, bagi beberapa baris jadual tahun ${year}`,
		lindungColumn: "Daripada bahagian anda, LINDUNG 24 Jam",
	};
};

export const eisText: Words<typeof en.eisText> = (r, year) => {
	const top = r.bands[r.bands.length - 1];
	const you = share(top.employee, top.assumedWage);
	const employer = share(top.employer, top.assumedWage);
	return {
		rates:
			you === employer
				? `Anda dan majikan anda masing-\u2060masing membayar lebih kurang ${percent(you)} daripada gaji anda.`
				: `Anda membayar lebih kurang ${percent(you)} daripada gaji anda, dan majikan anda lebih kurang ${percent(employer)}.`,
		ceiling: `Caruman tidak bertambah bagi gaji melebihi ${formatRinggit(r.ceiling)}.`,
		ages: [
			`Tiada caruman bagi pekerja berumur bawah ${r.ages.fromAge} tahun, daripada anda atau majikan anda.`,
			`Tiada caruman mulai umur ${r.ages.belowAge}, daripada anda atau majikan anda.`,
		],
		caption: `SIP setiap bulan, bagi beberapa baris jadual tahun ${year}`,
	};
};

export const pcbText: Words<typeof en.pcbText> = (r) => ({
	method: [
		"PCB dikira daripada pendapatan bercukai anda bagi tahun itu: gaji anda bagi setahun, tolak pelepasan anda.",
		"Setiap bulan, kaedah LHDN mengira semula cukai setahun berdasarkan gaji anda setakat itu, kemudian menolak cukai yang telah dipotong.",
	],
	reliefsHeading: "Pelepasan yang diambil kira oleh PCB, bagi setahun",
	reliefs: [
		{ id: "self", title: "Untuk diri sendiri", amount: r.reliefs.self },
		{
			id: "spouse",
			title: "Untuk pasangan yang tiada pendapatan",
			amount: r.reliefs.spouse,
		},
		{
			id: "child",
			title: "Untuk setiap anak bawah 18 tahun",
			amount: r.reliefs.perChild,
		},
		{
			id: "epf",
			title: "Untuk caruman KWSP anda, sehingga",
			amount: r.reliefs.epfUpTo,
		},
	],
	ratesHeading: "Kadar cukai bagi setahun",
	none: `${formatRinggit(r.table[0].M)} pertama pendapatan bercukai tidak dikenakan cukai.`,
	bands:
		"Setiap kadar dikenakan hanya pada bahagian pendapatan bercukai anda dalam banjarannya.",
	rebate:
		"PCB juga menolak rebat cukai bagi pendapatan bercukai yang lebih rendah, jadi cukai pada tahap itu kurang daripada kiraan kadar ini sahaja.",
	caption: "Kadar cukai pendapatan atas pendapatan bercukai bagi setahun",
	incomeColumn: "Pendapatan bercukai bagi setahun",
	rateColumn: "Kadar bagi banjaran ini",
	rows: r.table.map((row, i) => ({
		id: String(row.M),
		label: bandLabel({ above: row.M, upTo: r.table[i + 1]?.M ?? null }),
		rate: percent(row.rate),
	})),
});

/**
 * Each education page's heading in Malay: the Malay name, then the Malay acronym and the English
 * one, as the English heading gives the English then the Malay (brand.md, "Scheme names").
 */
const HEADLINES: Record<Parameters<typeof en.headline>[0], string> = {
	epf: "Kumpulan Wang Simpanan Pekerja (KWSP, atau EPF)",
	socso: "Keselamatan Sosial (PERKESO, atau SOCSO)",
	eis: "Sistem Insurans Pekerjaan (SIP, atau EIS)",
	pcb: "Cukai pendapatan (PCB)",
};

export const headline: Words<typeof en.headline> = (scheme) =>
	HEADLINES[scheme];
