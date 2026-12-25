// The files the build writes for assistants (#37): the plugin's own output, read back as a crawler
// would get it. /llms.txt's contents are in llms-txt.test.ts, /rules.json and its schema's in
// answer-files.rules.test.ts.

import { describe, expect, it } from "vitest";
import { PAGES } from "../src/seo/pages.ts";
import { avoidedWords, unlawfulYear } from "../src/seo/wording-check.ts";
import { emitted, files, rules, schema } from "./answer-files-setup.ts";

describe("the plugin", () => {
	it("writes exactly the three files", () => {
		expect(Object.keys(files).sort()).toEqual([
			"llms.txt",
			"rules.json",
			"rules.schema.json",
		]);
	});

	it("fails the build rather than write an llms.txt with no page", async () => {
		await expect(
			emitted(PAGES.filter((p) => p.robots === "noindex")),
		).rejects.toThrow(/no page for llms.txt/);
	});
});

describe("both files' wording", () => {
	/** Every string value in a JSON document. */
	const strings = (value: unknown): string[] =>
		typeof value === "string"
			? [value]
			: value && typeof value === "object"
				? Object.values(value).flatMap(strings)
				: [];

	it.each([
		["llms.txt", () => [files["llms.txt"]]],
		["rules.json", () => strings(rules)],
		["rules.schema.json", () => strings(schema)],
	])("%s has no word the brand avoids and no 2027", (_, texts) => {
		for (const text of texts()) {
			expect(avoidedWords(text), text).toEqual([]);
			expect(unlawfulYear(text), text).toBe(false);
		}
	});

	it("the check finds an avoided word in the same kind of text", () => {
		expect(avoidedWords(`${files["llms.txt"]} The best rate.`)).toEqual([
			"best",
		]);
	});
});
