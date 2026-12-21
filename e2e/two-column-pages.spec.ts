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
	/**
	 * Below lg, the result's figure and the first input it comes before (the hero before the lists,
	 * as on phones): the pages whose result moves by width. The Simulator's doesn't.
	 */
	phoneOrder?: { result: string; input: string };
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
		phoneOrder: {
			result: "[data-figure=left-after]",
			input: "#commitment-add",
		},
	},
	{
		path: "/tax-relief",
		// With every relief paid (seedTaxRelief), Limits used makes the column too tall for a 900px
		// window, so it scrolls with the page: the last test below.
		seed: seedSalary,
		sticks: "result",
		headingAbove: false,
		phoneOrder: { result: "[data-figure=refund]", input: "[role=radiogroup]" },
	},
	{
		path: "/what-you-own",
		seed: (page) => seedSimulator(page),
		sticks: "result",
		headingAbove: false,
		phoneOrder: { result: "[data-figure=net-worth]", input: "#own-add" },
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
		if (!c.phoneOrder) return;
		// The phone's order: the result before the inputs, in the page and on the screen.
		const result = page.locator(`main ${c.phoneOrder.result}`).first();
		const input = page.locator(`main ${c.phoneOrder.input}`).first();
		expect(
			await result.evaluate(
				(a, b) =>
					Boolean(
						b &&
							a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING,
					),
				await input.elementHandle(),
			),
		).toBe(true);
		expect((await result.boundingBox())?.y ?? 0).toBeLessThan(
			(await input.boundingBox())?.y ?? 0,
		);
		// The layout switches at lg itself (72.5rem), not a step before it: at 1159px the result
		// and the rest aren't in their columns yet.
		await expect(page.locator("main [data-column=result]")).toHaveCount(0);
		await expect(page.locator("main [data-column=more]")).toHaveCount(0);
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

// Crossing lg as the window is resized (or the text zoomed) draws the result and the rest in their
// other place. What's focused in them stays focused, and an open "worked out" stays open
// (CR418-1): 1440 -> 1100 -> 1440, with focus in the result, then on a link in the rest.
const WORKED_OUT: Record<string, string> = {
	"/tax-relief": "How this is worked out",
	"/ms/tax-relief": "Cara ia dikira",
	"/what-you-own": "How it's worked out",
	"/ms/what-you-own": "Cara ia dikira",
};

/**
 * A link in the rest that's there at every width (the CCRIS card's are only from lg). What you own's
 * rest has none with these details; its "How it's worked out" is the rest's check.
 */
const MORE_LINK: Record<string, string> = {
	"/commitments": "a[href^='https://www.akpk']",
	"/tax-relief": "a[href^='https://www.hasil.gov.my']",
};

/** The focused element as a person would know it again: its text, target and open state. */
const focused = (page: Page) =>
	page.evaluate(() => {
		const el = document.activeElement;
		return el === document.body || !el
			? null
			: {
					text: el.textContent?.trim() ?? "",
					href: el.getAttribute("href"),
					expanded: el.getAttribute("aria-expanded"),
					column: el.closest("[data-column]")?.getAttribute("data-column"),
				};
	});

async function crossLg(
	page: Page,
	expected: Awaited<ReturnType<typeof focused>>,
) {
	await page.setViewportSize({ width: 1100, height: 900 });
	await expect(page.locator("main [data-column=result]")).toHaveCount(0);
	expect({ ...(await focused(page)), column: undefined }).toEqual({
		...expected,
		column: undefined,
	});
	await page.setViewportSize({ width: 1440, height: 900 });
	await expect(page.locator("main [data-column=result]")).toHaveCount(1);
	expect(await focused(page)).toEqual(expected);
}

for (const c of CASES.filter((c) => c.phoneOrder))
	test(`${c.path}: crossing lg and back keeps the focus, and what's open, in the blocks that move`, async ({
		page,
	}) => {
		await open(page, c, 1440);
		const name = WORKED_OUT[c.path];
		if (name) {
			const trigger = page.getByRole("button", { name, exact: true });
			await trigger.click();
			await expect(trigger).toHaveAttribute("aria-expanded", "true");
			await expect(trigger).toBeFocused();
			const before = await focused(page);
			expect(before?.expanded).toBe("true");
			await crossLg(page, before);
		}
		// A link in the rest, under the inputs (a source, or Where to learn more's), where the page
		// has one at every width; and the result's own link, if it has one.
		const more = MORE_LINK[c.path.replace("/ms", "")];
		const links = [
			...(more
				? [page.locator(`main [data-column=more] ${more}`).first()]
				: []),
			...(await page.locator("main [data-column=result] a[href]").all()).slice(
				0,
				1,
			),
		];
		for (const link of links) {
			await link.focus();
			const before = await focused(page);
			expect(before?.column).toMatch(/^(result|more)$/);
			await crossLg(page, before);
		}
	});
