import { describe, expect, it } from "vitest";

// Test files share a loaded app (vitest.config.ts), so a helper's hooks run only for the first file
// that imports it. On 1 January 2027 later files met the real date, and failed (#641).
const helpers = import.meta.glob<string>(
	["/src/**/test/**/*.{ts,tsx}", "!/src/**/*.test.{ts,tsx}"],
	{ query: "?raw", import: "default", eager: true },
);
const HOOK = /^(?:before|after)(?:Each|All)\(/m;

/** Run again for every file by vitest itself. */
const SETUP = ["/src/design-system/test/setup.ts"];

describe("shared test helpers", () => {
	it("never set up or clear by being imported", () => {
		expect(HOOK.test(helpers[SETUP[0]])).toBe(true);
		expect(
			Object.keys(helpers).filter(
				(path) => !SETUP.includes(path) && HOOK.test(helpers[path]),
			),
		).toEqual([]);
	});
});
