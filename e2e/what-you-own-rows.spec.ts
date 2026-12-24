// What you own in rows from lg (#524, spec #521): net worth beside when the money can be used, the
// list across the page, what's owed beside the comparisons that use it, then how it's worked out.
// Nothing stays in view. Below lg it's one column in the same order, which
// src/what-you-own/WhatYouOwnScreen.order.test.tsx checks.

import type { Page } from "@playwright/test";
import { axeViolations } from "./axe";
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

/** Where a row's name, cells and notes are, and its table's column headings. */
const table = (page: Page) =>
	page.locator("main table").evaluate((el) => {
		const at = (node: Element | null) => {
			const r = node?.getBoundingClientRect();
			return { x: r?.x ?? 0, y: r?.y ?? 0, right: r?.right ?? 0 };
		};
		return {
			heads: [...el.querySelectorAll("thead th")].map(at),
			rows: [...el.querySelectorAll("[data-row]:not([data-kind=epf])")].map(
				(row) => ({
					name: at(row.querySelector("th")),
					cells: [...(row.querySelector("tr")?.querySelectorAll("td") ?? [])]
						.map((cell) => cell.querySelector("div") ?? cell)
						.map(at),
				}),
			),
			top: el.parentElement?.scrollTop,
		};
	});

test("/what-you-own: a table from 1160px, amounts in line at the right; stacked below, focus kept (#525)", {
	tag: "@safari",
}, async ({ page }) => {
	await open(page, "/what-you-own", 1160);
	const wide = await table(page);
	for (const { name, cells } of wide.rows) {
		// Name and values on one line, each value under its heading.
		for (const cell of cells)
			expect(Math.abs(cell.y - name.y)).toBeLessThan(24);
		expect(cells[0].x).toBeCloseTo(wide.rows[0].cells[0].x, 0);
		expect(cells[1].right).toBeCloseTo(wide.rows[0].cells[1].right, 0);
		expect(cells[2].right).toBeCloseTo(wide.rows[0].cells[2].right, 0);
	}
	const edit = page.locator("#own-2-edit");
	await edit.focus();
	await page.setViewportSize({ width: 1159, height: 900 });
	await expect
		.poll(async () => {
			const { rows } = await table(page);
			return rows.every(({ name, cells }) => cells[0].y > name.y + 15);
		})
		.toBe(true);
	await expect(edit).toBeFocused();
	await page.setViewportSize({ width: 1160, height: 900 });
	await expect(edit).toBeFocused();
	// The same table to a screen reader, either way.
	for (const width of [1160, 390]) {
		await page.setViewportSize({ width, height: 900 });
		const own = page.getByRole("table", { name: "What you own" });
		await expect(own.getByRole("columnheader")).toHaveCount(8);
		await expect(own.getByRole("rowheader")).toHaveCount(4);
	}
});

test("/ms/what-you-own: a table too wide for its box scrolls in it, by keyboard, under its name (#525)", async ({
	browser,
}) => {
	const context = await browser.newContext({ bypassCSP: true });
	const page = await context.newPage();
	await setTextSize(page, 150);
	await open(page, "/ms/what-you-own", 1920);
	const box = page.locator("main table").locator("..");
	await expect(box).not.toHaveAttribute("tabindex");
	// A box narrower than the table, as text enlarged on its own makes it.
	await box.evaluate((el) => {
		el.style.maxWidth = "40rem";
	});
	await expect(box).toHaveAttribute("tabindex", "0");
	await expect(box).toHaveRole("group");
	await expect(box).toHaveAccessibleName("Harta anda");
	await box.focus();
	await page.keyboard.press("ArrowRight");
	await expect
		.poll(() => box.evaluate((el) => el.scrollLeft))
		.toBeGreaterThan(0);
	expect(await sideways(page)).toBe(0);
	expect(await axeViolations(page)).toEqual([]);
	await context.close();
});
