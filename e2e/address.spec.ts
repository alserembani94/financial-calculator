// The Salary screen's own address (#29). Cloudflare answers / with a 302 before the app runs;
// that, and a browser visit to /, are checked in headers.spec.ts's wrangler block. Here: the
// app's own redirect, for a navigation to / inside the app.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const salary = { name: "Monthly salary" } as const;

test("a navigation to / inside the app lands on /salary without a reload", async ({
	page,
}) => {
	await page.goto("/salary");
	await page.getByRole("textbox", salary).fill("5000");
	// Marks this document: a reload would lose it, and the field's value with it.
	await page.evaluate(() => {
		(window as unknown as { stayed: boolean }).stayed = true;
		history.pushState(null, "", "/");
		dispatchEvent(new PopStateEvent("popstate"));
	});
	await expect(page).toHaveURL(/\/salary$/);
	expect(
		await page.evaluate(
			() => (window as unknown as { stayed?: boolean }).stayed,
		),
	).toBe(true);
	// The value as typed, still focused: a reload would have emptied the field.
	await expect(page.getByRole("textbox", salary)).toHaveValue("5000");
});

// Your map's own address (#88, #94): /map opens there with its own title, and its links to and
// from Salary move inside the app, so nothing entered is lost to a reload.

/** Marks this document: a reload would lose the mark. */
const mark = (page: Page) =>
	page.evaluate(() => {
		(window as unknown as { stayed: boolean }).stayed = true;
	});
const stayed = (page: Page) =>
	page.evaluate(() => (window as unknown as { stayed?: boolean }).stayed);

const MAP_TITLE = "Your map: EPF retirement savings at 60 · Petawang";

test("/map opens at /map with its own title, and Add your salary goes to /salary in the app", async ({
	page,
}) => {
	await page.goto("/map");
	await expect(page).toHaveURL(/\/map$/);
	await expect(page).toHaveTitle(MAP_TITLE);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your map");
	await mark(page);
	await page.getByRole("link", { name: "Add your salary" }).click();
	await expect(page).toHaveURL(/\/salary$/);
	expect(await stayed(page)).toBe(true);
});

test("from the breakdown, See Your map goes to /map in the app, and Back to your salary returns", async ({
	page,
}) => {
	await page.goto("/salary");
	await page.getByRole("textbox", salary).fill("5000");
	await page.getByRole("textbox", { name: "Age" }).fill("30");
	// At the default 1280px the breakdown sits beside the form, with no See your breakdown to press.
	const toMap = page.getByRole("link", { name: "See Your map" });
	await toMap.waitFor();
	await expect(
		page.getByRole("button", { name: "See your breakdown" }),
	).toHaveCount(0);
	await mark(page);
	await toMap.click();
	await expect(page).toHaveURL(/\/map$/);
	await expect(page).toHaveTitle(MAP_TITLE);
	// The Details just typed reach Your map: its field for savings now shows.
	await expect(
		page.getByRole("textbox", { name: "Akaun Persaraan now" }),
	).toBeVisible();
	expect(await stayed(page)).toBe(true);
	await page.getByRole("link", { name: "Back to your salary" }).click();
	await expect(page).toHaveURL(/\/salary$/);
	await expect(page.getByRole("textbox", salary)).toHaveValue(
		/^RM\s5,000\.00$/,
	);
	expect(await stayed(page)).toBe(true);
});
