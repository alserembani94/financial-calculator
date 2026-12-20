// "How to check a firm or scheme" (#321, #301's resolution): the public registers it explains, by
// the body that keeps them, with the sources each section's facts rest on, and the warning signs it
// quotes from the SC and BNM, word for word, with their source. The words around them are in the
// wording modules (`CHECK_FIRM`); this module holds only what's the same in both languages or is
// the publishers' own words, so a register can't lose its link in one of them, and a quote is never
// rewritten. Registers are linked, never copied: no firm, platform or app is named here, and no
// list of Petawang's own (#301).
//
// Read by the build config through src/seo/pages.ts, so it imports only by relative paths.

import {
	BNM_ALERT_LIST,
	BNM_DIRECTORIES,
	BNM_SCAMS,
	PIDM_DEPOSITS,
	PIDM_MEMBER_BANKS,
	PPA_PROVIDERS,
	PPA_STRUCTURE,
	type SavingsSource,
	SC_ABOUT,
	SC_ALERT_LIST,
	SC_INVESTMENT_CHECKER,
	SC_LICENSED,
	SC_SCAMS,
	SC_SHARIAH_LIST,
} from "./savings-sources";

/**
 * The page's sections of registers, in its order, each a body that keeps them: its registers, in
 * order, each the source it links; and `sources`, the sources of the section's note and its
 * registers' lines, its registers first.
 */
export const FIRM_SECTIONS = {
	sc: {
		registers: {
			checker: SC_INVESTMENT_CHECKER,
			licensed: SC_LICENSED,
			alerts: SC_ALERT_LIST,
			shariah: SC_SHARIAH_LIST,
		},
		sources: [SC_ABOUT],
	},
	bnm: {
		registers: { directories: BNM_DIRECTORIES, alerts: BNM_ALERT_LIST },
		sources: [BNM_SCAMS],
	},
	pidm: {
		registers: { members: PIDM_MEMBER_BANKS },
		sources: [PIDM_DEPOSITS],
	},
	ppa: {
		registers: { providers: PPA_PROVIDERS },
		sources: [PPA_STRUCTURE, SC_ABOUT],
	},
} as const satisfies Record<
	string,
	{
		registers: Record<string, SavingsSource>;
		sources: readonly SavingsSource[];
	}
>;

export type FirmSection = keyof typeof FIRM_SECTIONS;
/** The registers of a section, by their keys. */
export type FirmRegister<S extends FirmSection> =
	keyof (typeof FIRM_SECTIONS)[S]["registers"];

/** The sections, in the page's order. */
export const SECTION_ORDER: readonly FirmSection[] = [
	"sc",
	"bnm",
	"pidm",
	"ppa",
];

/**
 * A warning sign as its publisher wrote it, in each page language: the publisher's own Malay
 * page's words where it has one, else the English (`inEnglish`), which the Malay page's lead-in
 * says is in English. Never Petawang's words.
 */
export interface QuotedSign {
	en: string;
	ms: string;
	/** On the Malay page too, the publisher's English: it has no Malay page with these words. */
	inEnglish?: true;
}

/**
 * The SC's own Malay names the page's words use (CR321-4): the Investment Checker's Malay name, as
 * its page heads it, and its "TIPU" reminder. The English page marks each as Malay (`lang="ms"`).
 */
export const MALAY_NAMES = /Semak Sebelum Labur|TIPU/gu;

/** A line of the SC's "TIPU" reminder: its Malay, and the English gloss the SC prints after it. */
export interface TipuLine {
	ms: string;
	gloss: string;
}

/**
 * The SC's "TIPU" reminder, on "Beware of Scams" (`SC_SCAMS`, read 2026-12-13): each Malay line
 * with its English gloss, as the SC prints them ("Tidak akan rugi (investment with guaranteed
 * profit)"). The Malay lines are the SC's own Malay, so the Malay page quotes them without the
 * glosses, and the English page marks them as Malay (`lang="ms"`, `tipuInEnglish`).
 */
export const SC_TIPU: readonly TipuLine[] = [
	{ ms: "Tidak akan rugi", gloss: "investment with guaranteed profit" },
	{ ms: "Indah khabar dari rupa", gloss: "too good to be true" },
	{ ms: "Peluang hanya sekali", gloss: "offer for a limited time only" },
	{ ms: "Untung besar", gloss: "huge returns/profit" },
];

/** A TIPU line as the SC prints it, and the English page quotes it: "Untung besar (huge returns/profit)". */
export const tipuInEnglish = (line: TipuLine) => `${line.ms} (${line.gloss})`;

/**
 * The SC's "Characteristics of Current Investment Scams Perpetrated" (`SC_SCAMS`, read again
 * 2026-12-13, CR321-1, PM321-1): every line but one, word for word, each without the list's
 * closing ";" or "and", and with the SC's own quotation marks and spacing as the page shows them
 * ("an “Limited Time Only”", "Shariah- compliant"). Left out: "Schemes are marketed via social
 * media platforms such as Telegram, Facebook, Whatsapp and Instagram", which names platforms
 * (#301: none is named, not even as an example); the lead-in says one line is left out, and why.
 * The first stops before its example ("For example, …"), which names an amount. The SC has no
 * Malay page with them (its /bm/ site has no scams page).
 */
export const SC_SIGNS: readonly QuotedSign[] = [
	"Promote non-existent investment schemes promising high returns with little or no risk within a short span of time.",
	"Request for money to be deposited into a personal bank account or bank account of an unrelated entity",
	"Schemes are promoted as an “Limited Time Only” opportunity",
	"Get victims to part with more money in the pretext of income tax payment and miscellaneous fees",
	"Investments are disguised as “Shariah- compliant” to attract investors",
	"Use of fake testimonies to lend credence and show that investors have gained the promised profit within the stipulated time",
	"Use fake certificates, invoices and payment receipts from authorities such as the Securities Commission Malaysia (SC), Companies Commission of Malaysia (CCM), Bank Negara Malaysia (BNM), Inland Revenue Board of Malaysia (LHDN)",
	"Use credentials of celebrities and prominent personalities to entice investors",
	"Pose as legitimate entities by using names, logos, credentials, website and other details of legitimate entities to promote bogus investment schemes.",
].map((en) => ({ en, ms: en, inEnglish: true }));

/**
 * BNM's words on "Scams and Fraud" (`BNM_SCAMS`, read 2026-12-13), each with its Malay twin on
 * "Scam dan Penipuan", word for word: "Verify information before you act", then "Illegal Internet
 * Investment Scheme": "How it's done?" (the second and third) and "How to detect it?" (the last).
 * Only warning signs (#301): BNM's steps for anyone who has been scammed aren't quoted (CR321-2);
 * the page links BNM's page for them.
 */
export const BNM_SIGNS: readonly QuotedSign[] = [
	{
		en: "Scammers may misuse BNM’s name, logo or officers to promote fake investments, request payments or obtain personal and banking information.",
		ms: "Penipu mungkin menyalahgunakan nama, logo atau pegawai BNM untuk mempromosikan pelaburan palsu, meminta bayaran atau memperoleh maklumat peribadi dan perbankan.",
	},
	{
		en: "Operators of illegal internet investment schemes lure unsuspecting victims to make on-line investments or receive investment advice online, by offering investment opportunities above a market rate of return and will claim that their schemes are at zero or very low risk.",
		ms: "Pengendali skim pelaburan internet haram memikat mangsa yang tidak curiga untuk membuat pelaburan dalam talian atau menerima nasihat pelaburan dalam talian, dengan menawarkan peluang pelaburan melebihi kadar pulangan pasaran dan akan mendakwa bahawa skim mereka berada pada risiko sifar atau sangat rendah.",
	},
	{
		en: "When questioned, most illegal operators will either claim to be foreign operators that do not require licenses from Malaysian regulators to operate their business, or claim that they already have the appropriate license from relevant authorities/regulators.",
		ms: "Apabila disoal, kebanyakan pengendali haram akan sama ada mendakwa sebagai pengendali asing yang tidak memerlukan lesen daripada pengawal selia Malaysia untuk mengendalikan perniagaan mereka, atau mendakwa bahawa mereka sudah mempunyai lesen yang sesuai daripada pihak berkuasa/pengawal selia yang berkaitan.",
	},
	{
		en: "Schemes which promise interest rates, returns or profits, which are much higher than the returns offered by licensed financial institutions for their deposits.",
		ms: "Skim yang menjanjikan kadar faedah, pulangan atau keuntungan, yang jauh lebih tinggi daripada pulangan yang ditawarkan oleh institusi kewangan berlesen untuk deposit mereka.",
	},
];

/**
 * The guide's sources, in the order the page first cites them: each section's registers and its
 * note's sources, then the warning signs' pages. Its "Sources" section and its `Article`'s
 * citations both come from this list (`GUIDE_SOURCES`).
 */
export const CHECK_FIRM_SOURCES: readonly SavingsSource[] = [
	...new Set<SavingsSource>([
		...SECTION_ORDER.flatMap((section) => [
			...Object.values<SavingsSource>(FIRM_SECTIONS[section].registers),
			...FIRM_SECTIONS[section].sources,
		]),
		SC_SCAMS,
		BNM_SCAMS,
	]),
];
