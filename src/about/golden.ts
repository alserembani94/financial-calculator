// The golden-case count, replaced at build by the fixture's own count (golden-count.ts), so the
// page never types it and the browser never gets the fixture.

declare const __GOLDEN_CASES__: number;

/** How many worked cases the calculator is checked against (tests/fixtures/golden.json). */
export const GOLDEN_CASES: number = __GOLDEN_CASES__;
