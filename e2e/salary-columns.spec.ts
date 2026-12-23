// Salary in rows from lg (#522, spec #521): the Details beside the breakdown, staying in view while
// it scrolls if they fit the window; then zakat beside the employer's part, the two cards that lead
// to other pages, and the method beside the sources. Below lg it's one column in the same order.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize } from "./page";
import { SALARY_LABELS } from "./words";

const PATHS = ["/salary", "/ms/salary"] as const;
const labels = (path: string) =>
	path.startsWith("/ms") ? SALARY_LABELS.ms : SALARY_LABELS.en;

/** Opens Salary on a return visit (saved Details), or empty, at a size and text size. */
async function open(
	page: Page,
	path: string,
	{
		width,
		height,
		textSize = 100,
		empty = false,
	}: { width: number; height: number; textSize?: number; empty?: boolean },
) {
	await page.setViewportSize({ width, height });
	await setTextSize(page, textSize);
	if (!empty)
		await page.addInitScript(
			([key, value]) => {
				if (sessionStorage.getItem("seeded")) return;
				sessionStorage.setItem("seeded", "1");
				localStorage.setItem(key, value);
			},
			[SALARY_KEY, savedRecord()],
		);
	await page.goto(path);
	await page.getByRole("contentinfo").waitFor();
	if (!empty)
		await expect(
			page.getByRole("region", { name: labels(path).takeHome }),
		).toBeVisible();
}

/** Your details, held in view in the first row's left side. */
const details = (page: Page) =>
	page.locator("main [data-slot='page-side-held']");
const position = (page: Page) =>
	details(page).evaluate((c) => getComputedStyle(c).position);
const top = (page: Page) =>
	details(page).evaluate((c) => c.getBoundingClientRect().top);
/** Every side of every row, in the page's order, with where it is on screen. */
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
const SPLITS = [
	["5", "7"],
	["6", "6"],
	["6", "6"],
	["5", "7"],
];

/** Scrolls by `y` with the wheel, as a person would, and waits until the page has moved. */
async function scrollBy(page: Page, y: number) {
	const from = await page.evaluate(() => window.scrollY);
	await page.mouse.wheel(0, y);
	await expect
		.poll(() => page.evaluate(() => window.scrollY))
		.toBeGreaterThan(from + y / 2);
}

for (const path of PATHS)
	for (const width of [1160, 1440, 1920])
		test(`${path} at ${width}px: four rows, each side level with the one beside it and in reading order`, async ({
			page,
		}) => {
			await open(page, path, { width, height: 900 });
			const all = await sides(page);
			expect(all.map((s) => s.span)).toEqual(SPLITS.flat());
			let end = 0;
			for (let i = 0; i < all.length; i += 2) {
				const [left, right] = [all[i], all[i + 1]];
				expect(left.top).toBe(right.top);
				expect(right.x - left.right).toBeGreaterThanOrEqual(31);
				// Under the row before, whichever of its sides is taller, and lined up at both edges.
				expect(left.top).toBeGreaterThanOrEqual(end + 23);
				expect(left.x).toBe(all[0].x);
				expect(right.right).toBe(all[1].right);
				end = Math.max(left.bottom, right.bottom);
			}
			expect(
				await page.evaluate(
					() =>
						document.documentElement.scrollWidth -
						document.documentElement.clientWidth,
				),
			).toBe(0);
		});

for (const path of PATHS)
	test(`${path} at 1440×900: the Details stay in view while the breakdown beside them scrolls, then go with their row`, async ({
		page,
	}) => {
		await open(page, path, { width: 1440, height: 900 });
		const { salary, takeHome } = labels(path);
		const field = page.getByRole("textbox", { name: salary });
		await expect(details(page)).toHaveAttribute("data-sticks");
		expect(await position(page)).toBe("sticky");
		await scrollBy(page, 350);
		await expect(
			page.getByRole("region", { name: takeHome }),
		).not.toBeInViewport();
		await expect(field).toBeInViewport({ ratio: 1 });
		// Stuck 2rem from the top.
		expect(await top(page)).toBeCloseTo(32, 0);
		// Past the row's end they've gone with it, so they cover nothing in the rows below.
		await scrollBy(page, 1200);
		await expect(field).not.toBeInViewport();
		const [left] = await sides(page);
		const held = await details(page).boundingBox();
		expect((held?.y ?? 0) + (held?.height ?? 0)).toBeLessThanOrEqual(
			left.bottom - (await page.evaluate(() => window.scrollY)) + 1,
		);
	});

test("/salary at 1440×900: the keyboard goes through the Details, then the breakdown's rows", async ({
	page,
}) => {
	await open(page, "/salary", { width: 1440, height: 900 });
	await page.getByRole("textbox", { name: "Monthly salary" }).focus();
	const seen: number[] = [];
	for (let i = 0; i < 40; i++) {
		const place = await page.evaluate(() =>
			[...document.querySelectorAll("main [data-span]")].findIndex((el) =>
				el.contains(document.activeElement),
			),
		);
		if (place < 0) break;
		if (seen.at(-1) !== place) seen.push(place);
		await page.keyboard.press("Tab");
	}
	// The employer's card (3) and the method (6) have nothing to focus.
	expect(seen).toEqual([0, 1, 2, 4, 5, 7]);
});

test("/salary at 1440×900: the breakdown is still one region in the browser's accessibility tree, holding its content", async ({
	page,
}) => {
	// From lg the section is display: contents, so what it holds are the page's rows. Chromium's own
	// tree, not Playwright's reading of the markup, must still have it as a named region, with every
	// row inside it (#417).
	await open(page, "/salary", { width: 1440, height: 900 });
	const cdp = await page.context().newCDPSession(page);
	const { nodes } = (await cdp.send("Accessibility.getFullAXTree")) as {
		nodes: {
			nodeId: string;
			childIds?: string[];
			role?: { value: string };
			name?: { value: string };
			ignored: boolean;
		}[];
	};
	const byId = new Map(nodes.map((n) => [n.nodeId, n]));
	/** Every node under `node`, ignored ones walked through, as the tree's own childIds give them. */
	const under = (node: (typeof nodes)[number]): typeof nodes =>
		(node.childIds ?? []).flatMap((id) => {
			const child = byId.get(id);
			return child ? [child, ...under(child)] : [];
		});
	const named = (role: string, name: string) => (n: (typeof nodes)[number]) =>
		!n.ignored && n.role?.value === role && n.name?.value === name;
	const breakdown = nodes.find(named("region", "Your breakdown"));
	expect(breakdown).toBeDefined();
	const inside = under(breakdown as (typeof nodes)[number]);
	expect(inside.some(named("region", "Take-home a month"))).toBe(true);
	expect(inside.some(named("heading", "Where your salary goes"))).toBe(true);
	expect(inside.some(named("region", "Sources"))).toBe(true);
	// And the Details aren't in it.
	expect(inside.some(named("region", "Your details"))).toBe(false);
});

for (const path of PATHS)
	test(`${path} at 1920×480 with 150% text: the Details are taller than the window can hold, so they scroll with the page`, async ({
		page,
	}) => {
		// 150% text keeps lg (72.5rem is 1740px).
		await open(page, path, { width: 1920, height: 480, textSize: 150 });
		const [left, right] = await sides(page);
		expect(right.x).toBeGreaterThan(left.right);
		expect(await position(page)).not.toBe("sticky");
		const before = await top(page);
		await scrollBy(page, 400);
		expect(before - (await top(page))).toBeGreaterThan(200);
	});

for (const path of PATHS)
	test(`${path} at 1159px: one column in the same order, and nothing sticks`, async ({
		page,
	}) => {
		await open(page, path, { width: 1159, height: 900 });
		const all = await sides(page);
		expect(all).toHaveLength(8);
		for (const [i, side] of all.entries()) {
			expect(side.x).toBe(all[0].x);
			if (i > 0) expect(side.top).toBeGreaterThan(all[i - 1].bottom);
		}
		expect(await position(page)).not.toBe("sticky");
	});

test("/salary crossing 1160px keeps the field in use, what's typed in it and the open year picker", async ({
	page,
}) => {
	await open(page, "/salary", { width: 1440, height: 900 });
	const year = page.getByRole("button", { name: /change the year/ });
	await year.click();
	const salary = page.getByRole("textbox", { name: "Monthly salary" });
	await salary.fill("7200");
	const held = details(page);
	await page.setViewportSize({ width: 1100, height: 900 });
	await expect(held).not.toHaveAttribute("data-sticks");
	await expect(salary).toBeFocused();
	await expect(salary).toHaveValue(/7,?200/);
	await expect(year).toHaveAttribute("aria-expanded", "true");
	await page.setViewportSize({ width: 1440, height: 900 });
	await expect(held).toHaveAttribute("data-sticks");
	await expect(salary).toBeFocused();
	await expect(year).toHaveAttribute("aria-expanded", "true");
});

test("/salary at 1440×790: choosing married makes the Details too tall to stay in view, and the choice stays on screen", async ({
	page,
}) => {
	await open(page, "/salary", { width: 1440, height: 790 });
	await expect(details(page)).toHaveAttribute("data-sticks");
	await scrollBy(page, 500);
	const married = page.getByRole("radio", {
		name: "Married, spouse works",
		exact: true,
	});
	await page.getByRole("radio", { name: "Single", exact: true }).focus();
	await page.keyboard.press("ArrowDown");
	await expect(details(page)).not.toHaveAttribute("data-sticks");
	await expect(married).toBeFocused();
	await expect(page.locator("label").filter({ has: married })).toBeInViewport();
});

for (const path of PATHS)
	test(`${path} empty at 1440px: the form beside the introduction and the sources, with no empty rows`, async ({
		page,
	}) => {
		await open(page, path, { width: 1440, height: 900, empty: true });
		const all = await sides(page);
		expect(all.map((s) => s.span)).toEqual(["5", "7"]);
		expect(all[0].top).toBe(all[1].top);
	});
