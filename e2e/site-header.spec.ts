// The header on laptop and wider (#121) in a real browser, for what only one can check: everything on
// one row from `lg` (72.5rem) up, and with 200% text from 2320px, the spacing, More's and Tools'
// panels, the mark on the page shown, contrast (axe), Back and reload around Edit details, and one
// journey each with the keyboard and the mouse.
//
// What the header says, what it marks on each page and where its links go is checked in
// src/site/SiteHeader.test.tsx, and how a menu answers keys and the mouse in SiteNav.test.tsx: a new
// page or tool belongs there (docs/testing.md). Elsewhere: the menus' motion, hover timing and touch
// (site-nav.spec.ts), the phone header (#122, site-menu.spec.ts). In a build with the Malay pages
// (playwright.config.ts); a build without them has no language link (LanguageSwitch.off.test.tsx).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize, sideways } from "./page";
import { ready } from "./settle";
import { exactly, pageWords, salaryLabels } from "./words";

/** Saved details, so Salary shows a breakdown (and, below lg, its form starts closed). */
const seed = (page: Page) =>
	page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("seeded", "1");
			}
		},
		[SALARY_KEY, savedRecord()],
	);

// The site's header, by its role: an article's own `<header>` (inside its `<article>`, so not a
// banner) is in the page's HTML before the app mounts, and a locator for any `header` could measure
// it as the app replaces it (QA166-1).
const header = (page: Page) => page.getByRole("banner");
// Names in the language of the page shown when the locator is made (e2e/words.ts).
const nav = (page: Page) =>
	header(page).getByRole("navigation", { name: pageWords(page).NAV.name });
const more = (page: Page) =>
	nav(page).getByRole("button", { name: pageWords(page).NAV.more });
const tools = (page: Page) =>
	nav(page).getByRole("button", { name: pageWords(page).NAV.tools });
/** Salary's first field, on the Salary page in the language of `path` (default English). */
const salaryField = (page: Page, path = "/salary") =>
	page.getByRole("textbox", { name: salaryLabels(path).salary });

/** The header's items, left to right, as boxes: each must be shown. */
async function headerItems(page: Page, path: string) {
	const isSalary = /\/salary$/.test(path);
	const { NAV, DISPLAY } = pageWords(page);
	const items: [string, Locator][] = [
		["wordmark", header(page).getByRole("link").first()],
		["nav", nav(page)],
		...(isSalary
			? []
			: [
					[
						"edit",
						header(page).getByRole("link", {
							name: exactly(NAV.edit, NAV.add),
						}),
					] as [string, Locator],
				]),
		["language", header(page).locator("a[hreflang]")],
		["display", header(page).getByRole("button", { name: DISPLAY.button })],
	];
	return Promise.all(
		items.map(async ([name, l]) => {
			const b = await l.boundingBox();
			if (!b) throw new Error(`${path}: ${name} isn't shown`);
			return { name, ...b };
		}),
	);
}

/** One row: every item's middle within 1px of the wordmark's, left to right with no overlap. */
async function expectOneRow(page: Page, path: string, key: string) {
	const boxes = await headerItems(page, path);
	const middle = (b: { y: number; height: number }) => b.y + b.height / 2;
	for (const b of boxes)
		expect(
			Math.abs(middle(b) - middle(boxes[0])),
			`${key} ${b.name}`,
		).toBeLessThanOrEqual(1);
	for (let i = 1; i < boxes.length; i++)
		expect(
			boxes[i].x,
			`${key} ${boxes[i].name} after ${boxes[i - 1].name}`,
		).toBeGreaterThanOrEqual(boxes[i - 1].x + boxes[i - 1].width);
	expect(await sideways(page), key).toBe(0);
}

test.describe("one row on laptop and wider", () => {
	// The header is the same on every page but for Salary's own Edit details, the language, and Add
	// details or Edit details: so these four, with and without saved details, are every kind.
	for (const path of ["/salary", "/epf", "/ms/salary", "/ms/about"])
		test(`${path}: nav, Edit details, language and Change display, 1160px to 2560px`, async ({
			page,
		}) => {
			// Salary's figures would count up on each load, and only its header is measured here.
			await page.emulateMedia({ reducedMotion: "reduce" });
			for (const details of ["nothing saved", "saved details"]) {
				if (details === "saved details") await seed(page);
				for (const width of [1160, 1280, 1366, 1440, 1920, 2560]) {
					await page.setViewportSize({ width, height: 800 });
					await page.goto(path);
					await header(page).waitFor();
					await ready(page);
					await expectOneRow(page, path, `${width}px, ${details}`);
				}
			}
		});

	test("/ms/epf at 1160px, with longer words: still one row", async ({
		page,
	}) => {
		await seed(page);
		await page.setViewportSize({ width: 1160, height: 800 });
		await page.goto("/ms/epf");
		// The Malay words (#110), each four characters longer: room for a runner that renders text
		// a little wider than this one.
		await page.evaluate(() => {
			for (const el of document.querySelectorAll(
				"header nav a, header nav button",
			)) {
				const words = el.firstChild;
				if (words) words.textContent = `${words.textContent} xxxx`;
			}
		});
		await expectOneRow(page, "/ms/epf", "1160px, longer words");
	});
});

/**
 * The laptop header's items as #121 (eaa9ce4) spaced them, with saved details (CR122-3): each shown
 * link and button left to right, and the space before it in px as the classes give it, or null
 * where the row's free space goes (the navigation's me-auto). The wordmark's space is from the
 * row's content edge. #122 rebuilt the header's end for phones; from lg the spacing must be #121's.
 * Spaces, not positions: text renders a little wider or narrower on another machine, and that
 * moves every item after it without the header's design changing.
 */
const LAPTOP_ROW: Record<string, [string, number | null][]> = {
	"/salary": [
		["petawang", 0],
		// The row's gap-x-3 on Salary, and the navigation's ms-6.
		["Salary", 12 + 24],
		// The navigation's gap-1. Tools (#324) is a button, as More is.
		["Tools", 4],
		["Your map", 4],
		["More", 4],
		// The language link's short name, then its full name for screen readers only (#217).
		["BM Bahasa Melayu", null],
		// gap-2, as Salary's own row had them before #122. Change display is its icon, named (#217).
		["Change display", 8],
	],
	"/epf": [
		["petawang", 0],
		// The row's gap-x-4, and the navigation's ms-6.
		["Salary", 16 + 24],
		["Tools", 4],
		["Your map", 4],
		["More", 4],
		["Edit details", null],
		// gap-4, and Edit details' me-1.
		["BM Bahasa Melayu", 16 + 4],
		// HeaderSettings' gap-1.
		["Change display", 4],
	],
};

test.describe("the laptop header as #121 placed it (CR122-3)", () => {
	for (const width of [1160, 1440])
		for (const [path, expected] of Object.entries(LAPTOP_ROW))
			test(`${width} ${path}: #121's spacing, every item 44px tall on one row, in a 69px header`, async ({
				page,
			}) => {
				await seed(page);
				await page.emulateMedia({ reducedMotion: "reduce" });
				await page.setViewportSize({ width, height: 800 });
				await page.goto(path);
				await nav(page).waitFor();
				await page.evaluate(() => document.fonts.ready);
				const { row, boxes } = await page.evaluate(() => {
					const el = document.querySelector("header > div") as HTMLElement;
					const r = el.getBoundingClientRect();
					const style = getComputedStyle(el);
					const words = document.createRange();
					return {
						row: {
							left: r.left + Number.parseFloat(style.paddingLeft),
							right: r.right - Number.parseFloat(style.paddingRight),
						},
						boxes: [...el.querySelectorAll("a, button")]
							.map((e) => ({ e, r: e.getBoundingClientRect() }))
							.filter(({ r }) => r.width > 0)
							.map(({ e, r }) => {
								words.selectNodeContents(e);
								return {
									// Its name: a label, else its words (CR217-2).
									text: e.getAttribute("aria-label") ?? e.textContent ?? "",
									x: r.x,
									y: r.y,
									width: r.width,
									height: r.height,
									// The words' own width, so the item's padding is what's left.
									words: words.getBoundingClientRect().width,
								};
							}),
					};
				});
				const key = `${width} ${path}`;
				// Each item's words (a button's may also hold words for screen readers only).
				expect(boxes).toHaveLength(expected.length);
				let end = row.left;
				boxes.forEach((b, i) => {
					const [name, space] = expected[i];
					expect(b.text, key).toContain(name);
					if (space === null)
						expect(b.x - end, `${key} space before ${name}`).toBeGreaterThan(0);
					else
						expect(
							Math.abs(b.x - end - space),
							`${key} space before ${name}: ${b.x - end}, not ${space}`,
						).toBeLessThanOrEqual(1);
					expect(b.y, `${key} ${name} y`).toBe(12);
					expect(b.height, `${key} ${name} height`).toBe(44);
					end = b.x + b.width;
				});
				// The last item ends at the row's content edge.
				expect(Math.abs(row.right - end), `${key} end`).toBeLessThanOrEqual(1);
				// Edit details' lg:px-4: 16px each side of its words, and its 1px border, as #121 had it.
				const edit = boxes.find((b) => b.text === "Edit details");
				if (edit)
					expect(
						Math.abs(edit.width - edit.words - 2 * (16 + 1)),
						`${key} Edit details' padding: ${edit.width - edit.words}`,
					).toBeLessThanOrEqual(1);
				expect((await header(page).boundingBox())?.height).toBe(69);
			});
});

test.describe("with 200% text", () => {
	for (const path of ["/salary", "/epf", "/ms/about"])
		test(`${path}, 200% text: the phone header up to 2319px, one row from 2320px`, async ({
			page,
		}) => {
			await seed(page);
			await setTextSize(page, 200);
			for (const width of [1280, 1920, 2319]) {
				await page.setViewportSize({ width, height: 900 });
				await page.goto(path);
				await expect(nav(page), `${width}px`).toBeHidden();
				expect(await sideways(page), `${width}px`).toBe(0);
			}
			for (const width of [2320, 2560]) {
				await page.setViewportSize({ width, height: 900 });
				await page.goto(path);
				await expectOneRow(page, path, `200% ${width}px`);
			}
		});
});

// Which page is marked, and in what words, is SiteHeader.test.tsx's, for every page.
test("the page shown is underlined, a page in a menu on the menu's button, in the colour of action", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	for (const [path, marked] of [
		["/map", "Your map"],
		["/tax-relief", "Tools"],
		["/ccris", "More"],
	] as const) {
		await page.goto(path);
		await nav(page).waitFor();
		const items = await nav(page)
			.locator(":scope > ul > li > :is(a, button)")
			.evaluateAll((all) =>
				all.map((el) => {
					const { textDecorationLine, color } = getComputedStyle(el);
					return { name: el.textContent, line: textDecorationLine, color };
				}),
			);
		expect(
			items.filter((item) => item.line === "underline").map((i) => i.name),
			path,
		).toEqual([marked]);
		const colours = (isMarked: boolean) =>
			items
				.filter((item) => (item.name === marked) === isMarked)
				.map((item) => item.color);
		expect(items, path).toHaveLength(4);
		expect(new Set(colours(false)).size, path).toBe(1);
		expect(colours(false), path).not.toContain(colours(true)[0]);
	}
});

/** The element with focus, as its role and name, or its href. */
const focused = (page: Page) =>
	page.evaluate(() => {
		const el = document.activeElement as HTMLElement | null;
		if (!el || el === document.body) return "(body)";
		// A label, else the words, screen readers' own included (the language link's, #217).
		const name =
			el.getAttribute("aria-label") ??
			(el.textContent ?? "").replace(/\s+/g, " ").trim();
		return `${el.getAttribute("role") ?? el.tagName.toLowerCase()}: ${name}`;
	});

test.describe("with the keyboard", () => {
	test("Tab goes through the header in order, and the dropdown opens, moves and follows", async ({
		page,
	}) => {
		await seed(page);
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/map");
		// Your map's page and chart load in their own chunks. On CI (run 49004063174) the first Tab
		// left focus on the body, most likely sent while they were still mounting. Start once the
		// page is whole.
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
		await page.waitForLoadState("networkidle");
		await page.locator("body").focus();
		const stops: string[] = [];
		for (let i = 0; i < 8; i++) {
			await page.keyboard.press("Tab");
			stops.push(await focused(page));
		}
		expect(stops).toEqual([
			"a: petawang",
			"a: Salary",
			"button: Tools",
			"a: Your map",
			"button: More",
			"a: Edit details",
			"a: BM Bahasa Melayu",
			"button: Change display",
		]);
		// Back to the dropdown: Enter opens it on its first page, Escape closes it and gives focus back.
		for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+Tab");
		expect(await focused(page)).toBe("button: More");
		await page.keyboard.press("Enter");
		const menu = page.getByRole("menu", { name: "More" });
		await expect(menu).toBeVisible();
		await expect(
			page.getByRole("menuitem", { name: "EPF", exact: true }),
		).toBeFocused();
		// Down goes page by page, from the foot of one column to the top of the next: by where they sit
		// on screen, a list in columns would stay in the first (#216). No layout, no difference, in the
		// screen tests.
		for (const name of [
			"Your EPF accounts",
			"SOCSO",
			"EIS",
			"PCB",
			"How tax relief works",
			"What is CCRIS?",
		]) {
			await page.keyboard.press("ArrowDown");
			await expect(
				page.getByRole("menuitem", { name, exact: true }).first(),
			).toBeFocused();
		}
		await page.keyboard.press("Escape");
		await expect(menu).toBeHidden();
		await expect(more(page)).toBeFocused();
		// ArrowDown opens it too; typing a name jumps there; Enter follows it.
		await page.keyboard.press("ArrowDown");
		await expect(
			page.getByRole("menuitem", { name: "EPF", exact: true }),
		).toBeFocused();
		await page.keyboard.type("P");
		await expect(page.getByRole("menuitem", { name: "PCB" })).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/pcb$/);
		await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
		await expect(more(page)).toHaveAccessibleDescription(
			"This page is in this list",
		);
	});

	// The menu button pattern (WAI-ARIA APG, #121): Tab and Shift+Tab leave the open list,
	// closing it, and move on from its trigger as if it had been closed.
	for (const [key, to] of [
		["Tab", "a: Edit details"],
		["Shift+Tab", "a: Your map"],
	] as const)
		test(`${key} in the open dropdown closes it and moves on from the trigger`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 1280, height: 800 });
			await seed(page);
			await page.goto("/map");
			await more(page).focus();
			await page.keyboard.press("Enter");
			const menu = page.getByRole("menu", { name: "More" });
			await expect(
				page.getByRole("menuitem", { name: "EPF", exact: true }),
			).toBeFocused();
			await page.keyboard.press("ArrowDown");
			await expect(
				page.getByRole("menuitem", { name: "Your EPF accounts" }).first(),
			).toBeFocused();
			await page.keyboard.press(key);
			await expect(menu).toBeHidden();
			await expect(more(page)).toHaveAttribute("aria-expanded", "false");
			expect(await focused(page)).toBe(to);
			// And it stays there once the list has gone.
			await page.waitForTimeout(500);
			expect(await focused(page)).toBe(to);
			await expect(page).toHaveURL(/\/map$/);
		});

	// The list is non-modal (#164), so the page behind it stays usable while it's open (never inert),
	// and a click anywhere outside it closes it and gives focus back to the button.
	test("a click on the page closes the open dropdown and gives focus back to it", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/map");
		const isInert = () =>
			page.locator("main").evaluate((main) => main.closest("[inert]") !== null);
		await more(page).focus();
		await page.keyboard.press("Enter");
		const menu = page.getByRole("menu", { name: "More" });
		await expect(
			page.getByRole("menuitem", { name: "EPF", exact: true }),
		).toBeFocused();
		await ready(page);
		// Under the list, which covers the h1 as it's as wide as the header row (#217).
		const box = await menu.boundingBox();
		if (!box) throw new Error("no menu");
		const y = 760;
		expect(box.y + box.height).toBeLessThan(y);
		expect(await isInert()).toBe(false);
		await page.mouse.click(box.x + 4, y);
		await expect(menu).toBeHidden();
		await expect(more(page)).toBeFocused();
		await expect(page).toHaveURL(/\/map$/);
	});
});

// One journey over both menus; the timings, a click and touch are in SiteNav.test.tsx and
// site-nav.spec.ts.
test("with a mouse: resting on Tools opens it, a card keeps it open, More opens from it and back, leaving closes it, and focus never moves (#166, #324)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/ms/about");
	await ready(page);
	const { NAV } = pageWords(page);
	const centre = async (l: Locator) => {
		const b = await l.boundingBox();
		if (!b) throw new Error("not shown");
		return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
	};
	const before = await focused(page);
	const t = await centre(tools(page));
	const m = await centre(more(page));
	await page.mouse.move(t.x, t.y);
	const toolsMenu = page.getByRole("menu", { name: NAV.tools });
	const moreMenu = page.getByRole("menu", { name: NAV.more });
	await expect(toolsMenu).toBeVisible();
	// Down onto a card: still open once the 300ms a list waits before it closes have passed.
	const list = await toolsMenu.boundingBox();
	if (!list) throw new Error("no menu");
	await page.mouse.move(t.x, list.y + list.height / 2, { steps: 6 });
	await page.waitForTimeout(450);
	await expect(toolsMenu).toBeVisible();
	// Back up and across to More: it opens, and Tools closes.
	await page.mouse.move(t.x, t.y, { steps: 4 });
	await page.mouse.move(m.x, m.y, { steps: 4 });
	await expect(moreMenu).toBeVisible();
	await expect(toolsMenu).toBeHidden();
	// Back to Tools, then away below it, where More's taller list may still be fading out: Tools
	// closes, and More doesn't open again under the mouse (#321).
	const { height } = (await moreMenu.boundingBox()) ?? { height: 0 };
	expect(height).toBeGreaterThan(list.height + 60);
	await page.mouse.move(t.x, t.y, { steps: 2 });
	await expect(tools(page)).toHaveAttribute("aria-expanded", "true");
	await page.mouse.move(t.x, list.y + list.height + 60);
	await expect(toolsMenu).toBeHidden();
	await expect(moreMenu).toBeHidden();
	expect(await focused(page)).toBe(before);
});

test.describe("Edit details off Salary", () => {
	test("the not-found page's Edit details loads Salary as a whole page, with the form focused", async ({
		page,
	}) => {
		await seed(page);
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/ms/no-such-page");
		await page.evaluate(() => {
			(window as unknown as { loadMark: boolean }).loadMark = true;
		});
		await header(page)
			.getByRole("link", { name: pageWords(page).NAV.edit })
			.click();
		await expect(salaryField(page, "/ms/salary")).toBeFocused();
		await expect(page).toHaveURL(/\/ms\/salary$/);
		expect(
			await page.evaluate(
				() => (window as unknown as { loadMark?: boolean }).loadMark,
			),
		).toBeUndefined();
	});

	// #edit is read once, then replaced, so Back and reload don't ask for the form again (#121).
	test("Back returns to the page before with its heading focused, and a reload of Salary keeps the form closed", async ({
		page,
	}) => {
		await seed(page);
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/about");
		await page.goto("/epf");
		await header(page).getByRole("link", { name: "Edit details" }).click();
		await expect(salaryField(page)).toBeFocused();
		await expect(page).toHaveURL(/\/salary$/);
		await page.goBack();
		await expect(page).toHaveURL(/\/epf$/);
		await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
		await expect(salaryField(page)).toHaveCount(0);
		// One entry for Salary, not two: Back again leaves /epf for /about.
		await page.goForward();
		await expect(page).toHaveURL(/\/salary$/);
		await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
		await page.goBack();
		await page.goBack();
		await expect(page).toHaveURL(/\/about$/);
		// Below lg a return visit's form starts closed: neither Forward nor a reload reopens it.
		await page.setViewportSize({ width: 375, height: 740 });
		await page.goForward();
		await page.goForward();
		await expect(page).toHaveURL(/\/salary$/);
		await page.reload();
		await expect(
			page.getByRole("heading", { name: "Take-home a month", level: 2 }),
		).toBeVisible();
		await expect(salaryField(page)).toHaveCount(0);
	});
});

// Its choices are in SiteHeader.test.tsx, and that they last a reload in a11y.spec.ts.
test("Change display's panel is inside the window, each choice on one row", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/epf");
	await header(page).getByRole("button", { name: "Change display" }).click();
	const panel = page.getByRole("dialog", { name: "Display" });
	await expect(panel).toBeVisible();
	const box = await panel.boundingBox();
	expect(box && box.x + box.width).toBeLessThanOrEqual(1280);
	const groups = await panel.getByRole("radiogroup").all();
	expect(groups).toHaveLength(2);
	for (const group of groups) {
		const labels = await group.locator("label").all();
		expect(labels).toHaveLength(3);
		const ys = await Promise.all(
			labels.map(async (l) => (await l.boundingBox())?.y),
		);
		expect(new Set(ys).size).toBe(1);
	}
});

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

test.describe("axe at 1280px", () => {
	// Tools' panel is a11y.spec.ts's. Here Salary, whose header has its own end;
	// a Malay page ticked in More; and an English one.
	for (const path of ["/salary", "/ms/epf", "/about"])
		test(`${path}: nothing, in light and dark, with More and Change display open`, async ({
			browser,
		}) => {
			for (const theme of ["light", "dark"] as const) {
				// axe is injected as a script, which the policy blocks: this context bypasses it.
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.addInitScript(
					([key, value, theme]) => {
						localStorage.setItem(key, value);
						localStorage.setItem("petawang-theme", theme);
					},
					[SALARY_KEY, savedRecord(), theme],
				);
				await page.setViewportSize({ width: 1280, height: 800 });
				await page.goto(path);
				await page.addScriptTag({ content: AXE });
				const atRest = () =>
					page.waitForFunction(() =>
						document.getAnimations().every((a) => a.playState !== "running"),
					);
				await atRest();
				expect(await axeViolations(page), `${theme} closed`).toEqual([]);
				await more(page).click();
				await page.getByRole("menu").waitFor();
				await page.mouse.move(0, 0);
				await atRest();
				expect(await axeViolations(page), `${theme} dropdown`).toEqual([]);
				await page.keyboard.press("Escape");
				await expect(page.getByRole("menu")).toHaveCount(0);
				const { DISPLAY } = pageWords(page);
				await header(page)
					.getByRole("button", { name: DISPLAY.button })
					.click();
				await page.getByRole("dialog", { name: DISPLAY.title }).waitFor();
				await atRest();
				expect(await axeViolations(page), `${theme} display`).toEqual([]);
				await context.close();
			}
		});
});

// The Savings and investments section (#308) makes More four columns: at the narrowest laptop
// width and the widest, in both languages and at 200% text where the header is still one row, the
// four sit side by side in reading order, inside the window, with no item cut short, and their first
// pages start on one line though a Malay heading wraps.
test.describe("More's four sections (#308)", () => {
	for (const [path, width, textSize] of [
		["/savings-and-investments", 1160, 100],
		["/ms/savings-and-investments", 1160, 100],
		["/epf", 2560, 100],
		["/ms/epf", 2560, 200],
	] as const)
		test(`${path} at ${width}px, ${textSize}% text: four columns side by side, their pages from one line, nothing cut`, async ({
			page,
		}) => {
			await seed(page);
			if (textSize !== 100) await setTextSize(page, textSize);
			await page.setViewportSize({ width, height: 900 });
			await page.goto(path);
			const { NAV } = pageWords(page);
			await more(page).focus();
			await page.keyboard.press("Enter");
			const menu = page.getByRole("menu", { name: NAV.more });
			await expect(menu).toBeVisible();
			await page.waitForFunction(() =>
				document.getAnimations().every((a) => a.playState !== "running"),
			);
			const names = [
				NAV.guidesDeductions,
				NAV.guidesLoans,
				NAV.guidesSavings,
				NAV.petawang,
			];
			const boxes = [];
			for (const name of names) {
				const box = await menu.getByRole("group", { name }).boundingBox();
				if (!box) throw new Error(`${name} not shown`);
				boxes.push(box);
			}
			for (const [i, box] of boxes.entries()) {
				expect(Math.abs(box.y - boxes[0].y), names[i]).toBeLessThanOrEqual(1);
				expect(box.x, names[i]).toBeGreaterThanOrEqual(0);
				expect(box.x + box.width, names[i]).toBeLessThanOrEqual(width);
				if (i > 0)
					expect(box.x, names[i]).toBeGreaterThanOrEqual(
						boxes[i - 1].x + boxes[i - 1].width,
					);
			}
			const tops = await menu
				.getByRole("group")
				.evaluateAll((groups) =>
					groups.map(
						(group) =>
							group.querySelector("[role=menuitem]")?.getBoundingClientRect()
								.top ?? Number.NaN,
					),
				);
			expect(tops).toHaveLength(4);
			for (const top of tops)
				expect(Math.abs(top - tops[0]), tops.join(", ")).toBeLessThanOrEqual(1);
			// No item's name or line cut short, and nothing scrolls sideways. A visually hidden
			// "(this page)" is clipped on purpose, so it's left out.
			const cut = await menu.evaluate((list) =>
				[...list.querySelectorAll<HTMLElement>("[role=menuitem] *")]
					.filter((el) => {
						const style = getComputedStyle(el);
						const hidden =
							style.clipPath === "inset(50%)" ||
							(style.clip !== "auto" && style.clip !== "") ||
							el.getBoundingClientRect().width <= 1;
						return !hidden && el.scrollWidth > el.clientWidth + 1;
					})
					.map((el) => el.textContent),
			);
			expect(cut).toEqual([]);
			expect(await sideways(page)).toBe(0);
		});
});

test("Tools' panel spans the header row as More's does, its cards in one row inside the window (#324)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1160, height: 800 });
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/ms/map");
	const { NAV } = pageWords(page);
	const box = async (name: string) => {
		const menu = page.getByRole("menu", { name });
		await expect(menu).toBeVisible();
		await expect
			.poll(() =>
				page.evaluate(() =>
					document.getAnimations().some((a) => a.playState === "running"),
				),
			)
			.toBe(false);
		const b = await page
			.locator("header [data-trigger=MenuTrigger]")
			.boundingBox();
		if (!b) throw new Error(`no ${name} panel`);
		return b;
	};
	await more(page).click();
	const morePanel = await box(NAV.more);
	await page.keyboard.press("Escape");
	await tools(page).click();
	const toolsPanel = await box(NAV.tools);
	// The same left edge and width, whichever button opened it.
	expect(Math.abs(toolsPanel.x - morePanel.x)).toBeLessThanOrEqual(1);
	expect(Math.abs(toolsPanel.width - morePanel.width)).toBeLessThanOrEqual(1);
	// Both as wide as the row's content, inside its padding.
	const row = await page.evaluate(() => {
		const el = document.querySelector("header > div") as HTMLElement;
		const { x, width } = el.getBoundingClientRect();
		const style = getComputedStyle(el);
		const start = Number.parseFloat(style.paddingLeft);
		return {
			x: x + start,
			width: width - start - Number.parseFloat(style.paddingRight),
		};
	});
	expect(Math.abs(toolsPanel.x - row.x)).toBeLessThanOrEqual(1);
	expect(Math.abs(toolsPanel.width - row.width)).toBeLessThanOrEqual(1);
	const card = page.getByRole("menuitem", { name: NAV.commitments });
	const c = await card.boundingBox();
	if (!c) throw new Error("no card");
	expect(c.x).toBeGreaterThanOrEqual(toolsPanel.x);
	expect(c.x + c.width).toBeLessThanOrEqual(toolsPanel.x + toolsPanel.width);
	// A quarter of the row, less its gaps: room for three more cards beside it.
	expect(c.width).toBeLessThan(toolsPanel.width / 4);
	expect(c.width).toBeGreaterThan(toolsPanel.width / 4 - 40);
	const tops = await page
		.getByRole("menuitem")
		.evaluateAll((cards) => cards.map((c) => c.getBoundingClientRect().top));
	expect(tops).toHaveLength(4);
	expect(new Set(tops.map(Math.round)).size).toBe(1);
	// No card's words cut short or past it. Words for screen readers only are clipped on purpose.
	const cut = await page
		.getByRole("menuitem")
		.evaluateAll((cards) =>
			cards.flatMap((card) =>
				[...card.querySelectorAll<HTMLElement>("*:not(.sr-only)")]
					.filter(
						(el) =>
							el.scrollWidth > el.clientWidth + 1 ||
							el.getBoundingClientRect().right >
								card.getBoundingClientRect().right + 0.5,
					)
					.map((el) => el.textContent),
			),
		);
	expect(cut).toEqual([]);
	expect(await sideways(page)).toBe(0);
});

// "Your EPF accounts" links a section of /epf. Following it from More focuses the section's
// h2, where the page has scrolled to, not the h1 far above it, and the next Tab goes on from there
// rather than back to the top (#321): from another page, and from /epf itself.
for (const from of ["/check-a-firm", "/epf"])
	test(`More: Enter on Your EPF accounts from ${from} focuses the section's heading (#321)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto(from);
		const { NAV } = pageWords(page);
		await more(page).focus();
		await page.keyboard.press("Enter");
		const menu = page.getByRole("menu", { name: NAV.more });
		await menu
			.getByRole("menuitem", { name: NAV["epf-accounts"] })
			.first()
			.focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/epf#your-epf-accounts$/);
		const heading = page.locator("#your-epf-accounts");
		await expect(heading).toBeFocused();
		await expect(heading).toHaveText(NAV["epf-accounts"]);
		await expect(heading).toBeInViewport();
		await page.keyboard.press("Tab");
		expect(
			await page.evaluate(() => {
				const h = document.getElementById("your-epf-accounts") as HTMLElement;
				const now = document.activeElement as Element;
				return Boolean(
					h.compareDocumentPosition(now) & Node.DOCUMENT_POSITION_FOLLOWING,
				);
			}),
		).toBe(true);
		expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
	});
