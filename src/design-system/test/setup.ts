import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, expect, vi } from "vitest";
import * as axeMatchers from "vitest-axe/matchers";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { REACT_ARIA } from "#/site/wording";

// React Aria's own words from the site's wording, as src/main.tsx gives them, so every screen and
// component test runs on them, and one that brings a React Aria package without words fails.
// The English module itself, not the site's words by language, so the Malay modules load only in
// a test that imports them (and can mock them first, src/routes/ms.test.tsx).
supplyReactAriaStrings("en", REACT_ARIA);

expect.extend(axeMatchers);
// As the app runs in development (src/main.tsx): React renders, and runs each effect, a second time
// as a component mounts, so an effect that isn't safe to repeat fails its tests (#500).
configure({ reactStrictMode: true });
// After every test, and after its file's own afterEach: the page goes, then what a test can leave
// behind for the next one. A test that starts from another's saved details or choice can pass with
// its own click removed, as the Malay display test did (docs/research/test-suite-audit.md §6).
afterEach(() => {
	cleanup();
	vi.useRealTimers();
	vi.unstubAllGlobals();
	localStorage.clear();
	sessionStorage.clear();
	// Appearance and motion, which src/design-system/lib/preference.ts reads before storage.
	for (const name of document.documentElement.getAttributeNames())
		if (name.startsWith("data-"))
			document.documentElement.removeAttribute(name);
});
