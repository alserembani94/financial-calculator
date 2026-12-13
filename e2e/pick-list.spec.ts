// The add sheet's picker on Commitments, Tax relief and What you own (#307): one tile under another at every width, in
// the order given, never side by side. Two columns left gaps beside the shorter tile in each row
// and squeezed the hints; Atif asked for one column after Tax relief shipped, and an icon on each
// tile, beside its name down to 320px. At 320px with 200% text the icon goes above the name, so
// no word runs out of its tile.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { setTextSize, sideways, wordsPast } from "./page";

// [page, its Add button, Other reliefs' tier (Tax relief only), the sheet's name when it isn't
// the button's].
const PAGES = [
	["/commitments", "Add a commitment", null, null],
	["/ms/commitments", "Tambah komitmen", null, null],
	["/tax-relief", "Add a relief", "Other reliefs", null],
	["/ms/tax-relief", "Tambah pelepasan", "Pelepasan lain", null],
	["/what-you-own", "Add what you own", null, "What do you want to add?"],
	["/ms/what-you-own", "Tambah harta", null, "Apa yang anda mahu tambah?"],
] as const;
const TILES = "[data-kind], [data-relief], [data-tile]";

/** Each tile's box, in the picker's order. */
const tileBoxes = (page: Page) =>
	page
		.getByRole("dialog")
		.locator(TILES)
		.evaluateAll((els) =>
			els.map((el) => {
				const tile = el.getBoundingClientRect();
				const icon = el.querySelector("svg")?.getBoundingClientRect();
				const name = el.querySelector("span span")?.getBoundingClientRect();
				return {
					left: tile.left,
					width: tile.width,
					top: tile.top,
					bottom: tile.bottom,
					iconAbove: !!icon && !!name && icon.bottom <= name.top,
				};
			}),
		);

for (const [path, add, , sheet] of PAGES)
	for (const width of [1280, 320]) {
		test(`${path}: at ${width}px the picker's tiles stand one under another, full width, in order, each icon beside its name`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto(path);
			await page.getByRole("button", { name: add, exact: true }).click();
			await expect(
				page.getByRole("dialog", { name: sheet ?? add }),
			).toBeVisible();
			const boxes = await tileBoxes(page);
			expect(boxes.length).toBeGreaterThan(5);
			const [first] = boxes;
			for (const [i, box] of boxes.entries()) {
				expect(box.left, `tile ${i}'s left edge`).toBe(first.left);
				expect(box.width, `tile ${i}'s width`).toBe(first.width);
				expect(box.iconAbove, `tile ${i}'s icon beside its name`).toBe(false);
				if (i > 0)
					expect(
						box.top,
						`tile ${i} below tile ${i - 1}`,
					).toBeGreaterThanOrEqual(boxes[i - 1].bottom);
			}
		});
	}

for (const [path, add, other, sheet] of PAGES) {
	test(`${path}: at 320px with 200% text each icon goes above its name and no word runs out of its tile${other ? ", Other reliefs too" : ""}`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto(path);
		await setTextSize(page, 200);
		await page.getByRole("button", { name: add, exact: true }).click();
		await expect(
			page.getByRole("dialog", { name: sheet ?? add }),
		).toBeVisible();
		const tiers = other ? [null, other] : [null];
		for (const tier of tiers) {
			if (tier)
				await page
					.getByRole("dialog")
					.getByRole("button", { name: tier, exact: true })
					.click();
			const tiles = page.getByRole("dialog").locator(TILES);
			await expect(tiles.first()).toBeVisible();
			for (const [i, box] of (await tileBoxes(page)).entries())
				expect(box.iconAbove, `${tier ?? "main"}: tile ${i}'s icon above`).toBe(
					true,
				);
			expect(await wordsPast(page, `[role=dialog] :is(${TILES})`)).toEqual([]);
			expect(await sideways(page)).toBe(0);
		}
	});
}
