// Tax relief in rows from lg (#528, #529; spec #521): the title beside the year, what counts and how
// the tax was paid beside the refund, then Good to know beside the sources. Only the refund stays in
// view, and it never covers Limits used, which comes after it.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { setTextSize, sideways } from "./page";
import { openOn2026, seedTaxRelief } from "./tax";

/** Lines with long names and the largest amounts, a first home's loan among them. */
const LINES = [
	{
		id: 1,
		kind: "house",
		amount: 250_000,
		name: "Rumah teres dua tingkat Bandar Baru",
		monthsLeft: 300,
		owed: 40_000_000,
	},
	{
		id: 2,
		kind: "insurance",
		amount: 100_000_000,
		name: "Takaful keluarga Mak Ayah dan adik",
	},
	{
		id: 3,
		kind: "otherPayment",
		purpose: "childcare",
		amount: 99_999_999,
		name: "Taska dan tadika anak-anak berdekatan",
	},
];
const ANSWERS = [
	{ line: 1, kind: "house", countsAs: "firstHomeLoanInterest", price: "mid" },
	{ line: 2, kind: "insurance", countsAs: "lifeInsurance" },
];

async function open(page: Page, path: string, width: number, height = 900) {
	await openOn2026(page);
	await seedTaxRelief(page);
	await page.addInitScript(
		([lines, answers]) => {
			localStorage.setItem(
				"petawang-commitments",
				JSON.stringify({
					lines: lines.map((line) => ({ enteredIn: "2026-12", ...line })),
				}),
			);
			const tax = JSON.parse(localStorage.getItem("petawang-tax") ?? "{}");
			localStorage.setItem(
				"petawang-tax",
				JSON.stringify({ ...tax, lines: answers }),
			);
		},
		[LINES, ANSWERS] as const,
	);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.setViewportSize({ width, height });
	await page.goto(path);
	await page.getByRole("contentinfo").waitFor();
	await page.evaluate(() => document.fonts.ready);
}

/** Every side of every row, in the page's order, with where it is in the window. */
const sides = (page: Page) =>
	page.locator("main [data-span]").evaluateAll((all) =>
		all.map((el) => {
			const r = el.getBoundingClientRect();
			return {
				span: Number(el.getAttribute("data-span")),
				x: r.x,
				right: r.right,
				top: r.top,
				bottom: r.bottom,
			};
		}),
	);
const result = (page: Page) =>
	page.locator("main section", { has: page.locator("[data-figure=refund]") });
const limits = (page: Page) =>
	page.locator("main section", { has: page.locator("[data-limit]") }).last();
const box = async (page: Page, of: typeof result) => {
	const found = await of(page).last().boundingBox();
	if (!found) throw new Error("Not on the page");
	return { ...found, bottom: found.y + found.height };
};
const stuck = (page: Page) =>
	page
		.locator("main *")
		.evaluateAll(
			(all) =>
				all.filter((el) => getComputedStyle(el).position === "sticky").length,
		);

for (const [path, width] of [
	["/tax-relief", 1160],
	["/ms/tax-relief", 1160],
	["/tax-relief", 1360],
	["/ms/tax-relief", 1440],
] as const)
	test(`${path} at ${width}px: rows side by side, and both tables fit with a figure being changed`, async ({
		page,
	}) => {
		await open(page, path, width);
		await page
			.locator('[data-row="2"] button:not([aria-haspopup])')
			.first()
			.click();
		await expect(page.locator('[data-row="2"] form')).toBeVisible();
		const all = await sides(page);
		expect(all.map((side) => side.span)).toEqual([7, 5, 7, 5, 5, 7]);
		for (let i = 0; i < all.length; i += 2) {
			const [left, right] = [all[i], all[i + 1]];
			expect(Math.abs(left.top - right.top)).toBeLessThan(1);
			expect(right.x - left.right).toBeGreaterThanOrEqual(31);
			if (i > 0)
				expect(left.top).toBeGreaterThanOrEqual(
					Math.max(all[i - 2].bottom, all[i - 1].bottom),
				);
		}
		const past = await page
			.locator("[data-list] table")
			.evaluateAll((tables) =>
				tables.map(
					({ parentElement: at }) =>
						(at?.scrollWidth ?? 0) - (at?.clientWidth ?? 0),
				),
			);
		expect(past).toEqual([0, 0]);
		expect(await sideways(page)).toBe(0);
	});

for (const path of ["/tax-relief", "/ms/tax-relief"])
	test(`${path} at 1440×900: the refund stays in view and never covers Limits used`, {
		tag: "@safari",
	}, async ({ page }) => {
		await open(page, path, 1440);
		expect(await stuck(page)).toBe(1);
		const { bottom } = (await sides(page))[3];
		let held = 0;
		for (let at = 0; at < bottom - 900; at += 100) {
			await page.evaluate((y) => window.scrollTo(0, y), at);
			const [refund, below] = [
				await box(page, result),
				await box(page, limits),
			];
			expect(below.y, `${at}px down`).toBeGreaterThanOrEqual(refund.bottom);
			if (Math.abs(refund.y - 32) < 1) held++;
		}
		// In view for 500px of the way down or more, not for a moment. In steps of 100px: at 200px, one
		// line less on the page moved the count (#651).
		expect(held).toBeGreaterThanOrEqual(5);
	});

test("at 1920×480 with 150% text: the refund is too tall to stay in view, so Limits used is right under it", async ({
	page,
}) => {
	await setTextSize(page, 150);
	await open(page, "/ms/tax-relief", 1920, 480);
	expect((await sides(page)).length).toBe(6);
	expect(await stuck(page)).toBe(0);
	const [refund, below] = [await box(page, result), await box(page, limits)];
	expect(below.x).toBe(refund.x);
	expect(below.y - refund.bottom).toBeLessThan(48);
});

test("at 1159px: one column, the refund before the sections, nothing sticks", async ({
	page,
}) => {
	await open(page, "/tax-relief", 1159);
	expect(await stuck(page)).toBe(0);
	const all = await sides(page);
	expect(new Set(all.map((side) => Math.round(side.x))).size).toBe(1);
	const refund = await box(page, result);
	expect(refund.y).toBeGreaterThanOrEqual(all[0].bottom);
	expect(refund.bottom).toBeLessThanOrEqual(all[1].top);
	expect(await sideways(page)).toBe(0);
});

test("crossing lg and back keeps the focus, what's typed and what's open", async ({
	page,
}) => {
	await open(page, "/tax-relief", 1440);
	const cross = async (check: () => Promise<void>) => {
		for (const [width, held] of [
			[1100, 0],
			[1440, 1],
		]) {
			await page.setViewportSize({ width, height: 900 });
			// The result has moved to its other place.
			await expect(page.locator("[data-slot=page-side-held]")).toHaveCount(
				held,
			);
			await check();
		}
	};
	// In the table, which stays in place but stacks.
	await page
		.locator('[data-row="2"] button:not([aria-haspopup])')
		.first()
		.click();
	const field = page.locator('[data-row="2"] form input').first();
	await expect(field).toBeFocused();
	await field.fill("1234");
	await cross(async () => {
		await expect(field).toBeFocused();
		await expect(field).toHaveValue("1234");
	});
	// In the result, which moves.
	const working = page.getByRole("button", { name: "How this is worked out" });
	await working.click();
	await cross(async () => {
		await expect(working).toBeFocused();
		await expect(working).toHaveAttribute("aria-expanded", "true");
	});
});
