// Malay words for the education pages (#105, #111). Drafted with CONTEXT.md's Malay terms and
// docs/brand.md's Malay voice, with the schemes, Acts and tax terms as the publishers write them
// in Malay (KWSP, PERKESO, SIP, LHDN; Jadual Ketiga, pendapatan bercukai, pelepasan, rebat),
// reviewed by Atif and launched in #114 (9 December 2026). Each
// export is typed as its English one with every string widened (`Words`), so a Malay string
// that's missing, or a function with other arguments, fails `tsc`. Every rate, amount, age and
// date still comes from the rules, as in English.

import { formatRinggit, type Sen } from "#/design-system";
import { formatDate, type Words } from "#/site/language";
import { EPF_AGES, EPF_SPLIT } from "./epf-accounts";
import { employerStep, epfRowFor, rowPercent } from "./examples";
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
	whatItIs: "Pengenalan",
	whoPays: "Siapa mencarum, dan berapa banyak",
	ages: "Peraturan umur",
	examples: "Contoh daripada jadual",
	wage: "Gaji",
	// CONTEXT.md: "tahun", never tahun kewangan or tahun taksiran.
	year: "Tahun",
	you: "Anda",
	employer: "Majikan anda",
	toSalary: "Lihat potongan gaji anda",
	licence: [
		"Teks ini dan peraturan di halaman ini dikongsi di bawah ",
		"CC BY 4.0",
		".",
	],
	rulesFile: {
		epf: [
			"Setiap baris untuk semua tahun dalam Petawang ada dalam ",
			"fail peraturan",
			".",
		],
		socso: [
			"Setiap baris jadual untuk semua tahun dalam Petawang ada dalam ",
			"fail peraturan",
			".",
		],
		eis: [
			"Setiap baris jadual untuk semua tahun dalam Petawang ada dalam ",
			"fail peraturan",
			".",
		],
		pcb: [
			"Pelepasan dan jadual ini untuk semua tahun dalam Petawang juga ada dalam ",
			"fail peraturan",
			".",
		],
	},
	proposal: {
		// brand.md's Malay wording for what isn't law yet.
		title:
			"Dicadangkan dalam Belanjawan 2027, belum menjadi undang-\u2060undang",
		body: "Tidak digunakan dalam angka Petawang.",
		link: "Apa yang berubah dalam Belanjawan 2027",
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
		"Semasa anda menghantar borang nyata cukai pendapatan, baki cukai yang belum dibayar dijelaskan, dan cukai yang terlebih bayar dipulangkan.",
	],
};

// "Akaun KWSP anda" (#321): drafts written from the meaning (what-you-own copy §26), reworded in
// the Malay specialist's pass (13 Dec). KWSP's account and scheme names are its own, the same in both languages.
export const EPF_ACCOUNTS: Words<typeof en.EPF_ACCOUNTS> = (() => {
	const { from, persaraan, sejahtera, fleksibel, fleksibelMinimum } = EPF_SPLIT;
	const { akaun55, emas } = EPF_AGES;
	return {
		heading: "Akaun KWSP anda",
		intro: [
			`Sejak ${longDay(from)}, simpanan ahli KWSP yang berumur bawah ${akaun55} tahun diletakkan dalam tiga akaun. Setiap caruman diagihkan kepada ketiga-⁠tiga akaun itu: ${persaraan}% ke Akaun Persaraan, ${sejahtera}% ke Akaun Sejahtera dan ${fleksibel}% ke Akaun Fleksibel.`,
			"Ketiga-⁠tiga akaun menerima kadar dividen yang sama.",
		],
		accountsHeading: "Ketiga-⁠tiga akaun",
		accounts: [
			{
				name: "Akaun Persaraan",
				text: `Untuk persaraan. Simpanan ini tidak boleh dikeluarkan sebelum umur ${akaun55}. Sebahagiannya boleh dilaburkan melalui Skim Pelaburan Ahli KWSP, tertakluk kepada terma dan syarat KWSP.`,
			},
			{
				name: "Akaun Sejahtera",
				text: `Untuk keperluan sebelum persaraan. Simpanan ini boleh dikeluarkan untuk tujuan tertentu seperti perumahan, pendidikan, kesihatan, perlindungan insurans dan haji, serta apabila ahli mencapai umur ${EPF_AGES.sejahtera}, tertakluk kepada terma dan syarat KWSP.`,
			},
			{
				name: "Akaun Fleksibel",
				text: `Untuk keperluan jangka pendek. Simpanan ini boleh dikeluarkan pada bila-⁠bila masa, sekurang-⁠kurangnya ${formatRinggit(fleksibelMinimum)} setiap kali, tertakluk kepada terma dan syarat KWSP.`,
			},
		],
		allThree: `Dalam keadaan yang ditetapkan oleh KWSP, seperti hilang upaya, kematian atau meninggalkan negara, simpanan dalam ketiga-⁠tiga akaun boleh dikeluarkan sebelum umur ${akaun55}.`,
		moving:
			"Simpanan boleh dipindahkan dari Akaun Fleksibel ke Akaun Sejahtera atau Akaun Persaraan, dan dari Akaun Sejahtera ke Akaun Persaraan. Pemindahan yang telah dibuat tidak boleh dibatalkan.",
		from55: {
			heading: `Mulai umur ${akaun55}`,
			text: `Pada umur ${akaun55}, simpanan dalam ketiga-⁠tiga akaun dipindahkan ke Akaun 55, yang boleh dikeluarkan mulai umur itu. Caruman selepas umur ${akaun55} dimasukkan ke Akaun Emas, yang boleh dikeluarkan mulai umur ${emas}.`,
		},
		voluntary: {
			heading: "Caruman sukarela",
			intro:
				"Selain caruman daripada gaji, wang tambahan boleh dicarum ke dalam KWSP. KWSP menamakan setiap cara seperti berikut:",
			schemes: [
				{
					name: "i⁠-⁠Simpan",
					text: "Wang yang dicarum sendiri oleh ahli ke dalam simpanan KWSP mereka, di samping caruman daripada gaji, jika ada.",
				},
				{
					name: "i⁠-⁠Topup",
					text: "Caruman melebihi kadar wajib di bawah undang-⁠undang, yang dibayar oleh pekerja, majikan atau kedua-⁠duanya bersama caruman daripada gaji.",
				},
				{
					name: "i⁠-⁠Saraan",
					text: "Untuk mereka yang bekerja sendiri, seperti pekerja gig: caruman mereka sendiri, dengan insentif tambahan daripada Kerajaan sehingga had tahunan.",
				},
				{
					name: "i⁠-⁠Suri",
					text: "Untuk wanita yang berdaftar dalam eKasih, iaitu pangkalan data kemiskinan nasional, seperti suri rumah: caruman ke dalam akaun KWSP mereka, dengan insentif tambahan daripada Kerajaan sehingga had tahunan.",
				},
			],
			terms:
				"Syarat kelayakan dan had bagi setiap skim ini dinyatakan di halaman KWSP sendiri.",
		},
	};
})();

export const epfText: Words<typeof en.epfText> = (r, year) => {
	const last = r.partA[r.partA.length - 1];
	const step = employerStep(r.partA);
	const minimum = epfRowFor(r.partA, r.wageFloor);
	const age = r.ages.partEFromAge;
	return {
		scope: `Kadar ini untuk warganegara Malaysia: Bahagian A Jadual Ketiga bagi pekerja berumur bawah ${age} tahun, dan Bahagian E mulai umur ${age}.`,
		table: `Untuk gaji sehingga ${formatRinggit(r.aboveTable.above)} sebulan, Jadual Ketiga menyenaraikan caruman dalam ringgit penuh, satu baris bagi setiap julat gaji.`,
		rates: step
			? `Anda membayar lebih kurang ${rowPercent(last.employee, last)}% daripada gaji anda. Majikan anda membayar lebih kurang ${step.below}% bagi gaji sehingga ${formatRinggit(step.upTo)}, dan lebih kurang ${step.above}% bagi gaji melebihinya.`
			: `Anda membayar lebih kurang ${rowPercent(last.employee, last)}% daripada gaji anda, dan majikan anda lebih kurang ${rowPercent(last.employer, last)}%.`,
		above: `Bagi gaji melebihi ${formatRinggit(r.aboveTable.above)}, anda membayar ${percent(r.aboveTable.partA.employee)} dan majikan anda ${percent(r.aboveTable.partA.employer)}, dan jumlahnya dibundarkan ke atas kepada ringgit berikutnya.`,
		floor: `Pekerja separuh masa juga mencarum, berdasarkan gaji yang mereka terima. Bagi kerja sepenuh masa, caruman KWSP tidak kurang daripada caruman bagi gaji minimum ${formatRinggit(r.wageFloor)}, iaitu ${formatRinggit(minimum.employee)} daripada anda dan ${formatRinggit(minimum.employer)} daripada majikan sebulan. Bagi gaji yang lebih rendah, Petawang mengira KWSP atas gaji itu sendiri.`,
		ages: [
			`Anda tidak mencarum mulai umur ${r.ages.partEFromAge}. Majikan anda masih membayar ${percent(r.aboveTable.partE.employer)}.`,
			`Mulai umur ${r.ages.noneFromAge}, anda dan majikan anda tidak lagi mencarum.`,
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
				? `Mulai umur ${age}, anda hanya membayar untuk LINDUNG 24 Jam. Majikan anda masih mencarum untuk kecederaan kerja.`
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
			`Pekerja bawah umur ${r.ages.fromAge} tahun dan majikannya tidak mencarum.`,
			`Mulai umur ${r.ages.belowAge}, anda dan majikan anda tidak lagi mencarum.`,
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
	toTaxRelief: [
		"Pelepasan lain dituntut semasa mengisi borang cukai, atau melalui Borang TP1. Lihat ",
		"Pelepasan cukai",
		".",
	],
	ratesHeading: "Kadar cukai bagi setahun",
	none: `${formatRinggit(r.table[0].M)} pertama pendapatan bercukai tidak dikenakan cukai.`,
	bands:
		"Setiap kadar hanya dikenakan pada bahagian pendapatan bercukai dalam banjaran itu.",
	rebate:
		"Bagi pendapatan bercukai yang rendah, PCB juga menolak rebat cukai, jadi cukainya lebih rendah daripada kiraan kadar di atas.",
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
