// Tax relief in a real browser (#326), for what only one can check: contrast and names in light and
// dark (axe), nothing sideways or clipped at 320px and 375px with 200% text, each number whole on its
// line, and where focus goes in the sheet. Then the whole page in one go by keyboard, in both
// languages (#335), and two tabs at once (#351).
//
// What the page says, works out and saves is checked in src/tax: a figure, an answer or a link's
// details belongs in the screen tests there (docs/testing.md). Elsewhere: the two columns
// (two-column-pages.spec.ts) and the Tools menu's cards (SiteHeader.test.tsx).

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

const PATHS = ["/tax-relief", "/ms/tax-relief"] as const;
type Path = (typeof PATHS)[number];

/** The words each test reads, from docs/research/tax-relief-copy.md. */
const WORDS = {
	"/tax-relief": {
		result: "Possible refund when you file",
		year: "Financial year",
		open: "See what's included",
	},
	"/ms/tax-relief": {
		result: "Anggaran bayaran balik semasa mengisi borang cukai",
		year: "Tahun",
		open: "Lihat apa yang termasuk",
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
		voluntaryEpf: "Voluntary EPF",
		amount: (year: number) => `Paid in ${year}`,
		save: "Save",
		remove: "Remove this entry",
		yes: "Remove",
		back: "Back to the reliefs",
		edit: (name: string) => `Edit ${name}`,
		limits: "Limits used",
	},
	"/ms/tax-relief": {
		add: "Tambah pelepasan",
		heading: (year: number) => `Dibayar pada tahun ${year}`,
		sports: "Sukan",
		voluntaryEpf: "Caruman sukarela KWSP",
		amount: (year: number) => `Dibayar pada tahun ${year}`,
		save: "Simpan",
		remove: "Buang catatan ini",
		yes: "Buang",
		back: "Kembali ke senarai pelepasan",
		edit: (name: string) => `Edit ${name}`,
		limits: "Had yang digunakan",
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
		tp1: "Did you give your employer Form TP1 for these?",
		yes: "Yes",
		tp1Yes:
			"Your reliefs are already in your monthly PCB through Form TP1, so a refund here comes only from donations and from zakat paid outside payroll.",
		zakat: "How is your zakat paid?",
		working: "How this is worked out",
	},
	"/ms/tax-relief": {
		donations: "Derma",
		approved:
			"Kepada badan yang diluluskan LHDN (sehingga 10% daripada gaji setahun)",
		tp1: "Adakah anda menyerahkan Borang TP1 kepada majikan untuk pelepasan ini?",
		yes: "Ya",
		tp1Yes:
			"Pelepasan anda sudah diambil kira dalam PCB bulanan melalui Borang TP1, jadi bayaran balik di sini hanya datang daripada derma dan zakat yang dibayar di luar potongan gaji.",
		zakat: "Bagaimana zakat anda dibayar?",
		working: "Cara ia dikira",
	},
} satisfies Record<Path, unknown>;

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

/** Long names and the largest amounts. */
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

/** "From What you own" (#439) with its longest rows: SSPN, less what was taken out, and PRS. */
async function seedOwn(page: Page) {
	const asAt = "2026-12";
	await page.addInitScript(
		([key, value]) => localStorage.setItem(key, value),
		[
			WHAT_YOU_OWN_KEY,
			JSON.stringify({
				version: 5,
				items: [
					{
						id: 1,
						kind: "sspn",
						name: "",
						asAt,
						value: 99_999_999,
						paidThisYear: { year: 2026, amount: 99_999_999 },
						takenOutThisYear: { year: 2026, amount: 11_111_111 },
					},
					{
						id: 2,
						kind: "prs",
						name: "",
						asAt,
						value: 99_999_999,
						paidThisYear: { year: 2026, amount: 99_999_999 },
					},
				],
			}),
		],
	);
}

const LINES_WORDS = {
	"/tax-relief": {
		heading: "From Commitments",
		countsAs: "Counts as",
		life: "Life insurance or family takaful",
		change: "Change the figure for 2026",
		save: "Save",
	},
	"/ms/tax-relief": {
		heading: "Daripada Komitmen",
		countsAs: "Dikira sebagai",
		life: "Insurans hayat atau takaful keluarga",
		change: "Tukar angka bagi tahun 2026",
		save: "Simpan",
	},
} satisfies Record<Path, unknown>;

const lineRow = (page: Page, id: number) => page.locator(`[data-line="${id}"]`);

for (const path of PATHS)
	test(`${path}: no axe violations in light and dark with Commitments lines, What you own's figures, a Counts as list open and a figure being changed (#330)`, async ({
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
			await seedOwn(page);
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
			await expect(page.locator("[data-own]")).toHaveCount(2);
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
	test(`at ${width}px with 200% text: Commitments lines, their Counts as, a changed figure and What you own's figures stay in view, in both languages (#330)`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 10_000_000);
		await seedCommitments(page, LONG_LINES);
		await seedOwn(page);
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
		price: "Price in the sale and purchase agreement",
	},
	"/ms/tax-relief": {
		heading: "Daripada Komitmen",
		countsAs: "Dikira sebagai",
		price: "Harga dalam perjanjian jual beli",
	},
} satisfies Record<Path, unknown>;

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
		discard: "Discard",
		discarded: "Link details discarded.",
	},
	"/ms/tax-relief": {
		band: "Butiran ini daripada pautan",
		discard: "Buang",
		discarded: "Butiran daripada pautan dibuang.",
	},
} satisfies Record<Path, unknown>;

// --- Other reliefs, kinds and year changes (#328) ---------------------------------------------

/** The words the #328 tests read, from copy §7, §8 and §9. */
const OTHER = {
	"/tax-relief": {
		other: "Other reliefs",
		tourism: "Tourist attractions and cultural events",
		notThisYear: "Not a relief in 2025",
	},
	"/ms/tax-relief": {
		other: "Pelepasan lain",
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

test("the sheet by keyboard: Other reliefs, Back to its button and Escape to Add, with focus never passing through anything else (#328)", async ({
	page,
}) => {
	const P = PAID["/tax-relief"];
	const O = OTHER["/tax-relief"];
	await fixClock(page);
	await seedSalary(page);
	// Every element that takes focus, in order.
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
	await page.goto("/tax-relief");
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
	// The button pressed is gone: the sheet takes focus, as on opening, never Close.
	await expect(dialog).toBeFocused();
	await expect.poll(moves).toEqual(["dialog"]);
	await dialog.getByRole("button", { name: P.back }).click();
	await expect(other).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(add).toBeFocused();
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
		// As a person switches tabs: Chromium slows a tab in the background to seconds a step.
		await page.bringToFront();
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
