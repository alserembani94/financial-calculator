// Accessibility that only a real browser can check (spec #13 §8 and §11): focus rings as drawn, what
// the sticky header covers, target sizes, contrast, reflow in a wide font, and touch.
//
// Each page's names, headings, announcements and axe's other rules are in its unit tests, in both
// languages. So here each page is checked once, in English, in the state with the most on it; the
// Malay pages share every colour and control. Widths and long amounts are in stress.spec.ts. axe on
// What you own, Tax relief, Commitments and Your map's tiles is in their own files, and on the header's
// other menus in site-header.spec.ts. Screen readers themselves are checked by hand (#19).

import type { Browser, Page } from "@playwright/test";
import { TOOL_PAGES } from "../src/site/site-pages";
import { axeViolations } from "./axe";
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
	type Theme,
	wideFallback,
} from "./page";
import { settle } from "./settle";
import { seedSimulator } from "./simulator";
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
			// label instead.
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
			// cover it.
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

/**
 * A phone and a laptop, both tall enough for the header to stick, at 100% text, where a target is
 * smallest. Pages are walked backwards: the page then scrolls each stop in from above, where the
 * header can cover it, and a ring looks the same either way. Salary is walked both ways.
 */
const SIZES = [
	[375, 740],
	[1280, 800],
] as const;

for (const [width, height, textSize, theme] of [
	[375, 740, 100, "light"],
	[1280, 650, 100, "dark"],
	[375, 740, 200, "dark"],
] as const)
	test(`/salary with a breakdown: every stop shows a ring, none is covered and every control is at least 44px, ${width}×${height}, ${textSize}%, ${theme}`, async ({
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
		await openForm(page);
		await page
			.getByRole("button", { name: "2026 rules, change the year" })
			.click();
		for (const key of ["Tab", "Shift+Tab"] as const) {
			const { stops, problems } = await walk(page, key);
			expect(stops, key).toBeGreaterThan(20);
			expect(problems, key).toEqual([]);
		}
		expect(await smallTargets(page)).toEqual([]);
		expect(offsite).toEqual([]);
	});

/** Tax relief with the most saved (tax.ts) and its disclosures open (#335). */
async function openTaxRelief(page: Page) {
	await seedTaxRelief(page);
	await page.goto("/tax-relief");
	await page.getByRole("heading", { level: 1 }).waitFor();
	await page.evaluate(() => document.fonts.ready);
	await page.locator('[data-figure="refund"]').waitFor();
	for (const name of TAX_OPEN["/tax-relief"]) {
		const button = page.getByRole("button", { name });
		await button.click();
		await expect(button).toHaveAttribute("aria-expanded", "true");
	}
}

/** The Simulator with an amount to compare with and a what-if tried, so every control shows (#318). */
async function openSimulator(page: Page) {
	await seedSimulator(page, { settings: { compare: 30_000_000 } });
	await page.goto("/simulator");
	await page.locator('[data-chart="projection"]').waitFor();
	await page.locator('[data-part="2"] button[slot="trigger"]').click();
	await page.locator('[data-part="2"] [data-what-if="rate"] input').fill("5");
	await page.keyboard.press("Tab");
	await page.locator("[data-reset]").waitFor();
}

/** Your map with a figure in its Net worth tile (#420). */
async function openMapTiles(page: Page) {
	await seedSimulator(page);
	await page.goto("/map");
	await page
		.locator('[data-tile="networth"] [data-figure="net-worth"]')
		.waitFor();
}

/** The pages as a first visit shows them. */
const FIRST_VISIT = [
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
];
async function openFirstVisit(page: Page, path: string) {
	await page.goto(path);
	await page.getByRole("heading", { level: 1 }).waitFor();
	await page.evaluate(() => document.fonts.ready);
}

for (const [name, openPage, atLeast] of [
	...FIRST_VISIT.map(
		(path) =>
			[
				path,
				(page: Page) => openFirstVisit(page, path),
				// The empty Your map and Commitments have only the header, one button and the footer.
				path === "/map" || path === "/commitments" ? 8 : 11,
			] as const,
	),
	["/tax-relief with everything saved", openTaxRelief, 11],
	["/simulator with a what-if open", openSimulator, 11],
	["/map with its tiles", openMapTiles, 11],
] as const)
	test(`${name}: every stop shows a ring, none is covered and every control is at least 44px`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		for (const [width, height] of SIZES) {
			await page.setViewportSize({ width, height });
			await openPage(page);
			await page.evaluate(() => document.fonts.ready);
			const { stops, problems } = await walk(page, "Shift+Tab");
			expect(stops, `${width}px`).toBeGreaterThanOrEqual(atLeast);
			expect(problems, `${width}px`).toEqual([]);
			expect(await smallTargets(page), `${width}px`).toEqual([]);
		}
		expect(offsite).toEqual([]);
	});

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

test("/what-you-own: every stop shows a ring and every control is at least 44px, the list and a property's form (#322)", async ({
	page,
}) => {
	const offsite = forbidOffsite(page);
	await seedSimulator(page);
	await seedLoan(page);
	for (const [width, height] of SIZES) {
		await page.setViewportSize({ width, height });
		await page.goto("/what-you-own");
		await page.locator('[data-figure="own"]').waitFor();
		await page.evaluate(() => document.fonts.ready);
		const at = `${width}px`;
		const list = await walk(page, "Shift+Tab");
		expect(list.stops, `${at} list`).toBeGreaterThanOrEqual(8);
		// From lg no stop is under the sticky net worth card: since #418 its column sticks
		// whole, and Against your commitments' source links are under the list (#322).
		expect(list.problems, `${at} list`).toEqual([]);
		// Each row's Edit and "Change these on Commitments", alone on its line, are 44px
		// targets at 100% text on a laptop too (spec #13 §8).
		expect(await smallTargets(page), `${at} list`).toEqual([]);
		// The property's form: its fields, its share, the loan choice and Remove.
		await page
			.getByRole("button", { name: "Edit Property, RM 500,000.00" })
			.click();
		const sheet = page.getByRole("dialog");
		await sheet.getByRole("radiogroup").waitFor();
		await settle(page);
		const form = await walk(page, "Shift+Tab");
		expect(form.stops, `${at} form`).toBeGreaterThanOrEqual(6);
		// walk's sticky check reads boxes, not stacking: the modal sheet sits above the page's
		// sticky header and net worth card, which it flags under every field on a laptop. What's
		// on top at each stop is checked below instead.
		expect(
			form.problems.filter(
				(p) => !p.startsWith("hidden under a sticky or fixed element"),
			),
			`${at} form`,
		).toEqual([]);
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
		// The page under the sheet is measured too. React Aria's Dismiss is a
		// 1px visually hidden button for screen readers, never tapped, as in the display panel above.
		expect(
			(await smallTargets(page)).filter((t) => t !== "Dismiss 1×1"),
			`${at} form`,
		).toEqual([]);
		await page.keyboard.press("Escape");
		await expect(sheet).toHaveCount(0);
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

test("a touch tap on See your breakdown with a field to fix moves focus to that field", async ({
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
	// Empty salary while age keeps focus, so the test sees focus move, not stay.
	await salary(page).fill("");
	await age(page).focus();
	await see.tap();
	await expect(salary(page)).toBeFocused();
	await context.close();
});

for (const [width, textSize] of [
	[320, 100],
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
		// Let the smooth scroll settle before measuring: two reads 200ms apart agree.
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

test("the header sticks from 37.5rem tall, so not on a short phone or with 200% text", async ({
	page,
}) => {
	for (const [height, textSize, sticks] of [
		[720, 100, true],
		[590, 100, false],
		[720, 200, false],
	] as const) {
		await open(page, { width: 375, height, textSize, details: savedRecord() });
		const position = await page
			.locator("header")
			.evaluate((h) => getComputedStyle(h).position);
		expect(position === "sticky", `${height}px, ${textSize}%`).toBe(sticks);
	}
});

test("Change display opens on screen with 44px targets, and its choices last a reload (#22)", async ({
	page,
}) => {
	// The narrowest laptop: below it the choices are in the Menu drawer (#122, SiteMenu.test.tsx).
	await open(page, { width: 1160, height: 800, details: savedRecord() });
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
	expect(box && box.x >= 0 && box.x + box.width <= 1160).toBe(true);
	// React Aria's Dismiss is a 1px visually hidden button for screen readers, never tapped.
	expect((await smallTargets(page)).filter((t) => t !== "Dismiss 1×1")).toEqual(
		[],
	);
	await pick(page, "Dark", "radio");
	// The panel has the compact choices, one short word each (#121).
	await pick(page, "Less", "radio");
	await page.keyboard.press("Escape");
	await expect(panel).toBeHidden();
	await expect(button).toBeFocused();
	await page.reload();
	await page.locator("header").waitFor();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
});

/** Runs a check in light and in dark, in a context that lets axe in (axe.ts). */
async function inBothThemes(
	browser: Browser,
	check: (page: Page, theme: Theme) => Promise<void>,
) {
	for (const theme of ["light", "dark"] as const) {
		// The device's scheme too: with storage blocked, it's what sets the theme.
		const context = await browser.newContext({
			bypassCSP: true,
			colorScheme: theme,
			viewport: { width: 375, height: 740 },
		});
		const page = await context.newPage();
		await page.addInitScript(
			([key, value]) => {
				try {
					localStorage.setItem(key, value);
				} catch {
					// Blocked: the scheme above does it.
				}
			},
			[THEME_KEY, theme],
		);
		await check(page, theme);
		await context.close();
	}
}

for (const path of [
	...FIRST_VISIT,
	"/articles",
	"/articles/belanjawan-2027",
	"/no-such-page",
])
	test(`${path}: axe finds nothing, in light and dark, and headings never skip a level`, async ({
		browser,
	}) => {
		await inBothThemes(browser, async (page, theme) => {
			await openFirstVisit(page, path);
			expect(await axeViolations(page), theme).toEqual([]);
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
	});

const details = savedRecord({ children: 2, status: "married-spouse-working" });
/** The states with more drawn than a first visit has. */
const DRAWN: [string, (page: Page) => Promise<unknown>][] = [
	[
		"/salary in rows with a breakdown (#522)",
		async (page) => {
			await open(page, { width: 1440, height: 900, details });
			await page.locator('[data-figure="zakat-monthly"]').waitFor();
		},
	],
	[
		"/ms/salary with a breakdown and the Menu drawer open",
		async (page) => {
			await open(page, { width: 375, height: 740, details });
			await page.goto("/ms/salary");
			await page.locator('[data-figure="zakat-monthly"]').waitFor();
			await page.getByRole("button", { name: "Menu", exact: true }).click();
			await page.getByRole("dialog", { name: "Menu" }).waitFor();
		},
	],
	[
		"an article with its details beside it (#167)",
		async (page) => {
			await page.setViewportSize({ width: 1280, height: 800 });
			await openFirstVisit(page, "/articles/belanjawan-2027");
		},
	],
	[
		"/tax-relief with the header's Tools open (#324)",
		async (page) => {
			await page.setViewportSize({ width: 1160, height: 900 });
			await openFirstVisit(page, "/tax-relief");
			await page
				.locator("header nav")
				.getByRole("button", { name: "Tools" })
				.click();
			const cards = page
				.getByRole("menu", { name: "Tools" })
				.getByRole("menuitem");
			await expect(cards).toHaveCount(TOOL_PAGES.length);
			await settle(page);
			for (const card of await cards.all()) {
				const box = await card.boundingBox();
				expect(box?.height).toBeGreaterThanOrEqual(44);
			}
		},
	],
	["/simulator with a what-if open", openSimulator],
];
for (const [name, reach] of DRAWN)
	test(`${name}: axe finds nothing, in light and dark`, async ({ browser }) => {
		await inBothThemes(browser, async (page, theme) => {
			await reach(page);
			expect(await axeViolations(page), theme).toEqual([]);
		});
	});

// The EPF tile's signal has a colour for each answer, and shows in a laptop's wider tile (#421).
for (const [answer, saved, text] of [
	[
		"above",
		{ salary: 100000, age: 30, savings: 5_000_000 },
		/^Above EPF's Basic Savings at 60 in all three/,
	],
	[
		"below",
		{ salary: 3000, age: 40, savings: 0 },
		/^Below EPF's Basic Savings at 60 in all three/,
	],
	[
		"either side of",
		{ salary: 3000, age: 40, savings: 30000 },
		/depending on dividends$/,
	],
] as [string, MapCase, RegExp][])
	test(`/map, ${answer} Basic Savings: axe finds nothing, in light and dark`, async ({
		browser,
	}) => {
		await inBothThemes(browser, async (page, theme) => {
			await page.setViewportSize({ width: 1280, height: 800 });
			await seed(page, saved);
			await page.goto("/map");
			await page.getByText(text).waitFor();
			expect(await axeViolations(page), theme).toEqual([]);
		});
	});

test("/map with storage blocked, and after Clear: axe finds nothing in either message, in light and dark", async ({
	browser,
}) => {
	await inBothThemes(browser, async (page, theme) => {
		await seed(page, { salary: 5000, age: 30, savings: 45000 });
		await page.goto("/map");
		await page.getByRole("button", { name: "Clear saved details" }).click();
		// It asks first (#223), then clears.
		await page
			.getByRole("group", { name: /^This clears everything/ })
			.getByRole("button", { name: "Clear saved details" })
			.click();
		await expect(page.getByText("Cleared from this device")).toBeVisible();
		expect(await axeViolations(page), `${theme}, cleared`).toEqual([]);
	});
	await inBothThemes(browser, async (page, theme) => {
		await blockStorage(page);
		await page.goto("/salary");
		await salary(page).fill("5000");
		await age(page).fill("30");
		// Through the app's link, as the Details are only in this tab.
		await page.getByRole("button", { name: "See your breakdown" }).click();
		await page.getByRole("link", { name: "See Your map" }).click();
		await page.locator('[data-tile="retire"]').waitFor();
		await page.getByText(/isn't letting Petawang keep it/).waitFor();
		expect(await axeViolations(page), `${theme}, blocked`).toEqual([]);
	});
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

test("the first-visit pages never scroll sideways at 320px with 200% text in a wide fallback serif (#24)", async ({
	page,
}) => {
	// Serif only: in DejaVu Sans, /pcb's widest band ("RM 2,000,000.00", which never
	// breaks) runs 4px over. Android's sans fallback, Roboto, is narrower than Inter.
	await wideFallback(page);
	await page.setViewportSize({ width: 320, height: 640 });
	await setTextSize(page, 200);
	const wide: string[] = [];
	for (const path of FIRST_VISIT) {
		await openFirstVisit(page, path);
		await expectFallbackInUse(page);
		const by = await sideways(page);
		if (by > 0) wide.push(`${path} by ${by}px`);
	}
	expect(wide).toEqual([]);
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
 * once it's 30% on screen, so without the scroll no motion setting would load GSAP.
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

test("a return visit loads no GSAP, with the take-home in view", async ({
	page,
}) => {
	const gsap = scriptsOf(page);
	await open(page, { width: 375, height: 740, details: savedRecord() });
	await page
		.getByRole("heading", { name: "Take-home a month", level: 2 })
		.scrollIntoViewIfNeeded();
	await page.waitForTimeout(1500);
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

test('"On this page" on Kinds of savings and investments: each link lands on its group, keeps the page, and starts the next Tab there (#308)', async ({
	page,
}) => {
	const offsite = forbidOffsite(page);
	const path = "/savings-and-investments";
	const GROUPS = [
		["now", "Available now"],
		["set", "Set purposes or later"],
		["locked", "Locked until 55 or 60"],
		["things", "Property and things"],
	] as const;
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto(path);
	await page.getByRole("heading", { level: 1 }).waitFor();
	await page.evaluate(() => document.fonts.ready);
	await page.evaluate(() => {
		(window as unknown as { article: Element | null }).article =
			document.querySelector("article");
	});
	const title = await page.title();
	const nav = page.getByRole("navigation", { name: "On this page" });
	const links = nav.getByRole("link");
	await expect(links).toHaveText(GROUPS.map(([, heading]) => heading));
	for (const [i, [group, heading]] of GROUPS.entries()) {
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
					(id) => document.getElementById(id)?.getBoundingClientRect().top,
					id,
				),
			)
			.toBeGreaterThanOrEqual(0);
		const top = await page.evaluate(
			(id) => document.getElementById(id)?.getBoundingClientRect().top,
			id,
		);
		expect(top, group).toBeLessThan(40);
		await expect(page.getByRole("region", { name: heading })).toBeInViewport();
		// The same page: no reload, no new route, the same title, the h1 not focused.
		expect(
			await page.evaluate(
				() =>
					(window as unknown as { article: Element | null }).article ===
					document.querySelector("article"),
			),
		).toBe(true);
		expect(await page.title()).toBe(title);
		await expect(page.getByRole("heading", { level: 1 })).not.toBeFocused();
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
