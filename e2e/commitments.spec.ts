// Commitments in a real browser (#218), for what only one can check: contrast and names in light and
// dark (axe), nothing sideways or clipped at 320px and 375px with 200% text, a list that opens clear
// of its button, where the cards sit, nothing moving under a click, the keyboard through the sheet,
// new tabs, and two tabs at once. And one short journey through the page in each language.
//
// What the page says, works out and saves is checked in src/commitments: a form's rule, a figure, or
// what a kind of line does belongs in the screen tests there (docs/testing.md). Elsewhere: the two
// columns (two-column-pages.spec.ts), the figures on Salary and Your map
// (commitments-elsewhere.spec.ts), and the way here in the header (SiteHeader.test.tsx).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
	clippedIn,
	forbidOffsite,
	newTabFrom,
	pick,
	runsPast,
	SALARY_KEY,
	setTextSize,
	sideways,
	THEME_KEY,
} from "./page";
import { settle } from "./settle";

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
	},
} as const;

for (const [lang, width] of [
	["en", 1280],
	["ms", 390],
] as const) {
	const W = WORDS[lang];
	test(`${W.path} at ${width}px: add, edit and remove a line, and a reload keeps the list`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		await page.setViewportSize({ width, height: 844 });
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
test("from laptop width, an amount over 12 characters isn't held to the phone's 40px", async ({
	page,
}) => {
	// RM 4,268.20 take-home less RM 24,268.20: "-RM 20,000.00", 13 characters (#219). The
	// laptop size is 48px, cut only by the card's width: 14% × 12 ÷ 13 of a 368px card is 47.6px.
	await page.setViewportSize({ width: 1440, height: 900 });
	await seedSalary(page);
	await seedLines(page, [line(1, "house", 2_426_820)]);
	await page.goto("/commitments");
	const figure = page.locator('[data-figure="left-after"]');
	await expect(figure).toHaveAttribute("data-sen", "-2000000");
	const size = await figure.evaluate((e) =>
		Number.parseFloat(getComputedStyle(e).fontSize),
	);
	expect(size).toBeGreaterThan(47);
	expect(size).toBeLessThanOrEqual(48);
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
		save: "Save commitment",
		card: "Credit card",
		bnpl: "Buy now, pay later",
		insurance: "Insurance or takaful",
		other: "Other regular payment",
		statement: /Statement month$/,
		purpose: /What it's for$/,
		fortnightly: "Every two weeks",
		error: "Please enter a whole number of payments left, from 1 to 60",
	},
	ms: {
		path: "/ms/commitments",
		save: "Simpan komitmen",
		card: "Kad kredit",
		bnpl: "Beli sekarang, bayar kemudian",
		insurance: "Insurans atau takaful",
		other: "Bayaran tetap lain",
		statement: /Bulan penyata$/,
		purpose: /Untuk apa$/,
		fortnightly: "Setiap dua minggu",
		error: "Sila masukkan baki bayaran sebagai nombor bulat, dari 1 hingga 60",
	},
} as const;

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
			await expect(
				page.locator("[data-fact]").filter({ hasText: "·" }),
			).not.toHaveCount(0);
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
		flat: "Flat rate",
		difference: "What's the difference?",
		rate: "Flat rate a year (optional)",
		months: "Months in the agreement (optional)",
		details: "Add loan details (optional)",
		left: "Months left",
		owed: "Amount still owed (optional)",
		lender: /Who lends \(optional\)$/,
		error: "Please enter a whole number of months left, from 1 to 420",
	},
	ms: {
		path: "/ms/commitments",
		add: "Tambah komitmen",
		save: "Simpan komitmen",
		car: "Pinjaman kereta atau motosikal",
		otherLoan: "Pinjaman lain",
		flat: "Kadar rata",
		difference: "Apa bezanya?",
		rate: "Kadar rata setahun (pilihan)",
		months: "Tempoh perjanjian dalam bulan (pilihan)",
		details: "Tambah butiran pinjaman (pilihan)",
		left: "Baki bulan",
		owed: "Baki yang masih terhutang (pilihan)",
		lender: /Pemberi pinjaman \(pilihan\)$/,
		error: "Sila masukkan baki bulan sebagai nombor bulat, dari 1 hingga 420",
	},
} as const;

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
		remove: "Remove",
		removeAll: "Remove all commitments",
		clear: "Clear saved details",
		clearQuestion: /^This clears everything Petawang keeps about you/,
		cleared: "Cleared from this device",
	},
	ms: {
		path: "/ms/commitments",
		salaryPath: "/ms/salary",
		remove: "Buang",
		removeAll: "Buang semua komitmen",
		clear: "Kosongkan butiran yang disimpan",
		clearQuestion: /^Ini mengosongkan semua yang Petawang simpan/,
		cleared: "Dikosongkan daripada peranti ini",
	},
} as const;

/** An ended loan, one counting down, an old statement, and a line unchanged for 6 months. */
const LINES_223 = [
	{ ...line(1, "car", 70_670, "Myvi"), monthsLeft: 2, enteredIn: "2026-10" },
	{ ...line(2, "ptptn", 17_813), monthsLeft: 3, enteredIn: "2026-11" },
	{ ...line(3, "card", 300_000), statement: "2026-09", enteredIn: "2026-09" },
	{ ...line(4, "rent", 90_000, "Room"), enteredIn: "2026-06" },
];

test("at 1280px, a click on a footer link right after Clear goes through (#454)", async ({
	page,
}) => {
	const W = WORDS_223.en;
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

test("on a phone, Done appearing after a clear doesn't move the form (#454)", async ({
	page,
}) => {
	const W = WORDS_223.en;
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
			await expect(
				page.locator("[data-fact]").filter({ hasText: "·" }),
			).not.toHaveCount(0);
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
test("What's the difference? opens the guide in a new tab, and the form stays as typed (#225)", async ({
	page,
	context,
}) => {
	const W = FORMS_222.en;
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
	const link = dialog.getByRole("link", {
		name: /^Read how loan interest works/,
	});
	await expect(link).toHaveAttribute("target", "_blank");
	const [tab] = await Promise.all([context.waitForEvent("page"), link.click()]);
	await tab.waitForLoadState();
	expect(new URL(tab.url()).pathname).toBe("/interest");
	await expect(tab.getByRole("heading", { level: 1 })).toHaveText(
		"How loan interest works",
	);
	await expect(
		tab.getByRole("region", { name: "The same loan, both ways" }),
	).toContainText("RM 720.24");
	await tab.close();
	// The form, as typed (formatted once it lost focus).
	await expect(dialog.locator("#commitment-amount")).toHaveValue(
		/^RM\s720\.24$/,
	);
	expect(offsite).toEqual([]);
});

// #226: CCRIS on Commitments in a real browser: the explainer as the window crosses lg, 200% text at
// 320 and 375px with every tag and the sheet open, and axe in light and dark.
const CCRIS_226 = {
	en: {
		path: "/commitments",
		what: "What is CCRIS?",
		card: "What lenders can see in CCRIS",
		yes: "Yes",
		tags: /^(?:Shows in CCRIS|May not show in CCRIS|Depends on the lender)$/,
	},
	ms: {
		path: "/ms/commitments",
		what: "Apa itu CCRIS?",
		card: "Apa yang pemberi pinjaman boleh lihat dalam CCRIS",
		yes: "Ya",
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
/** How many of those lines have a "may be on CCRIS" explanation to open. */
const TAGS_226 = 5;

test("crossing 1160px with What is CCRIS? open, both ways, opens nothing by itself and keeps focus off <body> (#226)", async ({
	page,
}) => {
	const W = CCRIS_226.en;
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

for (const lang of ["en", "ms"] as const) {
	const W = CCRIS_226[lang];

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
			await expect(tags).toHaveCount(TAGS_226);
			for (let i = 0; i < TAGS_226; i++) await tags.nth(i).click();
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
				await expect(tags).toHaveCount(TAGS_226);
				for (let i = 0; i < TAGS_226; i++) await tags.nth(i).click();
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

// #227: "Where to learn more", the last card before the page's foot, with the rest of the page's
// places. Its words, links and order are in the screen tests; here, 200% text at 320 and 375px, and
// axe in light and dark.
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
	},
} as const;

type Box = { x: number; y: number; width: number; height: number };
const boxOf = async (page: Page, name: string): Promise<Box> => {
	const found = await page.getByRole("region", { name }).boundingBox();
	if (!found) throw new Error(`${name} isn't on the page`);
	return found;
};

test("the cards' places: one column on a phone; from laptop width, the rest under the lists, one gap below whichever column is taller (#227, #418)", async ({
	page,
}) => {
	const W = LEARN_227.en;
	const column = async (name: string): Promise<Box> => {
		const at = await page
			.locator(`main > [data-column='${name}']`)
			.boundingBox();
		if (!at) throw new Error(`no ${name} column`);
		return at;
	};
	const bottom = (box: Box) => box.y + box.height;
	/** The gap between rows, with half a pixel for rounding. */
	const gap = async () =>
		0.5 +
		(await page
			.locator("main")
			.evaluate((main) => Number.parseFloat(getComputedStyle(main).rowGap)));

	// Nothing saved: the card asking for a salary beside the empty list, this card under the list.
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto(W.path);
	await page.getByRole("heading", { level: 1 }).waitFor();
	await page.evaluate(() => document.fonts.ready);
	const empty = await column("inputs");
	expect((await boxOf(page, W.noSalary)).x).toBeGreaterThan(
		empty.x + empty.width,
	);
	const alone = await boxOf(page, W.title);
	expect(Math.abs(alone.x - empty.x)).toBeLessThan(1);
	expect(alone.y).toBeGreaterThanOrEqual(bottom(empty) - 1);
	expect(alone.y - bottom(empty)).toBeLessThanOrEqual(await gap());

	await seedSalary(page);
	await seedLines(page, LINES_226);

	// A phone: each under the one before it, then the page's foot.
	await page.setViewportSize({ width: 375, height: 740 });
	await page.goto(W.path);
	await page.locator('[data-figure="dsr"]').waitFor();
	const summary = await page.locator("#commitment-ccris-summary").boundingBox();
	const foot = await page.locator("main > :last-child").boundingBox();
	if (!summary || !foot) throw new Error("not on the page");
	const order = [
		await boxOf(page, W.hero),
		await boxOf(page, W.loans),
		summary,
		await boxOf(page, W.payments),
		await boxOf(page, W.dsr),
		await boxOf(page, W.ndi),
		await boxOf(page, W.title),
		foot,
	];
	for (let i = 1; i < order.length; i++)
		expect(order[i].y, `${i}`).toBeGreaterThan(order[i - 1].y);
	// Each link is a whole target at least 24px high (WCAG 2.5.8), however its sentence wraps.
	for (const link of await page
		.getByRole("region", { name: W.title })
		.getByRole("link")
		.all()) {
		const target = await link.boundingBox();
		expect(target?.height).toBeGreaterThanOrEqual(24);
		expect(target?.width).toBeGreaterThanOrEqual(24);
	}

	for (const width of [1160, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto(W.path);
		await page.locator('[data-figure="dsr"]').waitFor();
		await page.evaluate(() => document.fonts.ready);
		// As it is, then with a result taller than everything on the left: the extra height goes
		// under the rest, never between the page's top, the lists and the rest (#219, #417).
		for (const tall of [false, true]) {
			if (tall)
				await page
					.locator("main > [data-column='result']")
					.evaluate((result) => {
						(result as HTMLElement).style.minHeight = "4000px";
					});
			const at = `${width}${tall ? " tall" : ""}`;
			const inputs = await column("inputs");
			const more = await column("more");
			const result = await column("result");
			if (tall)
				expect(result.height, at).toBeGreaterThan(inputs.height + more.height);
			expect(result.x, at).toBeGreaterThan(inputs.x + inputs.width);
			const [top, lists] = await page
				.locator("main > [data-column='inputs'] > div")
				.evaluateAll((parts) =>
					parts.map((part) => part.getBoundingClientRect().toJSON() as DOMRect),
				);
			expect(lists.top - top.bottom, at).toBeLessThanOrEqual(await gap());
			expect(more.y - bottom(inputs), at).toBeLessThanOrEqual(await gap());
			const loans = await boxOf(page, W.loans);
			let above = await boxOf(page, W.payments);
			for (const name of [W.dsr, W.ndi, W.card, W.title]) {
				const box = await boxOf(page, name);
				expect(Math.abs(box.x - loans.x), `${at} ${name}`).toBeLessThan(1);
				expect(box.y, `${at} ${name}`).toBeGreaterThanOrEqual(bottom(above));
				above = box;
			}
		}
	}
});

for (const lang of ["en", "ms"] as const) {
	const W = LEARN_227[lang];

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
		amount: "Monthly instalment",
		save: "Save commitment",
		property: "Add this property to What you own?",
		link: "Add on What you own",
		close: "Close",
	},
	"/ms/commitments": {
		add: "Tambah komitmen",
		house: "Pinjaman rumah",
		car: "Pinjaman kereta atau motosikal",
		amount: "Ansuran bulanan",
		save: "Simpan komitmen",
		property: "Tambah hartanah ini ke Harta anda?",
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
	expect(
		await newTabFrom(page, () =>
			page
				.getByRole("link", { name: O.link })
				.click({ modifiers: ["ControlOrMeta"] }),
		),
	).toBe("newTab /what-you-own");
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
		// The tab in use is the one in front: a background tab is slowed to seconds a step.
		await page.bringToFront();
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
