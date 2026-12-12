// What you own in a real browser (#307), in English and Malay: reached from the Tools card on
// laptop and from the Menu drawer's Tools tile on a phone; adding a bank account, a property and
// gold as grams × a price a gram (#310) through the picker, editing one, removing another, and a
// reload keeping the list; the total on
// the right from laptop width; axe in light and dark with items, the picker and a form showing its
// errors; and nothing running sideways or clipped at 320px and 375px with 200% text. The header's
// one row and the Tools menu's cards are site-header.spec.ts's and site-menu.spec.ts's.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
	clippedIn,
	forbidOffsite,
	runsPast,
	SALARY_KEY,
	setTextSize,
	sideways,
	THEME_KEY,
} from "./page";

const KEY = "petawang-what-you-own";

const WORDS = {
	en: {
		path: "/what-you-own",
		from: "/salary",
		title: "What you own · Petawang",
		heading: "What you own",
		tools: "Tools",
		card: "What you own",
		menu: "Menu",
		total: "Total of what you own",
		list: "What you own",
		add: "Add what you own",
		picker: "What do you want to add?",
		bank: "Bank account",
		property: "Property",
		gold: "Gold",
		epf: "EPF",
		grams: "Grams",
		priceGram: "Price a gram",
		unitsTotal: "Total",
		goldLine: "20 g at RM 512.40 a gram",
		shares: "Shares, ETFs or REITs",
		units: "Units",
		priceUnit: "Price a unit",
		errorNotNumber: "Please enter a number, such as 20 or 12.5.",
		name: "Name (optional)",
		value: "Value",
		valueThing: "What it would sell for today",
		month: "Month",
		save: "Save",
		edit: (name: string) => `Edit ${name}`,
		remove: (name: string) => `Remove ${name}`,
		yes: "Remove",
		errorEmpty: "Please enter the value.",
		asAt: "As at December 2026",
	},
	ms: {
		path: "/ms/what-you-own",
		from: "/ms/salary",
		title: "Harta anda · Petawang",
		heading: "Harta anda",
		tools: "Alatan",
		card: "Harta anda",
		menu: "Menu",
		total: "Jumlah harta anda",
		list: "Harta anda",
		add: "Tambah harta",
		picker: "Apa yang anda mahu tambah?",
		bank: "Akaun bank",
		property: "Hartanah",
		gold: "Emas",
		epf: "KWSP",
		grams: "Gram",
		priceGram: "Harga segram",
		unitsTotal: "Jumlah",
		goldLine: "20 g pada harga RM 512.40 segram",
		shares: "Saham, ETF atau REIT",
		units: "Unit",
		priceUnit: "Harga seunit",
		errorNotNumber: "Sila masukkan nombor, contohnya 20 atau 12.5.",
		name: "Nama (pilihan)",
		value: "Nilai",
		valueThing: "Harga jualannya hari ini",
		month: "Bulan",
		save: "Simpan",
		edit: (name: string) => `Ubah ${name}`,
		remove: (name: string) => `Buang ${name}`,
		yes: "Buang",
		errorEmpty: "Sila masukkan nilai.",
		asAt: "Pada Disember 2026",
	},
} as const;
type Lang = keyof typeof WORDS;
const LANGS = Object.keys(WORDS) as Lang[];

/**
 * A picker tile, by its kind's name: its name for screen readers is the kind's name, then its
 * line (QA307-4).
 */
const tileName = (kind: string) =>
	new RegExp(`^${kind.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} `);

/** The browser's clock, fixed: "as at" starts on this month. */
const fixClock = (page: Page) =>
	page.clock.setFixedTime(new Date("2026-12-10T09:00:00"));

/** Saved items, on the first load only, so a reload reads what the page saved. */
async function seedItems(page: Page, items: Record<string, unknown>[]) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("own-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("own-seeded", "1");
			}
		},
		[KEY, JSON.stringify({ version: 1, items })],
	);
}

const total = (page: Page) =>
	page.locator('[data-figure="own"]').getAttribute("data-sen");
const stored = (page: Page) =>
	page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), KEY);
const rows = (page: Page, list: string) =>
	page
		.getByRole("region", { name: list })
		.getByRole("listitem")
		.evaluateAll((items) =>
			items.map((li) =>
				(li as HTMLElement).innerText.replace(/\s+/g, " ").trim(),
			),
		);

const AXE = readFileSync(
	join(import.meta.dirname, "../node_modules/axe-core/axe.min.js"),
	"utf8",
);
/**
 * axe's WCAG A and AA violations on the page as it stands, and its best practices, as "rule
 * (count)". The label-and-content rule is axe's experimental one, so it's turned on by name: a
 * control's name holds the text it shows (QA307-4).
 */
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
				values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"],
			},
			rules: { "label-content-name-mismatch": { enabled: true } },
		});
		return result.violations.map((v) => `${v.id} (${v.nodes.length})`);
	});
const atRest = async (page: Page) => {
	await page.mouse.move(0, 0);
	await page.waitForFunction(() =>
		document.getAnimations().every((a) => a.playState !== "running"),
	);
};

/**
 * Where the text of each element matching `selector` wraps onto a new line: "before|after", four
 * characters each side. An amount should wrap only after a thousands comma, never between two of
 * its digits (QA307-5).
 */
const wrapsIn = (page: Page, selector: string) =>
	page.locator(selector).evaluateAll((elements) =>
		elements.flatMap((element) => {
			const chars: { ch: string; top: number }[] = [];
			const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
			for (let node = walker.nextNode(); node; node = walker.nextNode()) {
				const text = node.textContent ?? "";
				for (let i = 0; i < text.length; i++) {
					const range = document.createRange();
					range.setStart(node, i);
					range.setEnd(node, i + 1);
					const rect = range.getClientRects()[0];
					if (rect && rect.width > 0)
						chars.push({ ch: text[i], top: rect.top });
				}
			}
			const wraps: string[] = [];
			for (let i = 1; i < chars.length; i++)
				if (chars[i].top > chars[i - 1].top + 2)
					wraps.push(
						`${chars
							.slice(Math.max(0, i - 4), i)
							.map(({ ch }) => ch)
							.join("")}|${chars
							.slice(i, i + 4)
							.map(({ ch }) => ch)
							.join("")}`,
					);
			return wraps;
		}),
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

/** A wrap between two of an amount's digits, or a digit and its decimal point. */
const midAmount = (wrap: string) => /[\d.]\|[\d.]/.test(wrap);

/** Adds gold through the picker: grams and a price a gram, with the total shown as they're typed. */
async function addGold(
	page: Page,
	W: (typeof WORDS)[Lang],
	grams: string,
	price: string,
	total: string,
) {
	await page.getByRole("button", { name: W.add }).click();
	const sheet = page.getByRole("dialog");
	await sheet.getByRole("button", { name: tileName(W.gold) }).click();
	await expect(sheet).toHaveAccessibleName(W.gold);
	await expect(sheet.getByRole("textbox", { name: W.name })).toBeFocused();
	await sheet.getByRole("textbox", { name: W.grams, exact: true }).fill(grams);
	await sheet.getByRole("textbox", { name: W.priceGram }).fill(price);
	await expect(sheet.locator('[data-figure="total"]')).toHaveText(
		`${W.unitsTotal}${total}`,
	);
	await sheet.getByRole("button", { name: W.save }).click();
	await expect(page.getByRole("dialog")).toHaveCount(0);
}

/** Adds an item through the picker: its tile, a name if given, and its value. */
async function add(
	page: Page,
	W: (typeof WORDS)[Lang],
	tile: string,
	value: string,
	{ name, label = W.value }: { name?: string; label?: string } = {},
) {
	await page.getByRole("button", { name: W.add }).click();
	const sheet = page.getByRole("dialog");
	await expect(sheet).toHaveAccessibleName(W.picker);
	await sheet.getByRole("button", { name: tileName(tile) }).click();
	await expect(sheet).toHaveAccessibleName(tile);
	await expect(sheet.getByRole("textbox", { name: W.name })).toBeFocused();
	if (name) await page.keyboard.type(name);
	await sheet.getByRole("textbox", { name: label }).fill(value);
	await sheet.getByRole("button", { name: W.save }).click();
	await expect(page.getByRole("dialog")).toHaveCount(0);
}

for (const lang of LANGS)
	for (const width of [390, 1280] as const)
		test(`${WORDS[lang].path} at ${width}px: from Tools, add, edit and remove, and a reload keeps the list`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			const offsite = forbidOffsite(page);
			await fixClock(page);
			await page.setViewportSize({ width, height: 900 });
			await page.goto(W.from);
			await page.getByRole("heading", { level: 1 }).waitFor();
			if (width >= 1160) {
				// The laptop header's Tools menu: What you own's card.
				await page
					.getByRole("banner")
					.getByRole("button", { name: W.tools })
					.click();
				await page
					.getByRole("menu", { name: W.tools })
					.getByRole("menuitem", { name: W.card })
					.click();
			} else {
				// The phone's Menu drawer: the Tools group's tile.
				await page
					.getByRole("banner")
					.getByRole("button", { name: W.menu, exact: true })
					.click();
				await page
					.getByRole("dialog", { name: W.menu })
					.getByRole("list", { name: W.tools })
					.getByRole("link", { name: new RegExp(`^${W.card}`) })
					.click();
			}
			await expect(page).toHaveURL(new RegExp(`${W.path}$`));
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				W.heading,
			);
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
				`Maybank ${W.bank} ${W.asAt} RM 12,500.50 ${W.edit("").trim()}`,
				`${W.gold} ${W.goldLine} ${W.asAt} RM 10,248.00 ${W.edit("").trim()}`,
				`${W.property} ${W.asAt} RM 450,000.00 ${W.edit("").trim()}`,
			]);
			// Only EPF can't be picked yet (#311).
			await page.getByRole("button", { name: W.add }).click();
			await expect(
				page.getByRole("dialog").getByRole("button", { name: tileName(W.epf) }),
			).toBeDisabled();
			await expect(
				page
					.getByRole("dialog")
					.getByRole("button", { name: tileName(W.gold) }),
			).toBeEnabled();
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await expect(page.getByRole("button", { name: W.add })).toBeFocused();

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

			// Remove the property: asked first, then gone, focus on Add.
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
			await expect(page.getByRole("button", { name: W.add })).toBeFocused();
			expect(await total(page)).toBe("2324800");

			await page.reload();
			await page.getByRole("heading", { level: 1 }).waitFor();
			expect(await rows(page, W.list)).toEqual([
				`Maybank ${W.bank} ${W.asAt} RM 13,000.00 ${W.edit("").trim()}`,
				`${W.gold} ${W.goldLine} ${W.asAt} RM 10,248.00 ${W.edit("").trim()}`,
			]);
			expect(await total(page)).toBe("2324800");
			expect(await stored(page)).toEqual({
				version: 1,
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

for (const lang of LANGS)
	test(`${WORDS[lang].path}: from laptop width, the list on the left and the total on the right, level with the top`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		await fixClock(page);
		await seedItems(page, [
			{ id: 1, kind: "bank", name: "", asAt: "2026-12", value: 100_000 },
		]);
		for (const width of [1160, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(W.path);
			const hero = await page
				.getByRole("region", { name: W.total })
				.boundingBox();
			const list = await page
				.getByRole("region", { name: W.list, exact: true })
				.boundingBox();
			const h1 = await page.getByRole("heading", { level: 1 }).boundingBox();
			if (!hero || !list || !h1) throw new Error("not on the page");
			expect(hero.x, `${width}`).toBeGreaterThan(list.x + list.width);
			expect(hero.y, `${width}`).toBeLessThanOrEqual(h1.y + h1.height);
			expect(list.y, `${width}`).toBeGreaterThan(h1.y + h1.height);
			expect(await sideways(page), `${width}`).toBe(0);
		}
		// On a phone, one column: the total, then the list.
		await page.setViewportSize({ width: 390, height: 900 });
		await page.goto(W.path);
		const hero = await page
			.getByRole("region", { name: W.total })
			.boundingBox();
		const list = await page
			.getByRole("region", { name: W.list, exact: true })
			.boundingBox();
		if (!hero || !list) throw new Error("not on the page");
		expect(list.y).toBeGreaterThan(hero.y + hero.height);
	});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark, empty, with items, the picker and a form with its error`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		for (const theme of ["light", "dark"] as const) {
			// axe is injected as a script, which the policy blocks: this context bypasses it.
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await fixClock(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.addScriptTag({ content: AXE });
			await atRest(page);
			expect(await axeViolations(page), `${theme} empty`).toEqual([]);
			await add(page, W, W.bank, "500", { name: "Maybank" });
			await add(page, W, W.property, "450000", { label: W.valueThing });
			await addGold(page, W, "20", "512.40", "RM\u00a010,248.00");
			await atRest(page);
			expect(await axeViolations(page), `${theme} items`).toEqual([]);
			await page.getByRole("button", { name: W.add }).click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} picker`).toEqual([]);
			await page
				.getByRole("dialog")
				.getByRole("button", { name: tileName(W.bank) })
				.click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.save })
				.click();
			await expect(
				page.getByRole("dialog").getByText(W.errorEmpty),
			).toBeVisible();
			await atRest(page);
			expect(await axeViolations(page), `${theme} form`).toEqual([]);
			// Gold's form, with its errors (#310).
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.getByRole("button", { name: W.add }).click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: tileName(W.gold) })
				.click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.save })
				.click();
			await expect(
				page.getByRole("dialog").getByText(W.errorNotNumber),
			).toHaveCount(2);
			await atRest(page);
			expect(await axeViolations(page), `${theme} gold form`).toEqual([]);
			await context.close();
		}
	});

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
];

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: the list, the total, the picker and a form with its errors stay in view, in both languages`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedItems(page, LONG);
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
			// The total of all four: RM 399,999,999.99.
			expect(await total(page)).toBe("39999999999");
			await check("list");
			for (const run of await textPast(page, "main li", "li"))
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
					await textPast(page, "main li", "li"),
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
	// Tab B adds while tab A is open: A shows it, and what A adds keeps it.
	await add(b, W, W.bank, "100", { name: "From B" });
	await expect(
		a.getByRole("region", { name: W.list, exact: true }),
	).toContainText("From B");
	await add(a, W, W.bank, "200", { name: "From A" });
	expect(
		(await stored(b)).items.map(
			({ id, name }: { id: number; name: string }) => [id, name],
		),
	).toEqual([
		[1, "From B"],
		[2, "From A"],
	]);
	await expect(
		b.getByRole("region", { name: W.list, exact: true }),
	).toContainText("From A");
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
	expect(await stored(b)).toBeNull();
	await expect(a.getByText(/^Nothing added yet/)).toBeVisible();
	await add(a, W, W.property, "300", { name: "After", label: W.valueThing });
	expect(
		(await stored(a)).items.map(({ name }: { name: string }) => name),
	).toEqual(["After"]);
});
