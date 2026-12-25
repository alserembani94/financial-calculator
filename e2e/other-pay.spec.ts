// Other pay on Salary (#567, #569): one journey on to Commitments, then what needs a real browser:
// small screens with large text, and contrast. Adding, editing, removing and focus are
// src/salary/OtherPayFields.test.tsx's.

import type { Page } from "@playwright/test";
import { axeViolations } from "./axe";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import {
	clippedIn,
	fixClock,
	SALARY_KEY,
	setTextSize,
	sideways,
	THEME_KEY,
} from "./page";
import { settle } from "./settle";

const WORDS = {
	"/salary": {
		add: "Add other pay",
		edit: /^Edit W/,
		details: "Edit details",
		travel: "Travel allowance",
	},
	"/ms/salary": {
		add: "Tambah elaun atau bayaran tambahan",
		edit: /^Edit W/,
		details: "Edit butiran",
		travel: "Elaun perjalanan",
	},
} as const;
const PATHS = Object.keys(WORDS) as Array<keyof typeof WORDS>;

/** The largest amounts, and a name with nowhere to break, 40 letters long. */
const PAY = [
	{
		id: 1,
		kind: "allowance",
		amount: 10_000_000,
		epf: false,
		taxed: true,
		name: "W".repeat(40),
	},
	{ id: 2, kind: "childcare", amount: 9_999_999, epf: false, taxed: false },
	{ id: 3, kind: "overtime", amount: 10_000_000 },
	{ id: 4, kind: "commission", amount: 10_000_000 },
];

const open = async (page: Page, path: keyof typeof WORDS) => {
	await page.goto(path);
	const main = page.getByRole("main");
	await main.getByRole("button", { name: WORDS[path].details }).click();
	await expect(
		main.getByRole("button", { name: WORDS[path].add }),
	).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
	return main;
};
const seedPay = (page: Page, otherPay: readonly object[]) =>
	page.addInitScript(([key, saved]) => localStorage.setItem(key, saved), [
		SALARY_KEY,
		savedRecord({ otherPay }),
	] as const);

test("an allowance and overtime added on Salary reach Commitments, with DSR in a month without the overtime", async ({
	page,
}) => {
	await fixClock(page);
	await page.goto("/salary");
	await page.getByRole("textbox", { name: "Monthly salary" }).fill("5000");
	await page.getByRole("textbox", { name: "Age" }).fill("30");
	const add = async (kind: string, amount: string) => {
		await page.getByRole("button", { name: "Add other pay" }).click();
		const sheet = page.getByRole("dialog");
		await sheet.getByRole("button", { name: kind, exact: true }).click();
		await sheet.getByRole("textbox").first().fill(amount);
		await sheet.getByRole("button", { name: "Add", exact: true }).click();
		await expect(sheet).toHaveCount(0);
	};
	await add("Meal allowance", "200");
	await add("Overtime", "300");
	await expect(page.locator('[data-figure="total-pay"]')).toHaveAttribute(
		"data-sen",
		"550000",
	);
	await page.goto("/commitments");
	await page.getByRole("button", { name: "Add a commitment" }).first().click();
	const sheet = page.getByRole("dialog");
	await sheet.getByRole("button", { name: "Car or motorbike loan" }).click();
	await sheet.getByRole("textbox").first().fill("1000");
	await sheet.getByRole("button", { name: "Save commitment" }).click();
	await expect(
		page
			.locator('[data-measure="dsr"]')
			.getByText(/In a month without overtime/),
	).toBeVisible();
});

for (const width of [320, 375])
	test(`nothing runs off sideways at ${width}px with 200% text: the list, the picker and the forms, in both languages`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedPay(page, PAY);
		const wide: string[] = [];
		for (const path of PATHS) {
			const main = await open(page, path);
			const check = async (at: string) => {
				await settle(page);
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} ${at} by ${by}px`);
				const past = await page.evaluate(() =>
					[...document.querySelectorAll("main li, [role=dialog] *")]
						.filter(
							(el) =>
								el.getBoundingClientRect().right >
									document.documentElement.clientWidth + 0.5 ||
								(el.matches('li[data-kind], li[data-figure="other-pay"]') &&
									el.scrollWidth > el.clientWidth + 1),
						)
						.map((el) => el.outerHTML.slice(0, 90)),
				);
				for (const tag of past) wide.push(`${path} ${at}: ${tag} runs past`);
				if (at !== "list")
					for (const words of await clippedIn(page))
						wide.push(`${path} ${at}: clipped ${words}`);
			};
			await check("list");
			await main.getByRole("button", { name: WORDS[path].edit }).click();
			await page.getByRole("dialog").getByRole("button").last().click();
			await check("edit, asking to remove");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await main.getByRole("button", { name: WORDS[path].add }).click();
			await check("picker");
			await page
				.getByRole("dialog")
				.getByRole("button", { name: WORDS[path].travel })
				.click();
			await check("travel form");
			await page.keyboard.press("Escape");
		}
		expect(wide).toEqual([]);
	});

for (const path of PATHS)
	test(`${path}: axe finds nothing with other pay, in light and dark, with the picker and a form open`, async ({
		browser,
	}) => {
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedPay(page, PAY);
			const main = await open(page, path);
			await settle(page);
			expect(await axeViolations(page), theme).toEqual([]);
			await main.getByRole("button", { name: WORDS[path].add }).click();
			await settle(page);
			expect(await axeViolations(page), `${theme} picker`).toEqual([]);
			await page
				.getByRole("dialog")
				.getByRole("button", { name: WORDS[path].travel })
				.click();
			await settle(page);
			expect(await axeViolations(page), `${theme} form`).toEqual([]);
			await context.close();
		}
	});
