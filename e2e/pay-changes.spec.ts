// Pay changes in a real browser (#578, #579), in both languages: large text on narrow phones, the
// table's two forms, axe in light and dark, and a change kept through a reload.

import type { Page } from "@playwright/test";
import { axeViolations } from "./axe";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import {
	clippedIn,
	fixClock,
	runsPast,
	SALARY_KEY,
	seedOnce,
	setTextSize,
	sideways,
	THEME_KEY,
} from "./page";
import { atRest } from "./settle";

const WORDS = {
	"/pay-changes": {
		add: "Add a change",
		later: /My salary will change/,
		edit: /^Edit/,
		remove: "Remove this salary",
		reset: "Reset your changes",
		rows: ["Pay", "PCB", /^Into EPF/],
	},
	"/ms/pay-changes": {
		add: "Tambah perubahan",
		later: /akan berubah/,
		edit: /^Edit/,
		remove: "Buang gaji ini",
		reset: "Kosongkan perubahan",
		rows: ["Gaji", "PCB", /^Masuk ke KWSP/],
	},
} as const;
const PATHS = ["/pay-changes", "/ms/pay-changes"] as const;

const job = { moved: false, keeps: [], extra: null };
/** Three changes with long figures: RM100,000.00 a month now. */
async function seed(page: Page, pay = 10_000_000) {
	await seedOnce(page, SALARY_KEY, savedRecord({ salary: pay }));
	await seedOnce(
		page,
		"petawang-pay-changes",
		JSON.stringify({
			version: 1,
			year: 2026,
			pay,
			changes: [
				{ type: "earlier", id: 1, pay: pay * 0.8, until: 2, ...job },
				{ type: "earlier", id: 2, pay: 0, until: 4, ...job },
				{ type: "later", id: 3, pay: pay * 1.2, from: 9, ...job },
			],
		}),
	);
}
const table = (page: Page) => page.locator("main table");
const display = (page: Page) =>
	table(page).evaluate((el) => getComputedStyle(el).display);

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: the list, both months, the sheets and the reset stay in view, in both languages`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seed(page);
		const wide: string[] = [];
		for (const path of PATHS) {
			const W = WORDS[path];
			await page.goto(path);
			await table(page).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} ${at}: sideways by ${by}px`);
				// The figure card's contour lines are drawn past its edge, which clips them.
				for (const el of await runsPast(page, "main *:not(svg *)", "main"))
					wide.push(`${path} ${at}: ${el}`);
				for (const el of await runsPast(page))
					wide.push(`${path} ${at}: ${el}`);
				for (const el of await clippedIn(page))
					wide.push(`${path} ${at}: clipped ${el}`);
			};
			await check("page");
			for (const name of W.rows) {
				await page.getByRole("button", { name, exact: true }).click();
				await check(`${name} open`);
			}
			await page.getByRole("button", { name: W.add }).click();
			await atRest(page);
			await check("what changed");
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.later })
				.click();
			await atRest(page);
			await page.keyboard.type("999999.99");
			await check("form");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.getByRole("button", { name: W.edit }).first().click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.remove })
				.click();
			await atRest(page);
			await check("remove");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.getByRole("button", { name: W.reset }).click();
			await check("reset");
		}
		expect(wide).toEqual([]);
	});

test("the two months are a table on a phone, and stack at 320px with 200% text", async ({
	page,
}) => {
	await fixClock(page);
	await seed(page, 600_000);
	await page.setViewportSize({ width: 360, height: 800 });
	await page.goto("/ms/pay-changes");
	await table(page).waitFor();
	expect(await display(page)).toBe("table");
	// All of it in view: it would scroll inside its own box, which the page's width doesn't show.
	expect(
		await table(page).evaluate((el) => {
			const box = el.parentElement as HTMLElement;
			return box.scrollWidth - box.clientWidth;
		}),
	).toBe(0);
	await page.setViewportSize({ width: 320, height: 844 });
	await setTextSize(page, 200);
	expect(await display(page)).toBe("block");
});

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark, a row and a form open`, async ({
		browser,
	}) => {
		const W = WORDS[path];
		for (const theme of ["light", "dark"] as const) {
			// axe is injected as a script, which the policy blocks: this context bypasses it.
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await fixClock(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seed(page, 600_000);
			await page.goto(path);
			await page.getByRole("button", { name: "PCB", exact: true }).click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} page`).toEqual([]);
			await page.getByRole("button", { name: W.add }).click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.later })
				.click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} form`).toEqual([]);
			await context.close();
		}
	});

test("a change is kept through a reload, and Salary keeps today's salary @safari", async ({
	page,
}) => {
	await fixClock(page);
	await seedOnce(page, SALARY_KEY, savedRecord({ salary: 600_000 }));
	await page.goto("/pay-changes");
	await page.getByRole("button", { name: "Add a change" }).click();
	const sheet = page.getByRole("dialog");
	await sheet.getByRole("button", { name: /My salary was different/ }).click();
	await sheet.getByRole("textbox").fill("5000");
	await sheet
		.getByRole("button", { name: /Last month at that salary/ })
		.click();
	await page.getByRole("option", { name: /^June/ }).click();
	await sheet.getByRole("button", { name: "Add", exact: true }).click();
	await expect(sheet).toHaveCount(0);
	await page.reload();
	await expect(page.locator("main")).toContainText("Your take-home in July");
	await expect(
		page.getByRole("table", { name: "June and July, side by side" }),
	).toBeVisible();
	await page.goto("/salary");
	await expect(page.locator("main")).toContainText(/6,000\.00/);
});
