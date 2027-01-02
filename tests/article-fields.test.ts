// The article fields the final layout reads (#167): a language part's optional `summary` ("In
// short"), and the shared part's optional `note` (per language) and `related` pages. Good ones
// reach the record and each language's page; bad ones fail the build with a clear message.

import { describe, expect, it } from "vitest";
import {
	articlePages,
	checkArticles,
	loadArticles,
	type RawArticle,
} from "../articles.ts";
import { inLang } from "../src/articles/article.ts";

const SHARED = {
	published: "2026-12-09",
	tags: ["budget-2027"],
	authors: ["atif", "claude"],
	sources: [
		{
			publisher: "Ministry of Finance Malaysia",
			title: "Budget 2027 infographics",
			href: "https://belanjawan.mof.gov.my/ms/2027/infografik",
			checked: "2026-12-09",
		},
	],
};
const part = (extra = "") =>
	`---\ntitle: A title\ndescription: A description.\ncardLine: A card line.\ncardAlt: A card.\n${extra}---\n\nA paragraph.\n\n## A heading\n`;
const raw = (
	shared: Record<string, unknown> = SHARED,
	en = part(),
	ms = part(),
): RawArticle => ({
	slug: "an-article",
	shared: JSON.stringify(shared),
	parts: { en, ms },
	others: [],
});
const TODAY = "2026-12-09";
const error = (article: RawArticle) => {
	try {
		checkArticles([article], TODAY);
	} catch (e) {
		return (e as Error).message;
	}
	throw new Error("no error");
};

describe("a language part's summary (#167)", () => {
	it("is optional, and kept as written when given", () => {
		const [plain] = checkArticles([raw()], TODAY).articles;
		expect(plain.text.en).not.toHaveProperty("summary");
		const [article] = checkArticles(
			[raw(SHARED, part("summary: The point first.\n"), part())],
			TODAY,
		).articles;
		expect(article.text.en?.summary).toBe("The point first.");
		expect(article.text.ms).not.toHaveProperty("summary");
	});

	it("is the only optional field: another unknown one still fails the build", () => {
		expect(error(raw(SHARED, part("summery: Typo.\n")))).toContain(
			"- an-article: en.md: unknown field summery",
		);
	});
});

describe("the shared part's note and related pages (#167)", () => {
	it("are optional, and given, reach the record; each page gets only its own language's note", () => {
		const [plain] = checkArticles([raw()], TODAY).articles;
		expect(plain).not.toHaveProperty("note");
		expect(plain).not.toHaveProperty("related");
		const [article] = checkArticles(
			[
				raw({
					...SHARED,
					note: { en: "Updated: now law." },
					related: ["pcb", "salary"],
				}),
			],
			TODAY,
		).articles;
		expect(article.note).toEqual({ en: "Updated: now law." });
		expect(article.related).toEqual(["pcb", "salary"]);
		expect(inLang(article, "en")?.note).toBe("Updated: now law.");
		expect(inLang(article, "ms")).not.toHaveProperty("note");
		expect(inLang(article, "ms")?.related).toEqual(["pcb", "salary"]);
	});

	it("fail the build when they're wrong", () => {
		for (const [shared, problem] of [
			[{ ...SHARED, note: "Updated." }, "note must map a language to its note"],
			[
				{ ...SHARED, note: { fr: "Mis à jour." } },
				"note names an unknown language: fr",
			],
			[{ ...SHARED, note: { ms: " " } }, "the Malay note is empty"],
			[{ ...SHARED, related: "pcb" }, "related must be a list"],
			[
				{ ...SHARED, related: ["pcb", "about"] },
				"related: not one of Petawang's pages (salary, map, epf, socso, eis, pcb): about",
			],
			[
				{ ...SHARED, related: ["pcb", "pcb"] },
				"a related page is listed twice",
			],
		] as const)
			expect(error(raw(shared)), problem).toContain(`- an-article: ${problem}`);
	});
});

describe("Budget 2027's layout fields (#167)", () => {
	const [article] = loadArticles(undefined, TODAY).articles;

	it("has an In short in each language, and links Salary, PCB and EPF at its end", () => {
		expect(article.text.en?.summary).toBe(
			"The bigger tax relief and lower tax rates for middle incomes are law from 1 January 2027, and Petawang now uses them. The RM2,000 minimum wage isn't law yet, so Petawang keeps RM1,700.",
		);
		expect(article.text.ms?.summary).toBe(
			"Pelepasan cukai yang lebih besar dan kadar cukai lebih rendah bagi pendapatan sederhana berkuat kuasa mulai 1 Januari 2027, dan Petawang sudah menggunakannya. Gaji minimum RM2,000 belum diwartakan, jadi Petawang kekal dengan RM1,700.",
		);
		expect(article.related).toEqual(["salary", "pcb", "epf"]);
		const [en, ms] = articlePages([article]);
		expect(en.body).toContain(
			'<h2 class="text-small font-semibold text-content-secondary">In short</h2>',
		);
		expect(ms.body).toContain(">Ringkasnya</h2>");
		expect(ms.body).toContain('href="/ms/pcb">PCB</a>');
	});
});
