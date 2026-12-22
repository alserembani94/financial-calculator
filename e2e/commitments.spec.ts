// Commitments in a real browser (#218, spec #205 "Testing Decisions", seam 6): add, edit and remove
// a line through the sheet, reload and keep it, in English and Malay; the keyboard through the
// sheet; axe in light and dark with the sheet open too; and no sideways scroll at 320px with 200%
// text. The card, BNPL, insurance and other payment forms, and Salary's zakat (#221). The interest choice and loan details (#222).
// Counting down, ended lines, reminders, Remove all and Clear saved details' question (#223). With a saved
// salary (#219): what's left after commitments, beside the lists from laptop
// width, its legend and the totals stacking at 200% text, and the way to Salary without one. The header's one row with Commitments is site-header.spec.ts's.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
	clippedIn,
	forbidOffsite,
	pick,
	runsPast,
	SALARY_KEY,
	setTextSize,
	sideways,
	THEME_KEY,
} from "./page";
import { settle } from "./settle";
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
});

/**
 * Saved lines, put in storage before the page reads them, on the first load only. A line with no
 * month entered is dated to this month by the browser's own clock as the page loads, so it has no
 * reminder and nothing counted down (#223), even in a run that crosses a month's end (CR223-8).
 * The tests of counting down give their months, and fix the browser's clock (`fixClock`).
 */
async function seedLines(page: Page, lines: Record<string, unknown>[]) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("seeded")) {
				const today = new Date();
				const enteredIn = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
				const saved = JSON.parse(value) as { lines: object[] };
				localStorage.setItem(
					key,
					JSON.stringify({
						lines: saved.lines.map((each) => ({ enteredIn, ...each })),
					}),
				);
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
/** A list's rows as they read, each without its CCRIS tag (#226), which its own tests read. */
const rowsOf = async (page: Page, name: string) =>
	(
		await region(page, name)
			.getByRole("listitem")
			.evaluateAll((rows) =>
				rows.map((row) => {
					const copy = row.cloneNode(true) as HTMLElement;
					for (const tag of copy.querySelectorAll("[data-ccris-tag]"))
						tag.remove();
					// innerText needs the copy laid out: it reads as shown, as before.
					copy.style.position = "absolute";
					document.body.append(copy);
					const text = copy.innerText;
					copy.remove();
					return text;
				}),
			)
	).map((t) => t.replace(/\s+/g, " ").trim());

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
		// Typed once the form has taken focus; on a slow runner (CI) keys sent earlier are lost.
		await expect(dialog.locator("#commitment-amount")).toBeFocused();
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
/** Once nothing moves: settle.ts, which also waits out the gap before a transition starts. */
const atRest = (page: Page) => settle(page);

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
			await page.locator("#commitment-add").click();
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
async function seedSalary(page: Page, salary = 500_000, zakat = false) {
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
				zakat,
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
		// rows under the inputs', not the inputs' (CR219-1, CR417-1). Since #418 the top and the lists
		// are the inputs column, the hero the result column beside them, and DSR, NDI and the rest
		// under the lists.
		await page.setViewportSize({ width: 1160, height: 900 });
		await seedSalary(page);
		await page.goto(path);
		await page.locator('[data-figure="left-after"]').waitFor();
		await page.evaluate(() => document.fonts.ready);
		await page.locator("main > [data-column='result']").evaluate((results) => {
			(results as HTMLElement).style.minHeight = "1500px";
		});
		const box = (column: string) =>
			page
				.locator(`main > [data-column='${column}']`)
				.evaluate((c) => c.getBoundingClientRect().toJSON());
		const [inputs, results, more] = await Promise.all(
			["inputs", "result", "more"].map(box),
		);
		const [top, lists] = await page
			.locator("main > [data-column='inputs'] > div")
			.evaluateAll((parts) =>
				parts.map((part) => part.getBoundingClientRect().toJSON()),
			);
		const gap = await page
			.locator("main")
			.evaluate((main) => Number.parseFloat(getComputedStyle(main).rowGap));
		expect(results.height).toBeGreaterThan(inputs.height + more.height);
		expect(lists.top - top.bottom).toBeLessThanOrEqual(gap + 0.5);
		expect(more.top - inputs.bottom).toBeLessThanOrEqual(gap + 0.5);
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
	test(`${path}: DSR and NDI come after the lists on a phone, and under the lists from laptop width, the hero beside them`, async ({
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
			// the cards, and Tab goes from Add, through Remove all (#223), to DSR's first source link,
			// not back up the page.
			await page.locator("#commitment-add").focus();
			await page.keyboard.press("Tab");
			await expect(page.locator("#commitment-remove-all")).toBeFocused();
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
			// Two columns (#418): the hero on the right, beside the lists; DSR right under the inputs
			// column (the lists, Add and the rest), in their column, then NDI.
			const inputs = await page
				.locator("main > [data-column='inputs']")
				.boundingBox();
			if (!inputs) throw new Error("no inputs column");
			expect(hero.x, `${width}`).toBeGreaterThan(lists.x + lists.width);
			expect(Math.abs(dsr.x - lists.x), `${width}`).toBeLessThan(0.5);
			expect(dsr.y, `${width}`).toBeGreaterThan(lists.y + lists.height);
			expect(
				dsr.y - (inputs.y + inputs.height),
				`${width}`,
			).toBeLessThanOrEqual(gap + 0.5);
			expect(ndi.y, `${width}`).toBeGreaterThan(dsr.y + dsr.height);
			// The lists stay right under the top.
			const h1 = await page.getByRole("heading", { level: 1 }).boundingBox();
			const top = await page
				.locator("main > [data-column='inputs'] > div")
				.first()
				.boundingBox();
			const loans = await page
				.locator("section", {
					has: page.locator('[data-figure="loans-total"]'),
				})
				.boundingBox();
			if (!h1 || !top || !loans) throw new Error("not on the page");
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
		// The card asking for a salary, the results column's shortest box, alone in its column: the
		// lists still start one gap under the top, not under an empty row (PM220-3's layout; since
		// #418 the top and the lists share the inputs column).
		await seedLines(page, SOME);
		for (const width of [1160, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(path);
			await page.locator('[data-figure="loans-total"]').waitFor();
			await page.evaluate(() => document.fonts.ready);
			const top = await page
				.locator("main > [data-column='inputs'] > div")
				.first()
				.boundingBox();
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

// #221: the card's statement month, BNPL every two weeks, yearly insurance, what an other payment
// is for, and Salary's zakat.
const FORMS_221 = {
	en: {
		path: "/commitments",
		add: "Add a commitment",
		save: "Save commitment",
		card: "Credit card",
		bnpl: "Buy now, pay later",
		insurance: "Insurance or takaful",
		other: "Other regular payment",
		statement: /Statement month$/,
		purpose: /What it's for$/,
		roadTax: "Road tax",
		left: "Payments left",
		often: "How often",
		fortnightly: "Every two weeks",
		yearly: "Every year",
		error: "Please enter a whole number of payments left, from 1 to 60",
		counted: "Counted as RM 260.00 a month.",
		// 4 payments left, paid in 2 months (#446).
		countedLeft: "Counted as RM 240.00 a month.",
		loans: "Loans and credit",
		payments: "Other monthly payments",
		rows: {
			card: (month: string) =>
				`Credit card Minimum: 5% of RM 3,000.00 · Statement, ${month} RM 150.00`,
			bnpl: "Buy now, pay later 4 payments left RM 240.00",
			insurance:
				"Insurance or takaful RM 1,200.00 a year, counted as RM 100.00 a month RM 100.00",
			other: "Other regular payment RM 90.00",
		},
		zakat: "Zakat, from your salary breakdown",
		zakatLink: "Change it on Salary",
		lang: "en-MY",
	},
	ms: {
		path: "/ms/commitments",
		add: "Tambah komitmen",
		save: "Simpan komitmen",
		card: "Kad kredit",
		bnpl: "Beli sekarang, bayar kemudian",
		insurance: "Insurans atau takaful",
		other: "Bayaran tetap lain",
		statement: /Bulan penyata$/,
		purpose: /Untuk apa$/,
		roadTax: "Cukai jalan",
		left: "Baki bayaran",
		often: "Kekerapan",
		fortnightly: "Setiap dua minggu",
		yearly: "Setiap tahun",
		error: "Sila masukkan baki bayaran sebagai nombor bulat, dari 1 hingga 60",
		counted: "Dikira sebagai RM 260.00 sebulan.",
		countedLeft: "Dikira sebagai RM 240.00 sebulan.",
		loans: "Pinjaman dan kredit",
		payments: "Bayaran bulanan lain",
		rows: {
			card: (month: string) =>
				`Kad kredit Minimum: 5% daripada RM 3,000.00 · Penyata ${month} RM 150.00`,
			bnpl: "Beli sekarang, bayar kemudian Tinggal 4 bayaran RM 240.00",
			insurance:
				"Insurans atau takaful RM 1,200.00 setahun, dikira sebagai RM 100.00 sebulan RM 100.00",
			other: "Bayaran tetap lain RM 90.00",
		},
		zakat: "Zakat, daripada pecahan gaji anda",
		zakatLink: "Ubah di halaman Gaji",
		lang: "ms-MY",
	},
} as const;

/** Last month as the page writes it, in the device's time zone, as the page counts months. */
const lastMonth = (page: Page, locale: string) =>
	page.evaluate((locale) => {
		const now = new Date();
		return new Intl.DateTimeFormat(locale, {
			month: "long",
			year: "numeric",
			timeZone: "UTC",
		}).format(new Date(Date.UTC(now.getFullYear(), now.getMonth() - 1, 1)));
	}, locale);

for (const lang of ["en", "ms"] as const) {
	const W = FORMS_221[lang];
	test(`${W.path}: a card's statement month, BNPL every two weeks, yearly insurance and what a payment is for, kept on reload (#221)`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		const dialog = page.getByRole("dialog");
		const open = async (kind: string) => {
			await page.getByRole("button", { name: W.add }).click();
			await dialog.getByRole("button", { name: kind, exact: true }).click();
			await expect(dialog.locator("#commitment-amount")).toBeFocused();
		};
		const saved = async () => {
			await dialog.getByRole("button", { name: W.save }).click();
			await expect(dialog).toHaveCount(0);
			await expect(page.getByRole("button", { name: W.add })).toBeFocused();
		};

		// A card: the month picked by keyboard; Escape closes the list, not the sheet.
		await open(W.card);
		await page.keyboard.type("3000");
		const month = await lastMonth(page, W.lang);
		const statement = dialog.getByRole("button", { name: W.statement });
		await statement.focus();
		await page.keyboard.press("Enter");
		await expect(page.getByRole("listbox")).toBeVisible();
		// Escape once the list has finished opening, as a person would see it.
		await atRest(page);
		await page.keyboard.press("Escape");
		await expect(page.getByRole("listbox")).toHaveCount(0);
		await expect(dialog).toBeVisible();
		await expect(statement).toBeFocused();
		await statement.click();
		// Picked once the list has finished opening, as a person sees it: on CI's slower runner a
		// click mid-opening could land before the list was ready to hand focus back.
		await page.getByRole("listbox").waitFor();
		await atRest(page);
		await page.getByRole("option", { name: month }).click();
		await expect(page.getByRole("listbox")).toHaveCount(0);
		await expect(statement).toBeFocused();
		await expect(statement).toContainText(month);
		await saved();

		// BNPL: Save without payments left moves focus to it, with the error.
		await open(W.bnpl);
		await page.keyboard.type("120");
		await pick(page, W.fortnightly, "radio");
		await expect(dialog.getByText(W.counted)).toBeVisible();
		await dialog.getByRole("button", { name: W.save }).click();
		const left = dialog.getByRole("textbox", { name: W.left });
		await expect(left).toBeFocused();
		await expect(dialog.getByText(W.error)).toBeVisible();
		await page.keyboard.type("4");
		await expect(dialog.getByText(W.countedLeft)).toBeVisible();
		await page.keyboard.press("Enter");
		await expect(dialog).toHaveCount(0);
		await expect(page.getByRole("button", { name: W.add })).toBeFocused();

		// Insurance yearly.
		await open(W.insurance);
		await page.keyboard.type("1200");
		await pick(page, W.yearly, "radio");
		await saved();

		// Other payment: what it's for.
		await open(W.other);
		await page.keyboard.type("90");
		await dialog.getByRole("button", { name: W.purpose }).click();
		// Picked once the list has finished opening, as a person sees it: on CI's slower runner a
		// click mid-opening could land before the list was ready to hand focus back.
		await page.getByRole("listbox").waitFor();
		await atRest(page);
		await page.getByRole("option", { name: W.roadTax }).click();
		await expect(dialog.getByRole("button", { name: W.purpose })).toBeFocused();
		await saved();

		const expected = {
			loans: [W.rows.card(month), W.rows.bnpl],
			payments: [W.rows.insurance, W.rows.other],
		};
		expect(await rowsOf(page, W.loans)).toEqual(expected.loans);
		expect(await rowsOf(page, W.payments)).toEqual(expected.payments);
		await page.reload();
		await expect.poll(() => rowsOf(page, W.loans)).toEqual(expected.loans);
		expect(await rowsOf(page, W.payments)).toEqual(expected.payments);
		expect(
			await page
				.locator('main [data-figure="monthly"]')
				.evaluateAll((els) => els.map((e) => e.getAttribute("data-sen"))),
		).toEqual(["15000", "24000", "10000", "9000"]);
		const lines = (await stored(page))?.lines as Record<string, unknown>[];
		expect(
			lines.map(({ kind, often, statement, paymentsLeft, purpose }) => ({
				kind,
				often,
				statement,
				paymentsLeft,
				purpose,
			})),
		).toEqual([
			{ kind: "card", statement: expect.stringMatching(/^\d{4}-\d{2}$/) },
			{ kind: "bnpl", often: "fortnightly", paymentsLeft: 4 },
			{ kind: "insurance", often: "yearly" },
			{ kind: "otherPayment", often: "monthly", purpose: "roadTax" },
		]);
		expect(offsite).toEqual([]);
	});

	test(`${W.path}: Salary's zakat shows once, read only, and its link opens Salary (#221)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await seedSalary(page, 500_000, true);
		await seedLines(page, [line(1, "rent", 90_000)]);
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		const payments = region(page, W.payments);
		await expect(payments.locator('[data-figure="zakat"]')).toHaveAttribute(
			"data-sen",
			"8625",
		);
		await expect(
			payments.locator('[data-figure="payments-total"]'),
		).toHaveAttribute("data-sen", "98625");
		expect(await rowsOf(page, W.payments)).toEqual([
			expect.stringContaining("RM 900.00"),
			`${W.zakat} ${W.zakatLink} RM 86.25`,
		]);
		expect((await stored(page))?.lines.map((l) => l.kind)).toEqual(["rent"]);
		await payments.getByRole("link", { name: W.zakatLink }).click();
		await expect(page).toHaveURL(
			new RegExp(`${W.path.replace("commitments", "salary")}$`),
		);
	});
}

for (const width of [314, 320, 375])
	test(`no sideways scroll at ${width}px with 200% text: the #221 forms, an open list and the lines' facts, in both languages`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 500_000, true);
		await seedLines(page, [
			{
				...line(1, "card", 99_999_999, "Kad kredit untuk perbelanjaan"),
				statement: "2026-09",
			},
			{
				...line(2, "bnpl", 99_999_999),
				paymentsLeft: 60,
				often: "fortnightly",
			},
			{ ...line(3, "insurance", 99_999_999), often: "yearly" },
			{
				...line(4, "otherPayment", 99_999_999),
				often: "yearly",
				purpose: "property",
			},
		]);
		const wide: string[] = [];
		const orphans: string[] = [];
		for (const lang of ["en", "ms"] as const) {
			const W = FORMS_221[lang];
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${W.path} ${at} by ${by}px`);
				const past = await page.evaluate(() => {
					const ancestors = (el: Element) => {
						const all: Element[] = [];
						for (let a = el.parentElement; a; a = a.parentElement) all.push(a);
						return all;
					};
					return [
						...document.querySelectorAll(
							"main li, main section, [role=dialog] *, [role=listbox] *",
						),
					]
						.filter(
							(el) =>
								el.getBoundingClientRect().right >
									document.documentElement.clientWidth + 0.5 &&
								// The Select's native copy, for forms, is visually hidden: never seen.
								!el.closest("[data-react-aria-prevent-focus]") &&
								![el, ...ancestors(el)].some(
									(a) => getComputedStyle(a).clipPath === "inset(50%)",
								),
						)
						.map((el) => el.tagName.toLowerCase());
				});
				for (const tag of past)
					wide.push(`${W.path} ${at}: a ${tag} runs past`);
			};
			await check("lists");
			// No line of a fact starts with its "·".
			orphans.push(
				...(await page.locator("[data-fact]").evaluateAll((els) =>
					els.flatMap((el) => {
						const text = el.firstChild as Text;
						const at = (text.data ?? "").indexOf("·");
						if (at < 1) return [];
						const range = document.createRange();
						range.setStart(text, at);
						range.setEnd(text, at + 1);
						const dot = range.getBoundingClientRect();
						range.setStart(text, at - 1);
						range.setEnd(text, at);
						const before = range.getBoundingClientRect();
						return Math.abs(dot.top - before.top) > 2
							? [el.textContent ?? ""]
							: [];
					}),
				)),
			);
			for (const kind of [W.card, W.bnpl, W.insurance, W.other]) {
				await page.locator("#commitment-add").click();
				const dialog = page.getByRole("dialog");
				await dialog.getByRole("button", { name: kind, exact: true }).click();
				// The form has taken focus before a key is pressed: on a slow runner (CI) a key sent
				// while the picker gives way to the form is lost.
				await expect(dialog.locator("#commitment-amount")).toBeFocused();
				await atRest(page);
				if (kind === W.bnpl) {
					await page.keyboard.type("99999");
					await pick(page, W.fortnightly, "radio");
					await dialog.getByRole("button", { name: W.save }).click();
				}
				await check(kind);
				if (kind === W.card || kind === W.other) {
					// By keyboard here; the mouse's own test is the next one (QA221-1).
					await dialog
						.getByRole("button", {
							name: kind === W.card ? W.statement : W.purpose,
						})
						.focus();
					await page.keyboard.press("Enter");
					await page.getByRole("listbox").waitFor();
					await atRest(page);
					await check(`${kind} list`);
					await page.keyboard.press("Escape");
					await expect(page.getByRole("listbox")).toHaveCount(0);
				}
				await atRest(page);
				await page.keyboard.press("Escape");
				await expect(page.getByRole("dialog")).toHaveCount(0);
			}
		}
		expect(wide).toEqual([]);
		expect(orphans).toEqual([]);
	});

// A phone's height with 200% text: the list has room for only a few months above or below its
// button. Before QA221-1 the list ran past its popover, over the page and its own button, so a
// click opened it on press and picked the month under the pointer on release.
for (const [width, height] of [
	[320, 568],
	[375, 667],
] as const)
	test(`${width}px with 200% text: a mouse click opens a Select without choosing, its list stays in view and off its button, and a click picks (QA221-1)`, async ({
		page,
	}) => {
		const W = FORMS_221.en;
		await page.setViewportSize({ width, height });
		await setTextSize(page, 200);
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await page.evaluate(() => document.fonts.ready);
		for (const [kind, name] of [
			[W.card, W.statement],
			[W.other, W.purpose],
		] as const) {
			await page.locator("#commitment-add").click();
			const dialog = page.getByRole("dialog");
			await dialog.getByRole("button", { name: kind, exact: true }).click();
			// The form has taken focus before a key is pressed: on a slow runner (CI) a key sent
			// while the picker gives way to the form is lost.
			await expect(dialog.locator("#commitment-amount")).toBeFocused();
			await atRest(page);
			const trigger = dialog.getByRole("button", { name });
			await trigger.scrollIntoViewIfNeeded();
			const before = await trigger.textContent();
			const at = await trigger.boundingBox();
			if (!at) throw new Error("no button");
			// One press and release, in the middle of the button, by mouse.
			await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
			const listbox = page.getByRole("listbox");
			await listbox.waitFor();
			await atRest(page);
			await expect(trigger).toHaveText(before ?? "");
			const panel = await listbox.evaluate((el) => {
				const box = (el.parentElement as HTMLElement).getBoundingClientRect();
				const list = el.getBoundingClientRect();
				return {
					top: box.top,
					bottom: box.bottom,
					listTop: list.top,
					listBottom: list.bottom,
					viewport: window.innerHeight,
				};
			});
			const button = await trigger.boundingBox();
			if (!button) throw new Error("no button");
			expect(panel.top, kind).toBeGreaterThanOrEqual(0);
			expect(panel.bottom, kind).toBeLessThanOrEqual(panel.viewport);
			// The list is inside its panel, which scrolls it, not over the page.
			expect(panel.listTop, kind).toBeGreaterThanOrEqual(panel.top);
			expect(panel.listBottom, kind).toBeLessThanOrEqual(panel.bottom + 0.5);
			// Above or below its button, never over it.
			expect(
				panel.bottom <= button.y + 0.5 ||
					panel.top >= button.y + button.height - 0.5,
				`${kind}: panel ${panel.top}–${panel.bottom}, button ${button.y}–${button.y + button.height}`,
			).toBe(true);
			// A mouse picks a different option: the second one, scrolled to inside the list.
			const option = listbox.getByRole("option").nth(1);
			const text = (await option.textContent()) ?? "";
			await option.click();
			await expect(listbox).toHaveCount(0);
			await expect(trigger).toContainText(text);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
		}
	});

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: axe finds nothing in the #221 forms and the zakat line, in light and dark`, async ({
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
			]);
			await page.goto(path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.addScriptTag({ content: AXE });
			await atRest(page);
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
				await atRest(page);
				expect(await axeViolations(page), `${theme} ${kind}`).toEqual([]);
				await page.keyboard.press("Escape");
				await expect(page.getByRole("dialog")).toHaveCount(0);
			}
			await context.close();
		}
	});

// #222: how a car or personal loan's interest is charged, the flat rate's rate on the balance, and
// "Add loan details (optional)".
const FORMS_222 = {
	en: {
		path: "/commitments",
		add: "Add a commitment",
		save: "Save commitment",
		car: "Car or motorbike loan",
		otherLoan: "Other loan",
		balance: "On the balance",
		flat: "Flat rate",
		difference: "What's the difference?",
		rate: "Flat rate a year (optional)",
		months: "Months in the agreement (optional)",
		about: "That's about 5.57% a year on the balance.",
		needed:
			"Enter the months in the agreement to see that rate a year on the balance.",
		details: "Add loan details (optional)",
		left: "Months left",
		owed: "Amount still owed (optional)",
		both: "You gave the monthly amount, so that's the one counted.",
		islamic: "Islamic",
		lender: /Who lends \(optional\)$/,
		cooperative: "A cooperative",
		error: "Please enter a whole number of months left, from 1 to 420",
		amountError: "Please enter the amount",
		owedError: "Please enter an amount owed up to RM 10,000,000.00",
		loans: "Loans and credit",
		rows: [
			// 40 months left from December 2026 (#223, the clock fixed): to March 2030.
			"Car or motorbike loan Flat rate 3.00% · Ends March 2030 RM 720.24",
			"Other loan RM 200.00",
		],
	},
	ms: {
		path: "/ms/commitments",
		add: "Tambah komitmen",
		save: "Simpan komitmen",
		car: "Pinjaman kereta atau motosikal",
		otherLoan: "Pinjaman lain",
		balance: "Atas baki",
		flat: "Kadar rata",
		difference: "Apa bezanya?",
		rate: "Kadar rata setahun (pilihan)",
		months: "Tempoh perjanjian dalam bulan (pilihan)",
		about: "Itu lebih kurang 5.57% setahun atas baki.",
		needed:
			"Masukkan tempoh perjanjian dalam bulan untuk melihat kadar itu setahun atas baki.",
		details: "Tambah butiran pinjaman (pilihan)",
		left: "Baki bulan",
		owed: "Baki yang masih terhutang (pilihan)",
		both: "Anda memasukkan jumlah bulanan, jadi jumlah itu yang dikira.",
		islamic: "Islam",
		lender: /Pemberi pinjaman \(pilihan\)$/,
		cooperative: "Koperasi",
		error: "Sila masukkan baki bulan sebagai nombor bulat, dari 1 hingga 420",
		amountError: "Sila masukkan jumlahnya",
		owedError: "Sila masukkan baki terhutang sehingga RM 10,000,000.00",
		loans: "Pinjaman dan kredit",
		rows: [
			"Pinjaman kereta atau motosikal Kadar rata 3.00% · Tamat Mac 2030 RM 720.24",
			"Pinjaman lain RM 200.00",
		],
	},
} as const;

for (const lang of ["en", "ms"] as const) {
	const W = FORMS_222[lang];
	test(`${W.path}: a flat rate and its rate on the balance, loan details, and a reload keeps them (#222)`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		await fixClock(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		const dialog = page.getByRole("dialog");
		const open = async (kind: string) => {
			await page.getByRole("button", { name: W.add }).click();
			await dialog.getByRole("button", { name: kind, exact: true }).click();
			await expect(dialog.locator("#commitment-amount")).toBeFocused();
		};

		// A car loan: On the balance until the person chooses; by keyboard, focus stays put.
		await open(W.car);
		await page.keyboard.type("720.24");
		const balance = dialog.getByRole("radio", { name: W.balance });
		await expect(balance).toBeChecked();
		await balance.focus();
		await page.keyboard.press("ArrowDown");
		const flat = dialog.getByRole("radio", { name: W.flat });
		await expect(flat).toBeChecked();
		await expect(flat).toBeFocused();
		await page.keyboard.press("Tab");
		await expect(dialog.getByRole("textbox", { name: W.rate })).toBeFocused();
		await page.keyboard.type("3");
		// A rate without its months says they're needed (#453).
		await expect(dialog.locator('[data-figure="on-balance"]')).toHaveText(
			W.needed,
		);
		await page.keyboard.press("Tab");
		await expect(dialog.getByRole("textbox", { name: W.months })).toBeFocused();
		await page.keyboard.type("84");
		await expect(dialog.locator('[data-figure="on-balance"]')).toHaveText(
			W.about,
		);
		// What's the difference? opens and closes by keyboard, keeping focus on itself.
		await page.keyboard.press("Tab");
		const difference = dialog.getByRole("button", { name: W.difference });
		await expect(difference).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(difference).toHaveAttribute("aria-expanded", "true");
		await expect(difference).toBeFocused();
		// Loan details: closed until opened.
		const details = dialog.getByRole("button", { name: W.details });
		await expect(details).toHaveAttribute("aria-expanded", "false");
		await details.click();
		await expect(details).toBeFocused();
		await dialog.getByRole("textbox", { name: W.left }).fill("0");
		await dialog.getByRole("textbox", { name: W.owed }).fill("28000");
		await expect(dialog.getByText(W.both)).toBeVisible();
		await pick(page, W.islamic, "radio");
		// Closed again, Save opens them on the field to fix.
		await details.click();
		await expect(details).toHaveAttribute("aria-expanded", "false");
		await dialog.getByRole("button", { name: W.save }).click();
		const left = dialog.getByRole("textbox", { name: W.left });
		await expect(left).toBeFocused();
		await expect(dialog.getByText(W.error)).toBeVisible();
		await left.fill("40");
		await page.keyboard.press("Enter");
		await expect(dialog).toHaveCount(0);
		await expect(page.getByRole("button", { name: W.add })).toBeFocused();

		// An other loan: who lends, by mouse; focus goes back to its button.
		await open(W.otherLoan);
		await page.keyboard.type("200");
		await dialog.getByRole("button", { name: W.details }).click();
		const who = dialog.getByRole("button", { name: W.lender });
		await who.click();
		await page.getByRole("option", { name: W.cooperative }).click();
		await expect(page.getByRole("listbox")).toHaveCount(0);
		await expect(who).toBeFocused();
		await expect(who).toContainText(W.cooperative);
		await dialog.getByRole("button", { name: W.save }).click();
		await expect(dialog).toHaveCount(0);

		expect(await rowsOf(page, W.loans)).toEqual(W.rows);
		await page.reload();
		await page.getByRole("heading", { level: 1 }).waitFor();
		await expect.poll(() => rowsOf(page, W.loans)).toEqual(W.rows);
		expect(
			await page
				.locator('main [data-figure="monthly"]')
				.evaluateAll((els) => els.map((e) => e.getAttribute("data-sen"))),
		).toEqual(["72024", "20000"]);
		const lines = (await stored(page))?.lines as Record<string, unknown>[];
		expect(lines.map(({ id: _, enteredIn: __, ...rest }) => rest)).toEqual([
			{
				kind: "car",
				amount: 72_024,
				name: "",
				interest: "flat",
				flatRate: 300,
				agreementMonths: 84,
				monthsLeft: 40,
				owed: 2_800_000,
				contract: "islamic",
			},
			{ kind: "otherLoan", amount: 20_000, name: "", lender: "cooperative" },
		]);
		// Editing the car loan: the choice and the details as saved, details open.
		await page
			.getByRole("button", {
				name:
					lang === "en"
						? "Edit car or motorbike loan"
						: "Edit pinjaman kereta atau motosikal",
			})
			.click();
		await expect(dialog.getByRole("radio", { name: W.flat })).toBeChecked();
		await expect(dialog.locator('[data-figure="on-balance"]')).toHaveText(
			W.about,
		);
		await expect(
			dialog.getByRole("button", { name: W.details }),
		).toHaveAttribute("aria-expanded", "true");
		await expect(dialog.getByRole("textbox", { name: W.left })).toHaveValue(
			"40",
		);
		expect(offsite).toEqual([]);
	});

	test(`${W.path}: errors in closed loan details and an earlier field at once: Save opens the details, focus on the first (QA222-1, PM222-3)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		const dialog = page.getByRole("dialog");
		await page.getByRole("button", { name: W.add }).click();
		await dialog.getByRole("button", { name: W.car, exact: true }).click();
		const amount = dialog.locator("#commitment-amount");
		await expect(amount).toBeFocused();
		// No monthly instalment; months left and the amount owed out of range; details closed.
		const details = dialog.getByRole("button", { name: W.details });
		await details.click();
		await dialog.getByRole("textbox", { name: W.left }).fill("421");
		const owed = dialog.getByRole("textbox", { name: W.owed });
		await owed.fill("10000000.01");
		await details.click();
		await expect(details).toHaveAttribute("aria-expanded", "false");
		await dialog.getByRole("button", { name: W.save }).click();
		await expect(details).toHaveAttribute("aria-expanded", "true");
		await expect(dialog.getByText(W.amountError)).toBeVisible();
		await expect(dialog.getByText(W.error)).toBeVisible();
		await expect(dialog.getByText(W.owedError)).toBeVisible();
		await expect(amount).toBeFocused();
		// The amount fixed, Save goes to the first detail to fix.
		await amount.fill("1500");
		await dialog.getByRole("button", { name: W.save }).click();
		await expect(dialog.getByRole("textbox", { name: W.left })).toBeFocused();
		await dialog.getByRole("textbox", { name: W.left }).fill("120");
		// At the amount owed's own limit, RM 10,000,000.00, it saves (PM222-3).
		await owed.fill("10000000");
		await dialog.getByRole("button", { name: W.save }).click();
		await expect(dialog).toHaveCount(0);
		const lines = (await stored(page))?.lines as Record<string, unknown>[];
		expect(lines[0]).toMatchObject({
			kind: "car",
			amount: 150_000,
			monthsLeft: 120,
			owed: 1_000_000_000,
		});
	});
}

/** Opens a kind's form with everything #222 adds open: Flat rate, the example and the details. */
async function openAll222(
	page: Page,
	W: (typeof FORMS_222)["en" | "ms"],
	kind: string,
) {
	await page.locator("#commitment-add").click();
	const dialog = page.getByRole("dialog");
	await dialog.getByRole("button", { name: kind, exact: true }).click();
	await atRest(page);
	if (kind === W.car) {
		await pick(page, W.flat, "radio");
		await dialog.getByRole("textbox", { name: W.rate }).fill("30");
		await dialog.getByRole("textbox", { name: W.months }).fill("420");
		await dialog.getByRole("textbox", { name: W.months }).press("Tab");
		await dialog.getByRole("button", { name: W.difference }).click();
	}
	await dialog.getByRole("button", { name: W.details }).click();
	await dialog.getByRole("textbox", { name: W.owed }).fill("999999.99");
	await atRest(page);
	return dialog;
}

for (const width of [314, 320, 375] as const)
	test(`no sideways scroll at ${width}px with 200% text: the interest choice, its example and the loan details, with who lends open by mouse, in both languages (#222)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 700 });
		await setTextSize(page, 200);
		const wide: string[] = [];
		for (const lang of ["en", "ms"] as const) {
			const W = FORMS_222[lang];
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			for (const kind of [W.car, W.otherLoan]) {
				const dialog = await openAll222(page, W, kind);
				const past = async (at: string) => {
					const by = await sideways(page);
					if (by > 0) wide.push(`${W.path} ${at} by ${by}px`);
					for (const tag of await runsPast(page))
						wide.push(`${W.path} ${at}: ${tag} runs past`);
					// And nothing is cut off inside a box that clips, such as an open disclosure's panel.
					for (const text of await clippedIn(page))
						wide.push(`${W.path} ${at}: cut off in ${text}`);
				};
				await past(kind);
				if (kind === W.otherLoan) {
					const who = dialog.getByRole("button", { name: W.lender });
					await who.scrollIntoViewIfNeeded();
					const at = await who.boundingBox();
					if (!at) throw new Error("no button");
					const before = await who.textContent();
					await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
					await page.getByRole("listbox").waitFor();
					await atRest(page);
					// Opened, not chosen.
					await expect(who).toHaveText(before ?? "");
					await past(`${kind} list`);
					await page.getByRole("option").last().click();
					await expect(page.getByRole("listbox")).toHaveCount(0);
				}
				await page.keyboard.press("Escape");
				await expect(page.getByRole("dialog")).toHaveCount(0);
			}
		}
		expect(wide).toEqual([]);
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
			await page.addScriptTag({ content: AXE });
			await atRest(page);
			expect(await axeViolations(page), `${theme} lists`).toEqual([]);
			for (const kind of [W.car, W.otherLoan]) {
				const dialog = await openAll222(page, W, kind);
				// With an error showing too.
				await dialog.getByRole("textbox", { name: W.left }).fill("421");
				await dialog.getByRole("button", { name: W.save }).click();
				await expect(dialog.getByText(W.error)).toBeVisible();
				await atRest(page);
				expect(await axeViolations(page), `${theme} ${kind}`).toEqual([]);
				await page.keyboard.press("Escape");
				await expect(page.getByRole("dialog")).toHaveCount(0);
			}
			await context.close();
		}
	});

// #223: keeping the list current. The browser's clock is fixed at 10 December 2026, so lines
// entered in earlier months count down, end and remind as they would by then.
const fixClock = (page: Page) =>
	page.clock.setFixedTime(new Date("2026-12-10T09:00:00"));

const WORDS_223 = {
	en: {
		path: "/commitments",
		salaryPath: "/salary",
		loans: "Loans and credit",
		payments: "Other monthly payments",
		add: "Add a commitment",
		remove: "Remove",
		keep: "Keep",
		stillPaying: "Still paying",
		removeAll: "Remove all commitments",
		removeAllQuestion: "Remove all 4 commitments? This can't be undone.",
		removeQuestion: "Remove Myvi?",
		monthsLeft: "Months left",
		saveEdit: "Save changes",
		editMyvi: "Edit Myvi",
		clear: "Clear saved details",
		clearQuestion: /^This clears everything Petawang keeps about you/,
		cleared: "Cleared from this device",
		empty: /^Nothing added yet/,
		rows: [
			"Myvi Car or motorbike loan Scheduled to end in November 2026 Not counted in the totals since then. Remove Still paying RM 706.70",
			"PTPTN or study loan Ends January 2027 RM 178.13",
			"Credit card Minimum: 5% of RM 3,000.00 · Statement, September 2026 Statement from September 2026. A newer one may show a different amount. RM 150.00",
		],
		rent: "Room Rent Entered in June 2026. Still the same? RM 900.00",
		myviAgain: "Myvi Car or motorbike loan Ends November 2027 RM 706.70",
	},
	ms: {
		path: "/ms/commitments",
		salaryPath: "/ms/salary",
		loans: "Pinjaman dan kredit",
		payments: "Bayaran bulanan lain",
		add: "Tambah komitmen",
		remove: "Buang",
		keep: "Kekalkan",
		stillPaying: "Masih membayar",
		removeAll: "Buang semua komitmen",
		removeAllQuestion:
			"Buang kesemua 4 komitmen? Tindakan ini tidak boleh dibatalkan.",
		removeQuestion: "Buang Myvi?",
		monthsLeft: "Baki bulan",
		saveEdit: "Simpan perubahan",
		editMyvi: "Edit Myvi",
		clear: "Kosongkan butiran yang disimpan",
		clearQuestion: /^Ini mengosongkan semua yang Petawang simpan/,
		cleared: "Dikosongkan daripada peranti ini",
		empty: /^Belum ada apa/,
		rows: [
			"Myvi Pinjaman kereta atau motosikal Dijadual tamat pada November 2026 Tidak dikira dalam jumlah sejak itu. Buang Masih membayar RM 706.70",
			"PTPTN atau pinjaman pendidikan Tamat Januari 2027 RM 178.13",
			"Kad kredit Minimum: 5% daripada RM 3,000.00 · Penyata September 2026 Penyata September 2026. Penyata yang lebih baharu mungkin menunjukkan jumlah berbeza. RM 150.00",
		],
		rent: "Room Sewa Dimasukkan pada Jun 2026. Masih sama? RM 900.00",
		myviAgain:
			"Myvi Pinjaman kereta atau motosikal Tamat November 2027 RM 706.70",
	},
} as const;

/** An ended loan, one counting down, an old statement, and a line unchanged for 6 months. */
const LINES_223 = [
	{ ...line(1, "car", 70_670, "Myvi"), monthsLeft: 2, enteredIn: "2026-10" },
	{ ...line(2, "ptptn", 17_813), monthsLeft: 3, enteredIn: "2026-11" },
	{ ...line(3, "card", 300_000), statement: "2026-09", enteredIn: "2026-09" },
	{ ...line(4, "rent", 90_000, "Room"), enteredIn: "2026-06" },
];

for (const lang of ["en", "ms"] as const) {
	const W = WORDS_223[lang];
	test(`${W.path}: an ended line by keyboard, Remove asks, Still paying counts it again, Remove all, kept on reload (#223)`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		await fixClock(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await seedLines(page, LINES_223);
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		expect(await rowsOf(page, W.loans)).toEqual(W.rows);
		expect(await rowsOf(page, W.payments)).toEqual([W.rent]);
		// The ended line isn't in the total: the PTPTN and the card only.
		await expect(
			region(page, W.loans).locator('[data-figure="loans-total"]'),
		).toHaveAttribute("data-sen", "32813");
		await expect(
			region(page, W.loans).locator('[data-counted="false"]'),
		).toHaveAttribute("data-sen", "70670");

		// Remove asks first; Keep, by keyboard, keeps the line and focus comes back.
		const remove = page.getByRole("button", { name: W.remove, exact: true });
		await remove.focus();
		await page.keyboard.press("Enter");
		const question = page.getByRole("group", { name: W.removeQuestion });
		await expect(
			question.getByRole("button", { name: W.keep, exact: true }),
		).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(remove).toBeFocused();
		expect((await stored(page))?.lines).toHaveLength(4);

		// Each of the ended line's actions is told apart by the line's name alone (QA223-3).
		const still = page.getByRole("button", { name: W.stillPaying });
		await expect(remove).toHaveAccessibleDescription("Myvi");
		await expect(still).toHaveAccessibleDescription("Myvi");

		// Its own button opens it as Still paying does, at months left (CR223-3, QA223-4).
		const editMyvi = page.getByRole("button", { name: W.editMyvi });
		await editMyvi.focus();
		await page.keyboard.press("Enter");
		const dialog = page.getByRole("dialog");
		await expect(
			dialog.getByRole("textbox", { name: W.monthsLeft }),
		).toBeFocused();
		await page.keyboard.press("Escape");
		await expect(dialog).toHaveCount(0);
		await expect(editMyvi).toBeFocused();

		// Still paying opens the form at months left, to give again; Escape gives focus back.
		await still.focus();
		await page.keyboard.press("Enter");
		await expect(
			dialog.getByRole("textbox", { name: W.monthsLeft }),
		).toBeFocused();
		await page.keyboard.press("Escape");
		await expect(dialog).toHaveCount(0);
		await expect(still).toBeFocused();
		await page.keyboard.press("Enter");
		await dialog.getByRole("textbox", { name: W.monthsLeft }).fill("12");
		await dialog.getByRole("button", { name: W.saveEdit }).click();
		await expect(dialog).toHaveCount(0);
		await expect(page.getByRole("button", { name: W.editMyvi })).toBeFocused();
		expect((await rowsOf(page, W.loans))[0]).toBe(W.myviAgain);

		// A reload keeps it, counted again.
		await page.reload();
		await page.getByRole("heading", { level: 1 }).waitFor();
		await expect(region(page, W.loans).getByRole("listitem")).toHaveCount(3);
		expect((await rowsOf(page, W.loans))[0]).toBe(W.myviAgain);

		// Remove all asks with the count; Keep, then Remove; focus goes to Add.
		await page.getByRole("button", { name: W.removeAll }).click();
		const all = page.getByRole("group", { name: W.removeAllQuestion });
		await expect(
			all.getByRole("button", { name: W.keep, exact: true }),
		).toBeFocused();
		await all.getByRole("button", { name: W.keep, exact: true }).click();
		await expect(page.getByRole("button", { name: W.removeAll })).toBeFocused();
		await page.getByRole("button", { name: W.removeAll }).click();
		await page
			.getByRole("group", { name: W.removeAllQuestion })
			.getByRole("button", { name: W.remove, exact: true })
			.click();
		await expect(page.getByRole("button", { name: W.add })).toBeFocused();
		// The largest id given stays, so none is given again (QA330-1).
		expect(await stored(page)).toEqual({ lines: [], lastId: 4 });
		await page.reload();
		await page.getByRole("heading", { level: 1 }).waitFor();
		await expect(page.getByText(W.empty)).toBeVisible();
		expect(offsite).toEqual([]);
	});

	test(`${W.salaryPath}: Clear saved details asks first, then clears the commitments too, and keeps the display (#223)`, async ({
		page,
	}) => {
		await seedSalary(page);
		await seedLines(page, LINES_223);
		await page.addInitScript(
			([key]) => {
				if (!localStorage.getItem(key)) localStorage.setItem(key, "dark");
			},
			[THEME_KEY],
		);
		await page.goto(W.salaryPath);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await page.getByRole("button", { name: W.clear }).click();
		const question = page.getByRole("group", { name: W.clearQuestion });
		await expect(
			question.getByRole("button", { name: W.keep, exact: true }),
		).toBeFocused();
		await question.getByRole("button", { name: W.keep, exact: true }).click();
		await expect(page.getByRole("button", { name: W.clear })).toBeFocused();
		expect(await stored(page)).not.toBeNull();
		await page.getByRole("button", { name: W.clear }).click();
		await page
			.getByRole("group", { name: W.clearQuestion })
			.getByRole("button", { name: W.clear })
			.click();
		await expect(page.locator(":focus")).toContainText(W.cleared);
		expect(await stored(page)).toBeNull();
		expect(
			await page.evaluate((key) => localStorage.getItem(key), SALARY_KEY),
		).toBeNull();
		expect(
			await page.evaluate((key) => localStorage.getItem(key), THEME_KEY),
		).toBe("dark");
		// At 1280px there's no Done (#454, CR454-1): the note stays while focus moves within the
		// card, and goes once it leaves for the page beyond.
		const note = page.getByText(W.cleared);
		await page.keyboard.press("Tab");
		await page.keyboard.press("Tab");
		await expect(note).toBeVisible();
		await page.locator("footer a").last().focus();
		await expect(note).toHaveCount(0);
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await expect(page.getByText(W.empty)).toBeVisible();
	});

	test(`${W.salaryPath}: at 1280px, a click on a footer link right after Clear goes through (QA454-1)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await seedSalary(page);
		await page.goto(W.salaryPath);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await page.getByRole("button", { name: W.clear }).click();
		await page
			.getByRole("group", { name: W.clearQuestion })
			.getByRole("button", { name: W.clear })
			.click();
		await expect(page.locator(":focus")).toContainText(W.cleared);
		// The press takes focus out of the card; the note mustn't go before the release, or the
		// footer moves up under the pointer and the click lands on nothing.
		const about = page.locator('footer a[href$="/about"]');
		await about.hover();
		const before = await about.boundingBox();
		await page.mouse.down();
		await expect(page.getByText(W.cleared)).toBeVisible();
		expect(await about.boundingBox()).toEqual(before);
		await page.mouse.up();
		await expect(page).toHaveURL(/\/about$/);
	});

	test(`${W.salaryPath}: on a phone, Done appearing after a clear doesn't move the form (QA454-2)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 900 });
		await seedSalary(page);
		await page.goto(W.salaryPath);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await page.getByRole("button", { name: W.clear }).click();
		await page
			.getByRole("group", { name: W.clearQuestion })
			.getByRole("button", { name: W.clear })
			.click();
		const salary = page.locator("input#salary");
		await salary.fill("4500");
		const before = await salary.boundingBox();
		await page.locator("input#age").fill("27");
		// Done shows beside the heading once there's a summary.
		await expect(
			page
				.locator("section")
				.filter({ has: salary })
				.locator("button[aria-expanded]"),
		).toBeVisible();
		expect((await salary.boundingBox())?.y).toBe(before?.y);
	});
}

for (const width of [314, 320, 375] as const)
	test(`no sideways scroll at ${width}px with 200% text: ended lines, reminders and the questions, in both languages (#223)`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page);
		await seedLines(page, [
			...LINES_223,
			{
				...line(
					5,
					"otherLoan",
					99_999_999,
					"Pinjaman koperasi untuk ubah suai rumah",
				),
				monthsLeft: 1,
				enteredIn: "2025-01",
				interest: "flat",
			},
			{
				...line(
					6,
					"personal",
					99_999_999,
					"Pinjaman peribadi untuk perniagaan",
				),
				monthsLeft: 420,
				interest: "flat",
				flatRate: 300,
				enteredIn: "2026-12",
			},
		]);
		const wide: string[] = [];
		const orphans: string[] = [];
		for (const lang of ["en", "ms"] as const) {
			const W = WORDS_223[lang];
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${W.path} ${at} by ${by}px`);
				for (const tag of await runsPast(page, "main *", "main"))
					wide.push(`${W.path} ${at}: ${tag} runs past`);
			};
			await check("lists");
			// No line of a fact starts with its "·", the joined facts' included.
			orphans.push(
				...(await page.locator("[data-fact]").evaluateAll((els) =>
					els.flatMap((el) => {
						const text = el.firstChild as Text;
						const found: string[] = [];
						for (
							let at = text.data.indexOf("·");
							at > 0;
							at = text.data.indexOf("·", at + 1)
						) {
							const range = document.createRange();
							range.setStart(text, at);
							range.setEnd(text, at + 1);
							const dot = range.getBoundingClientRect();
							range.setStart(text, at - 1);
							range.setEnd(text, at);
							const before = range.getBoundingClientRect();
							if (Math.abs(dot.top - before.top) > 2) found.push(text.data);
						}
						return found;
					}),
				)),
			);
			await page
				.getByRole("button", { name: W.remove, exact: true })
				.first()
				.click();
			await check("an ended line's question");
			await page.getByRole("button", { name: W.removeAll }).click();
			await check("Remove all's question");
		}
		expect(wide).toEqual([]);
		expect(orphans).toEqual([]);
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
			await page.addScriptTag({ content: AXE });
			await atRest(page);
			expect(await axeViolations(page), `${theme} lists`).toEqual([]);
			await page.getByRole("button", { name: W.remove, exact: true }).click();
			await page.getByRole("button", { name: W.removeAll }).click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} questions`).toEqual([]);
			await context.close();
		}
	});

// #225: "What's the difference?" links the full guide, How loan interest works, in a new tab, so
// the form in this one stays as typed.
for (const lang of ["en", "ms"] as const) {
	const W = FORMS_222[lang];
	const guide = {
		en: [
			"Read how loan interest works",
			"How loan interest works",
			"/interest",
		],
		ms: [
			"Baca cara faedah pinjaman dikira",
			"Cara faedah pinjaman dikira",
			"/ms/interest",
		],
	}[lang];
	test(`${W.path}: What's the difference? opens ${guide[2]} in a new tab, and the form stays as typed (#225)`, async ({
		page,
		context,
	}) => {
		const offsite = forbidOffsite(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		const dialog = page.getByRole("dialog");
		await page.getByRole("button", { name: W.add }).click();
		await dialog.getByRole("button", { name: W.car, exact: true }).click();
		await expect(dialog.locator("#commitment-amount")).toBeFocused();
		await page.keyboard.type("720.24");
		// No link until the panel is open.
		await expect(dialog.locator("#commitment-interest-guide")).toHaveCount(0);
		await dialog.getByRole("button", { name: W.difference }).click();
		const link = dialog.getByRole("link", { name: new RegExp(`^${guide[0]}`) });
		await expect(link).toHaveAttribute("target", "_blank");
		const [tab] = await Promise.all([
			context.waitForEvent("page"),
			link.click(),
		]);
		await tab.waitForLoadState();
		expect(new URL(tab.url()).pathname).toBe(guide[2]);
		await expect(tab.getByRole("heading", { level: 1 })).toHaveText(guide[1]);
		await expect(
			tab.getByRole("region", {
				name:
					lang === "en"
						? "The same loan, both ways"
						: "Pinjaman yang sama, dua cara",
			}),
		).toContainText("RM 720.24");
		await tab.close();
		// The form, as typed (formatted once it lost focus).
		await expect(dialog.locator("#commitment-amount")).toHaveValue(
			/^RM\s720\.24$/,
		);
		expect(offsite).toEqual([]);
	});
}

// #226: CCRIS on Commitments in a real browser. On a phone, "What is CCRIS?" opens a sheet, focus
// moves into it and comes back on Close and on Escape, by keyboard; on a laptop, the card sits in
// the results column under DSR and NDI, and its explainer opens inline with focus in it. 200% text
// at 320 and 375px with every tag and the sheet open, and axe in light and dark.
const CCRIS_226 = {
	en: {
		path: "/commitments",
		what: "What is CCRIS?",
		close: "Close",
		card: "What lenders can see in CCRIS",
		yes: "Yes",
		guide: "Read the full guide",
		tags: /^(?:Shows in CCRIS|May not show in CCRIS|Depends on the lender)$/,
	},
	ms: {
		path: "/ms/commitments",
		what: "Apa itu CCRIS?",
		close: "Tutup",
		card: "Apa yang pemberi pinjaman boleh lihat dalam CCRIS",
		yes: "Ya",
		guide: "Baca panduan penuh",
		tags: /^(?:Tersenarai dalam CCRIS|Mungkin tiada dalam CCRIS|Bergantung pada pemberi pinjaman)$/,
	},
} as const;
const LINES_226 = [
	line(1, "car", 70_670, "Myvi"),
	line(2, "ptptn", 17_813),
	line(3, "card", 300_000),
	{ ...line(4, "bnpl", 12_000), paymentsLeft: 4 },
	{ ...line(5, "otherLoan", 20_000), lender: "cooperative" },
	line(6, "rent", 90_000),
	line(7, "insurance", 10_000),
];
const focusedIn = (page: Page, selector: string) =>
	page.evaluate(
		(selector) =>
			Boolean(
				document.querySelector(selector)?.contains(document.activeElement),
			),
		selector,
	);

for (const lang of ["en", "ms"] as const) {
	const W = CCRIS_226[lang];

	test(`${W.path}: on a phone, ${W.what} opens a sheet by keyboard, focus moves in, and back on ${W.close} and Escape (#226)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 375, height: 740 });
		await seedSalary(page);
		await seedLines(page, LINES_226);
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		// No card on a phone: the summary line closes the loans list.
		await expect(page.getByRole("region", { name: W.card })).toHaveCount(0);
		const summary = page.locator("#commitment-ccris-summary");
		await expect(summary).toBeVisible();
		const open = summary.getByRole("button", { name: W.what });
		await open.focus();
		await page.keyboard.press("Enter");
		const dialog = page.getByRole("dialog", { name: W.what });
		await expect(dialog).toBeVisible();
		await expect.poll(() => focusedIn(page, "[role=dialog]")).toBe(true);
		await expect(dialog.getByRole("link", { name: W.guide })).toHaveAttribute(
			"href",
			lang === "en" ? "/ccris" : "/ms/ccris",
		);
		// Its own Close, at the end, by keyboard.
		await dialog.getByRole("button", { name: W.close }).last().focus();
		await page.keyboard.press("Enter");
		await expect(dialog).toHaveCount(0);
		await expect(open).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(page.getByRole("dialog")).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(page.getByRole("dialog")).toHaveCount(0);
		await expect(open).toBeFocused();
		// The guarantor card after the lists, kept on reload as yes only.
		await page.getByRole("radio", { name: W.yes }).check({ force: true });
		await page.reload();
		await page.getByRole("heading", { level: 1 }).waitFor();
		await expect(page.getByRole("radio", { name: W.yes })).toBeChecked();
		expect(
			await page.evaluate(
				(key) => JSON.parse(localStorage.getItem(key) ?? "null").guarantor,
				KEY,
			),
		).toBe("yes");
	});

	for (const width of [1160, 1440])
		test(`${W.path} at ${width}px: the CCRIS card under DSR and NDI, under the lists, its explainer inline with focus in it (#226)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await seedSalary(page);
			await seedLines(page, LINES_226);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			const card = page.getByRole("region", { name: W.card });
			await expect(card).toBeVisible();
			await expect(page.locator("#commitment-ccris-summary")).toHaveCount(0);
			await expect(page.getByRole("radiogroup")).toHaveCount(1);
			const box = async (name: string) =>
				(await page.getByRole("region", { name }).boundingBox()) as {
					x: number;
					y: number;
					width: number;
					height: number;
				};
			const ndiName =
				lang === "en"
					? "Net disposable income (NDI)"
					: "Pendapatan boleh guna bersih (NDI)";
			const ndi = await box(ndiName);
			const at = await box(W.card);
			const lists = (await page
				.getByRole("region", {
					name: lang === "en" ? "Loans and credit" : "Pinjaman dan kredit",
				})
				.boundingBox()) as { x: number; width: number };
			// Under the lists since #418: lined up with NDI and the lists, and under NDI.
			expect(Math.abs(at.x - ndi.x)).toBeLessThan(1);
			expect(Math.abs(at.width - ndi.width)).toBeLessThan(1);
			expect(Math.abs(at.x - lists.x)).toBeLessThan(1);
			expect(at.y).toBeGreaterThan(ndi.y + ndi.height - 1);
			const open = card.getByRole("button", { name: W.what });
			await open.focus();
			await page.keyboard.press("Enter");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			const inline = card.getByRole("region", { name: W.what });
			await expect(inline).toBeVisible();
			await expect(inline.getByRole("heading", { name: W.what })).toBeFocused();
			await inline.getByRole("button", { name: W.close }).click();
			await expect(inline).toHaveCount(0);
			await expect(open).toBeFocused();
		});

	test(`${W.path}: crossing 1160px with ${W.what} open, both ways, opens nothing by itself and keeps focus off <body> (#226, QA226-1)`, async ({
		page,
	}) => {
		const PHONE = { width: 820, height: 1180 };
		const LAPTOP = { width: 1180, height: 820 };
		await seedSalary(page);
		await seedLines(page, LINES_226);
		await page.setViewportSize(LAPTOP);
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		const onBody = () =>
			page.evaluate(() => document.activeElement === document.body);
		const card = page.getByRole("region", { name: W.card });
		const summary = page.locator("#commitment-ccris-summary");
		const inline = page.locator("[data-ccris-explainer=inline]");

		// Laptop to phone with the card's explainer open: the card goes, so focus goes to the
		// summary's button, and no sheet opens by itself.
		await card.getByRole("button", { name: W.what }).click();
		await expect(card.getByRole("heading", { name: W.what })).toBeFocused();
		await page.setViewportSize(PHONE);
		await expect(card).toHaveCount(0);
		await expect(summary.getByRole("button", { name: W.what })).toBeFocused();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		expect(await onBody()).toBe(false);

		// Phone to laptop with the summary's sheet open: the summary goes, so focus goes to the
		// card's button, and the inline explainer stays closed.
		await summary.getByRole("button", { name: W.what }).click();
		await expect(page.getByRole("dialog", { name: W.what })).toBeVisible();
		await page.setViewportSize(LAPTOP);
		await expect(page.getByRole("dialog")).toHaveCount(0);
		await expect(card.getByRole("button", { name: W.what })).toBeFocused();
		await expect(inline).toHaveCount(0);
		expect(await onBody()).toBe(false);

		// A tag's explainer, inline on a laptop, then a phone, then a laptop again: focus stays on
		// that tag's own button, and nothing comes back open.
		const tag = page.getByRole("button", { name: W.tags }).first();
		await tag.click();
		const row = page.locator("[data-ccris-tag]").first();
		await row.getByRole("button", { name: W.what }).click();
		await expect(row.getByRole("heading", { name: W.what })).toBeFocused();
		await page.setViewportSize(PHONE);
		await expect(row.getByRole("button", { name: W.what })).toBeFocused();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		await row.getByRole("button", { name: W.what }).click();
		await expect(page.getByRole("dialog", { name: W.what })).toBeVisible();
		await page.setViewportSize(LAPTOP);
		await expect(page.getByRole("dialog")).toHaveCount(0);
		await expect(row.getByRole("button", { name: W.what })).toBeFocused();
		await expect(inline).toHaveCount(0);
		expect(await onBody()).toBe(false);
		// No scroll lock or inert left behind by the sheet that went.
		expect(
			await page.evaluate(() => ({
				inert: document.querySelectorAll("[inert]").length,
				overflow: getComputedStyle(document.documentElement).overflow,
			})),
		).toEqual({ inert: 0, overflow: "visible" });
	});

	for (const width of [320, 375])
		test(`no sideways scroll at ${width}px with 200% text: ${W.path}'s tags, summary line, guarantor card and the sheet (#226)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, 200);
			await seedSalary(page);
			await seedLines(page, LINES_226);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const wide: string[] = [];
			const check = async (at: string, selector = "main *", box = "main") => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${at} by ${by}px`);
				for (const tag of await runsPast(page, selector, box))
					wide.push(`${at}: ${tag} runs past`);
			};
			const tags = page.getByRole("button", { name: W.tags });
			for (let i = 0; i < (await tags.count()); i++) await tags.nth(i).click();
			await page.getByRole("radio", { name: W.yes }).check({ force: true });
			await check("tags open");
			await page
				.locator("#commitment-ccris-summary")
				.getByRole("button", { name: W.what })
				.click();
			await expect(page.getByRole("dialog")).toBeVisible();
			await atRest(page);
			await check("the sheet", "[role=dialog] *", "[role=dialog]");
			wide.push(...(await clippedIn(page)));
			expect(wide).toEqual([]);
		});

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
				await page.addScriptTag({ content: AXE });
				const tags = page.getByRole("button", { name: W.tags });
				for (let i = 0; i < (await tags.count()); i++)
					await tags.nth(i).click();
				await page.getByRole("radio", { name: W.yes }).check({ force: true });
				await atRest(page);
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
				await atRest(page);
				expect(
					await axeViolations(page),
					`${theme} ${width} explainer`,
				).toEqual([]);
				await context.close();
			}
		}
	});
}

// #227: "Where to learn more", always the last card in the results column: on a phone after the
// hero, the lists, the CCRIS summary, DSR and NDI; from laptop width under the CCRIS card. Shown with
// no salary and no lines too. Its links open each body's page in a new tab, plain, and each is a
// whole target; 200% text at 320 and 375px; axe in light and dark.
const LEARN_227 = {
	en: {
		path: "/commitments",
		title: "Where to learn more",
		dsr: "Debt service ratio (DSR)",
		ndi: "Net disposable income (NDI)",
		hero: "Left after commitments a month",
		noSalary: "Add your salary to compare",
		loans: "Loans and credit",
		payments: "Other monthly payments",
		card: "What lenders can see in CCRIS",
		hrefs: [
			"https://www.akpk.org.my/",
			"https://eccris.bnm.gov.my/eccris/",
			"https://www.pidm.gov.my/finlit/manage-your-financial-commitments",
			"https://www.bnm.gov.my/contact-us/enquiries-or-complaints/",
			"https://www.fmos.org.my/",
		],
	},
	ms: {
		path: "/ms/commitments",
		title: "Ketahui lebih lanjut",
		dsr: "Nisbah khidmat hutang (DSR)",
		ndi: "Pendapatan boleh guna bersih (NDI)",
		hero: "Baki selepas komitmen sebulan",
		noSalary: "Masukkan gaji untuk membandingkan",
		loans: "Pinjaman dan kredit",
		payments: "Bayaran bulanan lain",
		card: "Apa yang pemberi pinjaman boleh lihat dalam CCRIS",
		hrefs: [
			"https://www.akpk.org.my/ms",
			"https://eccris.bnm.gov.my/eccris/",
			"https://www.pidm.gov.my/my/finlit/manage-your-financial-commitments",
			"https://www.bnm.gov.my/bm/hubungi-kami/pertanyaan-atau-aduan/",
			"https://www.fmos.org.my/",
		],
	},
} as const;

type Box = { x: number; y: number; width: number; height: number };
const boxOf = async (page: Page, name: string): Promise<Box> => {
	const found = await page.getByRole("region", { name }).boundingBox();
	if (!found) throw new Error(`${name} isn't on the page`);
	return found;
};

for (const lang of ["en", "ms"] as const) {
	const W = LEARN_227[lang];

	/** The card's links, as plain as the data file gives them, each a whole target in a new tab. */
	const checkLinks = async (page: Page) => {
		const links = page.getByRole("region", { name: W.title }).getByRole("link");
		expect(
			await links.evaluateAll((all) =>
				all.map((a) => [
					a.getAttribute("href"),
					a.getAttribute("target"),
					a.getAttribute("rel"),
				]),
			),
		).toEqual(W.hrefs.map((href) => [href, "_blank", "noreferrer"]));
		// Each link is a whole target at least 24px high (WCAG 2.5.8), however its sentence wraps:
		// a one-line link counts as much as a two-line one.
		for (const box of await links.evaluateAll((all) =>
			all.map((a) => a.getBoundingClientRect().toJSON() as Box),
		)) {
			expect(box.height).toBeGreaterThanOrEqual(24);
			expect(box.width).toBeGreaterThanOrEqual(24);
		}
	};

	test(`${W.path} on a phone: hero, lists, CCRIS summary, DSR, NDI, then ${W.title} last (#227)`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		await page.setViewportSize({ width: 375, height: 740 });
		await seedSalary(page);
		await seedLines(page, LINES_226);
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await expect(page.locator('[data-figure="dsr"]')).toBeVisible();
		const order = [
			await boxOf(page, W.hero),
			await boxOf(page, W.loans),
			(await page.locator("#commitment-ccris-summary").boundingBox()) as Box,
			await boxOf(page, W.payments),
			await boxOf(page, W.dsr),
			await boxOf(page, W.ndi),
			await boxOf(page, W.title),
		];
		for (let i = 1; i < order.length; i++)
			expect(order[i].y, `${i}`).toBeGreaterThan(order[i - 1].y);
		const learn = order.at(-1) as Box;
		// Nothing in the page's main column under it but the page's foot: the one line to Tax relief
		// (#333), linking to the page in this language.
		const lowest = await page
			.locator("main > :not(:last-child)")
			.evaluateAll((all) =>
				Math.max(...all.map((e) => e.getBoundingClientRect().bottom)),
			);
		expect(Math.abs(lowest - (learn.y + learn.height))).toBeLessThan(1);
		const foot = page.locator("main > :last-child");
		const footBox = (await foot.boundingBox()) as Box;
		expect(footBox.y).toBeGreaterThan(learn.y + learn.height - 1);
		expect(await foot.getByRole("link").getAttribute("href")).toBe(
			lang === "ms" ? "/ms/tax-relief" : "/tax-relief",
		);
		await checkLinks(page);
		expect(offsite).toEqual([]);
	});

	for (const width of [1160, 1440])
		test(`${W.path} at ${width}px: ${W.title} under the CCRIS card, lined up with NDI, under the lists (#227, #418)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await seedSalary(page);
			await seedLines(page, LINES_226);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			const ndi = await boxOf(page, W.ndi);
			const card = await boxOf(page, W.card);
			const learn = await boxOf(page, W.title);
			const lists = await boxOf(page, W.loans);
			expect(Math.abs(learn.x - ndi.x)).toBeLessThan(1);
			expect(Math.abs(learn.width - ndi.width)).toBeLessThan(1);
			expect(Math.abs(learn.x - lists.x)).toBeLessThan(1);
			expect(learn.y).toBeGreaterThan(card.y + card.height - 1);
			await checkLinks(page);
		});

	for (const width of [375, 1440])
		test(`${W.path} at ${width}px with no salary and no lines: ${W.title} is still there (#227)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await expect(page.getByRole("region", { name: W.title })).toBeVisible();
			const noSalary = await boxOf(page, W.noSalary);
			const learn = await boxOf(page, W.title);
			if (width === 1440) {
				// Under the lists since #418, with "Add your salary to compare" on the right.
				const empty = (await page
					.locator("main [data-column='inputs']")
					.boundingBox()) as Box;
				expect(Math.abs(learn.x - empty.x)).toBeLessThan(1);
				expect(learn.y).toBeGreaterThan(empty.y + empty.height - 1);
				expect(noSalary.x).toBeGreaterThan(empty.x + empty.width);
			} else expect(learn.y).toBeGreaterThan(noSalary.y);
			await checkLinks(page);
		});

	for (const width of [320, 375])
		test(`no sideways scroll at ${width}px with 200% text: ${W.path}'s ${W.title}, with lines and without (#227)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, 200);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const wide: string[] = [];
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${at} by ${by}px`);
				for (const tag of await runsPast(
					page,
					"#commitment-learn-more *",
					"#commitment-learn-more",
				))
					wide.push(`${at}: ${tag} runs past`);
			};
			await check("empty");
			await seedSalary(page);
			await seedLines(page, LINES_226);
			await page.reload();
			await page.getByRole("heading", { level: 1 }).waitFor();
			await expect(page.locator('[data-figure="dsr"]')).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			await check("with lines");
			wide.push(...(await clippedIn(page)));
			expect(wide).toEqual([]);
		});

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
					await page.addScriptTag({ content: AXE });
					await atRest(page);
					expect(
						await axeViolations(page),
						`${theme} ${width} ${filled ? "with lines" : "empty"}`,
					).toEqual([]);
					await context.close();
				}
	});
}

/** After a new house or car loan: the offer to add it to What you own (#314; copy §10.2, §23). */
const OFFER = {
	"/commitments": {
		add: "Add a commitment",
		house: "House loan",
		car: "Car or motorbike loan",
		personal: "Personal loan",
		amount: "Monthly instalment",
		save: "Save commitment",
		property: "Add this property to What you own?",
		vehicle: "Add this vehicle to What you own?",
		help: "You enter its value there, as your own estimate. Once it's saved, this loan stays here, linked to it.",
		link: "Add on What you own",
		close: "Close",
	},
	"/ms/commitments": {
		add: "Tambah komitmen",
		house: "Pinjaman rumah",
		car: "Pinjaman kereta atau motosikal",
		personal: "Pinjaman peribadi",
		amount: "Ansuran bulanan",
		save: "Simpan komitmen",
		property: "Tambah hartanah ini ke Harta anda?",
		vehicle: "Tambah kenderaan ini ke Harta anda?",
		help: "Masukkan nilainya di sana, mengikut anggaran anda sendiri. Setelah disimpan, harta itu dipautkan kepada pinjaman ini, yang kekal di Komitmen.",
		link: "Tambah ke Harta anda",
		close: "Tutup",
	},
} as const;

/** Adds a loan of a kind through the sheet, with its monthly amount. */
async function addLoan(
	page: Page,
	O: (typeof OFFER)[keyof typeof OFFER],
	kind: string,
) {
	const dialog = page.getByRole("dialog");
	await page.getByRole("button", { name: O.add }).click();
	await dialog.getByRole("button", { name: kind }).click();
	await dialog.getByRole("textbox", { name: O.amount }).fill("1850");
	await dialog.getByRole("button", { name: O.save }).click();
	await expect(dialog).toHaveCount(0);
}

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: a new house or car loan offers its property or vehicle to What you own, focused; other kinds don't, and Close takes it away (#314)`, async ({
		page,
	}) => {
		const O = OFFER[path];
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await addLoan(page, O, O.car);
		// Shown after Add, which keeps focus, so the offer is the next stop; its question is heard.
		await expect(page.getByRole("heading", { name: O.vehicle })).toBeVisible();
		await expect(page.getByRole("button", { name: O.add })).toBeFocused();
		await expect(
			page.getByRole("status").filter({ hasText: O.vehicle }),
		).toHaveCount(1);
		await page.keyboard.press("Tab");
		await expect(page.getByRole("link", { name: O.link })).toBeFocused();
		await expect(page.getByText(O.help)).toBeVisible();
		await page.getByRole("button", { name: O.close }).click();
		await expect(page.getByRole("heading", { name: O.vehicle })).toHaveCount(0);
		await expect(page.getByRole("button", { name: O.add })).toBeFocused();
		await addLoan(page, O, O.personal);
		await expect(page.locator("[data-offer]")).toHaveCount(0);
		await addLoan(page, O, O.house);
		await expect(page.getByRole("heading", { name: O.property })).toBeVisible();
		await expect(page.getByRole("link", { name: O.link })).toHaveAttribute(
			"href",
			path.replace("commitments", "what-you-own"),
		);
	});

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
				await page.addScriptTag({ content: AXE });
				await atRest(page);
				expect(await axeViolations(page), `${theme} ${width}`).toEqual([]);
				await context.close();
			}
	});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: the offer to add a property to What you own stays in view, in both languages (#314)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		const wide: string[] = [];
		for (const path of ["/commitments", "/ms/commitments"] as const) {
			const O = OFFER[path];
			await page.goto(path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			await addLoan(page, O, O.house);
			await page.getByRole("heading", { name: O.property }).waitFor();
			const by = await sideways(page);
			if (by > 0) wide.push(`${path}: sideways by ${by}px`);
			for (const el of await runsPast(page, "[data-offer] *", "[data-offer]"))
				wide.push(`${path}: ${el}`);
			for (const el of await clippedIn(page, "[data-offer]"))
				wide.push(`${path}: clipped ${el}`);
			await page.evaluate(() => localStorage.clear());
		}
		expect(wide).toEqual([]);
	});

for (const { width, height, listed, motion } of [
	{ width: 390, height: 844, listed: false, motion: "reduce" },
	{ width: 1280, height: 800, listed: true, motion: "no-preference" },
] as const)
	test(`at ${width}×${height}${listed ? " with a line listed" : ", the first line"}: the offer is in view after Save, with Add focused above it (QA314-1)`, async ({
		page,
	}) => {
		const O = OFFER["/commitments"];
		await page.emulateMedia({ reducedMotion: motion });
		await page.setViewportSize({ width, height });
		if (listed) await seedLines(page, [line(1, "personal", 50_000)]);
		await page.goto("/commitments");
		await page.getByRole("heading", { level: 1 }).waitFor();
		await addLoan(page, O, O.house);
		await expect(page.getByRole("button", { name: O.add })).toBeFocused();
		await expect(page.locator("[data-offer]")).toBeInViewport({ ratio: 1 });
		await expect(page.getByRole("button", { name: O.add })).toBeInViewport({
			ratio: 1,
		});
	});

test("a Ctrl- or Cmd-clicked offer opens What you own in another tab and leaves no hand-off behind in this one (CR314-5, QA314-2)", async ({
	page,
	context,
}) => {
	const O = OFFER["/commitments"];
	// The offer scrolls itself into view after Save; reduced, that's one jump, so the click below
	// can't land mid-scroll (#492).
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/commitments");
	await page.getByRole("heading", { level: 1 }).waitFor();
	await addLoan(page, O, O.house);
	await expect(page.locator("[data-offer]")).toBeInViewport({ ratio: 1 });
	// What the click did, for #492. On window, capturing: React Aria stops the click at the link, so
	// a listener further out that waits for it to bubble never hears it, even when the tab opens.
	await page.evaluate(() => {
		const heard: (() => string)[] = [];
		(window as unknown as { heard: typeof heard }).heard = heard;
		for (const type of ["pointerdown", "pointerup", "click"] as const)
			window.addEventListener(
				type,
				(event) => {
					const target = event.target as Element;
					heard.push(
						() =>
							`${type} on ${target.tagName}${target.closest("a") ? " in a link" : ""}, ctrl ${event.ctrlKey}, prevented ${event.defaultPrevented}`,
					);
				},
				{ capture: true },
			);
	});
	// A new tab is a new renderer: on a busy CI runner that can take longer than the 5s action
	// timeout, so the wait for it is the test's own (#492).
	const opened = context.waitForEvent("page", { timeout: 20_000 });
	await page
		.getByRole("link", { name: O.link })
		.click({ modifiers: ["ControlOrMeta"] });
	const tab = await opened.catch(async (error) => {
		const heard = await page.evaluate(() =>
			(window as unknown as { heard?: (() => string)[] }).heard?.map((say) =>
				say(),
			),
		);
		throw new Error(
			`No new tab (#492). Heard: ${heard?.join("; ") || "nothing"}. This tab is at ${page.url()}, of ${context.pages().length} open. ${error}`,
		);
	});
	await tab.close();
	// Still on Commitments here, with nothing held for What you own.
	await expect(page).toHaveURL(/\/commitments$/);
	expect(
		await page.evaluate(() => sessionStorage.getItem("petawang-own-from-loan")),
	).toBeNull();
	await page.getByRole("button", { name: O.close }).click();
	await page.goto("/what-you-own");
	await page.getByRole("heading", { level: 1 }).waitFor();
	await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("closing the offer with the mouse gives focus back to Add, and it stays there (QA314-5)", async ({
	page,
}) => {
	const O = OFFER["/commitments"];
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/commitments");
	await page.getByRole("heading", { level: 1 }).waitFor();
	await addLoan(page, O, O.car);
	await page.getByRole("button", { name: O.close }).click();
	await expect(page.getByRole("button", { name: O.add })).toBeFocused();
	await page.waitForTimeout(300);
	expect(await page.evaluate(() => document.activeElement?.id ?? "none")).toBe(
		"commitment-add",
	);
});

test("two tabs: what each adds is kept, and shows in the other (#351)", async ({
	context,
}) => {
	const [a, b] = [await context.newPage(), await context.newPage()];
	for (const page of [a, b]) {
		await page.goto("/commitments");
		await page.getByRole("heading", { level: 1 }).waitFor();
	}
	const addRent = async (page: Page, amount: string, name: string) => {
		await page.getByRole("button", { name: "Add a commitment" }).click();
		const sheet = page.getByRole("dialog");
		await sheet.getByRole("button", { name: "Rent", exact: true }).click();
		await sheet.getByRole("textbox").first().fill(amount);
		await sheet.getByRole("textbox", { name: "Name (optional)" }).fill(name);
		await sheet.getByRole("button", { name: /^Save/ }).click();
		await expect(sheet).toHaveCount(0);
	};
	const payments = (page: Page) =>
		page.getByRole("region", { name: "Other monthly payments" });
	await addRent(b, "500", "From B");
	await expect(payments(a)).toContainText("From B");
	await addRent(a, "700", "From A");
	await expect(payments(b)).toContainText("From A");
	expect((await stored(b))?.lines).toMatchObject([
		{ id: 1, name: "From B" },
		{ id: 2, name: "From A" },
	]);
	// Cleared in one tab, as Clear saved details does: the other's next save adds only itself.
	await b.evaluate((key) => localStorage.removeItem(key), KEY);
	await expect(payments(a)).toHaveCount(0);
	await addRent(a, "900", "After");
	expect((await stored(b))?.lines.map(({ name }) => name)).toEqual(["After"]);
});
