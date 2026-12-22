// A page that fails (#496), in the production build: its script never arrives, so the router reloads
// once by itself, then shows Petawang's own error page in the page's language, never the router's.

import { expect, test } from "./fixtures";
import { setTextSize, sideways } from "./page";

for (const [path, heading, reload] of [
	["/commitments", "This page stopped working", "Reload the page"],
	["/ms/commitments", "Halaman ini tidak berfungsi", "Muat semula halaman"],
] as const)
	test(`${path}: a page whose script doesn't load says so, and Reload brings it back`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 640 });
		const script = "**/assets/CommitmentsScreen-*.js";
		await page.route(script, (route) => route.abort());
		await page.goto(path);
		await expect(
			page.getByRole("heading", { level: 1, name: heading }),
		).toBeFocused();
		await expect(page.getByRole("banner")).toBeVisible();
		await setTextSize(page, 200);
		expect(await sideways(page)).toBeLessThanOrEqual(0);
		await page.unroute(script);
		await page.getByRole("button", { name: reload }).click();
		await expect(
			page.getByRole("heading", { level: 1, name: heading }),
		).toHaveCount(0);
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	});
