import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { LATEST_YEAR } from "#/breakdown";
import {
	canonical,
	cardFor,
	DEFAULT_CARD,
	isRealDay,
	ORIGIN,
	PAGES,
	type PageEntry,
	pagesFor,
	SAFE_PATH,
} from "./pages";

/**
 * The words `docs/brand.md` lists under "Avoid" that a machine can check (spec #27 §6.1), as
 * whole words with their common endings ("goals", "recommended", "exactly", "shouldn't"),
 * case ignored.
 */
const AVOIDED = [
	"should",
	"recommend",
	"best",
	"guaranteed",
	"exact",
	"goal",
	"score",
	"rating",
	"financial freedom",
	"passive income",
	"hustle",
	"get rich",
];
const ENDINGS = "(?:s|es|d|ed|ly|ation|ations|n['’]t)?";

function avoidedWords(text: string): string[] {
	return AVOIDED.filter((word) =>
		new RegExp(`\\b${word.replace(/ /g, "[\\s-]+")}${ENDINGS}\\b`, "i").test(
			text,
		),
	);
}

/** Whether "2027" appears anywhere but next to "not law" or "not yet law". */
function unlawfulYear(text: string): boolean {
	const labelled =
		/2027[^.]{0,40}not (?:yet )?law\b|not (?:yet )?law\b[^.]{0,40}2027/gi;
	return /2027/.test(text.replace(labelled, ""));
}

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

	it.each(
		each,
	)("%s gives its card both a line and an alt, or neither", (_, entry) => {
		expect(entry.og.line === undefined).toBe(entry.og.alt === undefined);
	});

	it.each(each)("%s has a safe path and file", (_, entry) => {
		// A path joins the origin, and a file is written under dist/ (#30).
		if (entry.path !== undefined) expect(entry.path).toMatch(SAFE_PATH);
		expect(entry.file).toMatch(/^[a-z0-9-]+\.html$/);
		// The build removes Vite's index.html (seo-shells.ts, #31), so no page can use it.
		expect(entry.file).not.toBe("index.html");
	});

	it.each(
		each,
	)("%s dates its last change as a real day, if at all", (_, entry) => {
		// It becomes the sitemap's lastmod (#32): W3C date format, a real calendar day.
		if (entry.dateModified === undefined) return;
		expect(isRealDay(entry.dateModified)).toBe(true);
	});

	it.each(
		each,
	)("%s ends its title with the site name, and no year", (_, entry) => {
		expect(entry.title).toMatch(/ · Petawang$/);
		expect(entry.title).not.toMatch(/\b20\d\d\b/);
	});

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
		expect(unlawfulYear("Using 2027 rules.")).toBe(true);
		expect(unlawfulYear("2027 rates are not lawful.")).toBe(true);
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
		const now = JSON.stringify([pagesFor(LATEST_YEAR), DEFAULT_CARD]);
		const then = JSON.stringify([pagesFor(later), DEFAULT_CARD]);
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
				},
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
		expect(found).toEqual(["seo/pages.ts"]);
	});
});
