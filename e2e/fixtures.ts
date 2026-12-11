// The e2e suite's `test`: Playwright's, plus a check that the page breaks no rule of the
// Content Security Policy (public/_headers, served by `vite preview`). Every test that opens
// the app also checks the policy on whatever it does (#18). And every key the test sends waits
// for the page to settle first (settle.ts), so CI's slower runner loses none.

import { test as base, expect } from "@playwright/test";
import { settleKeys } from "./settle";

export { expect };

export const test = base.extend<{
	cspViolations: string[];
	settledKeys: undefined;
}>({
	settledKeys: [
		async ({ page }, use) => {
			settleKeys(page);
			await use(undefined);
		},
		{ auto: true },
	],
	cspViolations: [
		async ({ page }, use) => {
			const violations: string[] = [];
			await page.exposeFunction("reportCspViolation", (v: string) => {
				violations.push(v);
			});
			await page.addInitScript(() => {
				document.addEventListener("securitypolicyviolation", (e) => {
					(
						window as unknown as { reportCspViolation: (v: string) => void }
					).reportCspViolation(
						`${e.effectiveDirective} blocked ${e.blockedURI || "inline"} (${e.sample || e.sourceFile})`,
					);
				});
			});
			await use(violations);
			// A violation from the test's last step is reported in a later task: let it land
			// (CR5-1). A page that's already closed has nothing more to report.
			await page
				.evaluate(() => new Promise((done) => setTimeout(done, 0)))
				.catch(() => {});
			expect(violations, "Content Security Policy violations").toEqual([]);
		},
		{ auto: true },
	],
});
