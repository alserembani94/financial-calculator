// The Petawang skill (#610): a file people keep in their own AI, where a mistake can't be corrected
// later. So every link, key, page address, tool name and number in it is checked against the app.
// docs/skill.md says how to change it.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { skillEntry } from "@modelcontextprotocol/server/ext/skills";
import { describe, expect, it } from "vitest";
import { YEARS } from "../src/breakdown/years.ts";
import {
	KEYS,
	LINE_KEYS,
	readLink,
	writeLines,
	writeLink,
	writeOwn,
} from "../src/prefill/link.ts";
import { TO_PAY_CHANGES as TO_PAY_CHANGES_MS } from "../src/salary/wording.ms.ts";
import { TO_PAY_CHANGES } from "../src/salary/wording.ts";
import { builtPages, ORIGIN } from "../src/seo/pages.ts";
import { connect } from "./calculator-tool-setup.ts";

const NAME = "petawang-malaysia-money";
const repo = join(import.meta.dirname, "..");
const skill = readFileSync(join(repo, "skills", NAME, "SKILL.md"), "utf8");
const redirects = readFileSync(join(repo, "public/_redirects"), "utf8");

/** Everything between backticks, in order. */
const code = [...skill.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
/** The keys its tables describe: the first cell of a row, which can name two. */
const listedKeys = [...skill.matchAll(/^\| ((?:`[a-z]+`(?:, )?)+) \|/gm)]
	.flatMap((m) => [...m[1].matchAll(/`([a-z]+)`/g)])
	.map((m) => m[1]);
const row = (key: string) =>
	skill
		.split("\n")
		.find((line) => new RegExp(`^\\| .*\`${key}\`.* \\|`).test(line)) as string;

/** A link's values as the reader took them, written as a link again: a dropped value is missing. */
function readAndWritten(hash: string): string[] {
	const link = readLink(hash);
	if (link.kind !== "values" || link.notes.unusable || link.notes.askedYear)
		return [`${hash}: ${JSON.stringify(link)}`];
	return [
		writeLink(link.values),
		writeLines(link.lines ?? []),
		writeOwn(link.own?.items ?? [], null),
	]
		.filter(Boolean)
		.join("&")
		.split("&")
		.sort();
}

describe("the Petawang skill", () => {
	it("is a skill Claude accepts, with a version", async () => {
		const { frontmatter } = await skillEntry(NAME, { "SKILL.md": skill });
		expect(frontmatter.name).toBe(NAME);
		expect(NAME.length).toBeLessThanOrEqual(64);
		expect(NAME).not.toMatch(/claude|anthropic/);
		expect((frontmatter.description as string).length).toBeGreaterThan(200);
		expect((frontmatter.description as string).length).toBeLessThanOrEqual(
			1024,
		);
		expect(frontmatter.metadata).toEqual({
			version: expect.stringMatching(/^\d+\.\d+\.\d+$/),
		});
	});

	it("gives example links that Petawang takes whole, on pages that exist", () => {
		const links = [
			...skill.matchAll(/https:\/\/[^\s`#]+(\/go\/[a-z/-]+)#([^\s`]+)/g),
		];
		expect(links.map(([link]) => link.startsWith(`${ORIGIN}/go/`))).toEqual([
			true,
			true,
			true,
		]);
		for (const [, page, hash] of links) {
			expect(redirects).toMatch(new RegExp(`^${page} `, "m"));
			expect(readAndWritten(hash)).toEqual(hash.split("&").sort());
		}
	});

	it("names the pages that take a link, in both languages", () => {
		const pages = /`<page>` is (.+)\. In Malay, `\/go\/ms\/<page>`/.exec(skill);
		const names = [...(pages?.[1] ?? "").matchAll(/`([a-z-]+)`/g)].map(
			(m) => m[1],
		);
		const taken = (at: string) =>
			[...redirects.matchAll(new RegExp(`^/go/${at}([a-z-]+) `, "gm"))]
				.map((m) => m[1])
				.sort();
		expect(names.sort()).toEqual(taken(""));
		expect(names).toEqual(taken("ms/"));
	});

	it("gives page addresses that exist, each with a Malay page", () => {
		const paths = [
			...skill.matchAll(/https:\/\/finance\.alserembani\.com(\/[a-z/-]+)/g),
		]
			.map((m) => m[1])
			.filter((path) => !path.startsWith("/go/"));
		const built = builtPages(true).map((page) => page.path);
		expect(new Set(paths)).toEqual(
			new Set([
				"/tax-relief",
				"/ms/tax-relief",
				"/simulator",
				"/savings-and-investments",
				"/interest",
				"/pay-changes",
			]),
		);
		for (const path of paths) {
			expect(built).toContain(path);
			expect(built).toContain(`/ms${path.replace(/^\/ms/, "")}`);
		}
	});

	it("calls Salary's link to Pay changes by the words on the page", () => {
		expect(skill).toContain(
			`choose ${TO_PAY_CHANGES[1]} (${TO_PAY_CHANGES_MS[1]}) on that page`,
		);
	});

	it("lists every key a link takes, but for the ones left out on purpose", () => {
		const leftOut = [
			// The only version there is.
			"v",
			// PPZ's deduction for a wife. The page has it beside the zakat working, where it's explained.
			"wife",
		];
		expect([...listedKeys, ...leftOut].sort()).toEqual(
			[...KEYS, ...LINE_KEYS, "own"].sort(),
		);
	});

	it("gives values and types that a link takes", () => {
		const types = (key: string) =>
			[...row(key).matchAll(/`([a-z]+:)`/g)].map((m) => `${key}=${m[1]}500`);
		const values = (key: string) =>
			[...row(key).matchAll(/`([a-z-]+|\d+)`/g)]
				.map((m) => m[1])
				.filter((value) => value !== key && value !== "kids");
		const given = [
			...code.filter((text) => /^[a-z]+=[\w.:]+$/.test(text)),
			...["loan", "pay", "own"].flatMap(types),
			...["epftype", "zakat", "skbbk"].flatMap((key) =>
				values(key).map((value) => `${key}=${value}`),
			),
			...values("status")
				.filter((value) => value !== "married")
				.map((value) => `status=${value}`),
			...values("spouse").map((value) => `status=married&spouse=${value}`),
		];
		// Five examples in the tables, 5 loans, 3 payments, 13 things owned, 3 flags and a type, then
		// 3 statuses (one again beside `kids`) and 2 for a spouse.
		expect(given).toHaveLength(34);
		for (const hash of given)
			expect(readAndWritten(hash)).toEqual(hash.split("&").sort());
	});

	it("offers each earlier year of rules, and no other", () => {
		expect(
			[...row("year").matchAll(/`(\d{4})`/g)].map((m) => Number(m[1])),
		).toEqual(YEARS.slice(0, -1));
	});

	it("names the calculator tool's three tools, and an input one of them takes", async () => {
		const client = await connect("modern");
		const { tools } = await client.listTools();
		await client.close();
		const named = skill.match(/\b[a-z_]+_breakdown\b/g);
		expect([...new Set(named)].sort()).toEqual(tools.map((t) => t.name).sort());
		expect(skill).toContain("the tool's `takeHome`");
		expect(
			tools.find((t) => t.name === "commitments_breakdown")?.inputSchema
				.properties,
		).toHaveProperty("takeHome");
	});

	// People keep their copy for years, so a rate or a benchmark in it would go out of date unseen.
	it("holds no number that can go out of date", () => {
		const text = skill
			.replace(/^---\n[\s\S]*?\n---\n/, "")
			.replace(/https:\/\/\S+/g, "")
			.replace(/^(#+ )?\d\. /gm, "$1");
		const numbers = new Set(text.match(/\d+(?:,\d{3})*(?:\.\d+)?%?/g));
		expect(numbers).toEqual(
			new Set([
				// The parts of a year, and ages in the law on EPF, which the link's keys depend on.
				"12",
				"26",
				"55",
				"60",
				"18",
				// The scheme's name, LINDUNG 24 Jam.
				"24",
				// What a link takes: its limits, its flags and an earlier year.
				"20",
				"100000",
				"1",
				"0",
				"2025",
				// The example: RM800 of a take-home of RM4,000, and the amounts in the tables' examples.
				"800",
				"800.00",
				"4,000",
				"4,000.00",
				"20.00%",
				"8000",
				"8000.50",
				"825.30",
				"120",
				"3000",
				"900",
				"12000",
			]),
		);
	});
});
