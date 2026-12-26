// Salary printed with other pay (#566): the pay list stays on one page with its total. Chromium
// lays the pages out itself, so what's checked is that the rules reach the rows on paper.

import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY } from "./page";

test("a printed breakdown keeps the salary, each other pay and the total together", async ({
	page,
}) => {
	const record = savedRecord({
		otherPay: [
			{ id: 1, kind: "meal", amount: 20_000, epf: true, taxed: false },
			{ id: 2, kind: "overtime", amount: 30_000 },
		],
	});
	await page.addInitScript(([key, saved]) => localStorage.setItem(key, saved), [
		SALARY_KEY,
		record,
	] as const);
	await page.goto("/salary");
	const rows = page.locator('[data-list="breakdown"] > li');
	await expect(rows.first()).toBeVisible();
	const breaks = () =>
		rows.evaluateAll((list) =>
			list.slice(0, 5).map((row) => {
				const css = getComputedStyle(row);
				const { figure } = (row as HTMLElement).dataset;
				return `${figure}: ${css.breakInside}, ${css.breakAfter}`;
			}),
		);
	await page.emulateMedia({ media: "print" });
	expect(await breaks()).toEqual([
		"gross: avoid, avoid",
		"other-pay: avoid, avoid",
		"other-pay: avoid, avoid",
		"total-pay: avoid, auto",
		"epf: avoid, auto",
	]);
});
