// Pay changes in a real browser (#578, #579), in both languages: large text on narrow phones, the
// table's two forms, axe in light and dark, and a change kept through a reload.

import type { Locator, Page } from "@playwright/test";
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
		moved: "I moved to a new employer",
		unpaid: /^Months without pay/,
		firstMonth: /First month/,
		part: /An allowance for part of the year/,
		childcare: /Childcare allowance/,
		bonus: /^Edit bonus, December/,
		tp3: "With and without Form TP3",
		edit: /^Edit/,
		remove: "Remove this salary",
		reset: "Reset your changes",
		changed: "Yes, it changed",
		details: "Check the details",
		rows: ["Pay", "PCB", /^Into EPF/],
	},
	"/ms/pay-changes": {
		add: "Tambah perubahan",
		later: /akan berubah/,
		moved: "Saya berpindah ke majikan baharu",
		unpaid: /^Bulan tanpa gaji/,
		firstMonth: /Bulan pertama/,
		part: /Elaun untuk sebahagian tahun/,
		childcare: /Elaun penjagaan anak/,
		bonus: /^Edit bonus, Disember/,
		tp3: "Dengan dan tanpa Borang TP3",
		edit: /^Edit/,
		remove: "Buang gaji ini",
		reset: "Kosongkan perubahan",
		changed: "Ya, gaji berubah",
		details: "Semak butiran",
		rows: ["Gaji", "PCB", /^Masuk ke KWSP/],
	},
} as const;
const PATHS = ["/pay-changes", "/ms/pay-changes"] as const;
type Path = (typeof PATHS)[number];

const job = { moved: false, keeps: [], extra: null };
/** Three changes with long figures: RM100,000.00 a month now, or `was` when they were added. */
async function seed(
	page: Page,
	pay = 10_000_000,
	{ otherPay = [] as object[], changes = [] as object[], was = pay } = {},
) {
	await seedOnce(page, SALARY_KEY, savedRecord({ salary: pay, otherPay }));
	await seedOnce(
		page,
		"petawang-pay-changes",
		JSON.stringify({
			version: 1,
			year: 2026,
			pay: was,
			changes: [
				{
					type: "earlier",
					id: 1,
					pay: pay * 0.8,
					until: 2,
					...job,
					moved: changes.length > 0,
				},
				{ type: "unpaid", id: 2, from: 3, to: 4 },
				{ type: "later", id: 3, pay: pay * 1.2, from: 9, ...job },
				...changes,
			],
		}),
	);
}
/** The first table: the two months. */
const table = (page: Page) => page.locator("main table").first();
/** Every other kind of change (#580 to #582), with the longest name and amounts. */
const OTHERS = {
	otherPay: [
		{ id: 1, kind: "travel", amount: 9_999_999, epf: false, taxed: false },
		{
			id: 2,
			kind: "allowance",
			amount: 9_999_999,
			epf: true,
			taxed: true,
			name: "W".repeat(40),
		},
	],
	changes: [
		{ type: "start", id: 4, item: 1, kind: "travel", from: 9 },
		{
			type: "part",
			id: 5,
			from: 5,
			to: 9,
			item: {
				id: 1,
				kind: "childcare",
				amount: 9_999_999,
				epf: true,
				taxed: false,
			},
		},
		{ type: "once", id: 6, kind: "bonus", amount: 100_000_000, month: 12 },
		{ type: "unpaid", id: 7, from: 10, to: 11 },
	],
};
const display = (page: Page) =>
	table(page).evaluate((el) => getComputedStyle(el).display);

/** Adds to `wide` what runs off sideways or is cut off, on the page and in an open sheet. */
const checker =
	(page: Page, path: string, wide: string[]) => async (at: string) => {
		const by = await sideways(page);
		if (by > 0) wide.push(`${path} ${at}: sideways by ${by}px`);
		// The figure card's contour lines are drawn past its edge, which clips them.
		for (const el of await runsPast(page, "main *:not(svg *)", "main"))
			wide.push(`${path} ${at}: ${el}`);
		for (const el of await runsPast(page)) wide.push(`${path} ${at}: ${el}`);
		for (const el of await clippedIn(page))
			wide.push(`${path} ${at}: clipped ${el}`);
	};

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: the list, both months, the sheets and the reset stay in view, in both languages`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seed(page, 10_000_000, { was: 9_999_999 });
		const wide: string[] = [];
		for (const path of PATHS) {
			const W = WORDS[path];
			await page.goto(path);
			await table(page).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = checker(page, path, wide);
			// With the question about the salary (#585).
			await page.getByRole("button", { name: W.changed }).waitFor();
			// Its answers grow with their lines instead of spilling over their borders.
			for (const answer of await page
				.locator("section", {
					has: page.getByRole("button", { name: W.changed }),
				})
				.getByRole("button")
				.all())
				if (await answer.evaluate((el) => el.scrollHeight > el.clientHeight))
					wide.push(`${path}: ${await answer.textContent()} spills`);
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

test("at 320px with 200% text: with no salary, and with one and no changes, all of it stays in view, in both languages (#586)", async ({
	page,
}) => {
	await fixClock(page);
	await page.setViewportSize({ width: 320, height: 900 });
	await setTextSize(page, 200);
	const wide: string[] = [];
	const look = async (at: string, ready: (path: Path) => Locator) => {
		for (const path of PATHS) {
			await page.goto(path);
			await ready(path).waitFor();
			await page.evaluate(() => document.fonts.ready);
			await checker(page, path, wide)(at);
		}
	};
	await look("no salary", () => page.locator("main h2").first());
	await seedOnce(page, SALARY_KEY, savedRecord({ salary: 10_000_000 }));
	await look("no changes", (path) =>
		page.getByRole("button", { name: WORDS[path].add }),
	);
	expect(wide).toEqual([]);
});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: another employer, allowances, a bonus, Form TP3, the details and an old year stay in view, in both languages (#580 to #585)`, async ({
		page,
	}) => {
		await fixClock(page, "2027-01-02T09:00:00");
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seed(page, 10_000_000, { ...OTHERS, was: 9_999_999 });
		const wide: string[] = [];
		for (const path of PATHS) {
			const W = WORDS[path];
			await page.goto(path);
			await page.getByRole("heading", { name: W.tp3 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = checker(page, path, wide);
			await page.getByRole("button", { name: W.details }).click();
			await atRest(page);
			await check("page");
			const sheet = page.getByRole("dialog");
			const close = async () => {
				await page.keyboard.press("Escape");
				await expect(sheet).toHaveCount(0);
			};
			await page.getByRole("button", { name: W.edit }).first().click();
			await expect(sheet.getByRole("radio", { name: W.moved })).toBeChecked();
			await atRest(page);
			await check("another employer");
			await close();
			await page.getByRole("button", { name: W.bonus }).click();
			await atRest(page);
			await check("bonus");
			await close();
			await page.getByRole("button", { name: W.add }).click();
			await sheet.getByRole("button", { name: W.part }).click();
			await atRest(page);
			await check("kinds of allowance");
			await sheet.getByRole("button", { name: W.childcare }).click();
			await atRest(page);
			await check("allowance");
			await close();
			await page.getByRole("button", { name: W.add }).click();
			await sheet.getByRole("button", { name: W.unpaid }).click();
			await sheet.getByRole("button", { name: W.firstMonth }).click();
			await page.getByRole("option").nth(2).click();
			await sheet.locator("form button[type=submit]").click();
			await atRest(page);
			await check("months without pay");
			await close();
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
	test(`${path}: no axe violations with no salary, and with one and no changes (#586)`, async ({
		browser,
	}) => {
		const context = await browser.newContext({ bypassCSP: true });
		const page = await context.newPage();
		await fixClock(page);
		await page.goto(path);
		await page.locator("main h2").first().waitFor();
		expect(await axeViolations(page), "no salary").toEqual([]);
		await seedOnce(page, SALARY_KEY, savedRecord({ salary: 600_000 }));
		await page.goto(path);
		await page.getByRole("button", { name: WORDS[path].add }).waitFor();
		expect(await axeViolations(page), "no changes").toEqual([]);
		await context.close();
	});

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark, a row, the details and a form open`, async ({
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
			await seed(page, 600_000, { ...OTHERS, was: 590_000 });
			await page.goto(path);
			await page.getByRole("button", { name: "PCB", exact: true }).click();
			await page.getByRole("button", { name: W.details }).click();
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

test("from Salary to Pay changes, a raise and a bonus, to the year's total (#586)", async ({
	page,
}) => {
	await fixClock(page);
	await seedOnce(page, SALARY_KEY, savedRecord({ salary: 600_000 }));
	await page.goto("/salary");
	await page
		.locator("main")
		.getByRole("link", { name: "Pay changes", exact: true })
		.click();
	await expect(page).toHaveURL(/\/pay-changes$/);
	const sheet = page.getByRole("dialog");
	const add = page.getByRole("button", { name: "Add a change" });
	const save = async () => {
		await sheet.getByRole("button", { name: "Add", exact: true }).click();
		await expect(sheet).toHaveCount(0);
	};
	await add.click();
	await sheet.getByRole("button", { name: /My salary was different/ }).click();
	await sheet.getByRole("textbox").fill("5000");
	await sheet
		.getByRole("button", { name: /Last month at that salary/ })
		.click();
	await page.getByRole("option", { name: /^June/ }).click();
	await save();
	await add.click();
	await sheet.getByRole("button", { name: /bonus/i }).first().click();
	await sheet.getByRole("textbox").first().fill("3000");
	await sheet.getByRole("button", { name: /Month it's paid/ }).click();
	await page.getByRole("option", { name: /^December/ }).click();
	await save();
	await expect(page.locator('[data-figure="year-take-home"]')).toBeVisible();
	await page.getByRole("button", { name: "Check the details" }).click();
	// 6 months at RM5,000, 6 at RM6,000, and the bonus.
	await expect(page.locator('[data-figure="to-date-pay"]')).toContainText(
		/69,000\.00/,
	);
});

test("a print holds the closed details and the pictures' fills, and the page closes them again (#586)", async ({
	page,
}) => {
	await fixClock(page);
	await seed(page, 600_000, OTHERS);
	await page.goto("/pay-changes");
	const details = page.getByRole("button", { name: "Check the details" });
	await expect(details).toHaveAttribute("aria-expanded", "false");
	await page.emulateMedia({ media: "print" });
	// What the browser does around a print: the page is taken once `beforeprint` returns.
	const held = await page.evaluate(() => {
		window.dispatchEvent(new Event("beforeprint"));
		const panel = document.querySelector('[data-figure="year-tax"]');
		const inner = panel?.closest('[role="group"]') as HTMLElement | null;
		return {
			whole: inner ? inner.offsetHeight >= inner.scrollHeight - 1 : false,
			tall: inner?.offsetHeight ?? 0,
			fills: ["year-blocks", "month-chart", "year-shade"].map((slot) => {
				const el = document.querySelector(`[data-slot="${slot}"]`);
				return el ? getComputedStyle(el).printColorAdjust : "missing";
			}),
		};
	});
	expect(held.whole).toBe(true);
	expect(held.tall).toBeGreaterThan(500);
	expect(held.fills).toEqual(["exact", "exact", "exact"]);
	await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
	await expect(details).toHaveAttribute("aria-expanded", "false");
});
