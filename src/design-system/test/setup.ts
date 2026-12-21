import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, expect } from "vitest";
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
afterEach(cleanup);
