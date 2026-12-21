// Tax relief in a real browser (#326): the page with Salary only, in English and Malay. The result
// first on a phone and beside the year and Already counted from laptop width; the year option, its
// filing-season default, the year chosen kept for the visit in its tab only (#449); "See what's included"; the card without a salary
// and its way to Salary's form; axe in light and dark; and nothing clipped or sideways at 320px with
// 200% text. The Tools menu's cards are site-header.spec.ts's. #327 adds what was paid in the year:
// the sheet's tiles, add, edit and remove, Limits used, each year apart and kept on reload, and the
// stress pair for the sheet (axe with the tiles and a form open; 320px at 200% text). #329 adds the
// donation tile, the TP1 and zakat questions, kept on reload, "How this is worked out", and their
// stress pair. #330 adds "From Commitments": "Counts as" by keyboard, the row moving to Checked,
// changing a year's figure, kept on reload, Limits used's sources, and their stress pair; its review
// fixes add focus back after Save, and a row's amount never broken inside its number. #331 adds a
// house loan: first home and its price band by keyboard, the estimate, the statement's figure kept on
// reload, and their stress pair. #332 adds a prefilled link: its salary and commitments with the
// band, an answer to its line kept in the tab only, dropped on Discard and kept on Replace. #335
// adds the whole page in one go by keyboard: an entry, a line answered, TP1, the year and a link.
// #439 adds "From What you own": SSPN's "For your own child?" by keyboard, What you own's figure
// counted in place of a typed SSPN entry, kept on reload, and the block gone for another year.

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
	WHAT_YOU_OWN_KEY,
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
async function seedSalary(
	page: Page,
	salary = 600_000,
	extra: Record<string, unknown> = {},
) {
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
				...extra,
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
	test(`${path}: on a phone, the result first; a year chosen works out that year, kept for the visit in this tab only (#449)`, async ({
		page,
		context,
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
		// Kept for the visit: a reload in this tab opens on it (#449).
		await page.reload();
		await expect(
			page
				.getByRole("radiogroup", { name: W.year })
				.getByRole("radio", { name: "2025" }),
		).toBeChecked();
		await expect(resultCard(page, path)).toContainText(W.rules(2025));
		// Never on the device: another tab opens on the default.
		const other = await context.newPage();
		await other.clock.setFixedTime(new Date("2026-12-10T09:00:00"));
		await other.goto(path);
		await expect(
			other
				.getByRole("radiogroup", { name: W.year })
				.getByRole("radio", { name: "2026" }),
		).toBeChecked();
		await expect(resultCard(other, path)).toContainText(W.rules(2026));
		expect(
			await page.evaluate(() => Object.keys(localStorage).join(",")),
		).not.toContain("year");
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

// --- Paid in the year (#327) -----------------------------------------------------------------

const TAX_KEY = "petawang-tax";

/** The words the #327 tests read, from copy §7 to §9. */
const PAID = {
	"/tax-relief": {
		add: "Add a relief",
		heading: (year: number) => `Paid in ${year}`,
		sports: "Sports",
		life: "Life insurance or family takaful",
		voluntaryEpf: "Voluntary EPF",
		amount: (year: number) => `Paid in ${year}`,
		name: "Name (optional)",
		save: "Save",
		saveChanges: "Save changes",
		remove: "Remove this entry",
		yes: "Remove",
		back: "Back to the reliefs",
		edit: (name: string) => `Edit ${name}`,
		limits: "Limits used",
		reached: "Limit reached",
		over: /RM.800\.00 above the limit isn't counted/,
		shared: "EPF and life insurance share RM 7,000.00 in all",
	},
	"/ms/tax-relief": {
		add: "Tambah pelepasan",
		heading: (year: number) => `Dibayar pada tahun ${year}`,
		sports: "Sukan",
		life: "Insurans hayat atau takaful keluarga",
		voluntaryEpf: "Caruman sukarela KWSP",
		amount: (year: number) => `Dibayar pada tahun ${year}`,
		name: "Nama (pilihan)",
		save: "Simpan",
		saveChanges: "Simpan perubahan",
		remove: "Buang catatan ini",
		yes: "Buang",
		back: "Kembali ke senarai pelepasan",
		edit: (name: string) => `Edit ${name}`,
		limits: "Had yang digunakan",
		reached: "Had dicapai",
		over: /RM.800\.00 yang melebihi had tidak dikira/,
		shared: "KWSP dan insurans hayat berkongsi RM 7,000.00 kesemuanya",
	},
} satisfies Record<Path, unknown>;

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
const stored = (page: Page) =>
	page.evaluate(
		(key) => JSON.parse(localStorage.getItem(key) ?? "null"),
		TAX_KEY,
	);

for (const path of PATHS)
	test(`${path}: add, edit and remove what was paid, Limits used follows, each year apart and kept on reload (#327)`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		const W = WORDS[path];
		const P = PAID[path];
		await fixClock(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await seedSalary(page);
		await page.goto(path);
		const dialog = page.getByRole("dialog");
		const limits = page.getByRole("region", { name: P.limits });

		// Add sports by the keyboard: Add, the tile, the amount, Enter.
		const add = page.getByRole("button", { name: P.add });
		await add.focus();
		await page.keyboard.press("Enter");
		const sports = dialog.getByRole("button", { name: P.sports, exact: true });
		await sports.focus();
		await page.keyboard.press("Enter");
		const amount = dialog.getByRole("textbox", { name: P.amount(2026) });
		await expect(amount).toBeFocused();
		await page.keyboard.type("1800");
		await dialog.getByRole("textbox", { name: P.name }).fill("Gym");
		await page.keyboard.press("Enter");
		await expect(dialog).toHaveCount(0);
		await expect(add).toBeFocused();
		expect(await paidRows(page, P.heading(2026))).toEqual([
			`Gym ${P.sports} RM 1,800.00`,
		]);
		// Above the limit is kept; only the RM 1,000.00 counts.
		await expect(limits).toContainText(P.reached);
		await expect(limits).toContainText(P.over);
		// RM 58,000.00 less RM 350.00: RM 2,341.50 tax, so RM 148.50 back.
		await expect(page.locator('[data-figure="refund"]')).toHaveAttribute(
			"data-sen",
			"14850",
		);

		// Voluntary EPF: the salary's EPF fills the RM 4,000, so it goes into life insurance's.
		await add.click();
		await dialog.getByRole("button", { name: P.voluntaryEpf }).click();
		await expect(
			dialog.getByRole("textbox", { name: P.amount(2026) }),
		).toBeFocused();
		await page.keyboard.type("2000");
		await dialog.getByRole("button", { name: P.save, exact: true }).click();
		await expect(dialog).toHaveCount(0);
		await expect(limits.locator('[data-limit="lifeInsurance"]')).toContainText(
			P.shared,
		);

		// Reload: both are still there.
		await page.reload();
		await expect
			.poll(() => paidRows(page, P.heading(2026)))
			.toEqual([
				`Gym ${P.sports} RM 1,800.00`,
				`${P.voluntaryEpf} RM 2,000.00`,
			]);

		// Edit: Save changes, and focus back on the entry.
		await page.getByRole("button", { name: P.edit("Gym") }).click();
		const field = dialog.getByRole("textbox", { name: P.amount(2026) });
		await expect(field).toBeFocused();
		await field.fill("600");
		await dialog.getByRole("button", { name: P.saveChanges }).click();
		await expect(dialog).toHaveCount(0);
		await expect(
			page.getByRole("button", { name: P.edit("Gym") }),
		).toBeFocused();
		await expect(
			limits.locator('[data-limit="sports"] [data-figure="limit-used"]'),
		).toHaveAttribute("data-sen", "60000");

		// 2025 is its own year: empty, then its own entry.
		await pick(page, "2025", "radio");
		await expect(
			page.getByRole("heading", { name: P.heading(2025) }),
		).toBeVisible();
		expect(await paidRows(page, P.heading(2025))).toEqual([]);
		await expect(limits.locator("[data-limit]")).toHaveCount(0);
		await pick(page, "2026", "radio");
		expect(await paidRows(page, P.heading(2026))).toHaveLength(2);

		// Remove: asked inline first.
		await page.getByRole("button", { name: P.edit("Gym") }).click();
		await dialog.getByRole("button", { name: P.remove }).click();
		await dialog
			.getByRole("group")
			.getByRole("button", { name: P.yes, exact: true })
			.click();
		await expect(dialog).toHaveCount(0);
		await expect(add).toBeFocused();
		expect(await paidRows(page, P.heading(2026))).toEqual([
			`${P.voluntaryEpf} RM 2,000.00`,
		]);
		expect((await stored(page)).years["2026"].entries).toEqual([
			{ id: 2, relief: "voluntaryEpf", amount: 200_000, name: "" },
		]);
		await expect(resultCard(page, path)).toContainText(W.rules(2026));
		expect(offsite).toEqual([]);
	});

for (const path of PATHS)
	test(`${path}: the sheet by keyboard: Back to the tiles with the tile focused, Escape back to Add (#327)`, async ({
		page,
	}) => {
		const P = PAID[path];
		await fixClock(page);
		await page.goto(path);
		const add = page.getByRole("button", { name: P.add });
		await add.focus();
		await page.keyboard.press("Enter");
		const dialog = page.getByRole("dialog");
		const sports = dialog.getByRole("button", { name: P.sports, exact: true });
		await sports.focus();
		await page.keyboard.press("Enter");
		await expect(
			dialog.getByRole("textbox", { name: P.amount(2026) }),
		).toBeFocused();
		await dialog.getByRole("button", { name: P.back }).click();
		await expect(sports).toBeFocused();
		await page.keyboard.press("Escape");
		await expect(dialog).toHaveCount(0);
		await expect(add).toBeFocused();
	});

/** Saved entries for 2026, on the first load only. */
async function seedPaid(page: Page, entries: object[]) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("paid-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("paid-seeded", "1");
			}
		},
		[TAX_KEY, JSON.stringify({ version: 1, years: { 2026: { entries } } })],
	);
}

/** Entries with long names and large amounts, over and under their limits, and voluntary EPF's spill. */
const LONG = [
	{
		id: 1,
		relief: "medical",
		amount: 99_999_999,
		name: "Rawatan pergigian keluarga di klinik",
	},
	{ id: 2, relief: "lifestyle", amount: 120_000, name: "" },
	{ id: 3, relief: "voluntaryEpf", amount: 99_999_999, name: "" },
	{
		id: 4,
		relief: "lifeInsurance",
		amount: 250_000,
		name: "Pelan perlindungan keluarga utama",
	},
	{ id: 5, relief: "prsDeferredAnnuity", amount: 99_999_999, name: "" },
];

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark with entries, Limits used, the tiles and a form open (#327)`, async ({
		browser,
	}) => {
		const P = PAID[path];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await fixClock(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedSalary(page);
			await seedPaid(page, LONG);
			await page.goto(path);
			await page.getByRole("region", { name: P.limits }).waitFor();
			await page.addScriptTag({ content: AXE });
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

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: entries, Limits used, the tiles and a form stay in view, in both languages (#327)`, async ({
		page,
	}) => {
		await fixClock(page);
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

// --- Donations, TP1 and zakat (#329) ---------------------------------------------------------

/** The words the #329 tests read, from copy §3, §4, §4.1, §8 and §10. */
const ANSWERS = {
	"/tax-relief": {
		donations: "Donations",
		approved:
			"To an LHDN-approved body (up to 10% of your salary for the year)",
		government: "To the government or a local council (no limit)",
		limit: "10% of RM 72,000.00 is RM 7,200.00",
		tp1: "Did you give your employer Form TP1 for these?",
		yes: "Yes",
		tp1Yes:
			"Your reliefs are already in your monthly PCB through Form TP1, so a refund here comes only from donations and from zakat paid outside payroll.",
		zakat: "How is your zakat paid?",
		payroll: "My employer takes it off my PCB (through payroll or Form TP1)",
		self: "I pay it myself",
		zakatWorking: "RM 108.50 a month × 12",
		working: "How this is worked out",
	},
	"/ms/tax-relief": {
		donations: "Derma",
		approved:
			"Kepada badan yang diluluskan LHDN (sehingga 10% daripada gaji setahun)",
		government: "Kepada kerajaan atau pihak berkuasa tempatan (tiada had)",
		limit: "10% daripada RM 72,000.00 ialah RM 7,200.00",
		tp1: "Adakah anda menyerahkan Borang TP1 kepada majikan untuk pelepasan ini?",
		yes: "Ya",
		tp1Yes:
			"Pelepasan anda sudah diambil kira dalam PCB bulanan melalui Borang TP1, jadi bayaran balik di sini hanya datang daripada derma dan zakat yang dibayar di luar potongan gaji.",
		zakat: "Bagaimana zakat anda dibayar?",
		payroll:
			"Majikan menolaknya daripada PCB saya (melalui potongan gaji atau Borang TP1)",
		self: "Saya bayar sendiri",
		zakatWorking: "RM 108.50 sebulan × 12",
		working: "Cara ia dikira",
	},
} satisfies Record<Path, unknown>;

/** Picks an option in one radio group by its whole name, clicking its label as `pick` does. */
const choose = (page: Page, group: string, name: string) =>
	page
		.getByRole("radiogroup", { name: group })
		.getByRole("radio", { name, exact: true })
		.locator("xpath=ancestor::label[1]")
		.click();

const sen = (page: Page, name: string) =>
	page.locator(`[data-figure="${name}"]`).first().getAttribute("data-sen");

/**
 * Each number in "How this is worked out" that breaks across lines, by its text: none should
 * (QA329-1). A number on one line has one box; one broken inside has one per line.
 */
const brokenAmounts = (page: Page) =>
	page.evaluate(() =>
		[...document.querySelectorAll("[data-working] [data-number]")]
			.filter((amount) => amount.getClientRects().length !== 1)
			.map((amount) => amount.textContent ?? ""),
	);

for (const path of PATHS)
	test(`${path}: a donation by keyboard, TP1 Yes and zakat paid myself: the figures follow, and the answers are kept on reload (#329)`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		const P = PAID[path];
		const A = ANSWERS[path];
		await fixClock(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await seedSalary(page, 600_000, { zakat: true });
		await seedPaid(page, [
			{ id: 1, relief: "lifeInsurance", amount: 300_000, name: "" },
		]);
		await page.goto(path);
		const dialog = page.getByRole("dialog");

		// The donation tile by keyboard: the choice first, then the amount.
		const add = page.getByRole("button", { name: P.add });
		await add.focus();
		await page.keyboard.press("Enter");
		await dialog
			.getByRole("button", { name: A.donations, exact: true })
			.focus();
		await page.keyboard.press("Enter");
		const approved = dialog.getByRole("radio", { name: A.approved });
		await expect(approved).toBeFocused();
		await page.keyboard.press("Space");
		await expect(approved).toBeChecked();
		await expect(dialog.getByText(A.limit)).toBeVisible();
		await dialog.getByRole("textbox", { name: P.amount(2026) }).fill("1000");
		await page.keyboard.press("Enter");
		await expect(dialog).toHaveCount(0);
		await expect(add).toBeFocused();
		// The golden: RM2,011.50 after reliefs; PCB RM2,490.00; zakat not yet asked about.
		await expect(page.locator('[data-figure="tax-after"]')).toHaveAttribute(
			"data-sen",
			"201150",
		);
		expect(await sen(page, "refund")).toBe("47850");

		// TP1 Yes: the refund is the donation's alone.
		await choose(page, A.tp1, A.yes);
		await expect(page.locator('[data-figure="refund"]')).toHaveAttribute(
			"data-sen",
			"11000",
		);
		await expect(page.getByText(A.tp1Yes)).toBeVisible();

		// Zakat paid myself: RM1,302.00 off the tax.
		await choose(page, A.zakat, A.self);
		await expect(page.locator('[data-figure="tax-after"]')).toHaveAttribute(
			"data-sen",
			String(201_150 - 130_200),
		);

		// How this is worked out opens on the keyboard.
		const working = page.getByRole("button", { name: A.working });
		await working.focus();
		await page.keyboard.press("Enter");
		await expect(working).toHaveAttribute("aria-expanded", "true");
		await expect(page.locator('[data-figure="rebates"]')).toBeVisible();
		await expect(page.locator('[data-figure="rebates"]')).toHaveAttribute(
			"data-sen",
			"130200",
		);

		await page.reload();
		await expect(
			page
				.getByRole("radiogroup", { name: A.tp1 })
				.getByRole("radio", { name: A.yes }),
		).toBeChecked();
		await expect(
			page
				.getByRole("radiogroup", { name: A.zakat })
				.getByRole("radio", { name: A.self }),
		).toBeChecked();
		await expect(page.locator('[data-figure="refund"]')).toHaveAttribute(
			"data-sen",
			String(212_150 - (201_150 - 130_200)),
		);
		const kept = (await stored(page)).years["2026"];
		expect(kept.tp1).toBe("yes");
		expect(kept.zakat).toBe("self");
		expect(kept.entries[1]).toEqual({
			id: 2,
			relief: "donations",
			amount: 100_000,
			name: "",
			donation: "approvedBody",
		});
		expect(offsite).toEqual([]);
	});

for (const path of PATHS)
	test(`${path}: zakat through payroll: PCB is lower by it, and the refund stays SOCSO and EIS's (#329)`, async ({
		page,
	}) => {
		const A = ANSWERS[path];
		await fixClock(page);
		await seedSalary(page, 600_000, { zakat: true });
		await page.goto(path);
		await expect(page.locator('[data-figure="refund"]')).toHaveAttribute(
			"data-sen",
			"3850",
		);
		// The year's zakat shows its working (#452): Salary's RM108.50 a month × 12.
		expect(
			(
				await page.locator('[data-note="zakat-working"]').innerText()
			).replaceAll("\u00a0", " "),
		).toBe(A.zakatWorking);
		await choose(page, A.zakat, A.payroll);
		await expect(page.locator('[data-figure="pcb-year"]')).toHaveAttribute(
			"data-sen",
			"118800",
		);
		expect(await sen(page, "refund")).toBe("3850");
		// Zakat put on Form TP1 is this same answer (CR329-1): with TP1 Yes, PCB already takes both
		// the reliefs and the zakat, so nothing comes back: RM204.29 − RM108.50, up to RM95.80 a
		// month, and the 12 months even out to RM2,451.50 less RM1,302 (CR443-2).
		await choose(page, A.tp1, A.yes);
		await expect(page.locator('[data-figure="pcb-year"]')).toHaveAttribute(
			"data-sen",
			String(245_150 - 130_200),
		);
		expect(await sen(page, "refund")).toBe("0");
	});

/** Saved answers and long entries for 2026, on the first load only, for the stress pair. */
async function seedAnswers(page: Page) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("answers-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("answers-seeded", "1");
			}
		},
		[
			TAX_KEY,
			JSON.stringify({
				version: 1,
				years: {
					2026: {
						tp1: "notSure",
						zakat: "payroll",
						entries: [
							...LONG,
							{
								id: 6,
								relief: "donations",
								amount: 99_999_999,
								name: "Tabung pembinaan masjid dan sekolah agama",
								donation: "approvedBody",
							},
							{
								id: 7,
								relief: "donations",
								amount: 99_999_999,
								name: "",
								donation: "government",
							},
						],
					},
				},
			}),
		],
	);
}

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
			await fixClock(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedSalary(page, 600_000, { zakat: true });
			await seedAnswers(page);
			await page.goto(path);
			await page.getByRole("radiogroup", { name: A.zakat }).waitFor();
			await page.getByRole("button", { name: A.working }).click();
			await page.addScriptTag({ content: AXE });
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
			await context.close();
		}
	});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: TP1, zakat, donations, How this is worked out and the donation form stay in view, in both languages (#329)`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 10_000_000, { zakat: true });
		await seedAnswers(page);
		const wide: string[] = [];
		for (const path of PATHS) {
			const P = PAID[path];
			const A = ANSWERS[path];
			await page.goto(path);
			await page.getByRole("radiogroup", { name: A.zakat }).waitFor();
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
		}
		expect(wide).toEqual([]);
	});

test("at 1280px: How this is worked out keeps every amount on one line, in both languages (#329, QA329-1)", async ({
	page,
}) => {
	await fixClock(page);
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

// --- From Commitments (#330) ----------------------------------------------------------------

const COMMITMENTS_KEY = "petawang-commitments";

/** Saved commitments, on the first load only: long names and the largest amounts. */
async function seedCommitments(page: Page, lines: unknown[]) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("commitments-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("commitments-seeded", "1");
			}
		},
		[COMMITMENTS_KEY, JSON.stringify({ lines })],
	);
}

const LINES_330 = [
	{ id: 1, kind: "car", amount: 65_000, name: "Myvi", enteredIn: "2026-12" },
	{
		id: 2,
		kind: "insurance",
		amount: 25_000,
		name: "Life policy",
		enteredIn: "2026-12",
	},
	{
		id: 3,
		kind: "otherPayment",
		purpose: "childcare",
		amount: 45_000,
		name: "Taska",
		enteredIn: "2026-12",
	},
];
/** For the stress pair: long names and the largest amounts. */
const LONG_LINES = [
	{
		id: 1,
		kind: "insurance",
		amount: 100_000_000,
		name: "Takaful keluarga Mak Ayah dan adik",
		enteredIn: "2026-12",
	},
	{
		id: 2,
		kind: "otherPayment",
		purpose: "other",
		amount: 100_000_000,
		often: "yearly",
		name: "Yuran kelas renang anak-anak",
		enteredIn: "2026-12",
	},
	{
		id: 3,
		kind: "otherPayment",
		purpose: "subscriptions",
		amount: 99_999_999,
		name: "Langganan gimnasium dan internet",
		enteredIn: "2026-12",
	},
	{
		id: 4,
		kind: "otherPayment",
		purpose: "zakat",
		amount: 10_000,
		name: "",
		enteredIn: "2026-12",
	},
	{ id: 5, kind: "ptptn", amount: 20_000, name: "", enteredIn: "2026-12" },
];

const LINES_WORDS = {
	"/tax-relief": {
		heading: "From Commitments",
		toCheck: "2 lines to check",
		countsAs: "Counts as",
		life: "Life insurance or family takaful",
		change: "Change the figure for 2026",
		field: "Paid in 2026",
		save: "Save",
		figure: "RM 2,800.00 in 2026",
		done: "Changed here. Commitments still shows RM 250.00 a month.",
		source: "From Commitments: Life policy, RM 2,800.00",
	},
	"/ms/tax-relief": {
		heading: "Daripada Komitmen",
		toCheck: "2 baris untuk disemak",
		countsAs: "Dikira sebagai",
		life: "Insurans hayat atau takaful keluarga",
		change: "Tukar angka bagi tahun 2026",
		field: "Dibayar pada tahun 2026",
		save: "Simpan",
		figure: "RM 2,800.00 pada tahun 2026",
		done: "Ditukar di sini. Komitmen masih menunjukkan RM 250.00 sebulan.",
		source: "Daripada Komitmen: Life policy, RM 2,800.00",
	},
} satisfies Record<Path, unknown>;

const lineRow = (page: Page, id: number) => page.locator(`[data-line="${id}"]`);
const norm330 = (text: string) =>
	text.replace(/\s+/g, " ").replaceAll("\u2060", "").trim();

for (const path of PATHS)
	test(`${path}: Counts as by keyboard, the row moves to Checked, the year's figure changed, Limits used lists it, kept on reload (#330)`, async ({
		page,
	}) => {
		const W = LINES_WORDS[path];
		await fixClock(page);
		await seedSalary(page);
		await seedCommitments(page, LINES_330);
		await page.goto(path);
		const group = page.getByRole("region", { name: W.heading });
		await expect(group.getByRole("heading", { name: W.toCheck })).toBeVisible();
		// The car loan isn't asked.
		await expect(lineRow(page, 1)).toHaveCount(0);
		const before = Number(await refund(page));
		const select = lineRow(page, 2).getByRole("button", {
			name: new RegExp(W.countsAs),
		});
		await select.focus();
		await page.keyboard.press("Enter");
		await page.getByRole("option", { name: W.life }).waitFor();
		await page.keyboard.press("Enter");
		await expect(page.getByRole("listbox")).toHaveCount(0);
		await expect(
			page.locator('[data-list="checked"] [data-line="2"]'),
		).toHaveCount(1);
		// Focus follows the row to its new place.
		await expect(
			lineRow(page, 2).getByRole("button", { name: new RegExp(W.countsAs) }),
		).toBeFocused();
		await expect
			.poll(async () => Number(await refund(page)))
			.toBeGreaterThan(before);
		await lineRow(page, 2).getByRole("button", { name: W.change }).click();
		const field = lineRow(page, 2).getByRole("textbox", { name: W.field });
		await expect(field).toBeFocused();
		await field.fill("2800");
		await page.keyboard.press("Enter");
		// Focus comes back to "Change the figure", not to the page (CR330-3).
		await expect(
			lineRow(page, 2).getByRole("button", { name: W.change }),
		).toBeFocused();
		await expect
			.poll(async () =>
				norm330(
					(
						await lineRow(page, 2)
							.locator('[data-figure="line-year"]')
							.innerText()
					).replaceAll("\u00a0", " "),
				),
			)
			.toBe(W.figure);
		expect(
			norm330((await lineRow(page, 2).innerText()).replaceAll("\u00a0", " ")),
		).toContain(W.done);
		const limits = norm330(
			(
				await page.locator('[data-limit="lifeInsurance"]').innerText()
			).replaceAll("\u00a0", " "),
		);
		expect(limits).toContain(W.source);
		const after = await refund(page);
		await page.reload();
		await expect(
			page.locator('[data-list="checked"] [data-line="2"]'),
		).toHaveCount(1);
		expect(await refund(page)).toBe(after);
		expect((await stored(page)).lines).toEqual([
			{ line: 2, kind: "insurance", countsAs: "lifeInsurance" },
		]);
		expect((await stored(page)).years["2026"].overrides).toEqual([
			{ line: 2, kind: "insurance", amount: 280_000 },
		]);
	});

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark with Commitments lines, a Counts as list open and a figure being changed (#330)`, async ({
		browser,
	}) => {
		const W = LINES_WORDS[path];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await fixClock(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedSalary(page);
			await seedCommitments(page, LONG_LINES);
			await page.addInitScript(
				([key, value]) => {
					if (!sessionStorage.getItem("lines-seeded")) {
						localStorage.setItem(key, value);
						sessionStorage.setItem("lines-seeded", "1");
					}
				},
				[
					TAX_KEY,
					JSON.stringify({
						version: 1,
						years: {},
						lines: [{ line: 1, kind: "insurance", countsAs: "lifeInsurance" }],
					}),
				],
			);
			await page.goto(path);
			await page.getByRole("region", { name: W.heading }).waitFor();
			await page.addScriptTag({ content: AXE });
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

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: Commitments lines, their Counts as and a changed figure stay in view, in both languages (#330)`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 10_000_000);
		await seedCommitments(page, LONG_LINES);
		await page.addInitScript(
			([key, value]) => {
				if (!sessionStorage.getItem("lines-seeded")) {
					localStorage.setItem(key, value);
					sessionStorage.setItem("lines-seeded", "1");
				}
			},
			[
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
			],
		);
		const wide: string[] = [];
		for (const path of PATHS) {
			const W = LINES_WORDS[path];
			await page.goto(path);
			await page.getByRole("region", { name: W.heading }).waitFor();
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

const HOUSE_WORDS = {
	"/tax-relief": {
		heading: "From Commitments",
		countsAs: "Counts as",
		yes: /^First-home loan interest: my first home/,
		price: "Price in the sale and purchase agreement",
		low: /^Up to RM.500,000: limit RM.7,000$/,
		field: "Interest paid in 2026",
		estimate:
			"Estimate: about RM 13,791.28 of interest in 2026, from the amount owed, instalment and months left on Commitments. Your bank's yearly statement gives the real figure.",
		figure: "RM 4,000.00 in 2026",
		source: "From Commitments: Rumah Kajang, RM 4,000.00",
	},
	"/ms/tax-relief": {
		heading: "Daripada Komitmen",
		countsAs: "Dikira sebagai",
		yes: /^Faedah pinjaman rumah pertama: rumah pertama saya/,
		price: "Harga dalam perjanjian jual beli",
		low: /^Sehingga RM.500,000: had RM.7,000$/,
		field: "Faedah yang dibayar pada tahun 2026",
		estimate:
			"Anggaran: faedah lebih kurang RM 13,791.28 pada tahun 2026, daripada baki terhutang, ansuran dan baki bulan dalam Komitmen. Penyata tahunan bank anda menunjukkan angka sebenar.",
		figure: "RM 4,000.00 pada tahun 2026",
		source: "Daripada Komitmen: Rumah Kajang, RM 4,000.00",
	},
} satisfies Record<Path, unknown>;

const flat331 = (text: string) => norm330(text.replaceAll(" ", " "));

for (const path of PATHS)
	test(`${path}: a house loan by keyboard: first home, its price band, the estimate, then the statement's figure, kept on reload (#331)`, async ({
		page,
	}) => {
		const W = HOUSE_WORDS[path];
		await fixClock(page);
		await seedSalary(page);
		await seedCommitments(page, [HOUSE_331]);
		await page.goto(path);
		await page.getByRole("region", { name: W.heading }).waitFor();
		const before = Number(await refund(page));
		const row = lineRow(page, 1);
		await row.getByRole("button", { name: new RegExp(W.countsAs) }).focus();
		await page.keyboard.press("Enter");
		await page.getByRole("option", { name: W.yes }).waitFor();
		await page.keyboard.press("Enter");
		await expect(page.getByRole("listbox")).toHaveCount(0);
		await expect(
			page.locator('[data-list="checked"] [data-line="1"]'),
		).toHaveCount(1);
		// No band yet: nothing counts.
		expect(Number(await refund(page))).toBe(before);
		await row.getByRole("button", { name: new RegExp(W.price) }).focus();
		await page.keyboard.press("Enter");
		await page.getByRole("option", { name: W.low }).waitFor();
		await page.keyboard.press("Enter");
		// The estimate counts up to RM7,000: RM58,650 chargeable to RM51,650, at 11%: RM770.
		await expect
			.poll(async () => Number(await refund(page)))
			.toBe(before + 77_000);
		await expect
			.poll(async () =>
				flat331(await row.locator('[data-note="house-estimate"]').innerText()),
			)
			.toBe(W.estimate);
		const field = row.getByRole("textbox", { name: W.field });
		await field.focus();
		await page.keyboard.type("4000");
		await page.keyboard.press("Tab");
		await expect
			.poll(async () =>
				flat331(await row.locator('[data-figure="line-year"]').innerText()),
			)
			.toBe(W.figure);
		await expect(row.locator('[data-note="house-estimate"]')).toHaveCount(0);
		// RM4,000 of interest at 11%: RM440.
		expect(Number(await refund(page))).toBe(before + 44_000);
		expect(
			flat331(
				await page.locator('[data-limit="firstHomeLoanInterest"]').innerText(),
			),
		).toContain(W.source);
		await page.reload();
		await expect(
			page.locator('[data-list="checked"] [data-line="1"]'),
		).toHaveCount(1);
		await expect(
			lineRow(page, 1).getByRole("textbox", { name: W.field }),
		).toHaveValue(/4,000/);
		expect(Number(await refund(page))).toBe(before + 44_000);
		expect((await stored(page)).lines).toEqual([
			{
				line: 1,
				kind: "house",
				countsAs: "firstHomeLoanInterest",
				price: "low",
			},
		]);
		expect((await stored(page)).years["2026"].statementInterest).toEqual([
			{ line: 1, kind: "house", amount: 400_000 },
		]);
	});

/** A house loan answered as a first home up to RM500,000, on the first load only. */
async function seedFirstHome(page: Page, statement: number | null) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("house-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("house-seeded", "1");
			}
		},
		[
			TAX_KEY,
			JSON.stringify({
				version: 1,
				lines: [
					{
						line: 1,
						kind: "house",
						countsAs: "firstHomeLoanInterest",
						price: "low",
					},
				],
				years:
					statement === null
						? {}
						: {
								2026: {
									entries: [],
									statementInterest: [
										{ line: 1, kind: "house", amount: statement },
									],
								},
							},
			}),
		],
	);
}

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark with a house loan's row, its estimate and the price list open (#331)`, async ({
		browser,
	}) => {
		const W = HOUSE_WORDS[path];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.setViewportSize({ width: 375, height: 740 });
			await fixClock(page);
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
			await page.addScriptTag({ content: AXE });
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

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: a house loan's row, its price band, the largest interest and an earlier year's note stay in view, no amount breaks inside its number, in both languages (#331)`, async ({
		page,
	}) => {
		await fixClock(page);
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

// --- #332: prefilled links -----------------------------------------------------------------------

const LINK_WORDS = {
	"/tax-relief": {
		band: "These details came from a link",
		countsAs: "Counts as",
		medical: "Medical or education insurance",
		life: "Life insurance or family takaful",
		discard: "Discard",
		replace: "Replace my details",
		discarded: "Link details discarded.",
		saved: "Saved as your details on this device",
	},
	"/ms/tax-relief": {
		band: "Butiran ini daripada pautan",
		countsAs: "Dikira sebagai",
		medical: "Insurans perubatan atau pendidikan",
		life: "Insurans hayat atau takaful keluarga",
		discard: "Buang",
		replace: "Gantikan butiran saya",
		discarded: "Butiran daripada pautan dibuang.",
		saved: "Disimpan sebagai butiran anda pada peranti ini",
	},
} satisfies Record<Path, unknown>;

/** RM5,000 a month, with an insurance (1) and a house loan (2): not what's saved. */
const LINK_332 = "gross=5000&age=30&pay=insurance:250&loan=house:1850";
/** Saved: a life policy (1), answered as life insurance. */
const SAVED_ANSWER_332 = {
	line: 1,
	kind: "insurance",
	countsAs: "lifeInsurance",
};

async function seedTax(page: Page, record: Record<string, unknown>) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("tax-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("tax-seeded", "1");
			}
		},
		[TAX_KEY, JSON.stringify({ version: 1, years: {}, ...record })],
	);
}

for (const path of PATHS)
	test(`${path}: a link's salary and commitments show with the band; an answer to its line stays in the tab, gone on Discard, kept under the saved id on Replace (#332)`, async ({
		page,
	}) => {
		const W = LINK_WORDS[path];
		const offsite = forbidOffsite(page);
		await fixClock(page);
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
		await seedTax(page, { lines: [SAVED_ANSWER_332] });
		const band = page.getByRole("region", { name: W.band });
		const countsAs = (id: number) =>
			lineRow(page, id).getByRole("button", { name: new RegExp(W.countsAs) });
		const checked = (id: number) =>
			page.locator(`[data-list="checked"] [data-line="${id}"]`);
		/** Answers the link's insurance (1) as medical insurance. */
		const answerLinkLine = async () => {
			await expect(band).toBeVisible();
			await expect(checked(1)).toHaveCount(0);
			await countsAs(1).click();
			await page.getByRole("option", { name: W.medical }).click();
			await expect(checked(1)).toHaveCount(1);
			await expect(countsAs(1)).toContainText(W.medical);
		};

		await page.goto(`${path}#${LINK_332}`);
		await expect(page).toHaveURL(new RegExp(`${path}$`));
		// The link's salary, not the saved RM6,000: the saved one's PCB is RM2,490 for the year.
		await expect(page.locator('[data-figure="pcb-year"]')).not.toHaveAttribute(
			"data-sen",
			"249000",
		);
		await answerLinkLine();
		// Only in the tab: the device keeps the saved answer alone.
		expect((await stored(page)).lines).toEqual([SAVED_ANSWER_332]);
		await band.getByRole("button", { name: W.discard }).click();
		await expect(page.getByText(W.discarded)).toBeVisible();
		// The saved line with its own answer, and the saved salary.
		await expect(checked(1)).toContainText("Life policy");
		await expect(countsAs(1)).toContainText(W.life);
		await expect(page.locator('[data-figure="pcb-year"]')).toHaveAttribute(
			"data-sen",
			"249000",
		);
		expect((await stored(page)).lines).toEqual([SAVED_ANSWER_332]);

		// The same link again: the answer was dropped with it.
		await page.goto(`${path}#${LINK_332}`);
		await answerLinkLine();
		await band.getByRole("button", { name: W.replace }).click();
		await expect(page.getByText(W.saved)).toBeVisible();
		// Saved as lines 2 and 3 (1 was given), the answer under 2; the replaced line's is dropped.
		await expect
			.poll(async () => (await stored(page)).lines)
			.toEqual([
				{ line: 2, kind: "insurance", countsAs: "educationMedicalInsurance" },
			]);
		const pcb = await page
			.locator('[data-figure="pcb-year"]')
			.getAttribute("data-sen");
		await page.reload();
		await expect(band).toHaveCount(0);
		await expect(checked(2)).toHaveCount(1);
		await expect(countsAs(2)).toContainText(W.medical);
		await expect(page.locator('[data-figure="pcb-year"]')).toHaveAttribute(
			"data-sen",
			pcb ?? "",
		);
		expect(offsite).toEqual([]);
	});

for (const path of PATHS)
	test(`${path}: a link's year opens the Financial year on it, never saved; Discard goes back to the default (#332, CR332-2)`, async ({
		page,
	}) => {
		const W = LINK_WORDS[path];
		const offsite = forbidOffsite(page);
		await fixClock(page);
		const band = page.getByRole("region", { name: W.band });
		await page.goto(`${path}#gross=6000&age=30&year=2025&pay=insurance:250`);
		await expect(band).toBeVisible();
		await expect(page.getByRole("radio", { name: "2025" })).toBeChecked();
		// The answers here stay with the link (PM332-2), and the rules line names it (PM332-1).
		await expect(
			page.locator('[data-note="commitments-from-link"]'),
		).toBeVisible();
		await expect(page.locator('[data-note="rules"]')).toContainText("2025");
		await band.getByRole("button", { name: W.discard }).click();
		await expect(page.getByText(W.discarded)).toBeVisible();
		await expect(page.getByRole("radio", { name: "2026" })).toBeChecked();
		await expect(
			page.locator('[data-note="commitments-from-link"]'),
		).toHaveCount(0);
		expect(offsite).toEqual([]);
	});

// --- Other reliefs, kinds and year changes (#328) ---------------------------------------------

/** The words the #328 tests read, from copy §7, §8 and §9. */
const OTHER = {
	"/tax-relief": {
		other: "Other reliefs",
		medical: "Medical treatment",
		kind: "What kind?",
		dental: "Dental check-ups and treatment, up to RM 1,000",
		subLimit: "Within it, dental up to RM 1,000",
		subReached: "Dental: its RM 1,000.00 limit reached",
		disabledSelf: "You're a registered disabled person (OKU)",
		yes: "Yes, I'm registered",
		disabledInPcb: "PCB here counts the disabled person's relief",
		tourism: "Tourist attractions and cultural events",
		notThisYear: "Not a relief in 2025",
	},
	"/ms/tax-relief": {
		other: "Pelepasan lain",
		medical: "Rawatan perubatan",
		kind: "Jenis apa?",
		dental: "Pemeriksaan dan rawatan pergigian, sehingga RM 1,000",
		subLimit: "Dalam had itu, pergigian sehingga RM 1,000",
		subReached: "Pergigian: had RM 1,000.00 dicapai",
		disabledSelf: "Anda orang kurang upaya (OKU) berdaftar",
		yes: "Ya, saya berdaftar",
		disabledInPcb: "PCB di sini mengambil kira pelepasan orang kurang upaya",
		tourism: "Tarikan pelancongan dan acara kebudayaan",
		notThisYear: "Bukan pelepasan bagi tahun 2025",
	},
} satisfies Record<Path, unknown>;

/** Saved entries by year, on the first load only. */
async function seedYears(page: Page, years: Record<string, object[]>) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("years-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("years-seeded", "1");
			}
		},
		[
			TAX_KEY,
			JSON.stringify({
				version: 1,
				years: Object.fromEntries(
					Object.entries(years).map(([y, entries]) => [y, { entries }]),
				),
			}),
		],
	);
}

/** A 2025 list with tourism (2026 only), and 2026's with kinds, a yes and a sub-limit reached. */
const YEAR_CHANGE = {
	2025: [{ id: 1, relief: "tourismAdmission", amount: 99_999_999, name: "" }],
	2026: [
		{
			id: 1,
			relief: "medical",
			amount: 99_999_999,
			name: "Rawatan pergigian keluarga di klinik",
			kind: "dental",
		},
		{
			id: 2,
			relief: "educationSelf",
			amount: 300_000,
			name: "",
			kind: "upskilling",
		},
		{ id: 3, relief: "disabledSelf", amount: 700_000, name: "" },
		{ id: 4, relief: "alimony", amount: 500_000, name: "" },
	],
};

for (const path of PATHS)
	test(`${path}: a kind by keyboard, its sub-limit reached in Limits used; a yes under Other reliefs, in PCB; kept on reload (#328)`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		const P = PAID[path];
		const O = OTHER[path];
		await fixClock(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await seedSalary(page);
		await page.goto(path);
		const dialog = page.getByRole("dialog");
		const limits = page.getByRole("region", { name: P.limits });
		const add = page.getByRole("button", { name: P.add });

		await add.focus();
		await page.keyboard.press("Enter");
		await dialog.getByRole("button", { name: O.medical, exact: true }).focus();
		await page.keyboard.press("Enter");
		// The kind is asked first: focus is on its first choice.
		const kinds = dialog.getByRole("radiogroup", { name: O.kind });
		await expect(kinds.getByRole("radio").first()).toBeFocused();
		await choose(page, O.kind, O.dental);
		await expect(dialog).toContainText(O.subLimit);
		await dialog.getByRole("textbox", { name: P.amount(2026) }).fill("1500");
		await page.keyboard.press("Enter");
		await expect(dialog).toHaveCount(0);
		await expect(limits.locator('[data-limit="medical"]')).toContainText(
			O.subReached,
		);
		await expect(
			limits.locator('[data-limit="medical"] [data-figure="limit-used"]'),
		).toHaveAttribute("data-sen", "100000");

		// Other reliefs: a registered disabled person, a yes.
		await add.click();
		await dialog.getByRole("button", { name: O.other }).click();
		await dialog
			.getByRole("button", { name: O.disabledSelf, exact: true })
			.click();
		await dialog.getByRole("button", { name: O.yes }).click();
		await expect(dialog).toHaveCount(0);
		await expect(resultCard(page, path)).toContainText(O.disabledInPcb);
		await expect(
			limits.locator('[data-limit="disabledSelf"] [data-figure="limit-used"]'),
		).toHaveAttribute("data-sen", "700000");

		await page.reload();
		await expect
			.poll(async () => (await stored(page))?.years["2026"].entries)
			.toEqual([
				{ id: 1, relief: "medical", amount: 150_000, name: "", kind: "dental" },
				{ id: 2, relief: "disabledSelf", amount: 700_000, name: "" },
			]);
		await expect(limits.locator('[data-limit="medical"]')).toContainText(
			O.subReached,
		);
		expect(offsite).toEqual([]);
	});

for (const path of PATHS)
	test(`${path}: Other reliefs by keyboard, Back to it focused; an entry not a relief in 2025 says so, counts nothing, and can be removed (#328)`, async ({
		page,
	}) => {
		const P = PAID[path];
		const O = OTHER[path];
		await fixClock(page);
		await seedSalary(page);
		await seedYears(page, { 2025: YEAR_CHANGE[2025] });
		// Every element that takes focus, in order (qc-checklist: focus moves checked at every step).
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
		await page.goto(path);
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
		// The button pressed is gone: the sheet takes focus, as on opening, never Close (CR328-5).
		await expect(dialog).toBeFocused();
		await expect.poll(moves).toEqual(["dialog"]);
		await dialog.getByRole("button", { name: P.back }).click();
		await expect(other).toBeFocused();
		await page.keyboard.press("Escape");
		await expect(add).toBeFocused();

		await pick(page, "2025", "radio");
		const list = page.getByRole("region", { name: P.heading(2025) });
		await expect(list).toContainText(O.notThisYear);
		await expect(
			page.getByRole("region", { name: P.limits }).locator("[data-limit]"),
		).toHaveCount(0);
		// Tourism isn't offered in 2025.
		await page.getByRole("button", { name: P.add }).click();
		await dialog.getByRole("button", { name: O.other }).click();
		await expect(dialog.getByRole("button", { name: O.tourism })).toHaveCount(
			0,
		);
		await page.keyboard.press("Escape");
		await page.getByRole("button", { name: P.edit(O.tourism) }).click();
		await expect(dialog).toContainText(O.notThisYear);
		await dialog.getByRole("button", { name: P.remove }).click();
		await dialog
			.getByRole("group")
			.getByRole("button", { name: P.yes, exact: true })
			.click();
		await expect(dialog).toHaveCount(0);
		expect(await paidRows(page, P.heading(2025))).toEqual([]);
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
			await fixClock(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedSalary(page);
			await seedYears(page, YEAR_CHANGE);
			await page.goto(path);
			await page.getByRole("region", { name: P.limits }).waitFor();
			await page.addScriptTag({ content: AXE });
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

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: Other reliefs, a kind's form, sub-limits, a yes and Not a relief stay in view, in both languages (#328)`, async ({
		page,
	}) => {
		await fixClock(page);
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
		await fixClock(page);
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
			page.locator('[data-list="checked"] [data-line="1"]'),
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
			page.locator('[data-list="checked"] [data-line="1"]'),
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
		const saved = await stored(page);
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
			page.locator('[data-list="checked"] [data-line="1"]'),
		).toHaveCount(0);
		expect(await stored(page)).toEqual(saved);
		await band.getByRole("button", { name: K.discard }).focus();
		await page.keyboard.press("Enter");
		await expect(page.getByText(K.discarded)).toBeVisible();
		await expect(band).toHaveCount(0);
		await expect(
			page.locator('[data-list="checked"] [data-line="1"]'),
		).toHaveCount(1);
		await refundIs("0");
		expect(offsite).toEqual([]);
	});

const OWN_WORDS = {
	"/tax-relief": {
		heading: "From What you own",
		ownChild: "For your own child?",
		yes: "Yes",
		setAside:
			"Kept, but not counted: What you own's figure counts for this relief.",
		source: "From What you own: SSPN, RM 2,500.00",
	},
	"/ms/tax-relief": {
		heading: "Daripada Harta anda",
		ownChild: "Untuk anak anda sendiri?",
		yes: "Ya",
		setAside:
			"Disimpan, tetapi tidak dikira: angka dalam Harta anda dikira bagi pelepasan ini.",
		source: "Daripada Harta anda: SSPN, RM 2,500.00",
	},
} satisfies Record<Path, unknown>;

for (const path of PATHS)
	test(`${path}: From What you own: SSPN's own-child question by keyboard, its figure counted in place of a typed entry, kept on reload, gone for 2025 (#439)`, async ({
		page,
	}) => {
		const W = OWN_WORDS[path];
		await fixClock(page);
		await seedSalary(page);
		await seedTax(page, {
			years: {
				2026: {
					entries: [{ id: 1, relief: "sspn", amount: 400_000, name: "Typed" }],
				},
			},
		});
		await page.addInitScript(
			([key, value]) => {
				if (!sessionStorage.getItem("own-seeded")) {
					localStorage.setItem(key, value);
					sessionStorage.setItem("own-seeded", "1");
				}
			},
			[
				WHAT_YOU_OWN_KEY,
				JSON.stringify({
					version: 5,
					items: [
						{
							id: 1,
							kind: "sspn",
							name: "",
							asAt: "2026-12",
							value: 1_200_000,
							paidThisYear: { year: 2026, amount: 300_000 },
							takenOutThisYear: { year: 2026, amount: 50_000 },
						},
					],
				}),
			],
		);
		await page.goto(path);
		const block = page.getByRole("region", { name: W.heading });
		await expect(block).toBeVisible();
		const entry = page.locator('li[data-relief="sspn"]');
		await expect(entry).not.toContainText(W.setAside);
		const before = Number(await refund(page));
		const yes = block
			.getByRole("radiogroup", { name: W.ownChild })
			.getByRole("radio", { name: W.yes, exact: true });
		await yes.focus();
		await page.keyboard.press("Space");
		await expect(yes).toBeChecked();
		await expect(entry).toContainText(W.setAside);
		// RM4,000 typed set aside, RM2,500 from What you own counted: a smaller refund.
		await expect
			.poll(async () => Number(await refund(page)))
			.toBeLessThan(before);
		const limits = norm330(
			(await page.locator('[data-limit="sspn"]').innerText()).replaceAll(
				"\u00a0",
				" ",
			),
		);
		expect(limits).toContain(W.source);
		const after = await refund(page);
		await page.reload();
		await expect(yes).toBeChecked();
		expect(await refund(page)).toBe(after);
		expect((await stored(page)).sspnOwnChild).toBe("yes");
		await pick(page, "2025", "radio");
		await expect(block).toHaveCount(0);
	});

test("two tabs: what each adds is kept, and shows in the other (#351)", async ({
	context,
}) => {
	const P = PAID["/tax-relief"];
	const [a, b] = [await context.newPage(), await context.newPage()];
	for (const page of [a, b]) {
		await fixClock(page);
		await page.goto("/tax-relief");
		await page.getByRole("heading", { level: 1 }).waitFor();
	}
	const add = async (page: Page, relief: RegExp, amount: string) => {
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
