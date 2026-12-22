// The Simulator never signals and never goal-seeks (ADR-0001, ADR-0011; #318): no string, in English
// or Malay, says whether an amount is enough or works out what would reach it, and the screen draws
// nothing in a signal colour. Every string is walked whole (src/site/test/wording-walk.ts), so a line
// added later is checked too. The checks test themselves against lines that must fail them, so they
// can't quietly lose what they catch (CR318-6); that nothing works out what would reach an amount
// is checked as figures too, in ./project.test.ts.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { avoidedWords } from "#/seo/wording-check";
import { pairs } from "#/site/test/wording-walk";
import {
	ALLOWED,
	allowedOut,
	GOAL_SEEKING_EN,
	GOAL_SEEKING_MS,
	keyOf,
	SIGNAL_CLASS,
} from "./test/guards";
import { CHART } from "./wording";
import { CHART as CHART_MS } from "./wording.ms";

const [, en, ms] = pairs.find(([name]) => name === "simulator") ?? [];

/** Lines a goal-seeking or judging page would say: each check must catch every one (CR318-6). */
const BAD_EN = [
	"You need RM 300 more a month.",
	"Add RM 300 a month and it's reached at 58.",
	"RM 300 more a month would get you there by 58.",
	"Reaches it if you add RM 200 a month",
	"Not enough.",
	"That's enough.",
	"You're RM 20,000 short.",
	"A gap of RM 20,000.",
	"Required: RM 400 a month",
	"Increase your contributions",
	"Great!",
	"You're on track.",
	"It falls short at 60.",
	// RE318-3.
	"Still below your amount at 60.",
	"RM 2,000 away from your amount.",
	"RM 2,000 missing.",
	"Keep it up!",
	"Nice work.",
	"Try saving RM 100 more.",
];
const BAD_MS = [
	"Anda perlu RM 300 lagi sebulan.",
	"Tambah RM 300 sebulan untuk mencapainya pada umur 58.",
	"Jumlah ini mencukupi.",
	"Tidak cukup.",
	"Kurang RM 20,000.",
	"Jurang RM 20,000",
	"Simpan RM 300 lagi sebulan supaya dicapai pada umur 58.",
	"Anda mesti menyimpan lebih",
	"Bagus!",
	"Simpan lebih bagi mencapai jumlah anda",
	"Tingkatkan caruman anda",
	// RE318-3.
	"Masih di bawah jumlah anda.",
	"Jumlah ini memadai.",
	"Anda wajib menambah simpanan.",
	"Tahniah!",
	"Teruskan menyimpan.",
	"Hampir sampai.",
	"Simpan lebih setiap bulan.",
];

describe("the Simulator's words (#318)", () => {
	it("walks every string in both languages", () => {
		expect(en?.size ?? 0).toBeGreaterThan(80);
		expect(ms?.size).toBe(en?.size);
	});

	it("the checks catch every line a goal-seeking or judging page would say (CR318-6)", () => {
		expect(BAD_EN.filter((line) => !GOAL_SEEKING_EN.test(line))).toEqual([]);
		expect(BAD_MS.filter((line) => !GOAL_SEEKING_MS.test(line))).toEqual([]);
	});

	it("no English string uses a word brand.md avoids, or one that judges or goal-seeks", () => {
		const found = [...(en ?? [])].filter(([key, text]) => {
			const rest = allowedOut(text, key);
			return avoidedWords(rest).length > 0 || GOAL_SEEKING_EN.test(rest);
		});
		expect(found).toEqual([]);
	});

	it("no Malay string judges or goal-seeks", () => {
		const found = [...(ms ?? [])].filter(([key, text]) =>
			GOAL_SEEKING_MS.test(allowedOut(text, key)),
		);
		expect(found).toEqual([]);
	});

	it("each allowed phrase is still in its string, so none outlives the line it was for", () => {
		const unused = Object.entries(ALLOWED).flatMap(([key, phrases]) =>
			phrases.filter(
				(phrase) =>
					![...(en ?? []), ...(ms ?? [])].some(
						([walked, text]) =>
							keyOf(walked) === key &&
							text.replaceAll("\u2060", "").includes(phrase),
					),
			),
		);
		expect(unused).toEqual([]);
	});

	it("the amount to compare with is never a target: its help says Petawang doesn't judge it", () => {
		expect(en?.get("simulator.SETTINGS.compareHelp")).toContain(
			"Petawang doesn't say whether it's enough.",
		);
		expect(ms?.get("simulator.SETTINGS.compareHelp")).toContain(
			"Petawang tidak menilai sama ada ia mencukupi.",
		);
	});
});

describe("the Simulator's screen (#318)", () => {
	const files = readdirSync(import.meta.dirname).filter(
		(file) => file.endsWith(".tsx") && !file.includes(".test."),
	);

	it("the check catches signal colours, prefixed or not, and a signal's tone (CR318-6)", () => {
		for (const bad of [
			'className="text-negative"',
			'className="dark:text-negative"',
			'className="@md:bg-positive"',
			'className="border-negative"',
			'className="stroke-positive"',
			'className="fill-negative"',
			'<InlineAlert tone="negative">',
			'<InlineAlert tone="positive">',
			'<InlineAlert tone="warning">',
			"<Signal",
			// RE318-3.
			'className="text-[var(--color-negative)]"',
			"<InlineAlert tone={toneOf(result)}>",
		])
			expect(bad).toMatch(SIGNAL_CLASS);
	});

	it("draws nothing in a signal colour, and uses no signal, in any of its files", () => {
		expect(files).toContain("SimulatorScreen.tsx");
		expect(files).toContain("Parts.tsx");
		for (const file of files)
			expect(
				readFileSync(join(import.meta.dirname, file), "utf8"),
				file,
			).not.toMatch(SIGNAL_CLASS);
	});
});

/** The chart's tier labels, at the edges of "k" and "m" (#64), and of "ribu" and "juta" (#112). */
describe("the chart's tiers in short form", () => {
	it.each([
		[270_000, "270k", "270 ribu"],
		[999_000, "999k", "999 ribu"],
		[999_950, "1m", "1 juta"],
		[999_999.99, "1m", "1 juta"],
		[1_000_000, "1m", "1 juta"],
		[1_300_000, "1.3m", "1.3 juta"],
		[1_250_000, "1.25m", "1.25 juta"],
	])("RM%d reads RM %s, and RM %s in Malay", (ringgit, inEnglish, inMalay) => {
		const sen = Math.round(ringgit * 100);
		// No-break spaces inside the amount, so only the spaces in the name can wrap.
		expect(CHART.tiers.basic(sen)).toBe(`Basic Savings RM\u00a0${inEnglish}`);
		expect(CHART_MS.tiers.basic(sen)).toBe(
			`Simpanan Asas RM\u00a0${inMalay.replace(" ", "\u00a0")}`,
		);
	});
});
