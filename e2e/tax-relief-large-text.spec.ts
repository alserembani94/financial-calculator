// Tax relief at 320px and 375px with 200% text, in both languages: nothing runs off sideways or is
// clipped, and no amount breaks inside its number.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
	clippedIn,
	pick,
	runsPast,
	seedOnce,
	setTextSize,
	sideways,
} from "./page";
import { atRest } from "./settle";
import { openOn2026 } from "./tax";
import {
	ANSWERS,
	brokenAmounts,
	HOUSE_WORDS,
	LINES_WORDS,
	LONG,
	LONG_LINES,
	lineRow,
	OTHER,
	PAID,
	PATHS,
	type Path,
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

const resultCard = (page: Page, path: Path) =>
	page.getByRole("region", { name: WORDS[path].result });

for (const path of PATHS)
	test(`${path}: at 320px with 200% text, nothing runs past the page, the list open`, async ({
		page,
	}) => {
		const W = WORDS[path];
		await openOn2026(page);
		await page.setViewportSize({ width: 320, height: 720 });
		await setTextSize(page, 200);
		// A salary whose figures are long: RM 100,000.00 a month.
		await seedSalary(page, 10_000_000);
		await page.goto(path);
		await resultCard(page, path).waitFor();
		await page.getByRole("button", { name: W.open }).click();
		await atRest(page);
		expect(await sideways(page)).toBe(0);
		expect(await runsPast(page, "main *", "main")).toEqual([]);
	});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: entries, Limits used, the tiles and a form stay in view, in both languages (#327)`, async ({
		page,
	}) => {
		await openOn2026(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 10_000_000);
		await seedPaid(page, LONG);
		const wide: string[] = [];
		for (const path of PATHS) {
			const P = PAID[path];
			await page.goto(path);
			await page.getByRole("region", { name: P.limits }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} ${at}: sideways by ${by}px`);
				for (const el of await runsPast(page, "main *", "main"))
					wide.push(`${path} ${at}: ${el}`);
				for (const el of await runsPast(page))
					wide.push(`${path} ${at}: ${el}`);
				for (const el of await clippedIn(page))
					wide.push(`${path} ${at}: clipped ${el}`);
			};
			await check("list");
			await page.getByRole("button", { name: P.add }).click();
			await page.getByRole("dialog").waitFor();
			await atRest(page);
			await check("tiles");
			await page
				.getByRole("dialog")
				.getByRole("button", { name: P.voluntaryEpf })
				.click();
			await atRest(page);
			await page.keyboard.type("999999.99");
			await check("form");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page
				.getByRole("button", {
					name: P.edit("Rawatan pergigian keluarga di klinik"),
				})
				.click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: P.remove })
				.click();
			await atRest(page);
			await check("remove");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
		}
		expect(wide).toEqual([]);
	});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: TP1, zakat, donations, How this is worked out and the donation form stay in view, in both languages (#329)`, async ({
		page,
	}) => {
		await openOn2026(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 10_000_000, { zakat: true });
		await seedAnswers(page);
		await seedCommitments(page, ZAKATS);
		const wide: string[] = [];
		for (const path of PATHS) {
			const P = PAID[path];
			const A = ANSWERS[path];
			await page.goto(path);
			await page.locator('[data-note="zakat-over-tax"]').waitFor();
			await page.getByRole("button", { name: A.working }).click();
			await atRest(page);
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} ${at}: sideways by ${by}px`);
				for (const el of await runsPast(page, "main *", "main"))
					wide.push(`${path} ${at}: ${el}`);
				for (const el of await runsPast(page))
					wide.push(`${path} ${at}: ${el}`);
				for (const el of await clippedIn(page))
					wide.push(`${path} ${at}: clipped ${el}`);
			};
			await check("page");
			for (const amount of await brokenAmounts(page))
				wide.push(`${path}: ${amount} breaks inside`);
			// How a zakat is paid, its list open (#653).
			await page.locator('[data-zakat="31"] [aria-haspopup="listbox"]').click();
			await page.getByRole("listbox").waitFor();
			await atRest(page);
			await check("how a zakat is paid");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("listbox")).toHaveCount(0);
			// A figure changed for the year, then being changed again (#655).
			const row = page.locator('[data-zakat="31"]');
			const change = row.locator("button[id]:not([aria-haspopup])").first();
			await change.click();
			await row.getByRole("textbox").fill("999999.99");
			await page.keyboard.press("Enter");
			await expect(row.locator("form")).toHaveCount(0);
			await atRest(page);
			await check("a zakat's figure changed");
			await change.click();
			await row.locator("form").waitFor();
			await atRest(page);
			await check("a zakat's figure being changed");
			await page.getByRole("button", { name: P.add }).click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: A.donations, exact: true })
				.click();
			await pick(page, A.approved, "radio");
			await page
				.getByRole("dialog")
				.getByRole("textbox", { name: P.amount(2026) })
				.fill("999999.99");
			await atRest(page);
			await check("form");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			// Zakat paid once: its form while adding, with ASNB's hint, then with how it's paid (#656).
			await page.getByRole("button", { name: P.add }).click();
			await page.locator('[data-tile="zakat"]').click();
			const kinds = page.locator("#zakat-once-kind");
			await kinds.locator("label").nth(8).click();
			await atRest(page);
			await check("ASNB's zakat");
			await kinds.locator("label").nth(6).click();
			await page.locator("#zakat-once-amount").fill("999999.99");
			await atRest(page);
			await check("zakat paid once");
			await page.keyboard.press("Enter");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await atRest(page);
			await check("zakat paid once, listed");
		}
		expect(wide).toEqual([]);
	});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: Commitments lines, their Counts as, a changed figure and What you own's figures stay in view, in both languages (#330)`, async ({
		page,
	}) => {
		await openOn2026(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 10_000_000);
		await seedCommitments(page, LONG_LINES);
		await seedOwn(page);
		await seedOnce(
			page,
			TAX_KEY,
			JSON.stringify({
				version: 1,
				lines: [
					{
						line: 1,
						kind: "insurance",
						countsAs: "educationMedicalInsurance",
					},
				],
				years: {
					2026: {
						entries: [],
						overrides: [{ line: 1, kind: "insurance", amount: 99_999_999 }],
					},
				},
			}),
		);
		const wide: string[] = [];
		for (const path of PATHS) {
			const W = LINES_WORDS[path];
			await page.goto(path);
			await page.getByRole("region", { name: W.heading }).waitFor();
			await expect(page.locator("[data-own]")).toHaveCount(2);
			await atRest(page);
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} ${at}: sideways by ${by}px`);
				for (const el of await runsPast(page, "main *", "main"))
					wide.push(`${path} ${at}: ${el}`);
				for (const el of await runsPast(page))
					wide.push(`${path} ${at}: ${el}`);
				for (const el of await clippedIn(page, "main"))
					wide.push(`${path} ${at}: clipped ${el}`);
				// A row's amount never breaks inside its number (QA330-5).
				for (const lines of await page
					.locator('[data-figure="line-year"] [data-number]')
					.evaluateAll((els) => els.map((el) => el.getClientRects().length)))
					if (lines !== 1)
						wide.push(`${path} ${at}: a row's number on ${lines} lines`);
			};
			await check("page");
			await lineRow(page, 1).getByRole("button", { name: W.change }).click();
			await atRest(page);
			await check("changing");
			await lineRow(page, 2)
				.getByRole("button", { name: new RegExp(W.countsAs) })
				.click();
			await page.getByRole("listbox").waitFor();
			await atRest(page);
			await check("list open");
			await page.keyboard.press("Escape");
		}
		expect(wide).toEqual([]);
	});

/** For the stress pair: a long name and the largest figures Commitments takes. */
const LONG_HOUSE = {
	id: 1,
	kind: "house",
	amount: 100_000_000,
	name: "Rumah teres dua tingkat Taman Seri Kembangan",
	enteredIn: "2026-12",
	owed: 1_000_000_000,
	monthsLeft: 420,
};

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: a house loan's row, its price band, the largest interest and an earlier year's note stay in view, no amount breaks inside its number, in both languages (#331)`, async ({
		page,
	}) => {
		await openOn2026(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 10_000_000);
		await seedCommitments(page, [LONG_HOUSE]);
		await seedFirstHome(page, 99_999_999);
		const wide: string[] = [];
		for (const path of PATHS) {
			const W = HOUSE_WORDS[path];
			for (const year of [2026, 2025] as const) {
				await page.goto(path);
				await page.getByRole("region", { name: W.heading }).waitFor();
				// Each year chosen: the one chosen last is kept for the visit in this tab (#449).
				await pick(page, String(year), "radio");
				// 2026 has the statement's figure; 2025, an earlier year, asks for its own (CR331-1).
				await lineRow(page, 1)
					.locator(
						year === 2025
							? '[data-note="house-needed"]'
							: '[data-figure="line-year"]',
					)
					.waitFor();
				await atRest(page);
				await page.evaluate(() => document.fonts.ready);
				const at = `${path} ${year}`;
				const by = await sideways(page);
				if (by > 0) wide.push(`${at}: sideways by ${by}px`);
				for (const el of await runsPast(page, "main *", "main"))
					wide.push(`${at}: ${el}`);
				for (const el of await runsPast(page)) wide.push(`${at}: ${el}`);
				for (const el of await clippedIn(page, "main"))
					wide.push(`${at}: clipped ${el}`);
				for (const lines of await page
					.locator('[data-figure="line-year"] [data-number]')
					.evaluateAll((els) => els.map((el) => el.getClientRects().length)))
					if (lines !== 1) wide.push(`${at}: a row's number on ${lines} lines`);
				// The price band's trigger: each number on one line (QA331-1).
				for (const lines of await lineRow(page, 1)
					.locator("button[aria-haspopup] [data-number]")
					.evaluateAll((els) => els.map((el) => el.getClientRects().length)))
					if (lines !== 1)
						wide.push(`${at}: a price band's number on ${lines} lines`);
			}
			await lineRow(page, 1)
				.getByRole("button", { name: new RegExp(W.price) })
				.click();
			await page.getByRole("listbox").waitFor();
			await atRest(page);
			for (const el of await runsPast(page)) wide.push(`${path} list: ${el}`);
			const options = await page
				.locator('[role="option"] [data-number]')
				.evaluateAll((els) => els.map((el) => el.getClientRects().length));
			if (options.length < 5) wide.push(`${path} list: amounts not found`);
			for (const lines of options)
				if (lines !== 1)
					wide.push(`${path} list: an option's number on ${lines} lines`);
			await page.keyboard.press("Escape");
		}
		expect(wide).toEqual([]);
	});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: Other reliefs, a kind's form, sub-limits, a yes and Not a relief stay in view, in both languages (#328)`, async ({
		page,
	}) => {
		await openOn2026(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 10_000_000, {
			status: "married-spouse-not-working",
		});
		await seedYears(page, YEAR_CHANGE);
		const wide: string[] = [];
		for (const path of PATHS) {
			const P = PAID[path];
			const O = OTHER[path];
			await page.goto(path);
			await page.getByRole("region", { name: P.limits }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} ${at}: sideways by ${by}px`);
				for (const el of await runsPast(page, "main *", "main"))
					wide.push(`${path} ${at}: ${el}`);
				for (const el of await runsPast(page))
					wide.push(`${path} ${at}: ${el}`);
				for (const el of await clippedIn(page))
					wide.push(`${path} ${at}: clipped ${el}`);
			};
			await check("list");
			await page.getByRole("button", { name: P.add }).click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: O.other })
				.click();
			await atRest(page);
			await check("other");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page
				.getByRole("button", {
					name: P.edit("Rawatan pergigian keluarga di klinik"),
				})
				.click();
			await atRest(page);
			await check("kind");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await pick(page, "2025", "radio");
			await expect(
				page.getByRole("region", { name: P.heading(2025) }),
			).toContainText(O.notThisYear);
			await check("not a relief");
			await pick(page, "2026", "radio");
		}
		expect(wide).toEqual([]);
	});
