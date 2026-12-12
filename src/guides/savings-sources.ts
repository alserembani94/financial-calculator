// "Kinds of savings and investments" (#308): where each of its facts comes from. Each source is a
// public body's own page, with its publisher, title in each language, link in each language (its
// English one twice where the body has no Malay page), the day it was checked, and a "check again
// by" date: every source on this guide has one, so a build after it warns (`guideWarnings`) and a
// closed or merged scheme, or a rule that moved, is caught (#301). The facts themselves are the
// ones in docs/research/what-you-own-source-check.md and the savings research it checks
// (savings-instruments.md, savings-kwsp.md, savings-market-and-real-assets.md, savings-round2-*.md).
// Registers are linked, never copied. No platform, app or firm is a source: only public bodies and
// the official schemes (EPF, ASNB, Tabung Haji, PRS, SSPN).
//
// Read by the build config through src/seo/pages.ts, so it imports only by relative paths.

import type { CommitmentsSource } from "../commitments/sources";

/** A source of this guide: a published source that always has a "check again by" date. */
export type SavingsSource = CommitmentsSource & {
	checkAgainBy: string;
	/**
	 * The one language a source with a single page is in, when that's Malay (Tabung Haji's page):
	 * the English page says so, as the Malay page says when a source is in English only.
	 */
	onlyIn?: "ms";
	/** A source's own date, shown after its title (a press release's, a survey's year). */
	dated?: string;
};

/**
 * PIDM's answers on its Deposit Insurance System (source check row 22; savings-instruments §1, §3,
 * §5): deposits protected up to RM250,000 per depositor per member bank, Islamic and conventional
 * apart, interest or profit included; unit trusts, stocks and shares, and gold-related products and
 * accounts not protected. Its Malay page says the same, in Malay. Read 2026-12-12.
 */
export const PIDM_DEPOSITS = {
	publisher: "PIDM",
	title: { en: "Deposit Insurance System", ms: "Sistem Insurans Deposit" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.pidm.gov.my/general/faqs/deposit-insurance-system",
		ms: "https://www.pidm.gov.my/my/general/faqs/deposit-insurance-system",
	},
	checkAgainBy: "2027-12-12",
} as const satisfies SavingsSource;

/**
 * BNM's directories, where `bnm.gov.my/list-of-regulatees` now leads (source check row 34): the
 * banks and other firms BNM licenses. Linked, never copied. Read 2026-12-12, both languages.
 */
export const BNM_DIRECTORIES = {
	publisher: "BNM",
	// BNM's Malay page keeps the English heading.
	title: { en: "Directories", ms: "Directories" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.bnm.gov.my/directories/",
		ms: "https://www.bnm.gov.my/bm/directories/",
	},
	checkAgainBy: "2027-03-12",
} as const satisfies SavingsSource;

/**
 * BNM's Monthly Highlights and Statistics (source check row 5; savings-instruments, "Dated public
 * reference figures"): Table 2.1 has the average savings and fixed deposit rates. The guide only
 * says where they're published: it shows no rate. Malay title as BNM's page gives it. Read
 * 2026-12-12.
 */
export const BNM_MHS = {
	publisher: "BNM",
	title: {
		en: "Monthly Highlights & Statistics",
		ms: "Sorotan & Perangkaan Bulanan",
	},
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.bnm.gov.my/publications/mhs",
		ms: "https://www.bnm.gov.my/bm/publications/mhs",
	},
	checkAgainBy: "2027-01-31",
} as const satisfies SavingsSource;

/**
 * BNM's Annual Report 2024, Box 4, "Financial Capability and Inclusion Demand Side Survey 2024"
 * (source check row 28): "61% reporting difficulty to secure RM1,000 in emergency cash (2021:
 * 47%)". BNM's survey, not FEN's (#302). Its Malay box says the same ("61% melaporkan kesukaran
 * untuk mendapatkan RM1,000 dalam bentuk wang tunai kecemasan (tahun 2021: 47%)"). Both PDFs read
 * 2026-12-12. The survey runs every three years.
 */
export const BNM_FCI_SURVEY = {
	publisher: "BNM",
	title: {
		en: "Financial Capability and Inclusion Demand Side Survey 2024",
		ms: "Kaji Selidik Keupayaan dan Rangkuman Kewangan dari Segi Permintaan 2024",
	},
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.bnm.gov.my/documents/20124/17493532/ar2024_en_box4.pdf",
		ms: "https://www.bnm.gov.my/documents/20124/17493532/ar2024_bm_box4.pdf",
	},
	checkAgainBy: "2027-12-31",
} as const satisfies SavingsSource;

/**
 * BNM's 2011 release on the market value of motor vehicles (savings-market-and-real-assets §1.6):
 * from 1 August 2011 insurers and takaful operators advise on a private car's present market value
 * before cover is bought or renewed, shown on the renewal notice; motorcycles aren't in the
 * database. Malay: BNM's own Malay release, by the address BNM's page gives (it leads to the Malay
 * text). Read 2026-12-12.
 */
export const BNM_MOTOR_VALUE = {
	publisher: "BNM",
	title: {
		en: "Provision of Advice on Market Value of Motor Vehicles by Insurers and Takaful Operators",
		ms: "Keperluan untuk Penanggung Insurans dan Pengendali Takaful Memberikan Nasihat Mengenai Nilai Pasaran Kenderaan Bermotor",
	},
	dated: "2011-08-01",
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.bnm.gov.my/-/provision-of-advice-on-market-value-of-motor-vehicles-by-insurers-and-takaful-operators",
		ms: "https://www.bnm.gov.my/bm/-/provision-of-advice-on-market-value-of-motor-vehicles-by-insurers-and-takaful-operators",
	},
	checkAgainBy: "2027-12-12",
} as const satisfies SavingsSource;

/**
 * ASNB's page for Amanah Saham Bumiputera (savings-instruments §3; source check row 1): a
 * fixed-price fund at RM 1.00 a unit, repurchase paid on the spot with no charge, and its recent
 * distributions in a table (which this guide never copies). ASNB's site serves the same English
 * page in Malay, so it's linked twice. Read 2026-12-12.
 */
export const ASNB_ASB = {
	publisher: "ASNB",
	title: {
		en: "Amanah Saham Bumiputera",
		ms: "Amanah Saham Bumiputera",
	},
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.asnb.com.my/product/amanah-saham-bumiputera",
		ms: "https://www.asnb.com.my/product/amanah-saham-bumiputera",
	},
	checkAgainBy: "2027-03-31",
} as const satisfies SavingsSource;

/**
 * ASNB's "Ruling on ASB/ASN Investments" (savings-instruments §3, Shariah row): "The national fatwa
 * council and the state fatwa councils pronounce that the unit trust funds managed by PNB and its
 * dividends/bonuses are Harus." ASNB never calls them "Shariah-compliant", and neither does
 * Petawang (#301). English only, in both languages. Read 2026-12-12.
 */
export const ASNB_RULING = {
	publisher: "ASNB",
	title: {
		en: "Ruling on ASB/ASN Investments",
		ms: "Ruling on ASB/ASN Investments",
	},
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.asnb.com.my/hukum-pelaburan",
		ms: "https://www.asnb.com.my/hukum-pelaburan",
	},
	checkAgainBy: "2027-12-12",
} as const satisfies SavingsSource;

/**
 * The Tabung Haji Act 1995 (Act 535), section 24, "Government's guarantee of payments"
 * (savings-instruments §4): withdrawals the fund can't meet are paid out of the Consolidated Fund.
 * The English and Malay texts on the Attorney General's Chambers' site (LOM), both read 2026-12-12.
 * The reprint is old (savings-instruments, open question 2), so it's checked again within a year.
 */
export const TH_ACT = {
	publisher: "AGC",
	title: { en: "Tabung Haji Act 1995", ms: "Akta Tabung Haji 1995" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20535.pdf",
		ms: "https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/MY/Akta%20535.pdf",
	},
	checkAgainBy: "2027-12-12",
} as const satisfies SavingsSource;

/**
 * Tabung Haji's page on taking savings out and closing an account (savings-round2-others row 22):
 * withdrawals allowed, paid in cash up to a daily cap or by transfer. tabunghaji.gov.my is refused
 * by the build's sandbox: the address is the research's, unchecked here (#308 builder notes), and
 * its facts rest on the source check's reputable indirect sources (row 6). Malay only, in both
 * languages. The research's other TH page sits under /ms/, which the Malay launch switch's check
 * (`checkNoMalay`) reads as one of our own Malay addresses in the English head, so this one is used.
 */
export const TH_SAVINGS = {
	publisher: "TH",
	title: {
		en: "Pengeluaran dan Penutupan Akaun",
		ms: "Pengeluaran dan Penutupan Akaun",
	},
	onlyIn: "ms",
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.tabunghaji.gov.my/pengeluaran-dan-penutupan-akaun",
		ms: "https://www.tabunghaji.gov.my/pengeluaran-dan-penutupan-akaun",
	},
	checkAgainBy: "2027-03-31",
} as const satisfies SavingsSource;

/**
 * KWSP's answers on the 2024 account restructuring (savings-kwsp §2; source check rows 9 and 10):
 * Akaun Persaraan, Sejahtera and Fleksibel under 55, what each can be taken out for, and Akaun 55
 * and Akaun Emas from 55. kwsp.gov.my answers 403 to the build's sandbox: the addresses are the
 * research's, in English and Malay, unchecked here (#308 builder notes).
 */
export const KWSP_ACCOUNTS = {
	publisher: "KWSP",
	title: {
		en: "Account Restructuring FAQ",
		ms: "Soalan Lazim Penstrukturan Semula Akaun",
	},
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.kwsp.gov.my/documents/d/guest/account-restructuring-faq-en",
		ms: "https://www.kwsp.gov.my/documents/d/guest/account-restructuring-faq-bm",
	},
	checkAgainBy: "2027-01-31",
} as const satisfies SavingsSource;

/**
 * KWSP's dividend page (epf-dividend-record.md; savings-kwsp §4): one dividend declared a year, the
 * same rate on every account, for Simpanan Konvensional and Simpanan Shariah apart. The guide only
 * says where it's published: it shows no rate. Unchecked here, as `KWSP_ACCOUNTS`; English only.
 */
export const KWSP_DIVIDEND = {
	publisher: "KWSP",
	title: { en: "Dividend", ms: "Dividend" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.kwsp.gov.my/en/others/resource-centre/dividend",
		ms: "https://www.kwsp.gov.my/en/others/resource-centre/dividend",
	},
	checkAgainBy: "2027-03-31",
} as const satisfies SavingsSource;

/**
 * PTPTN, which runs SSPN (savings-instruments §7; source check row 8): a yearly dividend, announced
 * in the first half of the next year. ptptn.gov.my answers 403 to the build's sandbox and the
 * research gives no SSPN page, so its home page is linked, unchecked here (#308 builder notes).
 */
export const PTPTN = {
	publisher: "PTPTN",
	title: {
		en: "Perbadanan Tabung Pendidikan Tinggi Nasional",
		ms: "Perbadanan Tabung Pendidikan Tinggi Nasional",
	},
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.ptptn.gov.my/",
		ms: "https://www.ptptn.gov.my/",
	},
	checkAgainBy: "2027-05-31",
} as const satisfies SavingsSource;

/**
 * PPA's "Structure of PRS" (source check row 19; savings-instruments §6): anyone aged 18 and over;
 * 70% of each contribution in sub-account A, not available before retirement, and 30% in
 * sub-account B; funds conventional or Shariah-based. English only. Read 2026-12-12.
 */
export const PPA_STRUCTURE = {
	publisher: "PPA",
	title: { en: "Structure of PRS", ms: "Structure of PRS" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.ppa.my/about-prs/structure-of-prs/",
		ms: "https://www.ppa.my/about-prs/structure-of-prs/",
	},
	checkAgainBy: "2027-12-12",
} as const satisfies SavingsSource;

/**
 * PPA's "PRS FAQs" (source check row 20): withdrawals from sub-account B a year after joining, once
 * a calendar year, with an 8% tax penalty, and none for housing or healthcare or from 55; PRS isn't
 * guaranteed and has no statutory minimum dividend. English only. Read 2026-12-12.
 */
export const PPA_FAQ = {
	publisher: "PPA",
	title: { en: "PRS FAQs", ms: "PRS FAQs" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.ppa.my/about-prs/prs-faqs/",
		ms: "https://www.ppa.my/about-prs/prs-faqs/",
	},
	checkAgainBy: "2027-12-12",
} as const satisfies SavingsSource;

/** PPA's "PRS Tax Relief" (savings-instruments §6): contributions count for tax relief. Read 2026-12-12. */
export const PPA_TAX_RELIEF = {
	publisher: "PPA",
	title: { en: "PRS Tax Relief", ms: "PRS Tax Relief" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.ppa.my/joining-prs/prs-tax-relief/",
		ms: "https://www.ppa.my/joining-prs/prs-tax-relief/",
	},
	checkAgainBy: "2027-01-31",
} as const satisfies SavingsSource;

/**
 * PPA's list of PRS providers (source check row 21), at the address `ppa.my/prs-providers/` leads
 * to. Linked, never copied: no provider is named on the page. Read 2026-12-12.
 */
export const PPA_PROVIDERS = {
	publisher: "PPA",
	title: { en: "PRS Providers", ms: "PRS Providers" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.ppa.my/prs-fund/list-of-schemes-funds/prs-providers/",
		ms: "https://www.ppa.my/prs-fund/list-of-schemes-funds/prs-providers/",
	},
	checkAgainBy: "2027-03-12",
} as const satisfies SavingsSource;

/** The SC's Investment Checker (source check row 30): whether a firm may offer investments. Read 2026-12-12. */
export const SC_INVESTMENT_CHECKER = {
	publisher: "SC",
	title: { en: "Investment Checker", ms: "Investment Checker" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.sc.com.my/investment-checker",
		ms: "https://www.sc.com.my/investment-checker",
	},
	checkAgainBy: "2027-03-12",
} as const satisfies SavingsSource;

/** The SC's Investor Alert List (source check row 31): unauthorised firms, websites and people. Read 2026-12-12. */
export const SC_ALERT_LIST = {
	publisher: "SC",
	title: { en: "Investor Alert List", ms: "Investor Alert List" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.sc.com.my/investor-alert-list",
		ms: "https://www.sc.com.my/investor-alert-list",
	},
	checkAgainBy: "2027-03-12",
} as const satisfies SavingsSource;

/**
 * The SC's List of Shariah-Compliant Securities (source check row 33; savings-market §1.1): its
 * Shariah Advisory Council's list, twice a year, on the last Friday of May and November. Linked,
 * never copied. Read 2026-12-12.
 */
export const SC_SHARIAH_LIST = {
	publisher: "SC",
	title: {
		en: "List of Shariah-Compliant Securities",
		ms: "List of Shariah-Compliant Securities",
	},
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.sc.com.my/development/icm/icm-publications/list-of-shariah-compliant-securities",
		ms: "https://www.sc.com.my/development/icm/icm-publications/list-of-shariah-compliant-securities",
	},
	checkAgainBy: "2027-03-12",
} as const satisfies SavingsSource;

/**
 * The SC's List of Registered Digital Asset Exchanges (savings-market §1.3): digital currencies and
 * tokens are securities, and exchanges must be registered. Linked, never copied: no exchange is
 * named on the page. Read 2026-12-12.
 */
export const SC_DAX_LIST = {
	publisher: "SC",
	title: {
		en: "List of Registered Digital Asset Exchanges",
		ms: "List of Registered Digital Asset Exchanges",
	},
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.sc.com.my/regulation/guidelines/recognizedmarkets/list-of-registered-digital-asset-exchanges",
		ms: "https://www.sc.com.my/regulation/guidelines/recognizedmarkets/list-of-registered-digital-asset-exchanges",
	},
	checkAgainBy: "2027-03-12",
} as const satisfies SavingsSource;

/**
 * LHDN's tax relief page (pcb.md; data/tax-ya2026.json): the reliefs for a year, among them EPF,
 * PRS and SSPN's net deposits, each to its own limit; none for the other kinds. hasil.gov.my answers
 * 500 to the build's sandbox: the addresses are pcb.md's, unchecked here (#308 builder notes).
 * Checked again with each year's reliefs (Budget 2027 proposes changes, not yet law).
 */
export const LHDN_RELIEFS = {
	publisher: "LHDN",
	title: { en: "Tax relief", ms: "Pelepasan cukai" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.hasil.gov.my/en/individu/pelepasan-cukai/",
		ms: "https://www.hasil.gov.my/individu/pelepasan-cukai/",
	},
	checkAgainBy: "2027-01-31",
} as const satisfies SavingsSource;

/**
 * LHDN's real property gains tax rates (savings-market §1.5): a gain on selling property can be
 * taxed. The research's address, unchecked here (hasil.gov.my answers 500); English only.
 */
export const LHDN_RPGT = {
	publisher: "LHDN",
	title: {
		en: "Real property gains tax rates",
		ms: "Real property gains tax rates",
	},
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.hasil.gov.my/en/ckht/kadar-cukai-keuntungan-harta-tanah/",
		ms: "https://www.hasil.gov.my/en/ckht/kadar-cukai-keuntungan-harta-tanah/",
	},
	checkAgainBy: "2027-01-31",
} as const satisfies SavingsSource;

/**
 * The national figure "Available now" shows (#301, source check row 28): the share of Malaysians
 * who said they'd find it difficult to get RM 1,000 in emergency cash, in 2024 and 2021. A dated
 * national fact, never a signal or a measure of anyone's own money.
 */
export const EMERGENCY_CASH = {
	/** RM 1,000.00, in sen. */
	amount: 100_000,
	year: 2024,
	share: 61,
	earlierYear: 2021,
	earlierShare: 47,
	source: BNM_FCI_SURVEY,
} as const;

/**
 * PIDM's deposit insurance limit (source check row 22): RM 250,000.00 per depositor at each member
 * bank, in sen.
 */
export const PIDM_LIMIT = {
	amount: 25_000_000,
	source: PIDM_DEPOSITS,
} as const;

/**
 * ASNB's fixed-price funds' price, RM 1.00 a unit (savings-instruments §3), in sen: a price, never
 * a rate.
 */
export const ASNB_FIXED_PRICE = { amount: 100, source: ASNB_ASB } as const;
