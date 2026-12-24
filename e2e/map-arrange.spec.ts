// Arranging Your map's tiles with the ⋯ menu and the keyboard (#424, spec #415), for what only a real
// browser can check: the page's order against the order seen, focus through a menu that closes and a
// grid that changes, nothing dimmed, and where things sit. What each change does, says and keeps is
// checked in src/map (MapScreen.arrange.test.tsx), and that everything fits in map-layout.spec.ts.

import { expect, test } from "./fixtures";
import { grid, openMap, orders, SOME, seedTiles, tile } from "./map";
import { kept, openArranging, status, title } from "./map-arranging";

test("the menu moves, resizes, hides and brings back a tile, with focus kept and the page's order the one seen", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1000 });
	await seedTiles(page, { lines: SOME });
	await openArranging(page);
	const options = (name: string) =>
		page.getByRole("button", { name: `Options for ${name}` });
	/** Chooses from a tile's own menu: the last one is still fading out as the next opens. */
	const choose = async (name: string, item: string) => {
		await options(name).click();
		await page
			.getByRole("menu", { name: `Options for ${name}`, exact: true })
			.getByText(item, { exact: true })
			.click();
	};
	const inOrder = async () => {
		const { dom, seen } = await orders(page);
		expect(dom).toEqual(seen);
		return dom;
	};
	await choose("Safety buffer", "Move later");
	await expect(status(page)).toHaveText(
		"Safety buffer, row 3 column 1, size small.",
	);
	await expect(options("Safety buffer")).toBeFocused();
	expect((await inOrder()).indexOf("buffer")).toBe(3);

	// Full width: its two pictures go side by side.
	await choose("Left after commitments", "Full width");
	const picture = (name: string) =>
		tile(page, "left").locator(`[data-picture="${name}"]`);
	await expect(picture("split")).toBeVisible();
	const split = await picture("split").boundingBox();
	const scale = await picture("scale").boundingBox();
	expect(scale?.x).toBeGreaterThan((split?.x ?? 0) + (split?.width ?? 0) - 1);
	await inOrder();

	await choose("Net worth", "Hide");
	await expect(tile(page, "networth")).toHaveCount(0);
	const addBack = page
		.getByRole("region", { name: "Hidden tiles" })
		.getByRole("button", { name: "Add back Net worth" });
	await expect(addBack).toBeFocused();
	await addBack.click();
	await expect(tile(page, "networth")).toHaveCount(1);
	expect((await inOrder()).at(-1)).toBe("networth");
	expect(await kept(page)).not.toBeNull();
	await page.getByRole("button", { name: "Back to the usual order" }).click();
	await expect.poll(() => kept(page)).toBeNull();
	await page.getByRole("button", { name: "Done" }).click();
	await expect(
		page.getByRole("button", { name: "Arrange tiles" }),
	).toBeFocused();
});

test("a tile picked up with Space or a click moves with the arrow keys and keeps focus, and Tab follows the new order", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1000, height: 1000 });
	await seedTiles(page, { lines: SOME });
	await openArranging(page);
	const buffer = title(page, "buffer");
	const start = (await orders(page)).dom;
	await buffer.focus();
	await page.keyboard.press("Space");
	await expect(buffer).toHaveAttribute("aria-pressed", "true");
	await page.keyboard.press("ArrowRight");
	await expect(buffer).toBeFocused();
	expect((await orders(page)).dom).not.toEqual(start);
	await page.keyboard.press("Escape");
	await expect(buffer).toBeFocused();
	expect((await orders(page)).dom).toEqual(start);
	// A press on a tile starts a drag, which must not take the click's focus.
	await page.getByRole("button", { name: "Done" }).focus();
	await buffer.click();
	await expect(buffer).toHaveAttribute("aria-pressed", "true");
	await expect(buffer).toBeFocused();
	await page.keyboard.press("ArrowRight");
	await page.keyboard.press("Space");
	await expect(status(page)).toContainText("Safety buffer put down.");
	const { dom, seen } = await orders(page);
	expect(dom).not.toEqual(start);
	expect(dom).toEqual(seen);
	await page.keyboard.press("Tab");
	await expect(tile(page, "buffer").locator("[data-tile-menu]")).toBeFocused();
	await page.keyboard.press("Tab");
	await expect(title(page, dom[dom.indexOf("buffer") + 1] ?? "")).toBeFocused();
});

test("nothing is dimmed while arranging: every tile's colours and opacity are as when reading", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1000 });
	await seedTiles(page, { lines: SOME });
	await openMap(page);
	const look = () =>
		page.locator("li[data-tile]").evaluateAll((tiles) =>
			tiles.map((li) => {
				const card = li.querySelector("[data-tile-variant]") as HTMLElement;
				const s = getComputedStyle(card);
				let opacity = 1;
				for (let n: HTMLElement | null = card; n; n = n.parentElement)
					opacity *= Number(getComputedStyle(n).opacity);
				return `${(li as HTMLElement).dataset.tile} ${s.backgroundColor} ${s.color} ${opacity} ${s.filter}`;
			}),
		);
	const before = await look();
	expect(before).toHaveLength(7);
	await page.getByRole("button", { name: "Arrange tiles" }).click();
	await expect(status(page)).toBeAttached();
	expect(await look()).toEqual(before);
});

test("a tile picked up as the window narrows to the phone's layout is put down, with focus still on it", async ({
	page,
}) => {
	await page.setViewportSize({ width: 900, height: 900 });
	await seedTiles(page, { lines: SOME });
	await openArranging(page);
	await expect(grid(page)).toHaveAttribute("data-columns", "3");
	const worth = title(page, "networth");
	await worth.focus();
	await page.keyboard.press("Space");
	await page.keyboard.press("ArrowRight");
	await expect(status(page)).toContainText("Net worth, row");
	const moved = await kept(page);
	expect(moved).not.toBeNull();
	// A move puts focus back for its next few frames: past them, focus is the width's doing.
	await page.waitForTimeout(300);
	await page.setViewportSize({ width: 600, height: 900 });
	await expect(grid(page)).toHaveAttribute("data-columns", "2");
	await expect(worth).toHaveAttribute("aria-pressed", "false");
	await expect(status(page)).toContainText(
		"Net worth put down, because the screen's width",
	);
	await expect(worth).toBeFocused();
	await page.keyboard.press("ArrowRight");
	expect(await kept(page)).toEqual(moved);
});

test("a kept arrangement is drawn on the next visit, the phone's and the laptop's apart, with each tile's menu in reach", async ({
	page,
}) => {
	await seedTiles(page, {
		lines: SOME,
		layout: {
			version: 1,
			phone: { order: [], hidden: ["owe"] },
			desktop: {
				order: [
					{ id: "tax", w: 2, h: 1 },
					{ id: "left", w: 2, h: 2 },
				],
				hidden: [],
			},
		},
	});
	/** How far the tax tile's ⋯ is from the tile's top and bottom. */
	const menuFrom = async () => {
		const menu = await tile(page, "tax")
			.locator("[data-tile-menu]")
			.boundingBox();
		const card = await tile(page, "tax").boundingBox();
		if (!menu || !card) throw new Error("no menu");
		return {
			top: menu.y - card.y,
			bottom: card.y + card.height - (menu.y + menu.height),
		};
	};
	await page.setViewportSize({ width: 390, height: 900 });
	await openArranging(page);
	await expect(tile(page, "owe")).toHaveCount(0);
	// Near the thumb on a phone.
	expect((await menuFrom()).bottom).toBeLessThan(20);
	await page.setViewportSize({ width: 1440, height: 900 });
	await expect(grid(page)).toHaveAttribute("data-columns", "4");
	await expect(tile(page, "owe")).toHaveCount(1);
	const { dom, seen } = await orders(page);
	expect(dom[0]).toBe("tax");
	expect(dom).toEqual(seen);
	expect((await menuFrom()).top).toBeLessThan(20);
});

test("Left after commitments one row tall keeps the scale with BNM's 60% line and leaves out the split; two rows tall it shows both, stacked", async ({
	page,
}) => {
	const left = { order: [{ id: "left", w: 2, h: 1 }], hidden: [] };
	await seedTiles(page, {
		lines: SOME,
		layout: { version: 1, phone: left, desktop: left },
	});
	const picture = (name: string) =>
		tile(page, "left").locator(`[data-picture="${name}"]`);
	for (const width of [1440, 390]) {
		await page.setViewportSize({ width, height: 900 });
		await openMap(page);
		await expect(picture("scale").getByText("BNM 60%")).toBeVisible();
		await expect(picture("split")).toBeHidden();
		for (const name of ["dsr", "ndi"])
			await expect(
				tile(page, "left").locator(`[data-figure="${name}"]`),
			).toBeVisible();
	}
	await seedTiles(page, { lines: SOME });
	await openMap(page);
	await expect(picture("split")).toBeVisible();
	const split = await picture("split").boundingBox();
	const scale = await picture("scale").boundingBox();
	expect(scale?.y).toBeGreaterThanOrEqual(
		(split?.y ?? 0) + (split?.height ?? 0),
	);
});
