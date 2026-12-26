// The Malay pages' search and sharing text (#113): every English page has a Malay twin with its
// own id, file and address; its title, description, card and JSON-LD are Malay, in ms-MY; and the
// Malay text keeps to the same limits and the brand's Malay wording rules.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as aboutMs from "#/about/wording.ms";
import { LATEST_YEAR } from "#/breakdown";
import * as educationMs from "#/education/wording.ms";
import { SITE_WORDS } from "#/site/words";
import { escapeRegExp } from "../escape-reg-exp";
import {
	builtPages,
	cardFor,
	type JsonLd,
	languageVersions,
	MALAY_DEFAULT_CARD,
	MALAY_TAGLINE,
	malayTwins,
	ORIGIN,
	PAGES,
	type PageEntry,
	SAFE_PATH,
	SCHEMES,
} from "./pages";
import { OG_TITLES, OG_TITLES_MS, pageTitle, titleFor } from "./titles";
import {
	avoidedMalayWords,
	avoidedWords,
	documentedMalayAvoids,
	unlawfulYear,
} from "./wording-check";

const ROOT = join(import.meta.dirname, "../..");
const AVOIDED = documentedMalayAvoids(
	readFileSync(join(ROOT, "CONTEXT.md"), "utf8"),
	readFileSync(join(ROOT, "docs/brand.md"), "utf8"),
);

const TWINS = malayTwins();
const twin = (id: string) =>
	TWINS.find((t) => t.id === `ms-${id}`) as PageEntry;
const each = TWINS.map((t) => [t.id, t] as const);

/** Every string a page shows people or machines: its fields, its card and its JSON-LD. */
function strings(value: unknown): string[] {
	if (typeof value === "string") return [value];
	if (value === null || typeof value !== "object") return [];
	return Object.values(value).flatMap(strings);
}

/** Every node of a page's graph. */
const graph = (entry: PageEntry) =>
	((entry.jsonLd as JsonLd)["@graph"] as JsonLd[]).filter(
		(node) => node["@type"] !== undefined,
	);

describe("the Malay twins (#113)", () => {
	it("give every English page a twin, and fail a page without Malay words", () => {
		expect(TWINS.map((t) => t.id)).toEqual(PAGES.map((p) => `ms-${p.id}`));
		for (const page of PAGES) {
			const malay = twin(page.id);
			expect(malay.lang, page.id).toBe("ms");
			expect(malay.file, page.id).toBe(`ms/${page.file}`);
			expect(malay.path, page.id).toBe(
				page.path === undefined ? undefined : `/ms${page.path}`,
			);
		}
		expect(() =>
			malayTwins([...PAGES, { ...PAGES[0], id: "new-page" }]),
		).toThrow("no Malay words for the page new-page");
	});

	it("keep ids, files and addresses unique across both languages, with one not-found page each", () => {
		const all = [...PAGES, ...TWINS];
		const unique = (values: unknown[]) =>
			new Set(values).size === values.length;
		expect(unique(all.map((e) => e.id))).toBe(true);
		expect(unique(all.map((e) => e.file))).toBe(true);
		expect(unique(all.flatMap((e) => (e.path ? [e.path] : [])))).toBe(true);
		// Pay changes stays out of search until it's finished (#586).
		const hidden = all.filter((e) => e.robots === "noindex");
		expect(hidden.map((e) => [e.id, e.file, e.path])).toEqual([
			["pay-changes", "pay-changes.html", "/pay-changes"],
			["not-found", "404.html", undefined],
			["ms-pay-changes", "ms/pay-changes.html", "/ms/pay-changes"],
			["ms-not-found", "ms/404.html", undefined],
		]);
		for (const entry of TWINS) {
			if (entry.path !== undefined) expect(entry.path).toMatch(SAFE_PATH);
			expect(entry.file).toMatch(/^ms\/[a-z0-9-]+\.html$/);
			expect(entry.id).toMatch(/^ms-[a-z0-9-]+$/);
		}
	});

	it.each(each)(
		"%s keeps to the English limits, which are not raised",
		(_, entry) => {
			expect(entry.title.length).toBeLessThanOrEqual(60);
			expect(entry.description.length).toBeLessThanOrEqual(155);
			expect(entry.og.name?.length ?? 0).toBeLessThanOrEqual(24);
			expect(entry.og.line?.length ?? 0).toBeLessThanOrEqual(60);
			expect(entry.title).toMatch(/ · Petawang$/);
			expect(entry.title).not.toMatch(/\b20\d\d\b/);
		},
	);

	it.each(each)(
		"%s keeps to the brand's Malay wording rules, and English's",
		(_, entry) => {
			for (const text of strings({ ...entry, card: cardFor(entry) })) {
				expect(avoidedMalayWords(text, AVOIDED), text).toEqual([]);
				expect(avoidedWords(text), text).toEqual([]);
				expect(unlawfulYear(text), text).toBe(false);
				// A plain hyphen in search and card text: the fonts and search snippets lack U+2011, and
				// U+2060 is for the page's own text only.
				expect(text, text).not.toMatch(/[‑⁠]/);
			}
		},
	);

	it.each(each)("%s is in Malay, not the English page's text", (_, entry) => {
		const english = PAGES.find((p) => `ms-${p.id}` === entry.id) as PageEntry;
		expect(entry.title).not.toBe(english.title);
		expect(entry.description).not.toBe(english.description);
		expect(entry.og.title).not.toBe(english.og.title);
		if (english.og.line) {
			expect(entry.og.line).not.toBe(english.og.line);
			expect(entry.og.alt).not.toBe(english.og.alt);
		}
		if (english.og.name) expect(entry.og.name).not.toBe(english.og.name);
		if (english.og.rules)
			expect(entry.og.rules).toBe(
				`Menggunakan peraturan tahun ${LATEST_YEAR}.`,
			);
	});

	it('start each Malay alt\'s title from a small letter after "Petawang: ", as a sentence goes on (QA113-2)', () => {
		for (const entry of TWINS) {
			const alt = cardFor(entry).alt;
			const after = alt.match(/^Petawang: (\S+)/)?.[1] ?? "";
			// A word from a small letter, or an acronym, whose capitals stay.
			expect(after, entry.id).toMatch(/^(?:[a-z]|[A-Z]{2,}\b)/);
		}
		expect(cardFor(twin("epf")).alt).toMatch(/^Petawang: kadar caruman KWSP /);
		expect(cardFor(twin("pcb")).alt).toMatch(/^Petawang: potongan cukai /);
	});

	it("put the Malay tagline on every Malay card and in Salary's description, as English has its own", () => {
		expect(MALAY_TAGLINE).toBe("Peta wang anda.");
		for (const entry of TWINS)
			expect(cardFor(entry).tagline, entry.id).toBe(MALAY_TAGLINE);
		expect(cardFor(twin("not-found"))).toBe(MALAY_DEFAULT_CARD);
		expect(twin("salary").description.endsWith(MALAY_TAGLINE)).toBe(true);
		for (const page of PAGES) expect(cardFor(page).tagline).toBeUndefined();
	});

	it("follow the year in the same strings as English", () => {
		const later = malayTwins(PAGES, LATEST_YEAR + 100);
		const text = (pages: PageEntry[]) =>
			JSON.stringify(pages, (key, value) =>
				["dateModified", "datePublished", "citation"].includes(key)
					? undefined
					: value,
			);
		expect(
			text(TWINS).replaceAll(String(LATEST_YEAR), String(LATEST_YEAR + 100)),
		).toBe(text(later));
	});
});

describe("the Malay JSON-LD (#113)", () => {
	const withGraph = TWINS.filter((t) => t.jsonLd);

	it("is on every Malay page that has an English graph", () => {
		expect(withGraph.map((t) => t.id)).toEqual(
			PAGES.filter((p) => p.jsonLd).map((p) => `ms-${p.id}`),
		);
	});

	it.each(withGraph.map((t) => [t.id, t] as const))(
		"%s says ms-MY on every node that names a language but the site's, which names both, and its page is the Malay address",
		(_, entry) => {
			const nodes = graph(entry);
			for (const node of nodes.filter((n) => "inLanguage" in n))
				expect(node.inLanguage, String(node["@type"])).toEqual(
					node["@type"] === "WebSite" ? ["en-MY", "ms-MY"] : "ms-MY",
				);
			const own = nodes.find((n) =>
				["WebApplication", "Article", "AboutPage"].includes(
					n["@type"] as string,
				),
			) as JsonLd;
			expect(own.url).toBe(`${ORIGIN}${entry.path}`);
			expect(own["@id"]).toMatch(
				new RegExp(`^${escapeRegExp(ORIGIN)}${entry.path}#`),
			);
			expect(own.description ?? entry.description).toBe(entry.description);
			const english = PAGES.find((p) => `ms-${p.id}` === entry.id) as PageEntry;
			expect(JSON.stringify(own)).not.toBe(
				JSON.stringify(graph(english).find((n) => n["@type"] === own["@type"])),
			);
		},
	);

	it("cites each Malay Article's source by its Malay title and publisher, as the page shows them (PM113-2)", () => {
		for (const scheme of SCHEMES) {
			const article = graph(twin(scheme)).find(
				(n) => n["@type"] === "Article",
			) as JsonLd;
			const english = graph(
				PAGES.find((p) => p.id === scheme) as PageEntry,
			).find((n) => n["@type"] === "Article") as JsonLd;
			const [cited] = article.citation as JsonLd[];
			const [englishCited] = english.citation as JsonLd[];
			const id = (
				{ epf: "epf", socso: "perkeso", eis: "perkeso", pcb: "lhdn" } as const
			)[scheme];
			expect(cited.name, scheme).toBe(
				SITE_WORDS.ms.sourceTitle(id, LATEST_YEAR),
			);
			expect(cited.name, scheme).not.toBe(englishCited.name);
			expect((cited.publisher as JsonLd).name, scheme).toBe(
				SITE_WORDS.ms.sourcePublisher(id),
			);
			// The same document, checked the same day.
			expect(cited.url).toBe(englishCited.url);
			expect(cited.lastReviewed).toBe(englishCited.lastReviewed);
		}
		const epf = graph(twin("epf")).find((n) => n["@type"] === "Article");
		expect(JSON.stringify(epf)).toContain('"name":"KWSP"');
		expect(JSON.stringify(epf)).not.toContain('"name":"EPF"');
	});

	it("names both languages on the site's node only in a build with both, on every page (QA113-1)", () => {
		const site = (entry: PageEntry) =>
			graph(entry).find((n) => n["@type"] === "WebSite") as JsonLd;
		const on = builtPages(true).filter((p) => p.jsonLd);
		expect(on.length).toBe(2 * PAGES.filter((p) => p.jsonLd).length);
		for (const entry of on)
			expect(site(entry).inLanguage, entry.id).toEqual(["en-MY", "ms-MY"]);
		for (const entry of builtPages(false).filter((p) => p.jsonLd))
			expect(site(entry).inLanguage, entry.id).toBe("en-MY");
		// Otherwise the English pages' graphs are as they were.
		const others = (entry: PageEntry) =>
			graph(entry).filter((n) => n["@type"] !== "WebSite");
		for (const page of PAGES.filter((p) => p.jsonLd))
			expect(
				others(on.find((p) => p.id === page.id) as PageEntry),
				page.id,
			).toEqual(others(page));
	});

	it("builds both languages for the same year and publisher (CR113-3)", () => {
		// No publisher named (`who` null): every graph, in both languages, names the site instead.
		const later = builtPages(true, LATEST_YEAR + 1, null);
		expect(later.filter((p) => p.lang === "ms")).toHaveLength(PAGES.length);
		for (const entry of later.filter((p) => p.og.rules))
			expect(entry.og.rules, entry.id).toContain(String(LATEST_YEAR + 1));
		for (const entry of later.filter((p) => p.jsonLd)) {
			const publisher = graph(entry).find(
				(n) => n["@id"] === `${ORIGIN}/about#publisher`,
			) as JsonLd;
			expect(publisher.name, entry.id).toBe("Petawang");
		}
	});

	it("heads each Malay Article with the page's Malay h1", () => {
		for (const scheme of SCHEMES) {
			const article = graph(twin(scheme)).find(
				(n) => n["@type"] === "Article",
			) as JsonLd;
			expect(article.headline, scheme).toBe(educationMs.headline(scheme));
		}
	});
});

describe("the Malay titles (#113)", () => {
	it("are the registry's, and /about's Malay page names are the same words", () => {
		for (const entry of TWINS) {
			const id = entry.id.replace(/^ms-/, "") as keyof typeof OG_TITLES;
			expect(entry.og.title).toBe(OG_TITLES_MS[id]);
			expect(entry.title).toBe(pageTitle(id, "ms"));
		}
		expect(aboutMs.OG_TITLES).toEqual(OG_TITLES_MS);
		expect(Object.keys(OG_TITLES_MS).sort()).toEqual(
			Object.keys(OG_TITLES).sort(),
		);
	});

	it("are what the in-app lookup gives a Malay address, the not-found page's included", () => {
		for (const entry of TWINS)
			if (entry.path !== undefined)
				expect(titleFor(entry.path, entry.path), entry.id).toBe(entry.title);
		const notFound = twin("not-found").title;
		expect(titleFor("/ms/no-such-page", "__root__")).toBe(notFound);
		expect(titleFor("/ms/salary/more", "/ms/salary")).toBe(notFound);
		expect(titleFor("/ms", "__root__")).toBe(notFound);
		// Not under /ms: the English not-found page.
		expect(titleFor("/msx/salary", "__root__")).toBe(pageTitle("not-found"));
		expect(titleFor("/salary/ms", "__root__")).toBe(pageTitle("not-found"));
	});
});

describe("a page's language versions (#113)", () => {
	const both = [...PAGES, ...TWINS];

	it("are the English page and its twin, the same pair from either", () => {
		for (const page of PAGES.filter((p) => p.path)) {
			const pair = languageVersions(page, both);
			expect(pair).toEqual([page, twin(page.id)]);
			expect(languageVersions(twin(page.id), both)).toEqual(pair);
		}
	});

	it("are none for the not-found pages, or for a build without the Malay pages", () => {
		for (const page of PAGES) expect(languageVersions(page, PAGES)).toEqual([]);
		expect(
			languageVersions(
				PAGES.find((p) => p.id === "not-found") as PageEntry,
				both,
			),
		).toEqual([]);
		expect(languageVersions(twin("not-found"), both)).toEqual([]);
	});
});
