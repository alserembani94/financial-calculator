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

// The PCB page's Budget 2027 note ends with one link, to the article in the page's language
// (#162, #169). It navigates in the app. Salary, EPF, SOCSO, EIS and Your map link to no article
// from their own content.
for (const [path, label, to, h1] of [
	[
		"/pcb",
		"What Budget 2027 changes",
		"/articles/belanjawan-2027",
		"What Budget 2027 means for your Petawang numbers",
	],
	[
		"/ms/pcb",
		"Apa yang berubah dalam Belanjawan 2027",
		"/ms/articles/belanjawan-2027",
		"Belanjawan 2027: Apa yang berubah dalam kiraan gaji anda",
	],
] as const)
	test(`${path}: the Budget 2027 note ends with its link to the article`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		await page.goto(path);
		const note = page
			.locator("div", { has: page.getByText(/not yet law|belum menjadi/) })
			.filter({ has: page.getByRole("link") })
			.last();
		await expect(note.getByRole("link")).toHaveCount(1);
		const link = note.getByRole("link", { name: label, exact: true });
		await expect(link).toHaveAttribute("href", to);
		await page.evaluate(() => {
			(window as unknown as { stayed: boolean }).stayed = true;
		});
		await link.click();
		await expect(page).toHaveURL(new RegExp(`${to}$`));
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
		expect(
			await page.evaluate(
				() => (window as unknown as { stayed?: boolean }).stayed,
			),
		).toBe(true);
		expect(offsite).toEqual([]);
	});

test("Salary, EPF, SOCSO, EIS and Your map link to no article (#162)", async ({
	page,
}) => {
	for (const path of ["salary", "epf", "socso", "eis", "map"].flatMap((id) => [
		`/${id}`,
		`/ms/${id}`,
	])) {
		await page.goto(path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await expect(page.locator("main"), path).toHaveCount(1);
		await expect(page.locator('main a[href*="/articles"]'), path).toHaveCount(
			0,
		);
	}
});

test("from the Salary screen's footer to each page and back, the title follows", async ({
	page,
}) => {
	await page.goto("/salary");
	const footer = page.getByRole("navigation", {
		name: "How deductions work",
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
	const footer = page.getByRole("navigation", {
		name: "How deductions work",
	});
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

	// A link to the page already shown moves nothing.
	await footerLink("EPF").focus();
	await page.keyboard.press("Enter");
	await page.waitForTimeout(300);
	expect(await moves()).toEqual(["a EPF"]);
	await clear();

	// Away from the bottom of the page and Back: focus on the h1, and the page where it was left,
	// not scrolled up to the heading.
	await footerLink("SOCSO").scrollIntoViewIfNeeded();
	const left = await page.evaluate(() => window.scrollY);
	expect(left).toBeGreaterThan(0);
	await page
		.locator("footer")
		.getByRole("link", { name: "About Petawang" })
		.click();
	await expect(page).toHaveURL(/\/about$/);
	await expectMoves([
		expect.stringMatching(/^a About Petawang/),
		expect.stringMatching(/^h1 /),
	]);
	await page.goBack();
	await expect(page).toHaveURL(/\/epf$/);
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
