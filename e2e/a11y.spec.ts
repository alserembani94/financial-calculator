// The accessibility checks a real browser can make (spec #13 §8 and §11): what jsdom can't see,
// such as computed focus rings, sticky edges, target sizes, reflow and the real text size.
// Screen-reader output itself (VoiceOver, TalkBack) is checked by hand; see the issue it's in.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { TOOL_PAGES } from "../src/site/site-pages";
import { expect, test } from "./fixtures";
import { blockStorage, type MapCase, savedRecord, seed } from "./map";
import {
	expectFallbackInUse,
	forbidOffsite,
	pick,
	SALARY_KEY,
	setTextSize,
	sideways,
	THEME_KEY,
	wideFallback,
} from "./page";
import { SIMULATOR_ITEMS, seedSimulator } from "./simulator";
import { seedTaxRelief, TAX_OPEN } from "./tax";

/** Opens the screen at a size and text size, optionally with saved Details (a return visit). */
async function open(
	page: Page,
	{
		width,
		height,
		textSize = 100,
		details,
	}: { width: number; height: number; textSize?: number; details?: string },
) {
	await page.setViewportSize({ width, height });
	await setTextSize(page, textSize);
	if (details)
		await page.addInitScript(
			([key, value]) => {
				if (sessionStorage.getItem("seeded")) return;
				sessionStorage.setItem("seeded", "1");
				localStorage.setItem(key, value);
			},
			[SALARY_KEY, details],
		);
	await page.goto("/salary");
	await page.locator("header").waitFor();
}

const salary = (page: Page) =>
	page.getByRole("textbox", { name: "Monthly salary" });
const age = (page: Page) => page.getByRole("textbox", { name: "Age" });

/**
 * Salary's form open, wherever the card starts: closed on a phone's layout, always open beside the
 * breakdown from 1160px. Waits for either, so a slow page can't skip opening it.
 */
async function openForm(page: Page) {
	const edit = page.getByRole("button", { name: "Edit details" }).last();
	await expect(edit.or(salary(page)).first()).toBeVisible();
	if (await edit.isVisible()) await edit.click();
	await expect(salary(page)).toBeVisible();
}

/**
 * Tabs through every stop and reads computed values: each must draw an outline (not `none`, not
 * 0 wide) on itself or the wrapper that draws a field's ring, and none may sit under the sticky
 * header (WCAG 2.4.11). Each stop's colour fade is finished at once, so the ring is read at its
 * end colour, and the next key doesn't wait the fade out (settle.ts), which took most of the time.
 */
async function walk(page: Page, key: "Tab" | "Shift+Tab" = "Tab") {
	await page.evaluate(() => {
		(document.activeElement as HTMLElement | null)?.blur();
		(window as unknown as { visited: WeakSet<Element> }).visited =
			new WeakSet();
	});
	let stops = 0;
	const problems: string[] = [];
	for (let i = 0; i < 120; i++) {
		await page.keyboard.press(key);
		const stop = await page.evaluate(() => {
			const e = document.activeElement as HTMLElement | null;
			if (!e || e === document.body) return null;
			const visited = (window as unknown as { visited: WeakSet<Element> })
				.visited;
			if (visited.has(e)) return { again: true } as const;
			visited.add(e);
			for (const fade of document.getAnimations())
				if (fade.effect?.getTiming().iterations !== Number.POSITIVE_INFINITY)
					fade.finish();
			// An outline counts when it's drawn in a colour on an element that's on screen.
			const drawn = (n: Element) => {
				const s = getComputedStyle(n);
				const r = n.getBoundingClientRect();
				return (
					s.outlineStyle !== "none" &&
					Number.parseFloat(s.outlineWidth) > 0 &&
					!/^(transparent|rgba\(.*,\s*0\))$/.test(s.outlineColor) &&
					r.width > 1 &&
					r.height > 1
				);
			};
			// React Aria's radios, switches and checkboxes hide the real input (1px and clipped), and
			// the global :focus-visible fallback still outlines it. Its ring must show in the visible
			// label instead (CR4-1).
			const label = e.matches("input") ? e.closest("label") : null;
			let hiddenInput = false;
			for (
				let n: Element | null = e;
				label && n && n !== label;
				n = n.parentElement
			)
				if (
					n.getBoundingClientRect().width <= 1 ||
					getComputedStyle(n).clipPath !== "none"
				)
					hiddenInput = true;
			let ring = false;
			if (label && hiddenInput)
				ring = [label, ...label.querySelectorAll("*")].some(
					(n) => (n === label || !n.contains(e)) && drawn(n),
				);
			else
				for (
					let n: HTMLElement | null = e;
					n && n !== document.body;
					n = n.parentElement
				) {
					if (drawn(n)) {
						ring = true;
						break;
					}
					// A field's ring is on its wrapper; stop at the first labelled group above it.
					if (
						n !== e &&
						n.matches("label, [role=group], [role=radiogroup], section")
					)
						break;
				}
			// Anything sticky or fixed that's stuck to the top and doesn't hold the stop must not
			// cover it (PM4-5).
			const r = e.getBoundingClientRect();
			const covered = [
				...document.querySelectorAll<HTMLElement>("body *"),
			].some((el) => {
				const p = getComputedStyle(el).position;
				if ((p !== "sticky" && p !== "fixed") || el.contains(e)) return false;
				const c = el.getBoundingClientRect();
				return (
					c.width > 0 &&
					r.top < c.bottom &&
					r.bottom > c.top &&
					r.left < c.right &&
					r.right > c.left
				);
			});
			const name = (
				e.getAttribute("aria-label") ||
				e.textContent ||
				e.id ||
				e.tagName
			)
				.replace(/\s+/g, " ")
				.trim()
				.slice(0, 50);
			return { again: false, name, ring, covered } as const;
		});
		if (!stop) continue;
		if (stop.again) break; // back at the start: every stop has been seen
		stops++;
		if (!stop.ring) problems.push(`no visible focus ring: ${stop.name}`);
		if (stop.covered)
			problems.push(`hidden under a sticky or fixed element: ${stop.name}`);
	}
	return { stops, problems };
}

/** Every control smaller than 44px either way (§8). The input boxes themselves are larger. */
function smallTargets(page: Page) {
	return page.evaluate(() => {
		const small: string[] = [];
		const targets = document.querySelectorAll<HTMLElement>(
			"button, a[href], [role=radio], [role=switch], input[type=radio], input[type=checkbox]",
		);
		for (const t of targets) {
			// React Aria's radios and switches hide the input; the label is the target.
			const el = t.matches("input") ? (t.closest("label") ?? t) : t;
			const r = el.getBoundingClientRect();
			if (r.width === 0 && r.height === 0) continue;
			// A link inside a sentence is exempt (WCAG 2.5.8's inline exception): the Sources links.
			// Only when the paragraph has other text, so a link alone in a <p> still counts.
			const sentence = el.matches("a") ? el.closest("p") : null;
			if (sentence && sentence.textContent?.trim() !== el.textContent?.trim())
				continue;
			if (r.width < 44 || r.height < 44)
				small.push(
					`${(el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 40)} ${Math.round(r.width)}×${Math.round(r.height)}`,
				);
		}
		return [...new Set(small)];
	});
}

test.describe("keyboard and focus", () => {
	for (const theme of ["light", "dark"] as const)
		for (const textSize of [100, 200])
			for (const [width, height] of [
				[375, 740],
				[1280, 650],
			])
				test(`every stop shows a ring and none is covered: ${width}×${height}, ${textSize}%, ${theme}`, async ({
					page,
				}) => {
					const offsite = forbidOffsite(page);
					await page.addInitScript(
						([key, value]) => localStorage.setItem(key, value),
						[THEME_KEY, theme],
					);
					await open(page, {
						width,
						height,
						textSize,
						details: savedRecord({
							status: "married-spouse-not-working",
							children: 2,
						}),
					});
					// Open the card wherever it's collapsed (with 200% text, 1280px is a phone layout),
					// so the form's controls are walked too.
					await openForm(page);
					// Forwards, then backwards: going back, the page scrolls a stop in from above,
					// where the sticky header can cover it (QA4-4).
					for (const key of ["Tab", "Shift+Tab"] as const) {
						const { stops, problems } = await walk(page, key);
						expect(stops, key).toBeGreaterThan(20);
						expect(problems, key).toEqual([]);
					}
					expect(offsite).toEqual([]);
				});

	test("first visit on a phone: the take-home line shows under age, and See your breakdown moves focus", async ({
		page,
	}) => {
		await open(page, { width: 375, height: 740 });
		await salary(page).fill("5000");
		await age(page).fill("30");
		await expect(
			page.locator('[data-slot="amount-row"]', {
				hasText: "Take-home a month",
			}),
		).toBeInViewport();
		const see = page.getByRole("button", { name: "See your breakdown" });
		await expect(see).toBeInViewport();
		await see.click();
		await expect(
			page.getByRole("region", { name: "Your breakdown" }),
		).toBeFocused();
	});

	test("a touch tap on See your breakdown with a field to fix moves focus to that field (QA-S3-6)", async ({
		browser,
	}) => {
		const context = await browser.newContext({
			viewport: { width: 375, height: 740 },
			hasTouch: true,
			isMobile: true,
		});
		const page = await context.newPage();
		await page.goto("/salary");
		await salary(page).fill("5000");
		await age(page).fill("30");
		const see = page.getByRole("button", { name: "See your breakdown" });
		await expect(see).toBeVisible();
		// Empty salary while age keeps focus, so the test sees focus move, not stay (CR4-6).
		await salary(page).fill("");
		await age(page).focus();
		await see.tap();
		await expect(salary(page)).toBeFocused();
		await context.close();
	});

	// Since #522 the card sticks while the breakdown beside it scrolls (e2e/salary-columns.spec.ts
	// has the rest).
	test("from 1160px the card sticks while it fits, and the take-home scrolls with the page", async ({
		page,
	}) => {
		await open(page, { width: 1160, height: 900, details: savedRecord() });
		// Past the take-home, but before the end of the row, where a sticky block is let go.
		await page.mouse.wheel(0, 350);
		await expect
			.poll(() => page.evaluate(() => window.scrollY))
			.toBeGreaterThan(300);
		await expect(
			page.getByRole("region", { name: "Take-home a month" }),
		).not.toBeInViewport();
		await expect(
			page.getByRole("heading", { name: "Your details" }),
		).toBeInViewport({ ratio: 1 });
	});

	test("at 1280×650, married with children, the card scrolls with the page and focused children is on screen", async ({
		page,
	}) => {
		await open(page, {
			width: 1280,
			height: 650,
			details: savedRecord({
				status: "married-spouse-not-working",
				children: 2,
			}),
		});
		const position = await page
			.getByRole("heading", { name: "Your details" })
			.evaluate(
				(h) =>
					getComputedStyle(h.closest("[data-slot='page-side-held']") as Element)
						.position,
			);
		expect(position).not.toBe("sticky");
		const children = page.getByRole("textbox", { name: "Children under 18" });
		await children.focus();
		await expect(children).toBeInViewport();
	});
});

for (const path of ["/salary", "/ms/salary"])
	test(`${path} in rows at 1440px, with a breakdown: axe finds nothing, in light and dark (#522)`, async ({
		browser,
	}) => {
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 1440, height: 900 });
			await page.addInitScript(
				(items) => {
					for (const [key, value] of items) localStorage.setItem(key, value);
				},
				[
					[THEME_KEY, theme],
					[
						SALARY_KEY,
						savedRecord({ children: 2, status: "married-spouse-working" }),
					],
				] as [string, string][],
			);
			await page.goto(path);
			await page.locator('[data-figure="zakat-monthly"]').waitFor();
			await page.addScriptTag({ content: AXE });
			await atRest(page);
			expect(await axeViolations(page), theme).toEqual([]);
			await context.close();
		}
	});

test.describe("the header (§3, G4)", () => {
	const position = (page: Page) =>
		page.locator("header").evaluate((h) => getComputedStyle(h).position);

	test("sticks at 720px tall with 100% text, and not below 37.5rem", async ({
		page,
	}) => {
		await open(page, { width: 375, height: 720, details: savedRecord() });
		expect(await position(page)).toBe("sticky");
		await open(page, { width: 375, height: 590, details: savedRecord() });
		expect(await position(page)).not.toBe("sticky");
	});

	test("with 200% text, 37.5rem is 1200px, so at 720px tall the header scrolls away", async ({
		page,
	}) => {
		await open(page, {
			width: 375,
			height: 720,
			textSize: 200,
			details: savedRecord(),
		});
		expect(await position(page)).not.toBe("sticky");
	});

	for (const [width, textSize] of [
		[320, 100],
		[375, 100],
		[375, 200],
	])
		test(`the header's Edit details focuses salary with the card's heading clear of the header: ${width}px, ${textSize}%`, async ({
			page,
		}) => {
			await open(page, {
				width,
				height: 720,
				textSize,
				details: savedRecord(),
			});
			await page.mouse.wheel(0, 3000);
			await page
				.locator("header")
				.getByRole("button", { name: "Edit details" })
				.click();
			await expect(salary(page)).toBeFocused();
			await expect(salary(page)).toBeInViewport();
			// Let the smooth scroll settle before measuring: two reads 200ms apart agree (QA4-6).
			await expect
				.poll(async () => {
					const y = () => page.evaluate(() => window.scrollY);
					const before = await y();
					await page.waitForTimeout(200);
					return (await y()) - before;
				})
				.toBe(0);
			const { headerBottom, headingTop, sticks } = await page.evaluate(() => {
				const header = document.querySelector("header") as HTMLElement;
				const heading = [...document.querySelectorAll("h2, h3")].find(
					(h) => h.textContent?.trim() === "Your details",
				) as HTMLElement;
				return {
					headerBottom: header.getBoundingClientRect().bottom,
					headingTop: heading.getBoundingClientRect().top,
					sticks: getComputedStyle(header).position === "sticky",
				};
			});
			// At 200% text the header scrolls away with the page.
			expect(sticks).toBe(textSize === 100);
			if (sticks) expect(headingTop).toBeGreaterThanOrEqual(headerBottom);
			else expect(headingTop).toBeGreaterThanOrEqual(0);
		});
});

test.describe("targets and reflow (§8)", () => {
	for (const [width, height] of [
		[375, 740],
		[1280, 900],
	])
		test(`every control is at least 44px both ways, with the form open and the breakdown showing: ${width}×${height}`, async ({
			page,
		}) => {
			await open(page, {
				width,
				height,
				details: savedRecord({
					status: "married-spouse-not-working",
					children: 2,
				}),
			});
			await openForm(page);
			await page
				.getByRole("button", { name: "2026 rules, change the year" })
				.click();
			expect(await smallTargets(page)).toEqual([]);
		});

	test("at 320px with 100% text nothing scrolls sideways, on a first visit or with a breakdown", async ({
		page,
	}) => {
		await open(page, { width: 320, height: 640 });
		expect(await sideways(page)).toBe(0);
		await open(page, {
			width: 320,
			height: 640,
			details: savedRecord({
				salary: 10000000,
				status: "married-spouse-not-working",
				children: 20,
			}),
		});
		expect(await sideways(page)).toBe(0);
	});

	test("at 320px with 200% text and a wide fallback font, nothing scrolls sideways (#24)", async ({
		page,
	}) => {
		// Fraunces and Inter as DejaVu Serif Bold and DejaVu Sans: wider than either, and than
		// Android's Noto Serif. The Wordmark was 30px too wide, and LINDUNG's hint 2px.
		await wideFallback(page, { sans: true });
		await open(page, { width: 320, height: 640, textSize: 200 });
		await expectFallbackInUse(page, { sans: true });
		expect(await sideways(page), "first visit").toBe(0);
		await open(page, {
			width: 320,
			height: 640,
			textSize: 200,
			details: savedRecord({ salary: 10000000 }),
		});
		await expectFallbackInUse(page, { sans: true });
		await expect(
			page.getByRole("button", { name: "What is LINDUNG 24 Jam?" }),
		).toBeVisible();
		expect(await sideways(page), "breakdown").toBe(0);
	});
});

test.describe("Change display in the header (#22)", () => {
	// From 1160px only: below that, the choices are in the Menu drawer (#122, site-menu.spec.ts).
	for (const [width, height] of [
		[1160, 800],
		[1280, 800],
	])
		test(`opens on screen with 44px targets, and its choices last a reload: ${width}×${height}`, async ({
			page,
		}) => {
			await open(page, { width, height, details: savedRecord() });
			const button = page.getByRole("button", { name: "Change display" });
			// The header's only buttons: the navigation's Tools (#324) and More (#121, #166, #217), then
			// this, its icon only (#217), named for screen readers, in a 44px square target.
			await expect(
				page.locator("header").getByRole("button").filter({ visible: true }),
			).toHaveText(["Tools", "More", ""]);
			const target = (await button.boundingBox()) ?? { width: 0, height: 0 };
			expect(target.width).toBeGreaterThanOrEqual(44);
			expect(target.height).toBeGreaterThanOrEqual(44);
			await button.click();
			const panel = page.getByRole("dialog", { name: "Display" });
			await expect(panel).toBeVisible();
			const box = await panel.boundingBox();
			expect(box && box.x >= 0 && box.x + box.width <= width).toBe(true);
			// React Aria's Dismiss is a 1px visually hidden button for screen readers, never tapped.
			expect(
				(await smallTargets(page)).filter((t) => t !== "Dismiss 1×1"),
			).toEqual([]);
			await pick(page, "Dark", "radio");
			// The panel has the compact choices, one short word each (#121).
			await pick(page, "Less", "radio");
			await page.keyboard.press("Escape");
			await expect(panel).toBeHidden();
			await expect(button).toBeFocused();
			await page.reload();
			await page.locator("header").waitFor();
			await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
			await expect(page.locator("html")).toHaveAttribute(
				"data-motion",
				"reduced",
			);
		});

	// With a breakdown on a phone (#122): the wordmark, Edit details and Menu on one row; the
	// language switch and Change display are in the Menu drawer. Every width from 320 to 1159px, in
	// both languages, is in site-menu.spec.ts; these are the common phones.
	for (const width of [360, 375, 414])
		test(`with a breakdown, the wordmark, Edit details and Menu share one row: ${width}px`, async ({
			page,
		}) => {
			await open(page, { width, height: 740, details: savedRecord() });
			const header = page.locator("header");
			const boxes = await Promise.all(
				[
					header.locator(":scope > div > :first-child"),
					header.getByRole("button", { name: "Edit details" }),
					header.getByRole("button", { name: "Menu", exact: true }),
				].map(async (l) => {
					const b = await l.boundingBox();
					if (!b) throw new Error("not shown");
					return b;
				}),
			);
			const middles = boxes.map((b) => Math.round(b.y + b.height / 2));
			// Centred on one line, give or take a pixel.
			expect(Math.max(...middles) - Math.min(...middles)).toBeLessThanOrEqual(
				1,
			);
			await expect(header.locator("a[hreflang]")).toBeHidden();
			await expect(
				header.getByRole("button", { name: "Change display" }),
			).toBeHidden();
		});
});

test.describe("what screen readers are sent (§8)", () => {
	/**
	 * Logs each new text of a live region, from before the app loads (CR4-11). The same text twice
	 * in a row is logged once, since the observer fires for every mutation; a real repeat of the
	 * same announcement is left to the manual screen-reader pass (#19).
	 */
	const recordLive = (page: Page) =>
		page.addInitScript(() => {
			const log: string[] = [];
			(window as unknown as { liveLog: string[] }).liveLog = log;
			new MutationObserver(() => {
				for (const region of document.querySelectorAll(
					"[role=status], [aria-live]",
				)) {
					const text = region.textContent?.replace(/\s/g, " ").trim();
					if (text && log[log.length - 1] !== text) log.push(text);
				}
			}).observe(document, {
				subtree: true,
				childList: true,
				characterData: true,
			});
		});
	const live = (page: Page) =>
		page.evaluate(() => (window as unknown as { liveLog: string[] }).liveLog);

	test("nothing while typing; the take-home once when it first appears and once per change", async ({
		page,
	}) => {
		await recordLive(page);
		await open(page, { width: 375, height: 740 });
		// Typed through the page's keyboard, which waits for the page to settle (settle.ts).
		await salary(page).focus();
		await page.keyboard.type("5000", { delay: 60 });
		await age(page).focus();
		await page.keyboard.type("30", { delay: 60 });
		expect(await live(page)).toEqual([]);
		await expect
			.poll(() => live(page))
			.toEqual(["Take-home a month: RM 4,268.20"]);
		await salary(page).fill("6000");
		await expect
			.poll(() => live(page))
			.toEqual([
				"Take-home a month: RM 4,268.20",
				"Take-home a month: RM 5,046.20",
			]);
		await page.waitForTimeout(1000);
		expect(await live(page)).toHaveLength(2);
	});

	/** The script URLs the page asks for, to see whether the GSAP chunk loads. */
	const scriptsOf = (page: Page) => {
		const scripts: string[] = [];
		page.on("request", (r) => {
			if (r.resourceType() === "script") scripts.push(r.url());
		});
		return () => scripts.filter((s) => /gsap|ambient/i.test(s));
	};

	/**
	 * A first breakdown, then the take-home's panel scrolled into view: the draw-in starts only
	 * once it's 30% on screen, so without the scroll no motion setting would load GSAP (CR4-2).
	 */
	async function firstBreakdownInView(page: Page) {
		await open(page, { width: 375, height: 740 });
		await salary(page).fill("5000");
		await age(page).fill("30");
		await page.getByRole("button", { name: "See your breakdown" }).click();
		await page
			.getByRole("heading", { name: "Take-home a month", level: 2 })
			.scrollIntoViewIfNeeded();
	}

	test("a return visit announces nothing and loads no GSAP, with the take-home in view", async ({
		page,
	}) => {
		const gsap = scriptsOf(page);
		await recordLive(page);
		await open(page, { width: 375, height: 740, details: savedRecord() });
		await page
			.getByRole("heading", { name: "Take-home a month", level: 2 })
			.scrollIntoViewIfNeeded();
		await page.waitForTimeout(1500);
		expect(await live(page)).toEqual([]);
		expect(gsap()).toEqual([]);
	});

	test("with full motion, a first breakdown in view loads GSAP (the control for the tests either side)", async ({
		page,
	}) => {
		const gsap = scriptsOf(page);
		await page.addInitScript(() =>
			localStorage.setItem("petawang-motion", "full"),
		);
		await firstBreakdownInView(page);
		await expect.poll(gsap).not.toEqual([]);
	});

	test("with less motion, a first breakdown in view loads no GSAP", async ({
		page,
	}) => {
		const gsap = scriptsOf(page);
		await page.addInitScript(() =>
			localStorage.setItem("petawang-motion", "reduced"),
		);
		await firstBreakdownInView(page);
		await page.waitForTimeout(1500);
		expect(gsap()).toEqual([]);
	});
});

test("year and options from the breakdown: 2025 hides SKBBK, and switching back keeps the choice", async ({
	page,
}) => {
	await open(page, {
		width: 375,
		height: 740,
		details: savedRecord({ skbbk: false }),
	});
	await page
		.getByRole("button", { name: "2026 rules, change the year" })
		.click();
	await pick(page, "2025", "radio");
	await expect(
		page.getByRole("switch", { name: /Include LINDUNG 24 Jam/ }),
	).toHaveCount(0);
	await pick(page, "2026", "radio");
	await expect(
		page.getByRole("switch", { name: /Include LINDUNG 24 Jam/ }),
	).not.toBeChecked();
});

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);

/** axe's WCAG A and AA violations on the page as it stands, as "rule (count)". */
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
/** Waits until the page is at rest: off any hovered option, every colour change finished. */
const atRest = async (page: Page) => {
	await page.mouse.move(0, 0);
	await page.waitForFunction(() =>
		document.getAnimations().every((a) => a.playState !== "running"),
	);
};

test.describe("the education pages (#38), /about (#39), the empty /salary (#36), the empty /map (#88), the empty /commitments (#218), /ccris (#224), /interest (#225), /reliefs (#334), /savings-and-investments (#308) and /check-a-firm (#321)", () => {
	const PATHS = [
		"/epf",
		"/socso",
		"/eis",
		"/pcb",
		"/reliefs",
		"/ccris",
		"/interest",
		"/savings-and-investments",
		"/check-a-firm",
		"/about",
		"/salary",
		"/map",
		"/commitments",
	] as const;
	/** The pages with no year switch: /about, the guides, and the empty /salary, /map and /commitments. */
	const NO_YEARS: readonly string[] = [
		"/about",
		"/reliefs",
		"/ccris",
		"/interest",
		"/savings-and-investments",
		"/check-a-firm",
		"/salary",
		"/map",
		"/commitments",
	];
	const yearsOf = (path: string) =>
		NO_YEARS.includes(path) ? [undefined] : ["2025", "2026"];
	/** Opens a page at a size and text size, with every year switched through and back. */
	async function openPage(
		page: Page,
		path: string,
		{
			width,
			height,
			textSize = 100,
		}: { width: number; height: number; textSize?: number },
	) {
		await page.setViewportSize({ width, height });
		await setTextSize(page, textSize);
		await page.goto(path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		// Measured in the page's own fonts: on CI's slower runner the fallback could still be
		// showing, a few pixels wider (3px at 320px with 200% text on /commitments).
		await page.evaluate(() => document.fonts.ready);
	}

	for (const path of PATHS) {
		test(`${path}: axe finds nothing, in light and dark, for every year`, async ({
			browser,
		}) => {
			// axe is injected as a script, which the policy rightly blocks: this one context
			// bypasses it. Every other test here runs under the policy (fixtures.ts).
			for (const theme of ["light", "dark"] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await openPage(page, path, { width: 375, height: 740 });
				await page.addScriptTag({ content: AXE });
				for (const year of yearsOf(path)) {
					if (year) await pick(page, year, "radio");
					await atRest(page);
					expect(await axeViolations(page), `${theme} ${year}`).toEqual([]);
				}
				// Appearance and Motion are only on the page while the Menu drawer is open (#22, #122).
				await page.getByRole("button", { name: "Menu", exact: true }).click();
				await page.getByRole("dialog", { name: "Menu" }).waitFor();
				await atRest(page);
				expect(await axeViolations(page), `${theme} drawer`).toEqual([]);
				await context.close();
			}
		});

		test(`${path}: every stop shows a ring, and every control is at least 44px`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			for (const [width, height] of [
				[375, 740],
				[1280, 800],
			]) {
				await openPage(page, path, { width, height });
				for (const key of ["Tab", "Shift+Tab"] as const) {
					const { stops, problems } = await walk(page, key);
					// The wordmark is no link. An education page: the year, the rules file, the source,
					// the Salary link, the licence, five footer links and the header's Menu.
					// /about has more: three sources, three in the text, five pages, the footer.
					// The empty /salary: salary, age, four statuses, three sources, the footer.
					// The empty /map: the back link, Add your salary, the footer and Menu.
					// The empty /commitments: Add details, Add a commitment, the footer and Menu.
					// /ccris: Add details, Menu, Commitments, three sources, the licence, the footer.
					// /interest: Add details, Menu, Commitments, two sources, the licence, the footer.
					// /reliefs: Add details, Menu, Tax relief, three sources, the licence, the footer.
					// /savings-and-investments: Add details, Menu, the kinds' links, its sources,
					// the licence, the footer.
					// /check-a-firm: Add details, Menu, its registers' links, the SC's and BNM's
					// pages, its sources, the licence, the footer.
					expect(stops, key).toBeGreaterThanOrEqual(
						path === "/map" || path === "/commitments" ? 8 : 11,
					);
					expect(problems, key).toEqual([]);
				}
				expect(await smallTargets(page), `${width}`).toEqual([]);
			}
			expect(offsite).toEqual([]);
		});

		test(`${path}: nothing scrolls sideways at 320px, or with 200% text at 320px and 375px`, async ({
			page,
		}) => {
			for (const [width, textSize] of [
				[320, 100],
				[320, 200],
				[375, 200],
			]) {
				await openPage(page, path, { width, height: 640, textSize });
				for (const year of yearsOf(path)) {
					if (year) await pick(page, year, "radio");
					expect(await sideways(page), `${width}px ${textSize}% ${year}`).toBe(
						0,
					);
				}
			}
		});

		test(`${path}: nothing scrolls sideways at 320px with 200% text in a wide fallback serif (#24)`, async ({
			page,
		}) => {
			// Serif only: in DejaVu Sans, /pcb's widest band ("RM 2,000,000.00", which never
			// breaks) runs 4px over. Android's sans fallback, Roboto, is narrower than Inter.
			await wideFallback(page);
			await openPage(page, path, { width: 320, height: 640, textSize: 200 });
			await expectFallbackInUse(page);
			for (const year of yearsOf(path)) {
				if (year) await pick(page, year, "radio");
				expect(await sideways(page), `${year}`).toBe(0);
			}
		});

		test(`${path}: headings run h1, then h2s, with h3s only inside`, async ({
			page,
		}) => {
			await openPage(page, path, { width: 1280, height: 800 });
			const levels = await page.evaluate(() =>
				[...document.querySelectorAll("h1, h2, h3, h4")].map((h) =>
					Number(h.tagName[1]),
				),
			);
			expect(levels[0]).toBe(1);
			expect(levels.filter((l) => l === 1)).toHaveLength(1);
			for (let i = 1; i < levels.length; i++)
				expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
		});
	}
});

test.describe("/map in each state (#88, #89, #90, #92, #94)", () => {
	/** RM3,000 at 40 sits below Basic Savings with none, either side of it with RM30,000. */
	/** The EPF tile's signal shows from a 28rem tile (QA421-1, RE421-2): a laptop's 2x1 tile, not 375px's. */
	const SIGNAL_SHOWN = { width: 1280, height: 800 };
	const STATES: Array<{
		state: string;
		/** The record in storage; left out, nothing is saved. */
		saved?: MapCase;
		/** Storage blocked: the Details come from Salary in this tab (#89). */
		blocked?: true;
		/** What gets the page to the state, from its load. */
		reach: (page: Page) => Promise<void>;
	}> = [
		{
			state: "Details but no savings",
			saved: { salary: 5000, age: 30 },
			// The EPF tile asks for EPF savings on What you own (#421).
			reach: (page) =>
				page
					.locator('[data-tile="retire"] a[href="/what-you-own#edit-epf"]')
					.waitFor(),
		},
		{
			// The largest figures, with the EPF tile's curve (#421).
			state: "above Basic Savings, with the curve",
			saved: { salary: 100000, age: 30, savings: 5_000_000 },
			reach: async (page) => {
				// The tile's signal and curve (#421; QA421-1, RE421-2) show in a tile from 28rem, so on a
				// laptop's 2x1 tile, not 375px's: the curve named by its text alternative, so axe covers it.
				await page.setViewportSize({ width: 1280, height: 800 });
				await page
					.getByText(/^Above EPF's Basic Savings at 60 in all three/)
					.waitFor();
				await page
					.getByRole("img", {
						name: /^Your EPF retirement savings from RM 5,000,000 now, at 30, /,
					})
					.waitFor();
			},
		},
		{
			state: "below Basic Savings",
			saved: { salary: 3000, age: 40, savings: 0 },
			reach: async (page) => {
				await page.setViewportSize(SIGNAL_SHOWN);
				await page
					.getByText(/^Below EPF's Basic Savings at 60 in all three/)
					.waitFor();
			},
		},
		{
			state: "depending on dividends",
			saved: { salary: 3000, age: 40, savings: 30000 },
			reach: async (page) => {
				await page.setViewportSize(SIGNAL_SHOWN);
				await page.getByText(/depending on dividends$/).waitFor();
			},
		},
		{
			// Conventional would be "depending on dividends" here: the signal shows the choice took.
			state: "Syariah savings",
			saved: {
				salary: 3000,
				age: 40,
				savings: 20000,
				savingsType: "syariah",
			},
			reach: async (page) => {
				await page.setViewportSize(SIGNAL_SHOWN);
				await page
					.getByText(/^Below EPF's Basic Savings at 60 in all three/)
					.waitFor();
			},
		},
		{
			state: "55 to 59",
			saved: { salary: 5000, age: 57, savings: 100000 },
			reach: async (page) => {
				// Akaun 55 and Akaun Emas, entered on What you own (#311, #421).
				await page.locator('[data-figure="retire"]').waitFor();
				await page.getByText(/^Akaun 55 and Akaun Emas only/).waitFor();
			},
		},
		{
			state: "60 or over",
			saved: { salary: 5000, age: 62 },
			reach: (page) => page.getByText(/your employer pays 4%\.$/).waitFor(),
		},
		{
			state: "75 or over",
			saved: { salary: 5000, age: 80 },
			reach: (page) => page.getByText(/From 75 no EPF is paid\.$/).waitFor(),
		},
		{
			state: "storage blocked",
			blocked: true,
			reach: async (page) => {
				// The Details from Salary reach Your map in this tab's copy, through the app's link.
				await page.goto("/salary");
				await salary(page).fill("5000");
				await age(page).fill("30");
				// At 375px the breakdown is below the form, behind See your breakdown.
				await page.getByRole("button", { name: "See your breakdown" }).click();
				await page.getByRole("link", { name: "See Your map" }).click();
				// The EPF tile, not Salary's page while the route changes (CR94-1).
				await page.locator('[data-tile="retire"]').waitFor();
				await page.getByText(/isn't letting Petawang keep it/).waitFor();
			},
		},
		{
			state: "after Clear",
			saved: { salary: 5000, age: 30, savings: 45000 },
			reach: async (page) => {
				await page.locator('[data-figure="retire"]').waitFor();
				await page.getByRole("button", { name: "Clear saved details" }).click();
				// It asks first (#223), then clears.
				await page
					.getByRole("group", { name: /^This clears everything/ })
					.getByRole("button", { name: "Clear saved details" })
					.click();
				await expect(page.getByText("Cleared from this device")).toBeVisible();
				await page.getByText("Nothing on your map yet").waitFor();
			},
		},
	];
	// The empty /map (no Details) is in the per-page checks above, with the Display panel open.

	for (const { state, saved, blocked, reach } of STATES)
		test(`${state}: axe finds nothing, in light and dark`, async ({
			browser,
		}) => {
			for (const theme of ["light", "dark"] as const) {
				// Blocked storage can't hold the theme: the device's scheme sets it instead.
				const context = await browser.newContext({
					bypassCSP: true,
					colorScheme: theme,
				});
				const page = await context.newPage();
				await page.setViewportSize({ width: 375, height: 740 });
				if (blocked) await blockStorage(page);
				else
					await page.addInitScript(
						([key, value]) => localStorage.setItem(key, value),
						[THEME_KEY, theme],
					);
				if (saved) await seed(page, saved);
				if (!blocked) {
					await page.goto("/map");
					await page.getByRole("heading", { level: 1 }).waitFor();
				}
				await reach(page);
				await page.addScriptTag({ content: AXE });
				await atRest(page);
				expect(await axeViolations(page), `${state}, ${theme}`).toEqual([]);
				await context.close();
			}
		});

	test("nothing scrolls sideways at 320px, or with 200% text at 320px and 375px, with the largest figures", async ({
		page,
	}) => {
		// 375px at 200% is in the stress run too; 320px at 200% is only here.
		await seed(page, { salary: 100000, age: 30, savings: 5_000_000 });
		for (const [width, textSize] of [
			[320, 100],
			[320, 200],
			[375, 200],
		]) {
			await page.setViewportSize({ width, height: 740 });
			await setTextSize(page, textSize);
			await page.goto("/map");
			await page.locator('[data-figure="retire"]').waitFor();
			expect(await sideways(page), `${width}px ${textSize}%`).toBe(0);
		}
	});
});

// Every Malay page, checked for the launch of Malay on all of them at once (#114). The English pages'
// checks above cover the same screens. This runs axe on each Malay one as a reader gets it: empty,
// and with saved details (a breakdown, and Your map's figure), in light and dark, with the menu
// drawer open as well. /ms/tiada-halaman is the Malay not-found page.
test.describe("the Malay pages (#114)", () => {
	const CASES: { path: string; saved?: MapCase; ready: RegExp }[] = [
		{ path: "/ms/salary", ready: /./ },
		{
			path: "/ms/salary",
			saved: { salary: 5000, age: 30, savings: 45000 },
			ready: /^Gaji bersih sebulan$/,
		},
		{ path: "/ms/map", ready: /./ },
		{
			path: "/ms/map",
			saved: { salary: 5000, age: 30, savings: 45000 },
			ready: /^Akaun Persaraan sahaja,/,
		},
		{ path: "/ms/commitments", ready: /./ },
		{ path: "/ms/epf", ready: /./ },
		{ path: "/ms/socso", ready: /./ },
		{ path: "/ms/eis", ready: /./ },
		{ path: "/ms/pcb", ready: /./ },
		{ path: "/ms/ccris", ready: /./ },
		{ path: "/ms/interest", ready: /./ },
		{ path: "/ms/reliefs", ready: /./ },
		{ path: "/ms/savings-and-investments", ready: /./ },
		// How to check a firm or scheme (#321), missing here until #322.
		{ path: "/ms/check-a-firm", ready: /./ },
		{ path: "/ms/about", ready: /./ },
		// The articles (#166): the list and the article.
		{ path: "/ms/articles", ready: /./ },
		{ path: "/ms/articles/belanjawan-2027", ready: /./ },
		{ path: "/ms/tiada-halaman", ready: /./ },
	];

	for (const { path, saved, ready } of CASES)
		test(`${path}${saved ? " with saved details" : ""}: axe finds nothing, in light and dark, with the menu open too`, async ({
			browser,
		}) => {
			for (const theme of ["light", "dark"] as const) {
				// axe is injected as a script, which the policy blocks: this context bypasses it.
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width: 375, height: 740 });
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				if (saved) await seed(page, saved);
				await page.goto(path);
				await expect(page.locator("html")).toHaveAttribute("lang", "ms-MY");
				await page.getByRole("heading", { level: 1 }).waitFor();
				await page.getByText(ready).first().waitFor();
				await page.addScriptTag({ content: AXE });
				await atRest(page);
				expect(await axeViolations(page), `${theme}`).toEqual([]);
				// "Menu" is the Malay word too (src/site/wording.ms.ts).
				await page.getByRole("button", { name: "Menu", exact: true }).click();
				await page.getByRole("dialog", { name: "Menu" }).waitFor();
				await atRest(page);
				expect(await axeViolations(page), `${theme} drawer`).toEqual([]);
				await context.close();
			}
		});
});

// The articles' final layout (#167): the list with its featured card, and the article with "In
// short", its details and "On this page", in English and Malay, light and dark. At 1280px the
// details are a side panel, with the More menu open on the article (Articles marked as this page's
// section); at 375px they follow the text, with the drawer open; at 320px with 200% text, the
// smallest layout.
test.describe("the articles' layout (#167)", () => {
	const ARTICLE_PATHS = [
		"/articles",
		"/articles/belanjawan-2027",
		"/ms/articles",
		"/ms/articles/belanjawan-2027",
	];
	for (const path of ARTICLE_PATHS)
		test(`${path}: axe finds nothing at 1280px, 375px and 320px with 200% text, light and dark`, async ({
			browser,
		}) => {
			const ms = path.startsWith("/ms");
			for (const theme of ["light", "dark"] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				for (const [width, textSize] of [
					[1280, 100],
					[375, 100],
					[320, 200],
				] as const) {
					await page.setViewportSize({ width, height: 800 });
					await setTextSize(page, textSize);
					await page.goto(path);
					await page.getByRole("contentinfo").waitFor();
					await page.addScriptTag({ content: AXE });
					await atRest(page);
					const at = `${theme} ${width}px ${textSize}%`;
					expect(await axeViolations(page), at).toEqual([]);
					if (width === 1280) {
						await page
							.getByRole("button", { name: ms ? /^Lagi/ : /^More/ })
							.click();
						await page.getByRole("menu").waitFor();
						await atRest(page);
						expect(await axeViolations(page), `${at} More`).toEqual([]);
						await page.keyboard.press("Escape");
					} else if (textSize === 100) {
						await page
							.getByRole("button", { name: "Menu", exact: true })
							.click();
						await page.getByRole("dialog", { name: "Menu" }).waitFor();
						await atRest(page);
						expect(await axeViolations(page), `${at} drawer`).toEqual([]);
					}
				}
				await context.close();
			}
		});
});

test("the take-home is read once, and its figure data is there for scripts (#233)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto(
		"/salary#gross=8000&age=30&status=married&spouse=working&kids=2",
	);
	const figure = page.locator('[data-figure="take-home"]');
	await expect(figure).toHaveAttribute("data-sen", "658285");
	// The digits are hidden from the tree; only the hidden copy is read.
	const tree = await figure.ariaSnapshot();
	expect(tree.match(/6,582\.85/g)).toHaveLength(1);
	expect(tree).not.toMatch(/R M|6 ,/);
});

// "On this page" on Kinds of savings and investments (#308, owner approved 13 December 2026): each
// link goes to its access group's heading on this page as a browser's fragment link does, without
// the app's router (no new route, no new title, the h1 doesn't take focus), and the next Tab starts
// in that group. At a laptop's width, and at 320px with 200% text, in English and Malay.
test.describe('"On this page" on /savings-and-investments (#308)', () => {
	const PAGES = [
		[
			"/savings-and-investments",
			"On this page",
			[
				"Available now",
				"Set purposes or later",
				"Locked until 55 or 60",
				"Property and things",
			],
		],
		[
			"/ms/savings-and-investments",
			"Dalam halaman ini",
			[
				"Boleh guna sekarang",
				"Untuk tujuan tertentu atau kemudian",
				"Terkunci hingga umur 55 atau 60",
				"Hartanah dan barang",
			],
		],
	] as const;
	const GROUPS = ["now", "set", "locked", "things"] as const;

	for (const [path, contents, headings] of PAGES)
		for (const [width, height, textSize] of [
			[1280, 800, 100],
			[320, 640, 200],
		] as const)
			test(`${path} at ${width}px with ${textSize}% text: each link lands on its group, keeps the page, and starts the next Tab there`, async ({
				page,
			}) => {
				const offsite = forbidOffsite(page);
				await page.setViewportSize({ width, height });
				await setTextSize(page, textSize);
				await page.goto(path);
				await page.getByRole("heading", { level: 1 }).waitFor();
				await page.evaluate(() => document.fonts.ready);
				await page.evaluate(() => {
					(window as unknown as { article: Element | null }).article =
						document.querySelector("article");
				});
				const title = await page.title();
				const nav = page.getByRole("navigation", { name: contents });
				const links = nav.getByRole("link");
				await expect(links).toHaveText([...headings]);
				for (const [i, group] of GROUPS.entries()) {
					const id = `group-${group}`;
					const link = links.nth(i);
					await expect(link).toHaveAttribute("href", `#${id}`);
					// Each link is a 44px target, as it stands alone on its line.
					const box = (await link.boundingBox()) ?? { width: 0, height: 0 };
					expect(box.height).toBeGreaterThanOrEqual(44);
					expect(box.width).toBeGreaterThanOrEqual(44);
					await link.focus();
					await page.keyboard.press("Enter");
					await expect(page).toHaveURL(new RegExp(`${path}#${id}$`));
					// Scrolled to the group's heading, which is named by its link's text.
					await expect
						.poll(() =>
							page.evaluate(
								(id) =>
									document.getElementById(id)?.getBoundingClientRect().top,
								id,
							),
						)
						.toBeGreaterThanOrEqual(0);
					const top = await page.evaluate(
						(id) => document.getElementById(id)?.getBoundingClientRect().top,
						id,
					);
					expect(top, group).toBeLessThan(40);
					await expect(
						page.getByRole("region", { name: headings[i] }),
					).toBeInViewport();
					// The same page: no reload, no new route, the same title, the h1 not focused.
					expect(
						await page.evaluate(
							() =>
								(window as unknown as { article: Element | null }).article ===
								document.querySelector("article"),
						),
					).toBe(true);
					expect(await page.title()).toBe(title);
					await expect(
						page.getByRole("heading", { level: 1 }),
					).not.toBeFocused();
					// Tab goes on from the heading: to the group's first link.
					await page.keyboard.press("Tab");
					expect(
						await page.evaluate((id) => {
							const section = document.getElementById(id)?.closest("section");
							return (
								!!section &&
								document.activeElement === section.querySelector("a[href]")
							);
						}, id),
						group,
					).toBe(true);
				}
				// A pointer follows a link the same way.
				await links.nth(0).click();
				await expect(page).toHaveURL(new RegExp(`${path}#group-now$`));
				// Nothing scrolls sideways.
				expect(await sideways(page)).toBe(0);
				// Back returns along the page's own addresses, on the same page.
				await page.goBack();
				await expect(page).toHaveURL(new RegExp(`${path}#group-things$`));
				await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
				expect(await page.title()).toBe(title);
				expect(offsite).toEqual([]);
			});

	for (const [path, contents] of PAGES)
		test(`${path}: axe finds nothing with "On this page" followed, at 320px with 200% text`, async ({
			browser,
		}) => {
			// axe is injected as a script, which the policy blocks: this one context bypasses it.
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 320, height: 640 });
			await setTextSize(page, 200);
			await page.goto(path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.addScriptTag({ content: AXE });
			await atRest(page);
			expect(await axeViolations(page), "top").toEqual([]);
			await page
				.getByRole("navigation", { name: contents })
				.getByRole("link")
				.nth(2)
				.click();
			await expect(page).toHaveURL(/#group-locked$/);
			await atRest(page);
			expect(await axeViolations(page), "followed").toEqual([]);
			await context.close();
		});
});

// The header's Tools (#324): its panel of cards open, in English and Malay, light and dark, at
// 1160px and at 2320px with 200% text (where the laptop header starts then): axe finds nothing,
// each card is a 44px target, and the current card's mark isn't colour alone (its tick).
test.describe("the header's Tools panel (#324)", () => {
	// Tax relief's pages too (#335): its own page ticks its card; its guide, under More, ticks none.
	for (const path of [
		"/commitments",
		"/ms/commitments",
		"/salary",
		"/ms/map",
		"/tax-relief",
		"/ms/tax-relief",
		"/reliefs",
		// The Simulator's own page ticks its card, the fourth (#317).
		"/simulator",
		"/ms/simulator",
	])
		test(`${path}: axe finds nothing with Tools open, light and dark, 1160px and 2320px at 200%`, async ({
			browser,
		}) => {
			const ms = path.startsWith("/ms");
			for (const theme of ["light", "dark"] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				for (const [width, textSize] of [
					[1160, 100],
					[2320, 200],
				] as const) {
					await page.setViewportSize({ width, height: 900 });
					await setTextSize(page, textSize);
					await page.goto(path);
					await page.getByRole("contentinfo").waitFor();
					await page.addScriptTag({ content: AXE });
					const at = `${theme} ${width}px ${textSize}%`;
					await page
						.locator("header nav")
						.getByRole("button", { name: ms ? "Alatan" : "Tools" })
						.click();
					const menu = page.getByRole("menu", {
						name: ms ? "Alatan" : "Tools",
					});
					await menu.waitFor();
					await atRest(page);
					expect(await axeViolations(page), at).toEqual([]);
					// Every tool's card, however many there are (CR324-2), is a 44px target.
					const cards = menu.getByRole("menuitem");
					await expect(cards).toHaveCount(TOOL_PAGES.length);
					for (const card of await cards.all()) {
						const box = await card.boundingBox();
						expect(box && box.width >= 44 && box.height >= 44, at).toBe(true);
					}
					// Each card ticked only on its own page.
					for (const [tool, en, malay] of [
						["/commitments", "Commitments", "Komitmen"],
						["/tax-relief", "Tax relief", "Pelepasan cukai"],
						["/simulator", "Simulator", "Simulator"],
					]) {
						const card = menu.getByRole("menuitem", {
							name: new RegExp(`^${ms ? malay : en}`),
						});
						await expect(card.locator(".lucide-check"), at).toHaveCount(
							path.endsWith(tool) ? 1 : 0,
						);
					}
					await page.keyboard.press("Escape");
					await expect(menu).toBeHidden();
				}
				await context.close();
			}
		});
});

// The Tax relief section (#335, spec #305): the page and its guide, How tax relief works, in English
// and Malay, at 320px with 200% text, the smallest layout, with the most saved: a salary, entries of
// every sort over their limits, Commitments lines answered and to check, TP1 and zakat answered, and
// the page's disclosures open. axe finds nothing, light and dark; every stop shows a ring clear of
// the header and every control is a 44px target, there and at 1280px. tax-relief.spec.ts checks its
// sheet, lists and forms in more states.
test.describe("the Tax relief section (#335)", () => {
	const PATHS = ["/tax-relief", "/ms/tax-relief", "/reliefs", "/ms/reliefs"];
	/** Opens a page with everything saved; on Tax relief, its disclosures open too. */
	async function openSection(page: Page, path: string) {
		await seedTaxRelief(page);
		await page.goto(path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await page.evaluate(() => document.fonts.ready);
		const open = TAX_OPEN[path as keyof typeof TAX_OPEN];
		if (!open) return;
		await page.locator('[data-figure="refund"]').waitFor();
		for (const name of open) {
			const button = page.getByRole("button", { name });
			await button.click();
			await expect(button).toHaveAttribute("aria-expanded", "true");
		}
	}

	for (const path of PATHS) {
		test(`${path}: axe finds nothing at 320px with 200% text, light and dark, with everything saved`, async ({
			browser,
		}) => {
			for (const theme of ["light", "dark"] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await page.setViewportSize({ width: 320, height: 900 });
				await setTextSize(page, 200);
				await openSection(page, path);
				await page.addScriptTag({ content: AXE });
				await atRest(page);
				expect(await axeViolations(page), theme).toEqual([]);
				await context.close();
			}
		});

		test(`${path}: every stop shows a ring and every control is at least 44px, at 320px with 200% text and at 1280px`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			for (const [width, height, textSize] of [
				[320, 720, 200],
				[1280, 800, 100],
			] as const) {
				await page.setViewportSize({ width, height });
				await setTextSize(page, textSize);
				await openSection(page, path);
				const at = `${width}px ${textSize}%`;
				for (const key of ["Tab", "Shift+Tab"] as const) {
					const { stops, problems } = await walk(page, key);
					expect(stops, `${at} ${key}`).toBeGreaterThanOrEqual(11);
					expect(problems, `${at} ${key}`).toEqual([]);
				}
				expect(await smallTargets(page), at).toEqual([]);
			}
			expect(offsite).toEqual([]);
		});
	}
});

// The Simulator (#317): the page in English and Malay, with a salary, What you own's EPF, a bank
// account and a house saved (#318: an amount to compare with, and one entry's what-ifs open), at retirement age 60 (EPF's benchmarks drawn) and at 50 (EPF at 55 and
// 60), at 320px with 200% text, the smallest layout. axe finds nothing, light and dark; every stop
// shows a ring clear of the header and every control is a 44px target, there and at 1280px.
test.describe("the Simulator (#317)", () => {
	for (const path of ["/simulator", "/ms/simulator"])
		for (const retire of [60, 50]) {
			test(`${path}, retiring at ${retire}: axe finds nothing at 320px with 200% text, light and dark`, async ({
				browser,
			}) => {
				for (const theme of ["light", "dark"] as const) {
					const context = await browser.newContext({ bypassCSP: true });
					const page = await context.newPage();
					await page.addInitScript(
						([key, value]) => localStorage.setItem(key, value),
						[THEME_KEY, theme],
					);
					// With an amount to compare with (#318).
					await seedSimulator(page, {
						settings: { retire, compare: 30_000_000 },
					});
					await page.setViewportSize({ width: 320, height: 900 });
					await setTextSize(page, 200);
					await page.goto(path);
					await page.locator('[data-chart="projection"]').waitFor();
					// What's in it, with the bank account's what-ifs open (#318).
					await page.locator('[data-part="2"] button[slot="trigger"]').click();
					await page.locator('[data-part="2"] [data-what-if="rate"]').waitFor();
					await page.evaluate(() => document.fonts.ready);
					await page.addScriptTag({ content: AXE });
					await atRest(page);
					expect(await axeViolations(page), theme).toEqual([]);
					await context.close();
				}
			});
		}

	for (const path of ["/simulator", "/ms/simulator"])
		test(`${path}: every stop shows a ring and every control is at least 44px, at 320px with 200% text and at 1280px`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			// With an amount to compare with, so "Remove the amount" shows (#318).
			await seedSimulator(page, { settings: { compare: 30_000_000 } });
			for (const [width, height, textSize] of [
				[320, 720, 200],
				[1280, 800, 100],
			] as const) {
				await page.setViewportSize({ width, height });
				await setTextSize(page, textSize);
				await page.goto(path);
				await page.locator('[data-chart="projection"]').waitFor();
				// What's in it, with the bank account's what-ifs open and one tried, so its fields and
				// "Go back to What you own's figures" are walked too (#318).
				await page.locator('[data-part="2"] button[slot="trigger"]').click();
				const rate = page.locator(
					'[data-part="2"] [data-what-if="rate"] input',
				);
				await rate.fill("5");
				await page.keyboard.press("Tab");
				await page.locator("[data-reset]").waitFor();
				await page.evaluate(() => document.fonts.ready);
				const at = `${width}px ${textSize}%`;
				for (const key of ["Tab", "Shift+Tab"] as const) {
					const { stops, problems } = await walk(page, key);
					expect(stops, `${at} ${key}`).toBeGreaterThanOrEqual(5);
					expect(problems, `${at} ${key}`).toEqual([]);
				}
				expect(await smallTargets(page), at).toEqual([]);
			}
			expect(offsite).toEqual([]);
		});
});

// What you own, Your map's Net worth tile and the Malay guides (#322): every stop shows a ring clear
// of the header and every control is a 44px target, at 320px with 200% text and at 1280px, in
// English and Malay. What you own with items saved, then with a property's form open, its share
// and the loan choice in it; Your map with its Net worth tile (the card until #420); Kinds of
// savings and investments, How to check a firm or scheme and EPF's page with Your EPF accounts in
// Malay (their English pages are the education pages' above). axe on What you own is
// what-you-own.spec.ts's, on the tile map-net-worth.spec.ts's and map-overview.spec.ts's.
test.describe("What you own, Your map's Net worth tile and the Malay guides (#322)", () => {
	/** A house loan to link, so the property's form asks about it. */
	const seedLoan = (page: Page) =>
		page.addInitScript(() => {
			if (sessionStorage.getItem("loan-seeded")) return;
			sessionStorage.setItem("loan-seeded", "1");
			localStorage.setItem(
				"petawang-commitments",
				JSON.stringify({
					lines: [
						{
							id: 1,
							kind: "house",
							amount: 185_000,
							name: "",
							enteredIn: "2026-12",
							owed: 30_000_000,
							assetId: 3,
						},
					],
				}),
			);
		});
	const SIZES = [
		[320, 720, 200],
		[1280, 800, 100],
	] as const;
	const house = SIMULATOR_ITEMS.find((item) => item.kind === "property");

	for (const [path, form] of [
		["/what-you-own", "Edit Property, RM 500,000.00"],
		["/ms/what-you-own", "Ubah Hartanah, RM 500,000.00"],
	] as const)
		test(`${path}: every stop shows a ring and every control is at least 44px, the list and a property's form, at 320px with 200% text and at 1280px`, async ({
			page,
		}) => {
			expect(house).toBeDefined();
			const offsite = forbidOffsite(page);
			await seedSimulator(page);
			await seedLoan(page);
			for (const [width, height, textSize] of SIZES) {
				await page.setViewportSize({ width, height });
				await setTextSize(page, textSize);
				await page.goto(path);
				await page.locator('[data-figure="own"]').waitFor();
				await page.evaluate(() => document.fonts.ready);
				const at = `${width}px ${textSize}%`;
				for (const key of ["Tab", "Shift+Tab"] as const) {
					const { stops, problems } = await walk(page, key);
					expect(stops, `${at} list ${key}`).toBeGreaterThanOrEqual(8);
					// From lg no stop is under the sticky net worth card: since #418 its column sticks
					// whole, and Against your commitments' source links are under the list (#322).
					expect(problems, `${at} list ${key}`).toEqual([]);
				}
				// Each row's Edit and "Change these on Commitments", alone on its line, are 44px
				// targets at 100% text on a laptop too (spec #13 §8).
				expect(await smallTargets(page), `${at} list`).toEqual([]);
				// The property's form: its fields, its share, the loan choice and Remove.
				await page.getByRole("button", { name: form }).click();
				const sheet = page.getByRole("dialog");
				await sheet.getByRole("radiogroup").waitFor();
				await atRest(page);
				for (const key of ["Tab", "Shift+Tab"] as const) {
					const { stops, problems } = await walk(page, key);
					expect(stops, `${at} form ${key}`).toBeGreaterThanOrEqual(6);
					// walk's sticky check reads boxes, not stacking: the modal sheet sits above the page's
					// sticky header and net worth card, which it flags under every field on a laptop. What's
					// on top at each stop is checked below instead.
					expect(
						problems.filter(
							(p) => !p.startsWith("hidden under a sticky or fixed element"),
						),
						`${at} form ${key}`,
					).toEqual([]);
				}
				// Each stop in the sheet is what's on top at its centre (or its label's, for React
				// Aria's hidden inputs): nothing covers it.
				const covered: string[] = [];
				for (let i = 0; i < 20; i++) {
					await page.keyboard.press("Tab");
					const stop = await page.evaluate(() => {
						const e = document.activeElement as HTMLElement;
						const target = e.matches("input") ? (e.closest("label") ?? e) : e;
						const r = target.getBoundingClientRect();
						if (r.width <= 1 || r.height <= 1) return null;
						const top = document.elementFromPoint(
							r.left + r.width / 2,
							r.top + r.height / 2,
						);
						return {
							name: (e.getAttribute("aria-label") || e.textContent || e.id)
								.trim()
								.slice(0, 40),
							onTop: !!top && (target.contains(top) || top.contains(target)),
						};
					});
					if (stop && !stop.onTop) covered.push(stop.name);
				}
				expect([...new Set(covered)], `${at} form covered`).toEqual([]);
				// The page under the sheet is measured too. React Aria's Dismiss ("Tutup" in Malay) is a
				// 1px visually hidden button for screen readers, never tapped, as in the display panel above.
				expect(
					(await smallTargets(page)).filter(
						(t) => t !== "Dismiss 1×1" && t !== "Tutup 1×1",
					),
					`${at} form`,
				).toEqual([]);
				await page.keyboard.press("Escape");
				await expect(sheet).toHaveCount(0);
			}
			expect(offsite).toEqual([]);
		});

	for (const [path, heading] of [
		["/map", "Net worth"],
		["/ms/map", "Nilai bersih"],
	] as const)
		test(`${path} with the Net worth tile: every stop shows a ring and every control is at least 44px, at 320px with 200% text and at 1280px`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			await seedSimulator(page);
			for (const [width, height, textSize] of SIZES) {
				await page.setViewportSize({ width, height });
				await setTextSize(page, textSize);
				await page.goto(path);
				// The Net worth tile (#420; the net worth card until then), with its figure.
				await page
					.locator('[data-tile="networth"]')
					.filter({ hasText: heading })
					.locator('[data-figure="net-worth"]')
					.waitFor();
				await page.evaluate(() => document.fonts.ready);
				const at = `${width}px ${textSize}%`;
				for (const key of ["Tab", "Shift+Tab"] as const) {
					const { stops, problems } = await walk(page, key);
					expect(stops, `${at} ${key}`).toBeGreaterThanOrEqual(8);
					expect(problems, `${at} ${key}`).toEqual([]);
				}
				expect(await smallTargets(page), at).toEqual([]);
			}
			expect(offsite).toEqual([]);
		});

	for (const path of [
		"/ms/savings-and-investments",
		"/ms/check-a-firm",
		"/ms/epf#your-epf-accounts",
	])
		test(`${path}: every stop shows a ring and every control is at least 44px, at 320px with 200% text and at 1280px`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			for (const [width, height, textSize] of SIZES) {
				await page.setViewportSize({ width, height });
				await setTextSize(page, textSize);
				await page.goto(path);
				await page.getByRole("heading", { level: 1 }).waitFor();
				await page.evaluate(() => document.fonts.ready);
				const at = `${width}px ${textSize}%`;
				for (const key of ["Tab", "Shift+Tab"] as const) {
					const { stops, problems } = await walk(page, key);
					expect(stops, `${at} ${key}`).toBeGreaterThanOrEqual(11);
					expect(problems, `${at} ${key}`).toEqual([]);
				}
				expect(await smallTargets(page), at).toEqual([]);
			}
			expect(offsite).toEqual([]);
		});
});
