// The article's element tree (#167): "On this page" from the body's headings, and the byline.

import { describe, expect, it } from "vitest";
import type { Child, El } from "./element";
import { parseMarkdown } from "./markdown";
import { byline, CONTENTS_ID, contents, PANEL_CONTENTS_ID } from "./tree";

/** A byline as text, its links as `[name](href)`. */
const text = (children: readonly Child[]): string =>
	children
		.map((child) =>
			typeof child === "string"
				? child
				: `[${text(child.children)}](${child.attrs?.href})`,
		)
		.join("");

describe('"On this page" (#167)', () => {
	it("lists the body's h2s in order, not its h3s, each with an id from its words", () => {
		const body = parseMarkdown(
			[
				"Before any heading.",
				"",
				"## What's changing",
				"### A smaller one",
				"",
				"## What it means in **ringgit**",
				"",
				"## Read [more](/pcb)",
			].join("\n"),
		);
		expect(contents(body)).toEqual([
			{ id: "whats-changing", text: "What's changing" },
			{ id: "what-it-means-in-ringgit", text: "What it means in ringgit" },
			{ id: "read-more", text: "Read more" },
		]);
	});

	it("writes Malay headings as plain ids, accents dropped, and numbers kept", () => {
		const body = parseMarkdown(
			"## Apa yang berubah?\n\n## Bila Petawang akan dikemas kini?\n\n## Café 2027 — RM2,000\n",
		);
		expect(contents(body).map((entry) => entry.id)).toEqual([
			"apa-yang-berubah",
			"bila-petawang-akan-dikemas-kini",
			"cafe-2027-rm2-000",
		]);
	});

	it("never repeats an id, or takes the contents' own, and names a heading of symbols 'section'", () => {
		const body = parseMarkdown(
			"## Notes\n\n## Notes\n\n## Notes\n\n## On this page\n\n## On this page panel\n\n## ???\n\n## …\n",
		);
		expect(contents(body).map((entry) => entry.id)).toEqual([
			"notes",
			"notes-2",
			"notes-3",
			`${CONTENTS_ID}-2`,
			`${PANEL_CONTENTS_ID}-2`,
			"section",
			"section-2",
		]);
	});

	it("is empty for a body with no h2", () => {
		expect(
			contents(parseMarkdown("Just a paragraph.\n\n### A small one\n")),
		).toEqual([]);
	});
});

describe("the byline (#141, #167)", () => {
	it('reads "By Atif, written with Claude (AI)", Atif linked to About and Claude to Anthropic', () => {
		expect(text(byline(["atif", "claude"], "en"))).toBe(
			"By [Atif](/about), written with [Claude (AI)](https://www.anthropic.com/claude)",
		);
	});

	it('reads "Oleh Atif, ditulis bersama Claude (AI)" in Malay, Atif linked to the Malay About', () => {
		expect(text(byline(["atif", "claude"], "ms"))).toBe(
			"Oleh [Atif](/ms/about), ditulis bersama [Claude (AI)](https://www.anthropic.com/claude)",
		);
	});

	it("puts the people first, whatever the order, and keeps (AI) with the AI's name", () => {
		expect(text(byline(["claude", "atif"], "en"))).toBe(
			"By [Atif](/about), written with [Claude (AI)](https://www.anthropic.com/claude)",
		);
		const claude = byline(["atif", "claude"], "en").at(-1) as El;
		expect(claude.children).toEqual(["Claude (AI)"]);
	});

	it("has no co-author part when a person wrote it alone", () => {
		expect(text(byline(["atif"], "en"))).toBe("By [Atif](/about)");
		expect(text(byline(["atif"], "ms"))).toBe("Oleh [Atif](/ms/about)");
	});
});
