// Tax relief in a real browser (#326), for what only one can check: amounts whole on their line, and
// where focus goes in the sheet. Then the whole page in one go by keyboard, in both languages (#335),
// and two tabs at once (#351). Large text on phones is in tax-relief-large-text.spec.ts, and contrast
// and names in tax-relief-axe.spec.ts.
//
// What the page says, works out and saves is checked in src/tax: a figure, an answer or a link's
// details belongs in the screen tests there (docs/testing.md). Elsewhere: the rows
// (tax-relief-rows.spec.ts) and the Tools menu's cards (SiteHeader.test.tsx).

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { forbidOffsite, stored } from "./page";
import { atRest } from "./settle";
import { openOn2026 } from "./tax";
import {
	ANSWERS,
	brokenAmounts,
	LINES_WORDS,
	lineRow,
	OTHER,
	PAID,
	PATHS,
	type Path,
	seedAnswers,
	seedCommitments,
	seedSalary,
	TAX_KEY,
	WORDS,
} from "./tax-relief";

/** The year's entries as their rows read: name (and relief), then the amount. */
const paidRows = (page: Page, heading: string) =>
	page
		.getByRole("region", { name: heading })
		.getByRole("listitem")
		.evaluateAll((items) =>
			items.map((li) =>
				(li as HTMLElement).innerText.replace(/\s+/g, " ").trim(),
			),
		);

test("at 1280px: How this is worked out keeps every amount on one line, in both languages (#329, QA329-1)", async ({
	page,
}) => {
	await openOn2026(page);
	await page.setViewportSize({ width: 1280, height: 900 });
	await seedSalary(page, 10_000_000, { zakat: true });
	await seedAnswers(page);
	const broken: string[] = [];
	for (const path of PATHS) {
		await page.goto(path);
		await page.getByRole("button", { name: ANSWERS[path].working }).click();
		await atRest(page);
		await page.evaluate(() => document.fonts.ready);
		await expect(page.locator('[data-figure="salary-year"]')).toBeVisible();
		await expect(page.locator("[data-working] [data-number]")).toHaveCount(10);
		for (const amount of await brokenAmounts(page))
			broken.push(`${path}: ${amount}`);
	}
	expect(broken).toEqual([]);
});

// --- #332: prefilled links -----------------------------------------------------------------------
const LINK_WORDS = {
	"/tax-relief": {
		band: "These details came from a link",
		discard: "Discard",
		discarded: "Link details discarded.",
	},
	"/ms/tax-relief": {
		band: "Butiran ini daripada pautan",
		discard: "Buang",
		discarded: "Butiran daripada pautan dibuang.",
	},
} satisfies Record<Path, unknown>;

test("the sheet by keyboard: Other reliefs, Back to its button and Escape to Add, with focus never passing through anything else (#328)", {
	tag: "@safari",
}, async ({ page }) => {
	const P = PAID["/tax-relief"];
	const O = OTHER["/tax-relief"];
	await openOn2026(page);
	await seedSalary(page);
	// Every element that takes focus, in order.
	await page.addInitScript(() => {
		const log: string[] = [];
		(window as unknown as { focusLog: string[] }).focusLog = log;
		document.addEventListener(
			"focusin",
			(e) => {
				const el = e.target as HTMLElement;
				const name =
					el.getAttribute("aria-label") ??
					(el.getAttribute("role") === "dialog"
						? ""
						: (el.textContent?.trim() ?? ""));
				log.push(
					`${el.getAttribute("role") ?? el.tagName.toLowerCase()} ${name}`.trim(),
				);
			},
			true,
		);
	});
	const moves = () =>
		page.evaluate(() =>
			(window as unknown as { focusLog: string[] }).focusLog.slice(),
		);
	const clearMoves = () =>
		page.evaluate(() => {
			(window as unknown as { focusLog: string[] }).focusLog.length = 0;
		});
	await page.goto("/tax-relief");
	const dialog = page.getByRole("dialog");
	const add = page.getByRole("button", { name: P.add });
	await add.focus();
	await page.keyboard.press("Enter");
	const other = dialog.getByRole("button", { name: O.other });
	await other.focus();
	await expect(other).toBeFocused();
	await clearMoves();
	await page.keyboard.press("Enter");
	await expect(dialog.getByRole("button", { name: O.tourism })).toBeVisible();
	await expect(dialog).toHaveAccessibleName(O.other);
	// The button pressed is gone: the sheet takes focus, as on opening, never Close.
	await expect(dialog).toBeFocused();
	await expect.poll(moves).toEqual(["dialog"]);
	await dialog.getByRole("button", { name: P.back }).click();
	await expect(other).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(add).toBeFocused();
});

// --- The whole page in one go (#335) -------------------------------------------------------------

/**
 * Every part of the page together, each by the keyboard where it has one: an entry added, a
 * Commitments line answered, TP1 Yes, a year changed and back (each year its own), kept on reload,
 * then a prefilled link with its band, discarded, leaving what's saved as it was. The figures are
 * worked by hand: RM6,000 a month, single, in 2026.
 */
for (const path of PATHS)
	test(`${path}: add an entry, answer a Commitments line, TP1 Yes, change the year and back, then a link's band, all by keyboard (#335)`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		const P = PAID[path];
		const A = ANSWERS[path];
		const L = LINES_WORDS[path];
		const K = LINK_WORDS[path];
		await openOn2026(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await seedSalary(page);
		await seedCommitments(page, [
			{
				id: 1,
				kind: "insurance",
				amount: 25_000,
				name: "Life policy",
				enteredIn: "2026-11",
			},
		]);
		await page.goto(path);
		const dialog = page.getByRole("dialog");
		const refundIs = (sen: string) =>
			expect(page.locator('[data-figure="refund"]')).toHaveAttribute(
				"data-sen",
				sen,
			);
		// Salary's own: PCB RM2,490.00, less RM350.00 of SOCSO and EIS at 11%: RM38.50 back.
		await refundIs("3850");

		// An entry: sports, RM500.00.
		const add = page.getByRole("button", { name: P.add });
		await add.focus();
		await page.keyboard.press("Enter");
		await dialog.getByRole("button", { name: P.sports, exact: true }).focus();
		await page.keyboard.press("Enter");
		await expect(
			dialog.getByRole("textbox", { name: P.amount(2026) }),
		).toBeFocused();
		await page.keyboard.type("500");
		await page.keyboard.press("Enter");
		await expect(dialog).toHaveCount(0);
		await expect(add).toBeFocused();
		// RM850.00 more relief at 11%: RM93.50.
		await refundIs("9350");

		// The Commitments line: RM250.00 a month, RM3,000.00 for the year, as life insurance.
		const countsAs = lineRow(page, 1).getByRole("button", {
			name: new RegExp(L.countsAs),
		});
		await countsAs.focus();
		await page.keyboard.press("Enter");
		await page.getByRole("option", { name: L.life }).focus();
		await page.keyboard.press("Enter");
		await expect(page.getByRole("listbox")).toHaveCount(0);
		// The list keeps focus inside it while it fades out, then hands it back to its button: wait
		// for that, or the focus below is pulled back into the closing list and Space lands there.
		await expect(countsAs).toBeFocused();
		await expect(
			page.locator('[data-list="checked"] [data-row="1"]'),
		).toHaveCount(1);
		// RM55,150.00 chargeable: RM1,500 + 11% of RM5,150.00 = RM2,066.50, so RM423.50 back.
		await refundIs("42350");

		// TP1 Yes, by keyboard: PCB counts every relief, RM2,066.50 ÷ 12 = RM172.20 a month once
		// cut to the sen and rounded to 5 sen (#443), and the 12 months come to RM2,066.50
		// (CR443-2), so nothing comes back.
		const tp1Yes = page
			.getByRole("radiogroup", { name: A.tp1 })
			.getByRole("radio", { name: A.yes, exact: true });
		await tp1Yes.focus();
		await page.keyboard.press("Space");
		await expect(tp1Yes).toBeChecked();
		await expect(page.getByText(A.tp1Yes)).toBeVisible();
		await refundIs("0");

		// The year by keyboard: 2025 has nothing of 2026's own, but the line's answer is the line's.
		const years = page.getByRole("radiogroup", { name: WORDS[path].year });
		await years.getByRole("radio", { name: "2026" }).focus();
		await page.keyboard.press("ArrowLeft");
		await expect(years.getByRole("radio", { name: "2025" })).toBeChecked();
		await expect(
			page.getByRole("heading", { name: P.heading(2025) }),
		).toBeVisible();
		expect(await paidRows(page, P.heading(2025))).toEqual([]);
		await expect(tp1Yes).not.toBeChecked();
		await expect(
			page.locator('[data-list="checked"] [data-row="1"]'),
		).toHaveCount(1);
		await page.keyboard.press("ArrowRight");
		await expect(years.getByRole("radio", { name: "2026" })).toBeChecked();
		expect(await paidRows(page, P.heading(2026))).toEqual([
			`${P.sports} RM 500.00`,
		]);
		await expect(tp1Yes).toBeChecked();
		await refundIs("0");

		// Kept on reload, on the default year.
		await page.reload();
		await expect(tp1Yes).toBeChecked();
		await refundIs("0");
		const saved = await stored(page, TAX_KEY);
		expect(saved.lines).toEqual([
			{ line: 1, kind: "insurance", countsAs: "lifeInsurance" },
		]);
		expect(saved.years["2026"]).toMatchObject({
			tp1: "yes",
			entries: [{ id: 1, relief: "sports", amount: 50_000, name: "" }],
		});

		// A link: its band, its own unanswered line, and nothing saved changes; Discard by keyboard.
		await page.goto(`${path}#gross=6000&age=30&pay=insurance:250`);
		const band = page.getByRole("region", { name: K.band });
		await expect(band).toBeVisible();
		await expect(
			page.locator('[data-list="checked"] [data-row="1"]'),
		).toHaveCount(0);
		expect(await stored(page, TAX_KEY)).toEqual(saved);
		await band.getByRole("button", { name: K.discard }).focus();
		await page.keyboard.press("Enter");
		await expect(page.getByText(K.discarded)).toBeVisible();
		await expect(band).toHaveCount(0);
		await expect(
			page.locator('[data-list="checked"] [data-row="1"]'),
		).toHaveCount(1);
		await refundIs("0");
		expect(offsite).toEqual([]);
	});

test("two tabs: what each adds is kept, and shows in the other (#351)", async ({
	context,
}) => {
	const P = PAID["/tax-relief"];
	const [a, b] = [await context.newPage(), await context.newPage()];
	for (const page of [a, b]) {
		await openOn2026(page);
		await page.goto("/tax-relief");
		await page.getByRole("heading", { level: 1 }).waitFor();
	}
	const add = async (page: Page, relief: RegExp, amount: string) => {
		// As a person switches tabs: Chromium slows a tab in the background to seconds a step.
		await page.bringToFront();
		await page.getByRole("button", { name: P.add }).click();
		const sheet = page.getByRole("dialog");
		await sheet.getByRole("button", { name: relief }).first().click();
		await sheet.getByRole("textbox").first().fill(amount);
		await sheet.getByRole("button", { name: /^Save/ }).click();
		await expect(sheet).toHaveCount(0);
	};
	const rows = (page: Page) => page.locator("li[data-relief]");
	const kept = (page: Page) =>
		page.evaluate(() =>
			JSON.parse(
				localStorage.getItem("petawang-tax") ?? "null",
			).years[2026].entries.map(
				({ id, relief }: { id: number; relief: string }) => [id, relief],
			),
		);
	await add(b, /^Sports/, "500");
	await expect(rows(a)).toHaveCount(1);
	await add(a, /^Life insurance/, "700");
	await expect(rows(b)).toHaveCount(2);
	expect(await kept(b)).toEqual([
		[1, "sports"],
		[2, "lifeInsurance"],
	]);
	// Cleared in one tab, as Clear saved details does: the other's next save adds only itself.
	await b.evaluate(() => localStorage.removeItem("petawang-tax"));
	await expect(rows(a)).toHaveCount(0);
	await add(a, /^Life insurance/, "900");
	expect(await kept(b)).toEqual([[1, "lifeInsurance"]]);
});
