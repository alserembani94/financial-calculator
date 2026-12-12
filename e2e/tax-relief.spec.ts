// Tax relief in a real browser (#326): the page with Salary only, in English and Malay. The result
// first on a phone and beside the year and Already counted from laptop width; the year option, its
// filing-season default and that it isn't saved; "See what's included"; the card without a salary
// and its way to Salary's form; axe in light and dark; and nothing clipped or sideways at 320px with
// 200% text. The Tools menu's cards are site-header.spec.ts's.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
	forbidOffsite,
	pick,
	runsPast,
	SALARY_KEY,
	setTextSize,
	sideways,
	THEME_KEY,
} from "./page";
import { salaryLabels } from "./words";

const PATHS = ["/tax-relief", "/ms/tax-relief"] as const;
type Path = (typeof PATHS)[number];

/** The words each test reads, from docs/research/tax-relief-copy.md. */
const WORDS = {
	"/tax-relief": {
		result: "Possible refund when you file",
		noSalary: "Add your salary to see the tax",
		addSalary: "Add your salary",
		year: "Financial year",
		open: "See what's included",
		counted: /^RM.13,350\.00 already counted from Salary$/,
		// The SOCSO and EIS row's amount column.
		socsoEis: "RM 350.00 of RM 350.00",
		rules: (year: number) => `Uses ${year} rules, from your saved salary.`,
		filing: "Most people file their 2025 return by 30 April.",
	},
	"/ms/tax-relief": {
		result: "Anggaran bayaran balik semasa mengisi borang cukai",
		noSalary: "Masukkan gaji untuk melihat cukainya",
		addSalary: "Masukkan gaji",
		year: "Tahun",
		open: "Lihat apa yang termasuk",
		counted: /^RM.13,350\.00 sudah dikira daripada Gaji$/,
		socsoEis: "RM 350.00 daripada RM 350.00",
		rules: (year: number) =>
			`Menggunakan peraturan tahun ${year}, daripada gaji yang anda simpan.`,
		filing:
			"Kebanyakan orang mengisi borang cukai bagi tahun 2025 sebelum 30 April.",
	},
} satisfies Record<Path, unknown>;

/** Saved Salary details, on the first load only: RM 6,000.00 at 30, single. */
async function seedSalary(page: Page, salary = 600_000) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("salary-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("salary-seeded", "1");
			}
		},
		[
			SALARY_KEY,
			JSON.stringify({
				salary,
				age: 30,
				status: "single",
				children: 0,
				skbbk: true,
				zakat: false,
				wifeDeduction: false,
				savedOn: "2026-06-05",
			}),
		],
	);
}

/** The browser's clock, fixed: the year the page opens on depends on the day (#290). */
const fixClock = (page: Page, iso = "2026-12-10T09:00:00") =>
	page.clock.setFixedTime(new Date(iso));

const refund = (page: Page) =>
	page.locator('[data-figure="refund"]').getAttribute("data-sen");
const resultCard = (page: Page, path: Path) =>
	page.getByRole("region", { name: WORDS[path].result });

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);
/** axe's WCAG A and AA violations on the page as it stands, as "rule (count)". */
const axeViolations = (page: Page) =>
	page.evaluate(async () => {
		const result = await (
			window as unknown as {
				axe: {
					run: (options: object) => Promise<{
						violations: { id: string; nodes: unknown[] }[];
					}>;
				};
			}
		).axe.run({
			runOnly: {
				type: "tag",
				values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
			},
		});
		return result.violations.map((v) => `${v.id} (${v.nodes.length})`);
	});
const atRest = async (page: Page) => {
	await page.mouse.move(0, 0);
	await page.waitForFunction(() =>
		document.getAnimations().every((a) => a.playState !== "running"),
	);
};

for (const path of PATHS)
	test(`${path}: on a phone, the result first; a year chosen works out that year and isn't kept`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		const W = WORDS[path];
		await fixClock(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await seedSalary(page);
		await page.goto(path);
		const card = resultCard(page, path);
		await expect(card).toBeVisible();
		// RM 6,000.00 single in 2026: PCB RM 2,490.00 for the year, RM 2,451.50 after reliefs.
		expect(await refund(page)).toBe("3850");
		await expect(card).toContainText(W.rules(2026));
		const year = page.getByRole("radiogroup", { name: W.year });
		// One column: the result comes before the year option.
		expect((await card.boundingBox())?.y ?? 0).toBeLessThan(
			(await year.boundingBox())?.y ?? 0,
		);
		await expect(year.getByRole("radio", { name: "2026" })).toBeChecked();
		await pick(page, "2025", "radio");
		await expect(year.getByRole("radio", { name: "2025" })).toBeChecked();
		await expect(card).toContainText(W.rules(2025));
		await page.reload();
		await expect(
			page
				.getByRole("radiogroup", { name: W.year })
				.getByRole("radio", { name: "2026" }),
		).toBeChecked();
		await expect(resultCard(page, path)).toContainText(W.rules(2026));
		expect(offsite).toEqual([]);
	});

for (const path of PATHS)
	test(`${path}: from 1 January to 30 April, the year before, with the filing line`, async ({
		page,
	}) => {
		const W = WORDS[path];
		await fixClock(page, "2026-02-15T09:00:00");
		await seedSalary(page);
		await page.goto(path);
		await expect(
			page
				.getByRole("radiogroup", { name: W.year })
				.getByRole("radio", { name: "2025" }),
		).toBeChecked();
		await expect(page.getByText(W.filing)).toBeVisible();
		await expect(resultCard(page, path)).toContainText(W.rules(2025));
	});

for (const path of PATHS)
	test(`${path}: "See what's included" opens what Salary already counts, from the keyboard too`, async ({
		page,
	}) => {
		const W = WORDS[path];
		await fixClock(page);
		await seedSalary(page);
		await page.goto(path);
		const counted = page.getByRole("region", { name: W.counted });
		await expect(counted).toBeVisible();
		await expect(counted.getByText(W.socsoEis)).toBeHidden();
		const open = counted.getByRole("button", { name: W.open });
		await open.focus();
		await page.keyboard.press("Enter");
		await expect(open).toHaveAttribute("aria-expanded", "true");
		await expect(counted.getByText(W.socsoEis)).toBeVisible();
		await page.keyboard.press("Enter");
		await expect(open).toHaveAttribute("aria-expanded", "false");
		await expect(counted.getByText(W.socsoEis)).toBeHidden();
	});

for (const path of PATHS)
	test(`${path}: from laptop width, the result on the right, level with the page's top`, async ({
		page,
	}) => {
		const W = WORDS[path];
		await fixClock(page);
		await seedSalary(page);
		for (const width of [1160, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(path);
			const card = await resultCard(page, path).boundingBox();
			const year = await page
				.getByRole("radiogroup", { name: W.year })
				.boundingBox();
			const h1 = await page.getByRole("heading", { level: 1 }).boundingBox();
			if (!card || !year || !h1) throw new Error("not on the page");
			expect(card.x, `${width}`).toBeGreaterThan(year.x + year.width);
			expect(card.y, `${width}`).toBeLessThanOrEqual(h1.y + h1.height);
			expect(await sideways(page), `${width}`).toBe(0);
		}
	});

for (const path of PATHS)
	test(`${path}: without a salary, the card asks for it and goes to Salary's form`, async ({
		page,
	}) => {
		const W = WORDS[path];
		const salary = path.replace("tax-relief", "salary");
		await fixClock(page);
		await page.goto(path);
		const card = page.getByRole("region", { name: W.noSalary });
		await expect(card).toBeVisible();
		await expect(page.locator("[data-figure]")).toHaveCount(0);
		await expect(card.getByRole("link", { name: W.addSalary })).toHaveAttribute(
			"href",
			`${salary}#edit`,
		);
		await card.getByRole("link", { name: W.addSalary }).click();
		// Salary takes the #edit off once it has opened the form, as from Commitments' card.
		await expect(page).toHaveURL(new RegExp(`${salary}$`));
		// The details form is open at its first field, as the header's Edit details opens it.
		await expect(
			page.getByRole("textbox", { name: salaryLabels(salary).salary }),
		).toBeFocused();
	});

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
				await fixClock(page);
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				if (salary) await seedSalary(page);
				await page.goto(path);
				await page.getByRole("heading", { level: 1 }).waitFor();
				if (salary) await page.getByRole("button", { name: W.open }).click();
				await page.addScriptTag({ content: AXE });
				await atRest(page);
				expect(
					await axeViolations(page),
					`${theme} ${salary ? "salary" : "none"}`,
				).toEqual([]);
				await context.close();
			}
	});

for (const path of PATHS)
	test(`${path}: at 320px with 200% text, nothing runs past the page, the list open`, async ({
		page,
	}) => {
		const W = WORDS[path];
		await fixClock(page);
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
