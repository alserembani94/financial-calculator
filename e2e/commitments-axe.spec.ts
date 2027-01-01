// Commitments under axe, in light and dark and in both languages: contrast, names and roles.

import { axeViolations } from "./axe";
import {
	addLoan,
	CCRIS_226,
	eachZakatStep,
	FORMS_221,
	FORMS_222,
	LEARN_227,
	LINES_223,
	LINES_226,
	line,
	OFFER,
	openAll222,
	seedLines,
	seedSalary,
	TAGS_226,
	WORDS_223,
	ZAKAT_651,
} from "./commitments";
import { expect, test } from "./fixtures";
import { fixClock, pick, THEME_KEY } from "./page";
import { settle } from "./settle";

const SOME = [
	line(1, "car", 70_670, "Myvi"),
	line(2, "card", 300_000),
	line(3, "rent", 90_000, "Room in Setapak"),
	line(4, "insurance", 10_000),
];

for (const path of ["/commitments", "/ms/commitments"])
	test(`${path}: axe finds nothing with lines, in light and dark, with the picker and a form open`, async ({
		browser,
	}) => {
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedLines(page, SOME);
			await page.goto(path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await settle(page);
			expect(await axeViolations(page), `${theme}`).toEqual([]);
			await page.getByRole("button", { name: "Edit Myvi" }).click();
			await page.getByRole("dialog").waitFor();
			await page.getByRole("dialog").getByRole("button").last().click();
			await settle(page);
			expect(await axeViolations(page), `${theme} form`).toEqual([]);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.locator("#commitment-add").click();
			await page.getByRole("dialog").waitFor();
			await settle(page);
			expect(await axeViolations(page), `${theme} picker`).toEqual([]);
			await context.close();
		}
	});

for (const path of ["/commitments", "/ms/commitments"])
	test(`${path}: axe finds nothing in the results, under and over take-home, in light and dark`, async ({
		browser,
	}) => {
		for (const theme of ["light", "dark"] as const)
			for (const salary of [500_000, 170_000]) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width: 1280, height: 800 });
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await seedSalary(page, salary);
				await seedLines(page, SOME);
				await page.goto(path);
				await page.locator('[data-figure="left-after"]').waitFor();
				for (const fold of await page.locator("[data-measure] h3 button").all())
					await fold.click();
				await settle(page);
				expect(await axeViolations(page), `${theme} ${salary}`).toEqual([]);
				await context.close();
			}
	});

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: axe finds nothing in the #221 forms and the Zakat sheet, in light and dark`, async ({
		browser,
	}) => {
		const W = FORMS_221[path === "/commitments" ? "en" : "ms"];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedSalary(page, 500_000, true);
			await seedLines(page, [
				{ ...line(1, "card", 300_000), statement: "2026-11" },
				{ ...line(2, "bnpl", 12_000), paymentsLeft: 4 },
				{ ...line(3, "insurance", 120_000), often: "yearly" },
				...ZAKAT_651,
			]);
			await page.goto(path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await settle(page);
			expect(await axeViolations(page), `${theme} lists`).toEqual([]);
			for (const kind of [W.card, W.bnpl, W.insurance, W.other]) {
				await page.locator("#commitment-add").click();
				const dialog = page.getByRole("dialog");
				await dialog.getByRole("button", { name: kind, exact: true }).click();
				// The form has taken focus before a key is pressed: on a slow runner (CI) a key sent
				// while the picker gives way to the form is lost.
				await expect(dialog.locator("#commitment-amount")).toBeFocused();
				if (kind === W.bnpl) {
					await page.keyboard.type("120");
					await pick(page, W.fortnightly, "radio");
					await dialog.getByRole("button", { name: W.save }).click();
					await expect(dialog.getByText(W.error)).toBeVisible();
				}
				await settle(page);
				expect(await axeViolations(page), `${theme} ${kind}`).toEqual([]);
				await page.keyboard.press("Escape");
				await expect(page.getByRole("dialog")).toHaveCount(0);
			}
			await eachZakatStep(page, W, async (at) =>
				expect(await axeViolations(page), `${theme} ${at}`).toEqual([]),
			);
			await context.close();
		}
	});

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: axe finds nothing in the interest choice and the loan details, in light and dark (#222)`, async ({
		browser,
	}) => {
		const W = FORMS_222[path === "/commitments" ? "en" : "ms"];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedLines(page, [
				{ ...line(1, "car", 72_024), interest: "flat", flatRate: 300 },
			]);
			await page.goto(path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await settle(page);
			expect(await axeViolations(page), `${theme} lists`).toEqual([]);
			for (const kind of [W.car, W.otherLoan]) {
				const dialog = await openAll222(page, W, kind);
				// With an error showing too.
				await dialog.getByRole("textbox", { name: W.left }).fill("421");
				await dialog.getByRole("button", { name: W.save }).click();
				await expect(dialog.getByText(W.error)).toBeVisible();
				await settle(page);
				expect(await axeViolations(page), `${theme} ${kind}`).toEqual([]);
				await page.keyboard.press("Escape");
				await expect(page.getByRole("dialog")).toHaveCount(0);
			}
			await context.close();
		}
	});

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: axe finds nothing with ended lines, reminders and the questions open, in light and dark (#223)`, async ({
		browser,
	}) => {
		const W = WORDS_223[path === "/commitments" ? "en" : "ms"];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await fixClock(page);
			await page.setViewportSize({ width: 375, height: 740 });
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedLines(page, LINES_223);
			await page.goto(path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await settle(page);
			expect(await axeViolations(page), `${theme} lists`).toEqual([]);
			await page.getByRole("button", { name: W.remove, exact: true }).click();
			await page.getByRole("button", { name: W.removeAll }).click();
			await settle(page);
			expect(await axeViolations(page), `${theme} questions`).toEqual([]);
			await context.close();
		}
	});

for (const lang of ["en", "ms"] as const) {
	const W = CCRIS_226[lang];

	test(`${W.path}: axe finds nothing with the tags open, the sheet and the inline explainer, in light and dark (#226)`, async ({
		browser,
	}) => {
		for (const theme of ["light", "dark"] as const) {
			for (const width of [375, 1440]) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width, height: 900 });
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await seedSalary(page);
				await seedLines(page, LINES_226);
				await page.goto(W.path);
				await page.getByRole("heading", { level: 1 }).waitFor();
				const tags = page.getByRole("button", { name: W.tags });
				await expect(tags).toHaveCount(TAGS_226);
				for (let i = 0; i < TAGS_226; i++) await tags.nth(i).click();
				await page.getByRole("radio", { name: W.yes }).check({ force: true });
				await settle(page);
				expect(await axeViolations(page), `${theme} ${width} tags`).toEqual([]);
				if (width === 375)
					await page
						.locator("#commitment-ccris-summary")
						.getByRole("button", { name: W.what })
						.click();
				else
					await page
						.getByRole("region", { name: W.card })
						.getByRole("button", { name: W.what })
						.first()
						.click();
				await settle(page);
				expect(
					await axeViolations(page),
					`${theme} ${width} explainer`,
				).toEqual([]);
				await context.close();
			}
		}
	});
}

for (const lang of ["en", "ms"] as const) {
	const W = LEARN_227[lang];

	test(`${W.path}: axe finds nothing in ${W.title}, empty and with lines, in light and dark (#227)`, async ({
		browser,
	}) => {
		for (const theme of ["light", "dark"] as const)
			for (const width of [375, 1440])
				for (const filled of [false, true]) {
					const context = await browser.newContext({ bypassCSP: true });
					const page = await context.newPage();
					await page.setViewportSize({ width, height: 900 });
					await page.addInitScript(
						([key, value]) => localStorage.setItem(key, value),
						[THEME_KEY, theme],
					);
					if (filled) {
						await seedSalary(page);
						await seedLines(page, LINES_226);
					}
					await page.goto(W.path);
					await page.getByRole("heading", { level: 1 }).waitFor();
					await expect(
						page.getByRole("region", { name: W.title }),
					).toBeVisible();
					await settle(page);
					expect(
						await axeViolations(page),
						`${theme} ${width} ${filled ? "with lines" : "empty"}`,
					).toEqual([]);
					await context.close();
				}
	});
}

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: axe finds nothing with the offer to add a property to What you own, in light and dark (#314)`, async ({
		browser,
	}) => {
		const O = OFFER[path];
		for (const theme of ["light", "dark"] as const)
			for (const width of [375, 1280] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width, height: 900 });
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await page.goto(path);
				await page.getByRole("heading", { level: 1 }).waitFor();
				await addLoan(page, O, O.house);
				await page.getByRole("heading", { name: O.property }).waitFor();
				await settle(page);
				expect(await axeViolations(page), `${theme} ${width}`).toEqual([]);
				await context.close();
			}
	});
