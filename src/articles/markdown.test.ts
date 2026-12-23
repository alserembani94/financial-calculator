import { describe, expect, it } from "vitest";
import { parseMarkdown } from "./markdown";

describe("the article Markdown subset (#141)", () => {
	it("reads headings, paragraphs, lists, tables, links, bold and own images", () => {
		expect(
			parseMarkdown(
				[
					"## A heading",
					"### A smaller one",
					"",
					"A paragraph over",
					"two lines, with **bold [and a link](https://example.my/a)**.",
					"",
					"- one",
					"- [two](/pcb)",
					"",
					"1. first",
					"2. second",
					"",
					"| A | B |",
					"| --- | :---: |",
					"| **1** | 2 |",
					"",
					"![A chart of the tax rates](/articles/chart.png)",
				].join("\n"),
			),
		).toEqual([
			{ type: "heading", level: 2, children: ["A heading"] },
			{ type: "heading", level: 3, children: ["A smaller one"] },
			{
				type: "paragraph",
				children: [
					"A paragraph over two lines, with ",
					{
						type: "strong",
						children: [
							"bold ",
							{
								type: "link",
								href: "https://example.my/a",
								children: ["and a link"],
							},
						],
					},
					".",
				],
			},
			{
				type: "list",
				ordered: false,
				items: [["one"], [{ type: "link", href: "/pcb", children: ["two"] }]],
			},
			{ type: "list", ordered: true, items: [["first"], ["second"]] },
			{
				type: "table",
				head: [["A"], ["B"]],
				rows: [[[{ type: "strong", children: ["1"] }], ["2"]]],
			},
			{
				type: "image",
				src: "/articles/chart.png",
				alt: "A chart of the tax rates",
			},
		]);
	});

	it.each([
		["<b>bold</b>", "raw HTML isn't allowed"],
		["Text <!-- a comment -->", "raw HTML isn't allowed"],
		["<script>alert(1)</script>", "raw HTML isn't allowed"],
		["Tom &amp; Jerry", "an HTML entity isn't allowed"],
		["# A title", "a level-1 heading"],
		["#### Deep", "a heading below level 3"],
		["##No space", "a heading without a space after #"],
		["> A quote", "a quote isn't allowed"],
		["```\ncode\n```", "a code block isn't allowed"],
		["Some `code`", "code isn't allowed"],
		["    indented", "an indented line isn't allowed"],
		["---", "a horizontal rule isn't allowed"],
		["* item", "a list item that doesn't start with -"],
		["*emphasis*", "not *emphasis*"],
		["_emphasis_", "not _emphasis_"],
		["**open", "a ** with no closing **"],
		["[a link](javascript:alert(1))", "a link must go to this site"],
		["[a link](http://example.my)", "a link must go to this site"],
		["[a link](//example.my)", "a link must go to this site"],
		["[a](https://x.my/a_(b))", "a ( or ) in a link's address"],
		["[a](https://x.my/(b)", "a ( or ) in a link's address"],
		["![](/a.png)", "an image needs alt text"],
		["![A picture](https://example.my/a.png)", "an image must be our own file"],
		["Text ![A picture](/a.png)", "an image must be on a line of its own"],
		["| A | B |\n| 1 | 2 |", "a table needs a | --- | row"],
		["| A | B |\n| --- | --- |\n| 1 |", "a table row has 1 cells, not 2"],
		["- one\n1. two", "a list mixes - and numbered items"],
		["Text\n> quote", "a quote isn't allowed"],
	])("rejects %j", (markdown, message) => {
		expect(() => parseMarkdown(markdown)).toThrow(message);
	});

	it("names the line, counted from the body's first line in its file", () => {
		expect(() => parseMarkdown("Fine.\n\n<b>no</b>", 7)).toThrow(
			"line 9: raw HTML isn't allowed",
		);
	});

	it("refuses a [ followed by many ** at once: the link pattern tried every way to split them (#499)", () => {
		const started = performance.now();
		expect(() => parseMarkdown(`[${"**".repeat(40)}`)).toThrow(
			"a [ that doesn't start a [text](address) link",
		);
		expect(performance.now() - started).toBeLessThan(1000);
	});

	it("keeps < and & that aren't markup as text", () => {
		expect(parseMarkdown("Under < RM50 million, R&D 2 > 1")).toEqual([
			{ type: "paragraph", children: ["Under < RM50 million, R&D 2 > 1"] },
		]);
	});
});
