// The header below lg (#122) in a real browser, for what only one can check: the wordmark, Edit details
// and Menu on one row from 360px, 200% text, the drawer closing as the window widens, Tab scrolling
// it, and where focus lands after following a link in it.
//
// What the drawer lists, marks and saves, and how it closes, is checked in src/site/SiteMenu.test.tsx
// and Drawer.test.tsx: a new page or tool belongs there (docs/testing.md). Elsewhere: the drawer's
// slide, its focus going round and a list open in it (site-nav.spec.ts), axe with it open on every
// page (a11y.spec.ts), the header from lg (site-header.spec.ts). In a build with the Malay pages
// (playwright.config.ts); a build without them has no language entry (LanguageSwitch.off.test.tsx).

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize, sideways } from "./page";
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
 * Every page has the one header, which differs only on Salary, by language and by saved details: so
 * these, with and without saved details, are every kind.
 */
const HEADER_KINDS = ["/salary", "/about", "/ms/salary", "/ms/about"];
const EVERY_WIDTH = Array.from({ length: 1159 - 320 + 1 }, (_, i) => 320 + i);

test.describe("the phone header: one row from 360px", () => {
	// From 320 to 1159px, with and without saved details: the header shows only the
	// wordmark, Edit details or Add details when there is one, and Menu, nothing scrolls sideways,
	// and from `ONE_ROW_FROM` they're centred on one row. Narrower, they may wrap.
	for (const path of HEADER_KINDS) {
		test(`${path}: every width from 320 to 1159px, with and without saved details`, async ({
			page,
		}) => {
			test.setTimeout(180_000);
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
				for (const width of EVERY_WIDTH) {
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
					// With no Edit or Add details, the wordmark and Menu are one row at every width.
					else if (seen.spread > 1 && (!hasEdit || width >= ONE_ROW_FROM))
						problems.push(`${saved} ${width}px wraps`);
				}
			}
			expect(problems).toEqual([]);
		});
	}

	test("the separate language link and Change display are in the drawer, not the phone header", async ({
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
			// As tall on Salary as elsewhere: its own Edit details is 44px, as the link is.
			expect((await header(page).boundingBox())?.height, path).toBe(69);
			// It's in the drawer instead, a 44px target there too.
			await menuButton(page).click();
			await atRest(page);
			const link = await drawer(page).locator("a[hreflang]").boundingBox();
			expect(link?.height, path).toBeGreaterThanOrEqual(44);
		}
	});
});

test.describe("200% text", () => {
	// 320px is where it's tightest; Salary, an English page and a Malay one.
	const width = 320;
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
			// Room for its focus ring (2px, 2px off the button) inside the window.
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

// React Aria's radio input is positioned absolutely; with the drawer's scrolling body (#122)
// unpositioned, Tab could focus a choice below the window without scrolling to it.
test("Tab scrolls the drawer to the Motion choice it focuses, at 320x568", async ({
	page,
}) => {
	const height = 568;
	await seed(page);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.setViewportSize({ width: 320, height });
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
		reached = await motion.evaluate((g) => g.contains(document.activeElement));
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

// The drawer's Menu button is hidden from lg, so the drawer closes on widening to it (#122).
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
	// Closes the drawer, lands on the page in the app, and the new page's h1 takes focus (#44). The
	// second keeps the same page component (an education page to another), where the drawer's own
	// focus return could otherwise win.
	for (const [from, link, to] of [
		["/salary", "Your map", "/map"],
		["/ms/eis", "PCB", "/ms/pcb"],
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
});

// "Your EPF accounts" (#321) from the drawer, on a Malay page: the section's h2 takes focus, not the
// h1 above it.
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
