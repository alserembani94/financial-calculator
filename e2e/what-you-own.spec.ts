// What you own in a real browser (#307), in English and Malay: reached from the Tools card on
// laptop and from the Menu drawer's Tools tile on a phone; adding a bank account and a property
// through the picker, editing one, removing the other, and a reload keeping the list; the total on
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
		name: "Name (optional)",
		value: "Value",
		valueThing: "What it would sell for today",
		month: "Month",
		save: "Save",
		edit: (name: string) => `Edit ${name}`,
		remove: (name: string) => `Remove ${name}`,
		yes: "Remove",
		errorEmpty: "Please enter the value, or remove this item.",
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
		name: "Nama (pilihan)",
		value: "Nilai",
		valueThing: "Harga jualannya hari ini",
		month: "Bulan",
		save: "Simpan",
		edit: (name: string) => `Ubah ${name}`,
		remove: (name: string) => `Buang ${name}`,
		yes: "Buang",
		errorEmpty: "Sila masukkan nilai, atau buang item ini.",
		asAt: "Pada Disember 2026",
	},
} as const;
type Lang = keyof typeof WORDS;
const LANGS = Object.keys(WORDS) as Lang[];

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
	await sheet.getByRole("button", { name: tile, exact: true }).click();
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
			expect(await rows(page, W.list)).toEqual([
				`Maybank ${W.bank} ${W.asAt} RM 12,500.50 ${W.edit("").trim()}`,
				`${W.property} ${W.asAt} RM 450,000.00 ${W.edit("").trim()}`,
			]);
			// A unit kind can't be picked yet (#310).
			await page.getByRole("button", { name: W.add }).click();
			await expect(
				page.getByRole("dialog").getByRole("button", { name: W.gold }),
			).toBeDisabled();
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
			expect(await total(page)).toBe("46300000");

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
			expect(await total(page)).toBe("1300000");

			await page.reload();
			await page.getByRole("heading", { level: 1 }).waitFor();
			expect(await rows(page, W.list)).toEqual([
				`Maybank ${W.bank} ${W.asAt} RM 13,000.00 ${W.edit("").trim()}`,
			]);
			expect(await total(page)).toBe("1300000");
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
				],
				lastId: 2,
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
			await atRest(page);
			expect(await axeViolations(page), `${theme} items`).toEqual([]);
			await page.getByRole("button", { name: W.add }).click();
			await atRest(page);
			expect(await axeViolations(page), `${theme} picker`).toEqual([]);
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.bank, exact: true })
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
			// The total of both: RM 199,999,999.99.
			expect(await total(page)).toBe("19999999999");
			await check("list");
			await page.getByRole("button", { name: W.add }).click();
			await page.getByRole("dialog").waitFor();
			await atRest(page);
			await check("picker");
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.property, exact: true })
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
	});
