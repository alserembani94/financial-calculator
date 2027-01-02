// The Malay copy (#110): no Malay string is left as its English one, none uses a word the brand
// avoids in Malay, and the brand's standard Malay wording is word for word. Each wording module in
// scope is walked whole (./test/wording-walk.ts), so a string added later is checked without a
// line here. #111 added the education pages and About, #112 Your map, and #166 the articles' words.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WHO } from "#/about/who";
import * as aboutMs from "#/about/wording.ms";
import { PIDM_DSR } from "#/commitments/sources";
import * as educationEn from "#/education/wording";
import * as educationMs from "#/education/wording.ms";
import * as guidesMs from "#/guides/wording.ms";
import * as overviewEn from "#/map/overview/wording";
import * as overviewMs from "#/map/overview/wording.ms";
import * as mapEn from "#/map/wording";
import * as mapMs from "#/map/wording.ms";
import * as salaryEn from "#/salary/wording";
import * as salaryMs from "#/salary/wording.ms";
import { cardFor, malayTwins } from "#/seo/pages";
import {
	avoidedMalayWords,
	documentedMalayAvoids,
	MALAY_ALLOWED_PHRASES,
} from "#/seo/wording-check";
import { MALAY_HEADINGS, MAP_LABELS, SALARY_LABELS } from "../../e2e/words";
import {
	englishFunctionWords,
	figuresDiffer,
	isId,
	pairs,
	strings,
} from "./test/wording-walk";
import * as siteMs from "./wording.ms";

const ROOT = join(import.meta.dirname, "../..");
const BRAND = readFileSync(join(ROOT, "docs/brand.md"), "utf8");
const CONTEXT = readFileSync(join(ROOT, "CONTEXT.md"), "utf8");
const AVOIDED = documentedMalayAvoids(CONTEXT, BRAND);
const avoided = (text: string) => avoidedMalayWords(text, AVOIDED);

/**
 * Strings that are rightly the same in Malay, by path, each with its reason. A string with no
 * letter ("85.4%", ", ") is a format, the same in both, and needs no entry.
 */
const SAME_IN_MALAY: Record<string, string> = {
	"site.FOOTER.links.pcb": "PCB is LHDN's own acronym in Malay too",
	"site.NAV.menu": "Menu is the standard Malay word",
	"guides.RELIEFS.walk.steps[0].sums[1].label":
		"Bonus is the standard Malay word (#371)",
	"tax.COUNTED.lindung": "LINDUNG 24 Jam is the scheme's own name",
	// Its index is the rebates step's, which moves if a year has a different number of bands.
	"guides.RELIEFS.walk.steps[10].sums[1].label":
		"Zakat is the same word in Malay (#371)",
	"guides.RELIEFS.walk.drawing.zakat": "Zakat is the same word in Malay (#372)",
	"site.LANGUAGE_NAMES.en.name": "each language's name, written in itself",
	"site.LANGUAGE_NAMES.ms.name": "each language's name, written in itself",
	"site.LANGUAGE_NAMES.en.short":
		"each language's short name, as each writes it",
	"site.LANGUAGE_NAMES.ms.short":
		"each language's short name, as each writes it",
	"site.NAV.petawang": "the site's own name",
	"site.NAV.simulator":
		"Simulator is used as is in Malay (copy §15, Q5; Kamus Dewan lists it)",
	"simulator.PAGE.heading":
		"Simulator is used as is in Malay (copy §15, Q5; Kamus Dewan lists it)",
	"site.sourcePublisher(perkeso)": "PERKESO is the Malay acronym",
	"site.sourcePublisher(lhdn)": "LHDN is the Malay acronym",
	"site.sourcePublisher(ppz)": "PPZ is the Malay acronym",
	"payChanges.LIST.once.bonus": "Bonus is the standard Malay word (#371)",
	"payChanges.SHEET.title.edit.bonus":
		"Edit and bonus are both standard Malay words (#371)",
	"payChanges.CHART.part.pcb": "PCB is LHDN's own acronym in Malay too",
	"payChanges.COMPARE.row.pcb": "PCB is LHDN's own acronym in Malay too",
	"salary.BREAKDOWN.bar.pcb": "PCB is LHDN's own acronym in Malay too",
	"salary.TERMS.lindung.title":
		"PERKESO's name for the scheme, and its acronym",
	"education.PAGE_TEXT.licence[1]": "the licence's own name",
	"guides.GUIDE_TEXT.licence[1]": "the licence's own name",
	"guides.CHECK_FIRM.licence[1]": "the licence's own name",
	"guides.SAVINGS.kinds.th.name":
		"Tabung Haji is the scheme's own Malay name, in both languages (copy §9)",
	"guides.SAVINGS.kinds.sspn.name":
		"SSPN is PTPTN's own acronym, in both languages (copy §9)",
	"guides.SAVINGS.kinds.prs.name":
		"PRS is the acronym the copy keeps in Malay (copy §9)",
	// What you own's picker (#307, copy §9): the same names as the guide's.
	"whatYouOwn.KINDS.th.name":
		"Tabung Haji is the scheme's own Malay name, in both languages (copy §9)",
	"whatYouOwn.KINDS.sspn.name":
		"SSPN is PTPTN's own acronym, in both languages (copy §9)",
	"whatYouOwn.KINDS.prs.name":
		"PRS is the acronym the copy keeps in Malay (copy §9)",
	// Tax relief's "From What you own" (#439): the same names as What you own's picker.
	"tax.FROM_WHAT_YOU_OWN.names.sspn":
		"SSPN is PTPTN's own acronym, in both languages (copy §9)",
	"tax.FROM_WHAT_YOU_OWN.names.prs":
		"PRS is the acronym the copy keeps in Malay (copy §9)",
	// EPF's accounts (#311, copy §5 and §10.2): KWSP's own Malay names, in both languages.
	"simulator.PARTS.columns.item": "Item is the standard Malay word (#521)",
	"whatYouOwn.LIST.columns.item": "Item is the standard Malay word (#521)",
	"whatYouOwn.LIST.epfAccounts(accounts)":
		"KWSP's own account names, with amounts (copy §5)",
	"whatYouOwn.LIST.epfAccounts55(accounts)":
		"KWSP's own account names, with amounts (copy §5's line from 55)",
	"whatYouOwn.EPF.persaraan": "KWSP's own account name (copy §10.2)",
	"whatYouOwn.EPF.sejahtera": "KWSP's own account name (copy §10.2)",
	"whatYouOwn.EPF.fleksibel": "KWSP's own account name (copy §10.2)",
	"whatYouOwn.EPF.akaun55": "KWSP's own account name (copy §10.2)",
	"whatYouOwn.EPF.emas": "KWSP's own account name (copy §10.2)",
	// Your EPF accounts (#321, copy §26): KWSP's own account and scheme names, in both languages.
	"education.EPF_ACCOUNTS.accounts[0].name":
		"KWSP's own account name (copy §26)",
	"education.EPF_ACCOUNTS.accounts[1].name":
		"KWSP's own account name (copy §26)",
	"education.EPF_ACCOUNTS.accounts[2].name":
		"KWSP's own account name (copy §26)",
	"education.EPF_ACCOUNTS.voluntary.schemes[0].name":
		"KWSP's own scheme name, i-Simpan, in both languages (copy §26)",
	"education.EPF_ACCOUNTS.voluntary.schemes[1].name":
		"KWSP's own scheme name, i-Topup, in both languages (copy §26)",
	"education.EPF_ACCOUNTS.voluntary.schemes[2].name":
		"KWSP's own scheme name, i-Saraan, in both languages (copy §26)",
	"education.EPF_ACCOUNTS.voluntary.schemes[3].name":
		"KWSP's own scheme name, i-Suri, in both languages (copy §26)",
	"about.ABOUT_TEXT.reuse.licence[1]": "a file's address",
	"about.ABOUT_TEXT.reuse.licence[3]": "a file's address",
	"about.ABOUT_TEXT.reuse.licence[5]": "the licence's own name",
	"map.CHART.table.columns.median":
		"median is the standard Malay word (Dewan Bahasa dan Pustaka)",
	"map.CHART.lines(rates).median":
		"median is the standard Malay word, with the same rate",
	"map.WORKING.sources.publisher(dosm)":
		"DOSM is the acronym the department uses in Malay too",
	"commitments.DSR.marker":
		"BNM is the bank's acronym in Malay too, with a figure: the scale's tick (copy §8)",
	"commitments.lineName(named)":
		"the person's own name for the line, as they typed it",
	"commitments.ZAKAT.name": "Zakat is the same word in Malay (#651)",
	"tax.ZAKAT.heading": "Zakat is the same word in Malay (#653)",
	"commitments.ZAKAT.inSentence.fitrah":
		"Zakat fitrah is its name in both languages (#651)",
	"commitments.LISTS.edit(named)":
		"\"Edit\" is the site's Malay verb (Kamus Dewan), with the person's own name for the line",
	"tax.ENTRIES.edit(named)":
		"\"Edit\" is the site's Malay verb (Kamus Dewan), with the person's own name for the entry",
	"tax.FROM_COMMITMENTS.donation(named)":
		"a relief's name, then its donation choice, both given in the page's language",
	"articles.ARTICLE.ai(claude)": 'a name, and "AI" is the Malay acronym too',
	"articles.ARTICLE.source(mof)[0]":
		"the publisher's name as the article's shared part gives it in each language",
};

/**
 * Strings whose English repeats a figure that the Malay says once and then refers back to, by
 * path, each with its reason. Every figure is still there; only the repeats are not.
 */
const SAID_ONCE_IN_MALAY: Record<string, string> = {
	"map.STATES.sixtyOrOver(from60)":
		'"umur 60" once, then "umur itu" and "kini" (PM112-3)',
	"map.STATES.sixtyOrOver(from75)": '"umur 60" once, then "umur itu" (PM112-3)',
};

/**
 * Strings whose English has a form of its own for one where the Malay keeps the copy's one form,
 * which reads well with 1, so their figures differ by design, each with its reason.
 */
const ONE_FORM_IN_MALAY: Record<string, string> = {
	"commitments.CCRIS.summary(one)":
		'"1 daripada 1": the copy\'s Malay form, where the draft English says "Your 1 loan" (PM226-1)',
	"commitments.CCRIS.summary(oneNotShown)":
		'"0 daripada 1 … 12 bulan": the copy\'s Malay form, where the draft English says "Your 1 loan … isn\'t" (PM226-1)',
};

const malayStrings = pairs.flatMap(([, , ms]) => [...ms]);

/**
 * A source's title quoted in English in a Malay string, by path, because its publisher has no
 * Malay version, and the string says so ("(dalam bahasa Inggeris)"), each with its reason. Only
 * the quoted title is let through; the rest of the string is still checked.
 */
const ENGLISH_TITLES_IN_MALAY: Record<string, { title: string; why: string }> =
	{
		"commitments.DSR.sources.pidm": {
			title: PIDM_DSR.title.en,
			why: "PIDM's DSR page has no Malay text: its Malay link serves the English page (source check row 4)",
		},
		"simulator.SOURCES.wages(year)": {
			title: "Salaries and Wages Survey Report, 2025",
			why: "DOSM's report, cited by its English title until its own Malay title is checked on DOSM (CR317-6)",
		},
	};
const withoutEnglishTitle = (path: string, text: string) => {
	const allowed = ENGLISH_TITLES_IN_MALAY[path];
	return allowed
		? text.replace(`"${allowed.title}" (dalam bahasa Inggeris)`, " ")
		: text;
};

/**
 * The pages join a doubled word with a plain hyphen and a word joiner (U+2060), so it never
 * splits at 200% text, the self-hosted fonts draw the hyphen, and a plain-hyphen search finds it
 * (PM112-2, RE112-2). brand.md writes the plain hyphen alone.
 */
const DOUBLED_JOIN = "-\u2060";
const asBrandWrites = (text: string) => text.replaceAll(DOUBLED_JOIN, "-");

/**
 * Doubled words ("ketiga-tiga", "putus-putus", "undang-undang") joined any other way: a plain
 * hyphen alone, or another dash such as the no-break hyphen U+2011, which the fonts lack.
 */
const unjoinedDoubles = (text: string) =>
	[...text.matchAll(/(\p{L}+)(\p{Pd}\u2060?)(\p{L}+)/gu)]
		.filter(
			([, a, join, b]) =>
				join !== DOUBLED_JOIN && a.toLowerCase().endsWith(b.toLowerCase()),
		)
		.map(([word]) => word);

/**
 * The paths whose Malay string, with a letter in it, is the English one. A figure alone ("RM 1,000",
 * "11% × RM 10,650", #371) has no words to translate: "RM" isn't counted as letters.
 */
function sameInBoth(en: Map<string, string>, ms: Map<string, string>) {
	return [...en]
		.filter(
			([path, text]) =>
				!isId(path) &&
				/\p{L}/u.test(text.replace(/\bRM\b/g, "")) &&
				ms.get(path) === text,
		)
		.map(([path]) => path);
}

/** Of those, the ones not allowed in `SAME_IN_MALAY`: English left in a Malay module. */
function leftInEnglish(same: string[]): string[] {
	return same.filter((path) => !(path in SAME_IN_MALAY));
}

describe("the Malay copy (#110, #111)", () => {
	it("has every English string's counterpart, in the same places", () => {
		for (const [name, en, ms] of pairs) {
			expect([...ms.keys()].sort(), name).toEqual([...en.keys()].sort());
			// A note's id names it for the screen, not the reader: the same in both, in the same order.
			for (const [path, text] of en)
				if (isId(path)) expect(ms.get(path), path).toBe(text);
		}
		// The walk reaches the strings and what the functions return.
		const paths = pairs.flatMap(([, en]) => [...en.keys()]);
		expect(paths.length).toBeGreaterThan(400);
		expect(paths).toContain("salary.notes(high-latest)[1].sentence");
		expect(paths).toContain("site.FOOTER.deductions(four)[0]");
	});

	it("leaves no string as its English one, but for names and acronyms", () => {
		const same = pairs.flatMap(([, en, ms]) => sameInBoth(en, ms));
		expect(leftInEnglish(same), "English left in a Malay module").toEqual([]);
		// And each allowance is still used, so none outlives its string.
		expect(same.sort()).toEqual(Object.keys(SAME_IN_MALAY).sort());
	});

	it("catches an English string left in a Malay module, and a function with no samples", () => {
		const mutated = strings({ ...salaryMs, SCREEN: salaryEn.SCREEN }, "salary");
		const same = sameInBoth(strings(salaryEn, "salary"), mutated);
		expect(leftInEnglish(same)).toContain("salary.SCREEN.heading");
		expect(() => strings({ extra: () => "x" }, "salary")).toThrow(
			"No samples for salary.extra",
		);
	});

	it("gives every Malay string its English one's figures (QA111-2)", () => {
		const once = new Set(Object.keys(SAID_ONCE_IN_MALAY));
		expect(
			pairs
				.flatMap(([, en, ms]) => figuresDiffer(en, ms, once))
				.filter((path) => !(path in ONE_FORM_IN_MALAY)),
		).toEqual([]);
		// Each allowance is still needed, so none outlives its string.
		expect(pairs.flatMap(([, en, ms]) => figuresDiffer(en, ms)).sort()).toEqual(
			[...once, ...Object.keys(ONE_FORM_IN_MALAY)].sort(),
		);
		// And a figure changed in one of them is still caught.
		const [, en, ms] = pairs.find(([name]) => name === "map") ?? [];
		const path = "map.STATES.sixtyOrOver(from60)";
		if (!en || !ms) throw new Error("no map module");
		const mutated = new Map(ms).set(
			path,
			(ms.get(path) ?? "").replace("4%", "5%"),
		);
		expect(figuresDiffer(en, mutated, once)).toEqual([path]);
	});

	it("joins every doubled word with a hyphen and a word joiner, so 200% text never splits it (PM112-2, RE112-2)", () => {
		expect(
			malayStrings.filter(([, text]) => unjoinedDoubles(text).length > 0),
		).toEqual([]);
		// The owner's Malay on /about isn't a wording module, so it's checked here (#146).
		const owner = WHO
			? [...WHO.paragraphs.ms, WHO.profile?.text.ms ?? ""].join(" ")
			: "";
		expect(unjoinedDoubles(owner)).toEqual([]);
		// No no-break hyphen anywhere: the self-hosted fonts have no glyph for it.
		expect(malayStrings.filter(([, text]) => text.includes("\u2011"))).toEqual(
			[],
		);
		expect(
			unjoinedDoubles(
				"ketiga-tiga senario, Undang-undang, i-Akaun, kedua\u2011dua, apa-\u2060apa",
			),
		).toEqual(["ketiga-tiga", "Undang-undang", "kedua\u2011dua"]);
	});

	it("words each signal by the number, never the person, in both languages (QA112-4)", () => {
		const donts = {
			en: quoted(brandLineAfter("A signal is a short label", "- **Don't:**")),
			ms: quoted(brandLineAfter("**Examples**", "- **A signal, don't:**")),
		};
		expect(donts.en).toContain("On track");
		expect(donts.ms).toContain("Di landasan");
		const personal = (lang: "en" | "ms", text: string) => [
			...(text.match(/\b(?:you|your|you're|anda)\b/giu) ?? []),
			...donts[lang].filter((word) =>
				new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, "iu").test(text),
			),
		];
		for (const [lang, signals] of [
			["en", mapEn.SIGNAL],
			["ms", mapMs.SIGNAL],
		] as const)
			for (const text of Object.values(signals))
				expect(personal(lang, text), text).toEqual([]);
		// A signal that names the person, or judges, is caught.
		expect(personal("ms", "Anda ketinggalan")).toEqual(["Anda"]);
		expect(personal("ms", "Di landasan untuk Simpanan Asas")).toEqual([
			"Di landasan",
		]);
		expect(personal("en", "On track for your Basic Savings")).toEqual([
			"your",
			"On track",
		]);
	});

	it("catches a figure changed in Malay: a rate's decimals, an age, a rate", () => {
		const walk = (module: object) => strings(module, "education");
		const en = walk(educationEn);
		const rounded = walk({
			...educationMs,
			percent: (fraction: number) => `${Math.round(fraction * 100)}%`,
		});
		expect(figuresDiffer(en, rounded)).toContain("education.percent(part)");
		const ms = walk(educationMs);
		for (const [path, from, to] of [
			["education.epfText(2026).ages[1]", "75", "60"],
			["education.eisText(2026).rates", "0.2%", "0.4%"],
		]) {
			const mutated = new Map(ms);
			expect(ms.get(path), path).toContain(from);
			mutated.set(path, (ms.get(path) ?? "").replace(from, to));
			expect(figuresDiffer(en, mutated), path).toEqual([path]);
		}
	});

	it("leaves no English function word in a Malay string (QA111-3)", () => {
		expect(
			pairs.flatMap(([, , ms]) =>
				[...ms].filter(
					([path, text]) =>
						englishFunctionWords(withoutEnglishTitle(path, text)).length > 0,
				),
			),
		).toEqual([]);
		// Each allowance is still needed, so none outlives its string.
		for (const [path, { title }] of Object.entries(ENGLISH_TITLES_IN_MALAY))
			expect(malayStrings.find(([at]) => at === path)?.[1], path).toContain(
				`"${title}" (dalam bahasa Inggeris)`,
			);
		// An English sentence with a Malay date in it, which the exact-match checks miss.
		expect(
			englishFunctionWords(
				"Local employees could opt out of it until 31 Ogos 2026, when the window closed.",
			),
		).toEqual(["of", "it", "until", "the"]);
		expect(
			englishFunctionWords("Bahagian A, CC BY 4.0, Tiada caruman"),
		).toEqual([]);
		// LHDN's Form BE by its Malay name (#334), and only that: "be" is still English.
		expect(englishFunctionWords("Borang BE bagi kebanyakan pekerja")).toEqual(
			[],
		);
		expect(englishFunctionWords("BE bagi pekerja, it can be")).toEqual([
			"be",
			"it",
			"can",
			"be",
		]);
	});

	it("uses none of the words CONTEXT.md and brand.md avoid in Malay", () => {
		expect(malayStrings.filter(([, text]) => avoided(text).length > 0)).toEqual(
			[],
		);
	});

	it("needs every allowed phrase: each lets through an avoided word in a real string (CR220-1)", () => {
		// The pages' Malay: the wording modules, the Malay twins' search and card text, and the
		// owner's text on /about.
		const text = (value: unknown): string[] =>
			typeof value === "string"
				? [value]
				: value !== null && typeof value === "object"
					? Object.values(value).flatMap(text)
					: [];
		const pages = [
			...malayStrings.map(([, at]) => at),
			...malayTwins().flatMap((entry) =>
				text({ ...entry, card: cardFor(entry) }),
			),
			...(WHO ? [...WHO.paragraphs.ms, WHO.profile?.text.ms ?? ""] : []),
		];
		const unneeded = (allowed: readonly RegExp[]) =>
			allowed.filter((phrase) => {
				const others = allowed.filter((other) => other !== phrase);
				// Only the strings it's in can need it (`search` ignores a `g` phrase's lastIndex).
				return pages
					.filter((at) => at.search(phrase) >= 0)
					.every(
						(at) =>
							avoidedMalayWords(at, AVOIDED, others).length ===
							avoidedMalayWords(at, AVOIDED, allowed).length,
					);
			});
		expect(unneeded(MALAY_ALLOWED_PHRASES).map(String)).toEqual([]);
		// A phrase that lets nothing through is caught.
		expect(
			unneeded([...MALAY_ALLOWED_PHRASES, /\bkemelesetan yang teruk\b/giu]).map(
				String,
			),
		).toEqual(["/\\bkemelesetan yang teruk\\b/giu"]);
	});

	it("matches brand.md's Malay privacy line on /about word for word (#111)", () => {
		expect(asBrandWrites(aboutMs.PRIVACY_LINE)).toBe(
			brandQuote("**Baris privasi**"),
		);
	});

	it("matches brand.md's Malay line next to a projection on Your map word for word (#112)", () => {
		expect(mapMs.ESTIMATE).toBe(brandQuote("**Di sebelah unjuran:**"));
		// Its first sentence alone, on the EPF tile below 28rem (RE421-1, RE421-2).
		expect(
			brandQuote("**Di sebelah unjuran:**").startsWith(
				`${mapMs.ESTIMATE_SHORT} `,
			),
		).toBe(true);
	});

	it("matches brand.md's Malay footer disclaimer and privacy line word for word", () => {
		expect(siteMs.FOOTER.disclaimer).toBe(
			brandQuote("**Penafian kaki halaman**"),
		);
		const privacy = brandQuote("**Baris privasi**");
		expect(privacy).toMatch(/^Apa yang anda masukkan/);
		expect(
			asBrandWrites(salaryMs.PRIVACY.saved).startsWith(`${privacy} `),
		).toBe(true);
		expect(
			asBrandWrites(salaryMs.PRIVACY.blocked).startsWith(`${privacy} `),
		).toBe(true);
	});
});

describe("the e2e suite's Salary words (e2e/words.ts)", () => {
	it("are the Salary screen's, in each language", () => {
		for (const [lang, words] of [
			["en", salaryEn],
			["ms", salaryMs],
		] as const)
			expect(SALARY_LABELS[lang]).toEqual({
				salary: words.FIELDS.salary.label,
				age: words.FIELDS.age.label,
				takeHome: words.BREAKDOWN.takeHome,
				heading: words.SCREEN.heading,
			});
	});
});

describe("the e2e suite's Your map words (e2e/words.ts)", () => {
	it("are the Your map screen's, in each language (#112, #421)", () => {
		for (const [lang, words, overview] of [
			["en", mapEn, overviewEn],
			["ms", mapMs, overviewMs],
		] as const) {
			expect(MAP_LABELS[lang].heading).toBe(words.PAGE.heading);
			expect(MAP_LABELS[lang].retire).toBe(overview.TITLE.retire);
		}
	});
});

describe("the e2e suite's Malay headings (e2e/words.ts)", () => {
	it("are the education pages', About's (#111), Your map's (#112) and the guides' (#224, #225, #334)", () => {
		expect(MALAY_HEADINGS).toEqual({
			epf: educationMs.headline("epf"),
			socso: educationMs.headline("socso"),
			eis: educationMs.headline("eis"),
			pcb: educationMs.headline("pcb"),
			about: aboutMs.OG_TITLES.about,
			map: mapMs.PAGE.heading,
			ccris: guidesMs.CCRIS.title,
			interest: guidesMs.INTEREST.title,
			reliefs: guidesMs.RELIEFS.title,
			"savings-and-investments": guidesMs.SAVINGS.title,
			"check-a-firm": guidesMs.CHECK_FIRM.title,
		});
	});
});

/** The first line of docs/brand.md that starts with `prefix`, after the first one holding `after`. */
function brandLineAfter(after: string, prefix: string): string {
	const lines = BRAND.split("\n");
	const from = lines.findIndex((line) => line.includes(after));
	const at = lines.findIndex(
		(line, i) => i > from && line.trimStart().startsWith(prefix),
	);
	expect([from, at], prefix).not.toContain(-1);
	return lines[at];
}

/** The quoted words in a line, without closing punctuation: "Bad", "Anda ketinggalan". */
const quoted = (line: string) =>
	[...line.matchAll(/"([^"]+)"/g)].map(([, words]) =>
		words.replace(/[.!]$/, ""),
	);

/** A blockquote line in docs/brand.md, after the line that starts with `label`. */
function brandQuote(label: string): string {
	const lines = BRAND.split("\n");
	const at = lines.findIndex((line) =>
		line.trimStart().startsWith(`- ${label}`),
	);
	expect(at, label).toBeGreaterThan(-1);
	return lines[at + 1].trim().replace(/^> /, "");
}

describe("the Malay avoid-word check (#110)", () => {
	it("checks every word the documents avoid in Malay", () => {
		expect(AVOIDED).toContain("gaji bawa pulang");
		expect(AVOIDED).toContain("kami syorkan");
		for (const word of [
			"sepatutnya",
			"sebaiknya",
			"digalakkan",
			"disarankan",
			"anda perlu",
			"anda harus",
		])
			expect(AVOIDED).toContain(word);
		for (const word of [
			"nasihat",
			"hutang",
			"ramalan",
			"pendapatan",
			"slip gaji",
			"akaun persaraan",
		])
			expect(AVOIDED).toContain(word);
	});

	it("still catches a word outside the phrases the brand allows it in", () => {
		for (const [text, word] of [
			["Ini nasihat kami untuk anda", "nasihat"],
			["Lihat slip gaji", "slip gaji"],
			["Cukai atas hutang anda", "hutang"],
			// What you own's phrases (#312) hold only whole, never round other words.
			["Hutang anda terlalu tinggi", "hutang"],
			["Kurangkan hutang anda", "hutang"],
			["Langsaikan baki hutang dahulu", "hutang"],
			["Tiada hutang lebih baik", "hutang"],
			[
				"Hutang anda lebih daripada harta yang anda senaraikan. Kurangkan hutang.",
				"hutang",
			],
			["Ramalan menjelang umur 60", "ramalan"],
			["Pendapatan anda RM 5,000", "pendapatan"],
			["Baki akaun persaraan anda", "akaun persaraan"],
			["Skor anda ialah 80", "skor"],
			["Kami memberi nasihat percuma", "nasihat"],
			["Kami mengesyorkan produk ini", "kami syorkan"],
			["Pendapatan bulanan bercukai", "pendapatan"],
			["Kami cadangkan dalam Belanjawan anda", "cadangan"],
			// Only the label itself, with its year (CR111-4).
			["Ia dicadangkan dalam Belanjawan negeri", "cadangan"],
			// Advice in other words (SEC111-1, PM111-3, QA111-4), added to brand.md in #111.
			["Anda sepatutnya menyimpan lebih", "sepatutnya"],
			["Sebaiknya anda menyimpan lebih", "sebaiknya"],
			["Anda digalakkan menyimpan lebih", "digalakkan"],
			["Anda disarankan menyimpan lebih", "disarankan"],
			["Anda perlu menyimpan lebih.", "anda perlu"],
			["Anda perlukan pelan ini", "anda perlu"],
			["Anda harus menyimpan lebih", "anda harus"],
			["Anda dinasihatkan menyimpan lebih", "nasihat"],
			["Kami menasihati anda", "nasihat"],
			["Penasihat kami menyemaknya", "nasihat"],
			["Bukan penasihat, tetapi kami menasihati anda", "nasihat"],
			["Kami menyarankan anda menyimpan lebih", "disarankan"],
			["Kami sarankan pelan ini", "disarankan"],
		])
			expect(avoided(text), text).toEqual([word]);
		expect(
			avoided(
				"Ia bukan nasihat kewangan. Cukai pendapatan, zakat pendapatan, bukan ramalan, nisbah khidmat hutang, slip gaji 2026 anda, Akaun Persaraan.",
			),
		).toEqual([]);
		// The education pages' and About's (#111).
		expect(
			avoided(
				"Pendapatan bercukai. Bukan skor. Bukan penasihat. Petawang tidak memberi nasihat, tidak mengesyorkan produk. Maklumat yang anda perlukan. Apa yang perlu dilakukan.",
			),
		).toEqual([]);
		// Your map's (#112): KWSP's framework by its name, and only as its capitalised name.
		expect(
			avoided("Sumber: KWSP, Kecukupan Pendapatan Persaraan, 2026."),
		).toEqual([]);
		expect(avoided("kecukupan pendapatan persaraan anda")).toEqual([
			"pendapatan",
		]);
		// "Memahami pelepasan cukai" (#334): LHDN's "pendapatan agregat", the income donations are
		// measured against, a tax term; "pendapatan" alone is still caught there.
		expect(
			avoided(
				"Sehingga 10% daripada pendapatan agregat anda. Pendapatan agregat bagi tahun itu.",
			),
		).toEqual([]);
		expect(avoided("Pendapatan anda bagi tahun itu")).toEqual(["pendapatan"]);
	});

	it("catches the me- and di- forms of cadangan and syor, and not pastikan", () => {
		for (const text of [
			"Kami mencadangkan",
			"Yang dicadangkan",
			"Kami mengesyorkan",
			"Pelan yang disyorkan",
		])
			expect(avoided(text), text).not.toEqual([]);
		expect(avoided("Sila pastikan gaji anda betul.")).toEqual([]);
		expect(avoided("Ia pasti naik.")).toEqual(["pasti"]);
	});

	it("matches a word with regex characters literally", () => {
		expect(avoidedMalayWords("a+b dan ab", ["a+b"])).toEqual(["a+b"]);
		expect(avoidedMalayWords("aab", ["a+b"])).toEqual([]);
	});

	it("finds the words, with Malay endings, as whole words in any case", () => {
		expect(avoided("Anda patut menyimpan lebih.")).toEqual(["anda patut"]);
		expect(avoided("Sasarannya RM 1,000.")).toEqual(["sasaran"]);
		expect(avoided("Kewangan anda tidak sihat.")).toEqual(["sihat"]);
		expect(avoided("Lihat ringkasan gaji")).toEqual(["ringkasan"]);
		expect(avoided("Gaji  bawa pulang")).toEqual(["gaji bawa pulang"]);
		// Not inside another word.
		expect(avoided("Tipis, multipel, lulusan")).toEqual([]);
	});

	it("passes the Malay copy brand.md already approves", () => {
		const approved = [
			brandQuote("**Penafian kaki halaman**"),
			brandQuote("**Baris privasi**"),
			brandQuote("**Di sebelah unjuran:**"),
			"Sumber: KWSP, Simpanan Asas 2026, disemak 6 November 2026.",
			"Menggunakan peraturan tahun 2027.",
			"Jika gaji dan caruman anda kekal seperti sekarang, simpanan persaraan KWSP anda pada umur 60 lebih kurang RM 310,000 hingga RM 420,000 dalam nilai wang hari ini.",
			"Nisbah khidmat hutang anda ialah 64%. Bank Negara Malaysia menganggap peminjam dengan DSR melebihi 60% sebagai peminjam DSR tinggi (Sumber: BNM, Tinjauan Kestabilan Kewangan).",
		];
		for (const text of approved) expect(BRAND).toContain(text);
		expect(approved.flatMap(avoided)).toEqual([]);
	});
});
