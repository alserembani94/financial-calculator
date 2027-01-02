// Each page's own entry in the registry: its title, description and JSON-LD.

import { describe, expect, it } from "vitest";
import { LATEST_YEAR } from "#/breakdown";
import { DATA_SOURCES } from "#/projection";
import { NAMED_BUREAUS_AND_LENDERS } from "../guides/test/names";
import {
	builtPages,
	canonical,
	cardFor,
	DEFAULT_CARD,
	languageVersions,
	malayTwins,
	ORIGIN,
	PAGES,
	type PageEntry,
	pagesFor,
	publisherNode,
} from "./pages";
import { byId, strings } from "./test/pages-setup";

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
			dateModified: "2027-01-02",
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
			dateModified: "2027-01-02",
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

	it("is an Article citing its five sources, in the page's language, with the days they were checked", () => {
		expect(article(reliefs)).toMatchObject({
			"@type": "Article",
			"@id": `${ORIGIN}/reliefs#article`,
			headline: "How tax relief works",
			inLanguage: "en-MY",
			datePublished: "2026-12-12",
			dateModified: "2027-01-02",
			license: "https://creativecommons.org/licenses/by/4.0/",
		});
		const cite = (
			name: string,
			url: string,
			lastReviewed = "2026-12-12",
			publisher = "LHDN",
		) => ({
			"@type": "WebPage",
			name,
			url,
			publisher: { "@type": "Organization", name: publisher },
			lastReviewed,
		});
		const act =
			"https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf";
		const act890 =
			"https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3901594_BI/ACT%20890%20-%20FINANCE%20ACT%202026.pdf";
		const pr = "https://www.hasil.gov.my/wp-content/uploads/pr-7-2025.pdf";
		expect(article(reliefs).citation).toEqual([
			cite("Income Tax Act 1967, online version as at 1 January 2026", act),
			cite("Finance Act 2026 (Act 890)", act890, "2027-01-02", "AGC"),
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
			cite("Akta Kewangan 2026 (Akta 890)", act890, "2027-01-02", "AGC"),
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
			dateModified: "2027-01-02",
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

describe("the Pay changes entry (#586)", () => {
	it("is open to search engines, with a card and an app name of its own in both languages", () => {
		const twin = malayTwins().find((e) => e.id === "ms-pay-changes");
		for (const [entry, title, app, path] of [
			[
				byId("pay-changes"),
				"Pay changes during the year · Petawang",
				"Petawang pay changes calculator",
				"/pay-changes",
			],
			[
				twin as PageEntry,
				"Perubahan gaji sepanjang tahun · Petawang",
				"Kalkulator perubahan gaji Petawang",
				"/ms/pay-changes",
			],
		] as const) {
			expect(entry).toMatchObject({
				title,
				path,
				dateModified: "2027-01-02",
			});
			expect(entry.robots).toBeUndefined();
			expect(cardFor(entry)).not.toBe(DEFAULT_CARD);
			expect(JSON.stringify(entry.jsonLd)).toContain(app);
		}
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
