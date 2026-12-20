// Commitments, Tax relief, What you own and the Simulator in two columns from lg (#418, spec #415
// "Wider layout"): the inputs on the left, the result on the right, and one column that stays in
// view while the page scrolls. On Commitments, Tax relief and What you own that's the result, while
// it fits the window; on the Simulator it's the settings, as before (#284, 6). Below lg each page is
// one column, as before. Reading and keyboard order are the inputs, then the result.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize, sideways } from "./page";
import { seedSimulator } from "./simulator";
import { seedTaxRelief } from "./tax";

interface Case {
	path: string;
	/** Puts a person's saved details in storage, so the page has figures. */
	seed: (page: Page) => Promise<unknown>;
	/** The one column that stays in view. */
	sticks: "inputs" | "result";
	/** Whether the page's heading is in the inputs column, or above both. */
	headingAbove: boolean;
}

/** A saved salary alone: Tax relief's result and Limits used for what Salary counts. */
const seedSalary = (page: Page) =>
	page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
		SALARY_KEY,
		savedRecord(),
	] as const);

const BASE: Case[] = [
	{
		path: "/commitments",
		seed: seedTaxRelief,
		sticks: "result",
		headingAbove: false,
	},
	{
		path: "/tax-relief",
		// With every relief paid (seedTaxRelief), Limits used makes the column too tall for a 900px
		// window, so it scrolls with the page: the last test below.
		seed: seedSalary,
		sticks: "result",
		headingAbove: false,
	},
	{
		path: "/what-you-own",
		seed: (page) => seedSimulator(page),
		sticks: "result",
		headingAbove: false,
	},
	{
		path: "/simulator",
		seed: (page) => seedSimulator(page),
		sticks: "inputs",
		headingAbove: true,
	},
];
const CASES = BASE.flatMap((c) => [c, { ...c, path: `/ms${c.path}` }]);

async function open(page: Page, c: Case, width: number, height = 900) {
	await c.seed(page);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.setViewportSize({ width, height });
	await page.goto(c.path);
	await page.getByRole("contentinfo").waitFor();
	await page.evaluate(() => document.fonts.ready);
}

const box = (page: Page, column: "inputs" | "result") =>
	page.locator(`main [data-column='${column}']`).evaluate((el) => {
		const r = el.getBoundingClientRect();
		return { x: r.x, y: r.y, right: r.right, top: r.top, bottom: r.bottom };
	});

/** Everything in the page's main that is `position: sticky`, by its column (or tag). */
const stuck = (page: Page) =>
	page.evaluate(() =>
		[...document.querySelectorAll<HTMLElement>("main, main *")]
			.filter((el) => getComputedStyle(el).position === "sticky")
			.map((el) => el.dataset.column ?? el.tagName.toLowerCase()),
	);

/** Scrolls by `y` with the wheel, as a person would, and waits until the page has moved. */
async function scrollBy(page: Page, y: number) {
	const from = await page.evaluate(() => window.scrollY);
	await page.mouse.wheel(0, y);
	await expect
		.poll(() => page.evaluate(() => window.scrollY))
		.toBeGreaterThan(from + y / 2);
	// Until it stops.
	let last = -1;
	await expect
		.poll(async () => {
			const now = await page.evaluate(() => window.scrollY);
			const still = now === last;
			last = now;
			return still;
		})
		.toBe(true);
}

for (const c of CASES) {
	test(`${c.path} at 1440×900: inputs on the left, the result beside them, and only the ${c.sticks} stays in view`, async ({
		page,
	}) => {
		await open(page, c, 1440);
		const inputs = await box(page, "inputs");
		const result = await box(page, "result");
		// Two columns, level, the result on the right.
		expect(result.x).toBeGreaterThanOrEqual(inputs.right + 16);
		expect(Math.abs(result.y - inputs.y)).toBeLessThan(2);
		// Inputs first in the page's order, so first to the keyboard and a screen reader.
		expect(
			await page.evaluate(() => {
				const [a, b] = ["inputs", "result"].map((c) =>
					document.querySelector(`main [data-column='${c}']`),
				);
				return Boolean(
					a &&
						b &&
						a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING,
				);
			}),
		).toBe(true);
		const h1 = page.getByRole("heading", { level: 1 });
		expect(
			await h1.evaluate(
				(el) => el.closest("[data-column]")?.getAttribute("data-column") ?? "",
			),
		).toBe(c.headingAbove ? "" : "inputs");
		// One sticky column, the right one.
		expect(await stuck(page)).toEqual([c.sticks]);
		// Scrolled down, that column is whole in view, 2rem from the top; the other has moved.
		await scrollBy(page, 400);
		const held = await box(page, c.sticks);
		const other = await box(page, c.sticks === "result" ? "inputs" : "result");
		expect(Math.abs(held.top - 32)).toBeLessThan(1);
		expect(held.bottom).toBeLessThanOrEqual(900);
		expect(other.top).toBeLessThan(0);
		expect(await sideways(page)).toBe(0);
	});

	test(`${c.path}: nothing runs sideways at 1160, 1360 and 1440px`, async ({
		page,
	}) => {
		for (const width of [1160, 1360, 1440]) {
			await open(page, c, width);
			expect(await sideways(page), `${width}px`).toBe(0);
			// Still two columns at every one of them.
			const inputs = await box(page, "inputs");
			const result = await box(page, "result");
			expect(result.x, `${width}px`).toBeGreaterThan(inputs.right);
		}
	});

	test(`${c.path} at 1159px: one column, nothing sticks`, async ({ page }) => {
		await open(page, c, 1159);
		expect(await stuck(page)).toEqual([]);
		// Every block of the main starts at the same left edge: one column.
		const lefts = await page.evaluate(() =>
			[
				...document.querySelectorAll<HTMLElement>(
					"main > *, main [data-column] > *",
				),
			]
				.filter((el) => el.getBoundingClientRect().height > 0)
				.filter((el) => getComputedStyle(el).position !== "absolute")
				.map((el) => Math.round(el.getBoundingClientRect().x)),
		);
		expect(new Set(lefts).size).toBe(1);
		expect(await sideways(page)).toBe(0);
	});
}

// A result column taller than the window scrolls with the page (WCAG 2.4.11): Tax relief with
// every relief paid, and each page at 1920px wide with 150% text (lg is a rem query, so 200% text
// at 1440px isn't lg) and a short window.
for (const path of ["/tax-relief", "/ms/tax-relief"])
	test(`${path} at 1440×900 with every relief paid: Limits used makes the result too tall to stick, so it moves with the page`, async ({
		page,
	}) => {
		await open(
			page,
			{ path, seed: seedTaxRelief, sticks: "result", headingAbove: false },
			1440,
		);
		expect((await box(page, "result")).x).toBeGreaterThan(
			(await box(page, "inputs")).right,
		);
		expect(await stuck(page)).toEqual([]);
		const before = (await box(page, "result")).top;
		await scrollBy(page, 400);
		expect((await box(page, "result")).top).toBeLessThan(before - 300);
	});

for (const c of CASES.filter((c) => c.sticks === "result"))
	test(`${c.path} at 1920×480 with 150% text: the result is too tall to stick, so it moves with the page`, async ({
		page,
	}) => {
		await setTextSize(page, 150);
		await open(page, c, 1920, 480);
		const inputs = await box(page, "inputs");
		const result = await box(page, "result");
		expect(result.x).toBeGreaterThan(inputs.right);
		expect(await stuck(page)).toEqual([]);
		await expect(
			page.locator("main [data-column='result']"),
		).not.toHaveAttribute("data-sticks");
		const before = (await box(page, "result")).top;
		await scrollBy(page, 300);
		expect((await box(page, "result")).top).toBeLessThan(before - 150);
	});
