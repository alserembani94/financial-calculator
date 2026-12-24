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
 * What axe finds on the page at WCAG 2.2 AA, and its best practices: each rule with the elements that
 * break it. Settled first: in the middle of a fade, text is read at part of its opacity and fails on
 * contrast.
 *
 * `labelInName` adds axe's experimental rule that a control's name holds all the text it shows. What
 * you own uses it. A card with a line under its name (the Tools and More menus, the pickers) breaks
 * it by design: the line is the card's description, so a screen reader hears it after the name.
 */
export async function axeViolations(page: Page, { labelInName = false } = {}) {
	await settle(page);
	await page.addScriptTag({ content: AXE });
	return page.evaluate(async (labelInName) => {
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
				values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"],
			},
			rules: { "label-content-name-mismatch": { enabled: labelInName } },
		});
		return violations.map(
			(v) =>
				`${v.id} (${v.nodes.map((n) => JSON.stringify(n.target)).join(", ")})`,
		);
	}, labelInName);
}
