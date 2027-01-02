// An article page's final layout in a real browser (#167): the details beside the text on
// laptops and under it on phones, "On this page" in the panel on laptops and above the body on
// phones (owner-questions Q13), following a heading on this page, and the text staying put when
// the app's header arrives over the shell (CR165-1).

import type { Browser, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const PATHS = [
	"/articles/belanjawan-2027",
	"/ms/articles/belanjawan-2027",
] as const;

/** A page at a browser text size, with JavaScript on (the app) or off (the shell alone). */
async function open(
	browser: Browser,
	path: string,
	textSize: number,
	js: boolean,
): Promise<Page> {
	const context = await browser.newContext({ javaScriptEnabled: js });
	const page = await context.newPage();
	const cdp = await context.newCDPSession(page);
	await cdp.send("Page.enable");
	await cdp.send("Page.setFontSizes", {
		fontSizes: {
			standard: Math.round((16 * textSize) / 100),
			fixed: Math.round((13 * textSize) / 100),
		},
	});
	await page.goto(path);
	if (js) await page.getByRole("contentinfo").waitFor();
	await page.evaluate(() => document.fonts.ready);
	return page;
}

const h1Top = (page: Page) =>
	page.evaluate(
		() => document.querySelector("h1")?.getBoundingClientRect().top,
	);

for (const path of PATHS)
	for (const [textSize, widths] of [
		// Where the phone header wraps onto a second row, step by step, and either side of it.
		[
			100,
			[
				300, 320, 330, 334, 336, 338, 340, 342, 344, 346, 348, 350, 360, 375,
				768, 1280,
			],
		],
		[
			200,
			[
				320, 375, 640, 660, 664, 668, 672, 676, 680, 684, 688, 692, 700, 768,
				1280,
			],
		],
	] as const)
		test(`${path}, ${textSize}% text: the h1 doesn't move when the app's header arrives (CR165-1)`, async ({
			browser,
		}) => {
			const shell = await open(browser, path, textSize, false);
			const app = await open(browser, path, textSize, true);
			const moved: string[] = [];
			for (const width of widths) {
				await shell.setViewportSize({ width, height: 800 });
				await app.setViewportSize({ width, height: 800 });
				const [before, after] = [await h1Top(shell), await h1Top(app)];
				expect(before).toBeGreaterThan(0);
				if (before !== after) moved.push(`${width}px: ${before} to ${after}`);
			}
			expect(moved).toEqual([]);
			await shell.context().close();
			await app.context().close();
		});

for (const path of PATHS)
	test(`${path}: the details sit beside the text on a laptop and under it on a phone; "On this page" in the panel on a laptop, above the body on a phone`, async ({
		page,
	}) => {
		const ms = path.startsWith("/ms");
		const contents = ms ? "Kandungan" : "On this page";
		const panel = ms
			? ["Belum berkuat kuasa", "Oleh Atif", contents, "Sumber"]
			: ["Not in effect yet", "By Atif", contents, "Sources"];
		for (const width of [1160, 375]) {
			const laptop = width >= 1160;
			await page.setViewportSize({ width, height: 900 });
			await page.goto(path);
			await page.getByRole("contentinfo").waitFor();
			const box = await page.evaluate(() => {
				const [column, details] = (
					document.querySelector("article") as HTMLElement
				).children;
				const a = column.getBoundingClientRect();
				const b = details.getBoundingClientRect();
				// Only what's drawn: each copy of "On this page" is display: none at the other's widths.
				const shown = (parent: Element) =>
					[...parent.children]
						.filter((c) => c.getClientRects().length > 0)
						.map((c) => c.textContent ?? "");
				return {
					beside: b.left >= a.right && b.top < a.bottom,
					under: b.top >= a.bottom,
					column: shown(column).slice(0, 3),
					details: shown(details),
				};
			});
			// Laptop (lg, 72.5rem) and wider: a panel beside the text; narrower, after it.
			expect(box.beside, `${width}px beside`).toBe(laptop);
			expect(box.under, `${width}px under`).toBe(!laptop);
			const order = laptop ? panel : panel.filter((p) => p !== contents);
			expect(
				box.details.map((p, i) => p.startsWith(order[i])),
				`${width}px details`,
			).toEqual(order.map(() => true));
			// The column: the header, then, on a phone, "On this page", then the body.
			expect(
				box.column.map((p) => p.startsWith(contents)),
				`${width}px column`,
			).toEqual([false, !laptop, false]);
			// Screen readers and the tab order meet one "On this page".
			await expect(
				page.getByRole("navigation", { name: contents }),
			).toHaveCount(1);
			// The h1, then the update note, then "In short", then the body.
			const header = page.locator("article header");
			await expect(header.locator("> *")).toHaveCount(3);
			await expect(header.locator("> h1")).toBeVisible();
			await expect(header.locator("> section h2")).toHaveText(
				ms ? "Ringkasnya" : "In short",
			);
		}
	});

test('"On this page" goes to a heading on this page, keeps the app, and starts the next Tab there', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/articles/belanjawan-2027");
	await page.getByRole("contentinfo").waitFor();
	await page.evaluate(() => {
		(window as unknown as { article: Element | null }).article =
			document.querySelector("article");
	});
	const contents = page.getByRole("navigation", { name: "On this page" });
	await contents
		.getByRole("link", { name: "What it means in ringgit" })
		.focus();
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(
		/\/articles\/belanjawan-2027#what-it-means-in-ringgit$/,
	);
	const top = await page.evaluate(
		() =>
			document
				.getElementById("what-it-means-in-ringgit")
				?.getBoundingClientRect().top,
	);
	expect(top).toBeGreaterThanOrEqual(0);
	expect(top).toBeLessThan(40);
	// The same page: no reload, no new route.
	expect(
		await page.evaluate(
			() =>
				(window as unknown as { article: Element | null }).article ===
				document.querySelector("article"),
		),
	).toBe(true);
	// Tab goes on from the heading: to the table's box, the section's first stop.
	await page.keyboard.press("Tab");
	await expect(page.getByRole("region", { name: "Table" })).toBeFocused();
	// Back returns to the top of the article, on the same page.
	await page.goBack();
	await expect(page).toHaveURL(/\/articles\/belanjawan-2027$/);
	await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
});
