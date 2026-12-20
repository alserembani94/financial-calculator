// The words a page shows, by its address: Malay under /ms, English otherwise (#110). The site's
// wording modules have no runtime imports, so the suite reads them as they are. The Salary
// screen's module imports the design system, which Node can't load, so the few Salary words the
// suite uses are here; src/site/malay-wording.test.ts checks they match that module.

import * as en from "../src/site/wording";
import * as ms from "../src/site/wording.ms";

/** Whether an address is a Malay page's. */
export const isMalay = (path: string) => /^\/ms(?:[/?#]|$)/.test(path);

/** The site's own words on the page at `path`. */
export const siteWords = (path: string): typeof ms => (isMalay(path) ? ms : en);

/** The Salary words the suite uses, in each language. */
export const SALARY_LABELS = {
	en: {
		salary: "Monthly salary",
		age: "Age",
		takeHome: "Take-home a month",
		heading: "Salary breakdown",
	},
	ms: {
		salary: "Gaji bulanan",
		age: "Umur",
		takeHome: "Gaji bersih sebulan",
		heading: "Pecahan gaji",
	},
} as const;

/**
 * The Malay h1 of the education pages, About (#111), Your map (#112) and the guides (#224, #225, #308, #334), whose modules import the design system
 * too; src/site/malay-wording.test.ts checks they match those modules.
 */
export const MALAY_HEADINGS = {
	epf: "Kumpulan Wang Simpanan Pekerja (KWSP, atau EPF)",
	socso: "Keselamatan Sosial (PERKESO, atau SOCSO)",
	eis: "Sistem Insurans Pekerjaan (SIP, atau EIS)",
	pcb: "Cukai pendapatan (PCB)",
	about: "Tentang Petawang dan cara pengiraannya",
	map: "Peta anda",
	ccris: "Apa itu CCRIS?",
	interest: "Cara faedah pinjaman dikira",
	reliefs: "Memahami pelepasan cukai",
	"savings-and-investments": "Jenis simpanan dan pelaburan",
	"check-a-firm": "Cara menyemak syarikat atau skim",
} as const;

/**
 * The Your map words the suite uses, in each language (#112): the h1, the savings field's label
 * under 55, and the start of the projected figure. src/site/malay-wording.test.ts checks them.
 */
export const MAP_LABELS = {
	en: {
		heading: "Your map",
		savings: "Akaun Persaraan now",
		figure: "About RM",
	},
	ms: {
		heading: "Peta anda",
		savings: "Baki Akaun Persaraan sekarang",
		figure: "Lebih kurang RM",
	},
} as const;

/** The Salary words on the page at `path`. */
export const salaryLabels = (path: string) =>
	SALARY_LABELS[isMalay(path) ? "ms" : "en"];

/** The address shown in `page` now (about:blank and the like count as English). */
const pathOf = (page: { url(): string }) => {
	const url = page.url();
	return url.startsWith("http") ? new URL(url).pathname : "/";
};

/** The site's own words on the page shown now. */
export const pageWords = (page: { url(): string }) => siteWords(pathOf(page));

/** A pattern matching exactly one of `words`, each taken literally. */
export const exactly = (...words: string[]) =>
	new RegExp(
		`^(?:${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})$`,
	);
