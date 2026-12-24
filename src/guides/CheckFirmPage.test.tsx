// "How to check a firm or scheme" (#321, #301's resolution): the guide page as a reader meets it,
// its words against the copy (docs/research/what-you-own-copy.md §26.1, §26.2 and §26.4), its
// registers and their links, the warning signs quoted word for word, its sources and their dates,
// and what it must never show, in both languages.

import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, text } from "#/design-system/test/text";
import {
	GUIDE_SOURCES,
	guideWarnings,
	isRealDay,
	malayTwins,
	PAGES,
	type PageEntry,
} from "#/seo/pages";
import { ogTitle } from "#/seo/titles";
import { formatDate } from "#/site/language";
import { visit } from "#/site/test/visit";
import * as siteEn from "#/site/wording";
import * as siteMs from "#/site/wording.ms";
import {
	BNM_SIGNS,
	CHECK_FIRM_SOURCES,
	FIRM_SECTIONS,
	type QuotedSign,
	SC_SIGNS,
	SC_TIPU,
	SECTION_ORDER,
	tipuInEnglish,
} from "./check-a-firm";
import { BNM_SCAMS, type SavingsSource, SC_SCAMS } from "./savings-sources";
import { copyRow, copyRows, copySection } from "./test/copy";
import { TELLS_THE_PERSON } from "./test/names";
import { pageLines } from "./test/page";
import {
	CHECK_FIRM_PROPER_NAMES,
	capitalisedIn,
	namesAFirm,
	RANKS,
	ratesIn,
} from "./test/savings-guards";
import * as en from "./wording";
import * as ms from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

const GUIDE = "check-a-firm";
const LANGS = [
	["en", en, siteEn, `/${GUIDE}`, 0],
	["ms", ms, siteMs, `/ms/${GUIDE}`, 1],
] as const;
const entry = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;
/** Each section's registers, as [key, source] pairs, in the page's order. */
const registersOf = (section: (typeof SECTION_ORDER)[number]) =>
	Object.entries(FIRM_SECTIONS[section].registers) as [string, SavingsSource][];
const registerWords = (
	words: typeof en | typeof ms,
	section: (typeof SECTION_ORDER)[number],
) =>
	words.CHECK_FIRM.sections[section].registers as Record<
		string,
		en.RegisterWords
	>;

/** The page's registry entry in a language: its English one, or its Malay twin. */
const twinOf = (lang: "en" | "ms") =>
	lang === "en"
		? entry(GUIDE)
		: (malayTwins().find((e) => e.id === `ms-${GUIDE}`) as PageEntry);

/** Every row of a three-column table, in order, past its header row: [first, English, Malay]. */
const everyRow = (heading: string) =>
	[
		...copySection(heading, "what-you-own").matchAll(
			/^\| (.+?) \| (.+?) \| (.+?) \|$/gm,
		),
	]
		.slice(1)
		.map(([, first, english, malay]) => [first, english, malay] as const);

describe("the copy (#321, copy §26)", () => {
	const page = copyRows(
		"### 26.1 How to check a firm or scheme",
		"what-you-own",
	);
	const row = (name: string) => copyRow(page, name).map(norm);

	it.each(LANGS)(
		"is the copy word for word, in %s",
		(lang, words, site, _, i) => {
			const C = words.CHECK_FIRM;
			expect(C.title).toBe(row("Title")[i]);
			for (const [n, line] of C.intro.entries())
				expect(norm(line)).toBe(row(`Intro ${n + 1}`)[i]);
			for (const section of SECTION_ORDER) {
				const S = C.sections[section];
				expect(norm(S.heading)).toBe(row(`${section}: heading`)[i]);
				expect(norm(S.note)).toBe(row(`${section}: note`)[i]);
				for (const [key] of registersOf(section)) {
					const R = registerWords(words, section)[key];
					for (const part of ["name", "text", "link"] as const)
						expect(norm(R[part]), `${section}.${key}: ${part}`).toBe(
							row(`${section}.${key}: ${part}`)[i],
						);
				}
			}
			for (const [key, value] of Object.entries(C.signs))
				expect(norm(value), key).toBe(row(`signs: ${key}`)[i]);
			// The licence line says the quoted signs aren't Petawang's to license, and so does the
			// `Article` (CR321-7).
			expect(C.licence.join("")).toBe(row("Licence line")[i]);
			const article = (
				twinOf(lang).jsonLd?.["@graph"] as { "@type": string }[] | undefined
			)?.find((node) => node["@type"] === "Article");
			expect(article).toMatchObject({
				copyrightNotice: row("Licence notice (structured data)")[i],
			});
			expect(norm(words.SAVINGS.checkGuide)).toBe(
				row(
					"Savings guide: after a check line (then the link, the title above)",
				)[i],
			);
			expect(norm(words.SAVINGS.accountsGuide)).toBe(
				row(
					`Savings guide: after EPF's taking money out (then the link, "Your EPF accounts" in §26.3; owner approved the link, 2026-12-14; wording draft)`,
				)[i],
			);
			expect(site.NAV.lines[GUIDE]).toBe(row("Drawer line")[i]);
			expect(site.NAV[GUIDE]).toBe(C.title);
			const twin = twinOf(lang);
			expect(twin.description).toBe(row("Description (meta)")[i]);
			expect(twin.og.title).toBe(C.title);
			expect(ogTitle(GUIDE, lang)).toBe(C.title);
			expect(twin.og.name).toBe(row("Card name (share card, draft)")[i]);
		},
	);

	it("has a row in §26.1 for every string, and no row the page doesn't use", () => {
		const used = new Set([
			"Title",
			"Intro 1",
			"Intro 2",
			"Card name (share card, draft)",
			"Description (meta)",
			"Drawer line",
			"Licence line",
			"Licence notice (structured data)",
			"Savings guide: after a check line (then the link, the title above)",
			`Savings guide: after EPF's taking money out (then the link, "Your EPF accounts" in §26.3; owner approved the link, 2026-12-14; wording draft)`,
			...SECTION_ORDER.flatMap((section) => [
				`${section}: heading`,
				`${section}: note`,
				...registersOf(section).flatMap(([key]) =>
					["name", "text", "link"].map((p) => `${section}.${key}: ${p}`),
				),
			]),
			...Object.keys(en.CHECK_FIRM.signs).map((key) => `signs: ${key}`),
		]);
		expect([...page.keys()].filter((key) => key !== "Where").sort()).toEqual(
			[...used].sort(),
		);
	});

	it("quotes the signs as §26.2 has them, in order, and only the SC's and BNM's", () => {
		const quoted = everyRow("### 26.2 Quoted warning signs, word for word");
		const want = [
			...SC_TIPU.map((s) => ["SC, TIPU", tipuInEnglish(s), s.ms] as const),
			...[
				...SC_SIGNS.map((s) => ["SC, characteristics", s] as const),
				...BNM_SIGNS.map((s) => ["BNM, scams", s] as const),
			].map(
				([who, s]: readonly [string, QuotedSign]) => [who, s.en, s.ms] as const,
			),
		];
		expect(quoted).toEqual(want);
		// Every characteristic the SC lists but the one that names platforms (CR321-1, PM321-1),
		// and only warning signs: BNM's steps for anyone scammed aren't quoted (CR321-2).
		expect(SC_SIGNS).toHaveLength(9);
		expect(SC_SIGNS.map((s) => s.en)).toEqual(
			expect.arrayContaining([
				"Schemes are promoted as an “Limited Time Only” opportunity",
				"Investments are disguised as “Shariah- compliant” to attract investors",
			]),
		);
		expect(quoted.map(([who]) => who)).not.toContain("BNM, if scammed");
		expect(quoted.every(([who]) => /^(SC|BNM), /.test(who))).toBe(true);
	});

	it("names its sources as §26.4 does, in the page's order", () => {
		const rows = everyRow(
			"### 26.4 Sources, as the Sources sections name them",
		);
		const page = rows.filter(([who]) => who !== "KWSP");
		expect(page).toEqual(
			CHECK_FIRM_SOURCES.map((s) => [s.publisher, s.title.en, s.title.ms]),
		);
	});
});

describe("its sources (#321)", () => {
	it("are the guide's, each read on a real day with a later check-again-by date", () => {
		expect(GUIDE_SOURCES[GUIDE]).toEqual(CHECK_FIRM_SOURCES);
		expect(CHECK_FIRM_SOURCES).toHaveLength(13);
		for (const source of CHECK_FIRM_SOURCES) {
			expect("unopened" in source, source.title.en).toBe(false);
			expect(isRealDay(source.checkedOn), source.title.en).toBe(true);
			expect(isRealDay(source.checkAgainBy), source.title.en).toBe(true);
			expect(source.checkAgainBy > source.checkedOn, source.title.en).toBe(
				true,
			);
			for (const href of Object.values(source.href))
				expect(href).toMatch(
					/^https:\/\/www\.(sc\.com\.my|bnm\.gov\.my|pidm\.gov\.my|ppa\.my)\//,
				);
		}
		// BNM's directories at their final address, not the redirect.
		expect(FIRM_SECTIONS.bnm.registers.directories.href.en).toBe(
			"https://www.bnm.gov.my/directories/",
		);
	});

	it("warn the build once a date has passed, naming the file to change", () => {
		const mine = (today: string) =>
			guideWarnings(today).filter((w) => w.startsWith(`guides: /${GUIDE}:`));
		const first = CHECK_FIRM_SOURCES.map((s) => s.checkAgainBy).sort()[0];
		expect(mine(first)).toEqual([]);
		expect(mine("2028-01-01")).toHaveLength(CHECK_FIRM_SOURCES.length);
		expect(mine("2028-01-01")[0]).toContain(
			"then set a new date in src/guides/savings-sources.ts.",
		);
	});
});

describe("the How to check a firm or scheme page (#321)", () => {
	it.each(LANGS)(
		"shows each register under its body, linked on its publisher's site, in %s",
		async (lang, words, site, path) => {
			const { container } = await visit(path);
			const C = words.CHECK_FIRM;
			expect(
				screen.getByRole("heading", { level: 1, name: C.title }),
			).toBeInTheDocument();
			expect(
				screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
			).toEqual([
				...SECTION_ORDER.map((section) => C.sections[section].heading),
				C.signs.heading,
				site.READING.sources,
			]);
			const main = container.querySelector("main") as HTMLElement;
			for (const line of C.intro) expect(text(main)).toContain(norm(line));
			for (const section of SECTION_ORDER) {
				const region = screen.getByRole("region", {
					name: C.sections[section].heading,
				});
				expect(within(region).getByRole("heading", { level: 2 }).id).toBe(
					`checks-${section}`,
				);
				expect(text(region)).toContain(norm(C.sections[section].note));
				const registers = registersOf(section);
				expect(
					within(region)
						.getAllByRole("heading", { level: 3 })
						.map((h) => norm(h.textContent ?? "")),
				).toEqual(
					registers.map(([key]) =>
						norm(registerWords(words, section)[key].name),
					),
				);
				const links = within(region).getAllByRole("link");
				expect(links.map((a) => a.getAttribute("href"))).toEqual(
					registers.map(([, source]) => source.href[lang]),
				);
				for (const [n, [key]] of registers.entries()) {
					const R = registerWords(words, section)[key];
					expect(text(region)).toContain(norm(R.text));
					expect(norm(links[n].textContent ?? "")).toContain(norm(R.link));
					expect(links[n]).toHaveAttribute("target", "_blank");
				}
			}
			// The checker's Malay name is marked as Malay on the English page (CR321-4).
			expect(
				[...main.querySelectorAll('h3 [lang="ms"]')].map(
					(el) => el.textContent,
				),
			).toEqual(lang === "en" ? ["Semak Sebelum Labur"] : []);
			// The licence line leaves out the quoted signs (CR321-7).
			const [before, licence, after] = C.licence;
			expect(text(main)).toContain(norm(before + licence));
			expect(text(main)).toContain(norm(after));
			// No calculator, no form, nothing to fill in.
			expect(
				main.querySelectorAll("input, textarea, select, [contenteditable]"),
			).toHaveLength(0);
			expect(within(main).queryAllByRole("button")).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it.each(LANGS)(
		"quotes the SC's and BNM's warning signs word for word, with their pages, in %s",
		async (lang, words, _, path) => {
			await visit(path);
			const region = screen.getByRole("region", {
				name: words.CHECK_FIRM.signs.heading,
			});
			const [tipu, ...quotes] = [...region.querySelectorAll("blockquote")];
			// TIPU: the SC's Malay, marked as Malay on the English page, then its gloss (CR321-4).
			expect(tipu).toHaveAttribute("cite", SC_SCAMS.href[lang]);
			const tipuItems = [...tipu.querySelectorAll("li")];
			expect(tipuItems.map((li) => li.textContent)).toEqual(
				SC_TIPU.map((s) => (lang === "en" ? tipuInEnglish(s) : s.ms)),
			);
			for (const [k, li] of tipuItems.entries()) {
				expect(li.getAttribute("lang")).toBeNull();
				expect(
					[...li.querySelectorAll('[lang="ms"]')].map((el) => el.textContent),
				).toEqual(lang === "en" ? [SC_TIPU[k].ms] : []);
			}
			const lists: [readonly QuotedSign[], SavingsSource][] = [
				[SC_SIGNS, SC_SCAMS],
				[BNM_SIGNS, BNM_SCAMS],
			];
			expect(quotes).toHaveLength(lists.length);
			// The Malay page's lead-in to the SC's English lines says they're in English (PM321-2).
			const scLead = quotes[0].previousElementSibling;
			expect(norm(scLead?.textContent ?? "")).toBe(
				norm(words.CHECK_FIRM.signs.scList),
			);
			expect(scLead?.textContent ?? "").toContain(
				lang === "ms" ? "(dalam bahasa Inggeris)" : "leaving out one",
			);
			// "TIPU" in the English lead-in is Malay, and marked so.
			expect(
				[...region.querySelectorAll('p [lang="ms"]')].map(
					(el) => el.textContent,
				),
			).toEqual(lang === "en" ? ["TIPU"] : []);
			for (const [n, [signs, source]] of lists.entries()) {
				expect(quotes[n]).toHaveAttribute("cite", source.href[lang]);
				const items = [...quotes[n].querySelectorAll("li")];
				expect(items.map((li) => li.textContent)).toEqual(
					signs.map((s) => s[lang]),
				);
				// A quote in English on the Malay page says so to screen readers.
				for (const [k, li] of items.entries())
					expect(li.getAttribute("lang")).toBe(
						lang === "ms" && signs[k].inEnglish ? "en" : null,
					);
			}
			expect(
				within(region)
					.getAllByRole("link")
					.map((a) => a.getAttribute("href")),
			).toEqual([SC_SCAMS.href[lang], BNM_SCAMS.href[lang]]);
			// No sign names a platform or an app (#301).
			for (const sign of [
				...SC_TIPU.map(tipuInEnglish),
				...[...SC_SIGNS, ...BNM_SIGNS].map((s) => s[lang]),
			])
				expect(sign).not.toMatch(
					/Telegram|Facebook|WhatsApp|Instagram|TikTok|WeChat|app\b/i,
				);
			// The links' words say what's there: BNM's page for anyone scammed, not quoted here.
			expect(
				norm(within(region).getAllByRole("link")[1].textContent ?? ""),
			).toContain(norm(words.CHECK_FIRM.signs.bnmLink));
		},
	);

	it.each(LANGS)(
		"lists every source, linked in a new tab with the day it was checked, in %s",
		async (lang, _, site, path) => {
			await visit(path);
			const region = screen.getByRole("region", { name: site.READING.sources });
			const links = within(region).getAllByRole("link");
			expect(links.map((a) => a.getAttribute("href"))).toEqual(
				CHECK_FIRM_SOURCES.map((s) => s.href[lang]),
			);
			const lines = within(region)
				.getAllByRole("paragraph")
				.map((p) => norm(p.textContent ?? ""));
			expect(lines).toHaveLength(CHECK_FIRM_SOURCES.length);
			for (const [n, source] of CHECK_FIRM_SOURCES.entries()) {
				expect(lines[n]).toContain(
					`${source.publisher}, ${source.title[lang]}`,
				);
				expect(
					lines[n].endsWith(
						`${lang === "en" ? "Checked" : "Disemak"} ${norm(formatDate(source.checkedOn, lang))}.`,
					),
					lines[n],
				).toBe(true);
			}
			// A source with no Malay page says so on the Malay page.
			if (lang === "ms")
				expect(lines[0]).toBe(
					"Sumber: SC, Investment Checker (dalam bahasa Inggeris) (dibuka dalam tab baharu). Disemak 12 Disember 2026.",
				);
		},
	);

	it.each(LANGS)(
		"sets its title, and is marked in the header's More and the footer's own line, in %s",
		async (lang, words, site, path) => {
			await visit(path);
			expect(document.title).toBe(
				lang === "en"
					? entry(GUIDE).title
					: `${words.CHECK_FIRM.title} · Petawang`,
			);
			const banner = screen.getAllByRole("banner")[0];
			expect(
				within(banner).getByRole("button", { name: site.NAV.more }),
			).toHaveAttribute("data-current", "true");
			const footer = screen.getByRole("navigation", { name: site.FOOTER.nav });
			expect(
				within(footer)
					.getAllByRole("link")
					.filter((a) => a.getAttribute("aria-current") === "page")
					.map((a) => [a.textContent, a.getAttribute("href")]),
			).toEqual([[words.CHECK_FIRM.title, path]]);
		},
	);
});

describe("what the page never shows (#321, the owner's rules on #301)", () => {
	async function pageText(path: string) {
		const { container, unmount } = await visit(path);
		const main = text(container.querySelector("main"));
		unmount();
		return main;
	}
	/** The page's own words: its text without the quoted signs, which are the SC's and BNM's. */
	const withoutQuotes = (main: string, lang: "en" | "ms") =>
		[
			...SC_TIPU.map((s) => (lang === "en" ? tipuInEnglish(s) : s.ms)),
			...[...SC_SIGNS, ...BNM_SIGNS].map((s) => s[lang]),
		].reduce((rest, sign) => rest.replace(norm(sign), ""), main);

	it.each(LANGS)(
		"names no firm, platform or app, gives no rate or ranking, in %s",
		async (lang, __, ___, path) => {
			const main = await pageText(path);
			expect(main.length).toBeGreaterThan(3000);
			// "bank Islam" in lower case is Malay for "Islamic bank", as PIDM's own Malay page writes it,
			// not the bank of that name: that phrase, once, on the Malay page, and only it, is taken out.
			const generic = /\bbank perdagangan dan bank Islam berlesen\b/gu;
			expect(main.match(generic) ?? []).toHaveLength(lang === "ms" ? 1 : 0);
			expect(namesAFirm(main.replace(generic, ""))).toBe(false);
			expect(namesAFirm("bank perdagangan dan Bank Islam")).toBe(true);
			expect(main).not.toMatch(
				/Telegram|Facebook|WhatsApp|Instagram|TikTok|WeChat|Google|Apple/i,
			);
			expect(ratesIn(main)).toEqual([]);
			expect(main).not.toMatch(RANKS);
			expect(main).not.toMatch(/%/);
		},
	);

	it.each(LANGS)(
		"names nothing but the public bodies, their registers and the sources, in %s",
		async (lang, _, __, path) => {
			// An allow-list (CR321-10, as the savings guide's QA308-4): a firm no list of firms has yet,
			// named in the page's own words, is still caught. The quoted signs are the SC's and BNM's.
			const lines = withoutQuotes(await pageLines(path), lang);
			expect([...capitalisedIn(lines)].sort()).toEqual(
				[...CHECK_FIRM_PROPER_NAMES[lang]].sort(),
			);
		},
	);

	it.each(LANGS)(
		"never tells the reader what to do in its own words, in %s",
		async (lang, _, __, path) => {
			const main = await pageText(path);
			expect(withoutQuotes(main, lang)).not.toMatch(TELLS_THE_PERSON);
			// No checklist of Petawang's own: the only lists are the quoted ones.
			const { container, unmount } = await visit(path);
			const lists = container.querySelectorAll("main ul, main ol");
			const quoted = container.querySelectorAll("main blockquote ul");
			const nav = container.querySelectorAll("main nav ul, main nav ol");
			expect(lists.length).toBe(quoted.length + nav.length);
			unmount();
		},
	);
});
