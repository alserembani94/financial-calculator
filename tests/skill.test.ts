// The Petawang skill (#610): a file people keep in their own AI, where a mistake can't be corrected
// later. So every link, key, page address, tool name and number in it is checked against the app.
// docs/skill.md says how to change it.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { skillEntry } from "@modelcontextprotocol/server/ext/skills";
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it, vi } from "vitest";
import { buildHasSkill } from "../launch-switch.ts";
import { SKILL_FILE, skillFile, skillZip } from "../skill-zip.ts";
import { SALARY_MAX } from "../src/breakdown/details.ts";
import { YEARS } from "../src/breakdown/years.ts";
import { LINES_MAX } from "../src/commitments/index.ts";
import {
	KEYS,
	LINE_KEYS,
	OWN_MAX,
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
const skill = readFileSync(SKILL_FILE, "utf8");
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

	it("gives no other kind of address: only Petawang's, and values only after a #", () => {
		const all = skill.match(/https?:\/\/[^\s`)]+/g) ?? [];
		expect(all.length).toBeGreaterThan(10);
		for (const address of all) {
			expect(address.startsWith(ORIGIN), address).toBe(true);
			expect(address, address).not.toContain("?");
			if (address.includes("/go/")) expect(address).toContain("#");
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

	it("gives the limits a link keeps", () => {
		expect(skill).toContain(
			`one key for each loan or payment, up to ${LINES_MAX}\n`,
		);
		expect(skill).toContain(`one \`own\` for each thing, up to ${OWN_MAX},`);
		expect(row("gross")).toContain(`up to ${SALARY_MAX / 100}.`);
	});

	it("never lets a link clear a saved salary: names each key that would", () => {
		const said = /never ([^:]+) without `gross`/.exec(skill)?.[1] ?? "";
		const named = [...said.matchAll(/`([a-z]+)`/g)].map((m) => m[1]);
		// `keepsSavedSalary` (src/prefill/unsaved.ts): age, EPF savings, their type and a year are safe.
		const safe = [
			"gross",
			"age",
			"epf",
			"epftype",
			"epfs",
			"epff",
			"year",
			"v",
		];
		const leftOut = ["wife"];
		expect([...named, ...safe, ...leftOut].sort()).toEqual([...KEYS].sort());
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
			.replace(/^ {2}version: .*$/m, "")
			.replace(/https:\/\/\S+/g, "")
			.replace(/^(#+ )?\d\. /gm, "$1");
		expect(text).not.toMatch(/per ?cent/i);
		const times: Record<string, number> = {};
		for (const [number] of text.matchAll(/\d+(?:,\d{3})*(?:\.\d+)?%?/g))
			times[number] = (times[number] ?? 0) + 1;
		// How often each is there, so a number that's fine as an age can't slip in as a rate.
		expect(times).toEqual({
			// The parts of a year, and the ages the link's keys and Your map depend on.
			"12": 2,
			"26": 1,
			"18": 2,
			"55": 3,
			"60": 2,
			// The scheme's name, LINDUNG 24 Jam.
			"24": 1,
			// What a link takes: its limits (checked above), its flags and the earlier years.
			"20": 2,
			"100000": 1,
			"1": 1,
			"0": 1,
			"2025": 1,
			"2026": 1,
			// The example: RM800 of a take-home of RM4,000.
			"800": 1,
			"800.00": 1,
			"4,000": 1,
			"4,000.00": 1,
			"20.00%": 1,
			// Amounts in the tables' examples.
			"8000": 1,
			"8000.50": 1,
			"825.30": 1,
			"120": 1,
			"3000": 1,
			"900": 1,
			"12000": 1,
		});
	});
});

describe("the Petawang skill's ZIP (#611)", () => {
	/** What the build writes, by file name. */
	const written = (on: boolean) => {
		const files: Record<string, Uint8Array> = {};
		const hook = skillFile(on).generateBundle as unknown as (
			this: unknown,
		) => void;
		hook.call({
			emitFile: (file: { fileName: string; source: Uint8Array }) => {
				files[file.fileName] = file.source;
			},
		});
		return files;
	};

	it("holds the source file and nothing else, in the skill's folder", () => {
		const files = written(true);
		expect(Object.keys(files)).toEqual([`${NAME}.zip`]);
		const inside = unzipSync(files[`${NAME}.zip`]);
		expect(Object.keys(inside)).toEqual([`${NAME}/SKILL.md`]);
		expect(strFromU8(inside[`${NAME}/SKILL.md`])).toBe(skill);
	});

	it("is the same bytes on another day, in another time zone", () => {
		const zone = process.env.TZ;
		const made = ["Asia/Kuala_Lumpur", "America/Los_Angeles"].map((TZ, i) => {
			process.env.TZ = TZ;
			vi.setSystemTime(new Date(Date.UTC(2026 + i, 5, 1)));
			return skillZip(skill);
		});
		if (zone === undefined) delete process.env.TZ;
		else process.env.TZ = zone;
		expect(made[0]).toEqual(made[1]);
	});

	it("isn't in the build until it launches, unless a build asks for it", () => {
		expect(written(false)).toEqual({});
		expect(buildHasSkill({})).toBe(false);
		expect(buildHasSkill({ PETAWANG_SKILL: "" })).toBe(false);
		expect(buildHasSkill({ PETAWANG_SKILL: "on" })).toBe(true);
		expect(buildHasSkill({}, true)).toBe(true);
		for (const launched of [false, true])
			expect(() => buildHasSkill({ PETAWANG_SKILL: "yes" }, launched)).toThrow(
				/PETAWANG_SKILL is "yes"/,
			);
	});
});
