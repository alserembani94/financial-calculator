// What you own in a real browser (#307), for what only one can check: amounts kept whole on a line,
// the split's bar to scale, typing where a click lands, and two tabs at once. And one short journey
// through the page in each language. Large text on phones is in what-you-own-large-text.spec.ts, and
// contrast and names in what-you-own-axe.spec.ts.
//
// What the page says, works out and saves is checked in src/what-you-own: a figure, a form's rule or
// a link's details belongs in the screen tests there (docs/testing.md). Elsewhere: the rows
// (what-you-own-rows.spec.ts). The way here from Tools is in SiteHeader.test.tsx and SiteMenu.test.tsx.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { fixClock, forbidOffsite, SALARY_KEY, sideways, stored } from "./page";
import { atRest } from "./settle";
import {
	add,
	addGold,
	KEY,
	LANGS,
	midAmount,
	NW,
	NW_ITEMS,
	NW_LINES,
	seedCommitments,
	seedItems,
	seedSalary,
	tileName,
	total,
	WORDS,
	wrapsIn,
} from "./what-you-own";

/** The table's rows as a screen reader has them: a value's own label in the stacked form is hidden. */
const rows = (page: Page, list: string) =>
	page
		.getByRole("region", { name: list })
		.locator("[data-row]")
		.evaluateAll((items) =>
			items.map((row) =>
				[...row.querySelectorAll("th, td")]
					.map((cell) => {
						const copy = cell.cloneNode(true) as HTMLElement;
						for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
							hidden.remove();
						return copy.textContent;
					})
					.join(" ")
					.replaceAll("\u2060", "")
					.replace(/\s+/g, " ")
					.trim(),
			),
		);

for (const [lang, width] of [
	["en", 1280],
	["ms", 390],
] as const)
	test(`${WORDS[lang].path} at ${width}px: add, edit and remove, and a reload keeps the list`, {
		tag: "@safari",
	}, async ({ page }) => {
		const W = WORDS[lang];
		const offsite = forbidOffsite(page);
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await expect(page).toHaveTitle(W.title);
		expect(await total(page)).toBe("0");

		await add(page, W, W.bank, "12500.50", { name: "Maybank" });
		await add(page, W, W.property, "450000", { label: W.valueThing });
		expect(await total(page)).toBe("46250050");
		// Gold as grams × a price a gram (#310): 20 × RM 512.40 = RM 10,248.00.
		await addGold(page, W, "20", "512.40", "RM\u00a010,248.00");
		await expect(page.getByRole("button", { name: W.add })).toBeFocused();
		expect(await total(page)).toBe("47274850");
		expect(await rows(page, W.list)).toEqual([
			// EPF is always listed, first (#311).
			`${W.epf} ${W.notEntered} ${W.edit("").trim()}`,
			`Maybank ${W.bank} ${W.asAt} RM 12,500.50 ${W.needsAge} ${W.edit("").trim()}`,
			`${W.gold} ${W.asAt} RM 10,248.00 ${W.needsAge} ${W.edit("").trim()} ${W.goldLine}`,
			`${W.property} ${W.asAt} RM 450,000.00 ${W.noLoan} ${W.edit("").trim()}`,
		]);
		// Edit the bank account: focus comes back to its Edit.
		await page.getByRole("button", { name: W.edit("Maybank") }).click();
		const form = page.getByRole("dialog");
		await form.getByRole("textbox", { name: W.value }).fill("13000");
		await form.getByRole("button", { name: W.save }).click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		await expect(
			page.getByRole("button", { name: W.edit("Maybank") }),
		).toBeFocused();
		expect(await total(page)).toBe("47324800");

		// Remove the property: asked first, then gone.
		await page.getByRole("button", { name: W.edit(W.property) }).click();
		await page
			.getByRole("dialog")
			.getByRole("button", { name: W.remove(W.property) })
			.click();
		await page
			.getByRole("dialog")
			.getByRole("button", { name: W.yes, exact: true })
			.click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		// From lg Add is above the list, so the entry nearest the one removed takes focus (#524).
		await expect(
			page.getByRole("button", {
				name: width >= 1160 ? W.edit(W.gold) : W.add,
			}),
		).toBeFocused();
		expect(await total(page)).toBe("2324800");

		await page.reload();
		await page.getByRole("heading", { level: 1 }).waitFor();
		expect(await rows(page, W.list)).toEqual([
			`${W.epf} ${W.notEntered} ${W.edit("").trim()}`,
			`Maybank ${W.bank} ${W.asAt} RM 13,000.00 ${W.needsAge} ${W.edit("").trim()}`,
			`${W.gold} ${W.asAt} RM 10,248.00 ${W.needsAge} ${W.edit("").trim()} ${W.goldLine}`,
		]);
		expect(await total(page)).toBe("2324800");
		expect(await stored(page, KEY)).toEqual({
			version: 5,
			items: [
				{
					id: 1,
					kind: "bank",
					name: "Maybank",
					asAt: "2026-12",
					value: 1_300_000,
				},
				// Kept as decimal strings, as read: no value of its own.
				{
					id: 3,
					kind: "gold",
					name: "",
					asAt: "2026-12",
					units: "20",
					price: "512.4",
				},
			],
		});
		expect(await sideways(page)).toBe(0);
		expect(offsite).toEqual([]);
	});

test("at 390px, a units × price error keeps each amount whole on a line where it fits, in both languages (PM310-1)", async ({
	page,
}) => {
	await fixClock(page);
	await page.setViewportSize({ width: 390, height: 900 });
	await seedItems(page, []);
	for (const lang of LANGS) {
		const W = WORDS[lang];
		await page.goto(W.path);
		await page.evaluate(() => document.fonts.ready);
		await page.getByRole("button", { name: W.add }).click();
		const sheet = page.getByRole("dialog");
		await sheet.getByRole("button", { name: tileName(W.shares) }).click();
		await atRest(page);
		await sheet
			.getByRole("textbox", { name: W.units, exact: true })
			.fill("10000000");
		await sheet.getByRole("textbox", { name: W.priceUnit }).fill("10.0001");
		await sheet.getByRole("button", { name: W.save }).click();
		await atRest(page);
		const error = '[role="dialog"] .text-negative';
		// The message wraps, at a space: the price's column is half the form's width.
		const wraps = await wrapsIn(page, error);
		expect(wraps.length, `${lang}: the message wraps`).toBeGreaterThan(0);
		expect(
			wraps.filter((wrap) => wrap.includes(",|") || midAmount(wrap)),
			`${lang}: no amount is broken`,
		).toEqual([]);
		// Positive control: without the amounts kept whole, the line breaks inside one, after a
		// comma, as before this fix.
		await page.locator(`${error} .inline-block`).evaluateAll((spans) => {
			for (const span of spans) span.classList.remove("inline-block");
		});
		expect(
			(await wrapsIn(page, error)).filter((wrap) => wrap.includes(",|")),
			`${lang}: the check sees an amount broken in two`,
		).not.toEqual([]);
		await page.keyboard.press("Escape");
		await expect(page.getByRole("dialog")).toHaveCount(0);
	}
});

test("two tabs: what each adds is kept, and what Clear saved details cleared in one stays gone in the other (CR307-2, QA307-2)", async ({
	context,
}) => {
	const W = WORDS.en;
	const [a, b] = [await context.newPage(), await context.newPage()];
	for (const page of [a, b]) {
		await fixClock(page);
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
	}
	// The tab being used is brought to the front: the browser slows one in the background to
	// seconds a step.
	// Tab B adds while tab A is open: A shows it, and what A adds keeps it.
	await b.bringToFront();
	await add(b, W, W.bank, "100", { name: "From B" });
	await expect(
		a.getByRole("region", { name: W.list, exact: true }),
	).toContainText("From B");
	await a.bringToFront();
	await add(a, W, W.bank, "200", { name: "From A" });
	expect(
		(await stored(b, KEY)).items.map(
			({ id, name }: { id: number; name: string }) => [id, name],
		),
	).toEqual([
		[1, "From B"],
		[2, "From A"],
	]);
	await expect(
		b.getByRole("region", { name: W.list, exact: true }),
	).toContainText("From A");
	await b.bringToFront();
	// Tab B clears everything from Salary: tab A's list empties, and its next save adds only itself.
	await b.evaluate(
		([key, value]) => localStorage.setItem(key, value),
		[
			SALARY_KEY,
			JSON.stringify({
				salary: 500_000,
				age: 30,
				status: "single",
				children: 0,
				skbbk: true,
				zakat: false,
				wifeDeduction: false,
				savedOn: "2026-12-01",
			}),
		],
	);
	await b.goto(W.from);
	await b.getByRole("button", { name: "Clear saved details" }).click();
	await b
		.getByRole("group", {
			name: /^This clears everything Petawang keeps about you/,
		})
		.getByRole("button", { name: "Clear saved details" })
		.click();
	expect(await stored(b, KEY)).toBeNull();
	await expect(a.getByText(W.empty)).toBeVisible();
	await a.bringToFront();
	await add(a, W, W.property, "300", { name: "After", label: W.valueThing });
	expect(
		(await stored(a, KEY)).items.map(({ name }: { name: string }) => name),
	).toEqual(["After"]);
});

test("two tabs: EPF saved on What you own shows at once on Your map's EPF tile in the other (#311, #421)", async ({
	context,
}) => {
	const W = WORDS.en;
	const [map, own] = [await context.newPage(), await context.newPage()];
	for (const page of [map, own]) {
		await fixClock(page);
		await seedSalary(page, 30);
	}
	await map.goto(W.map);
	await own.goto(W.path);
	await own.getByRole("heading", { level: 1 }).waitFor();
	await own.getByRole("button", { name: W.epfEdit }).click();
	const form = own.getByRole("dialog");
	await form.getByRole("textbox", { name: W.persaraan }).fill("45000");
	await form.getByRole("textbox", { name: W.fleksibel }).fill("1000");
	await form.getByRole("button", { name: W.save }).click();
	await expect(own.getByRole("dialog")).toHaveCount(0);
	const tile = map.locator('[data-tile="retire"] [data-figure="retire"]');
	await expect(tile).toHaveAttribute("data-now", "4500000");
	// The tile's figure is What you own's Akaun Persaraan as it changes there.
	await own.getByRole("button", { name: W.epfEdit }).click();
	await own
		.getByRole("dialog")
		.getByRole("textbox", { name: W.persaraan })
		.fill("47000");
	await own.getByRole("dialog").getByRole("button", { name: W.save }).click();
	await expect(tile).toHaveAttribute("data-now", "4700000");
});

const said = (text: string) =>
	text.replaceAll("⁠", "").replace(/\s+/g, " ").trim();

/** A region's text as it's heard: what's hidden from screen readers left out, each part apart. */
const readRegion = (page: Page, name: string) =>
	page.getByRole("region", { name, exact: true }).evaluate((el) => {
		const copy = el.cloneNode(true) as HTMLElement;
		// The figure's announcement of a change, heard once, isn't part of what it says.
		for (const hidden of copy.querySelectorAll(
			'[aria-hidden="true"], [role="status"]',
		))
			hidden.remove();
		for (const part of copy.querySelectorAll("span, p, li, div, h2, a"))
			part.append(" ");
		return copy.textContent ?? "";
	});

test("the split's bar is to scale (#312)", async ({ page }) => {
	const N = NW.en;
	await fixClock(page);
	await seedSalary(page, 30);
	await seedItems(page, NW_ITEMS);
	await seedCommitments(page, NW_LINES);
	for (const width of [390, 1280] as const) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto(WORDS.en.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		// The bar's segments, each as wide as its share.
		const widths = await page
			.getByRole("region", { name: N.split })
			.locator("[role=img] [data-group]")
			.evaluateAll((segments) =>
				segments.map((segment) => segment.getBoundingClientRect().width),
			);
		const whole = widths.reduce((sum, w) => sum + w, 0);
		expect(widths.map((w) => Math.round((w / whole) * 100))).toEqual([
			3, 2, 10, 85,
		]);
		expect(await sideways(page)).toBe(0);
	}
});

test("two tabs: a card saved on Commitments in one shows at once in what's owed and net worth in the other, which then adds to its list (#312)", async ({
	context,
}) => {
	const W = WORDS.en;
	const N = NW.en;
	const [own, lines] = [await context.newPage(), await context.newPage()];
	for (const page of [own, lines]) await fixClock(page);
	await own.goto(W.path);
	await own.getByRole("heading", { level: 1 }).waitFor();
	await lines.goto(N.commitments);
	await lines.bringToFront();
	await lines.getByRole("button", { name: N.addCommitment }).click();
	await lines
		.getByRole("dialog")
		.getByRole("button", { name: N.card, exact: true })
		.click();
	await lines
		.getByRole("dialog")
		.getByRole("textbox", { name: N.cardAmount })
		.fill("3000");
	await lines
		.getByRole("dialog")
		.getByRole("button", { name: N.saveCommitment })
		.click();
	await expect(lines.getByRole("dialog")).toHaveCount(0);
	await expect
		.poll(async () => said(await readRegion(own, N.owe)))
		.toBe(
			`${N.owe} RM 3,000.00 ${N.card} RM 3,000.00 Change these on Commitments`,
		);
	expect(said(await readRegion(own, N.hero))).toBe(
		`${N.hero} -RM 3,000.00 What you own RM 0.00, minus what you owe RM 3,000.00 Without EPF -RM 3,000.00 ${N.negative}`,
	);
	// Then this tab adds what it owns: net worth counts both.
	await own.bringToFront();
	await add(own, W, W.bank, "5000");
	expect(said(await readRegion(own, N.hero))).toBe(
		`${N.hero} RM 2,000.00 What you own RM 5,000.00, minus what you owe RM 3,000.00 Without EPF RM 2,000.00`,
	);
});

test("a click and typing in a new EPF item's account keeps every digit, and a minus sign stays with its error (#436)", async ({
	page,
}) => {
	const W = WORDS.en;
	const offsite = forbidOffsite(page);
	await fixClock(page);
	await seedSalary(page, 30);
	await page.setViewportSize({ width: 390, height: 900 });
	await page.goto(W.path);
	await page.getByRole("region", { name: W.list, exact: true }).waitFor();
	await page.getByRole("button", { name: W.epfEdit }).click();
	const epf = page.getByRole("dialog");
	// A click, not Tab: Tab selects the text, a click leaves the caret where it lands.
	const persaraan = epf.getByRole("textbox", { name: W.persaraan });
	await expect(persaraan).toHaveValue("");
	await persaraan.click();
	await page.keyboard.type("68000");
	await expect(persaraan).toHaveValue("68000");
	const sejahtera = epf.getByRole("textbox", { name: W.sejahtera });
	await sejahtera.click();
	await page.keyboard.type("-500");
	await expect(sejahtera).toHaveValue("-500");
	await epf.getByRole("button", { name: W.save }).click();
	await expect(epf.getByText(W.errorNegative, { exact: true })).toBeVisible();
	await expect(sejahtera).toBeFocused();
	await expect(persaraan).toHaveValue("RM\u00a068,000.00");
	expect(await stored(page, KEY)).toBeNull();
	// Put right, it saves every digit typed.
	await sejahtera.fill("500");
	await epf.getByRole("button", { name: W.save }).click();
	await expect(page.getByRole("dialog")).toHaveCount(0);
	const item = (await stored(page, KEY)).items.find(
		(each: { kind: string }) => each.kind === "epf",
	);
	expect(item.epf).toEqual({
		persaraan: 6_800_000,
		sejahtera: 50_000,
		fleksibel: 0,
	});
	expect(offsite).toEqual([]);
});
