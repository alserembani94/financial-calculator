// Salary in rows from lg (#522, spec #521): the Details beside the breakdown, staying in view while
// it scrolls if they fit the window; then zakat beside the employer's part, the two cards that lead
// to other pages, and the method beside the sources. Below lg it's one column in the same order.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, scrollBy, seedOnce, setTextSize, sideways } from "./page";
import { SALARY_LABELS } from "./words";

const PATHS = ["/salary", "/ms/salary"] as const;
const labels = (path: string) =>
	path.startsWith("/ms") ? SALARY_LABELS.ms : SALARY_LABELS.en;

/** Opens Salary on a return visit (saved Details), at a size and text size. */
async function open(
	page: Page,
	path: string,
	{
		width,
		height,
		textSize = 100,
	}: { width: number; height: number; textSize?: number },
) {
	await page.setViewportSize({ width, height });
	// Only Chromium can set the text size, and the @safari tests keep the usual one.
	if (textSize !== 100) await setTextSize(page, textSize);
	await seedOnce(page, SALARY_KEY, savedRecord());
	await page.goto(path);
	await page.getByRole("contentinfo").waitFor();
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

// 1160px is where the rows start, so where their sides are narrowest: in both languages.
for (const path of PATHS)
	test(`${path} at 1160px: four rows, their sides level, in reading order`, {
		tag: "@safari",
	}, async ({ page }) => {
		await open(page, path, { width: 1160, height: 900 });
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
		expect(await sideways(page)).toBe(0);
	});

test("the Details stay in view while the breakdown scrolls, then go with their row", {
	tag: "@safari",
}, async ({ page }) => {
	await open(page, "/salary", { width: 1440, height: 900 });
	const field = page.getByRole("textbox", { name: "Monthly salary" });
	expect(await position(page)).toBe("sticky");
	await scrollBy(page, 350);
	await expect(
		page.getByRole("region", { name: labels("/salary").takeHome }),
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

test("the breakdown is one region in the browser's accessibility tree, holding its content", async ({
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

test("with 150% text in a short window, the Details are too tall to stay in view, so they scroll away", async ({
	page,
}) => {
	// 150% text keeps lg (72.5rem is 1740px).
	await open(page, "/salary", { width: 1920, height: 480, textSize: 150 });
	const [left, right] = await sides(page);
	expect(right.x).toBeGreaterThan(left.right);
	expect(await position(page)).not.toBe("sticky");
	const before = await top(page);
	await scrollBy(page, 400);
	expect(before - (await top(page))).toBeGreaterThan(200);
});

test("at 1159px it's one column in the same order, and nothing sticks", async ({
	page,
}) => {
	await open(page, "/salary", { width: 1159, height: 900 });
	const all = await sides(page);
	expect(all).toHaveLength(8);
	for (const [i, side] of all.entries()) {
		expect(side.x).toBe(all[0].x);
		if (i > 0) expect(side.top).toBeGreaterThan(all[i - 1].bottom);
	}
	expect(await position(page)).not.toBe("sticky");
});

test("crossing 1160px keeps the field in use, what's typed in it and the open year picker", {
	tag: "@safari",
}, async ({ page }) => {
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

test("choosing married makes the Details too tall to stay in view, and the choice stays on screen", async ({
	page,
}) => {
	// 910: "Add other pay" (#567) and the line to Pay changes (#586) made the Details taller.
	await open(page, "/salary", { width: 1440, height: 910 });
	await expect(details(page)).toHaveAttribute("data-sticks");
	// Far enough that the choice's own place in the page is above the window.
	await scrollBy(page, 700);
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
