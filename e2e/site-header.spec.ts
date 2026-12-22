// The header on laptop and wider (#121, #119 E): the site's navigation with the page shown marked,
// Edit details (Add details until details are saved) on every page, the language link and Change
// display, on one row from `lg` (72.5rem) up; below it, and with 200% text until 2320px, the phone
// header (#122, site-menu.spec.ts). In a build with the Malay pages (playwright.config.ts); a build
// without them has no language link (src/site/LanguageSwitch.off.test.tsx).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { TOOL_PAGES } from "../src/site/site-pages";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { forbidOffsite, SALARY_KEY, setTextSize, sideways } from "./page";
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

type MainPage = "salary" | "map";
/** A page under Tools (#324). */
type ToolPage = "commitments" | "tax-relief" | "what-you-own" | "simulator";
type SubPage = "epf" | "socso" | "eis" | "pcb";
/** A page under More (#166): an article's own page marks Articles too. */
type MorePage =
	| "articles"
	| "about"
	| "ccris"
	| "interest"
	| "reliefs"
	| "savings-and-investments"
	| "check-a-firm";
/** Every page, English and Malay, and what its navigation marks, by the page's key. */
const PAGES: {
	path: string;
	current: MainPage | null;
	tool?: ToolPage;
	sub?: SubPage;
	more?: MorePage;
	/** The page is in `more`'s section, not that page: an article, under Articles (#167). */
	section?: true;
}[] = [
	{ path: "/salary", current: "salary" },
	// Under Tools (#324), at its old address.
	{ path: "/commitments", current: null, tool: "commitments" },
	// Tax relief (#326), the second card.
	{ path: "/tax-relief", current: null, tool: "tax-relief" },
	// What you own (#307), the third card.
	{ path: "/what-you-own", current: null, tool: "what-you-own" },
	// The Simulator (#317), the fourth and last card.
	{ path: "/simulator", current: null, tool: "simulator" },
	{ path: "/map", current: "map" },
	{ path: "/epf", current: null, sub: "epf" },
	{ path: "/socso", current: null, sub: "socso" },
	{ path: "/eis", current: null, sub: "eis" },
	{ path: "/pcb", current: null, sub: "pcb" },
	// How tax relief works (#334), in More's Deductions section after PCB, by its title.
	{ path: "/reliefs", current: null, more: "reliefs" },
	{ path: "/articles", current: null, more: "articles" },
	{
		path: "/articles/belanjawan-2027",
		current: null,
		more: "articles",
		section: true,
	},
	{ path: "/about", current: null, more: "about" },
	// What is CCRIS? (#224), in More's Loans and credit section.
	{ path: "/ccris", current: null, more: "ccris" },
	// How loan interest works (#225), after it.
	{ path: "/interest", current: null, more: "interest" },
	// Kinds of savings and investments (#308), in More's Savings and investments section.
	{
		path: "/savings-and-investments",
		current: null,
		more: "savings-and-investments",
	},
	// How to check a firm or scheme (#321), after it.
	{ path: "/check-a-firm", current: null, more: "check-a-firm" },
	{ path: "/no-such-page", current: null },
	{ path: "/ms/salary", current: "salary" },
	{ path: "/ms/commitments", current: null, tool: "commitments" },
	{ path: "/ms/tax-relief", current: null, tool: "tax-relief" },
	{ path: "/ms/what-you-own", current: null, tool: "what-you-own" },
	{ path: "/ms/simulator", current: null, tool: "simulator" },
	{ path: "/ms/map", current: "map" },
	{ path: "/ms/epf", current: null, sub: "epf" },
	{ path: "/ms/reliefs", current: null, more: "reliefs" },
	{ path: "/ms/articles", current: null, more: "articles" },
	{
		path: "/ms/articles/belanjawan-2027",
		current: null,
		more: "articles",
		section: true,
	},
	{ path: "/ms/about", current: null, more: "about" },
	{ path: "/ms/ccris", current: null, more: "ccris" },
	{ path: "/ms/interest", current: null, more: "interest" },
	{
		path: "/ms/savings-and-investments",
		current: null,
		more: "savings-and-investments",
	},
	{ path: "/ms/check-a-firm", current: null, more: "check-a-firm" },
	{ path: "/ms/no-such-page", current: null },
];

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
	for (const { path } of PAGES)
		test(`${path}: nav, Edit details, language and Change display, 1160px to 2560px`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			await seed(page);
			for (const width of [1160, 1280, 1366, 1440, 1920, 2560]) {
				await page.setViewportSize({ width, height: 800 });
				await page.goto(path);
				await header(page).waitFor();
				await ready(page);
				await expectOneRow(page, path, `${width}px`);
			}
			expect(offsite).toEqual([]);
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

test.describe("below lg, and with 200% text", () => {
	for (const path of ["/salary", "/epf", "/ms/map", "/no-such-page"])
		test(`${path}: the phone header at 1159px (#122)`, async ({ page }) => {
			await seed(page);
			await page.setViewportSize({ width: 1159, height: 800 });
			await page.goto(path);
			const { NAV, DISPLAY } = pageWords(page);
			await expect(
				page.getByRole("navigation", { name: NAV.name }),
			).toHaveCount(0);
			await expect(nav(page)).toBeHidden();
			// Edit details (Salary's own button there, a link elsewhere) and Menu; the language link
			// and Change display are in the drawer.
			await expect(
				header(page).getByRole(/\/salary$/.test(path) ? "button" : "link", {
					name: NAV.edit,
				}),
			).toBeVisible();
			await expect(
				header(page).getByRole("button", { name: "Menu", exact: true }),
			).toBeVisible();
			await expect(
				header(page).getByRole("button", { name: DISPLAY.button }),
			).toBeHidden();
			await expect(header(page).locator("a[hreflang]")).toBeHidden();
		});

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

test.describe("the page shown is marked", () => {
	for (const { path, current, tool, sub, more: under, section } of PAGES)
		test(`${path}: ${current ?? tool ?? sub ?? under ?? "nothing"}, to the eye and for screen readers`, async ({
			page,
		}) => {
			await seed(page);
			await page.setViewportSize({ width: 1280, height: 800 });
			await page.goto(path);
			const { NAV, FOOTER } = pageWords(page);
			const marked = nav(page).locator("[aria-current]");
			if (current) {
				await expect(marked).toHaveCount(1);
				await expect(marked).toHaveAttribute("aria-current", "page");
				await expect(marked).toHaveText(NAV[current]);
				// Underlined, and in the colour of action; the others aren't.
				await expect(marked).toHaveCSS("text-decoration-line", "underline");
				const other = nav(page).getByRole("link").filter({
					hasNotText: NAV[current],
				});
				for (const link of await other.all())
					await expect(link).toHaveCSS("text-decoration-line", "none");
				expect(
					await marked.evaluate((a) => getComputedStyle(a).color),
				).not.toBe(
					await other.first().evaluate((a) => getComputedStyle(a).color),
				);
			} else await expect(marked).toHaveCount(0);
			// Tools (#324): a tool's page marks it, and ticks the tool's card.
			if (tool) {
				await expect(tools(page)).toHaveCSS(
					"text-decoration-line",
					"underline",
				);
				await expect(tools(page)).toHaveAccessibleDescription(NAV.hasThisPage);
				await tools(page).click();
				await expect(
					page.getByRole("menuitem", {
						name: `${NAV[tool]} ${NAV.thisPage}`,
					}),
				).toBeVisible();
				await expect(page.locator("[role=menuitem][data-current]")).toHaveCount(
					1,
				);
				await page.keyboard.press("Escape");
				await expect(page.getByRole("menu")).toBeHidden();
			} else {
				await expect(tools(page)).toHaveCSS("text-decoration-line", "none");
				await expect(tools(page)).not.toHaveAttribute("aria-describedby");
			}
			// More (#166, #217): a deduction page on its own page, Articles on the list, About on
			// About, and on an article Articles as this page's section, never "(this page)" (#167,
			// PM166-1).
			const moreTrigger = more(page);
			if (sub || under) {
				await expect(moreTrigger).toHaveCSS(
					"text-decoration-line",
					"underline",
				);
				await expect(moreTrigger).toHaveAccessibleDescription(
					section ? NAV.hasThisSection : NAV.hasThisPage,
				);
				await moreTrigger.click();
				await expect(
					page.getByRole("menuitem", {
						name: sub
							? `${FOOTER.links[sub]} ${NAV.thisPage}`
							: `${under && NAV[under]} ${section ? NAV.thisSection : NAV.thisPage}`,
					}),
				).toBeVisible();
				await expect(page.locator("[role=menuitem][data-current]")).toHaveCount(
					1,
				);
			} else {
				await expect(moreTrigger).toHaveCSS("text-decoration-line", "none");
				await expect(moreTrigger).not.toHaveAttribute("aria-describedby");
			}
		});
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
		// Back to the dropdown: Enter opens it on its first page, the arrows move, Escape closes it
		// and gives focus back.
		for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+Tab");
		expect(await focused(page)).toBe("button: More");
		await page.keyboard.press("Enter");
		const menu = page.getByRole("menu", { name: "More" });
		await expect(menu).toBeVisible();
		await expect(
			page.getByRole("menuitem", { name: "EPF", exact: true }),
		).toBeFocused();
		// Your EPF accounts (#321), a section of EPF's page, comes right after it.
		await page.keyboard.press("ArrowDown");
		await expect(
			page.getByRole("menuitem", { name: "Your EPF accounts" }).first(),
		).toBeFocused();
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

	test("More, on a Malay page: Enter on EPF, Up on About, Escape back, Enter follows (#166, #217)", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/ms/map");
		const { NAV } = pageWords(page);
		await more(page).focus();
		// Focus alone opens nothing.
		await expect(more(page)).toHaveAttribute("aria-expanded", "false");
		await page.keyboard.press("Enter");
		const menu = page.getByRole("menu", { name: NAV.more });
		await expect(menu).toBeVisible();
		await expect(
			menu.getByRole("menuitem", { name: "KWSP", exact: true }),
		).toBeFocused();
		// Its four sections, each a group named by its heading (#217, #224, #308).
		await expect(menu.getByRole("group")).toHaveCount(4);
		for (const name of [
			NAV.guidesDeductions,
			NAV.guidesLoans,
			NAV.guidesSavings,
			NAV.petawang,
		])
			await expect(menu.getByRole("group", { name })).toBeVisible();
		await expect(
			menu.getByRole("menuitem", { name: NAV.ccris }),
		).toHaveAccessibleDescription(NAV.lines.ccris);
		await expect(
			menu.getByRole("menuitem", { name: NAV.interest }),
		).toHaveAccessibleDescription(NAV.lines.interest);
		await expect(
			menu.getByRole("menuitem", { name: NAV["savings-and-investments"] }),
		).toHaveAccessibleDescription(NAV.lines["savings-and-investments"]);
		await expect(
			menu.getByRole("menuitem", { name: NAV.reliefs }),
		).toHaveAccessibleDescription(NAV.lines.reliefs);
		// How to check a firm or scheme, and Your EPF accounts under both groups (#321).
		await expect(
			menu.getByRole("menuitem", { name: NAV["check-a-firm"] }),
		).toHaveAccessibleDescription(NAV.lines["check-a-firm"]);
		const accounts = menu.getByRole("menuitem", { name: NAV["epf-accounts"] });
		await expect(accounts).toHaveCount(2);
		for (const item of await accounts.all()) {
			await expect(item).toHaveAccessibleDescription(NAV.lines["epf-accounts"]);
			await expect(item).toHaveAttribute("href", "/ms/epf#your-epf-accounts");
		}
		// Each with its line, as its description.
		await expect(
			menu.getByRole("menuitem", { name: NAV.articles }),
		).toHaveAccessibleDescription(NAV.lines.articles);
		await expect(
			menu.getByRole("menuitem", { name: NAV.about }),
		).toHaveAccessibleDescription(NAV.lines.about);
		await page.keyboard.press("Escape");
		await expect(menu).toBeHidden();
		await expect(more(page)).toBeFocused();
		await page.keyboard.press("ArrowUp");
		await expect(menu.getByRole("menuitem", { name: NAV.about })).toBeFocused();
		await page.keyboard.press("ArrowUp");
		await expect(
			menu.getByRole("menuitem", { name: NAV.articles }),
		).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/ms\/articles$/);
		await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("Artikel");
		await expect(more(page)).toHaveAccessibleDescription(NAV.hasThisPage);
	});

	// The menu button pattern (WAI-ARIA APG; QA121-1): Tab and Shift+Tab leave the open list,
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

	// RE121-1, then #164: the list is non-modal, so the page behind it stays usable while it's open
	// (never inert), and a click anywhere outside it closes it and gives focus back to the trigger.
	const isInert = (page: Page) =>
		page.locator("main").evaluate((el) => el.closest("[inert]") !== null);
	const outside: [string, (page: Page) => Promise<{ x: number; y: number }>][] =
		[
			// Blank page to the right of the h1, clear of the list, which spans the header's content.
			[
				"blank space",
				async (page) => {
					const b = await page.getByRole("heading", { level: 1 }).boundingBox();
					if (!b) throw new Error("no h1");
					return { x: 1260, y: b.y + b.height / 2 };
				},
			],
			// The page under the list: the list covers the h1 now that it's as wide as the header row
			// (#217), so the first line of text below it.
			[
				"the page below the list",
				async (page) => {
					const b = await page.getByRole("heading", { level: 1 }).boundingBox();
					if (!b) throw new Error("no h1");
					return { x: b.x + 4, y: 700 };
				},
			],
		];
	for (const [where, point] of outside)
		test(`a click on ${where} closes the open dropdown and gives focus back to it`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 1280, height: 800 });
			await page.goto("/map");
			const at = await point(page);
			await more(page).focus();
			await page.keyboard.press("Enter");
			const menu = page.getByRole("menu", { name: "More" });
			await expect(
				page.getByRole("menuitem", { name: "EPF", exact: true }),
			).toBeFocused();
			// Not on the list itself.
			const box = await menu.boundingBox();
			if (!box) throw new Error("no menu");
			expect(
				at.x >= box.x &&
					at.x <= box.x + box.width &&
					at.y >= box.y &&
					at.y <= box.y + box.height,
			).toBe(false);
			expect(await isInert(page)).toBe(false);
			await page.mouse.click(at.x, at.y);
			await expect(menu).toBeHidden();
			await expect(more(page)).toBeFocused();
			await expect(more(page)).toHaveAttribute("aria-expanded", "false");
			expect(await isInert(page)).toBe(false);
			await expect(page).toHaveURL(/\/map$/);
		});

	test("while the dropdown is open the page stays usable, and Escape and typing still work", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/map");
		expect(await isInert(page)).toBe(false);
		await more(page).click();
		const menu = page.getByRole("menu", { name: "More" });
		await expect(menu).toBeVisible();
		// Non-modal (#164): nothing is inert or hidden from screen readers.
		expect(await isInert(page)).toBe(false);
		await expect(page.getByRole("main")).toBeVisible();
		await page.keyboard.type("so");
		await expect(page.getByRole("menuitem", { name: "SOCSO" })).toBeFocused();
		await page.keyboard.press("Escape");
		await expect(menu).toBeHidden();
		await expect(more(page)).toBeFocused();
		expect(await isInert(page)).toBe(false);
	});

	test("on a Malay page, the dropdown's pages are the Malay ones", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/ms/about");
		await more(page).focus();
		// Up opens it on its last page, About, and goes back through Articles, the Savings and
		// investments group's Your EPF accounts and How to check a firm or scheme (#321) and its
		// first guide (#308), and the Loans and credit guides (#224, #225), to the deductions.
		await page.keyboard.press("ArrowUp");
		await page.keyboard.press("ArrowUp");
		await page.keyboard.press("ArrowUp");
		await expect(
			page.getByRole("menuitem", { name: "Akaun KWSP anda" }).last(),
		).toBeFocused();
		await page.keyboard.press("ArrowUp");
		await expect(
			page.getByRole("menuitem", { name: "Cara menyemak syarikat atau skim" }),
		).toBeFocused();
		await page.keyboard.press("ArrowUp");
		await expect(
			page.getByRole("menuitem", { name: "Jenis simpanan dan pelaburan" }),
		).toBeFocused();
		await page.keyboard.press("ArrowUp");
		await expect(
			page.getByRole("menuitem", { name: "Cara faedah pinjaman dikira" }),
		).toBeFocused();
		await page.keyboard.press("ArrowUp");
		await expect(
			page.getByRole("menuitem", { name: "Apa itu CCRIS?" }),
		).toBeFocused();
		// How tax relief works (#334), the last of the deductions.
		await page.keyboard.press("ArrowUp");
		await expect(
			page.getByRole("menuitem", { name: "Memahami pelepasan cukai" }),
		).toBeFocused();
		await page.keyboard.press("ArrowUp");
		await expect(page.getByRole("menuitem", { name: "PCB" })).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/ms\/pcb$/);
	});
});

// The dropdown with a mouse (#164); every case in detail is in site-nav.spec.ts, on the showcase.
test.describe("with a mouse", () => {
	for (const [path, label, headings] of [
		[
			"/epf",
			"More",
			[
				"Guides: Deductions",
				"Guides: Loans and credit",
				"Guides: Savings and investments",
			],
		],
		[
			"/ms/epf",
			"Lagi",
			[
				"Panduan: Potongan",
				"Panduan: Pinjaman dan kredit",
				"Panduan: Simpanan dan pelaburan",
			],
		],
	] as const)
		test(`${path}: "${label}" at 1160px, one row; the drawer heads its Guides as More's sections (#224)`, async ({
			page,
		}) => {
			await seed(page);
			await page.setViewportSize({ width: 1160, height: 800 });
			await page.goto(path);
			await expect(more(page)).toHaveText(label);
			await expectOneRow(page, path, `1160px, ${label}`);
			// Below lg, the drawer heads the same pages with More's section names.
			await page.setViewportSize({ width: 1159, height: 800 });
			await header(page)
				.getByRole("button", { name: pageWords(page).NAV.menu })
				.click();
			for (const name of headings)
				await expect(
					page.getByRole("dialog").getByRole("heading", { name }),
				).toBeVisible();
		});

	// In Malay, "Panduan: Simpanan dan pelaburan" wraps at both widths; its column's first page
	// still starts on the others' line.
	for (const path of ["/epf", "/ms/epf"])
		test(`${path}: More's columns start their first pages on one line at 1160px and 1280px (PM308-5)`, async ({
			page,
		}) => {
			await seed(page);
			for (const width of [1160, 1280]) {
				await page.setViewportSize({ width, height: 800 });
				await page.goto(path);
				await more(page).click();
				const menu = page.getByRole("menu", {
					name: pageWords(page).NAV.more,
				});
				await expect(menu).toBeVisible();
				const groups = menu.getByRole("group");
				await expect(groups).toHaveCount(4);
				// Each heading's hidden copies of the other titles stay out of its section's name.
				for (const group of await groups.all())
					await expect(group).toHaveAccessibleName(
						exactly(await group.locator("header").innerText()),
					);
				// All in one frame, as the list may still be sliding in.
				const tops = await groups.evaluateAll((all) =>
					all.map(
						(group) =>
							group.querySelector('[role="menuitem"]')?.getBoundingClientRect()
								.top ?? Number.NaN,
					),
				);
				const [first = 0] = tops;
				for (const top of tops)
					expect(
						Math.abs(top - first),
						`${path} ${width}px: ${tops.join(", ")}`,
					).toBeLessThanOrEqual(1);
				await page.keyboard.press("Escape");
				await expect(menu).toBeHidden();
			}
		});

	test("resting on the dropdown opens it without moving focus; leaving or Escape closes it", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/map");
		const trigger = more(page);
		const box = await trigger.boundingBox();
		if (!box) throw new Error("no dropdown");
		const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
		const before = await focused(page);
		const start = Date.now();
		await page.mouse.move(at.x, at.y);
		await expect(trigger).toHaveAttribute("aria-expanded", "true");
		expect(Date.now() - start).toBeGreaterThanOrEqual(100);
		const menu = page.getByRole("menu", { name: "More" });
		await expect(menu).toBeVisible();
		// Onto a page in the list, diagonally: still open, and focus hasn't moved.
		const socso = await menu
			.getByRole("menuitem", { name: "SOCSO" })
			.boundingBox();
		if (!socso) throw new Error("no SOCSO");
		await page.mouse.move(socso.x + socso.width - 8, socso.y + 8, {
			steps: 6,
		});
		await page.waitForTimeout(450);
		await expect(menu).toBeVisible();
		expect(await focused(page)).toBe(before);
		// Away: closed after 300ms.
		const left = Date.now();
		await page.mouse.move(1260, 600);
		await expect(menu).toBeHidden();
		expect(Date.now() - left).toBeGreaterThanOrEqual(300);
		// Again, then Escape with the mouse still on the button.
		await page.mouse.move(at.x, at.y);
		await expect(menu).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(menu).toBeHidden();
		await expect(trigger).toHaveAttribute("aria-expanded", "false");
		expect(await focused(page)).toBe(before);
	});

	test("with Less motion the dropdown only fades, with no slide", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/map");
		// Every frame from the press on: no offset, while the opacity still rises.
		const frames = page.evaluate(async () => {
			const seen: { y: number; opacity: number }[] = [];
			for (let i = 0; i < 400 && seen.length < 30; i++) {
				const panel = document.querySelector<HTMLElement>(
					'header [data-trigger="MenuTrigger"]',
				);
				if (panel) {
					const style = getComputedStyle(panel);
					const y = Number.parseFloat(style.translate.split(" ")[1] ?? "0");
					seen.push({
						y: Number.isNaN(y) ? 0 : y,
						opacity: Number(style.opacity),
					});
				}
				await new Promise(requestAnimationFrame);
			}
			return seen;
		});
		await more(page).focus();
		await page.keyboard.press("Enter");
		const seen = await frames;
		expect(seen).toHaveLength(30);
		expect(seen.every((f) => f.y === 0)).toBe(true);
		expect(seen.some((f) => f.opacity > 0 && f.opacity < 1)).toBe(true);
	});
});

test.describe("Edit details off Salary", () => {
	for (const [from, to] of [
		["/epf", "/salary"],
		["/map", "/salary"],
		["/about", "/salary"],
		["/ms/pcb", "/ms/salary"],
		["/ms/map", "/ms/salary"],
	] as const)
		test(`${from}: lands on ${to} with the form open and focus in it`, async ({
			page,
		}) => {
			await seed(page);
			await page.setViewportSize({ width: 1280, height: 800 });
			await page.goto(from);
			const edit = header(page).getByRole("link", {
				name: pageWords(page).NAV.edit,
			});
			await edit.focus();
			await page.keyboard.press("Enter");
			// #edit opens the form, then goes from the address in place (CR121-2).
			await expect(salaryField(page, to)).toBeFocused();
			await expect(page).toHaveURL(new RegExp(`${to}$`));
			await expect(salaryField(page, to)).toBeInViewport();
			// It stays: the heading focus that follows a navigation (#44) leaves it.
			await page.waitForTimeout(300);
			await expect(salaryField(page, to)).toBeFocused();
		});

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

	test("a direct visit to /salary#edit below lg, on a return visit: the form open and focused", async ({
		page,
	}) => {
		await seed(page);
		await page.setViewportSize({ width: 375, height: 740 });
		await page.goto("/salary#edit");
		await expect(salaryField(page)).toBeFocused();
		await expect(page).toHaveURL(/\/salary$/);
	});

	// CR121-2: #edit is read once, then replaced, so Back and reload don't ask for the form again.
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

// Atif's choice (#121): off Salary the link is always there. It reads Add details until
// complete details are saved on this device, then Edit details; both go to Salary's form.
test.describe("Add details, then Edit details", () => {
	for (const path of ["/map", "/epf", "/ms/about", "/no-such-page"])
		test(`${path}: Add details with nothing saved, and still one row`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 1160, height: 800 });
			await page.goto(path);
			await expectOneRow(page, path, "1160px, nothing saved");
			await page.setViewportSize({ width: 1280, height: 800 });
			await page.goto(path);
			await expect(nav(page)).toBeVisible();
			const prefix = path.startsWith("/ms") ? "/ms" : "";
			const { NAV } = pageWords(page);
			await expect(
				header(page).getByRole("link", { name: NAV.add }),
			).toHaveAttribute("href", `${prefix}/salary#edit`);
			await expect(
				header(page).getByRole("link", { name: NAV.edit }),
			).toHaveCount(0);
			expect(await sideways(page)).toBe(0);
			await expectOneRow(page, path, "with nothing saved");
		});

	test("Add details goes to Salary's form; saved, Edit details on the next page, in-app", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/map");
		await expect(
			header(page).getByRole("link", { name: "Edit details" }),
		).toHaveCount(0);
		await header(page).getByRole("link", { name: "Add details" }).click();
		await expect(page).toHaveURL(/\/salary$/);
		await expect(salaryField(page)).toBeFocused();
		await salaryField(page).fill("5000");
		await page.getByRole("textbox", { name: "Age" }).fill("30");
		await expect(
			page.getByRole("heading", { name: "Take-home a month", level: 2 }),
		).toBeVisible();
		await expect
			.poll(() => page.evaluate((k) => localStorage.getItem(k), SALARY_KEY))
			.toContain("500000");
		await page.evaluate(() => {
			(window as unknown as { loadMark: boolean }).loadMark = true;
		});
		await nav(page).getByRole("link", { name: "Your map" }).click();
		await expect(page).toHaveURL(/\/map$/);
		await expect(
			header(page).getByRole("link", { name: "Edit details" }),
		).toBeVisible();
		await expect(
			header(page).getByRole("link", { name: "Add details" }),
		).toHaveCount(0);
		expect(
			await page.evaluate(
				() => (window as unknown as { loadMark?: boolean }).loadMark,
			),
		).toBe(true);
		await expectOneRow(page, "/map", "after saving");
	});
});

test.describe("Change display on laptop and wider", () => {
	test("its panel holds the compact choices, inside the window", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/epf");
		await header(page).getByRole("button", { name: "Change display" }).click();
		const panel = page.getByRole("dialog", { name: "Display" });
		for (const name of ["Device", "Light", "Dark", "Less", "Full"])
			await expect(panel.getByRole("radio", { name }).first()).toBeAttached();
		const box = await panel.boundingBox();
		expect(box && box.x + box.width).toBeLessThanOrEqual(1280);
		// Each choice on one row.
		for (const group of await panel.getByRole("radiogroup").all()) {
			const labels = await group.locator("label").all();
			const ys = await Promise.all(
				labels.map(async (l) => (await l.boundingBox())?.y),
			);
			expect(new Set(ys).size).toBe(1);
		}
		await panel.getByText("Dark", { exact: true }).click();
		await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	});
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
	for (const path of [
		"/salary",
		"/commitments",
		"/ms/commitments",
		"/tax-relief",
		"/what-you-own",
		"/ms/what-you-own",
		"/simulator",
		"/ms/simulator",
		"/map",
		"/epf",
		"/about",
		"/ms/no-such-page",
	])
		test(`${path}: nothing, in light and dark, with More, Tools and Change display open`, async ({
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
				// Tools' row of cards (#324).
				await tools(page).click();
				await page
					.getByRole("menu", { name: pageWords(page).NAV.tools })
					.waitFor();
				await page.mouse.move(0, 0);
				await atRest();
				expect(await axeViolations(page), `${theme} Tools`).toEqual([]);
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

// The header's More with a mouse (#166, #217), as #164 made the dropdowns: resting opens it, it
// closes 300ms after leaving, Escape closes it, and hover never moves focus. The timings themselves
// are site-nav.spec.ts's, on the showcase.
test.describe("More with a mouse (#166)", () => {
	for (const path of ["/articles", "/ms/about"])
		test(`${path}: opens on a rest, closes on leaving and on Escape`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 1280, height: 800 });
			await page.goto(path);
			const { NAV } = pageWords(page);
			const menu = page.getByRole("menu", { name: NAV.more });
			const at = async (l: Locator) => {
				const b = await l.boundingBox();
				if (!b) throw new Error("not shown");
				return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
			};
			await page.locator("body").focus();
			const before = await focused(page);
			const m = await at(more(page));
			await page.mouse.move(m.x, m.y);
			await expect(menu).toBeVisible();
			await expect(more(page)).toHaveAttribute("aria-expanded", "true");
			expect(await focused(page)).toBe(before);
			// Its pages, the deductions' with How tax relief works (#334), the Loans and credit guides',
			// the Savings and investments guides' (#308, #321), Your EPF accounts under both groups
			// (#321), and Petawang's, the current one ticked.
			await expect(menu.getByRole("menuitem")).toHaveCount(13);
			await expect(page.locator("[role=menuitem][data-current]")).toHaveCount(
				1,
			);
			// Away, beside the list's area (it reaches 16px round the list): it closes. Not below it:
			// the Malay list, with Your EPF accounts under two groups (#321), can run to the foot of an
			// 800px window where CI draws text a little wider.
			const list = await menu.boundingBox();
			if (!list) throw new Error("no menu");
			expect(list.x).toBeGreaterThan(40);
			await page.mouse.move(list.x - 40, list.y + list.height / 2);
			await expect(menu).toBeHidden();
			// Again, then Escape closes a list the mouse opened, with the mouse still on the button.
			await page.mouse.move(m.x, m.y);
			await expect(menu).toBeVisible();
			await page.keyboard.press("Escape");
			await expect(menu).toBeHidden();
			expect(await focused(page)).toBe(before);
		});
});

// The Savings and investments section (#308) makes More four columns: at the narrowest laptop
// width and the widest, in both languages and at 200% text where the header is still one row, the
// four sit side by side in reading order, inside the window, with no item cut short, and the arrow
// keys reach the new page after the Loans and credit guides.
test.describe("More's four sections (#308)", () => {
	for (const [path, width, textSize] of [
		["/savings-and-investments", 1160, 100],
		["/ms/savings-and-investments", 1160, 100],
		["/epf", 2560, 100],
		["/ms/epf", 2560, 200],
	] as const)
		test(`${path} at ${width}px, ${textSize}% text: four columns side by side, nothing cut`, async ({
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
			// The new page comes after the Loans and credit guides, by the keys.
			const item = menu.getByRole("menuitem", {
				name: new RegExp(`^${NAV["savings-and-investments"]}`),
			});
			await expect(item).toHaveAttribute(
				"href",
				path.startsWith("/ms/")
					? "/ms/savings-and-investments"
					: "/savings-and-investments",
			);
			const interest = menu.getByRole("menuitem", {
				name: new RegExp(`^${NAV.interest}`),
			});
			await interest.focus();
			await page.keyboard.press("ArrowDown");
			await expect(item).toBeFocused();
		});
});

// Tools (#324, decision #289): Salary, Tools, Your map, More; Tools opens the same full-width panel
// as More, with the tools as one row of cards, and works as More does (hover, click, keyboard,
// Escape, less motion). Commitments is its first card, at its old address.
test.describe("Tools (#324)", () => {
	// Tax relief (#326) and its guide, How tax relief works (#334), as well (#335): a tool's page
	// marks Tools, and the guide is under More.
	for (const path of [
		"/salary",
		"/ms/salary",
		"/commitments",
		"/ms/commitments",
		"/tax-relief",
		"/ms/tax-relief",
		"/reliefs",
		"/ms/reliefs",
		// With More's fourth section (#308) on its own page.
		"/savings-and-investments",
		"/ms/savings-and-investments",
		// And its second page (#321).
		"/check-a-firm",
		"/ms/check-a-firm",
	])
		test(`${path}: reads Salary, Tools, Your map, More in the page's language, one row at laptop widths`, async ({
			page,
		}) => {
			await seed(page);
			for (const width of [1160, 1280, 1366, 1440]) {
				await page.setViewportSize({ width, height: 800 });
				await page.goto(path);
				const { NAV } = pageWords(page);
				await expect(
					nav(page).locator(":scope > ul > li > :is(a, button)"),
				).toHaveText([NAV.salary, NAV.tools, NAV.map, NAV.more]);
				expect(NAV.tools).toBe(path.startsWith("/ms") ? "Alatan" : "Tools");
				// No top-level link to a tool: their one way in is Tools (and the drawer's group).
				for (const name of [NAV.commitments, NAV["tax-relief"]])
					await expect(nav(page).getByRole("link", { name })).toHaveCount(0);
				await expectOneRow(page, path, `${width}px with Tools`);
			}
		});

	test("the panel spans the header row as More's does, its cards in one row inside the window", async ({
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
		const card = page.getByRole("menuitem", { name: NAV.commitments });
		await expect(card).toHaveAccessibleDescription(NAV.lines.commitments);
		const c = await card.boundingBox();
		if (!c) throw new Error("no card");
		expect(c.x).toBeGreaterThanOrEqual(toolsPanel.x);
		expect(c.x + c.width).toBeLessThanOrEqual(toolsPanel.x + toolsPanel.width);
		// A quarter of the row, less its gaps: room for three more cards beside it.
		expect(c.width).toBeLessThan(toolsPanel.width / 4);
		expect(c.width).toBeGreaterThan(toolsPanel.width / 4 - 40);
		expect(await sideways(page)).toBe(0);
	});

	test("with the keyboard: Enter opens it on Commitments, Escape back, Enter follows, then Tools is marked", async ({
		page,
	}) => {
		await seed(page);
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/salary");
		await tools(page).focus();
		// Focus alone opens nothing.
		await expect(tools(page)).toHaveAttribute("aria-expanded", "false");
		await page.keyboard.press("Enter");
		const menu = page.getByRole("menu", { name: "Tools" });
		await expect(menu).toBeVisible();
		const card = menu.getByRole("menuitem", { name: "Commitments" });
		await expect(card).toBeFocused();
		// Down and Right move along the row and wrap round, back to it after one press per card
		// (CR324-2: however many tools there are).
		for (const key of ["ArrowDown", "ArrowRight"]) {
			for (let i = 0; i < TOOL_PAGES.length; i++)
				await page.keyboard.press(key);
			await expect(card).toBeFocused();
		}
		// Right to Tax relief's card beside it (#326), Left back, and Left again wraps to the last.
		const taxRelief = menu.getByRole("menuitem", { name: "Tax relief" });
		await page.keyboard.press("ArrowRight");
		await expect(taxRelief).toBeFocused();
		await page.keyboard.press("ArrowLeft");
		await expect(card).toBeFocused();
		await page.keyboard.press("ArrowLeft");
		await expect(menu.getByRole("menuitem").last()).toBeFocused();
		await page.keyboard.press("ArrowRight");
		await expect(card).toBeFocused();
		await page.keyboard.press("Escape");
		await expect(menu).toBeHidden();
		await expect(tools(page)).toBeFocused();
		// Tab in the open list closes it and moves on from Tools, to Your map (the menu button pattern).
		// Up opens it on the last card.
		await page.keyboard.press("ArrowUp");
		await expect(menu.getByRole("menuitem").last()).toBeFocused();
		await page.keyboard.press("Tab");
		await expect(menu).toBeHidden();
		expect(await focused(page)).toBe("a: Your map");
		await page.keyboard.press("Shift+Tab");
		expect(await focused(page)).toBe("button: Tools");
		await page.keyboard.press("Enter");
		await expect(card).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/commitments$/);
		await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
		await expect(tools(page)).toHaveAccessibleDescription(
			"This page is in this list",
		);
	});

	test("with a mouse: resting opens it without moving focus, More opens at once from it, leaving closes", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/ms/about");
		const { NAV } = pageWords(page);
		const centre = async (l: Locator) => {
			const b = await l.boundingBox();
			if (!b) throw new Error("not shown");
			return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
		};
		await page.locator("body").focus();
		const before = await focused(page);
		const t = await centre(tools(page));
		const start = Date.now();
		await page.mouse.move(t.x, t.y);
		const toolsMenu = page.getByRole("menu", { name: NAV.tools });
		await expect(toolsMenu).toBeVisible();
		expect(Date.now() - start).toBeGreaterThanOrEqual(100);
		expect(await focused(page)).toBe(before);
		// Down onto the card: still open, and focus hasn't moved.
		const card = await centre(
			toolsMenu.getByRole("menuitem", { name: NAV.commitments }),
		);
		await page.mouse.move(card.x, card.y, { steps: 6 });
		await page.waitForTimeout(450);
		await expect(toolsMenu).toBeVisible();
		expect(await focused(page)).toBe(before);
		// Back up and across to More: it opens at once, and Tools closes.
		const m = await centre(more(page));
		await page.mouse.move(t.x, t.y, { steps: 4 });
		await page.mouse.move(m.x, m.y, { steps: 4 });
		await expect(page.getByRole("menu", { name: NAV.more })).toBeVisible();
		await expect(toolsMenu).toBeHidden();
		await expect(tools(page)).toHaveAttribute("aria-expanded", "false");
		// Back to Tools, then away: closed after 300ms.
		await page.mouse.move(t.x, t.y, { steps: 2 });
		await expect(toolsMenu).toBeVisible();
		const left = Date.now();
		await page.mouse.move(t.x, 760);
		await expect(toolsMenu).toBeHidden();
		expect(Date.now() - left).toBeGreaterThanOrEqual(300);
		// Again, then Escape with the mouse on the button.
		await page.mouse.move(t.x, t.y);
		await expect(toolsMenu).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(toolsMenu).toBeHidden();
		expect(await focused(page)).toBe(before);
		// A click keeps it open, a second click closes it.
		await page.mouse.click(t.x, t.y);
		await expect(toolsMenu).toBeVisible();
		await page.waitForTimeout(450);
		await expect(toolsMenu).toBeVisible();
		await page.mouse.click(t.x, t.y);
		await expect(toolsMenu).toBeHidden();
	});

	for (const motion of ["no-preference", "reduce"] as const)
		test(`opens with a fade${motion === "reduce" ? " only, with Less motion" : " and an 8px slide down"}, as More does`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 1280, height: 800 });
			await page.emulateMedia({ reducedMotion: motion });
			await page.goto("/map");
			const frames = page.evaluate(async () => {
				const seen: { y: number; opacity: number }[] = [];
				for (let i = 0; i < 400 && seen.length < 30; i++) {
					const panel = document.querySelector<HTMLElement>(
						'header [data-trigger="MenuTrigger"]',
					);
					if (panel) {
						const style = getComputedStyle(panel);
						const y = Number.parseFloat(style.translate.split(" ")[1] ?? "0");
						seen.push({
							y: Number.isNaN(y) ? 0 : y,
							opacity: Number(style.opacity),
						});
					}
					await new Promise(requestAnimationFrame);
				}
				return seen;
			});
			await tools(page).focus();
			await page.keyboard.press("Enter");
			const seen = await frames;
			expect(seen).toHaveLength(30);
			expect(seen.some((f) => f.opacity > 0 && f.opacity < 1)).toBe(true);
			if (motion === "reduce") expect(seen.every((f) => f.y === 0)).toBe(true);
			else {
				expect(seen.some((f) => f.y < 0 && f.y >= -8)).toBe(true);
				expect(seen.every((f) => f.y <= 0 && f.y >= -8)).toBe(true);
			}
		});
});

// "Your EPF accounts" (#321) links a section of /epf. Following it from More focuses the section's
// h2, where the page has scrolled to, not the h1 far above it, and the next Tab goes on from there
// rather than back to the top (QA321-1, CR321-14): from another page, and from /epf itself.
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
