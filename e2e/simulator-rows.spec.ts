// The Simulator in rows from lg (#526, #527; spec #521): the settings, narrow and in view, beside the
// figure, the chart and what's in it; then EPF's benchmarks beside the figures by age. Below lg it's
// one column in the same order.

import type { Page } from "@playwright/test";
import { axeViolations } from "./axe";
import { expect, test } from "./fixtures";
import { fixClock, setTextSize, sideways } from "./page";
import { SIMULATOR_ITEMS, seedSimulator } from "./simulator";

/** EPF, a bank account and a house, and a unit trust, which has no rate to project at. */
const ITEMS = [
	// EPF savings of RM 1,250,000.00, so the table is measured with long amounts.
	{
		...SIMULATOR_ITEMS[0],
		epf: { persaraan: 100_000_000, sejahtera: 25_000_000, fleksibel: 0 },
	},
	...SIMULATOR_ITEMS.slice(1),
	{
		id: 4,
		kind: "unittrust",
		name: "",
		asAt: "2026-12",
		units: "100",
		price: "2",
	},
];

async function open(page: Page, path: string, width: number, retire = 60) {
	await fixClock(page);
	await seedSimulator(page, { items: ITEMS, settings: { retire } });
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.setViewportSize({ width, height: 900 });
	await page.goto(path);
	await page.locator('[data-chart="projection"]').waitFor();
	await page.evaluate(() => document.fonts.ready);
}

/** Every side of every row, in the page's order, with where it is on the page. */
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
/** How far a list's table runs past its box, so it scrolls sideways. */
const past = (page: Page) =>
	page
		.locator("[data-parts] table")
		.evaluate(
			(el) =>
				(el.parentElement?.scrollWidth ?? 0) -
				(el.parentElement?.clientWidth ?? 0),
		);

for (const [path, width] of [
	["/simulator", 1160],
	["/ms/simulator", 1160],
	["/simulator", 1360],
	["/ms/simulator", 1440],
] as const)
	test(`${path} at ${width}px: rows side by side, only the settings stick, and both tables fit`, async ({
		page,
	}) => {
		await open(page, path, width);
		const [title, settings, result, benchmarks, byAge, ...rest] =
			await sides(page);
		expect(rest).toEqual([]);
		expect(
			[title, settings, result, benchmarks, byAge].map((s) => s.span),
		).toEqual([12, 4, 8, 5, 7]);
		for (const [left, right, above] of [
			[settings, result, title],
			[benchmarks, byAge, result],
		]) {
			expect(Math.abs(left.top - right.top)).toBeLessThan(1);
			expect(left.top).toBeGreaterThanOrEqual(above.bottom);
			expect(right.x - left.right).toBeGreaterThanOrEqual(31);
		}
		expect(
			await page
				.locator("main *")
				.evaluateAll((all) =>
					all
						.filter((el) => getComputedStyle(el).position === "sticky")
						.map((el) => el.getAttribute("data-slot")),
				),
		).toEqual(["page-side-held"]);
		expect(await past(page)).toBeLessThanOrEqual(0);
		await expect(page.locator("[data-by-age] [tabindex]")).toHaveCount(0);
		expect(await sideways(page)).toBe(0);
	});

test("/simulator at 1440px, retiring at 55: no benchmarks, so By age takes the full row", async ({
	page,
}) => {
	await open(page, "/simulator", 1440, 55);
	expect((await sides(page)).map((s) => s.span)).toEqual([12, 4, 8, 12]);
});

test("/simulator: other numbers open across the table under their row, and stay open and focused across 1160px (#527)", {
	tag: "@safari",
}, async ({ page }) => {
	await open(page, "/simulator", 1160);
	const row = page.locator('[data-row="2"]');
	const button = row.getByRole("button");
	await button.click();
	await expect(button).toHaveAttribute("aria-expanded", "true");
	const fields = row.getByRole("group", { name: /^Try other numbers here/ });
	const table = page.locator("[data-parts] table");
	const [f, t, r] = [
		await fields.boundingBox(),
		await table.boundingBox(),
		await row.getByRole("rowheader").boundingBox(),
	];
	if (!f || !t || !r) throw new Error("not on the page");
	expect(Math.abs(f.width - t.width)).toBeLessThan(2);
	expect(f.y).toBeGreaterThan(r.y + r.height);
	const rate = row.getByRole("textbox", { name: "Rate a year" });
	await rate.fill("5");
	await page.setViewportSize({ width: 1159, height: 900 });
	await expect(rate).toBeFocused();
	await expect(rate).toHaveValue("5");
	// One column, in the same order.
	expect(new Set((await sides(page)).map((s) => s.x)).size).toBe(1);
	expect(
		await page
			.locator("main *")
			.evaluateAll(
				(all) =>
					all.filter((el) => getComputedStyle(el).position === "sticky").length,
			),
	).toBe(0);
	await page.setViewportSize({ width: 1160, height: 900 });
	await expect(rate).toBeFocused();
	await expect(button).toHaveAttribute("aria-expanded", "true");
});

// At some of these sizes By age's table is wider than its card, so it scrolls, and a keyboard has to reach
// it (axe's scrollable-region-focusable, #480).
test.describe("larger text", () => {
	// axe is added to the page as a script, which the site's own policy refuses.
	test.use({ bypassCSP: true });
	for (const [width, textSize, path, scrolling] of [
		[700, 150, "/simulator", 1],
		[700, 200, "/ms/simulator", 0],
		[850, 200, "/simulator", 0],
		[1000, 150, "/ms/simulator", 0],
		[1000, 200, "/simulator", 1],
	] as const)
		test(`${path} at ${width}px with ${textSize}% text: what scrolls sideways can be focused and has a name (#480)`, async ({
			page,
		}) => {
			await setTextSize(page, textSize);
			await open(page, path, width);
			let found = 0;
			for (const box of await page
				.locator("[data-by-age] table, [data-parts] table")
				.locator("..")
				.all()) {
				const scrolls = await box.evaluate(
					(el) =>
						el.scrollWidth > el.clientWidth &&
						getComputedStyle(el).overflowX === "auto",
				);
				if (scrolls) {
					found++;
					await expect(box).toHaveAttribute("tabindex", "0");
					await expect(box).toHaveAccessibleName(/\S/);
				} else await expect(box).not.toHaveAttribute("tabindex");
			}
			expect(found).toBe(scrolling);
			expect(await sideways(page)).toBe(0);
			expect(await axeViolations(page)).toEqual([]);
		});
});
