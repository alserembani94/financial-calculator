// The Malay copy (#110): no Malay string is left as its English one, none uses a word the brand
// avoids in Malay, and the brand's standard Malay wording is word for word. Each wording module in
// scope is walked whole (./test/wording-walk.ts), so a string added later is checked without a
// line here. #111 added the education pages and About; #112 adds Your map there.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as aboutMs from "#/about/wording.ms";
import * as educationEn from "#/education/wording";
import * as educationMs from "#/education/wording.ms";
import * as salaryEn from "#/salary/wording";
import * as salaryMs from "#/salary/wording.ms";
import { avoidedMalayWords, documentedMalayAvoids } from "#/seo/wording-check";
import { MALAY_HEADINGS, SALARY_LABELS } from "../../e2e/words";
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
	"site.LANGUAGE_NAMES.en.name": "each language's name, written in itself",
	"site.LANGUAGE_NAMES.ms.name": "each language's name, written in itself",
	"site.sourcePublisher(perkeso)": "PERKESO is the Malay acronym",
	"site.sourcePublisher(lhdn)": "LHDN is the Malay acronym",
	"site.sourcePublisher(ppz)": "PPZ is the Malay acronym",
	"salary.BREAKDOWN.bar.pcb": "PCB is LHDN's own acronym in Malay too",
	"salary.TERMS.lindung.title":
		"PERKESO's name for the scheme, and its acronym",
	"education.PAGE_TEXT.licence[1]": "the licence's own name",
	"about.ABOUT_TEXT.reuse.licence[1]": "a file's address",
	"about.ABOUT_TEXT.reuse.licence[3]": "a file's address",
	"about.ABOUT_TEXT.reuse.licence[5]": "the licence's own name",
};

const malayStrings = pairs.flatMap(([, , ms]) => [...ms]);

/** The paths whose Malay string, with a letter in it, is the English one. */
function sameInBoth(en: Map<string, string>, ms: Map<string, string>) {
	return [...en]
		.filter(
			([path, text]) =>
				!isId(path) && /\p{L}/u.test(text) && ms.get(path) === text,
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
		expect(paths).toContain("salary.notes(high-latest)[2].sentence");
		expect(paths).toContain("site.FOOTER.line(four)[0]");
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
		expect(pairs.flatMap(([, en, ms]) => figuresDiffer(en, ms))).toEqual([]);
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
				[...ms].filter(([, text]) => englishFunctionWords(text).length > 0),
			),
		).toEqual([]);
		// An English sentence with a Malay date in it, which the exact-match checks miss.
		expect(
			englishFunctionWords(
				"Local employees could opt out of it until 31 Ogos 2026, when the window closed.",
			),
		).toEqual(["of", "it", "until", "the"]);
		expect(
			englishFunctionWords("Bahagian A, CC BY 4.0, Tiada caruman"),
		).toEqual([]);
	});

	it("uses none of the words CONTEXT.md and brand.md avoid in Malay", () => {
		expect(malayStrings.filter(([, text]) => avoided(text).length > 0)).toEqual(
			[],
		);
	});

	it("matches brand.md's Malay privacy line on /about word for word (#111)", () => {
		expect(aboutMs.PRIVACY_LINE).toBe(brandQuote("**Baris privasi**"));
	});

	it("matches brand.md's Malay footer disclaimer and privacy line word for word", () => {
		expect(siteMs.FOOTER.disclaimer).toBe(
			brandQuote("**Penafian kaki halaman**"),
		);
		const privacy = brandQuote("**Baris privasi**");
		expect(privacy).toMatch(/^Apa yang anda masukkan/);
		expect(salaryMs.PRIVACY.saved.startsWith(`${privacy} `)).toBe(true);
		expect(salaryMs.PRIVACY.blocked.startsWith(`${privacy} `)).toBe(true);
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

describe("the e2e suite's Malay headings (e2e/words.ts)", () => {
	it("are the education pages' and About's (#111)", () => {
		expect(MALAY_HEADINGS).toEqual({
			epf: educationMs.headline("epf"),
			socso: educationMs.headline("socso"),
			eis: educationMs.headline("eis"),
			pcb: educationMs.headline("pcb"),
			about: aboutMs.OG_TITLES.about,
		});
	});
});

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
				"Pendapatan bercukai. Dicadangkan dalam Belanjawan 2027. Bukan skor. Bukan penasihat. Petawang tidak memberi nasihat, tidak mengesyorkan produk. Maklumat yang anda perlukan. Apa yang perlu dilakukan.",
			),
		).toEqual([]);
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
			"Menggunakan peraturan tahun 2026.",
			"Jika gaji dan caruman anda kekal seperti sekarang, simpanan persaraan KWSP anda pada umur 60 lebih kurang RM 310,000 hingga RM 420,000 dalam nilai wang hari ini.",
			"Nisbah khidmat hutang anda ialah 64%. Analisis Bank Negara Malaysia menganggap melebihi 60% sebagai berleveraj tinggi (Sumber: BNM, Laporan Kestabilan Kewangan).",
		];
		for (const text of approved) expect(BRAND).toContain(text);
		expect(approved.flatMap(avoided)).toEqual([]);
	});
});
