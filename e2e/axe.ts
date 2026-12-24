// axe in a real browser, for what only one can check: contrast, and the page as it's drawn. A page
// needs `bypassCSP` for it, as axe is injected, so a test that runs it opens its own context.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { settle } from "./settle";

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);

/**
 * What axe finds on the page at WCAG 2.2 AA: each rule with the elements that break it. Settled
 * first: in the middle of a fade, text is read at part of its opacity and fails on contrast.
 */
export async function axeViolations(page: Page) {
	await settle(page);
	await page.addScriptTag({ content: AXE });
	return page.evaluate(async () => {
		const { violations } = await (
			window as unknown as {
				axe: {
					run: (options: object) => Promise<{
						violations: { id: string; nodes: { target: unknown[] }[] }[];
					}>;
				};
			}
		).axe.run({
			runOnly: {
				type: "tag",
				values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
			},
		});
		return violations.map(
			(v) =>
				`${v.id} (${v.nodes.map((n) => JSON.stringify(n.target)).join(", ")})`,
		);
	});
}
