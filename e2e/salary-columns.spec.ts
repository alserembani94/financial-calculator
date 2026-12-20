// Salary in two columns from lg (#417, spec #415 "Wider layout"): the Details on the left, the
// take-home on the right in a column that stays in view while the Details and the cards under
// them scroll, only while it fits the window. Below lg it's one column, as before. Reading and
// keyboard order are Details, take-home, the rest, at every width.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize } from "./page";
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
	await setTextSize(page, textSize);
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
	await expect(
		page.getByRole("region", { name: labels(path).takeHome }),
	).toBeVisible();
}

const column = (page: Page) => page.locator("[data-column='result']");
const position = (page: Page) =>
	column(page).evaluate((c) => getComputedStyle(c).position);
const top = (page: Page) =>
	column(page).evaluate((c) => c.getBoundingClientRect().top);

/** Scrolls by `y` with the wheel, as a person would, and waits until the page has moved. */
async function scrollBy(page: Page, y: number) {
	const from = await page.evaluate(() => window.scrollY);
	await page.mouse.wheel(0, y);
	await expect
		.poll(() => page.evaluate(() => window.scrollY))
		.toBeGreaterThan(from + y / 2);
}

for (const path of PATHS) {
	test(`${path} at 1440×900: the take-home stays in view while the Details and the cards under them scroll`, async ({
		page,
	}) => {
		await open(page, path, { width: 1440, height: 900 });
		const { salary, takeHome } = labels(path);
		const field = page.getByRole("textbox", { name: salary });
		const result = page.getByRole("region", { name: takeHome });
		// Side by side: the take-home to the right of the Details, its top level with theirs.
		const [f, r] = [await field.boundingBox(), await result.boundingBox()];
		expect(r && f && r.x).toBeGreaterThan((f?.x ?? 0) + (f?.width ?? 0));
		expect(await position(page)).toBe("sticky");

		await scrollBy(page, 1500);
		await expect(field).not.toBeInViewport();
		await expect(result).toBeInViewport({ ratio: 1 });
		// Stuck 2rem from the top.
		expect(await top(page)).toBeCloseTo(32, 0);
		// The cards under the Details are what's in view, all on the left: nothing scrolls under
		// the take-home's column.
		const columnLeft = (await column(page).boundingBox())?.x ?? 0;
		const others = await page.evaluate((name) => {
			const inView = [...document.querySelectorAll("main h2")].filter((h) => {
				const r = h.getBoundingClientRect();
				return (
					r.bottom > 0 && r.top < window.innerHeight && h.textContent !== name
				);
			});
			return inView.map((h) => h.getBoundingClientRect().right);
		}, takeHome);
		expect(others.length).toBeGreaterThan(0);
		for (const right of others) expect(right).toBeLessThan(columnLeft);
	});
}

test("/salary at 1440×900: reading and keyboard order are the Details, the take-home, then the rest", async ({
	page,
}) => {
	await open(page, "/salary", { width: 1440, height: 900 });
	await page.getByRole("textbox", { name: "Monthly salary" }).focus();
	const seen: string[] = [];
	for (let i = 0; i < 40; i++) {
		const place = await page.evaluate(
			() =>
				(document.activeElement?.closest("[data-column]") as HTMLElement | null)
					?.dataset.column ?? "outside",
		);
		if (seen.at(-1) !== place) seen.push(place);
		if (place === "outside" && seen.includes("more")) break;
		await page.keyboard.press("Tab");
	}
	expect(seen.slice(0, 3)).toEqual(["inputs", "result", "more"]);
	// And the markup is in that order, so a screen reader reads it so.
	const order = await page.evaluate(() =>
		[...document.querySelectorAll<HTMLElement>("main [data-column]")].map(
			(c) => c.dataset.column,
		),
	);
	expect(order).toEqual(["inputs", "result", "more"]);
});

test("/salary at 1440×900: the breakdown is still one region in the browser's accessibility tree", async ({
	page,
}) => {
	// From lg the section is display: contents, so its two parts are the page's columns. Chromium's
	// own tree, not Playwright's reading of the markup, must still have it as a named region.
	await open(page, "/salary", { width: 1440, height: 900 });
	const cdp = await page.context().newCDPSession(page);
	const { nodes } = (await cdp.send("Accessibility.getFullAXTree")) as {
		nodes: {
			role?: { value: string };
			name?: { value: string };
			ignored: boolean;
		}[];
	};
	const regions = nodes
		.filter((n) => !n.ignored && n.role?.value === "region")
		.map((n) => n.name?.value);
	expect(regions).toContain("Your breakdown");
	expect(regions).toContain("Take-home a month");
});

for (const path of PATHS)
	test(`${path} at 1920×480 with 150% text: the take-home is taller than the window can hold with 2rem to spare, so it scrolls with the page`, async ({
		page,
	}) => {
		// 150% text keeps lg (72.5rem is 1740px); the column is about 415px, over 480 − 4rem (96px).
		await open(page, path, { width: 1920, height: 480, textSize: 150 });
		const inputs = await page.locator("[data-column='inputs']").boundingBox();
		const result = await column(page).boundingBox();
		expect(result?.x).toBeGreaterThan((inputs?.x ?? 0) + (inputs?.width ?? 0));
		expect(await position(page)).not.toBe("sticky");
		const before = await top(page);
		await scrollBy(page, 400);
		const after = await top(page);
		// Moved with the page, and each part of it can be brought into view.
		expect(before - after).toBeGreaterThan(200);
		const last = column(page).locator(":scope > *").last();
		await last.scrollIntoViewIfNeeded();
		await expect(last).toBeInViewport();
	});

for (const path of PATHS)
	test(`${path} at 1159px: one column, the Details then the take-home, and nothing of it sticks`, async ({
		page,
	}) => {
		await open(page, path, { width: 1159, height: 900 });
		const { takeHome } = labels(path);
		const details = await page.locator("[data-column='inputs']").boundingBox();
		const result = await page
			.getByRole("region", { name: takeHome })
			.boundingBox();
		expect(result?.y).toBeGreaterThan(
			(details?.y ?? 0) + (details?.height ?? 0),
		);
		expect(await position(page)).not.toBe("sticky");
		expect(
			await page
				.locator("[data-column='inputs']")
				.evaluate((c) => getComputedStyle(c).position),
		).not.toBe("sticky");
	});
