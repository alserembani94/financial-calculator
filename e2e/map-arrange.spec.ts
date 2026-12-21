// Arranging Your map's tiles in a real browser (#424; spec #415 "Testing Decisions", seam 3): the ⋯
// menu and the keyboard move, resize, hide and add back tiles; the DOM and Tab follow what's seen
// after every change; focus stays on the tile; what's said in English and Malay; one column at
// 320px with 200% text, nothing out of a tile and no sideways scroll, in arrange mode too; nothing
// dimmed while arranging; a full-width Left after commitments lays its pictures side by side; the
// kept layout. The CSP (placement by style properties only) is checked on every test by the
// fixture. No dragging: #425 and #426.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize, THEME_KEY } from "./page";

const COMMITMENTS_KEY = "petawang-commitments";
const LAYOUT_KEY = "petawang-map-layout";

/** A car loan and rent on RM 5,000 at 30. */
const SOME = [
	{ id: 1, kind: "car", amount: 115_483, name: "", enteredIn: "2026-12" },
	{ id: 2, kind: "rent", amount: 100_000, name: "" },
];

const WORDS = {
	"": {
		start: "Arrange tiles",
		done: "Done",
		reset: "Back to the usual order",
		hidden: "Hidden tiles",
		options: (t: string) => `Options for ${t}`,
		later: "Move later",
		hide: "Hide",
		full: "Full width",
		addBack: (t: string) => `Add back ${t}`,
		buffer: "Safety buffer",
		networth: "Net worth",
		left: "Left after commitments",
		where: (t: string, r: number, c: number, s: string) =>
			`${t}, row ${r} column ${c}, size ${s}.`,
		small: "small",
	},
	"/ms": {
		start: "Susun petak",
		done: "Selesai",
		reset: "Kembalikan susunan asal",
		hidden: "Petak tersembunyi",
		options: (t: string) => `Pilihan untuk ${t}`,
		later: "Alih setapak ke belakang",
		hide: "Sembunyikan",
		full: "Lebar penuh",
		addBack: (t: string) => `Papar semula ${t}`,
		buffer: "Simpanan kecemasan",
		networth: "Nilai bersih",
		left: "Baki selepas komitmen",
		where: (t: string, r: number, c: number, s: string) =>
			`${t}, baris ${r} lajur ${c}, saiz ${s}.`,
		small: "kecil",
	},
} as const;

async function seed(page: Page, layout?: object) {
	await page.addInitScript(
		([salaryKey, record, linesKey, list, layoutKey, kept]) => {
			if (sessionStorage.getItem("seeded")) return;
			sessionStorage.setItem("seeded", "1");
			localStorage.setItem(salaryKey, record);
			localStorage.setItem(linesKey, list);
			if (kept !== null) localStorage.setItem(layoutKey, kept);
		},
		[
			SALARY_KEY,
			savedRecord({ salary: 500_000, zakat: false }),
			COMMITMENTS_KEY,
			JSON.stringify({ lines: SOME }),
			LAYOUT_KEY,
			layout ? JSON.stringify(layout) : null,
		] as const,
	);
}

async function openMap(page: Page, prefix = "") {
	await page.goto(`${prefix}/map`);
	await page.getByRole("contentinfo").waitFor();
	await expect(page.locator("ul:has(> li[data-tile])")).toHaveAttribute(
		"data-columns",
		/^[1-4]$/,
	);
	await page.evaluate(() => document.fonts.ready);
}

/** The tiles in DOM order (Tab's), and in the order they're seen (row, then column). */
const orders = (page: Page) =>
	page.locator("ul:has(> li[data-tile])").evaluate((ul) => {
		const tiles = [...ul.querySelectorAll<HTMLElement>(":scope > li")];
		const dom = tiles.map((li) => li.dataset.tile);
		const seen = tiles
			.map((li) => ({ id: li.dataset.tile, box: li.getBoundingClientRect() }))
			.sort(
				(a, b) =>
					Math.round(a.box.top) - Math.round(b.box.top) ||
					(document.dir === "rtl"
						? b.box.left - a.box.left
						: a.box.left - b.box.left),
			)
			.map((t) => t.id);
		return { dom, seen };
	});

/**
 * A tile's open ⋯ menu, by its name (the button's). The menu just chosen from fades out over
 * --motion-hover and is still on the page, with the same items, while the next one opens: an item
 * looked up page-wide can match both (re424-2).
 */
const menuOf = (page: Page, name: string) =>
	page.getByRole("menu", { name, exact: true });

const status = (page: Page) =>
	page.locator('[role="status"][data-arrange-status]');

/** Text that runs out of its tile, and any sideways scroll of the page. */
const outOfTiles = (page: Page) =>
	page.evaluate(() => {
		const out: string[] = [];
		const root = document.documentElement;
		if (root.scrollWidth > root.clientWidth)
			out.push(
				`page scrolls sideways by ${root.scrollWidth - root.clientWidth}px`,
			);
		for (const tile of document.querySelectorAll<HTMLElement>(
			"li[data-tile]",
		)) {
			const box = tile.getBoundingClientRect();
			const walker = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT);
			for (let n = walker.nextNode(); n; n = walker.nextNode()) {
				if (!n.textContent?.trim()) continue;
				const range = document.createRange();
				range.selectNodeContents(n);
				for (const r of range.getClientRects())
					if (
						r.width > 0 &&
						(r.left < box.left - 0.5 ||
							r.right > box.right + 0.5 ||
							r.bottom > box.bottom + 0.5)
					)
						out.push(`${tile.dataset.tile}: "${n.textContent.slice(0, 30)}"`);
			}
			for (const control of tile.querySelectorAll<HTMLElement>("button")) {
				const b = control.getBoundingClientRect();
				if (
					b.left < box.left - 0.5 ||
					b.right > box.right + 0.5 ||
					b.bottom > box.bottom + 0.5
				)
					out.push(`${tile.dataset.tile}: a button out of its tile`);
			}
		}
		return out;
	});

for (const prefix of ["", "/ms"] as const) {
	const W = WORDS[prefix];
	test(`${prefix || "/en"}: the menu moves, resizes and hides; DOM and Tab follow what's seen; each change said; Add back and the usual order`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 1000 });
		await seed(page);
		await openMap(page, prefix);
		await page.getByRole("button", { name: W.start }).click();
		await expect(page.getByRole("button", { name: W.done })).toBeFocused();
		await page.getByRole("button", { name: W.options(W.buffer) }).click();
		await menuOf(page, W.options(W.buffer))
			.getByRole("menuitem", { name: W.later })
			.click();
		await expect(status(page)).toHaveText(W.where(W.buffer, 3, 1, W.small));
		let { dom, seen } = await orders(page);
		expect(dom).toEqual(seen);
		expect(dom.indexOf("buffer")).toBe(3);
		await expect(
			page.getByRole("button", { name: W.options(W.buffer) }),
		).toBeFocused();
		// Left after commitments full width: its pictures side by side, in one row.
		await page.getByRole("button", { name: W.options(W.left) }).click();
		await menuOf(page, W.options(W.left))
			.getByRole("menuitemradio", { name: W.full })
			.click();
		const left = page.locator('li[data-tile="left"]');
		const split = left.locator('[data-picture="split"]');
		const scale = left.locator('[data-picture="scale"]');
		await expect(split).toBeVisible();
		await expect(scale).toBeVisible();
		const [a, b] = [await split.boundingBox(), await scale.boundingBox()];
		expect(b && a && b.x > a.x + a.width - 1).toBe(true);
		({ dom, seen } = await orders(page));
		expect(dom).toEqual(seen);
		// Hide: in Hidden tiles, focus on its Add back.
		await page.getByRole("button", { name: W.options(W.networth) }).click();
		await menuOf(page, W.options(W.networth))
			.getByRole("menuitem", { name: W.hide })
			.click();
		await expect(page.locator('li[data-tile="networth"]')).toHaveCount(0);
		const addBack = page
			.getByRole("region", { name: W.hidden })
			.getByRole("button", { name: W.addBack(W.networth) });
		await expect(addBack).toBeFocused();
		await addBack.click();
		await expect(page.locator('li[data-tile="networth"]')).toHaveCount(1);
		({ dom, seen } = await orders(page));
		expect(dom.at(-1)).toBe("networth");
		expect(dom).toEqual(seen);
		const saved = await page.evaluate(
			(key) => localStorage.getItem(key),
			LAYOUT_KEY,
		);
		expect(JSON.parse(saved ?? "null")).toMatchObject({ version: 1 });
		await page.getByRole("button", { name: W.reset }).click();
		await expect
			.poll(() => page.evaluate((key) => localStorage.getItem(key), LAYOUT_KEY))
			.toBeNull();
		await page.getByRole("button", { name: W.done }).click();
		await expect(page.getByRole("button", { name: W.start })).toBeFocused();
	});
}

test("the keyboard: Space picks up, arrows move with focus on the tile and Tab in the new order, Escape puts back", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1000, height: 1000 });
	await seed(page);
	await openMap(page);
	await page.getByRole("button", { name: "Arrange tiles" }).click();
	const buffer = page.locator('li[data-tile="buffer"] [data-tile-title]');
	await buffer.focus();
	await page.keyboard.press("Space");
	await expect(buffer).toHaveAttribute("aria-pressed", "true");
	await expect(status(page)).toContainText("Safety buffer picked up.");
	const start = (await orders(page)).dom;
	await page.keyboard.press("ArrowRight");
	await expect(buffer).toBeFocused();
	const moved = await orders(page);
	expect(moved.dom).not.toEqual(start);
	expect(moved.dom).toEqual(moved.seen);
	await page.keyboard.press("ArrowDown");
	await expect(buffer).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(buffer).toBeFocused();
	await expect(buffer).toHaveAttribute("aria-pressed", "false");
	expect((await orders(page)).dom).toEqual(start);
	await expect(status(page)).toHaveText(
		"Move cancelled. Safety buffer is back where it was.",
	);
	// Moved and put down: Tab goes on through the tiles in their new order.
	await page.keyboard.press("Space");
	await page.keyboard.press("ArrowRight");
	await page.keyboard.press("Space");
	await expect(status(page)).toContainText("Safety buffer put down.");
	const { dom } = await orders(page);
	const next = dom[dom.indexOf("buffer") + 1];
	await page.keyboard.press("Tab"); // the tile's ⋯ button
	await expect(
		page.locator(`li[data-tile="buffer"] [data-tile-menu]`),
	).toBeFocused();
	await page.keyboard.press("Tab");
	await expect(
		page.locator(`li[data-tile="${next}"] [data-tile-title]`),
	).toBeFocused();
});

test("nothing is dimmed while arranging: every tile's colours and opacity as in read mode", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1000 });
	await seed(page);
	await openMap(page);
	const look = () =>
		page.locator("li[data-tile]").evaluateAll((tiles) =>
			tiles.map((li) => {
				const card = li.querySelector("[data-tile-variant]") as HTMLElement;
				const s = getComputedStyle(card);
				let opacity = 1;
				for (let n: HTMLElement | null = card; n; n = n.parentElement)
					opacity *= Number(getComputedStyle(n).opacity);
				return `${li.dataset.tile} ${s.backgroundColor} ${s.color} ${opacity} ${s.filter}`;
			}),
		);
	const before = await look();
	await page.getByRole("button", { name: "Arrange tiles" }).click();
	expect(await look()).toEqual(before);
});

for (const prefix of ["", "/ms"] as const)
	test(`${prefix || "/en"}: 320px at 200% text: one column, nothing out of a tile and no sideways scroll, reading and arranging`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 800 });
		await setTextSize(page, 200);
		await seed(page);
		await openMap(page, prefix);
		await expect(page.locator("ul:has(> li[data-tile])")).toHaveAttribute(
			"data-columns",
			"1",
		);
		expect(await outOfTiles(page)).toEqual([]);
		await page.getByRole("button", { name: WORDS[prefix].start }).click();
		expect(await outOfTiles(page)).toEqual([]);
		// The ⋯ button sits at the bottom end on a phone, 44px at least.
		const menu = page.locator('li[data-tile="takehome"] [data-tile-menu]');
		const box = await menu.boundingBox();
		const tile = await page.locator('li[data-tile="takehome"]').boundingBox();
		expect(box && box.width >= 44 && box.height >= 44).toBe(true);
		expect(box && tile && box.y + box.height > tile.y + tile.height - 20).toBe(
			true,
		);
		// Hidden tiles on a phone too.
		await menu.click();
		await page.getByRole("menuitem", { name: WORDS[prefix].hide }).click();
		expect(await outOfTiles(page)).toEqual([]);
	});

for (const prefix of ["", "/ms"] as const)
	test(`${prefix || "/en"}: a tile picked at 900px, then 600px: put down and said, focus stays on it, the phone layout untouched (RE424-2)`, async ({
		page,
	}) => {
		const W = WORDS[prefix];
		const grid = page.locator("ul:has(> li[data-tile])");
		await page.setViewportSize({ width: 900, height: 900 });
		await seed(page);
		await openMap(page, prefix);
		await expect(grid).toHaveAttribute("data-columns", "3");
		await page.getByRole("button", { name: W.start }).click();
		const title = page.locator('li[data-tile="networth"] [data-tile-title]');
		await title.focus();
		await page.keyboard.press("Space");
		await page.keyboard.press("ArrowRight");
		// Past the move's own few frames of keeping focus, so what's checked below is the width
		// change's doing.
		await page.waitForTimeout(300);
		const moved = await page.evaluate(
			(key) => localStorage.getItem(key),
			LAYOUT_KEY,
		);
		await page.setViewportSize({ width: 600, height: 900 });
		await expect(grid).toHaveAttribute("data-columns", "2");
		await expect(title).toHaveAttribute("aria-pressed", "false");
		await expect(page.locator("[data-arrange-status]")).toContainText(
			prefix === "/ms"
				? `${W.networth} diletakkan kerana susunan petak berubah mengikut lebar skrin`
				: `${W.networth} put down, because the screen's width`,
		);
		await expect(title).toBeFocused();
		await page.keyboard.press("ArrowRight");
		await page.keyboard.press("Escape");
		expect(
			await page.evaluate((key) => localStorage.getItem(key), LAYOUT_KEY),
		).toBe(moved);
	});

test("the kept layout: hidden on phone only, drawn on desktop; read back on the next visit", async ({
	page,
}) => {
	await seed(page, {
		version: 1,
		phone: { order: [], hidden: ["owe"] },
		desktop: {
			order: [
				{ id: "tax", w: 2, h: 1 },
				{ id: "left", w: 2, h: 2 },
			],
			hidden: [],
		},
	});
	await page.setViewportSize({ width: 390, height: 900 });
	await openMap(page);
	await expect(page.locator('li[data-tile="owe"]')).toHaveCount(0);
	await page.setViewportSize({ width: 1440, height: 900 });
	await expect(page.locator("ul:has(> li[data-tile])")).toHaveAttribute(
		"data-columns",
		"4",
	);
	await expect(page.locator('li[data-tile="owe"]')).toHaveCount(1);
	const { dom, seen } = await orders(page);
	expect(dom[0]).toBe("tax");
	expect(dom).toEqual(seen);
	// The ⋯ button at the top end on desktop.
	await page.getByRole("button", { name: "Arrange tiles" }).click();
	const menu = await page
		.locator('li[data-tile="tax"] [data-tile-menu]')
		.boundingBox();
	const tile = await page.locator('li[data-tile="tax"]').boundingBox();
	expect(menu && tile && menu.y < tile.y + 20).toBe(true);
});

test("Left after commitments by size: 2x1 keeps the DSR scale with BNM's 60% line and leaves out the split bar, 2x2 shows them stacked (CR424-5)", async ({
	page,
}) => {
	await seed(page, {
		version: 1,
		phone: { order: [{ id: "left", w: 2, h: 1 }], hidden: [] },
		desktop: { order: [{ id: "left", w: 2, h: 1 }], hidden: [] },
	});
	await page.setViewportSize({ width: 1440, height: 900 });
	await openMap(page);
	const left = page.locator('li[data-tile="left"]');
	for (const width of [1440, 390]) {
		await page.setViewportSize({ width, height: 900 });
		await expect(left.locator("[data-rows]")).toHaveAttribute("data-rows", "1");
		await expect(left.locator('[data-picture="split"]')).toBeHidden();
		const scale = left.locator('[data-picture="scale"]');
		await expect(scale).toBeVisible();
		await expect(scale.getByText("BNM 60%")).toBeVisible();
		await expect(left.locator('[data-figure="dsr"]')).toBeVisible();
		await expect(left.locator('[data-figure="ndi"]')).toBeVisible();
		expect(await outOfTiles(page)).toEqual([]);
	}
	await page.evaluate((key) => localStorage.removeItem(key), LAYOUT_KEY);
	await page.reload();
	await page.getByRole("contentinfo").waitFor();
	await expect(left.locator("[data-rows]")).toHaveAttribute("data-rows", "2");
	await expect(left.locator('[data-picture="split"]')).toBeVisible();
	const [a, b] = [
		await left.locator('[data-picture="split"]').boundingBox(),
		await left.locator('[data-picture="scale"]').boundingBox(),
	];
	expect(a && b && b.y >= a.y + a.height).toBe(true);
});

for (const prefix of ["", "/ms"] as const)
	for (const width of [320, 390])
		test(`${prefix || "/en"}: ${width}px at 200% text: an open ⋯ menu fits the screen, no sideways scroll, no item cut off (QA424-2)`, async ({
			page,
		}) => {
			const W = WORDS[prefix];
			await page.setViewportSize({ width, height: 800 });
			await setTextSize(page, 200);
			await seed(page);
			await openMap(page, prefix);
			await page.getByRole("button", { name: W.start }).click();
			for (const tile of ["takehome", "tax"]) {
				await page.locator(`li[data-tile="${tile}"] [data-tile-menu]`).click();
				const menu = page.getByRole("menu");
				await menu.waitFor();
				await expect(
					menu.getByRole("menuitem", { name: W.later }),
				).toBeVisible();
				const found = await page.evaluate(() => {
					const out: string[] = [];
					const root = document.documentElement;
					if (root.scrollWidth > root.clientWidth)
						out.push(
							`page scrolls sideways by ${root.scrollWidth - root.clientWidth}px`,
						);
					const list = document.querySelector<HTMLElement>('[role="menu"]');
					if (!list) return ["no menu"];
					const panel = list.getBoundingClientRect();
					if (panel.left < 0 || panel.right > root.clientWidth)
						out.push(`menu from ${panel.left} to ${panel.right}`);
					for (const item of list.querySelectorAll<HTMLElement>(
						'[role^="menuitem"]',
					)) {
						const box = item.getBoundingClientRect();
						if (item.scrollWidth > item.clientWidth + 0.5)
							out.push(`${item.textContent}: wider than its item`);
						const range = document.createRange();
						range.selectNodeContents(item);
						for (const r of range.getClientRects())
							if (
								r.width > 0 &&
								(r.left < box.left - 0.5 ||
									r.right > box.right + 0.5 ||
									r.right > root.clientWidth + 0.5)
							)
								out.push(`${item.textContent}: cut off`);
					}
					return out;
				});
				expect(found).toEqual([]);
				await page.keyboard.press("Escape");
				await expect(menu).toHaveCount(0);
			}
		});

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);

for (const prefix of ["", "/ms"] as const)
	test(`${prefix || "/en"}: axe finds nothing in arrange mode, with a menu open and a tile hidden, light and dark`, async ({
		browser,
	}) => {
		test.setTimeout(120_000);
		const found: string[] = [];
		for (const theme of ["light", "dark"] as const)
			for (const [width, text] of [
				[1440, 100],
				[320, 200],
			] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width, height: 900 });
				await setTextSize(page, text);
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await seed(page);
				await openMap(page, prefix);
				const W = WORDS[prefix];
				await page.getByRole("button", { name: W.start }).click();
				await page.getByRole("button", { name: W.options(W.networth) }).click();
				await page.getByRole("menuitem", { name: W.hide }).click();
				await page.getByRole("button", { name: W.options(W.buffer) }).click();
				await page.getByRole("menu").waitFor();
				// Once the list has faded in: mid-fade, its text is checked at part opacity, and
				// axe finds low contrast that a person never sees settled (RE424-3).
				await page.evaluate(() =>
					Promise.all(
						document
							.getAnimations()
							.filter((a) => a.effect?.getTiming().iterations !== Infinity)
							.map((a) => a.finished),
					),
				);
				await page.addScriptTag({ content: AXE });
				const violations = await page.evaluate(async () => {
					const result = await (
						window as unknown as {
							axe: {
								run: (options: object) => Promise<{
									violations: { id: string; nodes: unknown[] }[];
								}>;
							};
						}
					).axe.run({
						runOnly: {
							type: "tag",
							values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
						},
					});
					return result.violations.map((v) => `${v.id} (${v.nodes.length})`);
				});
				for (const v of violations)
					found.push(`${theme} ${width}px ${text}%: ${v}`);
				await context.close();
			}
		expect(found).toEqual([]);
	});
