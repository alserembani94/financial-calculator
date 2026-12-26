// What you own at 320px and 375px with 200% text, in both languages: nothing runs off sideways or is
// clipped, and amounts break only after a comma.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
	clippedIn,
	fixClock,
	runsPast,
	SALARY_KEY,
	seedOnce,
	setTextSize,
	sideways,
} from "./page";
import { atRest } from "./settle";
import {
	CURRENT_ITEMS,
	CW,
	LANGS,
	LINKED,
	LINKED_LINES,
	MW,
	MW_ITEMS,
	midAmount,
	NW,
	PJ,
	PROJECTED_ITEMS,
	PW,
	salaryAt,
	seedCommitments,
	seedCurrent,
	seedItems,
	seedProjected,
	seedSalary,
	seedShared,
	tileName,
	total,
	WORDS,
	wrapsIn,
} from "./what-you-own";

/**
 * Salary's saved age changed, the rest of its record kept, as Salary's own save keeps it: its
 * savingsNow is EPF's figure written through (CR311-2), and a record without it reads as the
 * figure emptied.
 */
const ageTo = (page: Page, age: number) =>
	page.evaluate(
		([key, to]) =>
			localStorage.setItem(
				key,
				JSON.stringify({
					...JSON.parse(localStorage.getItem(key) ?? "{}"),
					age: to,
				}),
			),
		[SALARY_KEY, age] as const,
	);

/**
 * Text that runs past the box it sits in (QA310-1): each line of each text node under `root`, by
 * its own range's rectangles, against the nearest `box` it's in. An element's own box doesn't
 * show this: a figure that can't wrap overflows its span while the span stays inside its row, so
 * `runsPast` and `clippedIn` miss it. Each as `"its first 30 characters" past by Npx`.
 */
const textPast = (page: Page, root: string, box: string) =>
	page.evaluate(
		([root, box]) => {
			const past: string[] = [];
			for (const scope of document.querySelectorAll(root)) {
				const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
				for (let node = walker.nextNode(); node; node = walker.nextNode()) {
					// Words for screen readers alone are clipped to a pixel, never seen (#309).
					if (node.parentElement?.closest(".sr-only")) continue;
					const edge = node.parentElement
						?.closest(box)
						?.getBoundingClientRect();
					if (!edge) continue;
					const range = document.createRange();
					range.selectNodeContents(node);
					for (const line of range.getClientRects()) {
						const by = Math.max(line.right - edge.right, edge.left - line.left);
						if (line.width > 0 && by > 0.5)
							past.push(
								`"${(node.textContent ?? "").slice(0, 30)}" past by ${Math.round(by)}px`,
							);
					}
				}
			}
			return past;
		},
		[root, box] as const,
	);

/** The boxes a form's text sits in: a field, the Total's line, else the form. */
const FORM_BOXES = ':has(> input), [data-figure="total"], form';

/** The largest values, with long names: the widest the list and total get. */
const LONG = [
	{
		id: 1,
		kind: "property",
		name: "Rumah teres dua tingkat di Seremban",
		asAt: "2026-09",
		value: 10_000_000_000,
	},
	{
		id: 2,
		kind: "other",
		name: "Barang kemas pusaka keluarga",
		asAt: "2016-01",
		value: 9_999_999_999,
	},
	// The longest units and price lines (#310), each at the most an item takes.
	{
		id: 3,
		kind: "shares",
		name: "",
		asAt: "2026-12",
		// The longest units a line shows within the most: 9,999,999,999.9999 × RM 0.01 (QA310-1).
		units: "9999999999.9999",
		price: "0.01",
	},
	{
		id: 4,
		kind: "gold",
		name: "",
		asAt: "2026-12",
		units: "1",
		price: "99999999.9999",
	},
	// EPF at the most each account, the voluntary amount and i-Invest take (#311).
	{
		id: 5,
		kind: "epf",
		name: "",
		asAt: "2026-12",
		epf: {
			persaraan: 500_000_000,
			sejahtera: 500_000_000,
			fleksibel: 500_000_000,
		},
		enteredOn: "2026-12-01",
		monthly: 10_000_000,
		route: "simpan",
		invest: { value: 10_000_000_000, asAt: "2016-01" },
	},
];

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: the list, the total, the picker and a form with its errors stay in view, in both languages`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedItems(page, LONG);
		await seedSalary(page, 30);
		const wide: string[] = [];
		const amountWraps: string[] = [];
		for (const lang of LANGS) {
			const W = WORDS[lang];
			await page.goto(W.path);
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${W.path} ${at}: sideways by ${by}px`);
				for (const el of await runsPast(page, "main *", "main"))
					wide.push(`${W.path} ${at}: ${el}`);
				for (const el of await runsPast(page))
					wide.push(`${W.path} ${at}: ${el}`);
				for (const el of await clippedIn(page))
					wide.push(`${W.path} ${at}: clipped ${el}`);
				for (const el of await clippedIn(page, "main"))
					wide.push(`${W.path} ${at}: clipped ${el}`);
			};
			// The total of all five, i-Invest's units once: RM 514,999,999.99.
			expect(await total(page)).toBe("51499999999");
			await check("list");
			for (const run of await textPast(
				page,
				"main li, main [data-row]",
				"li, th, td",
			))
				wide.push(`${W.path} list: ${run}`);
			// Positive control: the units lines as they were, with no break offered after a comma,
			// run out of their row at 320px, and this check sees it (QA310-1). Reloaded below.
			if (width === 320) {
				await page.locator("[data-units]").evaluateAll((lines) => {
					for (const line of lines) {
						const text = line.textContent;
						line.textContent = text;
					}
				});
				expect(
					await textPast(page, "main li, main [data-row]", "li, th, td"),
					"the check sees a units line that can't wrap",
				).not.toEqual([]);
				await page.reload();
				await page.getByRole("region", { name: W.list, exact: true }).waitFor();
				await page.evaluate(() => document.fonts.ready);
			}
			const rowWraps = await wrapsIn(
				page,
				'[data-figure="value"], [data-units]',
			);
			amountWraps.push(...rowWraps);
			for (const wrap of rowWraps.filter(midAmount))
				wide.push(
					`${W.path} list: an amount wraps inside a digit group, ${wrap}`,
				);
			await page.getByRole("button", { name: W.add }).click();
			await page.getByRole("dialog").waitFor();
			await atRest(page);
			await check("picker");
			// Every note open (#309): the longest is a register's link, in Malay with its language.
			const noteButtons = page
				.getByRole("dialog")
				.locator("button[aria-expanded]");
			await expect(noteButtons).not.toHaveCount(0);
			for (const button of await noteButtons.all()) await button.click();
			await expect(
				page.getByRole("dialog").locator('button[aria-expanded="true"]'),
			).toHaveCount(await noteButtons.count());
			await atRest(page);
			await check("picker, notes open");
			for (const run of await textPast(page, "[role=dialog] li", "li"))
				wide.push(`${W.path} picker, notes open: ${run}`);
			await page
				.getByRole("dialog")
				.getByRole("button", { name: tileName(W.property) })
				.click();
			await atRest(page);
			await page
				.getByRole("dialog")
				.getByRole("textbox", { name: W.valueThing })
				.fill("100000000.01");
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.save })
				.click();
			await atRest(page);
			await check("form, too large");
			for (const run of await textPast(page, "[role=dialog] form", FORM_BOXES))
				wide.push(`${W.path} form, too large: ${run}`);
			const errorWraps = await wrapsIn(page, '[role="dialog"] .text-negative');
			amountWraps.push(...errorWraps);
			for (const wrap of errorWraps.filter(midAmount))
				wide.push(
					`${W.path} form: the amount wraps inside a digit group, ${wrap}`,
				);
			// Shares' form, with units × price over the most, quoted under the price (#310).
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.getByRole("button", { name: W.add }).click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: tileName(W.shares) })
				.click();
			await atRest(page);
			await page
				.getByRole("dialog")
				.getByRole("textbox", { name: W.units, exact: true })
				.fill("9999999.9999");
			await page
				.getByRole("dialog")
				.getByRole("textbox", { name: W.priceUnit })
				.fill("99999999.9999");
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.save })
				.click();
			await atRest(page);
			await check("units form, too large");
			for (const run of await textPast(page, "[role=dialog] form", FORM_BOXES))
				wide.push(`${W.path} units form, too large: ${run}`);
			const unitsWraps = await wrapsIn(
				page,
				'[role="dialog"] .text-negative, [role="dialog"] [data-figure="total"]',
			);
			amountWraps.push(...unitsWraps);
			for (const wrap of unitsWraps.filter(midAmount))
				wide.push(
					`${W.path} units form: an amount wraps inside a digit group, ${wrap}`,
				);
			// The month's list open.
			await page
				.getByRole("dialog")
				.getByRole("button", { name: new RegExp(`${W.month}$`) })
				.click();
			await page.getByRole("listbox").waitFor();
			await atRest(page);
			await check("month list");
			await page.keyboard.press("Escape");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			// EPF's form (#311), each account and the voluntary amount over the most, the year's line.
			await page.getByRole("button", { name: W.epfEdit }).click();
			const epf = page.getByRole("dialog");
			await atRest(page);
			for (const account of [W.persaraan, W.sejahtera, W.fleksibel])
				await epf.getByRole("textbox", { name: account }).fill("5000000.01");
			await epf.getByRole("textbox", { name: W.monthly }).fill("9000");
			await expect(epf.getByText(W.yearLimit)).toBeVisible();
			await epf.getByRole("textbox", { name: W.invest }).fill("100000000.01");
			await epf.getByRole("button", { name: W.save }).click();
			await expect(epf.getByText(W.errorAccount)).toHaveCount(3);
			await atRest(page);
			await check("EPF form, too large");
			for (const run of await textPast(page, "[role=dialog] form", FORM_BOXES))
				wide.push(`${W.path} EPF form, too large: ${run}`);
			const epfWraps = await wrapsIn(
				page,
				'[role="dialog"] .text-negative, [role="dialog"] [data-figure="total"]',
			);
			amountWraps.push(...epfWraps);
			for (const wrap of epfWraps.filter(midAmount))
				wide.push(
					`${W.path} EPF form: an amount wraps inside a digit group, ${wrap}`,
				);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			// From 55: the list's EPF row in Akaun 55, with the note that KWSP moved the accounts.
			await ageTo(page, 56);
			await page.reload();
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			await expect(page.locator('[data-note="moved"]')).toBeVisible();
			await check("list from 55");
			for (const run of await textPast(
				page,
				"main li, main [data-row]",
				"li, th, td",
			))
				wide.push(`${W.path} list from 55: ${run}`);
			await ageTo(page, 30);
			await page.reload();
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			// An item's form, with Remove asking.
			await page.getByRole("button", { name: W.edit(LONG[0].name) }).click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.remove(LONG[0].name) })
				.click();
			await atRest(page);
			await check("remove");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
		}
		expect(wide).toEqual([]);
		// The check reached amounts that wrap: some wrap at this width, after a comma.
		expect(
			amountWraps.filter((wrap) => wrap.includes(",|")).length,
		).toBeGreaterThan(0);
	});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: net worth, the split and what's owed stay in view at their longest, amounts breaking only after a comma, in both languages (#312)`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 30);
		await seedItems(page, LONG);
		// The most Commitments keeps owed, on long names, and loans not counted.
		await seedCommitments(page, [
			...Array.from({ length: 18 }, (_, i) => ({
				id: i + 1,
				kind: "house",
				amount: 10_000_000,
				name: "Pinjaman perumahan kerajaan di Putrajaya",
				enteredIn: "2026-12",
				owed: 1_000_000_000,
			})),
			{
				id: 19,
				kind: "otherLoan",
				amount: 100,
				name: "",
				enteredIn: "2026-12",
			},
			{ id: 20, kind: "bnpl", amount: 100, name: "", enteredIn: "2026-12" },
		]);
		const wide: string[] = [];
		const amountWraps: string[] = [];
		for (const lang of LANGS) {
			const W = WORDS[lang];
			const N = NW[lang];
			await page.goto(W.path);
			await page.getByRole("region", { name: N.owe }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const by = await sideways(page);
			if (by > 0) wide.push(`${W.path}: sideways by ${by}px`);
			for (const el of await runsPast(page, "main *", "main"))
				wide.push(`${W.path}: ${el}`);
			for (const el of await clippedIn(page, "main"))
				wide.push(`${W.path}: clipped ${el}`);
			// Every card's text but the figure's own, which shrinks to fit, with its text for screen
			// readers, which is clipped on purpose.
			for (const root of [
				"main section:not([data-slot])",
				'[data-slot="result-figure"] > div',
			])
				for (const run of await textPast(page, root, "section"))
					wide.push(`${W.path}: ${run}`);
			const wraps = await wrapsIn(
				page,
				'[data-figure="own"], [data-figure="without-epf"], [data-figure^="group-"], [data-figure="owe"], [data-figure="owed"]',
			);
			amountWraps.push(...wraps);
			for (const wrap of wraps.filter(midAmount))
				wide.push(`${W.path}: an amount wraps inside a digit group, ${wrap}`);
			// The figures are the longest the page keeps: what you own RM 514,999,999.99, and what
			// you owe RM 180,000,000.00.
			expect(
				await page.locator('[data-figure="own"]').getAttribute("data-sen"),
			).toBe("51499999999");
			expect(
				await page.locator('[data-figure="owe"]').getAttribute("data-sen"),
			).toBe("18000000000");
		}
		expect(wide).toEqual([]);
		// The check reached amounts that wrap: some wrap at this width, after a comma.
		expect(
			amountWraps.filter((wrap) => wrap.includes(",|")).length,
		).toBeGreaterThan(0);
	});

/**
 * What runs past or is clipped in the page, in both languages, with "How it's worked out" open,
 * and any amount or ratio that wraps inside a digit group (#313).
 */
async function measuresPast(page: Page) {
	const wide: string[] = [];
	for (const lang of LANGS) {
		const W = WORDS[lang];
		const M = MW[lang];
		await page.goto(W.path);
		await page.getByRole("region", { name: M.months }).waitFor();
		await page.getByRole("button", { name: M.working }).click();
		await page.evaluate(() => document.fonts.ready);
		const by = await sideways(page);
		if (by > 0) wide.push(`${W.path}: sideways by ${by}px`);
		for (const el of await runsPast(page, "main *", "main"))
			wide.push(`${W.path}: ${el}`);
		for (const el of await clippedIn(page, "main"))
			wide.push(`${W.path}: clipped ${el}`);
		for (const run of await textPast(
			page,
			"main section:not([data-slot])",
			"section",
		))
			wide.push(`${W.path}: ${run}`);
		for (const run of await textPast(page, "main", "main"))
			wide.push(`${W.path}: ${run}`);
		for (const wrap of (
			await wrapsIn(
				page,
				'[data-figure="months"], [data-figure="take-home"], [data-figure="commitments"], [data-figure="saving"], [data-figure="left"], [data-figure="hero-left"], [data-figure="financial-ratio"], [data-figure="liquid-ratio"]',
			)
		).filter(midAmount))
			wide.push(`${W.path}: an amount wraps inside a digit group, ${wrap}`);
	}
	return wide;
}

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: the comparison cards and How it's worked out stay in view at their longest, amounts breaking only after a comma, in both languages (#313)`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 30);
		// The most a list keeps, all in the bank: months covered and the ratios at their longest.
		await seedItems(
			page,
			Array.from({ length: 50 }, (_, i) => ({
				id: i + 1,
				kind: "bank",
				name: "",
				asAt: "2026-12",
				value: 10_000_000_000,
			})),
		);
		// One card owing RM 0.01: the ratios at their longest.
		await seedCommitments(page, [
			{ id: 1, kind: "card", amount: 1, name: "", enteredIn: "2026-12" },
		]);
		expect(await measuresPast(page)).toEqual([]);
	});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: the month at its longest below zero, in the card and the hero, stays in view, in both languages (#313, CR313-4)`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		// A salary the deductions take nearly all of, so shares of what's left are at their longest.
		await seedOnce(
			page,
			SALARY_KEY,
			JSON.stringify({ ...salaryAt(30), salary: 20_000 }),
		);
		// EPF's voluntary contribution at its most, RM 100,000.00 a month: saving's share at its longest.
		await seedItems(page, [{ ...MW_ITEMS[0], monthly: 10_000_000 }]);
		// The most lines Commitments keeps, each at the most a month: RM 20,000,000.00 a month.
		await seedCommitments(
			page,
			Array.from({ length: 20 }, (_, i) => ({
				id: i + 1,
				kind: "house",
				amount: 100_000_000,
				name: "",
				enteredIn: "2026-12",
				owed: 1_000_000_000,
			})),
		);
		const wide = await measuresPast(page);
		for (const lang of LANGS) {
			await page.goto(WORDS[lang].path);
			const left = Number(
				await page.locator('[data-figure="left"]').getAttribute("data-sen"),
			);
			expect(left).toBeLessThan(-2_000_000_000);
			await expect(page.locator('[data-figure="hero-left"]')).toHaveAttribute(
				"data-sen",
				String(left),
			);
			await expect(page.locator('[data-note="over"]')).toBeVisible();
		}
		expect(wide).toEqual([]);
	});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: a shared, linked property's row and its form with the loan choice stay in view, in both languages (#314)`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedShared(page, LINKED);
		await seedCommitments(page, LINKED_LINES);
		const wide: string[] = [];
		for (const lang of LANGS) {
			const W = WORDS[lang];
			const P = PW[lang];
			await page.goto(W.path);
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${W.path} ${at}: sideways by ${by}px`);
				for (const el of await runsPast(page, "main *", "main"))
					wide.push(`${W.path} ${at}: ${el}`);
				for (const el of await runsPast(page))
					wide.push(`${W.path} ${at}: ${el}`);
				for (const el of await clippedIn(page))
					wide.push(`${W.path} ${at}: clipped ${el}`);
				for (const el of await clippedIn(page, "main"))
					wide.push(`${W.path} ${at}: clipped ${el}`);
			};
			await check("list");
			for (const run of await textPast(
				page,
				"main li, main [data-row]",
				"li, th, td",
			))
				wide.push(`${W.path} list: ${run}`);
			for (const wrap of (
				await wrapsIn(page, "[data-share], [data-after-loan]")
			).filter(midAmount))
				wide.push(
					`${W.path} list: an amount wraps inside a digit group, ${wrap}`,
				);
			await page
				.getByRole("button", {
					name: P.edit(LINKED[0].name, "RM 33,330,000.00"),
				})
				.click();
			await page.getByRole("radiogroup", { name: P.loanQuestion }).waitFor();
			await atRest(page);
			await check("form");
			for (const run of await textPast(page, "[role=dialog]", FORM_BOXES))
				wide.push(`${W.path} form: ${run}`);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
		}
		expect(wide).toEqual([]);
	});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: what keeps it current and the deposit's form stay in view, amounts breaking only after a comma, in both languages (#315)`, async ({
		page,
	}) => {
		await page.clock.setFixedTime(new Date("2027-01-05T09:00:00"));
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedCurrent(page, CURRENT_ITEMS);
		await seedSalary(page, 30);
		const wide: string[] = [];
		for (const lang of LANGS) {
			const W = WORDS[lang];
			const C = CW[lang];
			await page.goto(W.path);
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${W.path} ${at}: sideways by ${by}px`);
				for (const el of await runsPast(page, "main *", "main"))
					wide.push(`${W.path} ${at}: ${el}`);
				for (const el of await runsPast(page))
					wide.push(`${W.path} ${at}: ${el}`);
				for (const el of await clippedIn(page))
					wide.push(`${W.path} ${at}: clipped ${el}`);
				for (const el of await clippedIn(page, "main"))
					wide.push(`${W.path} ${at}: clipped ${el}`);
			};
			await check("list");
			for (const run of await textPast(
				page,
				"main li, main [data-row]",
				"li, th, td",
			))
				wide.push(`${W.path} list: ${run}`);
			for (const wrap of (await wrapsIn(page, '[data-line="paid-in"]')).filter(
				midAmount,
			))
				wide.push(
					`${W.path} list: an amount wraps inside a digit group, ${wrap}`,
				);
			await page
				.getByRole("button", {
					name: C.edit("Twelve-month deposit renewed", "RM 99,999,999.99"),
				})
				.click();
			const sheet = page.getByRole("dialog");
			await sheet.getByRole("textbox", { name: C.rateField }).fill("60");
			await sheet.getByRole("button", { name: W.save }).click();
			await atRest(page);
			await check("form");
			for (const run of await textPast(page, "[role=dialog]", FORM_BOXES))
				wide.push(`${W.path} form: ${run}`);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
		}
		expect(wide).toEqual([]);
	});

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: projections and the own rate's form stay in view, amounts breaking only after a comma, in both languages (#316)`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedProjected(page, PROJECTED_ITEMS);
		await seedSalary(page, 30);
		const wide: string[] = [];
		for (const lang of LANGS) {
			const W = WORDS[lang];
			const P = PJ[lang];
			await page.goto(W.path);
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${W.path} ${at}: sideways by ${by}px`);
				for (const el of await runsPast(page, "main *", "main"))
					wide.push(`${W.path} ${at}: ${el}`);
				for (const el of await runsPast(page))
					wide.push(`${W.path} ${at}: ${el}`);
				for (const el of await clippedIn(page))
					wide.push(`${W.path} ${at}: clipped ${el}`);
				for (const el of await clippedIn(page, "main"))
					wide.push(`${W.path} ${at}: clipped ${el}`);
			};
			await check("list");
			for (const run of await textPast(
				page,
				"main li, main [data-row]",
				"li, th, td",
			))
				wide.push(`${W.path} list: ${run}`);
			for (const wrap of (
				await wrapsIn(page, '[data-line="projection"]')
			).filter(midAmount))
				wide.push(
					`${W.path} list: an amount wraps inside a digit group, ${wrap}`,
				);
			await page
				.getByRole("button", { name: P.edit(P.asnb, "RM 20,000.00") })
				.click();
			const sheet = page.getByRole("dialog");
			await sheet.getByRole("textbox", { name: P.ownRate }).fill("1");
			await atRest(page);
			await check("form");
			for (const run of await textPast(page, "[role=dialog]", FORM_BOXES))
				wide.push(`${W.path} form: ${run}`);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
		}
		expect(wide).toEqual([]);
	});
