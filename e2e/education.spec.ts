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

test("after an in-app navigation, focus is on the new page's h1, and never on the first load (#44)", async ({
	page,
}) => {
	const focused = () =>
		page.evaluate(() => {
			const el = document.activeElement as HTMLElement;
			return {
				tag: el.tagName.toLowerCase(),
				text: el.textContent?.trim(),
				outline: getComputedStyle(el).outlineStyle,
			};
		});
	await page.goto("/salary");
	await expect(page.getByRole("heading", { level: 1 })).toBeAttached();
	expect((await focused()).tag).toBe("body");
	const footer = page.getByRole("navigation", {
		name: "How each deduction works",
	});
	// By keyboard, as a screen reader user would follow it: Enter on a footer link.
	await footer.getByRole("link", { name: "EPF", exact: true }).focus();
	await page.keyboard.press("Enter");
	await expect(page).toHaveTitle(entry("epf").title);
	await expect
		.poll(focused)
		.toEqual({ tag: "h1", text: headline("epf"), outline: "none" });
	// Tab goes on from the top of the new page, not from the footer.
	await page.keyboard.press("Tab");
	expect(
		await page.evaluate(() => {
			const active = document.activeElement as Node;
			const after =
				(document.querySelector("h1") as Node).compareDocumentPosition(active) &
				Node.DOCUMENT_POSITION_FOLLOWING;
			return after !== 0 && !document.querySelector("footer")?.contains(active);
		}),
	).toBe(true);
	await page
		.locator("footer")
		.getByRole("link", { name: "About Petawang" })
		.click();
	await expect(page).toHaveURL(/\/about$/);
	await expect.poll(async () => (await focused()).tag).toBe("h1");
	await page.goBack();
	await expect(page).toHaveURL(/\/epf$/);
	await expect
		.poll(focused)
		.toEqual({ tag: "h1", text: headline("epf"), outline: "none" });
	await page
		.getByRole("link", { name: "See what it takes from a salary" })
		.click();
	await expect(page).toHaveURL(/\/salary$/);
	await expect
		.poll(async () => (await focused()).text)
		.toBe("Salary breakdown");
});
