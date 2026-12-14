// The Simulator never signals and never goal-seeks (ADR-0001, ADR-0011; #318): no string, in English
// or Malay, says whether an amount is enough or works out what would reach it, and the screen draws
// nothing in a signal colour. Every string is walked whole (src/site/test/wording-walk.ts), so a line
// added later is checked too.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { avoidedWords } from "#/seo/wording-check";
import { pairs } from "#/site/test/wording-walk";

const [, en, ms] = pairs.find(([name]) => name === "simulator") ?? [];

/** What a goal-seeking or judging line says in English: "you need RM X more a month", "on track". */
const GOAL_SEEKING_EN =
	/\b(?:need|needs|needed|should|goal|target|shortfall|short by|on track|behind|ahead of|to reach|save more|top up|good|bad|healthy|well done)\b/i;
/** The same in Malay (brand.md's Malay words to avoid, and the like). */
const GOAL_SEEKING_MS =
	/(?:^|[^\p{L}])(?:perlu|patut|sepatutnya|harus|matlamat|sasaran|kekurangan|ketinggalan|untuk mencapai|sihat|teruk|syabas|tambah lagi)(?=$|[^\p{L}])/iu;

describe("the Simulator's words (#318)", () => {
	it("walks every string in both languages", () => {
		expect(en?.size ?? 0).toBeGreaterThan(80);
		expect(ms?.size).toBe(en?.size);
	});

	it("no English string uses a word brand.md avoids, or one that judges or goal-seeks", () => {
		const found = [...(en ?? [])].filter(
			([, text]) => avoidedWords(text).length > 0 || GOAL_SEEKING_EN.test(text),
		);
		expect(found).toEqual([]);
	});

	it("no Malay string judges or goal-seeks", () => {
		const found = [...(ms ?? [])].filter(([, text]) =>
			GOAL_SEEKING_MS.test(text),
		);
		expect(found).toEqual([]);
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
	const source = readFileSync(
		join(import.meta.dirname, "SimulatorScreen.tsx"),
		"utf8",
	);
	it("draws nothing in a signal colour, and uses no signal", () => {
		expect(source).not.toMatch(
			/\b(?:Signal|signal-|text-negative|text-positive|bg-negative|bg-positive|warning)\b/,
		);
	});
});
