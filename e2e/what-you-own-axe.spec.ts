// What you own under axe, in light and dark and in both languages: contrast, names and roles.

import type { Page } from "@playwright/test";
import { axeViolations } from "./axe";
import { expect, test } from "./fixtures";
import { fixClock, THEME_KEY } from "./page";
import { atRest } from "./settle";
import {
	add,
	addGold,
	CURRENT_ITEMS,
	CW,
	LANGS,
	LINKED,
	LINKED_LINES,
	MW,
	MW_ITEMS,
	NW,
	NW_ITEMS,
	NW_LINES,
	PJ,
	PROJECTED_ITEMS,
	PW,
	seedCommitments,
	seedCurrent,
	seedItems,
	seedProjected,
	seedSalary,
	seedShared,
	tileName,
	WORDS,
} from "./what-you-own";

/** Every control's name holds the text it shows here, so axe checks that too. */
const violations = (page: Page) => axeViolations(page, { labelInName: true });

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark, empty, with items, the picker and a form with its error`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		for (const theme of ["light", "dark"] as const) {
			// axe is injected as a script, which the policy blocks: this context bypasses it.
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await fixClock(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await atRest(page);
			expect(await violations(page), `${theme} empty`).toEqual([]);
			await add(page, W, W.bank, "500", { name: "Maybank" });
			await add(page, W, W.property, "450000", { label: W.valueThing });
			await addGold(page, W, "20", "512.40", "RM\u00a010,248.00");
			await atRest(page);
			expect(await violations(page), `${theme} items`).toEqual([]);
			await page.getByRole("button", { name: W.add }).click();
			await atRest(page);
			expect(await violations(page), `${theme} picker`).toEqual([]);
			// A note open, with its register and the guides link (#309).
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.noteName(W.bank) })
				.click();
			await expect(
				page.getByRole("dialog").locator(`a[href="${W.guidesHref}"]`),
			).toBeVisible();
			await atRest(page);
			expect(await violations(page), `${theme} picker, note open`).toEqual([]);
			await page
				.getByRole("dialog")
				.getByRole("button", { name: tileName(W.bank) })
				.click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.save })
				.click();
			await expect(
				page.getByRole("dialog").getByText(W.errorEmpty),
			).toBeVisible();
			await atRest(page);
			expect(await violations(page), `${theme} form`).toEqual([]);
			// Gold's form, with its errors (#310).
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.getByRole("button", { name: W.add }).click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: tileName(W.gold) })
				.click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.save })
				.click();
			await expect(
				page.getByRole("dialog").getByText(W.errorNotNumber),
			).toHaveCount(2);
			await atRest(page);
			expect(await violations(page), `${theme} gold form`).toEqual([]);
			// EPF's form (#311): its age asked, then the route, each with its error.
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.getByRole("button", { name: W.epfEdit }).click();
			const epf = page.getByRole("dialog");
			await epf.getByRole("button", { name: W.save }).click();
			await expect(epf.getByText(W.errorAge, { exact: true })).toBeVisible();
			await atRest(page);
			expect(await violations(page), `${theme} EPF form, age`).toEqual([]);
			await epf.getByRole("textbox", { name: W.age }).fill("30");
			await epf.getByRole("textbox", { name: W.monthly }).fill("500");
			await epf.getByRole("button", { name: W.save }).click();
			await expect(epf.getByText(W.errorRoute)).toBeVisible();
			await atRest(page);
			expect(await violations(page), `${theme} EPF form, route`).toEqual([]);
			await context.close();
		}
	});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark with net worth below zero, the split and loans not counted (#312)`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		const N = NW[lang];
		for (const theme of ["light", "dark"] as const)
			for (const width of [390, 1280] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width, height: 900 });
				await fixClock(page);
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await seedItems(page, NW_ITEMS);
				await seedCommitments(page, [
					...NW_LINES,
					{
						id: 5,
						kind: "card",
						amount: 100_000_000,
						name: "",
						enteredIn: "2026-12",
					},
				]);
				await page.goto(W.path);
				await expect(
					page.getByRole("region", { name: N.hero }).getByText(N.negative),
				).toBeVisible();
				await atRest(page);
				expect(await violations(page), `${theme} ${width}`).toEqual([]);
				await context.close();
			}
	});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark with the measures, the month below zero and How it's worked out open (#313)`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		const M = MW[lang];
		for (const theme of ["light", "dark"] as const)
			for (const width of [390, 1280] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width, height: 900 });
				await fixClock(page);
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await seedSalary(page, 30);
				await seedItems(page, MW_ITEMS);
				await seedCommitments(page, NW_LINES);
				await page.goto(W.path);
				await page.getByRole("button", { name: M.working }).click();
				await expect(page.getByText(M.firstWorking)).toBeVisible();
				await atRest(page);
				expect(await violations(page), `${theme} ${width}`).toEqual([]);
				await context.close();
			}
	});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark with a shared, linked property and its form open (#314)`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		const P = PW[lang];
		for (const theme of ["light", "dark"] as const)
			for (const width of [390, 1280] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width, height: 900 });
				await fixClock(page);
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await seedShared(page, LINKED);
				await seedCommitments(page, LINKED_LINES);
				await page.goto(W.path);
				await expect(page.locator("[data-after-loan]")).toHaveText(
					`RM 23,330,000.00 ${P.owed("RM 10,000,000.00")}`,
				);
				await atRest(page);
				expect(await violations(page), `${theme} ${width} list`).toEqual([]);
				await page
					.getByRole("button", {
						name: P.edit(LINKED[0].name, "RM 33,330,000.00"),
					})
					.click();
				await expect(
					page.getByRole("radiogroup", { name: P.loanQuestion }),
				).toBeVisible();
				await atRest(page);
				expect(await violations(page), `${theme} ${width} form`).toEqual([]);
				await context.close();
			}
	});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark with what keeps it current and the deposit's form with its error (#315)`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		const C = CW[lang];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.clock.setFixedTime(new Date("2027-01-05T09:00:00"));
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedCurrent(page, CURRENT_ITEMS);
			await seedSalary(page, 30);
			await page.goto(W.path);
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			await atRest(page);
			expect(await violations(page), `${theme} list`).toEqual([]);
			await page.getByRole("button", { name: W.add }).click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: tileName(C.fd) })
				.click();
			const sheet = page.getByRole("dialog");
			await sheet.getByRole("textbox", { name: W.value }).fill("100");
			await sheet.getByRole("textbox", { name: C.rateField }).fill("3.85");
			for (const legend of [C.placed, C.matures]) {
				await sheet
					.getByRole("group", { name: legend })
					.getByRole("button", { name: new RegExp(`${C.month}$`) })
					.click();
				// January 2027 both: this month, so placed is fine, and maturing in it isn't after it.
				await page.getByRole("option", { name: C.jan, exact: true }).click();
				await expect(page.getByRole("listbox")).toHaveCount(0);
			}
			await sheet.getByRole("button", { name: W.save }).click();
			await expect(sheet.getByText(C.errorMatures)).toBeVisible();
			await atRest(page);
			expect(await violations(page), `${theme} form`).toEqual([]);
			await context.close();
		}
	});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark with projections and the own rate's form (#316)`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		const P = PJ[lang];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await fixClock(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedProjected(page, PROJECTED_ITEMS);
			await seedSalary(page, 30);
			await page.goto(W.path);
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			await atRest(page);
			expect(await violations(page), `${theme} list`).toEqual([]);
			await page
				.getByRole("button", { name: P.edit(P.asnb, "RM 20,000.00") })
				.click();
			const sheet = page.getByRole("dialog");
			// Out of range, so the form shows its error too.
			await sheet.getByRole("textbox", { name: P.ownRate }).fill("60");
			await sheet.getByRole("button", { name: W.save }).click();
			await expect(sheet.getByRole("button", { name: W.save })).toBeVisible();
			await atRest(page);
			expect(await violations(page), `${theme} form`).toEqual([]);
			await context.close();
		}
	});
