// Moving between pages in a real browser (#44): where focus goes, step by step, and where the page is
// scrolled on Back. What each education page and guide says, its sources and its links are in the
// unit tests (src/education, src/guides). address.spec.ts opens every page under the policy, and
// a11y.spec.ts checks their layout.

import { headline, PAGES, type PageEntry } from "../src/seo/pages";
import { expect, test } from "./fixtures";

const entry = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;

test("after an in-app navigation, focus is on the new page's h1, and never on the first load (#44)", async ({
	page,
}) => {
	// Every element that takes focus, in order, from before the app loads: no wrong step between
	// the link and the heading can pass (qc-checklist, router state checked at every step).
	await page.addInitScript(() => {
		const log: string[] = [];
		(window as unknown as { focusLog: string[] }).focusLog = log;
		document.addEventListener(
			"focusin",
			(e) => {
				const el = e.target as HTMLElement;
				log.push(`${el.tagName.toLowerCase()} ${el.textContent?.trim()}`);
			},
			true,
		);
	});
	/** The focus moves since the last `clear`. Read without clearing, so a poll can retry. */
	const moves = () =>
		page.evaluate(() =>
			(window as unknown as { focusLog: string[] }).focusLog.slice(),
		);
	const clear = () =>
		page.evaluate(() => {
			(window as unknown as { focusLog: string[] }).focusLog.length = 0;
		});
	/** Waits until the focus moves since the last check are exactly these, then starts afresh. */
	const expectMoves = async (expected: unknown[]) => {
		await expect.poll(moves).toEqual(expected);
		await clear();
	};
	const h1Outline = () =>
		page.evaluate(
			() =>
				getComputedStyle(document.querySelector("h1") as HTMLElement)
					.outlineStyle,
		);
	const footer = page.getByRole("navigation", { name: "Guides" });
	const footerLink = (name: string) =>
		footer.getByRole("link", { name, exact: true });

	await page.goto("/salary");
	await expect(page.getByRole("heading", { level: 1 })).toBeAttached();
	expect(await moves()).toEqual([]);
	expect(
		await page.evaluate(() => document.activeElement === document.body),
	).toBe(true);

	// By keyboard, as a screen reader user would follow it: Enter on a footer link.
	await footerLink("EPF").focus();
	await page.keyboard.press("Enter");
	await expect(page).toHaveTitle(entry("epf").title);
	await expectMoves(["a EPF", `h1 ${headline("epf")}`]);
	expect(await h1Outline()).toBe("none");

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
	await clear();

	// A link to the page already shown moves nothing: a move that came late would be in the next
	// check's list. Then away from the bottom of the page and Back: focus on the h1, and the page
	// where it was left, not scrolled up to the heading.
	await footerLink("EPF").focus();
	await page.keyboard.press("Enter");
	await footerLink("SOCSO").scrollIntoViewIfNeeded();
	const left = await page.evaluate(() => window.scrollY);
	expect(left).toBeGreaterThan(0);
	await page
		.locator("footer")
		.getByRole("link", { name: "About Petawang" })
		.click();
	await expect(page).toHaveURL(/\/about$/);
	await expectMoves([
		"a EPF",
		expect.stringMatching(/^a About Petawang/),
		expect.stringMatching(/^h1 /),
	]);
	await page.goBack();
	await expect(page).toHaveURL(/\/epf$/);
	await expect(page).toHaveTitle(entry("epf").title);
	await expectMoves([`h1 ${headline("epf")}`]);
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(left);

	await page
		.getByRole("link", { name: "See what it takes from a salary" })
		.click();
	await expect(page).toHaveURL(/\/salary$/);
	await expectMoves([
		"a See what it takes from a salary",
		"h1 Salary breakdown",
	]);
});
