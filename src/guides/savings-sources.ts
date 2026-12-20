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
	/**
	 * A page no one at Petawang could open (#308, CR308-4): its host refuses the build's sandbox and
	 * the reviewers', and the owner hasn't opened it by hand yet. Its address is the research's, and
	 * the facts it backs rest on the research's indirect sources. The page shows no "Checked" date
	 * for it, and its `Article` citation has no `lastReviewed`: `checkedOn` is then only the day the
	 * address and its facts were last read against the research, never shown. Opening it by hand,
	 * and taking this away, is an owner question (builder notes).
	 */
	unopened?: true;
	/**
	 * The publisher's English name, where it isn't the one both languages share: KWSP is "EPF" in
	 * English (brand.md, Scheme names), as the EPF page's own source note names it (PM321-3).
	 */
	publisherEn?: string;
};

/** A source's publisher as a page in `lang` names it: "EPF" in English, "KWSP" in Malay. */
export const publisherIn = (
	source: { publisher: string; publisherEn?: string },
	lang: "en" | "ms",
) =>
	lang === "en" ? (source.publisherEn ?? source.publisher) : source.publisher;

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
 * banks and other firms BNM licenses. Linked, never copied. English only: BNM's Malay address,
 * `/bm/directories/`, redirects to this English page (`lang="en"`, CR308-9). Read 2026-12-12.
 */
export const BNM_DIRECTORIES = {
	publisher: "BNM",
	title: { en: "Directories", ms: "Directories" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.bnm.gov.my/directories/",
		ms: "https://www.bnm.gov.my/directories/",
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
 * untuk mendapatkan RM1,000 dalam bentuk wang tunai kecemasan (tahun 2021: 47%)"), under the title
 * the Malay title gives word for word. Both PDFs read 2026-12-12. The survey runs every three years.
 */
export const BNM_FCI_SURVEY = {
	publisher: "BNM",
	title: {
		en: "Financial Capability and Inclusion Demand Side Survey 2024",
		ms: "Kaji Selidik Keupayaan dan Rangkuman Kewangan dari Segi Permintaan bagi Tahun 2024",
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
 * ASNB's page for Amanah Saham Bumiputera 2 (source check row 3), for the Members Investment
 * Scheme: "Payment of Repurchase: On-the-spot, but for EPF Member's Investment Scheme, redemption
 * amount is payable to EPF only", and "EPF Members Investment Scheme: Yes". ASB's own page says
 * "None", so the guide says this only of "funds that allow it" (CR308-6). Same page in both
 * languages, as `ASNB_ASB`. Read 2026-12-12.
 */
export const ASNB_ASB2 = {
	publisher: "ASNB",
	title: {
		en: "Amanah Saham Bumiputera 2",
		ms: "Amanah Saham Bumiputera 2",
	},
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.asnb.com.my/product/amanah-saham-bumiputera-2",
		ms: "https://www.asnb.com.my/product/amanah-saham-bumiputera-2",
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
 * The Tabung Haji Act 1995 (Act 535): section 24, "Government's guarantee of payments"
 * (savings-instruments §4), withdrawals the fund can't meet are paid out of the Consolidated Fund;
 * and section 22, "Declaration of distributable profit", TH declares a profit for a period or year,
 * with the Minister's approval, only when the year's end shows the fund's assets cover what it owes.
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
 * withdrawals allowed, paid in cash up to RM10,000 a day per depositor at TH's counters or
 * Uniteller, and above that by telegraphic transfer at TH's branches. tabunghaji.gov.my is refused
 * by the build's sandbox and the reviewers' (CR308-4); the owner opened the page by hand on 13 Dec
 * 2026 and quoted those lines, which back the guide's "savings can be taken out" (the guide gives
 * no amount). Malay only, in both languages. The research's other TH page sits under /ms/, which the Malay launch switch's check
 * (`checkNoMalay`) reads as one of our own Malay addresses in the English head, so this one is used.
 */
export const TH_SAVINGS = {
	publisher: "TH",
	title: {
		en: "Pengeluaran dan Penutupan Akaun",
		ms: "Pengeluaran dan Penutupan Akaun",
	},
	onlyIn: "ms",
	checkedOn: "2026-12-13",
	href: {
		en: "https://www.tabunghaji.gov.my/pengeluaran-dan-penutupan-akaun",
		ms: "https://www.tabunghaji.gov.my/pengeluaran-dan-penutupan-akaun",
	},
	checkAgainBy: "2027-03-31",
} as const satisfies SavingsSource;

/**
 * Tabung Haji's answers on "Seruan Istito'ah" (savings-instruments §4, "Hajj queue savings level";
 * savings-round2-others row 23), dated 21 September 2026 (its file name and the PDF's creation
 * date; its text has none): a depositor keeps a minimum balance in the account at all times to
 * stay in the hajj queue, RM15,000 by 31 December 2028 (CR308-6). The guide gives no amount. assets.tabunghaji.gov.my is refused by the sandbox; the owner supplied the
 * PDF on 13 Dec 2026 and its text was read (what-you-own/sources/th-faq.txt). The title is the
 * PDF's own, "FAQ SERUAN ISTITO'AH - PELAN PERSEDIAAN HAJI", in title case, with the straight
 * apostrophe the guide uses for Istito'ah elsewhere (the PDF itself mixes both). Malay only.
 */
export const TH_ISTITOAH = {
	publisher: "TH",
	title: {
		en: "FAQ Seruan Istito'ah - Pelan Persediaan Haji",
		ms: "FAQ Seruan Istito'ah - Pelan Persediaan Haji",
	},
	onlyIn: "ms",
	dated: "2026-09-21",
	checkedOn: "2026-12-13",
	href: {
		en: "https://assets.tabunghaji.gov.my/uploads/Final_FAQ_Website_BM_21092026_6f697954af.pdf",
		ms: "https://assets.tabunghaji.gov.my/uploads/Final_FAQ_Website_BM_21092026_6f697954af.pdf",
	},
	checkAgainBy: "2027-03-31",
} as const satisfies SavingsSource;

/**
 * KWSP's answers on the 2024 account restructuring (savings-kwsp §2; source check rows 9 and 10):
 * Akaun Persaraan, Sejahtera and Fleksibel under 55, what each can be taken out for, and Akaun 55
 * and Akaun Emas from 55. kwsp.gov.my still answers 403 to the sandbox (CR308-4), so the owner
 * opened the English FAQ by hand and supplied it as a PDF on 13 Dec 2026 ("Final Version V1.1
 * (29042024)"; text in what-you-own/sources/kwsp-faq.txt). The guide's EPF lines follow it: Q3
 * (Persaraan not before 55), Q4 (Sejahtera's purposes, with insurance protection and age 50), Q5
 * (Fleksibel any time, on terms), Q8 (all three to Akaun 55 at 55; new contributions to Akaun
 * Emas for retirement at 60), Q20 (disability, death and leaving the country from all accounts)
 * and Q30 (the same dividend rate on all three). The Malay address is the research's twin of it.
 */
export const KWSP_ACCOUNTS = {
	publisher: "KWSP",
	publisherEn: "EPF",
	title: {
		en: "Account Restructuring FAQ",
		ms: "Soalan Lazim Penstrukturan Semula Akaun",
	},
	checkedOn: "2026-12-13",
	href: {
		en: "https://www.kwsp.gov.my/documents/d/guest/account-restructuring-faq-en",
		ms: "https://www.kwsp.gov.my/documents/d/guest/account-restructuring-faq-bm",
	},
	checkAgainBy: "2027-01-31",
} as const satisfies SavingsSource;

/**
 * KWSP's dividend page (epf-dividend-record.md; savings-kwsp §4): one dividend declared a year, the
 * same rate on every account, for Simpanan Konvensional and Simpanan Shariah apart. The guide only
 * says where it's published: it shows no rate. Still `unopened`: kwsp.gov.my answers 403 to the
 * sandbox, and the owner hasn't confirmed its facts. He did confirm, on 13 Dec 2026, that it has a
 * Malay page, "Dividen", at /ms/ (PM308-1), so the Malay page links that. An address under /ms/ on
 * KWSP's own host doesn't trip the launch switch's check (`checkNoMalay`): the English page's head
 * cites only `href.en`, and the check reads the bundle (`assets/`) only for the language switch's
 * code. TH's /ms/ page did, as it was Malay only, so its English page cited it too.
 */
export const KWSP_DIVIDEND = {
	publisher: "KWSP",
	publisherEn: "EPF",
	title: { en: "Dividend", ms: "Dividen" },
	unopened: true,
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.kwsp.gov.my/en/others/resource-centre/dividend",
		ms: "https://www.kwsp.gov.my/ms/lain-lain/sumber-maklumat/dividen",
	},
	checkAgainBy: "2027-03-31",
} as const satisfies SavingsSource;

/**
 * PTPTN, which runs SSPN (savings-instruments §7; source check row 8): a yearly dividend, announced
 * in the first half of the next year. The research gives no SSPN page, so its home page is linked.
 * It answered 200 to both reviewers on 2026-12-12 ("Portal Rasmi PTPTN", `lang="ms-MY"`, with
 * "SIMPAN SSPN" in its menu; CR308-4, PM308-1), though 403 to the build's sandbox: the fact it backs
 * here, that PTPTN runs SSPN, was read in the reviewer's copy. The yearly dividend's timing rests on
 * the source check's press sources (row 8). Malay only.
 */
export const PTPTN = {
	publisher: "PTPTN",
	title: {
		en: "Perbadanan Tabung Pendidikan Tinggi Nasional",
		ms: "Perbadanan Tabung Pendidikan Tinggi Nasional",
	},
	onlyIn: "ms",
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

/**
 * The SC's "About the SC" (CR308-6, PM308-4): the SC regulates the capital market, "all matters
 * relating to unit trust schemes" and private retirement schemes, and supervises the exchanges. Its
 * Malay page, "Mengenai SC", says the same. Both read 2026-12-12.
 */
export const SC_ABOUT = {
	publisher: "SC",
	title: { en: "About the SC", ms: "Mengenai SC" },
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.sc.com.my/about/about-the-sc",
		ms: "https://www.sc.com.my/bm/kenali-sc/mengenai-sc",
	},
	checkAgainBy: "2027-12-12",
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
 * Shariah Advisory Council's list of the Shariah-compliant securities listed on Bursa Malaysia, which
 * also shows Bursa Malaysia is the exchange they're listed on. The page itself says "periodically",
 * so the guide gives no frequency (CR308-6). Linked, never copied. Read 2026-12-12.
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
 * BNM and the SC's joint response of 16 December 2020 (savings-market §1.3; CR308-6): digital
 * assets are "not a payment instrument that is regulated by BNM and [do] not constitute money that
 * is legally accepted for the exchange of goods and services (not a legal tender) in Malaysia", and
 * the SC, "as the regulator of the capital market", has prescribed them as securities. BNM's Malay
 * address says the release is only in English, so the English one is linked twice. Read 2026-12-12.
 */
export const BNM_CRYPTO = {
	publisher: "BNM",
	title: {
		en: 'BNM and SC’s Joint Response on "Policy confusion over cryptocurrencies"',
		ms: 'BNM and SC’s Joint Response on "Policy confusion over cryptocurrencies"',
	},
	dated: "2020-12-16",
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.bnm.gov.my/-/bnm-and-sc-s-joint-response-on-policy-confusion-over-cryptocurrencies-",
		ms: "https://www.bnm.gov.my/-/bnm-and-sc-s-joint-response-on-policy-confusion-over-cryptocurrencies-",
	},
	checkAgainBy: "2027-12-12",
} as const satisfies SavingsSource;

/**
 * LHDN's tax relief page (pcb.md; docs/research/data/tax-ya2026.json): the reliefs for a year,
 * among them EPF contributions, PRS, SSPN's net deposit and, from YA2025, interest on a loan for a
 * first home with its sale and purchase agreement from 1 January 2025 to 31 December 2027 (s.46B,
 * `firstHomeLoanInterest`), each to its own limit; none for the other kinds. Read 2026-12-12 in the
 * code reviewer's copy of the English page, fetched that day (CR308-1, CR308-4); the build's
 * sandbox got 500. Checked again with each year's reliefs (Budget 2027 proposes changes, not yet
 * law), and by the end of YA2027, when the first-home window closes.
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
 * taxed. Both addresses answered 200 to the reviewers on 2026-12-12 (CR308-4, PM308-1); the Malay
 * one is LHDN's own Malay page, titled "Kadar Cukai Keuntungan Harta Tanah". The build's sandbox
 * got 500.
 */
export const LHDN_RPGT = {
	publisher: "LHDN",
	title: {
		en: "Real property gains tax rates",
		ms: "Kadar Cukai Keuntungan Harta Tanah",
	},
	checkedOn: "2026-12-12",
	href: {
		en: "https://www.hasil.gov.my/en/ckht/kadar-cukai-keuntungan-harta-tanah/",
		ms: "https://www.hasil.gov.my/ckht/kadar-cukai-keuntungan-harta-tanah/",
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

/**
 * The SC's Licensed and Registered Persons (source check row 32; #321): its public register of
 * licence holders and registered persons, published "pursuant to sections 77 and 79 of the Capital
 * Markets and Services Act 2007 to enable the public to ascertain whether he is dealing with a
 * licensed or registered person in relation to any regulated activity", including those "who are or
 * were previously licensed". Linked, never copied. English only: the SC's "BM version" link leads
 * to its Malay home page, which has no Malay twin of it. Read 2026-12-13.
 */
export const SC_LICENSED = {
	publisher: "SC",
	title: {
		en: "Licensed and Registered Persons",
		ms: "Licensed and Registered Persons",
	},
	checkedOn: "2026-12-13",
	href: {
		en: "https://www.sc.com.my/regulation/licensing/licensed-and-registered-persons",
		ms: "https://www.sc.com.my/regulation/licensing/licensed-and-registered-persons",
	},
	checkAgainBy: "2027-03-13",
} as const satisfies SavingsSource;

/**
 * The SC's "Beware of Scams" (#321): its "TIPU" reminder ("Tidak akan rugi", "Indah khabar dari
 * rupa", "Peluang hanya sekali", "Untung besar", each with its English gloss) and its
 * "Characteristics of Current Investment Scams Perpetrated", which "How to check a firm or scheme"
 * quotes word for word (`SC_SIGNS`). English only, as the SC's other pages: its Malay site has no
 * twin of it. Read 2026-12-13.
 */
export const SC_SCAMS = {
	publisher: "SC",
	title: { en: "Beware of Scams", ms: "Beware of Scams" },
	checkedOn: "2026-12-13",
	href: {
		en: "https://www.sc.com.my/investor-empowerment/scam",
		ms: "https://www.sc.com.my/investor-empowerment/scam",
	},
	checkAgainBy: "2027-03-13",
} as const satisfies SavingsSource;

/**
 * BNM's Financial Consumer Alert List (source check row 35; #321): "entities or schemes that may
 * falsely claim to be licensed, authorised, or regulated by Bank Negara Malaysia (BNM)", updated
 * "based on reports received from the public and BNM's assessments of those reports"; "if an entity
 * or scheme is not on the FCA List, or has been removed from it, this does not mean that it is
 * licensed or regulated by BNM". Its Malay page, "Senarai Amaran Pengguna Kewangan" (where
 * `/bm/financial-consumer-alert-list` leads, `lang="ms"`), says the same. Linked, never copied.
 * Both read 2026-12-13.
 */
export const BNM_ALERT_LIST = {
	publisher: "BNM",
	title: {
		en: "Financial Consumer Alert List",
		ms: "Senarai Amaran Pengguna Kewangan",
	},
	checkedOn: "2026-12-13",
	href: {
		en: "https://www.bnm.gov.my/financial-consumer-alert-list",
		ms: "https://www.bnm.gov.my/bm/pengguna-kewangan/senarai-amaran-pengguna-kewangan/",
	},
	checkAgainBy: "2027-03-13",
} as const satisfies SavingsSource;

/**
 * BNM's "Scams and Fraud" (#321): who may offer financial services ("Only financial institutions
 * i.e. banks, insurance companies and takaful operators as well as money changers, remittance
 * service providers and currency wholesalers … licensed by BNM"; "Capital market and investment
 * activities are regulated by Securities Commission Malaysia (SC)"), and the lines "How to check a
 * firm or scheme" quotes word for word (`BNM_SIGNS`). Its Malay page, "Scam dan Penipuan" (the
 * page's own BM link, `lang="ms"`), gives the same in Malay. Both read 2026-12-13.
 */
export const BNM_SCAMS = {
	publisher: "BNM",
	title: { en: "Scams and Fraud", ms: "Scam dan Penipuan" },
	checkedOn: "2026-12-13",
	href: {
		en: "https://www.bnm.gov.my/financial-consumers/scams-and-fraud/",
		ms: "https://www.bnm.gov.my/bm/pengguna-kewangan/scam-dan-penipuan/",
	},
	checkAgainBy: "2027-03-13",
} as const satisfies SavingsSource;

/**
 * PIDM's member banks (#321): "All commercial banks licensed under the Financial Services Act 2013
 * and all Islamic banks licensed under the Islamic Financial Services Act 2013, including locally
 * incorporated subsidiaries of foreign banks operating in Malaysia, are member banks of PIDM.
 * Membership in PIDM is compulsory", and they display its sign at their branches' entrance. Its
 * Malay page, "Bank Ahli", says the same. Linked, never copied: no bank is named on the page. Both
 * read 2026-12-13.
 */
export const PIDM_MEMBER_BANKS = {
	publisher: "PIDM",
	title: { en: "Member Banks", ms: "Bank Ahli" },
	checkedOn: "2026-12-13",
	href: {
		en: "https://www.pidm.gov.my/general/how-we-protect-you/member-banks",
		ms: "https://www.pidm.gov.my/my/general/how-we-protect-you/member-banks",
	},
	checkAgainBy: "2027-03-13",
} as const satisfies SavingsSource;

/**
 * KWSP's pages for its voluntary contributions (#321, "Your EPF accounts" on /epf), at the
 * addresses the research gives (savings-kwsp.md §3 and its source list; epf.md §7): i-Simpan (was
 * Self Contribution) and i-Topup (was Voluntary Excess), both renamed from 1 January 2026, i-Saraan
 * and i-Suri. kwsp.gov.my answers 403 to the sandbox (CR308-4), so each is `unopened`: the plain
 * lines that rest on them follow the research's reputable indirect sources (Bernama and The Star,
 * 31 Dec 2025 and 1 Jan 2026; MOF's press citation), and give no amount, rate, cap or age. The
 * research has no Malay address for them, so each English one is linked twice (an owner question:
 * the Malay pages' addresses). Checked again within three months, as KWSP's schemes changed in
 * January 2026.
 */
export const KWSP_I_SIMPAN = {
	publisher: "KWSP",
	publisherEn: "EPF",
	title: { en: "i-Simpan", ms: "i-Simpan" },
	unopened: true,
	checkedOn: "2026-12-13",
	href: {
		en: "https://www.kwsp.gov.my/en/member/savings/self-contribution",
		ms: "https://www.kwsp.gov.my/en/member/savings/self-contribution",
	},
	checkAgainBy: "2027-03-13",
} as const satisfies SavingsSource;

/** KWSP's i-Topup page (`KWSP_I_SIMPAN` says what these four are). */
export const KWSP_I_TOPUP = {
	publisher: "KWSP",
	publisherEn: "EPF",
	title: { en: "i-Topup", ms: "i-Topup" },
	unopened: true,
	checkedOn: "2026-12-13",
	href: {
		en: "https://www.kwsp.gov.my/en/member/savings/voluntary-excess",
		ms: "https://www.kwsp.gov.my/en/member/savings/voluntary-excess",
	},
	checkAgainBy: "2027-03-13",
} as const satisfies SavingsSource;

/** KWSP's i-Saraan page (`KWSP_I_SIMPAN` says what these four are). */
export const KWSP_I_SARAAN = {
	publisher: "KWSP",
	publisherEn: "EPF",
	title: { en: "i-Saraan", ms: "i-Saraan" },
	unopened: true,
	checkedOn: "2026-12-13",
	href: {
		en: "https://www.kwsp.gov.my/en/member/savings/i-saraan",
		ms: "https://www.kwsp.gov.my/en/member/savings/i-saraan",
	},
	checkAgainBy: "2027-03-13",
} as const satisfies SavingsSource;

/** KWSP's i-Suri page (`KWSP_I_SIMPAN` says what these four are). */
export const KWSP_I_SURI = {
	publisher: "KWSP",
	publisherEn: "EPF",
	title: { en: "i-Suri", ms: "i-Suri" },
	unopened: true,
	checkedOn: "2026-12-13",
	href: {
		en: "https://www.kwsp.gov.my/en/member/savings/i-suri",
		ms: "https://www.kwsp.gov.my/en/member/savings/i-suri",
	},
	checkAgainBy: "2027-03-13",
} as const satisfies SavingsSource;
