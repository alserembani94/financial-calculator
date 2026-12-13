// "One year's tax, step by step" on /reliefs and /ms/reliefs (spec #370, #371): the walkthrough in
// the served app, by keyboard only. Step 1 shows on load; Next and Back move a step and the live
// region reads it; the last step's Start again returns to step 1 with focus on Next; "See every
// step as text" opens; and axe finds nothing at 320px with 200% text, light and dark, with it open.
// And (#373) at every width and text size, no label on the drawing overflows the stage or overlaps
// another, the key under a narrow drawing stays inside it, and the stage keeps one height.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { setTextSize, sideways, THEME_KEY } from "./page";

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);

const axeViolations = (page: Page) =>
	page.evaluate(async () => {
		const result = await (
			window as unknown as {
				axe: {
					run: (options: object) => Promise<{
						violations: { id: string; nodes: unknown[] }[];
					}>;
				};
			}
		).axe.run({
			runOnly: {
				type: "tag",
				values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
			},
		});
		return result.violations.map((v) => `${v.id} (${v.nodes.length})`);
	});

const PAGES = {
	"/reliefs": {
		section: "One year's tax, step by step",
		back: "Back",
		next: "Next",
		again: "Start again",
		counter: (n: number) => `Step ${n} of 12`,
		first: "Income for the year",
		second: "Less donations",
		last: "Compared with PCB",
		textVersion: "See every step as text",
	},
	"/ms/reliefs": {
		section: "Cukai setahun, langkah demi langkah",
		back: "Kembali",
		next: "Seterusnya",
		again: "Mula semula",
		counter: (n: number) => `Langkah ${n} daripada 12`,
		first: "Pendapatan agregat",
		second: "Tolak derma",
		last: "Dibandingkan dengan PCB",
		textVersion: "Lihat setiap langkah sebagai teks",
	},
} as const;

for (const [path, W] of Object.entries(PAGES)) {
	test.describe(`${path}: one year's tax, step by step (#371)`, () => {
		test("steps through all 12 by keyboard, reading each out, and starts again", async ({
			page,
		}) => {
			await page.goto(path);
			const section = page.getByRole("region", { name: W.section });
			const card = section
				.locator("[aria-live]")
				.locator("xpath=preceding-sibling::div[1]");
			const live = section.locator("[aria-live=polite]");
			// By place, not name: Next reads Start again on the last step.
			const back = card.getByRole("button").first();
			const next = card.getByRole("button").last();
			await expect(back).toHaveAccessibleName(W.back);
			await expect(next).toHaveAccessibleName(W.next);
			await expect(card.getByRole("heading", { level: 3 })).toHaveText(W.first);
			await expect(card.getByText(W.counter(1)).first()).toBeVisible();
			await expect(back).toBeDisabled();
			await expect(live).toHaveText("");

			await next.focus();
			await page.keyboard.press("Enter");
			await expect(card.getByRole("heading", { level: 3 })).toHaveText(
				W.second,
			);
			await expect(live).toContainText(`${W.counter(2)}, ${W.second}.`);
			for (let n = 3; n <= 12; n++) await page.keyboard.press("Enter");
			await expect(card.getByRole("heading", { level: 3 })).toHaveText(W.last);
			await expect(card.getByText(W.counter(12)).first()).toBeVisible();
			await expect(next).toHaveAccessibleName(W.again);
			await expect(next).toBeFocused();

			// Back by keyboard, then Start again: step 1, focus on Next.
			await page.keyboard.press("Shift+Tab");
			await expect(back).toBeFocused();
			await page.keyboard.press("Enter");
			await expect(card.getByText(W.counter(11)).first()).toBeVisible();
			await page.keyboard.press("Tab");
			await page.keyboard.press("Enter");
			await page.keyboard.press("Enter");
			await expect(card.getByRole("heading", { level: 3 })).toHaveText(W.first);
			await expect(live).toContainText(`${W.counter(1)}, ${W.first}.`);
			await expect(back).toBeDisabled();
			await expect(next).toBeFocused();
		});

		test("opens every step as text, and axe finds nothing at 320px with 200% text, light and dark", async ({
			browser,
		}) => {
			for (const theme of ["light", "dark"] as const) {
				const context = await browser.newContext({
					bypassCSP: true,
					viewport: { width: 320, height: 800 },
				});
				const page = await context.newPage();
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await page.goto(path);
				await setTextSize(page, 200);
				const section = page.getByRole("region", { name: W.section });
				const summary = section.getByText(W.textVersion);
				await summary.click();
				const details = section.locator("details");
				await expect(details).toHaveAttribute("open", "");
				await expect(details.getByRole("heading", { level: 3 })).toHaveCount(
					12,
				);
				await section.getByRole("button", { name: W.next }).click();
				await page.addScriptTag({ content: AXE });
				expect(await axeViolations(page), theme).toEqual([]);
				expect(await sideways(page), theme).toBe(0);
				await context.close();
			}
		});

		test("fits every label at every width and text size, with room for CI's wider text (#373)", async ({
			browser,
		}) => {
			// 660 and 1400 sit just either side of where the stage crosses 35rem at 100% and 200% text.
			for (const width of [320, 400, 600, 660, 800, 1280, 1400])
				for (const size of [100, 200]) {
					const where = `${width}px, ${size}% text`;
					const context = await browser.newContext({
						viewport: { width, height: 900 },
					});
					const page = await context.newPage();
					await page.goto(path);
					await setTextSize(page, size);
					const section = page.getByRole("region", { name: W.section });
					const stage = section.getByTestId("walk-stage");
					const heights = new Set<number>();
					for (let n = 1; n <= 12; n++) {
						const found = await stage.evaluate((st) => {
							// CI draws text up to about 4px wider at 200% than this sandbox does
							// (project files issue-104/ci-repro/). So each label counts as 8px wider,
							// added on the side away from its anchor: the left for an end-anchored label,
							// the right for the rest.
							const MARGIN = 8;
							const box = st.getBoundingClientRect();
							const labels = [
								...st.querySelectorAll<HTMLElement>('[data-block$="-label"]'),
							]
								.filter((e) => {
									const style = getComputedStyle(e);
									return (
										style.display !== "none" &&
										style.visibility !== "hidden" &&
										Number(e.style.opacity) > 0
									);
								})
								.map((e) => {
									const r = e.getBoundingClientRect();
									const end = e.className.includes("-translate-x-full");
									return {
										id: e.dataset.block,
										left: end ? r.left - MARGIN : r.left,
										right: end ? r.right : r.right + MARGIN,
										top: r.top,
										bottom: r.bottom,
									};
								});
							const problems = labels
								.filter((l) => l.left < box.left || l.right > box.right)
								.map((l) => `${l.id} overflows`);
							for (const [i, a] of labels.entries())
								for (const b of labels.slice(i + 1))
									if (
										a.left < b.right &&
										b.left < a.right &&
										a.top < b.bottom &&
										b.top < a.bottom
									)
										problems.push(`${a.id} overlaps ${b.id}`);
							const key = st.parentElement?.querySelector(
								'[data-testid="walk-key"]',
							);
							for (const item of key?.children ?? []) {
								const r = item.getBoundingClientRect();
								if (r.width > 1 && r.right > box.right + 0.5)
									problems.push(`key line overflows: ${item.textContent}`);
							}
							// Either the labels show on the drawing or the key shows under it, never both or neither.
							const keyShown = (key?.getBoundingClientRect().width ?? 0) > 1;
							if (keyShown === labels.length > 0)
								problems.push(
									keyShown
										? "key and labels both show"
										: "neither key nor labels show",
								);
							return { problems, height: Math.round(box.height) };
						});
						expect(found.problems, `${where}, step ${n}`).toEqual([]);
						heights.add(found.height);
						if (n < 12)
							await section.getByRole("button", { name: W.next }).click();
					}
					expect([...heights], where).toHaveLength(1);
					await context.close();
				}
		});
	});
}
