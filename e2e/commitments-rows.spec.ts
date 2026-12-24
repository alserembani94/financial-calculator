// Commitments in rows from lg (#523, spec #521): Add beside the title, the lists beside the results
// they lead to, then CCRIS beside where to learn more. Nothing stays in view: the results are too
// tall. Below lg it's one column. Its order, and what survives crossing lg, are in
// src/commitments/CommitmentsScreen.order.test.tsx.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { fixClock, SALARY_KEY, seedOnce, setTextSize, sideways } from "./page";

const LINES = [
	{ kind: "house", amount: 158_000, name: "Apartment", monthsLeft: 312 },
	{ kind: "car", amount: 78_000, name: "", monthsLeft: 61 },
	{ kind: "ptptn", amount: 20_000, name: "" },
	{ kind: "insurance", amount: 22_000, name: "Medical card" },
].map((line, i) => ({ id: i + 1, enteredIn: "2026-12", ...line }));

async function open(page: Page, path: string, width: number) {
	await fixClock(page);
	await seedOnce(page, SALARY_KEY, savedRecord({ salary: 850_000 }));
	await seedOnce(
		page,
		"petawang-commitments",
		JSON.stringify({ lines: LINES }),
	);
	await page.setViewportSize({ width, height: 900 });
	await page.goto(path);
	await expect(page.locator("[data-figure=dsr]")).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
}

/** Every side of every row, in the page's order, with where it is on the page. */
const sides = (page: Page) =>
	page.locator("main [data-span]").evaluateAll((all) =>
		all.map((el) => {
			const r = el.getBoundingClientRect();
			return {
				span: el.getAttribute("data-span"),
				x: Math.round(r.x),
				right: Math.round(r.right),
				top: Math.round(r.top + window.scrollY),
				bottom: Math.round(r.bottom + window.scrollY),
			};
		}),
	);

const stuck = (page: Page) =>
	page
		.locator("main *")
		.evaluateAll(
			(all) =>
				all.filter((el) => getComputedStyle(el).position === "sticky").length,
		);

/** Three rows, each side level with the one beside it and clear of the row above. */
async function expectRows(page: Page) {
	const all = await sides(page);
	expect(all.map((s) => s.span)).toEqual(["7", "5", "7", "5", "7", "5", "12"]);
	let end = 0;
	for (let i = 0; i < 6; i += 2) {
		const [left, right] = [all[i], all[i + 1]];
		expect(left.top).toBe(right.top);
		expect(right.x - left.right).toBeGreaterThanOrEqual(31);
		expect(left.top).toBeGreaterThanOrEqual(end);
		end = Math.max(left.bottom, right.bottom);
	}
	expect(all[6].top).toBeGreaterThanOrEqual(end);
	expect(await sideways(page)).toBe(0);
}

for (const [path, width] of [
	["/commitments", 1160],
	["/ms/commitments", 1160],
	["/commitments", 1440],
] as const)
	test(`${path} at ${width}px: rows side by side, and nothing sticks`, async ({
		page,
	}) => {
		await open(page, path, width);
		await expectRows(page);
		expect(await stuck(page)).toBe(0);
	});

test("/ms/commitments at 1920px with 150% text: the rows still fit", async ({
	page,
}) => {
	await setTextSize(page, 150);
	await open(page, "/ms/commitments", 1920);
	await expectRows(page);
});

test("/commitments at 1440px: a loan's kind, end date and CCRIS tag share one line", async ({
	page,
}) => {
	await open(page, "/commitments", 1440);
	const row = page.locator("li[data-kind=house]").first();
	const middle = async (part: string) => {
		const box = await row.locator(part).boundingBox();
		if (!box) throw new Error(`${part} isn't in the row`);
		return box.y + box.height / 2;
	};
	const tag = await middle("[data-ccris-tag] button");
	expect(Math.abs((await middle("[data-fact]")) - tag)).toBeLessThan(3);
	// Pressed, what the tag says opens under it, and the tag stays where it was.
	await row.locator("[data-ccris-tag] button").first().click();
	await expect(
		row.getByRole("button", { name: "What is CCRIS?" }),
	).toBeVisible();
	expect(
		Math.abs((await middle("[data-ccris-tag] button >> nth=0")) - tag),
	).toBeLessThan(3);
});

test("/commitments at 1440px with nothing saved: the salary card beside the empty list, Where to learn more under both", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/commitments");
	await expect(
		page.getByRole("region", { name: "Add your salary to compare" }),
	).toBeVisible();
	const all = await sides(page);
	expect(all.map((s) => s.span)).toEqual(["7", "5", "7", "5", "12"]);
	expect(all[2].top).toBe(all[3].top);
	expect(all[4].top).toBeGreaterThan(Math.max(all[2].bottom, all[3].bottom));
});

test("/commitments: Add keeps the focus as the window crosses 1160px, both ways", async ({
	page,
}) => {
	await open(page, "/commitments", 1440);
	const add = page.locator("#commitment-add");
	const y = async () => (await add.boundingBox())?.y ?? 0;
	await add.focus();
	const beside = await y();
	await page.setViewportSize({ width: 1100, height: 900 });
	await expect.poll(y).not.toBe(beside);
	await expect(add).toBeFocused();
	await page.setViewportSize({ width: 1440, height: 900 });
	await expect(page.locator("main > [data-span]")).toHaveCount(7);
	await expect(add).toBeFocused();
});

test("/commitments at 1159px: one column", async ({ page }) => {
	await open(page, "/commitments", 1159);
	const lefts = await page
		.locator("main > *")
		.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().x));
	expect(lefts.length).toBeGreaterThan(3);
	expect(new Set(lefts).size).toBe(1);
	expect(await sideways(page)).toBe(0);
});

test("/commitments at 375px: each link under Where to learn more is at least 24px each way (#227)", async ({
	page,
}) => {
	await open(page, "/commitments", 375);
	const links = page
		.getByRole("region", { name: "Where to learn more" })
		.getByRole("link");
	await expect(links).toHaveCount(5);
	for (const link of await links.all()) {
		const target = await link.boundingBox();
		expect(target?.height).toBeGreaterThanOrEqual(24);
		expect(target?.width).toBeGreaterThanOrEqual(24);
	}
});
