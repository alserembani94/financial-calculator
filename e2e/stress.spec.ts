// The stress test (spec #13 §11): the breakdown rendered for every salary, width, theme and text
// size, with every amount checked for overflow, splitting and clipping, and its figures checked
// against the calculator. RM 1,700 stands in for §11's RM 1,000, which the screen rejects (§2;
// the owner's decision of 2026-12-06). RM 1,000 stays in the calculator's own tests.
//
// One test per width, theme and text size, so a failure costs one part. Each writes its results
// to test-results/stress/<part>.json, one line per case, for reading failures as data.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Breakdown, Details, MaritalStatus } from "../src/breakdown";
import { formatRinggit } from "../src/design-system/lib/money";
import { type MeasuredAmount, measureAmounts, readFigures } from "./amounts";
import { loadCalculator } from "./calculator";
import { expect, test } from "./fixtures";
import {
	type MapCase,
	type MapMeasure,
	mapRecord,
	measureMap,
	rm,
	savedRecord,
} from "./map";
import {
	clippedIn,
	runsPast,
	SALARY_KEY,
	setTextSize,
	sideways,
	THEME_KEY,
	type Theme,
	WHAT_YOU_OWN_KEY,
} from "./page";
import { chartTextProblems, seedSimulator } from "./simulator";
import { seedTaxRelief, TAX_OPEN } from "./tax";
import { MAP_LABELS, salaryLabels, siteWords } from "./words";

const fmt = (sen: number) => formatRinggit(sen).replace(/\s/g, " ");

const WIDTHS = [320, 375, 600, 840, 1160] as const;
const THEMES: Theme[] = ["light", "dark"];
const TEXT_SIZES = [100, 200] as const;

/** RM 1,700, every round thousand from RM 2,000 to RM 100,000, RM 6,000.01 and RM 20,000.01. */
const SALARIES = [
	rm(1700),
	...Array.from({ length: 99 }, (_, i) => rm((i + 2) * 1000)),
	rm(6000.01),
	rm(20000.01),
];

interface Case {
	id: string;
	details: Details;
}

const single = (salary: number, age = 30): Case => ({
	id: `${fmt(salary)} age ${age}`,
	details: { salary, age, status: "single", children: 0 },
});

/**
 * §11's cases: age 30 for every salary; ages 17, 60 and 75 at three salaries; married with 20
 * children. Plus one where zakat is above the year's tax, so the warning and the "Not refunded"
 * row render (§11's Zakat criteria; product's PM4-3).
 */
const CASES: Case[] = [
	...SALARIES.map((salary) => single(salary)),
	...[17, 60, 75].flatMap((age) =>
		[rm(1700), rm(6000), rm(100000)].map((salary) => single(salary, age)),
	),
	{
		id: "RM 100,000.00 married, 20 children",
		details: {
			salary: rm(100000),
			age: 30,
			status: "married-spouse-not-working" satisfies MaritalStatus,
			children: 20,
		},
	},
	{ ...single(rm(3900), 60), id: "RM 3,900.00 age 60, zakat above tax" },
];

/** The case whose zakat must be above tax; checked against the calculator before the run. */
const ZAKAT_ABOVE_TAX = CASES[CASES.length - 1];

/**
 * §8's accepted overflow, and only that: the RM 100,000.00 rows at 320px and 375px with 200%
 * text. (§8 also accepts the Wordmark and "LINDUNG" running a few px over at 320px, 200%; since
 * #24 neither does.) The page never scrolls sideways.
 */
function overflowAllowed(
	width: number,
	textSize: number,
	amount: MeasuredAmount,
) {
	return (
		(width === 320 || width === 375) &&
		textSize === 200 &&
		amount.inRow &&
		amount.text === "RM 100,000.00"
	);
}

/**
 * "RM" amounts in wording that the screen writes without sen, so they aren't measured as amounts.
 * §2's wife-deduction help says "RM 5,000" (the owner may want it as "RM 5,000.00", §4.6).
 */
const WORDING_AMOUNTS = new Set(["RM 5,000"]);

/** Every figure the calculator gives for a case, for checking that nothing else is shown. */
function knownAmounts(
	b: Breakdown,
	facts: {
		minimumWage: number;
		epfRoundsUpAbove: number;
		socsoCeiling: number;
		eisCeiling: number;
	},
) {
	const z = b.zakat;
	return new Set(
		[
			b.grossSalary,
			b.epf.employee,
			b.epf.employer,
			b.socso.employee,
			b.socso.employer,
			b.socso.skbbk,
			b.eis.employee,
			b.eis.employer,
			b.pcb.amount,
			b.totalDeductions,
			b.takeHome,
			b.intoEpf,
			b.employerCost,
			100, // "EPF may differ from your payslip by up to RM 1.00"
			0,
			facts.minimumWage,
			facts.epfRoundsUpAbove,
			facts.socsoCeiling,
			facts.eisCeiling,
			...(z
				? [
						z.monthly,
						z.annual,
						z.leftAfterZakat,
						z.rebate,
						z.notRefunded,
						z.counted,
						z.nisab,
					]
				: []),
		].map(fmt),
	);
}

/** The labelled figures the screen must show for a case. */
function expectedFigures(b: Breakdown) {
	const z = b.zakat;
	const rows: Record<string, string> = {
		"Gross salary": fmt(b.grossSalary),
		"Employees Provident Fund (EPF)": fmt(b.epf.employee),
		"Social Security (SOCSO)": fmt(b.socso.employee),
		"Employment Insurance (EIS)": fmt(b.eis.employee),
		"Income tax (PCB)": fmt(b.pcb.amount),
		"Total deductions": fmt(b.totalDeductions),
		// The open card's own take-home line, from 1160px.
		"Take-home a month": fmt(b.takeHome),
	};
	if (z) {
		if (z.reasons.includes("below-nisab")) rows["Zakat a month"] = fmt(0);
		else {
			rows["Zakat a month"] = fmt(z.monthly);
			rows["Left after paying zakat, a month"] = fmt(z.leftAfterZakat);
			rows["Zakat for the year"] = fmt(z.annual);
			rows["Claimable as a tax rebate, for the year"] = fmt(z.rebate);
			if (z.notRefunded > 0)
				rows["Not refunded, for the year"] = fmt(z.notRefunded);
		}
	}
	return {
		takeHome: fmt(b.takeHome),
		// Checked whole, so a known figure in the wrong place fails (QA4-3).
		sentences: [
			`${fmt(b.intoEpf)} a month goes into your EPF account: ${fmt(b.epf.employee)} from you and ${fmt(b.epf.employer)} from your employer.`,
			`Your employer's total cost: ${fmt(b.employerCost)} a month.`,
		],
		rows,
		table: {
			EPF: [fmt(b.epf.employee), fmt(b.epf.employer)],
			SOCSO: [fmt(b.socso.employee), fmt(b.socso.employer)],
			EIS: [fmt(b.eis.employee), fmt(b.eis.employer)],
		} as Record<string, [string, string]>,
		legend: {
			"Take-home": fmt(b.takeHome),
			EPF: fmt(b.epf.employee),
			SOCSO: fmt(b.socso.employee),
			EIS: fmt(b.eis.employee),
			PCB: fmt(b.pcb.amount),
		} as Record<string, string>,
	};
}

for (const width of WIDTHS)
	for (const theme of THEMES)
		for (const textSize of TEXT_SIZES) {
			const part = `${width}px ${theme} ${textSize}%`;
			test(`stress: ${part}`, async ({ page }, testInfo) => {
				// A part renders over a hundred cases; a stalled one shows within this.
				test.setTimeout(10 * 60_000);
				const calculator = await loadCalculator();
				const options = { ...calculator.DEFAULT_OPTIONS, zakat: true };
				const facts = calculator.yearFacts(options.year);
				await page.setViewportSize({ width, height: 900 });
				await setTextSize(page, textSize);
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await page.goto("/salary");

				const above = calculator.breakdown(
					ZAKAT_ABOVE_TAX.details,
					options,
				).zakat;
				expect(above?.notRefunded, ZAKAT_ABOVE_TAX.id).toBeGreaterThan(0);

				const results: Array<{
					case: string;
					problems: string[];
					/** Overflow §8 accepts, recorded so it can be read (PM4-2). */
					exempted: string[];
				}> = [];
				// The empty state first (#36): the explanation and sources, before anything is saved.
				await expect(
					page.getByRole("region", { name: "Sources" }),
				).toBeVisible();
				await page.evaluate(() => document.fonts.ready);
				const empty = await page.evaluate(measureAmounts);
				// Each part of the empty card stays inside it (spec #13 §11; the sketch did not, #36).
				const pastEmptyCard = await page
					.getByRole("heading", { name: "See where your salary goes" })
					.evaluate((heading) => {
						const card = heading.parentElement as HTMLElement;
						const box = card.getBoundingClientRect();
						return [...card.children].flatMap((child) => {
							const r = child.getBoundingClientRect();
							const past = Math.max(box.left - r.left, r.right - box.right);
							return past > 0.5
								? [`${child.tagName.toLowerCase()} by ${Math.round(past)}px`]
								: [];
						});
					});
				results.push({
					case: "empty state",
					problems: [
						...(empty.sideways > 0
							? [`page scrolls sideways by ${empty.sideways}px`]
							: []),
						...pastEmptyCard.map((part) => `runs past the empty card: ${part}`),
					],
					exempted: [],
				});

				for (const c of CASES) {
					const b = calculator.breakdown(c.details, options);
					const expected = expectedFigures(b);
					await page.evaluate(
						([key, value]) => localStorage.setItem(key, value),
						[
							SALARY_KEY,
							savedRecord({
								...c.details,
								skbbk: options.skbbk,
								zakat: options.zakat,
								wifeDeduction: options.wifeDeduction,
							}),
						],
					);
					await page.reload();
					await expect(
						page.locator('[data-slot="result-amount"] .sr-only'),
					).toHaveText(expected.takeHome.replace(" ", "\u00a0"));
					// Measure the page in its own fonts, which are what the amounts are sized for. The page
					// in a wide fallback font is checked in a11y.spec.ts (#24).
					await page.evaluate(() => document.fonts.ready);

					const problems: string[] = [];
					const measure = await page.evaluate(measureAmounts);
					const known = knownAmounts(b, facts);
					const exempted: string[] = [];
					if (measure.sideways > 0)
						problems.push(`page scrolls sideways by ${measure.sideways}px`);
					for (const box of measure.boxesPast)
						problems.push(`runs past its card: ${box}`);
					for (const t of measure.unparsed)
						if (!WORDING_AMOUNTS.has(t))
							problems.push(`an "RM" the test can't read as an amount: ${t}`);
					for (const a of measure.amounts) {
						const at = `${a.text} (${a.where})`;
						if (a.lines > 1)
							problems.push(`split over ${a.lines} lines: ${at}`);
						if (a.clippedBy) problems.push(`clipped by ${a.clippedBy}: ${at}`);
						if (a.pastCard > 0.5 || a.pastViewport > 0.5) {
							const past = `past its card by ${a.pastCard}px, the viewport by ${a.pastViewport}px: ${at}`;
							if (overflowAllowed(width, textSize, a)) exempted.push(past);
							else problems.push(past);
						}
						if (!known.has(a.text))
							problems.push(`not a figure the calculator gives: ${at}`);
					}

					const shown = await page.evaluate(readFigures);
					if (shown.takeHome !== expected.takeHome)
						problems.push(
							`take-home ${shown.takeHome}, expected ${expected.takeHome}`,
						);
					for (const [title, amount] of Object.entries(shown.rows)) {
						const want = expected.rows[title];
						if (want === undefined) problems.push(`unexpected row "${title}"`);
						else if (amount !== want)
							problems.push(`row "${title}" ${amount}, expected ${want}`);
					}
					for (const title of Object.keys(expected.rows))
						if (title !== "Take-home a month" && !(title in shown.rows))
							problems.push(`row "${title}" missing`);
					for (const [label, pair] of Object.entries(expected.table))
						if (shown.table[label]?.join(" | ") !== pair.join(" | "))
							problems.push(
								`table ${label} ${shown.table[label]?.join(" | ")}, expected ${pair.join(" | ")}`,
							);
					if (shown.sentences.join(" | ") !== expected.sentences.join(" | "))
						problems.push(
							`sentences "${shown.sentences.join(" | ")}", expected "${expected.sentences.join(" | ")}"`,
						);
					for (const [label, amount] of Object.entries(expected.legend))
						if (shown.legend[label] !== amount)
							problems.push(
								`legend ${label} ${shown.legend[label]}, expected ${amount}`,
							);

					results.push({ case: c.id, problems, exempted });
				}

				const dir = join(testInfo.project.outputDir, "stress");
				mkdirSync(dir, { recursive: true });
				writeFileSync(
					join(dir, `${part.replace(/%/g, "").replace(/ /g, "-")}.json`),
					`${results.map((r) => JSON.stringify(r)).join("\n")}\n`,
				);
				const failed = results.filter((r) => r.problems.length > 0);
				expect(
					failed,
					`${failed.length} of ${results.length} cases have problems`,
				).toEqual([]);
			});
		}

// The Malay Salary page (#110, spec #105): Malay words run longer, and the stress parts above
// read English. At 320px and 375px with 200% text, light theme (the themes change colours, not
// sizes): the first visit, then the breakdown for the cases with the most lines (the ages' notes,
// 20 children, zakat above tax) and the largest figures. Nothing runs past its card, no amount
// splits, and the page never scrolls sideways (PM110-1).
const MALAY_CASES = [
	single(rm(1700)),
	single(rm(100000)),
	...[17, 60, 75].map((age) => single(rm(6000), age)),
	...CASES.slice(-2),
];

for (const width of [320, 375] as const)
	test(`stress, Malay: ${width}px 200%`, async ({ page }) => {
		test.setTimeout(3 * 60_000);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await page.goto("/ms/salary");
		await expect(page.getByRole("region", { name: "Sumber" })).toBeVisible();
		await page.evaluate(() => document.fonts.ready);
		const problems: string[] = [];
		const check = async (at: string) => {
			const measure = await page.evaluate(measureAmounts);
			if (measure.sideways > 0)
				problems.push(`${at}: page scrolls sideways by ${measure.sideways}px`);
			for (const box of measure.boxesPast)
				problems.push(`${at}: runs past its card: ${box}`);
			for (const a of measure.amounts) {
				const amount = `${at}: ${a.text} (${a.where})`;
				if (a.lines > 1)
					problems.push(`split over ${a.lines} lines: ${amount}`);
				if (a.clippedBy) problems.push(`clipped by ${a.clippedBy}: ${amount}`);
				if (
					(a.pastCard > 0.5 || a.pastViewport > 0.5) &&
					!overflowAllowed(width, 200, a)
				)
					problems.push(`past its card or the viewport: ${amount}`);
			}
		};
		await check("first visit");
		for (const c of MALAY_CASES) {
			await page.evaluate(
				([key, value]) => localStorage.setItem(key, value),
				[SALARY_KEY, savedRecord({ ...c.details, zakat: true })],
			);
			await page.reload();
			await expect(
				page.locator('[data-slot="result-amount"] .sr-only'),
			).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			await check(c.id);
		}
		expect(problems).toEqual([]);
	});

// Salary's own fields (#104): its largest salary, RM 100,000.00, and a two-digit age, typed in
// and left, at 314, 320 and 375px with 200% text, in English and Malay. Each field shows its whole
// value: the parts above measure the breakdown's amounts, not the fields, and there's no allowance
// here, as Salary's maximum fits from 311px.
for (const path of ["/salary", "/ms/salary"] as const)
	for (const width of [314, 320, 375] as const)
		test(`stress ${path} fields: ${width}px 200%`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, 200);
			await page.goto(path);
			const words = salaryLabels(path);
			const salary = page.getByRole("textbox", { name: words.salary });
			const age = page.getByRole("textbox", { name: words.age });
			await salary.fill("100000");
			await age.fill("30");
			await page.keyboard.press("Tab");
			await expect(salary).toHaveValue(/^RM\s?100,000\.00$/);
			await expect(age).toHaveValue("30");
			await page.evaluate(() => document.fonts.ready);
			const clipped: string[] = [];
			for (const field of [salary, age]) {
				const m = await field.evaluate((input: HTMLInputElement) => ({
					value: input.value,
					scroll: input.scrollWidth,
					client: input.clientWidth,
				}));
				if (m.scroll > m.client)
					clipped.push(`"${m.value}" needs ${m.scroll}px, shows ${m.client}px`);
			}
			expect(clipped).toEqual([]);
		});

// Every Malay page in #110's scope, at phone widths with 200% text, never scrolls sideways:
// Salary's first visit and its breakdown, the not-found page, and the Menu drawer open over
// Salary (PM110-1).
for (const width of [320, 360, 375, 390, 414] as const)
	test(`no sideways scroll, Malay, 200% text: ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		const wide: string[] = [];
		for (const path of ["/ms/salary", "/ms/tiada-halaman"]) {
			await page.goto(path);
			await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			const by = await sideways(page);
			if (by > 0) wide.push(`${path} by ${by}px`);
		}
		// Salary again with details saved: the breakdown and its options.
		await page.evaluate(
			([key, value]) => localStorage.setItem(key, value),
			[SALARY_KEY, savedRecord()],
		);
		await page.goto("/ms/salary");
		await expect(
			page.locator('[data-slot="result-amount"] .sr-only'),
		).toBeVisible();
		const byBreakdown = await sideways(page);
		if (byBreakdown > 0) wide.push(`/ms/salary breakdown by ${byBreakdown}px`);
		await page
			.getByRole("banner")
			.getByRole("button", { name: siteWords("/ms").NAV.menu })
			.click();
		const drawer = page.getByRole("dialog", {
			name: siteWords("/ms").NAV.menu,
		});
		await expect(drawer).toBeVisible();
		const inDrawer = await drawer.evaluate(
			(d) => d.scrollWidth - d.clientWidth,
		);
		const by = await sideways(page);
		if (by > 0 || inDrawer > 0)
			wide.push(`drawer open: page by ${by}px, drawer by ${inDrawer}px`);
		expect(wide).toEqual([]);
	});

// The Malay education pages and About (#111): at 320px and 375px with 200% text, each page, and
// each education page with every offered year chosen, never scrolls sideways, and no table or
// card runs past the page. 314px too, as CI renders text 2-3px wider than this machine: About's
// list of what Petawang isn't once set the page's minimum at 317px (QA111-1).
const MALAY_READING = [
	"/ms/epf",
	"/ms/socso",
	"/ms/eis",
	"/ms/pcb",
	"/ms/about",
	// The Guides' Loans and credit pages, What is CCRIS? (#224) and How loan interest works
	// (#225): no year switch.
	"/ms/ccris",
	"/ms/interest",
	// How tax relief works (#334): no year switch.
	"/ms/reliefs",
	// Kinds of savings and investments (#308): no year switch.
	"/ms/savings-and-investments",
	// How to check a firm or scheme (#321): no year switch.
	"/ms/check-a-firm",
];

for (const width of [314, 320, 375] as const)
	test(`no sideways scroll, Malay education and About, 200% text: ${width}px`, async ({
		page,
	}) => {
		test.setTimeout(2 * 60_000);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		const wide: string[] = [];
		for (const path of MALAY_READING) {
			await page.goto(path);
			await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			const years = page
				.getByRole("radiogroup", { name: "Tahun" })
				.getByRole("radio");
			const count = [
				"/ms/about",
				"/ms/ccris",
				"/ms/interest",
				"/ms/reliefs",
				"/ms/savings-and-investments",
				"/ms/check-a-firm",
			].includes(path)
				? 0
				: await years.count();
			for (let i = 0; i <= count; i++) {
				if (i > 0) await years.nth(i - 1).check({ force: true });
				const at = i > 0 ? `${path} (year ${i})` : path;
				const by = await sideways(page);
				if (by > 0) wide.push(`${at} by ${by}px`);
				const past = await page.evaluate(() =>
					[...document.querySelectorAll("main table, main section, main ul")]
						.filter(
							(el) =>
								el.getBoundingClientRect().right >
								document.documentElement.clientWidth + 0.5,
						)
						.map((el) => el.tagName.toLowerCase()),
				);
				for (const tag of past) wide.push(`${at}: a ${tag} runs past the page`);
			}
		}
		expect(wide).toEqual([]);
	});

// The articles (#166, #167; spec #163, story 35): the list pages and the article, in English and
// Malay, light and dark, at 320px with 100% and 200% text, never scroll sideways, and nothing in
// them runs past the page: a wide table scrolls in its own box, which must itself fit (QA165-1),
// and the article's details, its contents and its related pages fit too. 314px too, as CI renders
// text a little wider than this machine.
const ARTICLE_PAGES = [
	"/articles",
	"/ms/articles",
	"/articles/belanjawan-2027",
	"/ms/articles/belanjawan-2027",
];

for (const width of [314, 320] as const)
	for (const theme of THEMES)
		test(`no sideways scroll, articles in English and Malay, 100% and 200% text, ${theme}: ${width}px`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			const wide: string[] = [];
			for (const textSize of TEXT_SIZES) {
				await setTextSize(page, textSize);
				for (const path of ARTICLE_PAGES) {
					await page.goto(path);
					// The app mounted: its footer is there, below the list or the article.
					await expect(page.locator("footer")).toBeVisible();
					await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
					await expect(page.locator("html")).toHaveAttribute(
						"data-theme",
						theme,
					);
					await page.evaluate(() => document.fonts.ready);
					const at = `${path} ${textSize}%`;
					const by = await sideways(page);
					if (by > 0) wide.push(`${at} by ${by}px`);
					const past = await page.evaluate(() =>
						[
							...document.querySelectorAll(
								"header, main h1, main h2, main p, main ul, main ol, main nav, main section, main [role=region]",
							),
						]
							.filter(
								(el) =>
									el.getBoundingClientRect().right >
									document.documentElement.clientWidth + 0.5,
							)
							.map((el) => el.tagName.toLowerCase()),
					);
					for (const tag of past)
						wide.push(`${at}: a ${tag} runs past the page`);
				}
			}
			expect(wide).toEqual([]);
		});

// Your map (#94, spec #85): every salary band and savings figure from none to the field's
// RM5,000,000 limit, at each width with 100% text and at 320px, 340px and 375px with 200% text. One
// theme: the themes change colours, not sizes, and a11y.spec.ts runs axe on /map in both. Every
// element and run of text must stay inside its card (the chart's tier labels included), no amount
// may split over two lines, the savings field must show its whole value (but for
// ACCEPTED_FIELD_CLIP below), and the page must never scroll sideways.

const MAP_SALARIES = [
	1700, 2000, 3000, 4000, 5000, 6000, 8000, 10000, 15000, 20000, 30000, 50000,
	75000, 100000,
];
/**
 * None, the prototype's RM45,000, RM250,000, a large figure and the field's limit.
 */
const MAP_SAVINGS = [0, 45000, 250_000, 1_000_000, 5_000_000];
const MAP_CASES: MapCase[] = [
	...MAP_SALARIES.flatMap((salary) =>
		MAP_SAVINGS.map((savings) => ({ salary, age: 30, savings })),
	),
	// 18 has the longest path and the largest figures; 54 to 59 the shortest and the 55 change.
	...[18, 54, 55, 57, 59].flatMap((age) =>
		[1700, 100000].flatMap((salary) =>
			[0, 5_000_000].map((savings) => ({ salary, age, savings })),
		),
	),
	// Syariah savings: their own dividends, working and source note (#90).
	{
		salary: 100000,
		age: 18,
		savings: 5_000_000,
		savingsType: "syariah" as const,
	},
	// The largest figure with six digits of ringgit, beside 1,000,000 above (#104).
	{ salary: 100000, age: 30, savings: 999_999.99 },
	// No savings yet, and 60 to 74 or 75 and over: the states that replace the measure.
	{ salary: 100000, age: 30 },
	{ salary: 100000, age: 62, savings: 5_000_000 },
	{ salary: 100000, age: 75 },
];
const mapCaseId = (c: MapCase) =>
	`RM${c.salary} age ${c.age} ${c.savings === undefined ? "no savings" : `savings RM${c.savings}`}${c.savingsType === "syariah" ? " Syariah" : ""}`;

/**
 * The one field clip the owner accepts as a known limit (#104; Atif, 2026-12-10). With 200% text,
 * savings from RM1,000,000 up clip in Your map's savings field at every width from 311px to 348px
 * (349px fits): "RM 1,000,000.00" is 270.6px, and the field's box is 247px inside its borders at
 * 314px, 252px at 320px and 268px at 340px. Allowed for the /map savings field only (the one field
 * `measureMap` measures), in that band with 200% text, from that figure up, and only where the
 * value is wider than the whole box with no padding at all, so a clip the padding causes fails
 * whatever these bounds say. (From 344px to 348px the value would fit a box with no padding and
 * the padding's 2px floor clips it; no part measures there, and this check would fail it.) Any
 * other clip fails the run, and so does a part in the band where no case uses this: once the
 * field shows those figures whole, delete this.
 */
const ACCEPTED_FIELD_CLIP = {
	minWidth: 311,
	maxWidth: 348,
	textSize: 200,
	from: 1_000_000,
};
const fieldClipAcceptedAt = (width: number, textSize: number) =>
	width >= ACCEPTED_FIELD_CLIP.minWidth &&
	width <= ACCEPTED_FIELD_CLIP.maxWidth &&
	textSize === ACCEPTED_FIELD_CLIP.textSize;
const fieldClipAccepted = (
	width: number,
	textSize: number,
	savings: number | undefined,
	field: MapMeasure["field"],
) =>
	fieldClipAcceptedAt(width, textSize) &&
	savings !== undefined &&
	savings >= ACCEPTED_FIELD_CLIP.from &&
	field !== null &&
	field.text > field.box;
/** A field clip as the run reports it, with the value's width against the box's. */
const fieldClip = (m: MapMeasure) =>
	`the field clips its value: ${m.fieldClipped}${m.field ? ` (the value is ${m.field.text}px, the box ${m.field.box}px inside its border)` : ""}`;
const FIELD_CLIP_UNUSED =
	"no case used the accepted field clip: if #104's limit is fixed, delete ACCEPTED_FIELD_CLIP";

for (const [width, textSize] of [
	...WIDTHS.map((w) => [w, 100] as const),
	[320, 200] as const,
	// Inside the band where the owner accepts the clip (ACCEPTED_FIELD_CLIP), so the run records it.
	[340, 200] as const,
	[375, 200] as const,
])
	test(`stress /map: ${width}px ${textSize}%`, async ({ page }, testInfo) => {
		test.setTimeout(5 * 60_000);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, textSize);
		// Less motion: the chart appears drawn, so each case is measured as soon as it's there.
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/map");
		await page.getByRole("heading", { level: 1, name: "Your map" }).waitFor();

		const results: Array<{
			case: string;
			problems: string[];
			accepted: string[];
			tierRoom: MapMeasure["tierRoom"];
		}> = [];
		for (const c of MAP_CASES) {
			// Your map's figure is What you own's since #311: the last case's goes first, so each
			// case's own figure, carried in from Salary's record, is the one shown.
			await page.evaluate(
				([key, value, own]) => {
					localStorage.removeItem(own);
					localStorage.setItem(key, value);
				},
				[SALARY_KEY, mapRecord(c), WHAT_YOU_OWN_KEY],
			);
			await page.reload();
			const projected = c.savings !== undefined && c.age < 60;
			if (projected) {
				await page.getByText(/^About RM/).waitFor();
				await page.locator('[data-chart="projection"]').waitFor();
			} else
				await page
					// "Add your Akaun Persaraan": not #228's line under it, "Add your loans and credit".
					.getByText(
						c.age >= 60
							? /^No projection from 60/
							: /^Add your Akaun Persaraan/,
					)
					.waitFor();
			await page.evaluate(() => document.fonts.ready);
			const m = await page.evaluate(measureMap);
			const problems: string[] = [];
			const accepted: string[] = [];
			if (m.sideways !== 0)
				problems.push(`page scrolls sideways by ${m.sideways}px`);
			for (const p of m.pastCard) problems.push(`runs past its card: ${p}`);
			if (projected && m.tierLabels === 0)
				problems.push("no tier labels drawn");
			for (const p of m.overlapping) problems.push(`tier labels overlap: ${p}`);
			for (const p of m.pastPlot)
				problems.push(`tier label at the plot's edge: ${p}`);
			for (const s of m.split) problems.push(`split over two lines: ${s}`);
			if (m.fieldClipped) {
				const clipped = fieldClip(m);
				if (fieldClipAccepted(width, textSize, c.savings, m.field))
					accepted.push(clipped);
				else problems.push(clipped);
			}
			results.push({
				case: mapCaseId(c),
				problems,
				accepted,
				tierRoom: m.tierRoom,
			});
		}

		const dir = join(testInfo.project.outputDir, "stress");
		mkdirSync(dir, { recursive: true });
		writeFileSync(
			join(dir, `map-${width}px-${textSize}.json`),
			`${results.map((r) => JSON.stringify(r)).join("\n")}\n`,
		);
		const failed = results.filter((r) => r.problems.length > 0);
		expect(
			failed,
			`${failed.length} of ${results.length} cases have problems`,
		).toEqual([]);
		if (fieldClipAcceptedAt(width, textSize))
			expect(
				results.filter((r) => r.accepted.length > 0).length,
				FIELD_CLIP_UNUSED,
			).toBeGreaterThan(0);
	});

// Your map in Malay (#112): at 314, 320, 375 and 384px with 200% text, the empty page, savings from
// none to the field's limit (the chart with its tier labels, figures and table), Syariah savings,
// the 55 change and from 60. The same measures as /map above: nothing past its card, no tier
// labels over one another, no amount split, the field showing its whole value (but for the clip
// the owner accepted from 311px to 348px, ACCEPTED_FIELD_CLIP), and no sideways scroll. 384px is
// where a one-line tier label came within 1px of the age-60 line before labels kept 6px clear of
// it (RE112-1).
const MALAY_MAP_CASES: Array<MapCase | null> = [
	null,
	{ salary: 100000, age: 30 },
	...[1700, 100000].flatMap((salary) =>
		[0, 45000, 5_000_000].map((savings) => ({ salary, age: 30, savings })),
	),
	// The largest figure with six digits of ringgit, the widest that must show whole at 314px (#104).
	{ salary: 100000, age: 30, savings: 999_999.99 },
	{ salary: 100000, age: 18, savings: 5_000_000 },
	{
		salary: 100000,
		age: 18,
		savings: 5_000_000,
		savingsType: "syariah" as const,
	},
	{ salary: 1700, age: 57, savings: 0, band: "under-55" as const },
	{ salary: 100000, age: 59, savings: 5_000_000 },
	{ salary: 100000, age: 62, savings: 5_000_000 },
	{ salary: 100000, age: 75 },
];

for (const width of [314, 320, 375, 384] as const)
	test(`stress /ms/map: ${width}px 200%`, async ({ page }, testInfo) => {
		test.setTimeout(3 * 60_000);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/ms/map");
		await page
			.getByRole("heading", { level: 1, name: MAP_LABELS.ms.heading })
			.waitFor();
		const problems: string[] = [];
		const rooms: Array<{ case: string; tierRoom: MapMeasure["tierRoom"] }> = [];
		let charts = 0;
		let accepted = 0;
		for (const c of MALAY_MAP_CASES) {
			await page.evaluate(
				([key, value, own]) => {
					localStorage.removeItem(own);
					if (value === null) localStorage.removeItem(key);
					else localStorage.setItem(key, value);
				},
				[
					SALARY_KEY,
					c === null ? null : mapRecord(c),
					WHAT_YOU_OWN_KEY,
				] as const,
			);
			await page.reload();
			const at = c === null ? "no Details" : mapCaseId(c);
			const projected = c?.savings !== undefined && c.age < 60;
			if (projected) {
				await page.getByText(new RegExp(`^${MAP_LABELS.ms.figure}`)).waitFor();
				await page.locator('[data-chart="projection"]').waitFor();
				// The chart's table view is there, in Malay, with a row per age shown.
				const rows = await page
					.locator('[data-chart="projection"] table tr')
					.count();
				if (rows < 3) problems.push(`${at}: the table has ${rows} rows`);
				charts++;
			} else await page.locator("main h2").first().waitFor();
			await page.evaluate(() => document.fonts.ready);
			const m = await page.evaluate(measureMap);
			rooms.push({ case: at, tierRoom: m.tierRoom });
			if (m.sideways !== 0)
				problems.push(`${at}: page scrolls sideways by ${m.sideways}px`);
			for (const p of m.pastCard)
				problems.push(`${at}: runs past its card: ${p}`);
			if (projected && m.tierLabels === 0)
				problems.push(`${at}: no tier labels drawn`);
			for (const p of m.overlapping)
				problems.push(`${at}: tier labels overlap: ${p}`);
			for (const p of m.pastPlot)
				problems.push(`${at}: tier label at the plot's edge: ${p}`);
			for (const s of m.split)
				problems.push(`${at}: split over two lines: ${s}`);
			if (m.fieldClipped) {
				if (fieldClipAccepted(width, 200, c?.savings, m.field)) accepted++;
				else problems.push(`${at}: ${fieldClip(m)}`);
			}
		}
		// Each label's room before the plot's edge, for the record (QA112-1).
		const dir = join(testInfo.project.outputDir, "stress");
		mkdirSync(dir, { recursive: true });
		writeFileSync(
			join(dir, `ms-map-${width}px-200.json`),
			`${rooms.map((r) => JSON.stringify(r)).join("\n")}\n`,
		);
		expect(charts).toBeGreaterThan(5);
		expect(problems).toEqual([]);
		if (fieldClipAcceptedAt(width, 200))
			expect(accepted, FIELD_CLIP_UNUSED).toBeGreaterThan(0);
	});

// The Commitments section (#230, spec #205): Commitments and the Guides' two Loans and credit pages,
// What is CCRIS? (#224) and How loan interest works (#225), in English and Malay, at 314px and 320px
// with 200% text (314px as CI renders text a little wider than this machine), with a salary and
// lines saved, the longest names and amounts included. Each page never scrolls sideways and nothing
// in its main runs past it; on Commitments the results don't scroll inside themselves, the hero's
// legend puts each figure under its name and each total its figure under its words, when they
// don't fit beside them. Commitments' own files check the forms and the lists in more states.
const COMMITMENTS_KEY = "petawang-commitments";
const SECTION_LINES = [
	["house", 99_999_999, "Pinjaman koperasi untuk ubah suai rumah"],
	["car", 70_670, ""],
	["card", 300_000, ""],
	["ptptn", 25_000, "Pinjaman pendidikan untuk ijazah sarjana muda"],
	["bnpl", 12_000, ""],
	["rent", 99_999_999, "Bilik sewa berhampiran stesen LRT"],
	["otherPayment", 10_000, ""],
].map(([kind, amount, name], i) => ({ id: i + 1, kind, amount, name }));
const SECTION_PAGES = [
	"/commitments",
	"/ms/commitments",
	"/ccris",
	"/ms/ccris",
	"/interest",
	"/ms/interest",
] as const;

for (const width of [314, 320] as const)
	test(`stress, the Commitments section: ${width}px 200%, in both languages (#230)`, async ({
		page,
	}) => {
		test.setTimeout(2 * 60_000);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await page.addInitScript(
			([salaryKey, salary, key, lines]) => {
				const today = new Date();
				const enteredIn = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
				localStorage.setItem(salaryKey, salary);
				localStorage.setItem(
					key,
					JSON.stringify({
						lines: (JSON.parse(lines) as object[]).map((each) => ({
							enteredIn,
							...each,
						})),
					}),
				);
			},
			[
				SALARY_KEY,
				savedRecord(),
				COMMITMENTS_KEY,
				JSON.stringify(SECTION_LINES),
			] as const,
		);
		const problems: string[] = [];
		for (const path of SECTION_PAGES) {
			await page.goto(path);
			await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
			const commitments = path.endsWith("/commitments");
			if (commitments)
				await page.locator('[data-figure="left-after"]').waitFor();
			await page.evaluate(() => document.fonts.ready);
			await page.waitForFunction(() =>
				document.getAnimations().every((a) => a.playState !== "running"),
			);
			const by = await sideways(page);
			if (by > 0) problems.push(`${path}: scrolls sideways by ${by}px`);
			const past = await page.evaluate(() => {
				const view = document.documentElement.clientWidth;
				return [...document.querySelectorAll("main *")]
					.filter((el) => {
						// Inside a box that scrolls sideways on its own (a wide table), only the box must fit.
						for (
							let a = el.parentElement;
							a && a.tagName !== "MAIN";
							a = a.parentElement
						) {
							const style = getComputedStyle(a);
							if (style.clipPath === "inset(50%)") return false;
							if (["auto", "scroll"].includes(style.overflowX)) return false;
						}
						const at = el.getBoundingClientRect();
						return at.width > 0 && at.right > view + 0.5;
					})
					.map(
						(el) =>
							`${el.tagName.toLowerCase()} "${(el.textContent ?? "").slice(0, 30)}"`,
					);
			});
			for (const each of past) problems.push(`${path}: runs past: ${each}`);
			if (!commitments) continue;
			const hero = page.getByRole("region", {
				name: path.startsWith("/ms/")
					? "Baki selepas komitmen sebulan"
					: "Left after commitments a month",
			});
			const m = await hero.evaluate((hero) => {
				const box = (e: Element) => e.getBoundingClientRect();
				return {
					heroScroll: hero.scrollWidth - hero.clientWidth,
					// Each legend item: its name, then its figures.
					legend: [...hero.querySelectorAll("li")].map((li) => {
						const [named, figures] = li.children;
						return {
							text: (li.textContent ?? "").slice(0, 30),
							name: box(named).bottom,
							figures: box(figures).top,
						};
					}),
					// Each total's figure, and the words before it.
					totals: [...document.querySelectorAll("[data-figure$='-total']")].map(
						(figure) => {
							const words =
								figure.previousElementSibling ??
								figure.parentElement?.previousElementSibling;
							return {
								figure: figure.getAttribute("data-figure"),
								fits:
									box(figure).right <=
									document.documentElement.clientWidth + 0.5,
								words: words ? box(words).bottom : null,
								top: box(figure).top,
							};
						},
					),
				};
			});
			if (m.heroScroll !== 0)
				problems.push(`${path}: the results scroll by ${m.heroScroll}px`);
			if (m.legend.length === 0) problems.push(`${path}: no legend`);
			for (const l of m.legend)
				if (l.figures < l.name - 0.5)
					problems.push(`${path}: legend "${l.text}" not stacked`);
			if (m.totals.length !== 2)
				problems.push(`${path}: ${m.totals.length} totals`);
			for (const t of m.totals) {
				if (!t.fits) problems.push(`${path}: ${t.figure} runs past`);
				if (t.words !== null && t.top < t.words - 0.5)
					problems.push(`${path}: ${t.figure} beside its words`);
			}
		}
		expect(problems).toEqual([]);
	});

// How to check a firm or scheme (#321): long register names and quoted lines, long source
// titles and long addresses, in English and Malay, light and dark, at 314px and 320px with 200% text:
// the page never scrolls sideways and nothing in its main runs past it.
for (const width of [314, 320] as const)
	for (const theme of THEMES)
		test(`stress, How to check a firm or scheme: ${width}px 200%, ${theme}, in both languages (#321)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await setTextSize(page, 200);
			const wide: string[] = [];
			for (const path of ["/check-a-firm", "/ms/check-a-firm"]) {
				await page.goto(path);
				await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
				await page.evaluate(() => document.fonts.ready);
				// The SC's TIPU lines and characteristics, and BNM's warning signs (CR321-2).
				await expect(page.locator("main blockquote")).toHaveCount(3);
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} by ${by}px`);
				for (const what of await runsPast(page, "main *", "main"))
					wide.push(`${path}: ${what}`);
			}
			expect(wide).toEqual([]);
		});

// Kinds of savings and investments (#308): fourteen kinds, each a list of facts with long names
// ("Who oversees or protects it", "Siapa yang mengawal selia atau melindunginya"), long source titles
// and long words such as "Perbadanan Tabung Pendidikan Tinggi Nasional", in English and Malay, light
// and dark, at 314px and 320px with 200% text (314px as CI renders text a little wider than this
// machine): the page never scrolls sideways and nothing in its main runs past it.
for (const width of [314, 320] as const)
	for (const theme of THEMES)
		test(`stress, Kinds of savings and investments: ${width}px 200%, ${theme}, in both languages (#308)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await setTextSize(page, 200);
			const wide: string[] = [];
			for (const path of [
				"/savings-and-investments",
				"/ms/savings-and-investments",
			]) {
				await page.goto(path);
				await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
				await page.evaluate(() => document.fonts.ready);
				await expect(page.locator("main [data-kind]")).toHaveCount(14);
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} by ${by}px`);
				for (const what of await runsPast(page, "main *", "main"))
					wide.push(`${path}: ${what}`);
			}
			expect(wide).toEqual([]);
		});

// The header's Tools panel (#324) where the laptop header has least room: 1160px at 100%, and
// 2320px with 200% text, where it starts then. In both languages, open: the panel spans the
// header's row inside the window, the card's words stay inside it (none clipped), and nothing
// scrolls sideways.
for (const [width, textSize] of [
	[1160, 100],
	[2320, 200],
] as const)
	test(`stress, the header's Tools panel: ${width}px ${textSize}%, in both languages (#324)`, async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await setTextSize(page, textSize);
		await page.setViewportSize({ width, height: 900 });
		// Tax relief's own page too (#335), where Tools is marked and its card ticked.
		for (const path of [
			"/commitments",
			"/ms/commitments",
			"/ms/salary",
			"/tax-relief",
			"/ms/tax-relief",
			// The Simulator's own page too (#317), its card the fourth.
			"/simulator",
			"/ms/simulator",
		]) {
			await page.goto(path);
			const { NAV } = siteWords(path);
			await page
				.locator("header nav")
				.getByRole("button", { name: NAV.tools })
				.click();
			const menu = page.getByRole("menu", { name: NAV.tools });
			await expect(menu).toBeVisible();
			await page.waitForFunction(() =>
				document.getAnimations().every((a) => a.playState !== "running"),
			);
			const measured = await menu.evaluate((m) => {
				const panel = m.closest("[data-trigger]") as HTMLElement;
				const row = document.querySelector("header > div") as HTMLElement;
				const p = panel.getBoundingClientRect();
				const r = row.getBoundingClientRect();
				const style = getComputedStyle(row);
				// Words for screen readers only (sr-only) are clipped on purpose.
				const clipped = [
					...m.querySelectorAll<HTMLElement>("[role=menuitem] *:not(.sr-only)"),
				]
					.filter(
						(el) =>
							el.scrollWidth > el.clientWidth + 1 ||
							el.getBoundingClientRect().right >
								(
									el.closest("[role=menuitem]") as HTMLElement
								).getBoundingClientRect().right +
									0.5,
					)
					.map((el) => el.textContent?.slice(0, 30));
				return {
					left: p.left,
					right: p.right,
					rowLeft: r.left + Number.parseFloat(style.paddingLeft),
					rowRight: r.right - Number.parseFloat(style.paddingRight),
					clipped,
				};
			});
			const key = `${path} ${width}px ${textSize}%`;
			// Lined up with the row's content box; within a pixel, as text renders differently.
			expect(
				Math.abs(measured.left - measured.rowLeft),
				key,
			).toBeLessThanOrEqual(2);
			expect(
				Math.abs(measured.right - measured.rowRight),
				key,
			).toBeLessThanOrEqual(2);
			expect(measured.right, key).toBeLessThanOrEqual(width);
			expect(measured.clipped, key).toEqual([]);
			await expect(
				menu.getByRole("menuitem", { name: new RegExp(`^${NAV.commitments}`) }),
			).toHaveAccessibleDescription(NAV.lines.commitments);
			expect(await sideways(page), key).toBe(0);
			await page.keyboard.press("Escape");
		}
	});

// The Tax relief section (#335, spec #305): the page and its guide, How tax relief works, in English
// and Malay, at 314px and 320px with 200% text (314px as CI renders text a little wider than this
// machine), with the most saved (e2e/tax.ts) and Tax relief's disclosures open. Each page never
// scrolls sideways, nothing in its main runs past the page, and nothing in it is cut off.
for (const width of [314, 320] as const)
	test(`stress, the Tax relief section: ${width}px 200%, in both languages (#335)`, async ({
		page,
	}) => {
		test.setTimeout(2 * 60_000);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedTaxRelief(page);
		const problems: string[] = [];
		for (const path of [
			"/tax-relief",
			"/ms/tax-relief",
			"/reliefs",
			"/ms/reliefs",
		] as const) {
			await page.goto(path);
			await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
			const open = TAX_OPEN[path as keyof typeof TAX_OPEN];
			if (open) {
				await page.locator('[data-figure="refund"]').waitFor();
				for (const name of open) {
					const button = page.getByRole("button", { name });
					await button.click();
					await expect(button).toHaveAttribute("aria-expanded", "true");
				}
			}
			await page.evaluate(() => document.fonts.ready);
			await page.waitForFunction(() =>
				document.getAnimations().every((a) => a.playState !== "running"),
			);
			const by = await sideways(page);
			if (by > 0) problems.push(`${path}: scrolls sideways by ${by}px`);
			for (const each of await runsPast(page, "main *", "main"))
				problems.push(`${path}: runs past: ${each}`);
			for (const each of await clippedIn(page, "main"))
				problems.push(`${path}: clipped: ${each}`);
		}
		expect(problems).toEqual([]);
	});

// The Simulator (#317): the page in English and Malay, at 314px and 320px with 200% text, with a
// salary and What you own's EPF, a bank account and a house saved, retiring at 60 (EPF's benchmarks
// drawn), at 50 (EPF at 55 and 60) and at 80 (contributions stopping at 75). #318 adds an amount to
// compare with on the chart, and what's in it with one entry's what-ifs open. The page never scrolls
// sideways, nothing in its main runs past the page, nothing in it is cut off, and the chart's labels
// never overlap or run past the chart (QA318-9).
for (const width of [314, 320] as const)
	test(`stress, the Simulator: ${width}px 200%, in both languages (#317)`, async ({
		page,
	}) => {
		test.setTimeout(2 * 60_000);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await page.emulateMedia({ reducedMotion: "reduce" });
		await seedSimulator(page);
		const problems: string[] = [];
		for (const retire of [60, 50, 80] as const)
			for (const path of ["/simulator", "/ms/simulator"] as const) {
				// On the page first, so the write lands in its storage (CR317-16), then read again.
				await page.goto(path);
				await page.evaluate(
					([key, value]) => localStorage.setItem(key, value),
					[
						"petawang-simulator",
						// With an amount to compare with, marked on the chart (#318).
						JSON.stringify({ version: 2, retire, compare: 30_000_000 }),
					] as const,
				);
				await page.reload();
				await page.locator('[data-chart="projection"]').waitFor();
				// What's in it, with the bank account's what-ifs open (#318).
				await page.locator('[data-part="2"] button[slot="trigger"]').click();
				await page
					.locator('[data-part="2"] [data-what-if="rate"]')
					.first()
					.waitFor();
				// The state each age is here for: the benchmarks at 60, EPF at 55 and 60 from 50, and
				// contributions stopping at 75 at 80.
				await expect(
					page.locator(
						{
							60: "[data-benchmarks]",
							50: '[data-line="before-55"]',
							80: '[data-line="above-75"]',
						}[retire],
					),
				).toBeVisible();
				await page.evaluate(() => document.fonts.ready);
				await page.waitForFunction(() =>
					document.getAnimations().every((a) => a.playState !== "running"),
				);
				const at = `${path} at ${retire}`;
				const by = await sideways(page);
				if (by > 0) problems.push(`${at}: scrolls sideways by ${by}px`);
				for (const each of await runsPast(page, "main *", "main"))
					problems.push(`${at}: runs past: ${each}`);
				for (const each of await clippedIn(page, "main"))
					problems.push(`${at}: clipped: ${each}`);
				// The chart's axis labels apart, and every label inside the chart, line by line
				// (QA318-9).
				for (const each of await page.evaluate(chartTextProblems))
					problems.push(`${at}: chart: ${each}`);
			}
		expect(problems).toEqual([]);
	});

// Your EPF accounts on EPF's page (#321), reached by its link, and Your map with its net worth
// card (#319), in English and Malay, at 314px and 320px with 200% text (314px as CI renders text a
// little wider): the page never scrolls sideways, and nothing in the section or in Your map's main
// runs past the page or is cut off.
for (const width of [314, 320] as const)
	test(`stress, Your EPF accounts and Your map's net worth card: ${width}px 200%, in both languages (#322)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSimulator(page);
		const problems: string[] = [];
		// The innermost section holding the heading the link goes to.
		const accounts =
			"section:has(#your-epf-accounts):not(:has(section #your-epf-accounts))";
		for (const [path, root, ready] of [
			["/epf#your-epf-accounts", accounts, "#your-epf-accounts"],
			["/ms/epf#your-epf-accounts", accounts, "#your-epf-accounts"],
			["/map", "main", '[data-figure="net-worth"]'],
			["/ms/map", "main", '[data-figure="net-worth"]'],
		] as const) {
			await page.goto(path);
			await page.locator(ready).first().waitFor();
			await expect(page.locator(root)).toHaveCount(1);
			await page.evaluate(() => document.fonts.ready);
			await page.waitForFunction(() =>
				document.getAnimations().every((a) => a.playState !== "running"),
			);
			const by = await sideways(page);
			if (by > 0) problems.push(`${path}: scrolls sideways by ${by}px`);
			for (const each of await runsPast(page, `${root} *`, root))
				problems.push(`${path}: runs past: ${each}`);
			for (const each of await clippedIn(page, root))
				problems.push(`${path}: clipped: ${each}`);
		}
		expect(problems).toEqual([]);
	});
