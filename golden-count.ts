// The number of golden cases (tests/fixtures/golden.json) for /about (#39), as a build-time
// constant: the page shows the count from the fixture without the browser ever getting the
// fixture, which is several hundred kilobytes of test data.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const GOLDEN_FIXTURE = fileURLToPath(
	new URL("tests/fixtures/golden.json", import.meta.url),
);

/** How many cases the fixture holds. Throws if it holds none, so a broken fixture fails the build. */
export function goldenCases(file: string = GOLDEN_FIXTURE): number {
	const { cases } = JSON.parse(readFileSync(file, "utf8")) as {
		cases?: unknown;
	};
	if (!Array.isArray(cases) || cases.length === 0)
		throw new Error(`golden-count: no cases in ${file}`);
	return cases.length;
}

/**
 * Vite's `define` for the count: `__GOLDEN_CASES__` in the app's code (src/about/golden.ts) is
 * replaced by the number at build, in development and in the tests.
 */
export function goldenDefine(file?: string): Record<string, string> {
	return { __GOLDEN_CASES__: JSON.stringify(goldenCases(file)) };
}
