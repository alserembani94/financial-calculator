// The Salary screen's own address (#29). `vite preview` doesn't apply _redirects, so here / gets
// the app and the app sends it on; Cloudflare's 302 is checked in headers.spec.ts's wrangler block.

import { expect, test } from "./fixtures";
import { SALARY_KEY } from "./page";

const salary = { name: "Monthly salary" } as const;

test("/ lands on /salary, with the Salary screen and no CSP violation", async ({
	page,
	cspViolations,
}) => {
	await page.goto("/");
	await expect(page).toHaveURL(/\/salary$/);
	await expect(page.getByRole("textbox", salary)).toBeVisible();
	expect(cspViolations).toEqual([]);
});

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

test("Details saved on a visit to / are there at /salary", async ({ page }) => {
	// Storage belongs to the origin, not the address, so nothing moves: this shows it stays so.
	await page.goto("/");
	await expect(page).toHaveURL(/\/salary$/);
	await page.getByRole("textbox", salary).fill("5000");
	await page.getByRole("textbox", { name: "Age" }).fill("30");
	// Saved once the fields settle, so wait for these values, not just for the key.
	await page.waitForFunction((key) => {
		const saved = JSON.parse(localStorage.getItem(key) ?? "null");
		return saved?.salary === 500000 && saved?.age === 30;
	}, SALARY_KEY);
	await page.goto("/salary");
	await expect(page.getByRole("textbox", salary)).toHaveValue(
		/^RM\s5,000\.00$/,
	);
	await expect(page.getByRole("textbox", { name: "Age" })).toHaveValue("30");
});
