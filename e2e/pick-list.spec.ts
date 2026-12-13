// The add sheet's picker on Commitments and Tax relief: one tile under another at every width, in
// the order given, never side by side. Two columns left gaps beside the shorter tile in each row
// and squeezed the hints; Atif asked for one column (or masonry) after Tax relief shipped.

import { expect, test } from "./fixtures";

for (const [path, add, tiles] of [
	["/commitments", "Add a commitment", "[data-kind]"],
	["/ms/commitments", "Tambah komitmen", "[data-kind]"],
	["/tax-relief", "Add a relief", "[data-relief], [data-tile]"],
	["/ms/tax-relief", "Tambah pelepasan", "[data-relief], [data-tile]"],
] as const) {
	test(`${path}: at 1280px the picker's tiles stand one under another, full width, in order`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto(path);
		await page.getByRole("button", { name: add, exact: true }).click();
		const dialog = page.getByRole("dialog", { name: add });
		await expect(dialog).toBeVisible();
		const boxes = await dialog
			.locator(tiles)
			.evaluateAll((els) =>
				els.map((el) => el.getBoundingClientRect().toJSON() as DOMRect),
			);
		expect(boxes.length).toBeGreaterThan(5);
		const [first] = boxes;
		for (const [i, box] of boxes.entries()) {
			expect(box.left, `tile ${i}'s left edge`).toBe(first.left);
			expect(box.width, `tile ${i}'s width`).toBe(first.width);
			if (i > 0)
				expect(box.top, `tile ${i} below tile ${i - 1}`).toBeGreaterThanOrEqual(
					boxes[i - 1].bottom,
				);
		}
	});
}
