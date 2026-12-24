// What you own in rows from lg (#524, spec #521): net worth beside when the money can be used, the
// list across the page, what's owed beside the comparisons that use it, then how it's worked out.
// Nothing stays in view. Below lg it's one column in the same order, which
// src/what-you-own/WhatYouOwnScreen.order.test.tsx checks.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
	fixClock,
	seedOnce,
	setTextSize,
	sideways,
	WHAT_YOU_OWN_KEY,
} from "./page";

const ITEMS = [
	{ kind: "bank", name: "Everyday account", value: 920_000 },
	{ kind: "asnb", name: "", value: 2_650_000 },
	{ kind: "property", name: "Apartment", value: 43_000_000 },
].map((item, i) => ({ id: i + 1, asAt: "2026-12", ...item }));
const LINES = [
	{
		id: 1,
		kind: "house",
		name: "Apartment",
		amount: 158_000,
		owed: 33_800_000,
		enteredIn: "2026-12",
	},
];

async function open(page: Page, path: string, width: number, empty = false) {
	await fixClock(page);
	if (!empty) {
		await seedOnce(
			page,
			WHAT_YOU_OWN_KEY,
			JSON.stringify({ version: 2, items: ITEMS }),
		);
		await seedOnce(
			page,
			"petawang-commitments",
			JSON.stringify({ lines: LINES }),
		);
	}
	await page.setViewportSize({ width, height: 900 });
	await page.goto(path);
	await expect(page.locator("[data-figure=net-worth]")).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
}

/** Every side of every row, in the page's order, with where it is on the page. */
const sides = (page: Page) =>
	page.locator("main [data-span]").evaluateAll((all) =>
		all.map((el) => {
			const r = el.getBoundingClientRect();
			return {
				span: Number(el.getAttribute("data-span")),
				x: Math.round(r.x),
				right: Math.round(r.right),
				top: Math.round(r.top + window.scrollY),
				bottom: Math.round(r.bottom + window.scrollY),
			};
		}),
	);

/** The rows by their spans, each side level with the one beside it and clear of the row above. */
async function expectRows(page: Page, rows: number[][]) {
	const all = await sides(page);
	expect(all.map((s) => s.span)).toEqual(rows.flat());
	let end = 0;
	for (const row of rows) {
		const [left, right] = all.splice(0, row.length);
		expect(left.top).toBeGreaterThanOrEqual(end);
		if (right) {
			expect(right.top).toBe(left.top);
			expect(right.x - left.right).toBeGreaterThanOrEqual(31);
		}
		end = Math.max(left.bottom, right?.bottom ?? 0);
	}
	expect(await sideways(page)).toBe(0);
}

const FILLED = [[12], [5, 7], [12], [6, 6], [12]];

for (const [path, width] of [
	["/what-you-own", 1160],
	["/ms/what-you-own", 1160],
	["/what-you-own", 1440],
] as const)
	test(`${path} at ${width}px: rows side by side, and nothing sticks`, async ({
		page,
	}) => {
		await open(page, path, width);
		await expectRows(page, FILLED);
		expect(
			await page
				.locator("main *")
				.evaluateAll(
					(all) =>
						all.filter((el) => getComputedStyle(el).position === "sticky")
							.length,
				),
		).toBe(0);
	});

test("/ms/what-you-own at 1920px with 150% text: the rows still fit", async ({
	page,
}) => {
	await setTextSize(page, 150);
	await open(page, "/ms/what-you-own", 1920);
	await expectRows(page, FILLED);
});

test("/what-you-own at 1440px with nothing owned: net worth takes the full row", async ({
	page,
}) => {
	await open(page, "/what-you-own", 1440, true);
	await expectRows(page, [[12], [12], [12], [6, 6], [12]]);
});

test("/what-you-own: Add is on the list's heading line at 1160px, under the list at 1159px, and keeps the focus", async ({
	page,
}) => {
	await open(page, "/what-you-own", 1160);
	const add = page.locator("#own-add");
	const list = page.getByRole("region", { name: "What you own", exact: true });
	/** Where Add's middle is, from the list's top (0) to its bottom (1). */
	const place = async () => {
		const [a, l] = [await add.boundingBox(), await list.boundingBox()];
		return a && l ? (a.y + a.height / 2 - l.y) / l.height : -1;
	};
	expect(await place()).toBeGreaterThan(0);
	expect(await place()).toBeLessThan(0.2);
	await add.focus();
	await page.setViewportSize({ width: 1159, height: 900 });
	await expect.poll(place).toBeGreaterThan(1);
	await expect(add).toBeFocused();
	await page.setViewportSize({ width: 1160, height: 900 });
	await expect.poll(place).toBeLessThan(0.2);
	await expect(add).toBeFocused();
});
