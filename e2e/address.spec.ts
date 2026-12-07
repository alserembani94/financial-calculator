// The Salary screen's own address (#29). Cloudflare answers / with a 302 before the app runs;
// that, and a browser visit to /, are checked in headers.spec.ts's wrangler block. Here: the
// app's own redirect, for a navigation to / inside the app.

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
