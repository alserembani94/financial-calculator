// The stress test (spec #13 §11): pages at their fullest, with the longest words and the largest
// figures, at the tightest width of each layout: nothing runs past its card or the page, no amount
// splits, and nothing scrolls sideways. A looser width, a second theme or a second language is added
// only where it changes the layout (docs/testing.md). Which figure each place shows is in the unit
// tests (src/salary/SalaryScreen.markup.test.tsx).
//
// Most run at 314px with 200% text: 320px less a little, as CI renders text 2-3px wider than a
// developer's machine.
//
// One test per width and text size, so a failure costs one part. The Salary and Your map parts write
// their results to test-results/stress/<part>.json, one line per case, for reading failures as data.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import type { Breakdown, Details, MaritalStatus } from "../src/breakdown";
import { formatRinggit } from "../src/design-system/lib/money";
import { type MeasuredAmount, measureAmounts } from "./amounts";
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
	WHAT_YOU_OWN_KEY,
} from "./page";
import { chartTextProblems, seedSimulator } from "./simulator";
import { seedTaxRelief, TAX_OPEN } from "./tax";
import { MAP_LABELS, salaryLabels } from "./words";

const fmt = (sen: number) => formatRinggit(sen).replace(/\s/g, " ");

/**
 * Where Salary's layout changes, and so where each is tightest: 320px, the employer's table from
 * 450px, the bar's legend in two columns from 610px, the larger take-home from 840px, and the
 * breakdown beside the Details from 1160px. With 200% text, 320px is the tightest of all.
 */
const SALARY_PARTS = [
	[320, 100],
	[320, 200],
	[450, 100],
	[610, 100],
	[840, 100],
	[1160, 100],
] as const;

/**
 * RM 0, one the deductions put below zero, RM 1,700, every round thousand from RM 2,000 to
 * RM 100,000, RM 6,000.01 and RM 20,000.01.
 */
const SALARIES = [
	rm(0),
	rm(100),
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
	details: { salary, otherPay: [], age, status: "single", children: 0 },
});

/**
 * §11's cases: age 30 for the salaries; ages 17, 60 and 75 at three salaries; married with 20
 * children. Plus one where zakat is above the year's tax, so the warning and the "Not refunded"
 * row render (§11's Zakat criteria; product's PM4-3).
 */
const SALARY_CASES = SALARIES.map((salary) => single(salary));
const OTHER_CASES: Case[] = [
	...[17, 60, 75].flatMap((age) =>
		[rm(1700), rm(6000), rm(100000)].map((salary) => single(salary, age)),
	),
	{
		id: "RM 100,000.00 married, 20 children",
		details: {
			salary: rm(100000),
			otherPay: [],
			age: 30,
			status: "married-spouse-not-working" satisfies MaritalStatus,
			children: 20,
		},
	},
	{ ...single(rm(3900), 60), id: "RM 3,900.00 age 60, zakat above tax" },
];

/** The case whose zakat must be above tax; checked against the calculator before the run. */
const ZAKAT_ABOVE_TAX = OTHER_CASES[OTHER_CASES.length - 1];

/**
 * §8's accepted overflow, and only that: the RM 100,000.00 rows at 320px with 200% text. The page
 * never scrolls sideways.
 */
const overflowAllowed = (textSize: number, amount: MeasuredAmount) =>
	textSize === 200 && amount.inRow && amount.text === "RM 100,000.00";

/**
 * "RM" amounts in wording that the screen writes without sen, so they aren't measured as amounts.
 * §2's wife-deduction help says "RM 5,000" (the owner may want it as "RM 5,000.00", §4.6).
 */
const WORDING_AMOUNTS = new Set(["RM 5,000"]);

/** Every figure that takes room on the page, which decides its layout. */
const figuresOf = (b: Breakdown) => [
	b.grossSalary,
	b.epf.employee,
	b.epf.employer,
	b.socso.employee,
	b.socso.employer,
	b.eis.employee,
	b.eis.employer,
	b.pcb.amount,
	b.pcb.reasons,
	b.totalDeductions,
	b.takeHome,
	b.intoEpf,
	b.employerCost,
	b.zakat && [
		b.zakat.monthly,
		b.zakat.leftAfterZakat,
		b.zakat.annual,
		b.zakat.rebate,
		b.zakat.notRefunded,
		b.zakat.reasons,
	],
];

/**
 * The first salary of each layout. Amounts are set in tabular figures, so an amount's width depends
 * only on how many digits it has: two salaries whose every figure has the same number of digits, in
 * the same rows, lay out the same (measured for all 102 at 320px with 200% text and at 1160px). The
 * figures themselves are the calculator's tests' to check, for every salary.
 */
function onePerLayout(breakdownOf: (details: Details) => Breakdown) {
	const byLayout = new Map<string, Case>();
	for (const c of SALARY_CASES) {
		const b = breakdownOf(c.details);
		const layout = JSON.stringify(figuresOf(b)).replace(/\d/g, "0");
		if (!byLayout.has(layout)) byLayout.set(layout, c);
	}
	return [...byLayout.values()];
}

for (const [width, textSize] of SALARY_PARTS) {
	const part = `${width}px ${textSize}%`;
	test(`Salary at ${part}: every amount stays whole and inside its card, for each layout a salary gives`, async ({
		page,
	}, testInfo) => {
		// A part renders about 30 cases; a stalled one shows within this.
		test.setTimeout(3 * 60_000);
		const calculator = await loadCalculator();
		const options = { ...calculator.DEFAULT_OPTIONS, zakat: true };
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, textSize);
		await page.goto("/salary");

		const above = calculator.breakdown(ZAKAT_ABOVE_TAX.details, options).zakat;
		expect(above?.notRefunded, ZAKAT_ABOVE_TAX.id).toBeGreaterThan(0);

		const results: Array<{
			case: string;
			problems: string[];
			/** Overflow §8 accepts, recorded so it can be read (PM4-2). */
			exempted: string[];
		}> = [];
		// The empty state first (#36): the explanation and sources, before anything is saved.
		await expect(page.getByRole("region", { name: "Sources" })).toBeVisible();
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

		const salaries = onePerLayout((details) =>
			calculator.breakdown(details, options),
		);
		// More than one layout, or `onePerLayout` has stopped telling them apart.
		expect(salaries.length).toBeGreaterThan(10);
		for (const c of [...salaries, ...OTHER_CASES]) {
			const { takeHome } = calculator.breakdown(c.details, options);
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
			).toHaveText(formatRinggit(takeHome));
			// Measure the page in its own fonts, which are what the amounts are sized for. The page
			// in a wide fallback font is checked in a11y.spec.ts (#24).
			await page.evaluate(() => document.fonts.ready);

			const problems: string[] = [];
			const measure = await page.evaluate(measureAmounts);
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
				if (a.lines > 1) problems.push(`split over ${a.lines} lines: ${at}`);
				if (a.clippedBy) problems.push(`clipped by ${a.clippedBy}: ${at}`);
				if (a.pastCard > 0.5 || a.pastViewport > 0.5) {
					const past = `past its card by ${a.pastCard}px, the viewport by ${a.pastViewport}px: ${at}`;
					if (overflowAllowed(textSize, a)) exempted.push(past);
					else problems.push(past);
				}
			}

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

// Salary in Malay (#110): Malay words run longer. The first visit, then the breakdown for the cases
// with the most lines (the ages' notes, 20 children, zakat above tax) and the largest figures.
const MALAY_CASES = [
	single(rm(0)),
	single(rm(100)),
	single(rm(1700)),
	single(rm(100000)),
	...[17, 60, 75].map((age) => single(rm(6000), age)),
	...OTHER_CASES.slice(-2),
];

test("Salary in Malay at 320px, 200%: every amount stays whole and inside its card", async ({
	page,
}) => {
	await page.setViewportSize({ width: 320, height: 900 });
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
			if (a.lines > 1) problems.push(`split over ${a.lines} lines: ${amount}`);
			if (a.clippedBy) problems.push(`clipped by ${a.clippedBy}: ${amount}`);
			if (
				(a.pastCard > 0.5 || a.pastViewport > 0.5) &&
				!overflowAllowed(200, a)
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

// Salary's own fields (#104): its largest salary, RM 100,000.00, and a two-digit age, typed in and
// left. Each field shows its whole value: the parts above measure the breakdown's amounts, not the
// fields, and there's no allowance here, as Salary's maximum fits from 311px.
test("Salary's fields at 314px, 200%, in both languages: the largest salary and an age show whole (#104)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 314, height: 900 });
	await setTextSize(page, 200);
	// Each page starts on its empty form.
	await page.addInitScript(() => localStorage.clear());
	const clipped: string[] = [];
	for (const path of ["/salary", "/ms/salary"]) {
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
		for (const field of [salary, age]) {
			const m = await field.evaluate((input: HTMLInputElement) => ({
				value: input.value,
				scroll: input.scrollWidth,
				client: input.clientWidth,
			}));
			if (m.scroll > m.client)
				clipped.push(
					`${path}: "${m.value}" needs ${m.scroll}px, shows ${m.client}px`,
				);
		}
	}
	expect(clipped).toEqual([]);
});

// The pages people read: the Guides, About and the not-found page, in both languages. An education
// page is checked with every year it offers.
const READING = [
	"/epf",
	"/socso",
	"/eis",
	"/pcb",
	"/about",
	// The Guides' Loans and credit pages, What is CCRIS? (#224) and How loan interest works
	// (#225): no year switch.
	"/ccris",
	"/interest",
	// How tax relief works (#334): no year switch.
	"/reliefs",
	// Kinds of savings and investments (#308): no year switch.
	"/savings-and-investments",
	// How to check a firm or scheme (#321): no year switch.
	"/check-a-firm",
	"/no-such-page",
];

/** The ones with a year switch. */
const WITH_YEARS = ["/epf", "/socso", "/eis", "/pcb"];

for (const lang of ["en", "ms"] as const)
	test(`the reading pages at 314px, 200%, ${lang}: nothing runs past the page or is cut off`, async ({
		page,
	}) => {
		test.setTimeout(2 * 60_000);
		await page.setViewportSize({ width: 314, height: 900 });
		await setTextSize(page, 200);
		const problems: string[] = [];
		for (const name of READING) {
			const path = lang === "ms" ? `/ms${name}` : name;
			await page.goto(path);
			await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			const years = page
				.getByRole("radiogroup", { name: lang === "ms" ? "Tahun" : "Year" })
				.getByRole("radio");
			if (WITH_YEARS.includes(name)) await expect(years).not.toHaveCount(0);
			const count = await years.count();
			for (let i = 0; i <= count; i++) {
				if (i > 0) await years.nth(i - 1).check({ force: true });
				const at = i > 0 ? `${path} (year ${i})` : path;
				const by = await sideways(page);
				if (by > 0) problems.push(`${at}: scrolls sideways by ${by}px`);
				for (const each of await runsPast(page, "main *", "main"))
					problems.push(`${at}: runs past: ${each}`);
				for (const each of await clippedIn(page, "main"))
					problems.push(`${at}: clipped: ${each}`);
			}
		}
		expect(problems).toEqual([]);
	});

// The articles (#166, #167; spec #163, story 35): the list pages and the article. Nothing in them
// runs past the page: a wide table scrolls in its own box, which must itself fit (QA165-1), and the
// article's details, its contents and its related pages fit too.
const ARTICLE_PAGES = [
	"/articles",
	"/ms/articles",
	"/articles/belanjawan-2027",
	"/ms/articles/belanjawan-2027",
];

test("the articles at 314px, 100% and 200%, in both languages: nothing runs past the page", async ({
	page,
}) => {
	await page.setViewportSize({ width: 314, height: 900 });
	const wide: string[] = [];
	for (const textSize of [100, 200]) {
		await setTextSize(page, textSize);
		for (const path of ARTICLE_PAGES) {
			await page.goto(path);
			// The app mounted: its footer is there, below the list or the article.
			await expect(page.locator("footer")).toBeVisible();
			await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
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
			for (const tag of past) wide.push(`${at}: a ${tag} runs past the page`);
		}
	}
	expect(wide).toEqual([]);
});

// Your map (#94, spec #85; the EPF tile since #421): every layout its EPF tile takes, from RM1,700 to
// RM100,000 and no savings to RM5,000,000 (`MAP_FIGURES`), at the tightest width of each number of
// columns, as in map-layout.spec.ts, which has the other tiles. Every element and run of text must
// stay inside its card, no amount may split over two lines, and the page must never scroll sideways.

/**
 * [salary, age, savings]: every layout a tile takes over 14 salaries from RM1,700 to RM100,000,
 * savings from none to RM5,000,000, and ages from 18 to 75, each at least once. Figures are
 * tabular, so a tile's layout changes with the number of digits, not the digits.
 */
const MAP_FIGURES: Array<[number, number, number]> = [
	[1700, 30, 0],
	[1700, 30, 5_000_000],
	[2000, 30, 0],
	[4000, 30, 250_000],
	[5000, 30, 0],
	[6000, 30, 45_000],
	[10_000, 30, 5_000_000],
	[15_000, 30, 45_000],
	[30_000, 30, 0],
	[50_000, 30, 1_000_000],
	[100_000, 30, 0],
	[100_000, 30, 5_000_000],
	// 18 has the longest path and the largest figures; 54 to 59 the shortest and the 55 change.
	[100_000, 18, 5_000_000],
	[1700, 54, 0],
	[100_000, 54, 0],
	[1700, 55, 0],
	[1700, 55, 5_000_000],
	[100_000, 55, 0],
	[100_000, 57, 0],
	[1700, 59, 0],
	// The largest figure with six digits of ringgit, beside 1,000,000 above (#104).
	[100_000, 30, 999_999.99],
];
const MAP_CASES: MapCase[] = [
	...MAP_FIGURES.map(([salary, age, savings]) => ({ salary, age, savings })),
	// Syariah savings: their own dividends (#90).
	{
		salary: 100000,
		age: 18,
		savings: 5_000_000,
		savingsType: "syariah" as const,
	},
	// No savings yet, and 60 to 74 or 75 and over: the tile's prompt and its note from 60.
	{ salary: 100000, age: 30 },
	{ salary: 100000, age: 62, savings: 5_000_000 },
	{ salary: 100000, age: 75 },
];
const mapCaseId = (c: MapCase) =>
	`RM${c.salary} age ${c.age} ${c.savings === undefined ? "no savings" : `savings RM${c.savings}`}${c.savingsType === "syariah" ? " Syariah" : ""}`;

/** The EPF tile as each case leaves it: its figure when projected, otherwise the tile itself. */
const retireReady = (page: Page, c: MapCase | null) =>
	page
		.locator(
			c?.savings !== undefined && c.age < 60
				? '[data-tile="retire"] [data-figure="retire"]'
				: '[data-tile="retire"]',
		)
		.waitFor();

/** A measure's problems, each with the case it's from. */
const mapProblems = (m: MapMeasure, at = "") => [
	...(m.sideways !== 0
		? [`${at}page scrolls sideways by ${m.sideways}px`]
		: []),
	...m.pastCard.map((p) => `${at}runs past its card: ${p}`),
	...m.split.map((s) => `${at}split over two lines: ${s}`),
];

for (const [width, textSize] of [
	[314, 200],
	[320, 100],
	[840, 100],
	[1160, 100],
] as const)
	test(`Your map at ${width}px, ${textSize}%: the EPF tile's figures stay whole and inside it`, async ({
		page,
	}, testInfo) => {
		test.setTimeout(2 * 60_000);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, textSize);
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/map");
		await page.getByRole("heading", { level: 1, name: "Your map" }).waitFor();

		const results: Array<{ case: string; problems: string[] }> = [];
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
			await retireReady(page, c);
			await page.evaluate(() => document.fonts.ready);
			const m = await page.evaluate(measureMap);
			results.push({ case: mapCaseId(c), problems: mapProblems(m) });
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
	});

// Your map in Malay (#112): the empty page, savings from none to RM5,000,000, Syariah savings, the 55
// change and from 60, by the same measures.
const MALAY_MAP_CASES: Array<MapCase | null> = [
	null,
	{ salary: 100000, age: 30 },
	...[1700, 100000].flatMap((salary) =>
		[0, 45000, 5_000_000].map((savings) => ({ salary, age: 30, savings })),
	),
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

test("Your map in Malay at 314px, 200%: the EPF tile's figures stay whole and inside it", async ({
	page,
}) => {
	test.setTimeout(2 * 60_000);
	await page.setViewportSize({ width: 314, height: 900 });
	await setTextSize(page, 200);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/ms/map");
	await page
		.getByRole("heading", { level: 1, name: MAP_LABELS.ms.heading })
		.waitFor();
	const problems: string[] = [];
	let projected = 0;
	for (const c of MALAY_MAP_CASES) {
		await page.evaluate(
			([key, value, own]) => {
				localStorage.removeItem(own);
				if (value === null) localStorage.removeItem(key);
				else localStorage.setItem(key, value);
			},
			[SALARY_KEY, c === null ? null : mapRecord(c), WHAT_YOU_OWN_KEY] as const,
		);
		await page.reload();
		if (c === null) await page.locator("main h2").first().waitFor();
		else await retireReady(page, c);
		if (c?.savings !== undefined && c.age < 60) projected++;
		await page.evaluate(() => document.fonts.ready);
		const m = await page.evaluate(measureMap);
		problems.push(
			...mapProblems(m, `${c === null ? "no Details" : mapCaseId(c)}: `),
		);
	}
	expect(projected).toBeGreaterThan(5);
	expect(problems).toEqual([]);
});

// Commitments (#230, spec #205) with a salary and lines saved, the longest names and amounts
// included. Nothing runs past the page, the results don't scroll inside themselves, the hero's
// legend puts each figure under its name and each total its figure under its words, when they
// don't fit beside them. commitments-large-text.spec.ts checks the forms and the lists in more states.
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
test("Commitments at 314px, 200%, in both languages: the longest names and amounts stay in view (#230)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 314, height: 900 });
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
	for (const path of ["/commitments", "/ms/commitments"]) {
		await page.goto(path);
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
		await page.locator('[data-figure="left-after"]').waitFor();
		await page.evaluate(() => document.fonts.ready);
		await page.waitForFunction(() =>
			document.getAnimations().every((a) => a.playState !== "running"),
		);
		const by = await sideways(page);
		if (by > 0) problems.push(`${path}: scrolls sideways by ${by}px`);
		for (const each of await runsPast(page, "main *", "main"))
			problems.push(`${path}: runs past: ${each}`);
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
								box(figure).right <= document.documentElement.clientWidth + 0.5,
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

// Tax relief (#335, spec #305) with the most saved (e2e/tax.ts) and its disclosures open.
test("Tax relief at 314px, 200%, in both languages: nothing runs past the page or is cut off with the most saved (#335)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 314, height: 900 });
	await setTextSize(page, 200);
	await seedTaxRelief(page);
	const problems: string[] = [];
	for (const path of ["/tax-relief", "/ms/tax-relief"] as const) {
		await page.goto(path);
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
		await page.locator('[data-figure="refund"]').waitFor();
		for (const name of TAX_OPEN[path]) {
			const button = page.getByRole("button", { name });
			await button.click();
			await expect(button).toHaveAttribute("aria-expanded", "true");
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

// The Simulator (#317) with a
// salary and What you own's EPF, a bank account and a house saved, retiring at 60 (EPF's benchmarks
// drawn), at 50 (EPF at 55 and 60) and at 80 (contributions stopping at 75). #318 adds an amount to
// compare with on the chart, and what's in it with one entry's what-ifs open. The page never scrolls
// sideways, nothing in its main runs past the page, nothing in it is cut off, and the chart's labels
// never overlap or run past the chart (QA318-9).
test("the Simulator at 314px, 200%, in both languages: its chart and entries stay in view at each retirement age (#317)", async ({
	page,
}) => {
	test.setTimeout(2 * 60_000);
	await page.setViewportSize({ width: 314, height: 900 });
	await setTextSize(page, 200);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await seedSimulator(page);
	const problems: string[] = [];
	for (const retire of [60, 50, 80] as const)
		for (const path of ["/simulator", "/ms/simulator"] as const) {
			// On the page first, so the write lands in its storage (CR317-16), then read again.
			await page.goto(path);
			await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
				"petawang-simulator",
				// With an amount to compare with, marked on the chart (#318).
				JSON.stringify({ version: 2, retire, compare: 30_000_000 }),
			] as const);
			await page.reload();
			await page.locator('[data-chart="projection"]').waitFor();
			// What's in it, with the bank account's what-ifs open (#318).
			await page.locator('[data-row="2"] button').click();
			await page
				.locator('[data-row="2"] [data-what-if="rate"]')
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
