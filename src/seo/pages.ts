/**
 * The page registry: the one source for every page's SEO text (spec #27 §6.1).
 *
 * How a page gets SEO: add an entry to `pagesFor`. From #30 on, the build reads this registry
 * and does the rest: the page's head shell, its sitemap line, its share card and its `llms.txt`
 * line (spec #27 §6). Once it does, nothing else writes a title, a description or a meta tag.
 *
 * - The site origin is written once, in `ORIGIN` (origin.ts). A move to another domain changes
 *   that line.
 * - A year in any string comes from `LATEST_YEAR`, never typed, so a new year of rules updates
 *   the text with it. Each string is still one whole sentence, for translation (`docs/brand.md`).
 * - The unit tests hold every entry to the limits: title and description length, the card's
 *   name and line length, the words `docs/brand.md` avoids, and the shape of paths and files.
 */

import { WHO, type Who } from "../about/who";
// The list pages' intro, their description (#166).
import { ARTICLE_WORDS } from "../articles/words";
// A relative path, not `#/breakdown`: the build config reads this file too (seo-shells.ts).
import {
	EPF_SOURCE,
	lhdnSource,
	PERKESO_SOURCE,
	type Source,
} from "../breakdown/sources";
import { LATEST_YEAR, type Year } from "../breakdown/years";
// The guides' sources (#224), the same records the pages cite.
import {
	CCRIS_PARTICIPANTS,
	CCRIS_REPORT,
	type CommitmentsSource,
	ECCRIS_FAQ,
	HP_CONSUMER_GUIDE,
	PERSONAL_FINANCING_PD,
} from "../commitments/sources";
// "Your EPF accounts" on the EPF page (#321): its sources, after the scheme's own.
import { EPF_ACCOUNTS_SOURCES } from "../education/epf-accounts";
// "How to check a firm or scheme" (#321): its sources, in the order the page cites them.
import { CHECK_FIRM_SOURCES } from "../guides/check-a-firm";
// "Kinds of savings and investments" (#308): its sources, in the order the page cites them.
import { SAVINGS_GUIDE_SOURCES } from "../guides/savings-kinds";
import { publisherIn } from "../guides/savings-sources";
import { type Lang, LOCALE, pageHref } from "../site/language";
// The source titles and publishers the pages show, in each language (#110), for citations (#113).
import { SITE_WORDS } from "../site/words";
// "How tax relief works"'s sources (#334), LHDN's, as the Tax relief page links them.
import {
	TAX_ACT,
	TAX_ACT_890,
	TAX_PUBLIC_RULING,
	TAX_REFUND_PAGE,
	TAX_RELIEFS_PAGE,
} from "../tax/sources";
// What you own's households' ratios (#313), BNM's, checked again when the next FSR is due.
import { FSR_2025_H2 } from "../what-you-own/sources";
import { ORIGIN } from "./origin";
import { GUIDE_IDS, type GuideId, SCHEMES, type SchemeId } from "./page-ids";
import { ogTitle, pageTitle, SITE_NAME } from "./titles";

export {
	DEDUCTION_GUIDES,
	type DeductionGuideId,
	GUIDE_IDS,
	type GuideId,
	LOAN_GUIDES,
	type LoanGuideId,
	SAVINGS_GUIDES,
	type SavingsGuideId,
	SCHEMES,
	type SchemeId,
} from "./page-ids";
/**
 * The site's origin (origin.ts), and its name, as `og:site_name` and the end of every title
 * (titles.ts).
 */
export { ORIGIN, SITE_NAME };

/** The licence of the rules data and the education text (docs/licence.md): CC BY 4.0. */
export const LICENSE = "https://creativecommons.org/licenses/by/4.0/";
/** The attribution CC BY 4.0 asks for: the site name and its host. */
export const ATTRIBUTION = `${SITE_NAME}, ${new URL(ORIGIN).host}`;

/** The English pages' language, matching `I18nProvider locale="en-MY"`. A Malay page's is `ms-MY`. */
export const LANGUAGE = "en-MY";

/** The text on a share card's picture (spec #27 §5.1). */
export interface Card {
	/** The page's name, in sentence case. At most 24 characters. None on the default card. */
	name?: string;
	/** The headline. At most 60 characters on a page's own card. */
	line: string;
	/** The line under the headline on a page that describes rules: "Using 2026 rules." */
	rules?: string;
	/** `og:image:alt` and `twitter:image:alt`. */
	alt: string;
	/** The tagline under the wordmark, in the card's language. None means English's. */
	tagline?: string;
}

/** A page's share strings. Without `line` and `alt`, the page shows the site default card. */
export interface OgText extends Partial<Card> {
	/** `og:title`: the title without the site name, as chat apps cut long titles. */
	title: string;
	/**
	 * A page's own card picture, a 1200×630 PNG, shown instead of a card drawn from the text: an
	 * article's own image (#168). `alt` is still its alt text.
	 */
	image?: Uint8Array;
}

/** One page's SEO text. */
export interface PageEntry {
	id: string;
	/** The page's language: its shell's `<html lang>`. None means English. */
	lang?: Lang;
	/** The page's address. None for the not-found page, which has no stable address. */
	path?: string;
	/** The head shell's file in `dist/`. */
	file: string;
	/** `<title>`, ending with the site name. At most 60 characters. */
	title: string;
	/** The meta description and `og:description`. At most 155 characters. */
	description: string;
	og: OgText;
	/** The page's JSON-LD, if any. */
	jsonLd?: JsonLd;
	/** `<meta name="robots">`. None means index, follow. */
	robots?: "noindex";
	/** The date the page's rules or text last changed (YYYY-MM-DD), never the build date. */
	dateModified?: string;
	/** More for the page's `llms.txt` line, after its description: the sources it rests on. */
	llms?: string;
	/**
	 * Static HTML for the shell's `#app`: an article's text, and only an article's (ADR-0009).
	 * Every other page's `#app` stays empty, and the app replaces this when it mounts.
	 */
	body?: string;
}

/** A JSON-LD document: plain data, serialised by the build. */
export type JsonLd = { [key: string]: JsonValue };
type JsonValue = string | number | boolean | null | JsonValue[] | JsonLd;

/** The shape of a page's path: it joins the origin in the canonical and the sitemap (#30, #32). */
export const SAFE_PATH = /^\/[a-z0-9/-]*$/;

/** A real calendar day as YYYY-MM-DD, the sitemap's `lastmod` format (#32). */
export function isRealDay(date: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
	const day = new Date(`${date}T00:00:00Z`);
	// 2026-02-30 parses as 2 March, so the day must come back unchanged.
	return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(date);
}

/** An absolute address on this site. */
export function absolute(path: string): string {
	return `${ORIGIN}${path}`;
}

/** The site default card: the brand's one line, no page name (spec #27 §5.3). */
export const DEFAULT_CARD: Card = {
	line: "Petawang maps your money using Malaysia's public rules and benchmarks.",
	alt: "Petawang: your money, mapped. Petawang maps your money using Malaysia's public rules and benchmarks.",
};

/** The brand's tagline in Malay (docs/brand.md, "Malay voice"), under the wordmark on every Malay card. */
export const MALAY_TAGLINE = "Peta wang anda.";

/** The Malay pages' default card (#113): the one line in Malay, under the Malay tagline. */
export const MALAY_DEFAULT_CARD: Card = {
	line: "Petawang memetakan wang anda berdasarkan peraturan dan penanda aras awam Malaysia.",
	alt: "Petawang: peta wang anda. Petawang memetakan wang anda berdasarkan peraturan dan penanda aras awam Malaysia.",
	tagline: MALAY_TAGLINE,
};

/** Each language's default card. */
export const DEFAULT_CARDS: Record<Lang, Card> = {
	en: DEFAULT_CARD,
	ms: MALAY_DEFAULT_CARD,
};

/** The file name of a language's default card: `default`, and `ms-default` in Malay (#113). */
export function defaultCardId(lang: Lang): string {
	return lang === "en" ? "default" : `${lang}-default`;
}

/** The line under a card's headline on a page that describes rules, in each language. */
const RULES_LINE: Record<Lang, (year: number) => string> = {
	en: (year) => `Using ${year} rules.`,
	ms: (year) => `Menggunakan peraturan tahun ${year}.`,
};

/** A sentence, its full stop dropped, ending with the rules' year: for a card's alt text. */
const WITH_RULES: Record<Lang, (sentence: string, year: number) => string> = {
	en: (sentence, year) =>
		`${sentence.replace(/\.$/, "")}, using ${year} rules.`,
	ms: (sentence, year) =>
		`${sentence.replace(/\.$/, "")}, menggunakan peraturan tahun ${year}.`,
};

/**
 * A page's title inside an alt text's sentence ("Petawang: kadar caruman KWSP di Malaysia."): in
 * Malay, from a small letter, as the other Malay alts are (QA113-2). An acronym's capitals stay.
 * English titles stay as written.
 */
function inSentence(title: string, lang: Lang): string {
	return lang === "ms" && !/^[A-Z]{2}/.test(title)
		? `${title.charAt(0).toLowerCase()}${title.slice(1)}`
		: title;
}

/** The site's node's `@id`, which every page's node is part of. */
export const WEBSITE_ID = `${ORIGIN}/#website`;
const SALARY_PATH = "/salary";
const ABOUT_PATH = "/about";
const ARTICLES_PATH = "/articles";
/** The publisher's node: one `@id`, which the site, every Article and the About page point at. */
export const PUBLISHER_ID = `${ORIGIN}${ABOUT_PATH}#publisher`;

/**
 * Where a page's JSON-LD names its own share card (#168): the build puts the card's address in
 * its place when it writes the shell (seo-shells.ts), as the address holds the card's hash.
 */
export const OWN_CARD = "petawang:own-card";

/**
 * Who publishes the site (#39), in every page's graph: the owner's choice in src/about/who.ts,
 * with only what /about says, its name and the page that says it. Until the owner has said, or
 * if they name no one, it's the "Petawang" organisation (spec #27 §12 item 8).
 */
export function publisherNode(who: Who | null = WHO): JsonLd {
	const named = who?.publisher;
	return {
		"@type": named?.type ?? "Organization",
		"@id": PUBLISHER_ID,
		name: named?.name ?? SITE_NAME,
		url: absolute(ABOUT_PATH),
		// The owner's public profile, which /about links, when they've named themselves.
		...(named && who?.profile ? { sameAs: who.profile.href } : {}),
	};
}

/** A reference to the publisher's node. */
export const PUBLISHER: JsonLd = { "@id": PUBLISHER_ID };

/**
 * The languages of a page's graph (#113): its page's `lang`, and whether the build has the Malay
 * pages (`both`), when the site, one node shared by every page, is in both languages.
 */
export interface GraphLang {
	lang: Lang;
	both: boolean;
}

/** An English page's graph in a build without the Malay pages. */
const ENGLISH_ONLY: GraphLang = { lang: "en", both: false };

/**
 * The site and its publisher, at the head of every page's graph (spec #27 §4.1, #39). The WebSite
 * node is one `@id` on every page, so with the Malay pages built it names both languages, on the
 * English pages and the Malay ones alike; without them it is en-MY, as before (#113).
 */
function siteNodes(who: Who | null, { lang, both }: GraphLang): JsonLd[] {
	return [
		{
			"@type": "WebSite",
			"@id": WEBSITE_ID,
			url: absolute("/"),
			name: SITE_NAME,
			inLanguage: both ? [LOCALE.en, LOCALE.ms] : LOCALE[lang],
			publisher: PUBLISHER,
		},
		publisherNode(who),
	];
}

/**
 * A page's JSON-LD: the site and its publisher (`siteNodes`), then the page's own `node`. For the
 * pages the build adds from their own records, the articles and their list (article-seo.ts).
 */
export function pageGraph(
	node: JsonLd,
	who: Who | null,
	graph: GraphLang,
): JsonLd {
	return {
		"@context": "https://schema.org",
		"@graph": [...siteNodes(who, graph), node],
	};
}

/** "Requires JavaScript.", the WebApplications' `browserRequirements`, in each language. */
const NEEDS_SCRIPT: Record<Lang, string> = {
	en: "Requires JavaScript.",
	ms: "Memerlukan JavaScript.",
};

/**
 * A calculator page's graph: the site and the page as a `WebApplication` (spec #27 §4.1, #68).
 * `path` is the English page's; a Malay page's address and node are under /ms.
 */
function appJsonLd(
	path: string,
	name: string,
	description: string,
	who: Who | null,
	graph: GraphLang,
): JsonLd {
	const { lang } = graph;
	const url = absolute(pageHref(lang, path));
	return {
		"@context": "https://schema.org",
		"@graph": [
			...siteNodes(who, graph),
			{
				"@type": "WebApplication",
				"@id": `${url}#app`,
				name,
				url,
				description,
				applicationCategory: "FinanceApplication",
				operatingSystem: "Any",
				browserRequirements: NEEDS_SCRIPT[lang],
				isAccessibleForFree: true,
				inLanguage: LOCALE[lang],
				isPartOf: { "@id": WEBSITE_ID },
			},
		],
	};
}

/** The Salary page's own words in each language: its description, card and app name. */
interface CalculatorText {
	description: (year: number) => string;
	name: string;
	line: string;
	/** The card's alt text, before the rules' year. */
	alt: string;
	/** The `WebApplication`'s name. */
	app: string;
}

const SALARY_TEXT: Record<Lang, CalculatorText> = {
	en: {
		description: (year) =>
			`See where a monthly salary goes in Malaysia: EPF, SOCSO, EIS, PCB, take-home and what your employer pays, using ${year} rules. Your money, mapped.`,
		name: "Salary",
		line: "See where each ringgit goes, from EPF to income tax.",
		alt: "Petawang: salary take-home calculator for Malaysia. See where each ringgit goes, from EPF to income tax.",
		app: "Petawang salary take-home calculator",
	},
	ms: {
		description: (year) =>
			`Ke mana perginya gaji bulanan: KWSP, PERKESO, SIP, PCB, gaji bersih dan apa yang majikan anda bayar, menggunakan peraturan tahun ${year}. ${MALAY_TAGLINE}`,
		name: "Gaji",
		line: "Ke mana perginya setiap ringgit, dari KWSP hingga cukai.",
		alt: "Petawang: kalkulator gaji bersih untuk Malaysia. Ke mana perginya setiap ringgit, dari KWSP hingga cukai.",
		app: "Kalkulator gaji bersih Petawang",
	},
};

/** The Salary page's entry, in a language. */
function salaryEntry(
	year: number,
	who: Who | null,
	graph: GraphLang,
): PageEntry {
	const { lang } = graph;
	const text = SALARY_TEXT[lang];
	const description = text.description(year);
	return {
		id: "salary",
		path: SALARY_PATH,
		file: "salary.html",
		title: pageTitle("salary", lang),
		description,
		og: {
			title: ogTitle("salary", lang),
			name: text.name,
			line: text.line,
			rules: RULES_LINE[lang](year),
			alt: WITH_RULES[lang](text.alt, year),
		},
		jsonLd: appJsonLd(SALARY_PATH, text.app, description, who, graph),
	};
}

const MAP_PATH = "/map";

/**
 * The day Your map's data or text last changed (#68): the projection data files' last check
 * (docs/research/data, `checkedOn`), the page's first release, and its text as the overview
 * (#423). Its `dateModified`; a test fails when a data file is checked later than this.
 */
const MAP_UPDATED = "2027-01-02";

/** Your map's own words in each language (#68, #113). */
const MAP_TEXT: Record<
	Lang,
	Omit<CalculatorText, "description"> & { description: string }
> = {
	// The overview since #419 (#423): what it brings together, as llms.txt lists it. Malay drafts
	// for the specialist pass.
	en: {
		description:
			"See your figures from Salary, Commitments, What you own and Tax relief on one screen, as each page shows them. Everything stays on your device.",
		name: "Your map",
		line: "Your figures from the other pages, on one screen.",
		alt: "Petawang: Your map. Your figures from the other pages, on one screen.",
		app: "Petawang money overview",
	},
	ms: {
		description:
			"Angka anda daripada Gaji, Komitmen, Harta anda dan Pelepasan cukai dalam satu skrin, sama seperti di setiap halaman itu. Semuanya kekal pada peranti anda.",
		name: "Peta anda",
		line: "Angka anda daripada halaman lain, dalam satu skrin.",
		alt: "Petawang: peta anda. Angka anda daripada halaman lain, dalam satu skrin.",
		app: "Gambaran keseluruhan kewangan Petawang",
	},
};

/** Your map's entry (#68). Indexed: the empty state explains the page, and nothing personal is sent. */
function mapEntry(year: number, who: Who | null, graph: GraphLang): PageEntry {
	const { lang } = graph;
	const text = MAP_TEXT[lang];
	return {
		id: "map",
		path: MAP_PATH,
		file: "map.html",
		title: pageTitle("map", lang),
		description: text.description,
		og: {
			title: ogTitle("map", lang),
			name: text.name,
			line: text.line,
			rules: RULES_LINE[lang](year),
			alt: WITH_RULES[lang](text.alt, year),
		},
		jsonLd: appJsonLd(MAP_PATH, text.app, text.description, who, graph),
		dateModified: MAP_UPDATED,
		// llms.txt lists the English pages only, so its text stays English (#113).
		...(lang === "en"
			? {
					llms: "Sources: BNM and PIDM (Left after commitments), EPF's dividend record and Retirement Income Adequacy figures and DOSM's consumer price index (EPF retirement savings), and the Income Tax Act 1967, LHDN's Form TP1 notes and Public Ruling 7/2025 (Tax relief this year).",
				}
			: {}),
	};
}

const COMMITMENTS_PATH = "/commitments";

/** The day Commitments' text last changed (#218): its `dateModified`. */
const COMMITMENTS_UPDATED = "2027-01-02";

/**
 * Commitments' own words in each language (#218): the page's intro and drawer line
 * (docs/research/commitments-copy.md, §1 and §2), as its description and card.
 */
const COMMITMENTS_TEXT: Record<
	Lang,
	Omit<CalculatorText, "description"> & { description: string }
> = {
	en: {
		description:
			"List your loans, cards and other monthly payments, with a total for each group. What you enter stays on your device.",
		name: "Commitments",
		line: "Loans and other monthly payments against your take-home.",
		alt: "Petawang: Commitments. Loans and other monthly payments against your take-home.",
		app: "Petawang commitments list",
	},
	ms: {
		description:
			"Senaraikan pinjaman, kad kredit dan bayaran bulanan lain anda, bersama jumlah bagi setiap kumpulan. Apa yang anda masukkan kekal pada peranti anda.",
		name: "Komitmen",
		line: "Pinjaman dan bayaran bulanan lain berbanding gaji bersih.",
		alt: "Petawang: komitmen. Pinjaman dan bayaran bulanan lain berbanding gaji bersih.",
		app: "Senarai komitmen Petawang",
	},
};

/** Commitments' entry (#218). Indexed: the empty page explains itself, and nothing personal is sent. */
function commitmentsEntry(who: Who | null, graph: GraphLang): PageEntry {
	const { lang } = graph;
	const text = COMMITMENTS_TEXT[lang];
	return {
		id: "commitments",
		path: COMMITMENTS_PATH,
		file: "commitments.html",
		title: pageTitle("commitments", lang),
		description: text.description,
		og: {
			title: ogTitle("commitments", lang),
			name: text.name,
			line: text.line,
			alt: text.alt,
		},
		jsonLd: appJsonLd(COMMITMENTS_PATH, text.app, text.description, who, graph),
		dateModified: COMMITMENTS_UPDATED,
	};
}

const TAX_RELIEF_PATH = "/tax-relief";

/** The day Tax relief's text last changed (#326): its `dateModified`. */
const TAX_RELIEF_UPDATED = "2027-01-02";

/**
 * Tax relief's own words in each language (#326, docs/research/tax-relief-copy.md §16): its
 * description names the year whose rules are law, and its card the Tools card's line.
 */
const TAX_RELIEF_TEXT: Record<Lang, CalculatorText> = {
	en: {
		description: (year) =>
			`Add up your tax reliefs for ${year} against each limit, and see an estimate of what could come back when you file. What you enter stays on your device.`,
		name: "Tax relief",
		line: "Your tax reliefs against each limit, and a possible refund.",
		alt: "Petawang: Tax relief. Your tax reliefs against each limit, and a possible refund.",
		app: "Petawang tax relief estimate",
	},
	ms: {
		description: (year) =>
			`Pelepasan cukai anda bagi tahun ${year} berbanding setiap had, dan anggaran bayaran balik semasa mengisi borang cukai. Semuanya kekal pada peranti anda.`,
		name: "Pelepasan cukai",
		// Copy §16's line is 71 characters, past a card's 60: "anda" and "setiap" are left out.
		line: "Pelepasan cukai berbanding had, dan anggaran bayaran balik.",
		alt: "Petawang: pelepasan cukai. Pelepasan cukai anda berbanding setiap had, dan anggaran bayaran balik.",
		app: "Anggaran pelepasan cukai Petawang",
	},
};

/** Tax relief's entry (#326). Indexed: the page explains itself without a salary, and sends nothing. */
function taxReliefEntry(
	year: number,
	who: Who | null,
	graph: GraphLang,
): PageEntry {
	const { lang } = graph;
	const text = TAX_RELIEF_TEXT[lang];
	const description = text.description(year);
	return {
		id: "tax-relief",
		path: TAX_RELIEF_PATH,
		file: "tax-relief.html",
		title: pageTitle("tax-relief", lang),
		description,
		og: {
			title: ogTitle("tax-relief", lang),
			name: text.name,
			line: text.line,
			alt: text.alt,
		},
		jsonLd: appJsonLd(TAX_RELIEF_PATH, text.app, description, who, graph),
		dateModified: TAX_RELIEF_UPDATED,
		// llms.txt lists the English pages only, so its text stays English (#113).
		...(lang === "en"
			? {
					llms: "Sources: the Income Tax Act 1967, LHDN's Form TP1 notes and Public Ruling 7/2025.",
				}
			: {}),
	};
}

const WHAT_YOU_OWN_PATH = "/what-you-own";

/** The day What you own's text last changed (#307): its `dateModified` (copy §17). */
const WHAT_YOU_OWN_UPDATED = "2026-12-13";

/**
 * What you own's own words in each language (#307): its name is copy §1's, its description, card
 * line, alt text and app name drafts (what-you-own-copy.md §17).
 */
const WHAT_YOU_OWN_TEXT: Record<
	Lang,
	Omit<CalculatorText, "description"> & { description: string }
> = {
	en: {
		description:
			"List what you have in accounts, schemes and investments, and the things you own, each as at its own month. What you enter stays on your device.",
		name: "What you own",
		line: "Savings, investments and things you own.",
		alt: "Petawang: What you own. Savings, investments and things you own.",
		app: "Petawang what you own list",
	},
	ms: {
		description:
			"Senaraikan nilai akaun, skim, pelaburan dan barang milik anda, setiap satu pada bulannya sendiri. Apa yang anda masukkan kekal pada peranti anda.",
		name: "Harta anda",
		line: "Simpanan, pelaburan dan barang milik anda.",
		alt: "Petawang: harta anda. Simpanan, pelaburan dan barang milik anda.",
		app: "Senarai harta Petawang",
	},
};

/** What you own's entry (#307). Indexed: the page explains itself with nothing added, and sends nothing. */
function whatYouOwnEntry(who: Who | null, graph: GraphLang): PageEntry {
	const { lang } = graph;
	const text = WHAT_YOU_OWN_TEXT[lang];
	return {
		id: "what-you-own",
		path: WHAT_YOU_OWN_PATH,
		file: "what-you-own.html",
		title: pageTitle("what-you-own", lang),
		description: text.description,
		og: {
			title: ogTitle("what-you-own", lang),
			name: text.name,
			line: text.line,
			alt: text.alt,
		},
		jsonLd: appJsonLd(
			WHAT_YOU_OWN_PATH,
			text.app,
			text.description,
			who,
			graph,
		),
		dateModified: WHAT_YOU_OWN_UPDATED,
	};
}

const SIMULATOR_PATH = "/simulator";

/** The day the Simulator's text last changed (#317): its `dateModified`. */
const SIMULATOR_UPDATED = "2026-12-13";

/**
 * The Simulator's own words in each language (#317): its card line is copy §1's; its description,
 * card name ("Retirement simulator", so the Malay card's differs from the English), alt text and app
 * name are drafts (what-you-own-copy.md §27).
 */
const SIMULATOR_TEXT: Record<
	Lang,
	Omit<CalculatorText, "description"> & { description: string }
> = {
	en: {
		description:
			"Try a retirement age and a salary increase on what you've added on What you own, in today's money. What you enter stays on your device.",
		name: "Retirement simulator",
		line: "Try a retirement age and your own figures.",
		alt: "Petawang: Retirement simulator. Try a retirement age and your own figures.",
		app: "Petawang retirement simulator",
	},
	ms: {
		description:
			"Cuba umur persaraan dan kenaikan gaji yang berbeza berdasarkan Harta anda, dalam nilai wang hari ini. Apa yang anda masukkan kekal pada peranti anda.",
		name: "Simulator persaraan",
		line: "Cuba umur persaraan berbeza dengan angka anda sendiri.",
		alt: "Petawang: simulator persaraan. Cuba umur persaraan berbeza dengan angka anda sendiri.",
		app: "Simulator persaraan Petawang",
	},
};

/** The Simulator's entry (#317). Indexed: it explains itself with nothing added, and sends nothing. */
function simulatorEntry(who: Who | null, graph: GraphLang): PageEntry {
	const { lang } = graph;
	const text = SIMULATOR_TEXT[lang];
	return {
		id: "simulator",
		path: SIMULATOR_PATH,
		file: "simulator.html",
		title: pageTitle("simulator", lang),
		description: text.description,
		og: {
			title: ogTitle("simulator", lang),
			name: text.name,
			line: text.line,
			alt: text.alt,
		},
		jsonLd: appJsonLd(SIMULATOR_PATH, text.app, text.description, who, graph),
		dateModified: SIMULATOR_UPDATED,
		// llms.txt lists the English pages only, so its text stays English (#113).
		...(lang === "en"
			? {
					llms: "Sources: EPF's dividend record and Retirement Income Adequacy figures, DOSM's consumer price index and wage survey, and the published records of ASNB, Tabung Haji, SSPN and BNM's savings rates.",
				}
			: {}),
	};
}

/** Who publishes each scheme's rules: the same values as the Salary screen's sources and /rules.json. */
export function schemeSource(scheme: SchemeId, year: Year): Source {
	if (scheme === "epf") return EPF_SOURCE;
	if (scheme === "pcb") return lhdnSource(year);
	return PERKESO_SOURCE;
}

/** The day an education page's rules or text last changed (spec #27 §4.4): its `dateModified`. */
const EDUCATION_UPDATED: Record<SchemeId, string> = {
	// 2027's rules added, and every scheme's source checked for the year.
	epf: "2027-01-02",
	socso: "2027-01-02",
	eis: "2027-01-02",
	pcb: "2027-01-02",
};
/** The day the education pages were first published. */
const EDUCATION_PUBLISHED = "2026-12-06";

/** One education page's own words; the rest of its entry is built the same way for each. */
interface EducationText {
	/** The page's h1 and the `Article`'s headline: plain name, acronym, then the Malay name. */
	headline: string;
	/** The card's page name. */
	name: string;
	/** The card's line, at most 60 characters. */
	line: string;
	description: (year: number) => string;
}

const EDUCATION: Record<Lang, Record<SchemeId, EducationText>> = {
	en: {
		epf: {
			headline: "Employees Provident Fund (EPF, or KWSP)",
			name: "EPF rates",
			line: "What you and your employer pay into EPF each month.",
			description: (year) =>
				`What you and your employer pay into the Employees Provident Fund (EPF) each month in Malaysia, and the age rules, using ${year} rules.`,
		},
		socso: {
			headline: "Social Security (SOCSO, or PERKESO)",
			name: "SOCSO rates",
			line: "What you and your employer pay for SOCSO each month.",
			description: (year) =>
				`What you and your employer pay for Social Security (SOCSO) each month in Malaysia, the contribution table and the age rules, using ${year} rules.`,
		},
		eis: {
			headline: "Employment Insurance (EIS, or SIP)",
			name: "EIS rates",
			line: "What you and your employer pay for EIS each month.",
			description: (year) =>
				`What you and your employer pay for Employment Insurance (EIS) each month in Malaysia, the contribution table and the age rules, using ${year} rules.`,
		},
		pcb: {
			headline: "Income tax (PCB)",
			name: "Income tax",
			line: "How income tax is taken from a salary each month.",
			description: (year) =>
				`How income tax (PCB) is taken from a monthly salary in Malaysia: the reliefs and tax rates it uses, and who pays it to LHDN, using ${year} rules.`,
		},
	},
	// The Malay pages' own words (#113). The headlines are the pages' Malay h1s
	// (src/education/wording.ms.ts; a test holds them equal).
	ms: {
		epf: {
			headline: "Kumpulan Wang Simpanan Pekerja (KWSP, atau EPF)",
			name: "Kadar KWSP",
			line: "Jumlah caruman KWSP anda dan majikan setiap bulan.",
			description: (year) =>
				`Jumlah caruman anda dan majikan kepada Kumpulan Wang Simpanan Pekerja (KWSP) setiap bulan, dan syarat umurnya, menggunakan peraturan tahun ${year}.`,
		},
		socso: {
			headline: "Keselamatan Sosial (PERKESO, atau SOCSO)",
			name: "Kadar PERKESO",
			line: "Jumlah caruman PERKESO anda dan majikan setiap bulan.",
			description: (year) =>
				`Jumlah caruman anda dan majikan untuk Keselamatan Sosial (PERKESO) setiap bulan, jadualnya dan syarat umurnya, menggunakan peraturan tahun ${year}.`,
		},
		eis: {
			headline: "Sistem Insurans Pekerjaan (SIP, atau EIS)",
			name: "Kadar SIP",
			line: "Jumlah caruman SIP anda dan majikan setiap bulan.",
			description: (year) =>
				`Jumlah caruman anda dan majikan untuk Sistem Insurans Pekerjaan (SIP) setiap bulan, jadualnya dan syarat umurnya, menggunakan peraturan tahun ${year}.`,
		},
		pcb: {
			headline: "Cukai pendapatan (PCB)",
			name: "Cukai pendapatan",
			line: "Cara cukai pendapatan dipotong daripada gaji setiap bulan.",
			description: (year) =>
				`Cara cukai pendapatan (PCB) dipotong daripada gaji bulanan: pelepasan dan kadarnya, dan siapa membayarnya kepada LHDN, menggunakan peraturan tahun ${year}.`,
		},
	},
};

/** An education page's h1, which its `Article`'s headline repeats. */
export function headline(scheme: SchemeId, lang: Lang = "en"): string {
	return EDUCATION[lang][scheme].headline;
}

/**
 * An education page's graph (spec #27 §4.4): the site, and the page as an `Article`, with only
 * what the page shows: its h1 as the headline, its sources with their checked dates, its licence
 * line and its update date. `publisher` is the site's publisher node (#39).
 */
export function articleJsonLd(
	scheme: SchemeId,
	description: string,
	year: Year,
	who: Who | null = WHO,
	graph: GraphLang = ENGLISH_ONLY,
): JsonLd {
	const { lang } = graph;
	const url = absolute(pageHref(lang, `/${scheme}`));
	const source = schemeSource(scheme, year);
	return {
		"@context": "https://schema.org",
		"@graph": [
			...siteNodes(who, graph),
			{
				"@type": "Article",
				"@id": `${url}#article`,
				url,
				headline: headline(scheme, lang),
				description,
				inLanguage: LOCALE[lang],
				datePublished: EDUCATION_PUBLISHED,
				dateModified: EDUCATION_UPDATED[scheme],
				// The same node as the WebSite's publisher, which /about describes (#39).
				publisher: PUBLISHER,
				// One per publisher, as the page's sources list them. The source is a page or a
				// document on the publisher's site; `lastReviewed` is the day Petawang checked it.
				// Named as the page's screen names it, in its language: in Malay on a Malay page
				// (#110, #113). In English, the same words as /rules.json's (a test holds them so).
				citation: [
					{
						"@type": "WebPage",
						name: SITE_WORDS[lang].sourceTitle(source.id, year),
						url: source.href,
						publisher: {
							"@type": "Organization",
							name: SITE_WORDS[lang].sourcePublisher(source.id),
						},
						lastReviewed: source.checkedOn,
					},
					// The EPF page's "Your EPF accounts" sources (#321), as its source notes name them.
					...(scheme === "epf" ? EPF_ACCOUNTS_SOURCES : []).map((s) => ({
						"@type": "WebPage",
						name: s.title[lang],
						url: s.href[lang],
						publisher: { "@type": "Organization", name: publisherIn(s, lang) },
						// A page no one could open (`unopened`) has no day it was reviewed.
						...(s.unopened ? {} : { lastReviewed: s.checkedOn }),
					})),
				],
				license: LICENSE,
				isPartOf: { "@id": WEBSITE_ID },
			},
		],
	};
}

function educationEntry(
	scheme: SchemeId,
	year: number,
	who: Who | null,
	graph: GraphLang,
): PageEntry {
	const { lang } = graph;
	const text = EDUCATION[lang][scheme];
	const title = ogTitle(scheme, lang);
	const description = text.description(year);
	return {
		id: scheme,
		path: `/${scheme}`,
		file: `${scheme}.html`,
		title: pageTitle(scheme, lang),
		description,
		og: {
			title,
			name: text.name,
			line: text.line,
			rules: RULES_LINE[lang](year),
			alt: `Petawang: ${inSentence(title, lang)}. ${WITH_RULES[lang](text.line, year)}`,
		},
		jsonLd: articleJsonLd(scheme, description, year as Year, who, graph),
		dateModified: EDUCATION_UPDATED[scheme],
	};
}

/** The day each guide's text or sources last changed: its `dateModified`. */
const GUIDE_UPDATED: Record<GuideId, string> = {
	ccris: "2026-12-11",
	interest: "2026-12-11",
	// Its figures follow LATEST_YEAR (`reliefsGuideFigures`), so its text changes with each new
	// year file: bump this date when a new tax year is added (CR334-9).
	reliefs: "2027-01-02",
	// Its sources opened by the owner, the EPF line corrected and "On this page" (#308, 13 Dec).
	"savings-and-investments": "2026-12-13",
	"check-a-firm": "2026-12-13",
};
/** The day each guide was first published. */
const GUIDE_PUBLISHED: Record<GuideId, string> = {
	ccris: "2026-12-11",
	interest: "2026-12-11",
	reliefs: "2026-12-12",
	"savings-and-investments": "2026-12-12",
	"check-a-firm": "2026-12-13",
};

/**
 * A guide's source: with its own date (`dated`), the one language of a source with a single Malay
 * page (`onlyIn`), and whether no one could open it (`unopened`, #308), as `SavingsSource` says.
 */
export type GuideSource = CommitmentsSource & {
	dated?: string;
	onlyIn?: "ms";
	unopened?: true;
	publisherEn?: string;
};

/**
 * Each guide's sources, in the order the page lists them: the one list behind both the page's
 * source notes and its `Article`'s citations. A source with its own date shows it after its title.
 * A source with a "check again by" date makes a build after that day warn (`guideWarnings`, #225).
 */
export const GUIDE_SOURCES: Record<GuideId, readonly GuideSource[]> = {
	ccris: [CCRIS_REPORT, ECCRIS_FAQ, CCRIS_PARTICIPANTS],
	interest: [HP_CONSUMER_GUIDE, PERSONAL_FINANCING_PD],
	reliefs: [
		TAX_ACT,
		TAX_ACT_890,
		TAX_PUBLIC_RULING,
		TAX_RELIEFS_PAGE,
		TAX_REFUND_PAGE,
	],
	"savings-and-investments": SAVINGS_GUIDE_SOURCES,
	"check-a-firm": CHECK_FIRM_SOURCES,
};

/**
 * What a build warns about in the guides' sources (#225, spec #205 "Time-sensitive dates"): each
 * source whose "check again by" date is before `today` (YYYY-MM-DD, Malaysia's day), naming the
 * guide and the source. A warning, never an error, as an article's passed date is (#144): the page
 * stays true as written, and Atif checks it against the law as it stands.
 */
export function guideWarnings(today: string): string[] {
	return (
		[...Object.entries(GUIDE_SOURCES), ...Object.entries(SECTION_SOURCES)] as [
			GuideId | keyof typeof SECTION_SOURCES,
			readonly GuideSource[],
		][]
	).flatMap(([guide, list]) =>
		list
			.filter(
				(source) =>
					source.checkAgainBy !== undefined && source.checkAgainBy < today,
			)
			.map(
				(source) =>
					`guides: /${guide}: the "check again by" date of its source "${source.title.en}", ${source.checkAgainBy}, has passed. Check the page against the law as it stands, then set a new date in ${GUIDE_SOURCES_FILE[guide]}.`,
			),
	);
}

/**
 * The sources of the tools' reference figures that have a "check again by" date, by page, with the
 * file each is kept in (#313): What you own's households' ratios, from BNM's yearly FSR.
 */
export const TOOL_SOURCES = {
	"what-you-own": {
		file: "src/what-you-own/sources.ts",
		sources: [FSR_2025_H2],
	},
} as const satisfies Record<
	string,
	{ file: string; sources: readonly GuideSource[] }
>;

/**
 * What a build warns about in the tools' sources (#313), as `guideWarnings` does for the guides':
 * each source whose "check again by" date is before `today`, naming the page and the source. A
 * warning, never an error: the figure stays as published until Atif checks for a newer edition.
 */
export function toolWarnings(today: string): string[] {
	return Object.entries(TOOL_SOURCES).flatMap(([page, { file, sources }]) =>
		sources
			.filter((source) => source.checkAgainBy < today)
			.map(
				(source) =>
					`tools: /${page}: the "check again by" date of its source "${source.title.en}, ${source.issue.en}", ${source.checkAgainBy}, has passed. Check for a newer edition, then set a new date in ${file}.`,
			),
	);
}

/**
 * The sources of a guide section on an education page (#321): "Your EPF accounts" on /epf, which
 * the Guides link to. A build after a "check again by" date warns, as for a guide's
 * (`guideWarnings`).
 */
export const SECTION_SOURCES = {
	"epf#your-epf-accounts": EPF_ACCOUNTS_SOURCES,
} as const;

/** Where each guide's sources are kept, for `guideWarnings`: the Loans and credit guides' are Commitments'. */
const GUIDE_SOURCES_FILE: Record<
	GuideId | keyof typeof SECTION_SOURCES,
	string
> = {
	"epf#your-epf-accounts": "src/guides/savings-sources.ts",
	ccris: "src/commitments/sources.ts",
	interest: "src/commitments/sources.ts",
	reliefs: "src/tax/sources.ts",
	"savings-and-investments": "src/guides/savings-sources.ts",
	"check-a-firm": "src/guides/savings-sources.ts",
};

/**
 * One guide's own words (copy §14 and §15): its h1 (the `Article`'s headline), description, and
 * card. The card's line is the drawer's line for the page (copy §1). "How loan interest works"'s
 * description is a shorter draft (#225): the copy's runs past the 155-character limit, and its
 * dates would put a calendar "2026" and "2027" where only the rules' year and "not law" may be.
 * "How tax relief works"' words are docs/research/tax-relief-copy.md §16's (#334).
 */
const GUIDES: Record<
	Lang,
	Record<
		GuideId,
		{
			headline: string;
			description: string;
			line: string;
			/** The card's name, when the headline is longer than a card's 24 characters (#225). */
			card?: string;
			/**
			 * What the licence doesn't cover, for a guide that quotes others' words, as its licence
			 * line says it (#321, CR321-7): its `Article`'s `copyrightNotice`.
			 */
			notice?: string;
		}
	>
> = {
	en: {
		ccris: {
			headline: "What is CCRIS?",
			description:
				"What Bank Negara Malaysia's credit record holds, who can see it, and how to check your own for free.",
			line: "Bank Negara Malaysia's record of loans",
		},
		interest: {
			headline: "How loan interest works",
			description:
				"On the balance or flat rate: how each charges interest, what changed for car and personal loans, and what paying off early saves.",
			line: "On the balance or flat rate",
		},
		reliefs: {
			headline: "How tax relief works",
			description:
				"Relief, rebate and donation: how each lowers income tax, what PCB already counts, what Form TP1 is, and when reliefs are claimed.",
			line: "Relief, rebate and donation",
		},
		"savings-and-investments": {
			headline: "Kinds of savings and investments",
			// Draft (#308): the headline is 32 characters, past the card's 24.
			card: "Savings and investments",
			// Draft (#308).
			description:
				"What each kind of savings and investment is, what moves its value, who oversees it, and when money can be taken out, grouped by access.",
			line: "What each kind is, and who oversees it",
		},
		"check-a-firm": {
			headline: "How to check a firm or scheme",
			// Draft (#321): the headline is 29 characters, past the card's 24.
			card: "Check a firm or scheme",
			// Draft (#321).
			description:
				"The public registers kept by the SC, BNM, PIDM and PPA: what each tells you about a firm or scheme, and the warning signs the SC and BNM describe.",
			line: "The public registers, and what each tells you",
			// As the page's licence line (CHECK_FIRM.licence), an owner question (copy §26).
			notice:
				"The warning signs quoted from the SC and BNM are theirs, and not shared under CC BY 4.0.",
		},
	},
	ms: {
		ccris: {
			headline: "Apa itu CCRIS?",
			description:
				"Apa yang terkandung dalam rekod kredit Bank Negara Malaysia, siapa yang boleh melihatnya, dan cara menyemak rekod sendiri secara percuma.",
			line: "Rekod pinjaman Bank Negara Malaysia",
		},
		interest: {
			headline: "Cara faedah pinjaman dikira",
			// Draft (#225): the headline is 27 characters, past the card's 24.
			card: "Cara faedah dikira",
			description:
				"Atas baki atau kadar rata: cara setiap satu mengenakan faedah, perubahan bagi pinjaman kereta dan peribadi, dan penjimatan jika pinjaman dijelaskan awal.",
			line: "Atas baki atau kadar rata",
		},
		// Exactly 24 characters, so the card needs no shorter name (copy §16).
		reliefs: {
			headline: "Memahami pelepasan cukai",
			description:
				"Pelepasan, rebat dan derma: cara setiap satu mengurangkan cukai, apa yang sudah dikira oleh PCB, apa itu Borang TP1, dan bila pelepasan dituntut.",
			line: "Pelepasan, rebat dan derma",
		},
		"savings-and-investments": {
			headline: "Jenis simpanan dan pelaburan",
			// Draft (#308): the headline is 28 characters, past the card's 24.
			card: "Simpanan dan pelaburan",
			// Draft (#308), written from the meaning.
			description:
				"Penerangan setiap jenis simpanan dan pelaburan: apa yang mempengaruhi nilainya, siapa yang mengawal selianya dan bila wang boleh dikeluarkan.",
			line: "Apa itu setiap jenis dan siapa yang mengawal selianya",
		},
		"check-a-firm": {
			headline: "Cara menyemak syarikat atau skim",
			// Draft (#321): the headline is 32 characters, past the card's 24.
			card: "Semak syarikat atau skim",
			// Draft (#321), written from the meaning.
			description:
				"Daftar awam SC, BNM, PIDM dan PPA: apa yang ditunjukkan oleh setiap daftar tentang syarikat atau skim, serta tanda amaran yang diterangkan oleh SC dan BNM.",
			line: "Daftar awam dan apa yang ditunjukkan oleh setiap daftar",
			notice:
				"Tanda amaran yang dipetik daripada SC dan BNM ialah hak cipta mereka dan tidak dikongsi di bawah CC BY 4.0.",
		},
	},
};

/** A guide's h1, which its `Article`'s headline repeats. */
export function guideHeadline(guide: GuideId, lang: Lang = "en"): string {
	return GUIDES[lang][guide].headline;
}

/**
 * A guide's graph, as an education page's (`articleJsonLd`): the site, and the page as an
 * `Article` with its h1, its sources with the days they were checked, its licence and its dates.
 * Each source is named as the page names it, in the page's language.
 */
export function guideJsonLd(
	guide: GuideId,
	description: string,
	who: Who | null = WHO,
	graph: GraphLang = ENGLISH_ONLY,
): JsonLd {
	const { lang } = graph;
	const url = absolute(pageHref(lang, `/${guide}`));
	return {
		"@context": "https://schema.org",
		"@graph": [
			...siteNodes(who, graph),
			{
				"@type": "Article",
				"@id": `${url}#article`,
				url,
				headline: guideHeadline(guide, lang),
				description,
				inLanguage: LOCALE[lang],
				datePublished: GUIDE_PUBLISHED[guide],
				dateModified: GUIDE_UPDATED[guide],
				publisher: PUBLISHER,
				citation: GUIDE_SOURCES[guide].map((source) => ({
					"@type": "WebPage",
					name: source.title[lang],
					url: source.href[lang],
					publisher: {
						"@type": "Organization",
						// As the page's source notes name it, in its language ("EPF", "KWSP").
						name: publisherIn(source, lang),
					},
					// A page no one could open (`unopened`, #308) has no day it was reviewed.
					...(source.unopened ? {} : { lastReviewed: source.checkedOn }),
				})),
				license: LICENSE,
				// The quoted words a guide doesn't license (#321).
				...(GUIDES[lang][guide].notice
					? { copyrightNotice: GUIDES[lang][guide].notice }
					: {}),
				isPartOf: { "@id": WEBSITE_ID },
			},
		],
	};
}

function guideEntry(
	guide: GuideId,
	who: Who | null,
	graph: GraphLang,
): PageEntry {
	const { lang } = graph;
	const text = GUIDES[lang][guide];
	const title = ogTitle(guide, lang);
	return {
		id: guide,
		path: `/${guide}`,
		file: `${guide}.html`,
		title: pageTitle(guide, lang),
		description: text.description,
		og: {
			title,
			name: text.card ?? text.headline,
			line: text.line,
			// A title that's a question ends its own sentence; any other takes a full stop.
			alt: `Petawang: ${inSentence(title, lang)}${title.endsWith("?") ? "" : "."} ${text.line}.`,
		},
		jsonLd: guideJsonLd(guide, text.description, who, graph),
		dateModified: GUIDE_UPDATED[guide],
	};
}

/** The day /about's text last changed (#39): its `dateModified`. */
const ABOUT_UPDATED = "2026-12-07";

/**
 * /about's graph (#39): the site, its publisher, and the page as an `AboutPage` that is part of
 * the site, with its h1 as the name and its update date.
 */
export function aboutJsonLd(
	description: string,
	who: Who | null = WHO,
	graph: GraphLang = ENGLISH_ONLY,
): JsonLd {
	const { lang } = graph;
	const url = absolute(pageHref(lang, ABOUT_PATH));
	return {
		"@context": "https://schema.org",
		"@graph": [
			...siteNodes(who, graph),
			{
				"@type": "AboutPage",
				"@id": `${url}#page`,
				url,
				name: ogTitle("about", lang),
				description,
				inLanguage: LOCALE[lang],
				dateModified: ABOUT_UPDATED,
				publisher: PUBLISHER,
				isPartOf: { "@id": WEBSITE_ID },
			},
		],
	};
}

/** /about's own words in each language. */
const ABOUT_TEXT: Record<
	Lang,
	{ description: string; name: string; line: string; alt: string }
> = {
	en: {
		description:
			"What Petawang is and isn't, where its rules come from, how its figures are worked out and checked, and what happens to what you enter.",
		name: "About",
		line: "What Petawang is, and how its figures are worked out.",
		alt: "Petawang: about Petawang and how it works things out.",
	},
	ms: {
		description:
			"Apa itu Petawang dan batasannya, dari mana peraturannya datang, cara angkanya dikira dan disemak, dan apa yang berlaku kepada maklumat yang anda masukkan.",
		name: "Tentang",
		line: "Apa itu Petawang, dan cara angkanya dikira.",
		alt: "Petawang: tentang Petawang dan cara pengiraannya.",
	},
};

function aboutEntry(who: Who | null, graph: GraphLang): PageEntry {
	const { lang } = graph;
	const { description, name, line, alt } = ABOUT_TEXT[lang];
	return {
		id: "about",
		path: ABOUT_PATH,
		file: "about.html",
		title: pageTitle("about", lang),
		description,
		og: {
			title: ogTitle("about", lang),
			name,
			line,
			alt: `${alt} ${line}`,
		},
		jsonLd: aboutJsonLd(description, who, graph),
		dateModified: ABOUT_UPDATED,
	};
}

/**
 * The list pages, /articles and /ms/articles (#166): their titles, with the list's intro as the
 * description and the default card. The build adds their `CollectionPage` JSON-LD and their
 * date, which come from the articles (article-seo.ts, #168).
 */
function articlesEntry(lang: Lang): PageEntry {
	return {
		id: "articles",
		path: ARTICLES_PATH,
		file: "articles.html",
		title: pageTitle("articles", lang),
		description: ARTICLE_WORDS[lang].LIST.intro,
		og: { title: ogTitle("articles", lang) },
	};
}

const PAY_CHANGES_PATH = "/pay-changes";

/** The day Pay changes' text last changed (#586): its `dateModified`. */
const PAY_CHANGES_UPDATED = "2027-01-02";

/** Pay changes' own words in each language (#578, #586). Drafts. */
const PAY_CHANGES_TEXT: Record<
	Lang,
	Omit<CalculatorText, "description"> & { description: string }
> = {
	en: {
		description:
			"See what a raise, a new job, a bonus or months without pay do to your take-home, month by month. What you enter stays on your device.",
		name: "Pay changes",
		line: "What a raise, a bonus or a new job does to your pay.",
		alt: "Petawang: Pay changes. What a raise, a bonus or a new job does to your pay.",
		app: "Petawang pay changes calculator",
	},
	ms: {
		description:
			"Lihat kesan kenaikan gaji, kerja baharu, bonus atau bulan tanpa gaji pada gaji bersih anda, bulan demi bulan. Semuanya kekal pada peranti anda.",
		name: "Perubahan gaji",
		line: "Kesan kenaikan gaji, bonus atau kerja baharu pada gaji anda.",
		alt: "Petawang: perubahan gaji. Kesan kenaikan gaji, bonus atau kerja baharu pada gaji anda.",
		app: "Kalkulator perubahan gaji Petawang",
	},
};

/** Pay changes' entry (#578), indexed since the site links it (#586). */
function payChangesEntry(who: Who | null, graph: GraphLang): PageEntry {
	const { lang } = graph;
	const text = PAY_CHANGES_TEXT[lang];
	return {
		id: "pay-changes",
		path: PAY_CHANGES_PATH,
		file: "pay-changes.html",
		title: pageTitle("pay-changes", lang),
		description: text.description,
		og: {
			title: ogTitle("pay-changes", lang),
			name: text.name,
			line: text.line,
			alt: text.alt,
		},
		jsonLd: appJsonLd(PAY_CHANGES_PATH, text.app, text.description, who, graph),
		dateModified: PAY_CHANGES_UPDATED,
	};
}

/** The not-found page's description in each language. */
const NOT_FOUND_TEXT: Record<Lang, string> = {
	en: "The address you followed has no page. The salary breakdown is on Petawang's Salary page.",
	ms: "Tiada halaman di alamat ini. Pecahan gaji ada di halaman Gaji Petawang.",
};

/**
 * Every page's entry in one language, with the year's strings for `year` and the publisher `who`
 * names: each page's own words in that language, with the English page's id, path and file. The
 * Malay ones become the twins (`malayTwins`).
 */
function entriesIn(
	graph: GraphLang,
	year: number,
	who: Who | null,
): PageEntry[] {
	const { lang } = graph;
	return [
		salaryEntry(year, who, graph),
		payChangesEntry(who, graph),
		commitmentsEntry(who, graph),
		taxReliefEntry(year, who, graph),
		whatYouOwnEntry(who, graph),
		simulatorEntry(who, graph),
		mapEntry(year, who, graph),
		...SCHEMES.map((scheme) => educationEntry(scheme, year, who, graph)),
		...GUIDE_IDS.map((guide) => guideEntry(guide, who, graph)),
		articlesEntry(lang),
		aboutEntry(who, graph),
		{
			id: "not-found",
			file: "404.html",
			title: pageTitle("not-found", lang),
			description: NOT_FOUND_TEXT[lang],
			og: { title: ogTitle("not-found", lang) },
			robots: "noindex",
		},
	];
}

/**
 * Every English page's entry, with the year's strings for `year` and the publisher `who` names.
 * Use `PAGES`; the tests call this with another year to show that only the year's strings change,
 * and with a filled-in `who` to show every graph names the same publisher.
 */
export function pagesFor(
	year: number = LATEST_YEAR,
	who: Who | null = WHO,
): PageEntry[] {
	return entriesIn(ENGLISH_ONLY, year, who);
}

/** Every page's entry, for the latest year whose rules are law. */
export const PAGES: readonly PageEntry[] = pagesFor();

/**
 * Each English page's Malay twin (#108, #113): its address under /ms with the same slug
 * (`/ms/salary` from `ms/salary.html`), its card id `ms-<id>`, and the not-found page as
 * `ms/404.html`, which the host serves for any missing address under /ms. Its title, description,
 * card (with the Malay tagline) and JSON-LD are in Malay, in ms-MY. Throws if an English page has
 * no Malay words, so a new page can't ship a twin in English. The build adds these only while the
 * launch switch lets Malay pages in (launch-switch.ts).
 */
export function malayTwins(
	pages: readonly PageEntry[] = PAGES,
	year: number = LATEST_YEAR,
	who: Who | null = WHO,
): PageEntry[] {
	// Twins exist only in a build with both languages, so their site node names both.
	const malay = entriesIn({ lang: "ms", both: true }, year, who);
	return pages.map((page) => {
		const words = malay.find((entry) => entry.id === page.id);
		if (!words)
			throw new Error(`pages: no Malay words for the page ${page.id}`);
		return {
			...words,
			// Every Malay card has the Malay tagline under the wordmark.
			og: { ...words.og, tagline: MALAY_TAGLINE },
			id: `ms-${page.id}`,
			lang: "ms",
			...(page.path === undefined ? {} : { path: pageHref("ms", page.path) }),
			file: `ms/${page.file}`,
		};
	});
}

/**
 * The pages a build writes: the English ones, and their Malay twins when `malay` is on, both
 * languages for the same `year` and publisher `who` (CR113-3). With the twins, the English pages'
 * site node names both languages too (`siteNodes`); without them, they are `pagesFor`'s.
 */
export function builtPages(
	malay: boolean,
	year: number = LATEST_YEAR,
	who: Who | null = WHO,
): PageEntry[] {
	if (!malay) return pagesFor(year, who);
	const english = entriesIn({ lang: "en", both: true }, year, who);
	return [...english, ...malayTwins(english, year, who)];
}

/** A page's language. */
export function langOf(entry: PageEntry): Lang {
	return entry.lang ?? "en";
}

/**
 * A page's language versions among `pages` (#113): the English page and its Malay twin, in that
 * order, when both are there with an address; otherwise none. A build without the Malay pages
 * has no twins, so its English pages name no version under /ms.
 */
export function languageVersions(
	entry: PageEntry,
	pages: readonly PageEntry[],
): [PageEntry, PageEntry] | [] {
	const englishId =
		langOf(entry) === "ms" ? entry.id.replace(/^ms-/, "") : entry.id;
	const english = pages.find((p) => p.id === englishId && langOf(p) === "en");
	const malay = pages.find(
		(p) => p.id === `ms-${englishId}` && langOf(p) === "ms",
	);
	return english?.path !== undefined && malay?.path !== undefined
		? [english, malay]
		: [];
}

/** A page's canonical address, or none for a page without a path. */
export function canonical(entry: PageEntry): string | undefined {
	return entry.path === undefined ? undefined : absolute(entry.path);
}

/** The card a page shows: its own, or the site default in its language. */
export function cardFor(entry: PageEntry): Card {
	const { name, line, rules, alt, tagline } = entry.og;
	return line !== undefined && alt !== undefined
		? { name, line, rules, alt, ...(tagline === undefined ? {} : { tagline }) }
		: DEFAULT_CARDS[langOf(entry)];
}
