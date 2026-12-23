// "One year's tax, step by step" on /reliefs and /ms/reliefs (spec #370, #371): the walkthrough in
// the served app, by keyboard only. Step 1 shows on load; Next and Back move a step and the live
// region reads it; the last step's Start again returns to step 1 with focus on Next; "See every
// step as text" opens; and axe finds nothing at 320px with 200% text, light and dark, with it open.
// And (#373) at every width and text size, no label on the drawing overflows the stage or overlaps
// another, the key under a narrow drawing stays inside it, and the stage keeps one height.
// And (#374) Next plays the step's movement and settles within 1.5s; under less motion (the app's
// setting or the device's) nothing moves and the step's end shows at once, with a fade.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { setTextSize, sideways, THEME_KEY } from "./page";
import { settle } from "./settle";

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
		zoomed: "Zoomed in size",
		actual: "Actual size",
		toActual: "Switch to actual size.",
		toZoomed: "Switch to zoomed in size.",
		language: "Bahasa Melayu",
		otherPath: "/ms/reliefs",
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
		zoomed: "Saiz dibesarkan",
		actual: "Saiz sebenar",
		toActual: "Tukar kepada saiz sebenar.",
		toZoomed: "Tukar kepada saiz dibesarkan.",
		language: "English",
		otherPath: "/reliefs",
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
			const next = card.getByRole("button").nth(1);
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

		test("fits every label at the tightest widths and both text sizes, with room for CI's wider text (#373)", async ({
			browser,
		}) => {
			// 6 sizes × 2 bar sizes × 12 steps.
			test.setTimeout(150_000);
			// Below 35rem the stage has the key under it, above it the labels on it. So for each text
			// size: the narrowest screen, then just below and just above where it crosses 35rem, where
			// the labels have the least room. Any wider only gives them more.
			for (const [size, widths] of [
				[100, [320, 600, 660]],
				[200, [320, 1280, 1400]],
			] as const)
				for (const width of widths) {
					const where = `${width}px, ${size}% text`;
					// Each step's end is what's measured: under less motion it shows at once (#374).
					const context = await browser.newContext({
						viewport: { width, height: 900 },
						reducedMotion: "reduce",
					});
					const page = await context.newPage();
					await page.goto(path);
					await setTextSize(page, size);
					const section = page.getByRole("region", { name: W.section });
					const stage = section.getByTestId("walk-stage");
					const heights = new Set<number>();
					// Zoomed in, then at actual size (#375): Start again, then the size button.
					for (const size of ["zoomed", "actual"] as const) {
						if (size === "actual") {
							await section.getByRole("button", { name: W.again }).click();
							await section
								.getByRole("button", { name: new RegExp(`^${W.zoomed}\\.`) })
								.click();
							await expect(stage).toHaveAttribute("data-settled", "true");
						}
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
							expect(found.problems, `${where}, ${size}, step ${n}`).toEqual(
								[],
							);
							heights.add(found.height);
							if (n < 12) {
								await section.getByRole("button", { name: W.next }).click();
								await expect(stage).toHaveAttribute("data-settled", "true");
								await settle(page);
							}
						}
					}
					expect([...heights], where).toHaveLength(1);
					await context.close();
				}
		});

		test.describe("movement (#374)", () => {
			const MOVES = ["top", "left", "width"];
			/** Running transitions in the drawing, as "block:property", for blocks whose id starts with `prefix`. */
			const running = (page: Page, prefix = "") =>
				page.getByTestId("walk-stage").evaluate(
					(stage, prefix) =>
						stage
							.getAnimations({ subtree: true })
							.filter((a) => a.playState === "running")
							.map((a) => {
								const target = (a.effect as KeyframeEffect)
									.target as HTMLElement;
								return `${target.dataset.block ?? ""}:${(a as CSSTransition).transitionProperty}`;
							})
							.filter((x) => x.startsWith(prefix)),
					prefix,
				);
			const moving = (list: string[]) =>
				list.filter((x) => MOVES.includes(x.split(":")[1]));
			/**
			 * Presses Next and returns the time, measured in the page, from the press to the stage
			 * reporting it has settled.
			 */
			const timedNext = (page: Page, next: string) =>
				page.evaluate(async (next) => {
					const stage = document.querySelector(
						'[data-testid="walk-stage"]',
					) as HTMLElement;
					const button = [...document.querySelectorAll("button")].find(
						(b) =>
							b.getAttribute("aria-hidden") !== "true" &&
							b.innerText.trim() === next,
					) as HTMLButtonElement;
					const done = new Promise<number>((resolve) => {
						const observer = new MutationObserver(() => {
							if (stage.dataset.settled === "true") {
								observer.disconnect();
								resolve(performance.now());
							}
						});
						observer.observe(stage, { attributeFilter: ["data-settled"] });
					});
					const pressed = performance.now();
					button.click();
					return (await done) - pressed;
				}, next);

			// The in-app choice wins over the device: Full on a device set to reduce, and Less on one
			// with no preference.
			for (const [name, device, choice] of [
				["in-app Full on a device set to reduce", "reduce", "full"],
				["device with no preference", "no-preference", null],
			] as const)
				test(`Next moves the blocks on --motion-step and the longest steps settle within 1.5s: ${name}`, async ({
					page,
				}) => {
					await page.emulateMedia({ reducedMotion: device });
					await page.goto(path);
					if (choice)
						await page.evaluate(
							(choice) =>
								document.documentElement.setAttribute("data-motion", choice),
							choice,
						);
					const section = page.getByRole("region", { name: W.section });
					const stage = section.getByTestId("walk-stage");
					const next = section.getByRole("button", { name: W.next });
					await next.click();
					await expect
						.poll(async () => moving(await running(page)))
						.not.toEqual([]);
					const style = await page
						.locator('[data-block="donation"]')
						.evaluate((e) => {
							const c = getComputedStyle(e);
							return {
								duration: c.transitionDuration.split(",")[0].trim(),
								properties: c.transitionProperty,
							};
						});
					expect(style.duration).toBe("0.5s");
					expect(style.properties).toContain("left");
					await expect(stage).toHaveAttribute("data-settled", "true");
					await settle(page);
					// The bands step and the adding up are the longest: two phases each.
					await next.click();
					await expect(stage).toHaveAttribute("data-settled", "true");
					expect(
						await timedNext(page, W.next),
						"bands step",
					).toBeLessThanOrEqual(1_500);
					for (let n = 5; n < 10; n++) {
						await next.click();
						await expect(stage).toHaveAttribute("data-settled", "true");
					}
					expect(
						await timedNext(page, W.next),
						"adding up",
					).toBeLessThanOrEqual(1_500);
					await settle(page);
					expect(await running(page)).toEqual([]);
				});

			for (const [name, device, choice] of [
				[
					"in-app Less on a device with no preference",
					"no-preference",
					"reduced",
				],
				["device set to reduce motion", "reduce", null],
			] as const)
				test(`under less motion nothing moves; each step's end fades in: ${name}`, async ({
					page,
				}) => {
					await page.emulateMedia({ reducedMotion: device });
					await page.goto(path);
					if (choice)
						await page.evaluate(
							(choice) =>
								document.documentElement.setAttribute("data-motion", choice),
							choice,
						);
					const section = page.getByRole("region", { name: W.section });
					const stage = section.getByTestId("walk-stage");
					const next = section.getByRole("button", { name: W.next });
					for (let n = 1; n < 3; n++) {
						await next.click();
						await expect(stage).toHaveAttribute("data-settled", "true");
					}
					// The bands step has two phases: its end shows at once.
					await next.click();
					await expect(stage).toHaveAttribute("data-phase", "1");
					const seen = new Set<string>();
					for (let k = 0; k < 10; k++)
						for (const x of await running(page)) seen.add(x);
					expect(moving([...seen])).toEqual([]);
					await expect(stage).toHaveAttribute("data-settled", "true");
				});

			test("a press mid-move finishes that step at once, and eleven quick presses by keyboard reach the last step (CSP on)", async ({
				page,
			}) => {
				await page.emulateMedia({ reducedMotion: "no-preference" });
				await page.goto(path);
				const section = page.getByRole("region", { name: W.section });
				const stage = section.getByTestId("walk-stage");
				const next = section.getByRole("button", { name: W.next });
				await next.click();
				await expect(stage).toHaveAttribute("data-settled", "true");
				// The reliefs lift off one after another; pressed again mid-move, they're at their end.
				await next.click();
				await expect
					.poll(async () => moving(await running(page, "relief-")))
					.not.toEqual([]);
				await next.click();
				expect(moving(await running(page, "relief-"))).toEqual([]);
				await expect(stage).toHaveAttribute("data-settled", "true");
				await section.getByRole("button", { name: W.back }).click();
				await section.getByRole("button", { name: W.back }).click();
				await section.getByRole("button", { name: W.back }).click();
				await expect(section.getByRole("heading", { level: 3 })).toHaveText(
					W.first,
				);
				await next.focus();
				// locator.press, not page.keyboard: the fixtures make page.keyboard wait until the page
				// is still, and these presses must land mid-move.
				for (let n = 1; n < 12; n++) await next.press("Enter");
				await expect(section.getByRole("heading", { level: 3 })).toHaveText(
					W.last,
				);
				await expect(stage).toHaveAttribute("data-settled", "true");
				await settle(page);
				expect(await running(page)).toEqual([]);
				await expect(
					section.getByRole("button", { name: W.again }),
				).toBeFocused();
			});

			test("nothing moves on a resize after a step has played, and nothing under the stage moves during a step (CR374-2, QA374-1)", async ({
				page,
			}) => {
				await page.setViewportSize({ width: 1280, height: 900 });
				await page.emulateMedia({ reducedMotion: "no-preference" });
				await page.goto(path);
				const section = page.getByRole("region", { name: W.section });
				const stage = section.getByTestId("walk-stage");
				const next = section.getByRole("button", { name: W.next });
				await next.click();
				await expect(stage).toHaveAttribute("data-settled", "true");
				await settle(page);
				await page.setViewportSize({ width: 390, height: 900 });
				await page.evaluate(
					() =>
						new Promise((r) =>
							requestAnimationFrame(() => requestAnimationFrame(r)),
						),
				);
				expect(moving(await running(page))).toEqual([]);
				// On a phone the key is under the drawing: it changes once, at the press, so the
				// heading below moves at most once during the bands step.
				await next.click();
				await expect(stage).toHaveAttribute("data-settled", "true");
				const heading = section.getByRole("heading", { level: 3 });
				// Sampling starts before the press and stops only once that step has played.
				const tops = heading.evaluate(async (h) => {
					const stage = document.querySelector(
						'[data-testid="walk-stage"]',
					) as HTMLElement;
					const seen: number[] = [];
					let started = false;
					await new Promise<void>((resolve) => {
						const frame = () => {
							seen.push(Math.round(h.getBoundingClientRect().top));
							if (stage.dataset.settled === "false") started = true;
							if (started && stage.dataset.settled === "true") resolve();
							else requestAnimationFrame(frame);
						};
						requestAnimationFrame(frame);
					});
					return [...new Set(seen)];
				});
				await next.click();
				expect(
					(await tops).length,
					"heading positions during the step",
				).toBeLessThanOrEqual(2);
			});

			test("axe finds nothing on the first and last steps", async ({
				browser,
			}) => {
				// Only to add axe, which the site's policy would block; the movement itself is tested
				// above with the policy on.
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.goto(path);
				const section = page.getByRole("region", { name: W.section });
				await page.addScriptTag({ content: AXE });
				expect(await axeViolations(page), "step 1").toEqual([]);
				const next = section.getByRole("button", { name: W.next });
				for (let n = 1; n < 12; n++) await next.click();
				await expect(section.getByTestId("walk-stage")).toHaveAttribute(
					"data-settled",
					"true",
				);
				await settle(page);
				expect(await axeViolations(page), "step 12").toEqual([]);
				await context.close();
			});
		});

		test.describe("size button (#375)", () => {
			/** The zoom line's lower end and the PCB bar's end, in percent of the stage's width. */
			const ends = (page: Page) =>
				page.getByTestId("walk-stage").evaluate((stage) => {
					const box = stage.getBoundingClientRect();
					const at = (el: Element | null) =>
						(((el?.getBoundingClientRect().right ?? 0) - box.left) /
							box.width) *
						100;
					return {
						line: at(stage.querySelector('[data-testid="walk-zoom-line"]')),
						pcb: at(stage.querySelector('[data-block="pcb-bonus"]')),
					};
				});
			/** Blocks whose width is moving now. */
			const widthMoves = (page: Page) =>
				page.getByTestId("walk-stage").evaluate((stage) =>
					stage
						.getAnimations({ subtree: true })
						.filter((a) => a.playState === "running")
						.filter((a) => (a as CSSTransition).transitionProperty === "width")
						.map(
							(a) =>
								((a.effect as KeyframeEffect).target as HTMLElement).dataset
									.block ??
								(a.effect as KeyframeEffect).target?.getAttribute(
									"data-testid",
								) ??
								"",
						),
				);
			const frames = (page: Page, n = 2) =>
				page.evaluate(async (n) => {
					for (let k = 0; k < n; k++) await new Promise(requestAnimationFrame);
				}, n);
			const sizeButton = (section: ReturnType<Page["getByRole"]>) =>
				section.getByRole("button", {
					name: new RegExp(`^(${W.zoomed}|${W.actual})\\.`),
				});

			test("switches the bars between zoomed in and actual size, the zoom line moving with them", async ({
				page,
			}) => {
				await page.emulateMedia({ reducedMotion: "no-preference" });
				await page.goto(path);
				const section = page.getByRole("region", { name: W.section });
				const stage = section.getByTestId("walk-stage");
				const size = section.getByRole("button", {
					name: `${W.zoomed}. ${W.toActual}`,
				});
				await expect(size).not.toHaveAttribute("aria-pressed");
				const before = await ends(page);
				expect(before.line).toBeCloseTo(before.pcb, 0);
				// Sample both ends on every frame of the move: the line stays on the bar's end.
				const sampled = page.getByTestId("walk-stage").evaluate(
					(stage) =>
						new Promise<{ line: number; pcb: number }[]>((resolve) => {
							const box = stage.getBoundingClientRect();
							const at = (sel: string) =>
								(((stage.querySelector(sel)?.getBoundingClientRect().right ??
									0) -
									box.left) /
									box.width) *
								100;
							const seen: { line: number; pcb: number }[] = [];
							const frame = () => {
								seen.push({
									line: at('[data-testid="walk-zoom-line"]'),
									pcb: at('[data-block="pcb-bonus"]'),
								});
								if (seen.length < 45) requestAnimationFrame(frame);
								else resolve(seen);
							};
							requestAnimationFrame(frame);
						}),
				);
				await size.press("Enter");
				const seen = await sampled;
				const after = await ends(page);
				expect(after.pcb).toBeLessThan(before.pcb / 5);
				// It moved through the places between, not in one jump, and the line kept to the bar.
				expect(
					seen.some((x) => x.pcb < before.pcb - 1 && x.pcb > after.pcb + 1),
				).toBe(true);
				for (const x of seen)
					expect(Math.abs(x.line - x.pcb)).toBeLessThan(0.5);
				await expect(stage).toHaveAttribute("data-settled", "true");
				expect(after.line).toBeCloseTo(after.pcb, 0);
				// Kept across steps.
				await section.getByRole("button", { name: W.next }).click();
				await expect(
					section.getByRole("button", { name: `${W.actual}. ${W.toZoomed}` }),
				).toBeVisible();
			});

			test("a size press moves the bars over --motion-step; a second press restarts it; Back ends it (CR375-2)", async ({
				page,
			}) => {
				await page.emulateMedia({ reducedMotion: "no-preference" });
				await page.goto(path);
				const section = page.getByRole("region", { name: W.section });
				const stage = section.getByTestId("walk-stage");
				const size = sizeButton(section);
				await size.press("Enter");
				await frames(page);
				expect(await widthMoves(page)).toEqual(
					expect.arrayContaining(["pcb-salary", "pcb-bonus", "walk-zoom-line"]),
				);
				await expect(stage).toHaveAttribute("data-settled", "true");
				await size.press("Enter");
				await page.waitForTimeout(400);
				await size.press("Enter");
				await page.waitForTimeout(250);
				expect(await widthMoves(page)).toContain("pcb-salary");
				await expect(stage).toHaveAttribute("data-settled", "true");
				await section.getByRole("button", { name: W.next }).press("Enter");
				await expect(stage).toHaveAttribute("data-settled", "true");
				await size.press("Enter");
				await frames(page);
				await section.getByRole("button", { name: W.back }).press("Enter");
				await frames(page);
				// The bars and the line stop together.
				expect(await widthMoves(page)).toEqual([]);
				const done = await ends(page);
				expect(done.line).toBeCloseTo(done.pcb, 0);
			});

			test("under less motion the bars and the line are at their new size at once, and settled", async ({
				page,
			}) => {
				await page.emulateMedia({ reducedMotion: "reduce" });
				await page.goto(path);
				const section = page.getByRole("region", { name: W.section });
				const stage = section.getByTestId("walk-stage");
				const before = await ends(page);
				await section
					.getByRole("button", { name: `${W.zoomed}. ${W.toActual}` })
					.press("Enter");
				await expect(stage).toHaveAttribute("data-settled", "true");
				await frames(page, 1);
				expect(await widthMoves(page)).toEqual([]);
				const after = await ends(page);
				expect(after.pcb).toBeLessThan(before.pcb / 5);
				expect(after.line).toBeCloseTo(after.pcb, 0);
				// Upright at actual size, and still drawn: an svg with no width paints nothing.
				expect(
					await page
						.getByTestId("walk-zoom-line")
						.evaluate((e) => e.getBoundingClientRect().width),
				).toBeGreaterThanOrEqual(1);
			});

			test("a size press never moves the text under the drawing, even on a phone at 200% text (QA375-1)", async ({
				browser,
			}) => {
				for (const [width, text] of [
					[390, 100],
					[320, 200],
				] as const) {
					const context = await browser.newContext({
						viewport: { width, height: 900 },
						reducedMotion: "reduce",
					});
					const page = await context.newPage();
					await page.goto(path);
					await setTextSize(page, text);
					const section = page.getByRole("region", { name: W.section });
					const stage = section.getByTestId("walk-stage");
					const next = section.getByRole("button", { name: W.next });
					for (let n = 1; n <= 12; n++) {
						// From the stage's top: pressing scrolls the page.
						const below = () =>
							section.evaluate((s) => {
								const stage = s.querySelector('[data-testid="walk-stage"]');
								const h = s.querySelector("h3");
								return (
									(h?.getBoundingClientRect().top ?? 0) -
									(stage?.getBoundingClientRect().top ?? 0)
								);
							});
						const top = await below();
						await sizeButton(section).press("Enter");
						await expect(stage).toHaveAttribute("data-settled", "true");
						expect(await below(), `${width}px, ${text}%, step ${n}`).toBe(top);
						if (n < 12) {
							await next.press("Enter");
							await expect(stage).toHaveAttribute("data-settled", "true");
						}
					}
					await context.close();
				}
			});

			test("a language switch starts again zoomed in, at step 1", async ({
				page,
			}) => {
				await page.goto(path);
				const section = page.getByRole("region", { name: W.section });
				await section
					.getByRole("button", { name: `${W.zoomed}. ${W.toActual}` })
					.click();
				await section.getByRole("button", { name: W.next }).click();
				await page.locator("header a[hreflang]").click();
				await expect(page).toHaveURL(new RegExp(`${W.otherPath}$`));
				const other = PAGES[W.otherPath as keyof typeof PAGES];
				const there = page.getByRole("region", { name: other.section });
				await expect(
					there.getByRole("button", {
						name: `${other.zoomed}. ${other.toActual}`,
					}),
				).toBeVisible();
				await expect(there.getByRole("heading", { level: 3 })).toHaveText(
					other.first,
				);
			});
		});
	});
}
