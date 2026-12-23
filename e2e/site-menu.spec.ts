// The header below lg (#122, #119 E): the wordmark, Edit details and an icon-only Menu button that
// opens a drawer from the right with the pages, the language link and the display choices. In a
// build with the Malay pages (playwright.config.ts); a build without them has no language entry
// (src/site/LanguageSwitch.off.test.tsx).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { forbidOffsite, pick, SALARY_KEY, setTextSize, sideways } from "./page";
import { ready } from "./settle";
import { exactly, siteWords } from "./words";

/** Saved details, once per test, so Salary shows a breakdown and Edit details shows elsewhere. */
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

const header = (page: Page) => page.locator("header");
const menuButton = (page: Page) =>
	header(page).getByRole("button", { name: "Menu", exact: true });
const drawer = (page: Page) => page.getByRole("dialog", { name: "Menu" });
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

/** Every page in both languages. */
const PATHS = [
	"/salary",
	"/commitments",
	"/tax-relief",
	"/what-you-own",
	"/simulator",
	"/map",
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
	"/no-such-page",
	"/ms/salary",
	"/ms/commitments",
	"/ms/tax-relief",
	"/ms/what-you-own",
	"/ms/simulator",
	"/ms/map",
	"/ms/epf",
	"/ms/socso",
	"/ms/eis",
	"/ms/pcb",
	"/ms/reliefs",
	"/ms/ccris",
	"/ms/interest",
	"/ms/savings-and-investments",
	"/ms/check-a-firm",
	"/ms/about",
	"/ms/no-such-page",
];

/**
 * The phone header is one row from here, the width of a common small phone, with either label at
 * 100% text. Measured here, it has 13px to spare at 360px with "Add details" and 15px with "Edit
 * details" (it's one row from 347px and 345px); in Malay, 24px with "Isi butiran" and 11px with
 * "Edit butiran" (from 336px and 349px; #110), so a runner that renders text a little wider still
 * passes. Narrower, the link and Menu may wrap under the wordmark: where exactly depends on how
 * the machine renders text, so the test doesn't pin it.
 */
const ONE_ROW_FROM = 360;

/** Records every element that takes focus, from before the app loads, as a short tag. */
const recordFocus = (page: Page) =>
	page.addInitScript(() => {
		const log: string[] = [];
		(window as unknown as { focusLog: string[] }).focusLog = log;
		document.addEventListener(
			"focusin",
			(e) => {
				const el = e.target as HTMLElement;
				log.push(
					el.tagName === "H1"
						? "h1"
						: (el.getAttribute("aria-label") ??
								el.textContent?.trim().slice(0, 20) ??
								el.tagName),
				);
			},
			true,
		);
	});
const focusLog = (page: Page) =>
	page.evaluate(() => (window as unknown as { focusLog: string[] }).focusLog);
const clearFocusLog = (page: Page) =>
	page.evaluate(() => {
		(window as unknown as { focusLog: string[] }).focusLog.length = 0;
	});
/**
 * Waits until the drawer has taken focus twice. React Aria focuses a dialog again half a second after
 * it opens, for VoiceOver on iOS, and on a slow machine that second focus landed in the log just
 * after it was cleared (seen on #511).
 */
const drawerFocusSettled = async (page: Page) => {
	const tag = await drawer(page).evaluate((el) =>
		el.textContent?.trim().slice(0, 20),
	);
	await expect
		.poll(async () => (await focusLog(page)).filter((t) => t === tag).length)
		.toBe(2);
};

/** Waits until no animation runs (the drawer's slide and fade). */
const atRest = (page: Page) =>
	page.waitForFunction(() =>
		document.getAnimations().every((a) => a.playState !== "running"),
	);

/**
 * Every page has the one header, which differs only on Salary, by language and by saved details.
 * So each kind is measured at every width, and the other pages at the widths where it's tightest.
 */
const HEADER_KINDS = ["/salary", "/about", "/ms/salary", "/ms/about"];
const TIGHT_WIDTHS = [320, ONE_ROW_FROM, 1159];
const EVERY_WIDTH = Array.from({ length: 1159 - 320 + 1 }, (_, i) => 320 + i);

test.describe("the phone header: one row from 360px", () => {
	// From 320 to 1159px, with and without saved details: the header shows only the
	// wordmark, Edit details or Add details when there is one, and Menu, nothing scrolls sideways,
	// and from `ONE_ROW_FROM` they're centred on one row. Narrower, they may wrap.
	for (const path of PATHS) {
		const everyWidth = HEADER_KINDS.includes(path);
		const widths = everyWidth ? EVERY_WIDTH : TIGHT_WIDTHS;
		test(`${path}: ${everyWidth ? "every width from 320 to 1159px" : `${widths.join(", ")}px`}, with and without saved details`, async ({
			page,
		}) => {
			if (everyWidth) test.setTimeout(180_000);
			const problems: string[] = [];
			for (const saved of [true, false]) {
				await page.evaluate(() => localStorage.clear()).catch(() => {});
				if (saved) {
					await page.goto("/about");
					await page.evaluate(
						([key, value]) => localStorage.setItem(key, value),
						[SALARY_KEY, savedRecord()],
					);
				}
				await page.setViewportSize({ width: 1159, height: 800 });
				await page.goto(path);
				await menuButton(page).waitFor();
				// Measured in the fallback font, the row wrapped at 360 to 366px on CI.
				await ready(page);
				const { NAV } = siteWords(path);
				const hasEdit =
					(await header(page)
						.getByText(saved ? NAV.edit : NAV.add)
						.count()) > 0;
				// Salary with a breakdown has Edit details; every other page has Edit details with saved
				// details and Add details without (#121).
				const isSalary = /\/salary$/.test(path);
				expect(hasEdit, `${path} saved=${saved}`).toBe(saved || !isSalary);
				for (const width of widths) {
					await page.setViewportSize({ width, height: 800 });
					const seen = await page.evaluate(() => {
						const row = document.querySelector("header > div") as Element;
						// The wordmark (the row's first child, a link), then each shown link and button.
						const items = [
							...new Set([
								row.firstElementChild as Element,
								...row.querySelectorAll("a, button"),
							]),
						].filter((e) => e.getBoundingClientRect().width > 1);
						const middles = items.map((e) => {
							const b = e.getBoundingClientRect();
							return b.y + b.height / 2;
						});
						const s = document.scrollingElement as HTMLElement;
						return {
							count: items.length,
							spread: Math.max(...middles) - Math.min(...middles),
							sideways: s.scrollWidth - s.clientWidth,
						};
					});
					const expected = hasEdit ? 3 : 2;
					if (seen.count !== expected || seen.sideways !== 0)
						problems.push(`${saved} ${width}px: ${JSON.stringify(seen)}`);
					else if (seen.spread > 1 && width >= ONE_ROW_FROM)
						problems.push(`${saved} ${width}px wraps`);
				}
			}
			expect(problems).toEqual([]);
		});
	}

	test("Salary with no breakdown has no Edit details: one row at 320px", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto("/salary");
		await expect(menuButton(page)).toBeVisible();
		await expect(header(page).getByText("Edit details")).toHaveCount(0);
	});

	test("the separate language link and Change display aren't in the phone header", async ({
		page,
	}) => {
		await seed(page);
		for (const path of ["/salary", "/epf", "/ms/map", "/no-such-page"]) {
			await page.setViewportSize({ width: 1159, height: 800 });
			await page.goto(path);
			await menuButton(page).waitFor();
			const { NAV, DISPLAY } = siteWords(path);
			await expect(header(page).locator("a[hreflang]")).toBeHidden();
			await expect(
				header(page).getByRole("button", { name: DISPLAY.button }),
			).toBeHidden();
			// Only Edit details and Menu are buttons or links after the wordmark, for the tab order too.
			const names = await header(page)
				.locator("a, button")
				.evaluateAll((els) =>
					els
						.filter((e) => e.getClientRects().length > 0)
						.map((e) => e.getAttribute("aria-label") ?? e.textContent?.trim()),
				);
			expect(names.slice(1), path).toEqual([NAV.edit, NAV.menu]);
			// As tall on Salary as elsewhere: its own Edit details is 44px, as the link is (PM122-3).
			expect((await header(page).boundingBox())?.height, path).toBe(69);
		}
	});

	test("Menu is icon only, 44px, named from the wording; gone from 1160px", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 375, height: 700 });
		await page.goto("/epf");
		await expect(menuButton(page)).toHaveAccessibleName("Menu");
		await expect(menuButton(page)).toHaveText("");
		const box = await menuButton(page).boundingBox();
		expect(box?.width).toBeGreaterThanOrEqual(44);
		expect(box?.height).toBeGreaterThanOrEqual(44);
		await page.setViewportSize({ width: 1160, height: 800 });
		await expect(menuButton(page)).toBeHidden();
	});
});

test.describe("200% text", () => {
	for (const width of [320, 375, 768])
		for (const path of ["/salary", "/epf", "/ms/about"])
			test(`${path} at ${width}px: the header fits, and the drawer's choices fit inside it`, async ({
				page,
			}) => {
				const { NAV, DISPLAY } = siteWords(path);
				await seed(page);
				await page.emulateMedia({ reducedMotion: "reduce" });
				await setTextSize(page, 200);
				await page.setViewportSize({ width, height: 800 });
				await page.goto(path);
				await expect(menuButton(page)).toBeInViewport({ ratio: 1 });
				// Room for its focus ring (2px, 2px off the button) inside the window (PM122-5).
				const menu = await menuButton(page).boundingBox();
				expect(menu && width - (menu.x + menu.width)).toBeGreaterThanOrEqual(4);
				await expect(
					header(page)
						.locator("a, button")
						.filter({ hasText: exactly(NAV.edit) }),
				).toBeInViewport({ ratio: 1 });
				expect(await sideways(page)).toBe(0);
				await menuButton(page).click();
				await expect(drawer(page)).toBeVisible();
				await atRest(page);
				const body = drawer(page).locator(":scope > div").last();
				const fits = await body.evaluate((b) => b.scrollWidth <= b.clientWidth);
				expect(fits).toBe(true);
				for (const name of [
					DISPLAY.short.themes.dark,
					DISPLAY.short.motions.full,
					"PCB",
					// The Tools group's heading and its tile's name (#324).
					NAV.tools,
					NAV.commitments,
				]) {
					const target = drawer(page).getByText(name, { exact: true });
					await target.scrollIntoViewIfNeeded();
					const b = await target.boundingBox();
					expect(b && b.x >= 0 && b.x + b.width <= width, name).toBe(true);
				}
			});
});

// QA122-1: React Aria's radio input is positioned absolutely; with the drawer's scrolling body
// unpositioned, Tab could focus a choice below the window without scrolling to it.
test.describe("Tab scrolls the drawer to what it focuses (QA122-1)", () => {
	for (const [width, height] of [
		[375, 667],
		[320, 568],
	])
		test(`${width}x${height}: the focused Motion choice is inside the window`, async ({
			page,
		}) => {
			await seed(page);
			await page.emulateMedia({ reducedMotion: "reduce" });
			await page.setViewportSize({ width, height });
			await page.goto("/epf");
			await menuButton(page).click();
			await expect(drawer(page)).toBeVisible();
			await atRest(page);
			const motion = drawer(page).getByRole("radiogroup", { name: "Motion" });
			let reached = false;
			// Past every link in the drawer: 18 with How to check a firm or scheme and Your EPF
			// accounts twice (#321), then the language link and Appearance.
			for (let i = 0; i < 30 && !reached; i++) {
				await page.keyboard.press("Tab");
				reached = await motion.evaluate((g) =>
					g.contains(document.activeElement),
				);
			}
			expect(reached).toBe(true);
			// Read where it is, with no scrolling but the browser's own.
			const box = await page.evaluate(() => {
				const input = document.activeElement as HTMLElement;
				const label = input.closest("label") ?? input;
				const r = label.getBoundingClientRect();
				return { top: r.top, bottom: r.bottom };
			});
			expect(box.top).toBeGreaterThanOrEqual(0);
			expect(box.bottom).toBeLessThanOrEqual(height);
		});
});

// QA122-2: the drawer's Menu button is hidden from lg, so the drawer closes on widening to it.
test("the drawer closes when the window widens to 1160px, and stays closed on narrowing", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1100, height: 800 });
	await page.goto("/epf");
	await menuButton(page).click();
	await expect(drawer(page)).toBeVisible();
	await page.setViewportSize({ width: 1200, height: 800 });
	await expect(drawer(page)).toHaveCount(0);
	await page.setViewportSize({ width: 1100, height: 800 });
	await expect(menuButton(page)).toBeVisible();
	await expect(drawer(page)).toHaveCount(0);
	// And Change display, the other way.
	await page.setViewportSize({ width: 1200, height: 800 });
	await header(page).getByRole("button", { name: "Change display" }).click();
	await expect(page.getByRole("dialog", { name: "Display" })).toBeVisible();
	await page.setViewportSize({ width: 1100, height: 800 });
	await expect(page.getByRole("dialog", { name: "Display" })).toHaveCount(0);
});

test.describe("the drawer", () => {
	test("opens from the right with the pages, the deduction pages, the language link and the choices", async ({
		page,
	}) => {
		await seed(page);
		await page.setViewportSize({ width: 375, height: 760 });
		await page.goto("/epf");
		await menuButton(page).click();
		await expect(drawer(page)).toBeVisible();
		const nav = drawer(page).getByRole("navigation", { name: "Pages" });
		await expect(nav.getByRole("link")).toHaveText([
			/^Salary/,
			/^Your map/,
			// The Tools group (#324), Commitments' tile with its line, then Tax relief's (#326).
			"CommitmentsLoans and other monthly payments against your take-home",
			"Tax reliefYour tax reliefs against each limit, and a possible refund",
			// What you own (#307), the third.
			"What you ownSavings, investments and things you own, against what you owe",
			// The Simulator (#317), the fourth and last.
			"SimulatorTry a retirement age and your own figures",
			"EPF",
			// Your EPF accounts (#321), a section of EPF's page, right after it.
			"Your EPF accounts",
			"SOCSO",
			"EIS",
			"PCB",
			// How tax relief works, right after PCB (#334).
			"How tax relief works",
			// The Guides' Loans and credit group (#224, #225).
			"What is CCRIS?",
			"How loan interest works",
			// The Guides' Savings and investments group (#308), with How to check a firm or scheme
			// and Your EPF accounts (#321).
			"Kinds of savings and investments",
			"How to check a firm or scheme",
			"Your EPF accounts",
			// Articles before About, with its line (#166), after the Guides as in More.
			"ArticlesWhat's changing, and how it affects your numbers",
			/^About/,
		]);
		// Tools is a group headed as the laptop header's menu (#324).
		await expect(nav.getByRole("heading", { name: "Tools" })).toBeVisible();
		await expect(
			nav.getByRole("list", { name: "Tools" }).getByRole("link"),
		).toHaveText([
			/^Commitments/,
			/^Tax relief/,
			/^What you own/,
			/^Simulator/,
		]);
		// Each Guides group is a list named by its heading, More's section names (#224, #308).
		await expect(
			nav.getByRole("list", { name: "Guides: Deductions" }).getByRole("link"),
		).toHaveText([
			"EPF",
			"Your EPF accounts",
			"SOCSO",
			"EIS",
			"PCB",
			"How tax relief works",
		]);
		await expect(
			nav
				.getByRole("list", { name: "Guides: Loans and credit" })
				.getByRole("link"),
		).toHaveText(["What is CCRIS?", "How loan interest works"]);
		await expect(
			nav
				.getByRole("list", { name: "Guides: Savings and investments" })
				.getByRole("link"),
		).toHaveText([
			"Kinds of savings and investments",
			"How to check a firm or scheme",
			"Your EPF accounts",
		]);
		// Articles and About headed "Petawang", as in More (PM324-1).
		await expect(
			nav.getByRole("list", { name: "Petawang" }).getByRole("link"),
		).toHaveText([/^Articles/, /^About/]);
		await expect(nav.getByRole("heading")).toHaveText([
			"Tools",
			"Guides: Deductions",
			"Guides: Loans and credit",
			"Guides: Savings and investments",
			"Petawang",
		]);
		await expect(drawer(page).locator("a[hreflang]")).toHaveText(
			"Bahasa Melayu",
		);
		await expect(
			drawer(page).getByRole("radiogroup", { name: "Appearance" }),
		).toBeVisible();
		await expect(
			drawer(page).getByRole("radiogroup", { name: "Motion" }),
		).toBeVisible();
		// The page shown, and only it, is marked.
		await expect(nav.locator("[aria-current]")).toHaveText(["EPF"]);
		await atRest(page);
		// From the right: the sheet's right edge is the window's.
		const box = await drawer(page).boundingBox();
		expect(box && Math.round(box.x + box.width)).toBe(375);
	});

	for (const how of ["Close", "Escape", "scrim"] as const)
		test(`closes with ${how}, and focus goes back to Menu`, async ({
			page,
		}) => {
			await recordFocus(page);
			await page.setViewportSize({ width: 375, height: 760 });
			await page.goto("/about");
			await menuButton(page).focus();
			await page.keyboard.press("Enter");
			await expect(drawer(page)).toBeVisible();
			await expect(drawer(page)).toBeFocused();
			await atRest(page);
			await drawerFocusSettled(page);
			await clearFocusLog(page);
			if (how === "Close")
				await drawer(page).getByRole("button", { name: "Close" }).click();
			else if (how === "Escape") await page.keyboard.press("Escape");
			// The strip of dimmed page left of the sheet.
			else await page.mouse.click(10, 400);
			await expect(drawer(page)).toBeHidden();
			await expect(menuButton(page)).toBeFocused();
			expect(await focusLog(page)).toEqual(
				how === "Close" ? ["Close", "Menu"] : ["Menu"],
			);
		});

	test("traps focus: Tab and Shift+Tab stay inside, the page behind is inert", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 375, height: 760 });
		await page.goto("/salary");
		await menuButton(page).click();
		await expect(drawer(page)).toBeFocused();
		const inside = () =>
			page.evaluate(() =>
				Boolean(
					document.activeElement?.closest('[role="dialog"]') &&
						document.activeElement !== document.body,
				),
			);
		for (let i = 0; i < 20; i++) {
			await page.keyboard.press("Tab");
			expect(await inside(), `Tab ${i}`).toBe(true);
		}
		for (let i = 0; i < 20; i++) {
			await page.keyboard.press("Shift+Tab");
			expect(await inside(), `Shift+Tab ${i}`).toBe(true);
		}
		const mainHidden = await page
			.locator("main")
			.evaluate(
				(m) =>
					m.closest("[inert]") !== null ||
					m.closest('[aria-hidden="true"]') !== null,
			);
		expect(mainHidden).toBe(true);
	});

	// In-app: closes the drawer, lands on the page and the new page's h1 takes focus (#44). The
	// last two keep the same page component (an education page to another), where the drawer's
	// own focus return could otherwise win.
	for (const [from, link, to] of [
		["/salary", "Your map", "/map"],
		["/map", "Commitments", "/commitments"],
		["/ms/salary", "Komitmen", "/ms/commitments"],
		// Tax relief (#326), the second tool.
		["/commitments", "Tax relief", "/tax-relief"],
		["/ms/map", "Pelepasan cukai", "/ms/tax-relief"],
		// What you own (#307), the third tool.
		["/tax-relief", "What you own", "/what-you-own"],
		["/ms/salary", "Harta anda", "/ms/what-you-own"],
		// The Simulator (#317), the fourth tool.
		["/what-you-own", "Simulator", "/simulator"],
		["/ms/map", "Simulator", "/ms/simulator"],
		["/map", "About", "/about"],
		["/about", "Articles", "/articles"],
		["/ms/articles", "Tentang", "/ms/about"],
		["/about", "EPF", "/epf"],
		["/epf", "SOCSO", "/socso"],
		["/ms/eis", "PCB", "/ms/pcb"],
		["/epf", "What is CCRIS?", "/ccris"],
		["/ms/ccris", "KWSP", "/ms/epf"],
		["/ccris", "How loan interest works", "/interest"],
		["/ms/interest", "Apa itu CCRIS?", "/ms/ccris"],
		// How tax relief works (#334), under Deductions after PCB.
		["/pcb", "How tax relief works", "/reliefs"],
		["/ms/reliefs", "PCB", "/ms/pcb"],
		[
			"/interest",
			"Kinds of savings and investments",
			"/savings-and-investments",
		],
		[
			"/ms/savings-and-investments",
			"Cara faedah pinjaman dikira",
			"/ms/interest",
		],
		// How to check a firm or scheme (#321), after it.
		[
			"/savings-and-investments",
			"How to check a firm or scheme",
			"/check-a-firm",
		],
		[
			"/ms/check-a-firm",
			"Jenis simpanan dan pelaburan",
			"/ms/savings-and-investments",
		],
	] as const)
		test(`${from}: following ${link} closes the drawer and lands on ${to}, its h1 focused`, async ({
			page,
		}) => {
			await recordFocus(page);
			await page.setViewportSize({ width: 375, height: 760 });
			await page.goto(from);
			await page.evaluate(() => {
				(window as unknown as { loadMark: boolean }).loadMark = true;
			});
			await menuButton(page).click();
			await atRest(page);
			await drawerFocusSettled(page);
			await clearFocusLog(page);
			await drawer(page)
				.getByRole("link", { name: new RegExp(`^${link}`) })
				.click();
			await expect(page).toHaveURL(new RegExp(`${to}$`));
			await expect(drawer(page)).toBeHidden();
			await expect(h1(page)).toBeFocused();
			// Give the drawer's focus return its chance, then check nothing took focus after the h1.
			await page.waitForTimeout(400);
			await expect(h1(page)).toBeFocused();
			// The click focuses the link, then the new page its h1, and nothing after (not Menu).
			const log = await focusLog(page);
			expect(log, log.join(" > ")).toHaveLength(2);
			// The log keeps a link's first 20 characters.
			expect(log[0].startsWith(link.slice(0, 20)), log[0]).toBe(true);
			expect(log[1]).toBe("h1");
			// In-app, not a whole page load.
			expect(
				await page.evaluate(
					() => (window as unknown as { loadMark?: boolean }).loadMark,
				),
			).toBe(true);
		});

	test("the page shown's own link closes the drawer and gives focus back to Menu", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 375, height: 760 });
		await page.goto("/map");
		await menuButton(page).click();
		await drawer(page)
			.getByRole("link", { name: /^Your map/ })
			.click();
		await expect(drawer(page)).toBeHidden();
		await expect(page).toHaveURL(/\/map$/);
		await expect(menuButton(page)).toBeFocused();
	});

	test("with the keyboard: Enter on a deduction page follows it and closes the drawer", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 375, height: 760 });
		await page.goto("/salary");
		await menuButton(page).focus();
		await page.keyboard.press("Enter");
		await drawer(page).getByRole("link", { name: "PCB" }).focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/pcb$/);
		await expect(drawer(page)).toBeHidden();
		await expect(h1(page)).toBeFocused();
	});

	test("on the not-found page, its links load a whole page", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 375, height: 760 });
		await page.goto("/ms/no-such-page");
		await page.evaluate(() => {
			(window as unknown as { loadMark: boolean }).loadMark = true;
		});
		await menuButton(page).click();
		await expect(
			drawer(page).locator("[aria-current]"),
			"not-found marks nothing",
		).toHaveCount(0);
		await drawer(page)
			.getByRole("link", { name: new RegExp(`^${siteWords("/ms").NAV.about}`) })
			.click();
		await expect(page).toHaveURL(/\/ms\/about$/);
		await expect(h1(page)).toBeVisible();
		expect(
			await page.evaluate(
				() => (window as unknown as { loadMark?: boolean }).loadMark,
			),
		).toBeUndefined();
	});

	for (const [from, to, lang, name] of [
		["/epf", "/ms/epf", "ms-MY", "Bahasa Melayu"],
		["/ms/map", "/map", "en-MY", "English"],
	] as const)
		test(`${from}: the language link loads ${to} as a whole page and saves the choice`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			await page.setViewportSize({ width: 375, height: 760 });
			await page.goto(from);
			await page.evaluate(() => {
				(window as unknown as { loadMark: boolean }).loadMark = true;
			});
			await menuButton(page).click();
			const link = drawer(page).locator("a[hreflang]");
			await expect(link).toHaveAccessibleName(name);
			await expect(link).toHaveAttribute("href", to);
			await link.click();
			await expect(page).toHaveURL(new RegExp(`${to}$`));
			await expect(page.locator("html")).toHaveAttribute("lang", lang);
			expect(
				await page.evaluate(
					() => (window as unknown as { loadMark?: boolean }).loadMark,
				),
			).toBeUndefined();
			expect(
				await page.evaluate(() => localStorage.getItem("petawang-language")),
			).toBe(to.startsWith("/ms") ? "ms" : "en");
			expect(offsite).toEqual([]);
		});

	test("the choices change in place and last a reload and another page", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 375, height: 760 });
		await page.goto("/about");
		await menuButton(page).click();
		await pick(page, "Dark", "radio");
		await pick(page, "Less", "radio");
		// In place: the drawer stays open while the page changes behind it.
		await expect(drawer(page)).toBeVisible();
		await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
		await expect(page.locator("html")).toHaveAttribute(
			"data-motion",
			"reduced",
		);
		for (const path of ["/about", "/ms/salary"]) {
			await page.goto(path);
			await menuButton(page).waitFor();
			await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
			await expect(page.locator("html")).toHaveAttribute(
				"data-motion",
				"reduced",
			);
			await menuButton(page).click();
			const { short } = siteWords(path).DISPLAY;
			await expect(
				drawer(page).getByRole("radio", { name: short.themes.dark }),
			).toBeChecked();
			await expect(
				drawer(page).getByRole("radio", { name: short.motions.reduced }),
			).toBeChecked();
			await page.keyboard.press("Escape");
		}
	});

	test("with Malay words: the drawer on a Malay page takes its links in Malay addresses", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 375, height: 760 });
		await page.goto("/ms/salary");
		await menuButton(page).click();
		const hrefs = await drawer(page)
			.getByRole("navigation")
			.getByRole("link")
			.evaluateAll((as) => as.map((a) => a.getAttribute("href")));
		expect(hrefs).toEqual([
			"/ms/salary",
			"/ms/map",
			"/ms/commitments",
			"/ms/tax-relief",
			"/ms/what-you-own",
			"/ms/simulator",
			"/ms/epf",
			// Your EPF accounts (#321), under Deductions after EPF and under Savings and investments.
			"/ms/epf#your-epf-accounts",
			"/ms/socso",
			"/ms/eis",
			"/ms/pcb",
			"/ms/reliefs",
			"/ms/ccris",
			"/ms/interest",
			"/ms/savings-and-investments",
			"/ms/check-a-firm",
			"/ms/epf#your-epf-accounts",
			"/ms/articles",
			"/ms/about",
		]);
		// The Tools group, headed "Alatan" (#324).
		await expect(
			drawer(page).getByRole("list", { name: "Alatan" }).getByRole("link"),
		).toHaveText([
			/^Komitmen/,
			/^Pelepasan cukai/,
			/^Harta anda/,
			/^Simulator/,
		]);
		// Artikel and Tentang headed "Petawang", as in Lagi (PM324-1).
		await expect(
			drawer(page).getByRole("list", { name: "Petawang" }).getByRole("link"),
		).toHaveText([/^Artikel/, /^Tentang/]);
		await expect(drawer(page).locator("a[hreflang]")).toHaveAttribute(
			"href",
			"/salary",
		);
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

test.describe("axe at 375px", () => {
	for (const path of [
		"/salary",
		"/commitments",
		"/map",
		"/epf",
		"/articles",
		"/articles/belanjawan-2027",
		"/about",
		"/ccris",
		"/ms/ccris",
		"/interest",
		"/ms/interest",
		"/reliefs",
		"/ms/reliefs",
		"/savings-and-investments",
		"/ms/savings-and-investments",
		"/check-a-firm",
		"/ms/check-a-firm",
		"/ms/no-such-page",
	])
		test(`${path}: nothing, in light and dark, closed and with the drawer open`, async ({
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
				await page.setViewportSize({ width: 375, height: 760 });
				await page.goto(path);
				await page.addScriptTag({ content: AXE });
				await atRest(page);
				expect(await axeViolations(page), `${theme} closed`).toEqual([]);
				await menuButton(page).click();
				await drawer(page).waitFor();
				await page.mouse.move(0, 0);
				await atRest(page);
				expect(await axeViolations(page), `${theme} drawer`).toEqual([]);
				await context.close();
			}
		});
});

// "Your EPF accounts" (#321) from the drawer, on a Malay page: the section's h2 takes focus, not the
// h1 above it (QA321-1, CR321-14).
test("the drawer's Your EPF accounts focuses the section's heading, on a Malay page (#321)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 375, height: 760 });
	await page.goto("/ms/check-a-firm");
	await menuButton(page).click();
	await drawer(page)
		.getByRole("link", { name: "Akaun KWSP anda" })
		.first()
		.press("Enter");
	await expect(page).toHaveURL(/\/ms\/epf#your-epf-accounts$/);
	const heading = page.locator("#your-epf-accounts");
	await expect(heading).toBeFocused();
	await expect(heading).toHaveText("Akaun KWSP anda");
	await expect(heading).toBeInViewport();
	await expect(h1(page)).not.toBeFocused();
});
