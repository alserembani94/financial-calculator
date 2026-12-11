// Commitments in a real browser (#218, spec #205 "Testing Decisions", seam 6): add, edit and remove
// a line through the sheet, reload and keep it, in English and Malay; the keyboard through the
// sheet; axe in light and dark with the sheet open too; and no sideways scroll at 320px with 200%
// text. With a saved salary (#219): what's left after commitments, beside the lists from laptop
// width, its legend and the totals stacking at 200% text, and the way to Salary without one. The header's one row with Commitments is site-header.spec.ts's.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
	forbidOffsite,
	SALARY_KEY,
	setTextSize,
	sideways,
	THEME_KEY,
} from "./page";
import { salaryLabels } from "./words";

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
			await page.locator("#commitment-add").click();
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

/** Saved Salary details, on the first load only: RM 5,000.00 at 30 is RM 4,268.20 take-home. */
async function seedSalary(page: Page, salary = 500_000) {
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

const HERO = {
	"/commitments": "Left after commitments a month",
	"/ms/commitments": "Baki selepas komitmen sebulan",
} as const;
const leftAfter = (page: Page) =>
	page.locator('[data-figure="left-after"]').getAttribute("data-sen");

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: what's left leads the page, follows an added line, and a reload keeps it`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await seedSalary(page);
		await seedLines(page, SOME);
		await page.goto(path);
		const hero = page.getByRole("region", { name: HERO[path] });
		await expect(hero).toBeVisible();
		// RM 4,268.20 less RM 706.70, RM 150.00 (5% of RM 3,000.00), RM 900.00 and RM 100.00.
		expect(await leftAfter(page)).toBe("241150");
		// On a phone, one column: the results come before the lists.
		const loans = page.locator("section", {
			has: page.locator('[data-figure="loans-total"]'),
		});
		expect((await hero.boundingBox())?.y ?? 0).toBeLessThan(
			(await loans.boundingBox())?.y ?? 0,
		);
		await page.locator("#commitment-add").click();
		const dialog = page.getByRole("dialog");
		await dialog.locator('[data-kind="house"]').click();
		// Typed once the form has taken focus; on CI's slower runner keys sent earlier are lost.
		await expect(dialog.locator("#commitment-amount")).toBeFocused();
		await page.keyboard.type("1000");
		await page.keyboard.press("Enter");
		await expect(dialog).toHaveCount(0);
		await expect(page.locator("#commitment-add")).toBeFocused();
		await expect.poll(() => leftAfter(page)).toBe(String(241_150 - 100_000));
		await page.reload();
		// Wait for the figure, not only the load (RE218-N1).
		await expect.poll(() => leftAfter(page)).toBe("141150");
		expect(offsite).toEqual([]);
	});

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: from laptop width, the lists on the left and the results on the right`, async ({
		page,
	}) => {
		await seedSalary(page);
		await seedLines(page, SOME);
		for (const width of [1160, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(path);
			const hero = await page
				.getByRole("region", { name: HERO[path] })
				.boundingBox();
			const lists = await page
				.locator("section", {
					has: page.locator('[data-figure="loans-total"]'),
				})
				.boundingBox();
			const h1 = await page.getByRole("heading", { level: 1 }).boundingBox();
			if (!hero || !lists || !h1) throw new Error("not on the page");
			expect(hero.x, `${width}`).toBeGreaterThan(lists.x + lists.width);
			// Level with the page's top, not under it.
			expect(hero.y, `${width}`).toBeLessThanOrEqual(h1.y + h1.height);
			expect(await sideways(page), `${width}`).toBe(0);
		}
	});

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: from laptop width, an amount over 12 characters isn't held to the phone's 40px`, async ({
		page,
	}) => {
		// RM 4,268.20 take-home less RM 24,268.20: "-RM 20,000.00", 13 characters (CR219-2). The
		// laptop size is 48px, cut only by the card's width: 14% × 12 ÷ 13 of a 368px card is 47.6px.
		await page.setViewportSize({ width: 1440, height: 900 });
		await seedSalary(page);
		await seedLines(page, [line(1, "house", 2_426_820)]);
		await page.goto(path);
		const figure = page.locator('[data-figure="left-after"]');
		await expect(figure).toHaveAttribute("data-sen", "-2000000");
		const size = await figure.evaluate((e) =>
			Number.parseFloat(getComputedStyle(e).fontSize),
		);
		expect(size).toBeGreaterThan(47);
		expect(size).toBeLessThanOrEqual(48);
	});

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: from laptop width, a taller results column leaves the lists right under the page's top`, async ({
		page,
	}) => {
		// The hero made taller than the top and the lists together: the extra height goes to the
		// rows under the top's, not the top's (CR219-1). Since PM220-3 the hero is its own box
		// (`main > div` 1), the lists the next, and DSR and NDI after them.
		await page.setViewportSize({ width: 1160, height: 900 });
		await seedSalary(page);
		await page.goto(path);
		await page.locator('[data-figure="left-after"]').waitFor();
		await page.evaluate(() => document.fonts.ready);
		await page
			.locator("main > div")
			.nth(1)
			.evaluate((results) => {
				(results as HTMLElement).style.minHeight = "900px";
			});
		const [top, results, lists] = await page
			.locator("main > div")
			.evaluateAll((columns) =>
				columns.map((column) => column.getBoundingClientRect().toJSON()),
			);
		const listsEnd = await page
			.locator("main > div")
			.nth(2)
			.evaluate((column) =>
				Math.max(
					...[...column.children].map((e) => e.getBoundingClientRect().bottom),
				),
			);
		const gap = await page
			.locator("main")
			.evaluate((main) => Number.parseFloat(getComputedStyle(main).rowGap));
		expect(results.height).toBeGreaterThan(listsEnd - top.top);
		expect(lists.top - top.bottom).toBeLessThanOrEqual(gap + 0.5);
	});

for (const [path, add, salary] of [
	["/commitments", "Add your salary", "/salary"],
	["/ms/commitments", "Masukkan gaji", "/ms/salary"],
] as const)
	test(`${path}: with no salary, its link opens Salary's details form`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await seedLines(page, SOME);
		await page.goto(path);
		await expect(page.getByRole("region", { name: HERO[path] })).toHaveCount(0);
		await page.getByRole("link", { name: add, exact: true }).click();
		await expect(page).toHaveURL(new RegExp(`${salary}$`));
		// The details form is open at its first field, as the header's Edit details opens it.
		await expect(
			page.getByRole("textbox", { name: salaryLabels(salary).salary }),
		).toBeFocused();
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
				await page.addScriptTag({ content: AXE });
				await atRest(page);
				expect(await axeViolations(page), `${theme} ${salary}`).toEqual([]);
				await context.close();
			}
	});

for (const width of [314, 320, 375])
	test(`no sideways scroll at ${width}px with 200% text: the results' legend and the totals stack, in both languages`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page);
		await seedLines(page, FULL);
		const wide: string[] = [];
		for (const path of ["/commitments", "/ms/commitments"]) {
			await page.goto(path);
			await page.locator('[data-figure="left-after"]').waitFor();
			await page.evaluate(() => document.fonts.ready);
			const by = await sideways(page);
			if (by > 0) wide.push(`${path} by ${by}px`);
			const view = await page.evaluate(
				() => document.documentElement.clientWidth,
			);
			// Every figure in the results and the lists ends inside the page, and the results don't
			// scroll inside themselves.
			for (const [figure, right] of await page
				.locator("[data-figure]")
				.evaluateAll((els) =>
					els.map(
						(e) =>
							[
								e.getAttribute("data-figure"),
								e.getBoundingClientRect().right,
							] as const,
					),
				))
				if (right > view + 0.5) wide.push(`${path} ${figure} ends at ${right}`);
			const hero = page.getByRole("region", {
				name: HERO[path as keyof typeof HERO],
			});
			const inner = await hero.evaluate((e) => e.scrollWidth - e.clientWidth);
			if (inner > 0) wide.push(`${path} the results scroll by ${inner}px`);
			// The legend's figures sit under their names when they don't fit beside them. Each dot stays
			// on its name's first line (QA219-1), and the "·" ends the amount's line rather than
			// starting the share's.
			for (const legend of await hero
				.getByRole("listitem")
				.evaluateAll((items) =>
					items.map((li) => {
						const [named, figures] = li.children;
						const [dot, name] = named.children;
						const [amount, dotAfter] = figures.children[0].children;
						const box = (e: Element) => e.getBoundingClientRect();
						const nameLine = name.getClientRects()[0];
						return {
							name: box(name).bottom,
							figures: box(figures).top,
							dotBeside:
								box(dot).right <= box(name).left &&
								box(dot).top >= nameLine.top - 0.5 &&
								box(dot).bottom <= nameLine.bottom + 0.5,
							separatorWithAmount:
								Math.abs(box(dotAfter).bottom - box(amount).bottom) < 1,
						};
					}),
				)) {
				expect(legend.figures, path).toBeGreaterThanOrEqual(legend.name - 0.5);
				expect(legend.dotBeside, path).toBe(true);
				expect(legend.separatorWithAmount, path).toBe(true);
			}
		}
		expect(wide).toEqual([]);
	});

// #220: the DSR and NDI cards.
const MEASURES = {
	"/commitments": {
		dsr: "Debt service ratio (DSR)",
		ndi: "Net disposable income (NDI)",
	},
	"/ms/commitments": {
		dsr: "Nisbah khidmat hutang (DSR)",
		ndi: "Pendapatan boleh guna bersih (NDI)",
	},
} as const;

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: DSR and NDI come after the lists on a phone, and under the hero from laptop width`, async ({
		page,
	}) => {
		await seedSalary(page);
		await seedLines(page, SOME);
		const box = async (name: string) => {
			const found = await page.getByRole("region", { name }).boundingBox();
			if (!found) throw new Error(`${name} isn't on the page`);
			return found;
		};
		const listsBox = async () => {
			const found = await page
				.locator("section", {
					has: page.locator('[data-figure="payments-total"]'),
				})
				.boundingBox();
			if (!found) throw new Error("no lists");
			return found;
		};
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(path);
		// RM 706.70 and RM 150.00 of RM 4,268.20: 20.07%, and NDI RM 3,411.50. Wait for the figures.
		await expect(page.locator('[data-figure="dsr"]')).toHaveAttribute(
			"data-basis-points",
			"2007",
		);
		await expect(page.locator('[data-figure="ndi"]')).toHaveAttribute(
			"data-sen",
			"341150",
		);
		{
			const hero = await box(HERO[path]);
			const lists = await listsBox();
			const dsr = await box(MEASURES[path].dsr);
			const ndi = await box(MEASURES[path].ndi);
			expect(hero.y).toBeLessThan(lists.y);
			expect(dsr.y).toBeGreaterThan(lists.y + lists.height);
			expect(ndi.y).toBeGreaterThan(dsr.y + dsr.height);
			expect(await sideways(page)).toBe(0);
			// The page's order is the order it shows (PM220-3): a screen reader meets the lists before
			// the cards, and Tab goes from Add to DSR's first source link, not back up the page.
			await page.locator("#commitment-add").focus();
			await page.keyboard.press("Tab");
			await expect(
				page
					.getByRole("region", { name: MEASURES[path].dsr })
					.getByRole("link")
					.first(),
			).toBeFocused();
		}
		for (const width of [1160, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(path);
			await page.locator('[data-figure="dsr"]').waitFor();
			const hero = await box(HERO[path]);
			const lists = await listsBox();
			const dsr = await box(MEASURES[path].dsr);
			const ndi = await box(MEASURES[path].ndi);
			const gap = await page
				.locator("main")
				.evaluate((main) => Number.parseFloat(getComputedStyle(main).rowGap));
			// In the results column, right under the hero, then NDI.
			expect(dsr.x, `${width}`).toBeGreaterThan(lists.x + lists.width);
			expect(Math.abs(dsr.x - hero.x), `${width}`).toBeLessThan(0.5);
			expect(dsr.y - (hero.y + hero.height), `${width}`).toBeLessThanOrEqual(
				gap + 0.5,
			);
			expect(ndi.y, `${width}`).toBeGreaterThan(dsr.y + dsr.height);
			// The cards make the results column taller than the lists: the lists stay under the top.
			const h1 = await page.getByRole("heading", { level: 1 }).boundingBox();
			const top = await page.locator("main > div").first().boundingBox();
			const loans = await page
				.locator("section", {
					has: page.locator('[data-figure="loans-total"]'),
				})
				.boundingBox();
			if (!h1 || !top || !loans) throw new Error("not on the page");
			expect(ndi.y + ndi.height, `${width}`).toBeGreaterThan(
				lists.y + lists.height,
			);
			expect(loans.y - (top.y + top.height), `${width}`).toBeLessThanOrEqual(
				gap + 0.5,
			);
			expect(await sideways(page), `${width}`).toBe(0);
		}
	});

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: from laptop width, with no salary, the lists stay right under the page's top`, async ({
		page,
	}) => {
		// The card asking for a salary, the results column's shortest box, alone in its two rows: the
		// lists still start one row gap under the top, not under an empty row (PM220-3's layout).
		await seedLines(page, SOME);
		for (const width of [1160, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(path);
			await page.locator('[data-figure="loans-total"]').waitFor();
			await page.evaluate(() => document.fonts.ready);
			const top = await page.locator("main > div").first().boundingBox();
			const loans = await page
				.locator("section", {
					has: page.locator('[data-figure="loans-total"]'),
				})
				.boundingBox();
			const gap = await page
				.locator("main")
				.evaluate((main) => Number.parseFloat(getComputedStyle(main).rowGap));
			if (!top || !loans) throw new Error("not on the page");
			expect(loans.y - (top.y + top.height), `${width}`).toBeLessThanOrEqual(
				gap + 0.5,
			);
		}
	});

for (const width of [314, 320, 375])
	test(`no sideways scroll at ${width}px with 200% text: the DSR scale's labels stay in its card, in both languages`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page);
		const wide: string[] = [];
		// DSR above 100%, at the scale's right end; then a small one, near its left end.
		for (const lines of [FULL, [line(1, "personal", 1_000)]])
			for (const path of ["/commitments", "/ms/commitments"] as const) {
				await page.goto(path);
				await page.evaluate(
					([key, value]) => localStorage.setItem(key, value),
					[KEY, JSON.stringify({ lines })],
				);
				await page.reload();
				await page.locator('[data-figure="dsr"]').waitFor();
				await page.evaluate(() => document.fonts.ready);
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} by ${by}px`);
				const card = page.getByRole("region", { name: MEASURES[path].dsr });
				const out = await card.evaluate((section) => {
					const edge = section.getBoundingClientRect();
					return [...section.querySelectorAll("[role=img] span, [role=img] p")]
						.map((e) => e.getBoundingClientRect())
						.filter(
							(r) => r.left < edge.left - 0.5 || r.right > edge.right + 0.5,
						)
						.map(
							(r) => `${r.left}-${r.right} outside ${edge.left}-${edge.right}`,
						);
				});
				for (const each of out) wide.push(`${path}: ${each}`);
				for (const name of [MEASURES[path].dsr, MEASURES[path].ndi]) {
					const region = page.getByRole("region", { name });
					const inner = await region.evaluate(
						(e) => e.scrollWidth - e.clientWidth,
					);
					if (inner > 0) wide.push(`${path} ${name} scrolls by ${inner}px`);
				}
			}
		expect(wide).toEqual([]);
	});
