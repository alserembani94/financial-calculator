// The accessibility checks a real browser can make (spec #13 §8 and §11): what jsdom can't see,
// such as computed focus rings, sticky edges, target sizes, reflow and the real text size.
// Screen-reader output itself (VoiceOver, TalkBack) is checked by hand; see the issue it's in.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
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

const saved = (more: Record<string, unknown> = {}) =>
	JSON.stringify({
		salary: 500000,
		age: 30,
		status: "single",
		children: 0,
		skbbk: true,
		zakat: true,
		wifeDeduction: false,
		savedOn: "2026-12-01",
		...more,
	});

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
 * Tabs through every stop and reads computed values: each must draw an outline (not `none`, not
 * 0 wide) on itself or the wrapper that draws a field's ring, and none may sit under the sticky
 * header (WCAG 2.4.11).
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
						details: saved({
							status: "married-spouse-not-working",
							children: 2,
						}),
					});
					// Open the card wherever it's collapsed (with 200% text, 1280px is a phone layout),
					// so the form's controls are walked too.
					const edit = page
						.getByRole("button", { name: "Edit details" })
						.last();
					if (await edit.isVisible()) await edit.click();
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

	test("from 1160px the card sticks while it fits", async ({ page }) => {
		await open(page, { width: 1280, height: 900, details: saved() });
		// Halfway down: past the card's own place, but before the end of the page's main column,
		// where a sticky element is let go.
		await page.mouse.wheel(0, 900);
		await expect
			.poll(() => page.evaluate(() => window.scrollY))
			.toBeGreaterThan(500);
		await expect(
			page.getByRole("heading", { name: "Your details" }),
		).toBeInViewport();
	});

	test("at 1280×650, married with children, the card scrolls with the page and focused children is on screen", async ({
		page,
	}) => {
		await open(page, {
			width: 1280,
			height: 650,
			details: saved({ status: "married-spouse-not-working", children: 2 }),
		});
		const position = await page
			.getByRole("heading", { name: "Your details" })
			.evaluate(
				(h) => getComputedStyle(h.closest("main > div") as Element).position,
			);
		expect(position).not.toBe("sticky");
		const children = page.getByRole("textbox", { name: "Children under 18" });
		await children.focus();
		await expect(children).toBeInViewport();
	});
});

test.describe("the header (§3, G4)", () => {
	const position = (page: Page) =>
		page.locator("header").evaluate((h) => getComputedStyle(h).position);

	test("sticks at 720px tall with 100% text, and not below 37.5rem", async ({
		page,
	}) => {
		await open(page, { width: 375, height: 720, details: saved() });
		expect(await position(page)).toBe("sticky");
		await open(page, { width: 375, height: 590, details: saved() });
		expect(await position(page)).not.toBe("sticky");
	});

	test("with 200% text, 37.5rem is 1200px, so at 720px tall the header scrolls away", async ({
		page,
	}) => {
		await open(page, {
			width: 375,
			height: 720,
			textSize: 200,
			details: saved(),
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
			await open(page, { width, height: 720, textSize, details: saved() });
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
				details: saved({ status: "married-spouse-not-working", children: 2 }),
			});
			// From 1160px the card is open beside the breakdown, with no Edit details to press.
			const edit = page.getByRole("button", { name: "Edit details" }).last();
			if (await edit.isVisible()) await edit.click();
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
			details: saved({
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
			details: saved({ salary: 10000000 }),
		});
		await expectFallbackInUse(page, { sans: true });
		await expect(
			page.getByRole("button", { name: "What is LINDUNG 24 Jam?" }),
		).toBeVisible();
		expect(await sideways(page), "breakdown").toBe(0);
	});
});

test.describe("Change display in the header (#22)", () => {
	for (const [width, height] of [
		[320, 640],
		[1280, 800],
	])
		test(`opens on screen with 44px targets, and its choices last a reload: ${width}×${height}`, async ({
			page,
		}) => {
			await open(page, { width, height, details: saved() });
			const button = page.getByRole("button", { name: "Change display" });
			// The header's only stops: Edit details where the form can close (below 1160px), then this.
			await expect(page.locator("header").getByRole("button")).toHaveText([
				...(width < 1160 ? ["Edit details"] : []),
				"Change display",
			]);
			// Icon only on a phone, so the header keeps its row; with its words from 600px.
			const { width: buttonWidth } = (await button.boundingBox()) ?? {
				width: 0,
			};
			if (width < 600) expect(buttonWidth).toBeLessThanOrEqual(44);
			else expect(buttonWidth).toBeGreaterThan(44);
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
			await pick(page, "Less motion", "radio");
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

	for (const width of [360, 375, 414])
		test(`with a breakdown, the wordmark, Edit details and Change display share one row: ${width}px`, async ({
			page,
		}) => {
			await open(page, { width, height: 740, details: saved() });
			const header = page.locator("header");
			const tops = await Promise.all(
				[
					header.locator(":scope > div > :first-child"),
					header.getByRole("button", { name: "Edit details" }),
					header.getByRole("button", { name: "Change display" }),
				].map(async (l) => {
					const b = await l.boundingBox();
					return b ? Math.round(b.y + b.height / 2) : -1;
				}),
			);
			// Centred on one line, give or take a pixel.
			expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1);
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
		await salary(page).pressSequentially("5000", { delay: 60 });
		await age(page).pressSequentially("30", { delay: 60 });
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
		await open(page, { width: 375, height: 740, details: saved() });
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
		details: saved({ skbbk: false }),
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

test.describe("the education pages (#38), /about (#39), the empty /salary (#36) and the empty /map (#88)", () => {
	const PATHS = [
		"/epf",
		"/socso",
		"/eis",
		"/pcb",
		"/about",
		"/salary",
		"/map",
	] as const;
	/** The years a page switches through: /about and the empty /salary and /map have no year switch. */
	const yearsOf = (path: string) =>
		path === "/about" || path === "/salary" || path === "/map"
			? [undefined]
			: ["2025", "2026"];
	const AXE = readFileSync(
		join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
		"utf8",
	);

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
	}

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
				// Appearance and Motion are only on the page while the header's panel is open (#22).
				await page.getByRole("button", { name: "Change display" }).click();
				await page.getByRole("dialog", { name: "Display" }).waitFor();
				await atRest(page);
				expect(await axeViolations(page), `${theme} panel`).toEqual([]);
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
					// the Salary link, the licence, five footer links and the header's Change display.
					// /about has more: three sources, three in the text, five pages, the footer.
					// The empty /salary: salary, age, four statuses, three sources, the footer.
					// The empty /map: the back link, Add your salary, the footer and Change display.
					expect(stops, key).toBeGreaterThanOrEqual(path === "/map" ? 8 : 11);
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

test.describe("the filled /map (#88, #92): the measure, its path chart and its working", () => {
	const AXE = readFileSync(
		join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
		"utf8",
	);
	/** /map at 30 on RM100,000 with RM5,000,000 entered, the largest figures, the working open. */
	async function filled(page: Page, width: number, textSize = 100) {
		await page.setViewportSize({ width, height: 740 });
		await setTextSize(page, textSize);
		await page.addInitScript(
			([key, value]) => localStorage.setItem(key, value),
			[SALARY_KEY, saved({ salary: 10000000, age: 30 })],
		);
		await page.goto("/map");
		await page
			.getByRole("textbox", { name: "Akaun Persaraan now" })
			.fill("5000000");
		await page.getByText(/^About RM/).waitFor();
		// The path chart (#92) is in the measure, so axe and the width checks cover it.
		await page
			.getByRole("img", {
				name: "Your EPF retirement savings from age 30 to 60, in today's ringgit",
			})
			.waitFor();
		await page.getByRole("button", { name: "How this is worked out" }).click();
		await page.getByText(/^Each year's contributions/).waitFor();
	}

	test("axe finds nothing, in light and dark", async ({ browser }) => {
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await filled(page, 375);
			await page.addScriptTag({ content: AXE });
			await page.mouse.move(0, 0);
			await page.waitForFunction(() =>
				document.getAnimations().every((a) => a.playState !== "running"),
			);
			const violations = await page.evaluate(async () => {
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
			expect(violations, theme).toEqual([]);
			await context.close();
		}
	});

	test("nothing scrolls sideways at 320px, or with 200% text at 320px and 375px, with the largest figures", async ({
		page,
	}) => {
		for (const [width, textSize] of [
			[320, 100],
			[320, 200],
			[375, 200],
		]) {
			await filled(page, width, textSize);
			expect(await sideways(page), `${width}px ${textSize}%`).toBe(0);
		}
	});
});
