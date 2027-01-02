// Tax relief under axe, in light and dark and in both languages: contrast, names and roles.

import { axeViolations } from "./axe";
import { expect, test } from "./fixtures";
import { pick, seedOnce, THEME_KEY } from "./page";
import { atRest } from "./settle";
import { openOn2026 } from "./tax";
import {
	ANSWERS,
	HOUSE_WORDS,
	LINES_WORDS,
	LONG,
	LONG_LINES,
	lineRow,
	OTHER,
	PAID,
	PATHS,
	seedAnswers,
	seedCommitments,
	seedFirstHome,
	seedOwn,
	seedPaid,
	seedSalary,
	seedYears,
	TAX_KEY,
	WORDS,
	YEAR_CHANGE,
	ZAKATS,
} from "./tax-relief";

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark, with and without a salary, the list open`, async ({
		browser,
	}) => {
		const W = WORDS[path];
		for (const theme of ["light", "dark"] as const)
			for (const salary of [true, false]) {
				// axe is injected as a script, which the policy blocks: this context bypasses it.
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await openOn2026(page);
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				if (salary) await seedSalary(page);
				await page.goto(path);
				await page.getByRole("heading", { level: 1 }).waitFor();
				if (salary) await page.getByRole("button", { name: W.open }).click();
				await atRest(page);
				expect(
					await axeViolations(page),
					`${theme} ${salary ? "salary" : "none"}`,
				).toEqual([]);
				await context.close();
			}
	});

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark with entries, Limits used, the tiles and a form open (#327)`, async ({
		browser,
	}) => {
		const P = PAID[path];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await openOn2026(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedSalary(page);
			await seedPaid(page, LONG);
			await page.goto(path);
			await page.getByRole("region", { name: P.limits }).waitFor();
			await atRest(page);
			expect(await axeViolations(page), `${theme} page`).toEqual([]);
			await page.getByRole("button", { name: P.add }).click();
			await page.getByRole("dialog").waitFor();
			await atRest(page);
			expect(await axeViolations(page), `${theme} tiles`).toEqual([]);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page
				.getByRole("button", {
					name: P.edit("Pelan perlindungan keluarga utama"),
				})
				.click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: P.remove })
				.click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} form`).toEqual([]);
			await context.close();
		}
	});

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark with TP1, zakat, donations, How this is worked out open and the donation form (#329)`, async ({
		browser,
	}) => {
		const P = PAID[path];
		const A = ANSWERS[path];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await openOn2026(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedSalary(page, 600_000, { zakat: true });
			await seedAnswers(page);
			await seedCommitments(page, ZAKATS);
			await page.goto(path);
			await page.locator('[data-note="zakat-over-tax"]').waitFor();
			await page.getByRole("button", { name: A.working }).click();
			await atRest(page);
			// A zakat's figure for the year being changed (#655).
			await page
				.locator('[data-zakat="31"] button[id]:not([aria-haspopup])')
				.click();
			await page.locator('[data-zakat="31"] form').waitFor();
			await atRest(page);
			expect(await axeViolations(page), `${theme} page`).toEqual([]);
			await page.getByRole("button", { name: P.add }).click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: A.donations, exact: true })
				.click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: P.save, exact: true })
				.click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} donation form`).toEqual([]);
			// Zakat paid once, with its errors (#656).
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.getByRole("button", { name: P.add }).click();
			await page.locator('[data-tile="zakat"]').click();
			await page.locator("#zakat-once-kind").waitFor();
			await page.keyboard.press("Enter");
			await atRest(page);
			expect(await axeViolations(page), `${theme} zakat form`).toEqual([]);
			await context.close();
		}
	});

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark with Commitments lines, What you own's figures, a Counts as list open and a figure being changed (#330)`, async ({
		browser,
	}) => {
		const W = LINES_WORDS[path];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await openOn2026(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedSalary(page);
			await seedCommitments(page, LONG_LINES);
			await seedOwn(page);
			await seedOnce(
				page,
				TAX_KEY,
				JSON.stringify({
					version: 1,
					years: {},
					lines: [{ line: 1, kind: "insurance", countsAs: "lifeInsurance" }],
				}),
			);
			await page.goto(path);
			await page.getByRole("region", { name: W.heading }).waitFor();
			await expect(page.locator("[data-own]")).toHaveCount(2);
			await atRest(page);
			expect(await axeViolations(page), `${theme} page`).toEqual([]);
			await lineRow(page, 1).getByRole("button", { name: W.change }).click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} changing`).toEqual([]);
			await lineRow(page, 2)
				.getByRole("button", { name: new RegExp(W.countsAs) })
				.click();
			await page.getByRole("listbox").waitFor();
			await atRest(page);
			expect(await axeViolations(page), `${theme} list open`).toEqual([]);
			await context.close();
		}
	});

// --- A first home's loan interest (#331) ------------------------------------------------------

/** RM400,000 owed, RM2,000 a month, 300 months left: about RM13,791.28 of interest a year. */
const HOUSE_331 = {
	id: 1,
	kind: "house",
	amount: 200_000,
	name: "Rumah Kajang",
	enteredIn: "2026-12",
	owed: 40_000_000,
	monthsLeft: 300,
};

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark with a house loan's row, its estimate and the price list open (#331)`, async ({
		browser,
	}) => {
		const W = HOUSE_WORDS[path];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await openOn2026(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedSalary(page);
			await seedCommitments(page, [HOUSE_331]);
			await seedFirstHome(page, null);
			await page.goto(path);
			await page.getByRole("region", { name: W.heading }).waitFor();
			await lineRow(page, 1).locator('[data-note="house-estimate"]').waitFor();
			await atRest(page);
			expect(await axeViolations(page), `${theme} estimate`).toEqual([]);
			await lineRow(page, 1)
				.getByRole("button", { name: new RegExp(W.price) })
				.click();
			await page.getByRole("listbox").waitFor();
			await atRest(page);
			expect(await axeViolations(page), `${theme} list open`).toEqual([]);
			await context.close();
		}
	});

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark with Other reliefs, a kind's form and an entry not a relief in the year (#328)`, async ({
		browser,
	}) => {
		const P = PAID[path];
		const O = OTHER[path];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await openOn2026(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedSalary(page);
			await seedYears(page, YEAR_CHANGE);
			await page.goto(path);
			await page.getByRole("region", { name: P.limits }).waitFor();
			await atRest(page);
			expect(await axeViolations(page), `${theme} page`).toEqual([]);
			await page.getByRole("button", { name: P.add }).click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: O.other })
				.click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} other`).toEqual([]);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page
				.getByRole("button", {
					name: P.edit("Rawatan pergigian keluarga di klinik"),
				})
				.click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} kind`).toEqual([]);
			await page.keyboard.press("Escape");
			await pick(page, "2025", "radio");
			await page.getByRole("button", { name: P.edit(O.tourism) }).click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} not a relief`).toEqual([]);
			await context.close();
		}
	});
