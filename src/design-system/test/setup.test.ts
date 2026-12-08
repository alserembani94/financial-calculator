import { describe, expect, it } from "vitest";
import { LOCALE } from "#/site/language";
import { REACT_ARIA } from "#/site/wording";

// The unit setup gives React Aria the site's own words, as src/main.tsx does. Without it React Aria
// falls back to its built-in English, and a component bringing a package with no words would pass.
describe("the unit test setup", () => {
	it("gives React Aria the site's table and locale", () => {
		const w = window as unknown as Record<symbol, unknown>;
		expect(w[Symbol.for("react-aria.i18n.strings")]).toBe(REACT_ARIA);
		expect(w[Symbol.for("react-aria.i18n.locale")]).toBe(LOCALE.en);
	});
});
