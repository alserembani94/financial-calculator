// Tests only (#308): what "Kinds of savings and investments" must never show, in English and Malay
// (the owner's rules on #301 and #308): a platform, app or firm by name, a rate or a dividend
// figure, a ranking, or a Shariah label of Petawang's own. Each check reads the whole rendered page
// (CR308-5), and each has its own positive controls in SavingsPage.test.tsx, so a check that stops
// catching fails too. The strongest are allow-lists: the only figures the page may show
// (`figuresIn`), the only proper names (`SAVINGS_PROPER_NAMES`), and the only places a Shariah label
// may stand (`shariahLabelsIn`); each also fails when one of its allowances goes unused.

import { NAMED_BUREAUS_AND_LENDERS } from "./names";

/**
 * Firms a page about savings and investments might be tempted to name: fund houses, brokers,
 * investing and gold apps, digital asset exchanges and PNB, on top of names.ts's banks and lenders.
 * Only the public schemes (EPF, ASNB, Tabung Haji, PRS, SSPN) and public bodies are named. Bursa
 * Malaysia runs the exchange and is named as copy §9 names it.
 */
const FIRMS = [
	// Fund houses and insurers that sell funds.
	"Public Mutual",
	"Eastspring",
	"Kenanga",
	"Affin Hwang",
	"AHAM",
	"Manulife",
	"Great Eastern",
	"Prudential",
	"AIA",
	"Etiqa",
	"Maybank Asset",
	"CIMB-Principal",
	"Permodalan Nasional",
	"PNB",
	// Investing apps and brokers.
	"StashAway",
	"Wahed",
	"Raiz",
	"MYTHEO",
	"Rakuten Trade",
	"Moomoo",
	"Webull",
	"Tiger Brokers",
	"M\\+ Global",
	"Mplus",
	"Interactive Brokers",
	"Kenanga Digital",
	"GOinvest",
	"GO\\+",
	"Touch 'n Go",
	"TNG",
	"BigPay",
	// Digital asset exchanges.
	"Luno",
	"Tokenize",
	"Sinegy",
	"MX Global",
	"Hata",
	"Binance",
	// Gold dealers (QA308-4).
	"Public Gold",
	"Quantum Metal",
	"HelloGold",
	"Poh Kong",
	"Habib",
	"Tomei",
	"Wah Chan",
	// Fund platforms and brokers (QA308-4); UOB Kay Hian and Hong Leong Investment are names.ts's.
	"FSMOne",
	"Fundsupermart",
	"iFAST",
	"Phillip",
	"KAF",
];

/** Names that are also ordinary words: matched only as the name is written. */
const FIRMS_AS_WRITTEN = ["Principal", "Versa"];

const FIRM_NAMES = new RegExp(
	`(?<![\\p{L}\\p{N}])(?:${FIRMS.join("|")}|${FIRMS_AS_WRITTEN.join("|")})(?![\\p{L}\\p{N}])`,
	"u",
);
const FIRM_NAMES_ANY_CASE = new RegExp(
	FIRM_NAMES.source.replace(`|${FIRMS_AS_WRITTEN.join("|")}`, ""),
	"iu",
);

/** Whether `text` names a firm: names.ts's banks and lenders, or one of `FIRMS`. */
export const namesAFirm = (text: string) =>
	NAMED_BUREAUS_AND_LENDERS.test(text) ||
	FIRM_NAMES.test(text) ||
	FIRM_NAMES_ANY_CASE.test(text);

/**
 * The only percentages the page may show, each as a whole phrase: PRS's own rules (70% stays until
 * 55, 30% can be taken out with an 8% tax penalty) and BNM's survey figure with its earlier year.
 * Narrow on purpose: a rate anywhere else on the page has no phrase to hide in.
 */
const ALLOWED_PERCENT: readonly RegExp[] = [
	/\b70% of each contribution stays until 55\b/gu,
	/\bThe other 30% can be taken out once a year\b/gu,
	/\bwith an 8% tax penalty\b/gu,
	/\b70% daripada setiap caruman disimpan hingga umur 55\b/gu,
	/\bBaki 30% boleh dikeluarkan setahun sekali\b/gu,
	/\bdengan penalti cukai 8%/gu,
	/\b61% of Malaysians reported\b/gu,
	/\b61% rakyat Malaysia melaporkan\b/gu,
	/\(2021: 47%\)/gu,
];

/** `text` with the allowed percentages taken out, and the phrases that matched. */
export function withoutAllowedPercent(text: string) {
	const used = new Set<string>();
	let rest = text;
	for (const phrase of ALLOWED_PERCENT)
		rest = rest.replace(phrase, () => {
			used.add(String(phrase));
			return "";
		});
	return { rest, used };
}

/**
 * A rate or a dividend figure: any percentage or "per cent", an amount in sen, or a dividend,
 * distribution, profit, rate or return followed closely by a ringgit amount or a figure, in
 * English or Malay ("dividen 6.15%", "agihan 5.75 sen seunit").
 */
const RATES: readonly RegExp[] = [
	/\d\s*%|\bper ?cent\b|\bperatus\b/iu,
	/\b\d+(?:[.,]\d+)?\s*sen\b/iu,
	/\b(?:dividends?|distributions?|profits?|returns?|rates?|yields?|dividen|agihan|keuntungan|kadar|pulangan|hibah)\b[^.]{0,30}?(?:RM\s?\d|\b\d+(?:\.\d+)?\b)/iu,
];

/** The rate patterns `text` matches, once the allowed percentages are taken out. */
export const ratesIn = (text: string) => {
	const { rest } = withoutAllowedPercent(text);
	return RATES.filter((pattern) => pattern.test(rest)).map(String);
};

/** A ranking, in English or Malay. */
export const RANKS =
	/\b(?:best|top|highest|lowest|safest|better|worse|winner|terbaik|tertinggi|terendah|paling selamat|lebih baik)\b/iu;

/**
 * Petawang's own Shariah label, in English and Malay, in KWSP's spelling and the SC's (QA308-2):
 * "Shariah-compliant", "Shariah compliant", "patuh Syariah", "patuh Shariah", "halal", "lulus
 * Syariah", "diluluskan/disahkan/mematuhi/menepati Syariah", "compliant with Shariah" (RE308-3). ASNB's word for its funds is "harus", and EPF's and PPA's are their own names for a
 * choice ("Simpanan Shariah", "Shariah-based"), none of which is a label.
 */
export const SHARIAH_LABEL =
	/\b(?:Shariah|Syariah|Sharia|Syariat)[- ]?compliant\b|\bpatuh[- ]?(?:Shariah|Syariah|Sharia|Syariat)\b|\bhalal\b|\b(?:lulus|diluluskan|disahkan|mematuhi|menepati)[- ]?(?:Shariah|Syariah|Sharia|Syariat)\b|\bcompliant with (?:the )?(?:Shariah|Syariah|Sharia|Syariat)\b/iu;

/**
 * The only places a Shariah label may stand (CR308-5, QA308-3): the SC's own list, by its title, and
 * the SC council's listing of it, each as a whole phrase and as written. Anything else that labels,
 * in an intro, a note or a kind's own facts, is Petawang's.
 */
const ALLOWED_SHARIAH: readonly RegExp[] = [
	/\bList of Shariah-Compliant Securities\b/gu,
	/\bSenarai Sekuriti Patuh Syariah\b/gu,
	/\bShariah-compliant securities are listed by the SC's Shariah Advisory Council\b/gu,
	/\blists the Shariah-compliant securities on Bursa Malaysia\b/gu,
	/\bSekuriti patuh Syariah disenaraikan oleh Majlis Penasihat Syariah SC\b/gu,
	/\bmenyenaraikan sekuriti patuh Syariah di Bursa Malaysia\b/gu,
];

/** The Shariah labels in `text` once the SC's own phrases are taken out, and the phrases used. */
export function shariahLabelsIn(text: string) {
	const used = new Set<string>();
	let rest = text;
	for (const phrase of ALLOWED_SHARIAH)
		rest = rest.replace(phrase, () => {
			used.add(String(phrase));
			return "";
		});
	const all = new RegExp(SHARIAH_LABEL.source, "giu");
	return { labels: [...rest.matchAll(all)].map(([label]) => label), used };
}

/**
 * ASNB's own word for its funds, "harus" (permissible), which `TELLS_THE_PERSON` reads as "should"
 * in Malay. Only the word in its ruling is taken out, never ASNB's whole sentence, so "so you should
 * buy them" added to that sentence is still caught (CR308-5, M-c).
 */
const ASNB_HARUS: readonly RegExp[] = [
	/\bharus \(permissible\)/gu,
	/\badalah harus\b/gu,
];

/** `text` without ASNB's "harus", and how many times it was taken out. */
export function withoutAsnbHarus(text: string) {
	let taken = 0;
	let rest = text;
	for (const word of ASNB_HARUS)
		rest = rest.replace(word, () => {
			taken += 1;
			return "";
		});
	return { rest, taken };
}

/**
 * Every figure the page may show, as it shows it (QA308-1): PIDM's limit, ASNB's fixed price and
 * the survey's emergency-cash amount; the ages (18, 50, 55, 60); the sections
 * of the Tabung Haji Act (22, 24); the Acts' and the facts' years; PRS's rules and the survey's
 * shares; the licence's version; and the "2" of ASNB's fund Amanah Saham Bumiputera 2, a source's
 * name. Any other number is a rate, a dividend or a figure no one approved. Dates are read apart
 * (`figuresIn`'s `dates`).
 */
export const ALLOWED_FIGURES: readonly string[] = [
	"RM 250,000.00",
	"RM 1.00",
	"RM 1,000.00",
	"2",
	"18",
	"22",
	"24",
	"50",
	"55",
	"60",
	"1991",
	"1995",
	"2011",
	"2021",
	"2024",
	"2025",
	"2027",
	"61%",
	"47%",
	"70%",
	"30%",
	"8%",
	"4.0",
];

/**
 * The figures in `text` that aren't allowed, and the allowed ones it uses. Each of `dates` (the
 * days the page shows: its sources' checked days and own dates, and the day it was updated, as the
 * page writes them) is taken out first, whole; then every amount in ringgit and every other number
 * is read, with its % sign.
 */
export function figuresIn(text: string, dates: readonly string[] = []) {
	let rest = text;
	for (const date of dates) rest = rest.split(date).join(" ");
	const found = [
		...rest.matchAll(
			/RM\s?\d+(?:,\d{3})*(?:\.\d+)?|\d+(?:,\d{3})*(?:\.\d+)?%?/gu,
		),
	].map(([figure]) => figure.replace(/^RM\s?/u, "RM "));
	return {
		unknown: found.filter((figure) => !ALLOWED_FIGURES.includes(figure)),
		used: new Set(found.filter((figure) => ALLOWED_FIGURES.includes(figure))),
	};
}

/**
 * A word that starts with a capital letter, or a run of capitals, inside a sentence: a name, an
 * acronym or a title's word. A word that starts a sentence or a block (after ".", "?", "!" or a
 * new line) is left out, as any sentence's first word is capitalised; a firm's name there is still
 * `namesAFirm`'s.
 */
const CAPITALISED =
	/(?<![.?!\n]\s*)(?<![\p{L}\p{N}'’-])\p{Lu}[\p{L}\p{N}'’&+-]*/gu;

/** Every capitalised word inside a sentence of `text` (blocks apart by new lines), once each. */
export const capitalisedIn = (text: string) =>
	new Set(
		[...`\n${text}`.matchAll(CAPITALISED)].map(([word]) =>
			word.replace(/['’]s$/u, ""),
		),
	);

/**
 * Every capitalised word inside a sentence on the page, in each language (QA308-4): the public
 * bodies, the schemes and their accounts, the Acts, the sources' own titles, the months of the
 * dates and the licence. A firm, platform or app named anywhere else on the page isn't here, so a
 * name no list of firms has yet is still caught. A new source or copy edit adds its words here,
 * once read: the test also fails on a word here the page no longer uses.
 */
export const SAVINGS_PROPER_NAMES: Record<"en" | "ms", readonly string[]> = {
	en: [
		"AGC",
		"ASB",
		"ASM",
		"ASN",
		"ASNB",
		"About",
		"Account",
		"Act",
		"Administrator",
		"Advice",
		"Advisory",
		"Akaun",
		"Alert",
		"Amanah",
		"Asset",
		"August",
		"BNM",
		"BY",
		"Bank",
		"Berhad",
		"Bumiputera",
		"Bursa",
		"CC",
		"Capability",
		"Checker",
		"Commission",
		"Consolidated",
		"Council",
		"December",
		"Demand",
		"Deposit",
		"Digital",
		"Directories",
		"Dividend",
		"EPF",
		"ETFs",
		"Emas",
		"Employees",
		"Exchanges",
		"FAQ",
		"FAQs",
		"Financial",
		"Fleksibel",
		"Fund",
		"Government",
		"Haji",
		"Highlights",
		"Inclusion",
		"Insurance",
		"Insurers",
		"Investment",
		"Investments",
		"Investor",
		"Islamic",
		"Istito'ah",
		"Joint",
		"Konvensional",
		"LHDN",
		"Lembaga",
		"List",
		"Malay",
		"Malaysia",
		"Malaysians",
		"Market",
		"Members",
		"Minister",
		"Monthly",
		"Motor",
		"Muslims",
		"Nasional",
		"Negara",
		"Operators",
		"PIDM",
		"PPA",
		"PRS",
		"PTPTN",
		"Pelan",
		"Pendidikan",
		"Pengeluaran",
		"Pension",
		"Penutupan",
		"Perbadanan",
		"Persaraan",
		"Persediaan",
		"Policy",
		"Private",
		"Provident",
		"Providers",
		"Provision",
		"REITs",
		"RM",
		"RPGT",
		"Real",
		"Registered",
		"Relief",
		"Response",
		"Restructuring",
		"Retirement",
		"Ruling",
		"SC",
		"Saham",
		"Scheme",
		"Securities",
		"Sejahtera",
		"September",
		"Seruan",
		"Shariah",
		"Shariah-Compliant",
		"Shariah-based",
		"Shariah-compliant",
		"Side",
		"Simpanan",
		"Statistics",
		"Structure",
		"Survey",
		"System",
		"TH",
		"Tabung",
		"Takaful",
		"Tax",
		"Tinggi",
		"Value",
		"Vehicles",
	],
	ms: [
		"AGC",
		"ASB",
		"ASM",
		"ASN",
		"ASNB",
		"Ahli",
		"Akaun",
		"Akta",
		"Alert",
		"Amanah",
		"Amaran",
		"Aset",
		"Asset",
		"BNM",
		"BY",
		"Bank",
		"Berdaftar",
		"Berhad",
		"Bermotor",
		"Bulanan",
		"Bumiputera",
		"Bursa",
		"CC",
		"CKHT",
		"Checker",
		"Cukai",
		"Deposit",
		"Digital",
		"Directories",
		"Disatukan",
		"Disember",
		"Dividen",
		"ETF",
		"Emas",
		"Exchanges",
		"FAQ",
		"FAQs",
		"Fleksibel",
		"Haji",
		"Harta",
		"Hukum",
		"Inggeris",
		"Insurans",
		"Investment",
		"Investments",
		"Investor",
		"Islam",
		"Istito'ah",
		"Joint",
		"KWSP",
		"Kadar",
		"Kaji",
		"Kenderaan",
		"Keperluan",
		"Kerajaan",
		"Keuntungan",
		"Keupayaan",
		"Kewangan",
		"Konvensional",
		"Kumpulan",
		"LHDN",
		"Lazim",
		"Lembaga",
		"List",
		"Majlis",
		"Malaysia",
		"Memberikan",
		"Mengenai",
		"Menteri",
		"Nasihat",
		"Nasional",
		"Negara",
		"Nilai",
		"Ogos",
		"PIDM",
		"PPA",
		"PRS",
		"PTPTN",
		"Pasaran",
		"Patuh",
		"Pekerja",
		"Pelabur",
		"Pelaburan",
		"Pelan",
		"Pelepasan",
		"Penanggung",
		"Penasihat",
		"Pencen",
		"Pendidikan",
		"Pengeluaran",
		"Pengendali",
		"Penstrukturan",
		"Pentadbir",
		"Penutupan",
		"Perangkaan",
		"Perbadanan",
		"Permintaan",
		"Persaraan",
		"Persediaan",
		"Policy",
		"Providers",
		"REIT",
		"RM",
		"Rangkuman",
		"Registered",
		"Relief",
		"Response",
		"Ruling",
		"SC",
		"Saham",
		"Securities",
		"Segi",
		"Sejahtera",
		"Sekuriti",
		"Selidik",
		"Semula",
		"Senarai",
		"September",
		"Seruan",
		"Shariah",
		"Shariah-Compliant",
		"Simpanan",
		"Sistem",
		"Skim",
		"Soalan",
		"Sorotan",
		"Structure",
		"Suruhanjaya",
		"Swasta",
		"Syariah",
		"TH",
		"Tabung",
		"Tahun",
		"Takaful",
		"Tanah",
		"Tax",
		"Tinggi",
		"Wang",
	],
};

/**
 * Every capitalised word inside a sentence on "How to check a firm or scheme" (#321, CR321-10), in
 * its own words, without the quoted signs, in each language: as `SAVINGS_PROPER_NAMES`, the public
 * bodies, their registers, the sources' own titles, the months of the dates and the licence. The
 * page names no firm, platform or app, so a name not here fails, and so does a word here the page
 * no longer uses.
 */
export const CHECK_FIRM_PROPER_NAMES: Record<"en" | "ms", readonly string[]> = {
	en: [
		"About",
		"Administrator",
		"Advisory",
		"Alert",
		"BNM",
		"BY",
		"Bank",
		"Banks",
		"Beware",
		// Bursa Malaysia, which the Shariah list's line names, as the savings guide does (PM321-5).
		"Bursa",
		"CC",
		"Checker",
		"Commission",
		"Consumer",
		"Council",
		"December",
		"Deposit",
		"Directories",
		"Financial",
		"Fraud",
		"Insurance",
		"Insurans",
		"Investment",
		"Investor",
		// "Islamic bank", a kind of bank, in PIDM's line.
		"Islamic",
		"Labur",
		"Licensed",
		"List",
		"Malay",
		"Malaysia",
		"Member",
		"Negara",
		"PIDM",
		"PPA",
		"PRS",
		"Pension",
		"Persons",
		"Private",
		"Providers",
		"RM",
		"Registered",
		"Retirement",
		"SC",
		"Scams",
		"Schemes",
		"Sebelum",
		"Securities",
		"Semak",
		"Shariah",
		"Shariah-Compliant",
		"Shariah-compliant",
		"Structure",
		"System",
		// The SC's reminder, in the lead-in to its lines.
		"TIPU",
	],
	ms: [
		"Ahli",
		"Alert",
		"Amaran",
		"BNM",
		"BY",
		"Bank",
		"Beware",
		// Bursa Malaysia, as on the savings guide (PM321-5).
		"Bursa",
		"CC",
		"Checker",
		"Deposit",
		"Directories",
		"Disember",
		"Inggeris",
		"Insurans",
		"Investment",
		"Investor",
		// "bank Islam", a kind of bank, as PIDM's own Malay writes it (namesAFirm's exception).
		"Islam",
		"Kewangan",
		"Labur",
		"Licensed",
		"List",
		"Majlis",
		"Malaysia",
		"Mengenai",
		"Negara",
		"PIDM",
		"PPA",
		"PRS",
		"Patuh",
		"Pelabur",
		"Penasihat",
		"Pencen",
		"Pengguna",
		"Penipuan",
		"Persaraan",
		"Persons",
		"Providers",
		"RM",
		"Registered",
		"SC",
		"Scam",
		"Scams",
		"Sebelum",
		"Securities",
		"Sekuriti",
		"Semak",
		"Senarai",
		"Shariah-Compliant",
		"Sistem",
		"Skim",
		"Structure",
		"Suruhanjaya",
		"Swasta",
		"Syariah",
		// The SC's reminder, in the lead-in to its lines.
		"TIPU",
	],
};
