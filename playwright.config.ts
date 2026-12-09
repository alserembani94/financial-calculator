import { defineConfig } from "@playwright/test";

/** The preview port. Set E2E_PORT to run two suites at once. */
const port = Number(process.env.E2E_PORT ?? 4173);

/**
 * The Salary screen in a real browser (spec #13 §11): the stress test and the accessibility
 * checks a browser can make. Runs against a production build, served by `vite preview`.
 * `bun run test:e2e`. Needs Chromium: `bunx playwright install chromium` on a new machine.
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
		browserName: "chromium",
		// A wrong selector fails in 5 s, not 30 s (QC retro, step 3).
		actionTimeout: 5_000,
		navigationTimeout: 20_000,
		trace: "off",
	},
	webServer: {
		// With the Malay pages. Every production build has them since launch (#114), so `MALAY_PAGES=on`
		// changes nothing now; it keeps the suite on them if the launch switch is turned off again.
		command: `MALAY_PAGES=on bun run build && bunx vite preview --port ${port} --strictPort`,
		// A page that is always there: in this build, / is the page that sends a person on (#109).
		url: `http://localhost:${port}/salary`,
		// Never reuse a server already on the port: it may be serving an older build.
		reuseExistingServer: false,
		timeout: 120_000,
	},
});
