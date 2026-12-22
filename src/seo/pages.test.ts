import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { LATEST_YEAR } from "#/breakdown";
import { DATA_SOURCES } from "#/projection";
import { NAMED_BUREAUS_AND_LENDERS } from "../guides/test/names";
import {
	builtPages,
	canonical,
	cardFor,
	DEFAULT_CARD,
	isRealDay,
	languageVersions,
	malayTwins,
	ORIGIN,
	PAGES,
	type PageEntry,
	pagesFor,
	publisherNode,
	SAFE_PATH,
} from "./pages";
import { OG_TITLES, titleFor } from "./titles";
import { avoidedWords, unlawfulYear } from "./wording-check";

/** Every string a page shows people or machines: its fields, its card and its JSON-LD. */
function strings(value: unknown): string[] {
	if (typeof value === "string") return [value];
	if (value === null || typeof value !== "object") return [];
	return Object.values(value).flatMap(strings);
}

/** What breaks the brand's wording rules in an entry. */
function wordingProblems(entry: PageEntry): string[] {
	return strings({ ...entry, card: cardFor(entry) }).flatMap((text) => [
		...avoidedWords(text).map((word) => `"${word}" in: ${text}`),
		...(unlawfulYear(text) ? [`2027 without "not law" in: ${text}`] : []),
	]);
}

const byId = (id: string) => PAGES.find((e) => e.id === id) as PageEntry;
const each = PAGES.map((e) => [e.id, e] as const);

describe("the page registry", () => {
	it.each(each)("%s keeps to the length limits", (_, entry) => {
		expect(entry.title.length).toBeLessThanOrEqual(60);
		expect(entry.description.length).toBeLessThanOrEqual(155);
		// A page's own card (spec #27 §5.1). The site default card has no page name, and its
		// headline is the brand's one line, fixed by spec #27 §5.3 and pinned below.
		expect(entry.og.name?.length ?? 0).toBeLessThanOrEqual(24);
		expect(entry.og.line?.length ?? 0).toBeLessThanOrEqual(60);
	});

	it.each(each)("%s keeps to the brand's wording rules", (_, entry) => {
		expect(wordingProblems(entry)).toEqual([]);
	});

	it.each(each)(
		"%s gives its card both a line and an alt, or neither",
		(_, entry) => {
			expect(entry.og.line === undefined).toBe(entry.og.alt === undefined);
		},
	);

	it.each(each)("%s has a safe path and file", (_, entry) => {
		// A path joins the origin, and a file is written under dist/ (#30).
		if (entry.path !== undefined) expect(entry.path).toMatch(SAFE_PATH);
		expect(entry.file).toMatch(/^[a-z0-9-]+\.html$/);
		// The build removes Vite's index.html (seo-shells.ts, #31), so no page can use it.
		expect(entry.file).not.toBe("index.html");
	});

	it.each(each)(
		"%s dates its last change as a real day, if at all",
		(_, entry) => {
			// It becomes the sitemap's lastmod (#32): W3C date format, a real calendar day.
			if (entry.dateModified === undefined) return;
			expect(isRealDay(entry.dateModified)).toBe(true);
		},
	);

	it.each(each)(
		"%s ends its title with the site name, and no year",
		(_, entry) => {
			expect(entry.title).toMatch(/ · Petawang$/);
			expect(entry.title).not.toMatch(/\b20\d\d\b/);
		},
	);

	it("gives every page a unique id, file and path", () => {
		const unique = (values: unknown[]) =>
			new Set(values).size === values.length;
		expect(unique(PAGES.map((e) => e.id))).toBe(true);
		expect(unique(PAGES.map((e) => e.file))).toBe(true);
		expect(unique(PAGES.flatMap((e) => (e.path ? [e.path] : [])))).toBe(true);
	});

	it("keeps the default card to the brand's wording rules", () => {
		for (const text of strings(DEFAULT_CARD)) {
			expect(avoidedWords(text)).toEqual([]);
			expect(unlawfulYear(text)).toBe(false);
		}
	});
});

describe("the wording checks themselves", () => {
	it("fail an entry that gives advice", () => {
		const fixture: PageEntry = {
			...byId("salary"),
			description: "You should put more into EPF.",
		};
		expect(wordingProblems(fixture)).toEqual([
			'"should" in: You should put more into EPF.',
		]);
	});

	it("catch an avoided word in any case, spacing or common ending", () => {
		for (const [text, word] of [
			["Our BEST guess", "best"],
			["You shouldn't guess.", "should"],
			["You shouldn’t guess.", "should"],
			["It is recommended", "recommend"],
			["Our recommendation", "recommend"],
			["Set your goals", "goal"],
			["It scored well", "score"],
			["Exactly right", "exact"],
			["Ratings", "rating"],
			["Reach financial\nfreedom", "financial freedom"],
			["A get-rich-quick plan", "get rich"],
		]) {
			expect(avoidedWords(text), text).toEqual([word]);
		}
	});

	it("don't catch a word that only contains one", () => {
		expect(avoidedWords("A goalkeeper's bestseller, on my shoulder")).toEqual(
			[],
		);
	});

	it("allow 2027 only next to not law", () => {
		expect(unlawfulYear("Proposed in Budget 2027, not yet law.")).toBe(false);
		expect(unlawfulYear("Budget 2027 proposals, not law yet.")).toBe(false);
		expect(unlawfulYear("Not law yet: the 2027 rates.")).toBe(false);
		expect(
			unlawfulYear(
				"Proposed in Budget 2027, not yet law Budget 2027 would raise the relief.",
			),
		).toBe(false);
		expect(unlawfulYear("Using 2027 rules.")).toBe(true);
		expect(
			unlawfulYear("Proposed in Budget 2027, not yet law. Using 2027 rules."),
		).toBe(true);
		expect(unlawfulYear("2027 rates are not lawful.")).toBe(true);
	});

	it("allow the PCB note's link to the Budget 2027 article, and nothing beside it (#169)", () => {
		expect(
			unlawfulYear(
				"Proposed in Budget 2027, not yet law Budget 2027 would raise the relief. Not used in Petawang's figures. What Budget 2027 changes",
			),
		).toBe(false);
		expect(unlawfulYear("What Budget 2027 changes. Using 2027 rules.")).toBe(
			true,
		);
		expect(unlawfulYear("What Budget 2027 changed")).toBe(true);
	});
});

describe("the year", () => {
	it("comes from LATEST_YEAR", () => {
		expect(byId("salary").description).toContain(`using ${LATEST_YEAR} rules`);
		expect(byId("salary").og.alt).toContain(`using ${LATEST_YEAR} rules`);
		expect(byId("salary").og.rules).toBe(`Using ${LATEST_YEAR} rules.`);
	});

	it("changes every string that names it, and no other", () => {
		const later = LATEST_YEAR + 100;
		// Days are days, not the rules' year, and an Article's sources are the year's own (#38's
		// tests check them against the page). Only those keys are left out, and only where they
		// are: an entry's own dateModified, and an Article node's dates and citations.
		const yearVarying = (holder: Record<string, unknown>, key: string) =>
			holder["@type"] === "Article"
				? ["dateModified", "datePublished", "citation"].includes(key)
				: (holder["@type"] === "AboutPage" || "file" in holder) &&
					key === "dateModified";
		const text = (year: number) =>
			JSON.stringify([pagesFor(year), DEFAULT_CARD], function (key, value) {
				return yearVarying(this, key) ? undefined : value;
			});
		const now = text(LATEST_YEAR);
		const then = text(later);
		expect(now).toContain(String(LATEST_YEAR));
		expect(now.replaceAll(String(LATEST_YEAR), String(later))).toBe(then);
	});
});

describe("the Salary entry", () => {
	const salary = pagesFor(2026).find((e) => e.id === "salary") as PageEntry;

	it("holds spec #27 §4.1's strings", () => {
		expect(salary).toMatchObject({
			path: "/salary",
			file: "salary.html",
			title: "Salary take-home calculator for Malaysia · Petawang",
			description:
				"See where a monthly salary goes in Malaysia: EPF, SOCSO, EIS, PCB, take-home and what your employer pays, using 2026 rules. Your money, mapped.",
			og: {
				title: "Salary take-home calculator for Malaysia",
				name: "Salary",
				line: "See where each ringgit goes, from EPF to income tax.",
				rules: "Using 2026 rules.",
				alt: "Petawang: salary take-home calculator for Malaysia. See where each ringgit goes, from EPF to income tax, using 2026 rules.",
			},
		});
		expect(salary.robots).toBeUndefined();
		expect(canonical(salary)).toBe(`${ORIGIN}/salary`);
		expect(cardFor(salary)).toEqual({
			name: salary.og.name,
			line: salary.og.line,
			rules: salary.og.rules,
			alt: salary.og.alt,
		});
	});

	it("has spec #27 §4.1's graph, with absolute addresses from ORIGIN", () => {
		expect(salary.jsonLd).toEqual({
			"@context": "https://schema.org",
			"@graph": [
				{
					"@type": "WebSite",
					"@id": `${ORIGIN}/#website`,
					url: `${ORIGIN}/`,
					name: "Petawang",
					inLanguage: "en-MY",
					publisher: { "@id": `${ORIGIN}/about#publisher` },
				},
				// The site's publisher, whatever the owner chooses (src/about/who.ts, #39).
				publisherNode(),
				{
					"@type": "WebApplication",
					"@id": `${ORIGIN}/salary#app`,
					name: "Petawang salary take-home calculator",
					url: `${ORIGIN}/salary`,
					description: salary.description,
					applicationCategory: "FinanceApplication",
					operatingSystem: "Any",
					browserRequirements: "Requires JavaScript.",
					isAccessibleForFree: true,
					inLanguage: "en-MY",
					isPartOf: { "@id": `${ORIGIN}/#website` },
				},
			],
		});
	});
});

describe("the Your map entry (#68)", () => {
	const map = pagesFor(2026).find((e) => e.id === "map") as PageEntry;

	it("holds its strings as the overview (#423), its card, its llms.txt sources and the day its data or text last changed", () => {
		expect(map).toMatchObject({
			path: "/map",
			file: "map.html",
			title: "Your map: your money on one screen · Petawang",
			description:
				"See your figures from Salary, Commitments, What you own and Tax relief on one screen, as each page shows them. Everything stays on your device.",
			og: {
				title: "Your map: your money on one screen",
				name: "Your map",
				line: "Your figures from the other pages, on one screen.",
				rules: "Using 2026 rules.",
				alt: "Petawang: Your map. Your figures from the other pages, on one screen, using 2026 rules.",
			},
			llms: "Sources: BNM and PIDM (Left after commitments), EPF's dividend record and Retirement Income Adequacy figures and DOSM's consumer price index (EPF retirement savings), and the Income Tax Act 1967, LHDN's Form TP1 notes and Public Ruling 7/2025 (Tax relief this year).",
			dateModified: "2026-12-21",
		});
		// Indexed: the empty state explains the page, and nothing personal is in the shell.
		expect(map.robots).toBeUndefined();
		expect(canonical(map)).toBe(`${ORIGIN}/map`);
		expect(cardFor(map)).toEqual({
			name: map.og.name,
			line: map.og.line,
			rules: map.og.rules,
			alt: map.og.alt,
		});
	});

	it("is dated no earlier than its data files' last check, so a refreshed file moves the sitemap's lastmod (#68 §6)", () => {
		const checked = Object.values(DATA_SOURCES)
			.map((source) => source.checkedOn)
			.sort();
		expect(checked).toHaveLength(3);
		expect((map.dateModified ?? "") >= (checked.at(-1) as string)).toBe(true);
	});

	it("follows the year in its card and nowhere else", () => {
		const later = pagesFor(2031).find((e) => e.id === "map") as PageEntry;
		expect(later.og.rules).toBe("Using 2031 rules.");
		expect(later.og.alt).toContain("using 2031 rules.");
		expect(later.description).toBe(map.description);
	});

	it("is a WebApplication shaped like Salary's, in the site graph", () => {
		expect(map.jsonLd).toEqual({
			"@context": "https://schema.org",
			"@graph": [
				{
					"@type": "WebSite",
					"@id": `${ORIGIN}/#website`,
					url: `${ORIGIN}/`,
					name: "Petawang",
					inLanguage: "en-MY",
					publisher: { "@id": `${ORIGIN}/about#publisher` },
				},
				publisherNode(),
				{
					"@type": "WebApplication",
					"@id": `${ORIGIN}/map#app`,
					name: "Petawang money overview",
					url: `${ORIGIN}/map`,
					description: map.description,
					applicationCategory: "FinanceApplication",
					operatingSystem: "Any",
					browserRequirements: "Requires JavaScript.",
					isAccessibleForFree: true,
					inLanguage: "en-MY",
					isPartOf: { "@id": `${ORIGIN}/#website` },
				},
			],
		});
	});
});

describe("the About entry (#39)", () => {
	const about = byId("about");

	it("holds #39's strings, its card and its update date", () => {
		expect(about).toMatchObject({
			path: "/about",
			file: "about.html",
			title: "About Petawang and how it works things out · Petawang",
			og: {
				title: "About Petawang and how it works things out",
				name: "About",
				line: "What Petawang is, and how its figures are worked out.",
				alt: "Petawang: about Petawang and how it works things out. What Petawang is, and how its figures are worked out.",
			},
			dateModified: "2026-12-07",
		});
		expect(about.description).toBe(
			"What Petawang is and isn't, where its rules come from, how its figures are worked out and checked, and what happens to what you enter.",
		);
		expect(about.robots).toBeUndefined();
		expect(canonical(about)).toBe(`${ORIGIN}/about`);
		expect(cardFor(about)).not.toBe(DEFAULT_CARD);
	});

	it("is an AboutPage, part of the WebSite, published by the site's publisher", () => {
		expect(about.jsonLd).toEqual({
			"@context": "https://schema.org",
			"@graph": [
				expect.objectContaining({ "@type": "WebSite" }),
				expect.objectContaining({ "@id": `${ORIGIN}/about#publisher` }),
				{
					"@type": "AboutPage",
					"@id": `${ORIGIN}/about#page`,
					url: `${ORIGIN}/about`,
					name: "About Petawang and how it works things out",
					description: about.description,
					inLanguage: "en-MY",
					dateModified: about.dateModified,
					publisher: { "@id": `${ORIGIN}/about#publisher` },
					isPartOf: { "@id": `${ORIGIN}/#website` },
				},
			],
		});
	});
});

describe("the What is CCRIS? entry (#224)", () => {
	const ccris = byId("ccris");

	it("holds copy §14's strings, its card from the drawer's line (copy §1) and its update date", () => {
		expect(ccris).toMatchObject({
			path: "/ccris",
			file: "ccris.html",
			title: "What is CCRIS? · Petawang",
			description:
				"What Bank Negara Malaysia's credit record holds, who can see it, and how to check your own for free.",
			og: {
				title: "What is CCRIS?",
				name: "What is CCRIS?",
				line: "Bank Negara Malaysia's record of loans",
				alt: "Petawang: What is CCRIS? Bank Negara Malaysia's record of loans.",
			},
			dateModified: "2026-12-11",
		});
		expect(ccris.robots).toBeUndefined();
		expect(canonical(ccris)).toBe(`${ORIGIN}/ccris`);
		expect(cardFor(ccris)).not.toBe(DEFAULT_CARD);
	});

	it("is an Article like the education pages, citing BNM's three sources with the days they were checked", () => {
		const graph = (ccris.jsonLd as { "@graph": Record<string, unknown>[] })[
			"@graph"
		];
		const article = graph[graph.length - 1];
		expect(article).toMatchObject({
			"@type": "Article",
			"@id": `${ORIGIN}/ccris#article`,
			url: `${ORIGIN}/ccris`,
			headline: "What is CCRIS?",
			inLanguage: "en-MY",
			datePublished: "2026-12-11",
			dateModified: "2026-12-11",
			license: "https://creativecommons.org/licenses/by/4.0/",
			publisher: { "@id": `${ORIGIN}/about#publisher` },
			isPartOf: { "@id": `${ORIGIN}/#website` },
		});
		expect(article.citation).toEqual(
			[
				[
					"CCRIS Report page",
					"https://www.bnm.gov.my/financial-consumers/ccris-report/",
				],
				[
					"CCRIS & eCCRIS FAQs",
					expect.stringMatching(
						/^https:\/\/www\.bnm\.gov\.my\/contact-us\/.*frequently-asked-questions/,
					),
				],
				[
					"participating financial institutions in CCRIS",
					"https://www.bnm.gov.my/financial-consumers/ccris-report/participating-financial-institutions-in-ccris/",
				],
			].map(([name, url]) => ({
				"@type": "WebPage",
				name,
				url,
				publisher: { "@type": "Organization", name: "BNM" },
				lastReviewed: "2026-12-10",
			})),
		);
	});

	it("names no credit bureau and no lender, in either language", () => {
		const twins = malayTwins().filter((e) => e.id === "ms-ccris");
		expect(twins).toHaveLength(1);
		for (const entry of [ccris, ...twins])
			expect(strings({ ...entry, card: cardFor(entry) }).join(" ")).not.toMatch(
				NAMED_BUREAUS_AND_LENDERS,
			);
	});
});

describe("the How loan interest works entry (#225)", () => {
	const interest = byId("interest");

	it("holds copy §15's title, the drafted short description, and its card from the drawer's line (copy §1)", () => {
		expect(interest).toMatchObject({
			path: "/interest",
			file: "interest.html",
			title: "How loan interest works · Petawang",
			description:
				"On the balance or flat rate: how each charges interest, what changed for car and personal loans, and what paying off early saves.",
			og: {
				title: "How loan interest works",
				name: "How loan interest works",
				line: "On the balance or flat rate",
				alt: "Petawang: How loan interest works. On the balance or flat rate.",
			},
			dateModified: "2026-12-11",
		});
		expect(interest.robots).toBeUndefined();
		expect(canonical(interest)).toBe(`${ORIGIN}/interest`);
		expect(cardFor(interest)).not.toBe(DEFAULT_CARD);
		const twin = malayTwins().find((e) => e.id === "ms-interest") as PageEntry;
		expect(twin).toMatchObject({
			path: "/ms/interest",
			title: "Cara faedah pinjaman dikira · Petawang",
			og: { name: "Cara faedah dikira", line: "Atas baki atau kadar rata" },
		});
		expect(canonical(twin)).toBe(`${ORIGIN}/ms/interest`);
	});

	it("is an Article citing BNM's two sources, in the page's language, with the days they were checked", () => {
		const article = (entry: PageEntry) => {
			const graph = (entry.jsonLd as { "@graph": Record<string, unknown>[] })[
				"@graph"
			];
			return graph[graph.length - 1];
		};
		expect(article(interest)).toMatchObject({
			"@type": "Article",
			"@id": `${ORIGIN}/interest#article`,
			headline: "How loan interest works",
			inLanguage: "en-MY",
			datePublished: "2026-12-11",
			dateModified: "2026-12-11",
			license: "https://creativecommons.org/licenses/by/4.0/",
		});
		const cite = (name: string, url: string) => ({
			"@type": "WebPage",
			name,
			url,
			publisher: { "@type": "Organization", name: "BNM" },
			lastReviewed: "2026-12-11",
		});
		const pd = "https://www.bnm.gov.my/media/k5xe1vh3/pd-pf-sep25.pdf";
		expect(article(interest).citation).toEqual([
			cite(
				"Consumer Guide on the Hire-Purchase (Amendment) Act 2026",
				"https://www.bnm.gov.my/media/pqxcntct/hp-consumer-guide_en_2026.pdf",
			),
			cite("Personal Financing policy document", pd),
		]);
		const twin = malayTwins().find((e) => e.id === "ms-interest") as PageEntry;
		expect(article(twin).citation).toEqual([
			cite(
				"Panduan Pengguna tentang Akta Sewa Beli (Pindaan) 2026",
				"https://www.bnm.gov.my/media/pcamr0bu/hp-consumer-guide_bm_2026.pdf",
			),
			cite("dokumen dasar Pembiayaan Peribadi", pd),
		]);
	});

	it("names no credit bureau and no lender, in either language", () => {
		const twins = malayTwins().filter((e) => e.id === "ms-interest");
		expect(twins).toHaveLength(1);
		for (const entry of [interest, ...twins])
			expect(strings({ ...entry, card: cardFor(entry) }).join(" ")).not.toMatch(
				NAMED_BUREAUS_AND_LENDERS,
			);
	});
});

describe("the How tax relief works entry (#334)", () => {
	const reliefs = byId("reliefs");
	const twin = () =>
		malayTwins().find((e) => e.id === "ms-reliefs") as PageEntry;
	const article = (entry: PageEntry) => {
		const graph = (entry.jsonLd as { "@graph": Record<string, unknown>[] })[
			"@graph"
		];
		return graph[graph.length - 1];
	};

	it("holds tax-relief-copy.md §16's headline, description and line, in both languages", () => {
		expect(reliefs).toMatchObject({
			path: "/reliefs",
			file: "reliefs.html",
			title: "How tax relief works · Petawang",
			description:
				"Relief, rebate and donation: how each lowers income tax, what PCB already counts, what Form TP1 is, and when reliefs are claimed.",
			og: {
				title: "How tax relief works",
				name: "How tax relief works",
				line: "Relief, rebate and donation",
				alt: "Petawang: How tax relief works. Relief, rebate and donation.",
			},
			dateModified: "2026-12-13",
		});
		expect(reliefs.robots).toBeUndefined();
		expect(canonical(reliefs)).toBe(`${ORIGIN}/reliefs`);
		expect(cardFor(reliefs)).not.toBe(DEFAULT_CARD);
		expect(twin()).toMatchObject({
			path: "/ms/reliefs",
			file: "ms/reliefs.html",
			lang: "ms",
			title: "Memahami pelepasan cukai · Petawang",
			description:
				"Pelepasan, rebat dan derma: cara setiap satu mengurangkan cukai, apa yang sudah dikira oleh PCB, apa itu Borang TP1, dan bila pelepasan dituntut.",
			og: {
				title: "Memahami pelepasan cukai",
				// Exactly a card's 24 characters, so no shorter name.
				name: "Memahami pelepasan cukai",
				line: "Pelepasan, rebat dan derma",
				alt: "Petawang: memahami pelepasan cukai. Pelepasan, rebat dan derma.",
			},
		});
		expect(twin().og.name).toHaveLength(24);
		expect(canonical(twin())).toBe(`${ORIGIN}/ms/reliefs`);
		for (const entry of [reliefs, twin()])
			expect(entry.description.length).toBeLessThanOrEqual(155);
	});

	it("is listed right after PCB, and the two languages name each other", () => {
		const ids = PAGES.map((e) => e.id);
		expect(ids.indexOf("reliefs")).toBe(ids.indexOf("pcb") + 1);
		const pages = builtPages(true);
		const en = pages.find((e) => e.id === "reliefs") as PageEntry;
		expect(languageVersions(en, pages).map((e) => e.path)).toEqual([
			"/reliefs",
			"/ms/reliefs",
		]);
	});

	it("is an Article citing LHDN's four sources, in the page's language, with the days they were checked", () => {
		expect(article(reliefs)).toMatchObject({
			"@type": "Article",
			"@id": `${ORIGIN}/reliefs#article`,
			headline: "How tax relief works",
			inLanguage: "en-MY",
			datePublished: "2026-12-12",
			dateModified: "2026-12-13",
			license: "https://creativecommons.org/licenses/by/4.0/",
		});
		const cite = (name: string, url: string, lastReviewed = "2026-12-12") => ({
			"@type": "WebPage",
			name,
			url,
			publisher: { "@type": "Organization", name: "LHDN" },
			lastReviewed,
		});
		const act =
			"https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf";
		const pr = "https://www.hasil.gov.my/wp-content/uploads/pr-7-2025.pdf";
		expect(article(reliefs).citation).toEqual([
			cite("Income Tax Act 1967, online version as at 1 January 2026", act),
			cite("Public Ruling No. 7/2025", pr),
			cite(
				"Tax reliefs page",
				"https://www.hasil.gov.my/en/individu/pelepasan-cukai/",
			),
			cite(
				"Tax refund page",
				"https://www.hasil.gov.my/en/individu/bayaran/cukai-terlebih-bayar/",
				"2026-12-13",
			),
		]);
		expect(article(twin())).toMatchObject({
			headline: "Memahami pelepasan cukai",
			inLanguage: "ms-MY",
		});
		expect(article(twin()).citation).toEqual([
			cite(
				"Akta Cukai Pendapatan 1967, versi dalam talian setakat 1 Januari 2026",
				act,
			),
			cite("Ketetapan Umum No. 7/2025", pr),
			cite(
				"halaman Pelepasan Cukai",
				"https://www.hasil.gov.my/individu/pelepasan-cukai/",
			),
			cite(
				"halaman Cukai Terlebih Bayar",
				"https://www.hasil.gov.my/individu/bayaran/cukai-terlebih-bayar/",
				"2026-12-13",
			),
		]);
	});
});

describe("the publisher (#39)", () => {
	type Node = Record<string, unknown>;
	const graph = (entry: PageEntry) => entry.jsonLd?.["@graph"] as Node[];
	const pointers = (entry: PageEntry) =>
		graph(entry).flatMap((node) =>
			node.publisher ? [[node["@type"], node.publisher]] : [],
		);
	const withJsonLd = PAGES.filter((e) => e.jsonLd);

	it("is the Petawang organisation at /about while the owner names no one", () => {
		expect(publisherNode(null)).toEqual({
			"@type": "Organization",
			"@id": `${ORIGIN}/about#publisher`,
			name: "Petawang",
			url: `${ORIGIN}/about`,
		});
		// The same when the owner has written the section and chosen to name no one.
		expect(
			publisherNode({
				paragraphs: { en: ["Fixture."], ms: ["Fixture."] },
				contact: { text: "x", href: "mailto:x@example.invalid" },
				publisher: null,
			}),
		).toEqual(publisherNode(null));
	});

	it.each(withJsonLd.map((e) => [e.id, e] as const))(
		"%s: every node's publisher is the one publisher node in its graph",
		(_, entry) => {
			const nodes = graph(entry);
			const publishers = nodes.filter(
				(n) => n["@id"] === `${ORIGIN}/about#publisher`,
			);
			expect(publishers).toEqual([publisherNode()]);
			// The WebSite always; each Article and the AboutPage too.
			expect(pointers(entry).map(([type]) => type)).toEqual(
				nodes
					.filter((n) =>
						["WebSite", "Article", "AboutPage"].includes(n["@type"] as string),
					)
					.map((n) => n["@type"]),
			);
			for (const [, pointer] of pointers(entry))
				expect(pointer).toEqual({ "@id": `${ORIGIN}/about#publisher` });
		},
	);

	it("follows the owner's choice on every page, with only a name and /about", () => {
		const person = pagesFor(LATEST_YEAR, {
			paragraphs: {
				en: ["Fixture paragraph naming A. Fixture."],
				ms: ["Perenggan contoh yang menamakan A. Fixture."],
			},
			contact: { text: "x", href: "mailto:x@example.invalid" },
			publisher: { type: "Person", name: "A. Fixture" },
		});
		for (const entry of person.filter((e) => e.jsonLd))
			expect(
				graph(entry).find((n) => n["@id"] === `${ORIGIN}/about#publisher`),
				entry.id,
			).toEqual({
				"@type": "Person",
				"@id": `${ORIGIN}/about#publisher`,
				name: "A. Fixture",
				url: `${ORIGIN}/about`,
			});
	});

	it("gives the owner's public profile as sameAs, only when they've named themselves", () => {
		const base = {
			paragraphs: {
				en: ["Fixture paragraph naming A. Fixture."],
				ms: ["Perenggan contoh yang menamakan A. Fixture."],
			},
			contact: { text: "x", href: "mailto:x@example.invalid" },
			profile: {
				text: { en: "A. Fixture on GitHub", ms: "A. Fixture di GitHub" },
				href: "https://example.invalid/a",
			},
		} as const;
		expect(
			publisherNode({
				...base,
				publisher: { type: "Person", name: "A. Fixture" },
			}),
		).toEqual({
			"@type": "Person",
			"@id": `${ORIGIN}/about#publisher`,
			name: "A. Fixture",
			url: `${ORIGIN}/about`,
			sameAs: "https://example.invalid/a",
		});
		expect(publisherNode({ ...base, publisher: null })).not.toHaveProperty(
			"sameAs",
		);
	});
});

describe("the not-found entry", () => {
	const notFound = byId("not-found");

	it("holds spec #27 §4.3's strings, with no address and the default card", () => {
		expect(notFound).toMatchObject({
			file: "404.html",
			title: "Page not found · Petawang",
			description:
				"The address you followed has no page. The salary breakdown is on Petawang's Salary page.",
			og: { title: "Page not found" },
			robots: "noindex",
		});
		expect(notFound.path).toBeUndefined();
		expect(canonical(notFound)).toBeUndefined();
		expect(notFound.jsonLd).toBeUndefined();
		expect(cardFor(notFound)).toBe(DEFAULT_CARD);
	});
});

describe("the default card", () => {
	it("carries the brand's one line and no page name", () => {
		expect(DEFAULT_CARD.line).toBe(
			"Petawang maps your money using Malaysia's public rules and benchmarks.",
		);
		expect(DEFAULT_CARD.name).toBeUndefined();
	});
});

describe("the origin", () => {
	// Split, so this file doesn't hold the host it looks for.
	const HOST = ["finance", "alserembani", "com"].join(".");
	const SRC = join(import.meta.dirname, "..");

	it("is the site's address", () => {
		expect(ORIGIN).toBe(`https://${HOST}`);
	});

	it("is written once, in one file under src/", () => {
		const found: string[] = [];
		const walk = (dir: string) => {
			for (const name of readdirSync(dir)) {
				const path = join(dir, name);
				if (statSync(path).isDirectory()) walk(path);
				else {
					const count = readFileSync(path, "utf8").split(HOST).length - 1;
					for (let i = 0; i < count; i++) {
						found.push(relative(SRC, path).replace(/\\/g, "/"));
					}
				}
			}
		};
		walk(SRC);
		expect(found).toEqual(["seo/origin.ts"]);
	});
});

describe("the titles the client sets (titles.ts, CR11-5)", () => {
	it("are the registry's titles, for every page with an address and for the not-found page", () => {
		for (const entry of PAGES)
			if (entry.path !== undefined)
				expect(titleFor(entry.path, entry.path), entry.id).toBe(entry.title);
		const notFound = PAGES.find((e) => e.id === "not-found");
		expect(titleFor("/no-such-page", "__root__")).toBe(notFound?.title);
	});

	it("leave the title to a page with a parameter, which sets its own (#165)", () => {
		expect(
			titleFor("/articles/belanjawan-2027", "/articles/$slug"),
		).toBeUndefined();
		// An address under it that no route matches in full is still not found.
		const notFound = PAGES.find((e) => e.id === "not-found");
		expect(titleFor("/articles/a/b", "__root__")).toBe(notFound?.title);
	});

	it("cover exactly the registry's pages, so a new page can't be left without one", () => {
		expect(Object.keys(OG_TITLES).sort()).toEqual(
			PAGES.map((e) => e.id).sort(),
		);
		for (const entry of PAGES)
			expect(entry.og.title, entry.id).toBe(
				OG_TITLES[entry.id as keyof typeof OG_TITLES],
			);
	});

	it("import only the languages' module, so the app's entry chunk doesn't carry the registry", () => {
		const source = readFileSync(join(import.meta.dirname, "titles.ts"), "utf8");
		expect(source.match(/^import\b.*$/gm)).toEqual([
			'import { isMalayPath, type Lang, PREFIX } from "../site/language";',
		]);
		const language = readFileSync(
			join(import.meta.dirname, "../site/language.ts"),
			"utf8",
		);
		expect(language).not.toMatch(/^\s*import\b/m);
	});
});

describe("the Tax relief entry (#326)", () => {
	const taxRelief = byId("tax-relief");

	it("holds copy §16's title, description for the latest year, and card, in both languages", () => {
		expect(taxRelief).toMatchObject({
			path: "/tax-relief",
			file: "tax-relief.html",
			title: "Tax relief · Petawang",
			description: `Add up your tax reliefs for ${LATEST_YEAR} against each limit, and see an estimate of what could come back when you file. What you enter stays on your device.`,
			og: {
				title: "Tax relief",
				name: "Tax relief",
				line: "Your tax reliefs against each limit, and a possible refund.",
				alt: "Petawang: Tax relief. Your tax reliefs against each limit, and a possible refund.",
			},
			dateModified: "2026-12-12",
			llms: "Sources: the Income Tax Act 1967, LHDN's Form TP1 notes and Public Ruling 7/2025.",
		});
		expect(taxRelief.robots).toBeUndefined();
		expect(canonical(taxRelief)).toBe(`${ORIGIN}/tax-relief`);
		expect(cardFor(taxRelief)).not.toBe(DEFAULT_CARD);
		const twin = malayTwins().find(
			(e) => e.id === "ms-tax-relief",
		) as PageEntry;
		expect(twin).toMatchObject({
			path: "/ms/tax-relief",
			file: "ms/tax-relief.html",
			lang: "ms",
			title: "Pelepasan cukai · Petawang",
			description: `Pelepasan cukai anda bagi tahun ${LATEST_YEAR} berbanding setiap had, dan anggaran bayaran balik semasa mengisi borang cukai. Semuanya kekal pada peranti anda.`,
			og: {
				title: "Pelepasan cukai",
				name: "Pelepasan cukai",
				// Copy §16's line, shortened to a card's 60 characters.
				line: "Pelepasan cukai berbanding had, dan anggaran bayaran balik.",
				alt: "Petawang: pelepasan cukai. Pelepasan cukai anda berbanding setiap had, dan anggaran bayaran balik.",
			},
		});
		expect(twin.llms).toBeUndefined();
		expect(canonical(twin)).toBe(`${ORIGIN}/ms/tax-relief`);
	});

	it("names only the year whose rules are law: another year changes the description alone", () => {
		const other = pagesFor(2025).find(
			(e) => e.id === "tax-relief",
		) as PageEntry;
		expect(other.description).toContain("for 2025 against");
		expect({ ...other, description: "", jsonLd: null }).toEqual({
			...taxRelief,
			description: "",
			jsonLd: null,
		});
	});
});

describe("the What you own entry (#307)", () => {
	const own = byId("what-you-own");
	const twin = malayTwins().find(
		(e) => e.id === "ms-what-you-own",
	) as PageEntry;
	/** The page's WebApplication node in its JSON-LD graph. */
	const app = (entry: PageEntry) =>
		(entry.jsonLd as { "@graph": Record<string, unknown>[] })["@graph"].find(
			(node) => node["@type"] === "WebApplication",
		);

	it("holds copy §1's name and §17's drafts: description, card, app name and the day its text last changed, in both languages (QA307-6, CR307-12)", () => {
		expect(own).toMatchObject({
			path: "/what-you-own",
			file: "what-you-own.html",
			title: "What you own · Petawang",
			description:
				"List what you have in accounts, schemes and investments, and the things you own, each as at its own month. What you enter stays on your device.",
			og: {
				title: "What you own",
				name: "What you own",
				line: "Savings, investments and things you own.",
				alt: "Petawang: What you own. Savings, investments and things you own.",
			},
			dateModified: "2026-12-13",
		});
		expect(app(own)).toMatchObject({
			"@id": `${ORIGIN}/what-you-own#app`,
			name: "Petawang what you own list",
			description: own.description,
			inLanguage: "en-MY",
		});
		expect(own.robots).toBeUndefined();
		expect(cardFor(own)).not.toBe(DEFAULT_CARD);
		expect(twin).toMatchObject({
			path: "/ms/what-you-own",
			file: "ms/what-you-own.html",
			lang: "ms",
			title: "Harta anda · Petawang",
			description:
				"Senaraikan nilai akaun, skim, pelaburan dan barang milik anda, setiap satu pada bulannya sendiri. Apa yang anda masukkan kekal pada peranti anda.",
			og: {
				title: "Harta anda",
				name: "Harta anda",
				line: "Simpanan, pelaburan dan barang milik anda.",
				alt: "Petawang: harta anda. Simpanan, pelaburan dan barang milik anda.",
			},
			dateModified: "2026-12-13",
		});
		expect(app(twin)).toMatchObject({
			name: "Senarai harta Petawang",
			description: twin.description,
			inLanguage: "ms-MY",
		});
	});
});

describe("the Simulator entry (#317)", () => {
	const sim = byId("simulator");
	const twin = malayTwins().find((e) => e.id === "ms-simulator") as PageEntry;
	/** The page's WebApplication node in its JSON-LD graph. */
	const app = (entry: PageEntry) =>
		(entry.jsonLd as { "@graph": Record<string, unknown>[] })["@graph"].find(
			(node) => node["@type"] === "WebApplication",
		);

	it("holds copy §27's drafts: title, description, card, app name, the llms line and the day its text last changed, in both languages (CR317-9)", () => {
		expect(sim).toMatchObject({
			path: "/simulator",
			file: "simulator.html",
			title: "Simulator: try a retirement age · Petawang",
			description:
				"Try a retirement age and a salary increase on what you've added on What you own, in today's money. What you enter stays on your device.",
			og: {
				title: "Simulator: try a retirement age",
				name: "Retirement simulator",
				line: "Try a retirement age and your own figures.",
				alt: "Petawang: Retirement simulator. Try a retirement age and your own figures.",
			},
			dateModified: "2026-12-13",
		});
		expect(sim.llms).toContain("DOSM's consumer price index and wage survey");
		expect(app(sim)).toMatchObject({
			"@id": `${ORIGIN}/simulator#app`,
			name: "Petawang retirement simulator",
			description: sim.description,
			inLanguage: "en-MY",
		});
		expect(sim.robots).toBeUndefined();
		expect(cardFor(sim)).not.toBe(DEFAULT_CARD);
		expect(twin).toMatchObject({
			path: "/ms/simulator",
			file: "ms/simulator.html",
			lang: "ms",
			title: "Simulator: cuba umur persaraan berbeza · Petawang",
			description:
				"Cuba umur persaraan dan kenaikan gaji yang berbeza berdasarkan Harta anda, dalam nilai wang hari ini. Apa yang anda masukkan kekal pada peranti anda.",
			og: {
				title: "Simulator: cuba umur persaraan berbeza",
				name: "Simulator persaraan",
				line: "Cuba umur persaraan berbeza dengan angka anda sendiri.",
				alt: "Petawang: simulator persaraan. Cuba umur persaraan berbeza dengan angka anda sendiri.",
			},
			dateModified: "2026-12-13",
		});
		expect(twin.llms).toBeUndefined();
		expect(app(twin)).toMatchObject({
			"@id": `${ORIGIN}/ms/simulator#app`,
			name: "Simulator persaraan Petawang",
			description: twin.description,
			inLanguage: "ms-MY",
		});
	});
});
