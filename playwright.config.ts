import { defineConfig } from "@playwright/test";

/**
 * The preview port. Set E2E_PORT to run two suites at once, each from its own worktree: a run
 * rebuilds dist/, so two from one checkout break each other's pages (`e2e/one-run.ts`).
 */
const port = Number(process.env.E2E_PORT ?? 4173);

/**
 * The Salary screen in a real browser (spec #13 §11): the stress test and the accessibility
 * checks a browser can make. Runs against a production build, served by `vite preview`.
 * `bun run test:e2e` runs them all in Chromium, and `bun run test:e2e:safari` the ones tagged
 * `@safari` in WebKit. On a new machine first: `bunx playwright install chromium webkit`.
 */
export default defineConfig({
	testDir: "e2e",
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	reporter: [["list"], ["json", { outputFile: "test-results/e2e.json" }]],
	// The stress parts set their own, longer timeout.
	timeout: 60_000,
	use: {
		baseURL: `http://localhost:${port}`,
		// A wrong selector fails in 5 s, not 30 s (QC retro, step 3).
		actionTimeout: 5_000,
		navigationTimeout: 20_000,
		// CI keeps a failed test's trace and last screenshot, uploaded by checks.yml: without them two
		// flaky tests stayed unexplained (#155, #492). Not on this machine: `--trace on` when needed.
		trace: process.env.CI
			? { mode: "retain-on-failure", screenshots: false, sources: false }
			: "off",
		screenshot: process.env.CI ? "only-on-failure" : "off",
	},
	projects: [
		{
			name: "chromium",
			use: {
				browserName: "chromium",
				// Lay text out unhinted, as phones do. CI's stock headless shell hints fonts, so each glyph is a
				// whole pixel wide; phones (2x scale and up) and this sandbox's shell use fractional widths.
				// "RM 999,999.99" at 32px is 245px hinted against 241px unhinted, so the same check could pass
				// here and fail in CI (#104, issue-104/ci-fix.md). Trade-off, the owner's call: CI no longer
				// catches clips that only hinted 1x desktop renderers show.
				launchOptions: { args: ["--font-render-hinting=none"] },
			},
		},
		{
			// Safari's engine, which most iPhones run, for a few tests of touch, layout and focus, where the
			// engines differ. Playwright's WebKit isn't Safari itself: it can tap but not hold or swipe, so
			// Your map's press and hold still needs a real iPhone. Nor can it run what reaches the browser
			// through `newCDPSession` (setTextSize, newTabFrom), which only Chromium has.
			name: "safari",
			grep: /@safari/,
			use: { browserName: "webkit" },
		},
	],
	webServer: {
		// With the Malay pages. Every production build has them since launch (#114), so `MALAY_PAGES=on`
		// changes nothing now; it keeps the suite on them if the launch switch is turned off again.
		// First, that no other run from this checkout is serving the dist/ this one rebuilds (QA315-1).
		command: `bun e2e/one-run.ts ${port} && MALAY_PAGES=on bun run build && bunx vite preview --port ${port} --strictPort`,
		// A page that is always there: in this build, / is the page that sends a person on (#109).
		url: `http://localhost:${port}/salary`,
		// Never reuse a server already on the port: it may be serving an older build.
		reuseExistingServer: false,
		timeout: 120_000,
	},
});
