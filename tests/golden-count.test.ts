// The golden-case count the build defines for /about (golden-count.ts, #39).

import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { goldenCases, goldenDefine } from "../golden-count.ts";
import golden from "./fixtures/golden.json";

describe("the golden-case count", () => {
	it("is the fixture's own number of cases", () => {
		expect(goldenCases()).toBe(golden.cases.length);
		expect(goldenDefine()).toEqual({
			__GOLDEN_CASES__: String(golden.cases.length),
		});
	});

	it("counts whatever the fixture holds, so it's read, not typed", () => {
		const dir = mkdtempSync(join(tmpdir(), "golden-count-"));
		const file = join(dir, "golden.json");
		writeFileSync(file, JSON.stringify({ cases: [[], [], []] }));
		expect(goldenCases(file)).toBe(3);
	});

	it("fails the build on a fixture with no cases", () => {
		const dir = mkdtempSync(join(tmpdir(), "golden-count-"));
		for (const body of [{}, { cases: [] }, { cases: "4169" }]) {
			const file = join(dir, "golden.json");
			writeFileSync(file, JSON.stringify(body));
			expect(() => goldenCases(file)).toThrow(/golden-count: no cases in/);
		}
	});
});
