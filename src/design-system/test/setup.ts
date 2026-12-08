import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, expect } from "vitest";
import * as axeMatchers from "vitest-axe/matchers";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";

// React Aria's own words from the site's wording, as src/main.tsx gives them, so every screen and
// component test runs on them, and one that brings a React Aria package without words fails.
supplyReactAriaStrings("en");

expect.extend(axeMatchers);
afterEach(cleanup);
