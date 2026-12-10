// Commitments in a real browser (#218, spec #205 "Testing Decisions", seam 6): add, edit and remove
// a line through the sheet, reload and keep it, in English and Malay; the keyboard through the
// sheet; axe in light and dark with the sheet open too; and no sideways scroll at 320px with 200%
// text. The header's one row with Commitments is site-header.spec.ts's.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { forbidOffsite, setTextSize, sideways, THEME_KEY } from "./page";

const KEY = "petawang-commitments";

/** A line as the page stores it. */
const line = (
	id: number,
	kind: string,
	amount: number,
	name = "",
): Record<string, unknown> => ({
	id,
	kind,
	amount,
	name,
	enteredIn: "2026-06",
});

/** Saved lines, put in storage before the page reads them, on the first load only. */
async function seedLines(page: Page, lines: Record<string, unknown>[]) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("seeded", "1");
			}
		},
		[KEY, JSON.stringify({ lines })],
	);
}

const stored = (page: Page) =>
	page.evaluate(
		(key) => JSON.parse(localStorage.getItem(key) ?? "null"),
		KEY,
	) as Promise<{
		lines: { kind: string; amount: number; name: string }[];
	} | null>;

const region = (page: Page, name: string) => page.getByRole("region", { name });
const rowsOf = async (page: Page, name: string) =>
	(await region(page, name).getByRole("listitem").allInnerTexts()).map((t) =>
		t.replace(/\s+/g, " ").trim(),
	);

const WORDS = {
	en: {
		path: "/commitments",
		add: "Add a commitment",
		save: "Save commitment",
		saveEdit: "Save changes",
		remove: "Remove this commitment",
		yes: "Remove",
		loans: "Loans and credit",
		payments: "Other monthly payments",
		car: "Car or motorbike loan",
		rent: "Rent",
		amount: "Monthly instalment",
		rentAmount: "Amount each month",
		name: "Name (optional)",
		editMyvi: "Edit Myvi",
		total: "Total a month",
	},
	ms: {
		path: "/ms/commitments",
		add: "Tambah komitmen",
		save: "Simpan komitmen",
		saveEdit: "Simpan perubahan",
		remove: "Buang komitmen ini",
		yes: "Buang",
		loans: "Pinjaman dan kredit",
		payments: "Bayaran bulanan lain",
		car: "Pinjaman kereta atau motosikal",
		rent: "Sewa",
		amount: "Ansuran bulanan",
		rentAmount: "Jumlah setiap bulan",
		name: "Nama (pilihan)",
		editMyvi: "Edit Myvi",
		total: "Jumlah sebulan",
	},
} as const;

for (const lang of ["en", "ms"] as const) {
	const W = WORDS[lang];
	test(`${W.path}: add, edit and remove a line, and a reload keeps the list`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(W.path);
		const dialog = page.getByRole("dialog");

		// Add a car loan, named.
		await page.getByRole("button", { name: W.add }).click();
		await dialog.getByRole("button", { name: W.car }).click();
		await expect(dialog.getByRole("textbox", { name: W.amount })).toBeFocused();
		await page.keyboard.type("706.70");
		await dialog.getByRole("textbox", { name: W.name }).fill("Myvi");
		await dialog.getByRole("button", { name: W.save }).click();
		await expect(dialog).toHaveCount(0);
		// Add rent, by Enter in its field.
		await page.getByRole("button", { name: W.add }).click();
		await dialog.getByRole("button", { name: W.rent, exact: true }).click();
		await expect(
			dialog.getByRole("textbox", { name: W.rentAmount }),
		).toBeFocused();
		await page.keyboard.type("900");
		await page.keyboard.press("Enter");
		await expect(dialog).toHaveCount(0);
		await expect(page.getByRole("button", { name: W.add })).toBeFocused();

		expect(await rowsOf(page, W.loans)).toEqual([`Myvi ${W.car} RM 706.70`]);
		expect(await rowsOf(page, W.payments)).toEqual([`${W.rent} RM 900.00`]);
		await expect(
			region(page, W.loans).locator('[data-figure="loans-total"]'),
		).toHaveAttribute("data-sen", "70670");

		// Reload: the list is still there.
		await page.reload();
		await page.getByRole("heading", { level: 1 }).waitFor();
		expect(await rowsOf(page, W.loans)).toEqual([`Myvi ${W.car} RM 706.70`]);

		// Edit it: the same form, with its figure, Save changes.
		await page.getByRole("button", { name: W.editMyvi }).click();
		const amount = dialog.getByRole("textbox", { name: W.amount });
		await expect(amount).toBeFocused();
		await expect(amount).toHaveValue(/706\.70/);
		await amount.fill("650");
		await dialog.getByRole("button", { name: W.saveEdit }).click();
		await expect(dialog).toHaveCount(0);
		await expect(page.getByRole("button", { name: W.editMyvi })).toBeFocused();
		expect(await rowsOf(page, W.loans)).toEqual([`Myvi ${W.car} RM 650.00`]);

		// Remove it: asked inline first.
		await page.getByRole("button", { name: W.editMyvi }).click();
		await dialog.getByRole("button", { name: W.remove }).click();
		const question = dialog.getByRole("group");
		await expect(question).toBeVisible();
		await question.getByRole("button", { name: W.yes, exact: true }).click();
		await expect(dialog).toHaveCount(0);
		await expect(page.getByRole("button", { name: W.add })).toBeFocused();
		expect(await rowsOf(page, W.loans)).toEqual([]);
		expect((await stored(page))?.lines.map((l) => l.kind)).toEqual(["rent"]);

		await page.reload();
		// Wait for the list, not only the load (RE218-N1).
		await expect
			.poll(() => rowsOf(page, W.payments))
			.toEqual([`${W.rent} RM 900.00`]);
		expect(offsite).toEqual([]);
	});
}

test("the keyboard: the picker, Back, Escape, and focus back where it was", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/commitments");
	const add = page.getByRole("button", { name: "Add a commitment" });
	await add.focus();
	await page.keyboard.press("Enter");
	const dialog = page.getByRole("dialog", { name: "Add a commitment" });
	await expect(dialog).toBeVisible();
	// Tab to Rent and choose it.
	const rent = dialog.getByRole("button", { name: "Rent", exact: true });
	for (
		let i = 0;
		i < 12 && !(await rent.evaluate((b) => b === document.activeElement));
		i++
	)
		await page.keyboard.press("Tab");
	await expect(rent).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page.getByRole("dialog", { name: "Add rent" })).toBeVisible();
	await page
		.getByRole("button", { name: "Back to the kinds of commitment" })
		.click();
	await expect(dialog).toBeVisible();
	await expect(rent).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toHaveCount(0);
	await expect(add).toBeFocused();
});

for (const [path, add, rent, save, full] of [
	[
		"/commitments",
		"Add a commitment",
		"Rent",
		"Save commitment",
		"You've added 20 lines",
	],
	[
		"/ms/commitments",
		"Tambah komitmen",
		"Sewa",
		"Simpan komitmen",
		"Anda sudah menambah 20 baris",
	],
] as const)
	test(`${path}: saving the 20th line moves focus to the message that takes Add's place`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await seedLines(
			page,
			Array.from({ length: 19 }, (_, i) => line(i + 1, "rent", 10_000)),
		);
		await page.goto(path);
		const dialog = page.getByRole("dialog");
		await page.getByRole("button", { name: add }).click();
		await dialog.getByRole("button", { name: rent, exact: true }).click();
		await page.keyboard.type("100");
		await dialog.getByRole("button", { name: save }).click();
		await expect(dialog).toHaveCount(0);
		await expect(page.getByRole("button", { name: add })).toHaveCount(0);
		const message = page.locator("#commitment-full");
		await expect(message).toContainText(full);
		await expect(message).toBeFocused();
	});

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);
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
const atRest = (page: Page) =>
	page.waitForFunction(() =>
		document.getAnimations().every((a) => a.playState !== "running"),
	);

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
			await page.addScriptTag({ content: AXE });
			await atRest(page);
			expect(await axeViolations(page), `${theme}`).toEqual([]);
			await page.getByRole("button", { name: "Edit Myvi" }).click();
			await page.getByRole("dialog").waitFor();
			await page.getByRole("dialog").getByRole("button").last().click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} form`).toEqual([]);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.locator("main").getByRole("button").last().click();
			await page.getByRole("dialog").waitFor();
			await atRest(page);
			expect(await axeViolations(page), `${theme} picker`).toEqual([]);
			await context.close();
		}
	});

/** 20 lines, the most the list holds, with long names. */
const FULL = Array.from({ length: 20 }, (_, i) =>
	line(
		i + 1,
		["house", "personal", "bnpl", "ptptn", "otherLoan", "otherPayment"][i % 6],
		99_999_999,
		i % 2 ? "Pinjaman koperasi untuk ubah suai rumah" : "",
	),
);

for (const width of [314, 320, 375])
	test(`no sideways scroll at ${width}px with 200% text: a full list, the picker and a form, in both languages`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedLines(page, FULL);
		const wide: string[] = [];
		for (const path of ["/commitments", "/ms/commitments"]) {
			await page.goto(path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} ${at} by ${by}px`);
				const past = await page.evaluate(() =>
					[
						...document.querySelectorAll(
							"main li, main section, [role=dialog] *",
						),
					]
						.filter(
							(el) =>
								el.getBoundingClientRect().right >
								document.documentElement.clientWidth + 0.5,
						)
						.map((el) => el.tagName.toLowerCase()),
				);
				for (const tag of past) wide.push(`${path} ${at}: a ${tag} runs past`);
			};
			await check("list");
			// The totals' figures sit under their words when they don't fit beside them.
			const totals = await page
				.locator("[data-figure$='-total']")
				.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
			for (const right of totals)
				expect(right).toBeLessThanOrEqual(
					await page.evaluate(() => document.documentElement.clientWidth),
				);
			await page.locator("main li button").first().click();
			await page.getByRole("dialog").waitFor();
			await atRest(page);
			await check("form");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			// The list is full: remove one line to reach the picker.
			await page.locator("main li button").first().click();
			await page.getByRole("dialog").getByRole("button").last().click();
			await page.getByRole("group").getByRole("button").first().click();
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.locator("main > button").click();
			await page.getByRole("dialog").waitFor();
			await atRest(page);
			await check("picker");
			await page.keyboard.press("Escape");
			// Back to 20 for the other language.
			await page.evaluate(
				([key, value]) => localStorage.setItem(key, value),
				[KEY, JSON.stringify({ lines: FULL })],
			);
		}
		expect(wide).toEqual([]);
	});
