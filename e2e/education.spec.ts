// The education pages in a real browser, under the enforced policy (#38): each loads with no CSP
// violation and nothing sent off the machine, the year switch shows that year's table, and the
// link to /salary and the footer's links navigate in the app, the tab's title following.

import {
	headline,
	PAGES,
	type PageEntry,
	type SchemeId,
} from "../src/seo/pages";
import { expect, test } from "./fixtures";
import { forbidOffsite, pick } from "./page";

const entry = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;

for (const id of ["epf", "socso", "eis", "pcb"])
	test(`/${id} loads under the policy, and its link goes to the Salary screen with its title`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		const res = await page.goto(`/${id}`);
		expect(res?.status()).toBe(200);
		await expect(page).toHaveTitle(entry(id).title);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			headline(id as SchemeId),
		);
		// Marks this document: an in-app navigation keeps it.
		await page.evaluate(() => {
			(window as unknown as { stayed: boolean }).stayed = true;
		});
		await page
			.getByRole("link", { name: "See what it takes from a salary" })
			.click();
		await expect(page).toHaveURL(/\/salary$/);
		await expect(
			page.getByRole("textbox", { name: "Monthly salary" }),
		).toBeVisible();
		await expect(page).toHaveTitle(entry("salary").title);
		expect(
			await page.evaluate(
				() => (window as unknown as { stayed?: boolean }).stayed,
			),
		).toBe(true);
		expect(offsite).toEqual([]);
	});

test("from the Salary screen's footer to each page and back, the title follows", async ({
	page,
}) => {
	await page.goto("/salary");
	const footer = page.getByRole("navigation", {
		name: "How each deduction works",
	});
	for (const [id, name] of [
		["epf", "EPF"],
		["socso", "SOCSO"],
		["eis", "EIS"],
		["pcb", "PCB"],
	]) {
		await footer.getByRole("link", { name, exact: true }).click();
		await expect(page).toHaveURL(new RegExp(`/${id}$`));
		await expect(page).toHaveTitle(entry(id).title);
		await expect(
			footer.getByRole("link", { name, exact: true }),
		).toHaveAttribute("aria-current", "page");
		// The head is the first page's shell: the client sets the title and nothing else.
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			"href",
			/\/salary$/,
		);
	}
	await page.goBack();
	await expect(page).toHaveTitle(entry("eis").title);
});

test("the year switch shows that year's SOCSO table, and only offered years", async ({
	page,
}) => {
	await page.goto("/socso");
	const radios = page.getByRole("radiogroup", { name: "Financial year" });
	await expect(radios.getByRole("radio")).toHaveCount(2);
	const lastRow = page.locator("table tbody tr").last();
	await expect(lastRow).toContainText("74.40");
	await pick(page, "2025", "radio");
	await expect(lastRow).toContainText("29.75");
	await expect(page.locator("table")).not.toContainText("LINDUNG");
});
