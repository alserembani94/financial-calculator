// What you own in a real browser (#307), in English and Malay: reached from the Tools card on
// laptop and from the Menu drawer's Tools tile on a phone; adding a bank account, a property and
// gold as grams × a price a gram (#310) through the picker, editing one, removing another, and a
// reload keeping the list; the total on
// the right from laptop width; axe in light and dark with items, the picker and a form showing its
// errors; and nothing running sideways or clipped at 320px and 375px with 200% text. The header's
// one row and the Tools menu's cards are site-header.spec.ts's and site-menu.spec.ts's. #312 adds
// net worth, the split by when money can be used and what's owed from Commitments, at the end.
// #309 adds each kind's "What is this?" note in the picker: by keyboard at 390px and 1280px, in
// axe's run with a note open, and with every note open at 200% text. #313 adds "Against your
// commitments", the hero's monthly line and "How it's worked out", at the end. #315 adds keeping it
// current (an old value, a matured deposit, the year's amounts and January's prompt, Clear saved
// details with the Simulator's settings), at the end. #316 adds each entry at the retirement age
// (a scheme's latest rate on its own entry only, an own rate and back), at the end. #322 adds each
// form's shape through the picker, EPF with no Remove, Remove's Keep, and a loan linked from What
// you own's own form, at the end. #436 adds a click and typing in a new EPF item's account, and a
// minus sign kept with its error, at the end.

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
		total: "Net worth",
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
		empty: "Start with EPF, then add a bank account or anything else you own.",
		notEntered: "Not entered yet",
		epfEdit: "Edit EPF",
		cancel: "Cancel",
		age: "Your age",
		persaraan: "Akaun Persaraan",
		sejahtera: "Akaun Sejahtera",
		fleksibel: "Akaun Fleksibel",
		akaun55: "Akaun 55",
		monthly: "Voluntary contribution a month (optional)",
		route: "How it's paid",
		simpan: "i\u2060-\u2060Simpan, paid by you",
		invest: "Value of i\u2060-\u2060Invest units (optional)",
		errorAge: "Enter your age",
		errorNegative: "Please enter an amount of RM 0.00 or more.",
		errorAccount:
			"RM 5,000,000.01 is more than this page can keep (RM 5,000,000.00 an account).",
		errorRoute: "Please choose how it's paid.",
		yearLimit:
			"That's RM 108,000.00 a year. EPF's limit for voluntary contributions such as i\u2060-\u2060Simpan is RM 100,000.00 a year.",
		accounts:
			"Persaraan RM 45,000.00 · Sejahtera RM 9,000.00 · Fleksibel RM 0.00",
		accountsAfterMap:
			"Persaraan RM 50,000.00 · Sejahtera RM 9,000.00 · Fleksibel RM 0.00",
		voluntary: "Adding RM 500.00 a month through i\u2060-\u2060Simpan",
		moved:
			"At 55 KWSP moved your three accounts into Akaun 55. Update these from i\u2060-\u2060Akaun.",
		map: "/map",
		mapField: "Akaun Persaraan now",
		alsoShown: "Also shown on What you own, with your other EPF accounts.",
		editOnOwn: "Edit on What you own",
		noteButton: "What is this?",
		noteName: (kind: string) => `What is this? ${kind}`,
		guidesHref: "/savings-and-investments",
		otherInvest: "Other investment",
	},
	ms: {
		path: "/ms/what-you-own",
		from: "/ms/salary",
		title: "Harta anda · Petawang",
		heading: "Harta anda",
		tools: "Alatan",
		card: "Harta anda",
		menu: "Menu",
		total: "Nilai bersih",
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
		empty:
			"Mulakan dengan KWSP, kemudian tambah akaun bank atau apa-apa lagi milik anda.",
		notEntered: "Belum dimasukkan",
		epfEdit: "Ubah KWSP",
		cancel: "Batal",
		age: "Umur anda",
		persaraan: "Akaun Persaraan",
		sejahtera: "Akaun Sejahtera",
		fleksibel: "Akaun Fleksibel",
		akaun55: "Akaun 55",
		monthly: "Caruman sukarela sebulan (pilihan)",
		route: "Cara caruman ini dibayar",
		simpan: "i\u2060-\u2060Simpan, anda bayar sendiri",
		invest: "Nilai unit i\u2060-\u2060Invest (pilihan)",
		errorAge: "Sila masukkan umur anda",
		errorNegative: "Sila masukkan jumlah RM 0.00 atau lebih.",
		errorAccount:
			"RM 5,000,000.01 melebihi had halaman ini (RM 5,000,000.00 setiap akaun).",
		errorRoute: "Sila pilih cara caruman ini dibayar.",
		yearLimit:
			"Ini bersamaan RM 108,000.00 setahun. Had KWSP bagi caruman sukarela seperti i\u2060-\u2060Simpan ialah RM 100,000.00 setahun.",
		accounts:
			"Persaraan RM 45,000.00 · Sejahtera RM 9,000.00 · Fleksibel RM 0.00",
		accountsAfterMap:
			"Persaraan RM 50,000.00 · Sejahtera RM 9,000.00 · Fleksibel RM 0.00",
		voluntary: "Menambah RM 500.00 sebulan melalui i\u2060-\u2060Simpan",
		moved:
			"Pada umur 55, KWSP telah memindahkan simpanan ketiga-\u2060tiga akaun anda ke Akaun 55. Kemas kini angka ini berdasarkan i\u2060-\u2060Akaun.",
		map: "/ms/map",
		mapField: "Baki Akaun Persaraan sekarang",
		alsoShown:
			"Juga dipaparkan di Harta anda, bersama akaun KWSP anda yang lain.",
		editOnOwn: "Ubah di Harta anda",
		noteButton: "Apa ini?",
		noteName: (kind: string) => `Apa ini? ${kind}`,
		guidesHref: "/ms/savings-and-investments",
		otherInvest: "Pelaburan lain",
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
		[KEY, JSON.stringify({ version: 2, items })],
	);
}

/** Salary's saved details at an age, on the first load only, as the Salary screen keeps them. */
async function seedSalary(page: Page, age: number) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("salary-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("salary-seeded", "1");
			}
		},
		[SALARY_KEY, JSON.stringify(salaryAt(age))],
	);
}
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
const salaryAt = (age: number) => ({
	salary: 500_000,
	age,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-12-01",
});

const total = (page: Page) =>
	page.locator('[data-figure="own"]').getAttribute("data-sen");
const stored = (page: Page) =>
	page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), KEY);
/** Text as `rows` reads it: word joiners (PM311-2) out. */
const plain = (text: string) => text.replaceAll("\u2060", "");
const rows = (page: Page, list: string) =>
	page
		.getByRole("region", { name: list })
		.getByRole("listitem")
		.evaluateAll((items) =>
			items.map((li) =>
				(li as HTMLElement).innerText
					.replaceAll("\u2060", "")
					.replace(/\s+/g, " ")
					.trim(),
			),
		);
/** A row's projection lines (#316). */
const PROJECTION_LINES =
	'[data-line="projection"], [data-line="below"], [data-line="epf-minimum"], [data-line="epf-no-salary"], [data-line="epf-invest"], [data-line="latest"], [data-line="needs-rate"]';
/** `rows` without the projection's lines, for the tests that came before them. */
const rowsBefore316 = (page: Page, list: string) =>
	page
		.getByRole("region", { name: list })
		.getByRole("listitem")
		.evaluateAll(
			(items, lines) =>
				items.map((li) => {
					// Hidden for the one read, and shown again before the page can paint.
					const hidden = [...li.querySelectorAll<HTMLElement>(lines)];
					for (const line of hidden) line.style.display = "none";
					const text = (li as HTMLElement).innerText;
					for (const line of hidden) line.style.display = "";
					return text.replaceAll("\u2060", "").replace(/\s+/g, " ").trim();
				}),
			PROJECTION_LINES,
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
				// EPF is always listed, first (#311).
				`${W.epf} ${W.notEntered} ${W.edit("").trim()}`,
				`Maybank ${W.bank} ${W.asAt} RM 12,500.50 ${W.edit("").trim()}`,
				`${W.gold} ${W.goldLine} ${W.asAt} RM 10,248.00 ${W.edit("").trim()}`,
				`${W.property} ${W.asAt} RM 450,000.00 ${W.edit("").trim()}`,
			]);
			// EPF not entered yet can be picked, as can everything else (#311).
			await page.getByRole("button", { name: W.add }).click();
			await expect(
				page.getByRole("dialog").getByRole("button", { name: tileName(W.epf) }),
			).toBeEnabled();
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
				`${W.epf} ${W.notEntered} ${W.edit("").trim()}`,
				`Maybank ${W.bank} ${W.asAt} RM 13,000.00 ${W.edit("").trim()}`,
				`${W.gold} ${W.goldLine} ${W.asAt} RM 10,248.00 ${W.edit("").trim()}`,
			]);
			expect(await total(page)).toBe("2324800");
			expect(await stored(page)).toEqual({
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

/** Each register's final address (what-you-own-source-check.md §11 and row 21, #309). */
const REGISTERS = {
	bank: "https://www.bnm.gov.my/directories/",
	otherinvest: "https://www.sc.com.my/investor-alert-list",
};

for (const lang of LANGS)
	for (const width of [390, 1280] as const)
		test(`${WORDS[lang].path} at ${width}px: a kind's "What is this?" note opens and closes by keyboard, focus staying on it, with its register in a new tab and the guides (#309)`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			await fixClock(page);
			await page.setViewportSize({ width, height: 900 });
			await page.goto(W.path);
			await page.getByRole("button", { name: W.add }).click();
			const sheet = page.getByRole("dialog");
			await expect(sheet).toHaveAccessibleName(W.picker);
			// From the tile, Tab goes to its note's button.
			await sheet.getByRole("button", { name: tileName(W.bank) }).focus();
			await page.keyboard.press("Tab");
			const button = sheet.getByRole("button", {
				name: W.noteName(W.bank),
				exact: true,
			});
			await expect(button).toBeFocused();
			await expect(button).toHaveAttribute("aria-expanded", "false");
			// Its name starts with the words it shows, for voice control (WCAG 2.5.3, CR309-1):
			// every note button's does.
			const noteButtons = sheet.locator("button[aria-expanded]");
			await expect(noteButtons).toHaveCount(14);
			for (const each of await noteButtons.all()) {
				const shown = await each.evaluate((b) => {
					const copy = b.cloneNode(true) as HTMLElement;
					for (const hidden of copy.querySelectorAll(
						'.sr-only, [aria-hidden="true"]',
					))
						hidden.remove();
					return copy.textContent?.trim();
				});
				expect(shown).toBe(W.noteButton);
				await expect(each).toHaveAccessibleName(
					new RegExp(`^${W.noteButton.replace("?", "\\?")} \\S`),
				);
			}
			await page.keyboard.press("Enter");
			await expect(button).toHaveAttribute("aria-expanded", "true");
			await expect(button).toBeFocused();
			const note = page.locator(
				`[id="${await button.getAttribute("aria-controls")}"]`,
			);
			await expect(note).toBeVisible();
			const register = note.locator(`a[href="${REGISTERS.bank}"]`);
			await expect(register).toHaveAttribute("target", "_blank");
			await expect(
				note.locator(`a[href="${W.guidesHref}"]`),
			).not.toHaveAttribute("target", /./);
			// The note sits below its button, inside the sheet's width.
			const [b, n, d] = await Promise.all([
				button.boundingBox(),
				note.boundingBox(),
				sheet.boundingBox(),
			]);
			if (!b || !n || !d) throw new Error("not on the page");
			expect(n.y).toBeGreaterThanOrEqual(b.y + b.height - 1);
			expect(n.x + n.width).toBeLessThanOrEqual(d.x + d.width + 0.5);
			expect(await sideways(page)).toBe(0);
			// Tab goes on into the note: its register, then the guides.
			await page.keyboard.press("Tab");
			await expect(register).toBeFocused();
			await page.keyboard.press("Shift+Tab");
			await expect(button).toBeFocused();
			await page.keyboard.press("Space");
			await expect(button).toHaveAttribute("aria-expanded", "false");
			await expect(note).toHaveCount(0);
			await expect(button).toBeFocused();
			// Another kind's: Other investment's register is the SC's Investor Alert List.
			const other = sheet.getByRole("button", {
				name: W.noteName(W.otherInvest),
				exact: true,
			});
			await other.focus();
			await page.keyboard.press("Enter");
			await expect(
				sheet.locator(`a[href="${REGISTERS.otherinvest}"]`),
			).toHaveAttribute("target", "_blank");
			// Escape still closes the sheet, focus back on Add.
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await expect(page.getByRole("button", { name: W.add })).toBeFocused();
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
			// A note open, with its register and the guides link (#309).
			await page
				.getByRole("dialog")
				.getByRole("button", { name: W.noteName(W.bank) })
				.click();
			await expect(
				page.getByRole("dialog").locator(`a[href="${W.guidesHref}"]`),
			).toBeVisible();
			await atRest(page);
			expect(await axeViolations(page), `${theme} picker, note open`).toEqual(
				[],
			);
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
			// EPF's form (#311): its age asked, then the route, each with its error.
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.getByRole("button", { name: W.epfEdit }).click();
			const epf = page.getByRole("dialog");
			await epf.getByRole("button", { name: W.save }).click();
			await expect(epf.getByText(W.errorAge, { exact: true })).toBeVisible();
			await atRest(page);
			expect(await axeViolations(page), `${theme} EPF form, age`).toEqual([]);
			await epf.getByRole("textbox", { name: W.age }).fill("30");
			await epf.getByRole("textbox", { name: W.monthly }).fill("500");
			await epf.getByRole("button", { name: W.save }).click();
			await expect(epf.getByText(W.errorRoute)).toBeVisible();
			await atRest(page);
			expect(await axeViolations(page), `${theme} EPF form, route`).toEqual([]);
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
			// Every note open (#309): the longest is a register's link, in Malay with its language.
			const noteButtons = page
				.getByRole("dialog")
				.locator("button[aria-expanded]");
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
			for (const run of await textPast(page, "main li", "li"))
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
	await expect(a.getByText(W.empty)).toBeVisible();
	await add(a, W, W.property, "300", { name: "After", label: W.valueThing });
	expect(
		(await stored(a)).items.map(({ name }: { name: string }) => name),
	).toEqual(["After"]);
});

for (const lang of LANGS)
	for (const width of [390, 1280] as const)
		test(`${WORDS[lang].path} at ${width}px: EPF by account, its one figure shared with Your map, and from 55 the way back to its form (#311)`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			const offsite = forbidOffsite(page);
			await fixClock(page);
			await page.setViewportSize({ width, height: 900 });
			await seedSalary(page, 30);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			// Listed before anything is entered; its form uses Salary's age, so doesn't ask it.
			expect(await rowsBefore316(page, W.list)).toEqual([
				`${W.epf} ${W.notEntered} ${W.edit("").trim()}`,
			]);
			await page.getByRole("button", { name: W.epfEdit }).click();
			const form = page.getByRole("dialog");
			await expect(form).toHaveAccessibleName(W.epf);
			await expect(form.getByRole("textbox", { name: W.age })).toHaveCount(0);
			await expect(
				form.getByRole("textbox", { name: W.persaraan }),
			).toBeFocused();
			await form.getByRole("textbox", { name: W.persaraan }).fill("45000");
			await form.getByRole("textbox", { name: W.sejahtera }).fill("9000");
			await form.getByRole("textbox", { name: W.monthly }).fill("500");
			await form
				.getByRole("radiogroup", { name: W.route })
				.getByText(W.simpan)
				.click();
			await form.getByRole("button", { name: W.save }).click();
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await expect(page.getByRole("button", { name: W.epfEdit })).toBeFocused();
			expect(await rowsBefore316(page, W.list)).toEqual([
				plain(
					`${W.epf} ${W.accounts} ${W.voluntary} ${W.asAt} RM 54,000.00 ${W.edit("").trim()}`,
				),
			]);
			expect(await total(page)).toBe("5400000");
			// Listed now, so the picker offers neither its tile nor its note (#309, CR309-8).
			await page.getByRole("button", { name: W.add }).click();
			const picker = page.getByRole("dialog");
			await expect(
				picker.getByRole("button", { name: tileName(W.bank) }),
			).toBeVisible();
			await expect(
				picker.getByRole("button", { name: tileName(W.epf) }),
			).toHaveCount(0);
			await expect(
				picker.getByRole("button", { name: W.noteName(W.epf), exact: true }),
			).toHaveCount(0);
			await expect(
				picker.getByRole("button", { name: W.noteName(W.bank), exact: true }),
			).toHaveCount(1);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			// Your map shows Akaun Persaraan, and says where the rest is.
			await page.goto(W.map);
			const field = page.getByRole("textbox", { name: W.mapField });
			await expect(field).toHaveValue("RM\u00a045,000.00");
			await expect(page.getByText(W.alsoShown)).toBeVisible();
			await field.fill("50000");
			// Kept once it settles: What you own's Akaun Persaraan, the other accounts as they were.
			await expect
				.poll(async () => (await stored(page))?.items?.[0]?.epf?.persaraan)
				.toBe(5_000_000);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			expect(await rowsBefore316(page, W.list)).toEqual([
				plain(
					`${W.epf} ${W.accountsAfterMap} ${W.voluntary} ${W.asAt} RM 59,000.00 ${W.edit("").trim()}`,
				),
			]);
			// From 55: Your map shows the figure, and its link opens EPF's form on What you own.
			await ageTo(page, 56);
			await page.goto(W.map);
			await expect(page.getByRole("textbox", { name: W.mapField })).toHaveCount(
				0,
			);
			await expect(page.locator('[data-figure="epf-now"]')).toHaveText(
				"RM\u00a059,000.00",
			);
			await page.getByRole("link", { name: W.editOnOwn }).click();
			await expect(page).toHaveURL(new RegExp(`${W.path}$`));
			const epf = page.getByRole("dialog");
			await expect(epf).toHaveAccessibleName(W.epf);
			await expect(epf.getByText(W.moved)).toBeVisible();
			await expect(epf.getByRole("textbox", { name: W.akaun55 })).toHaveValue(
				"RM\u00a059,000.00",
			);
			await epf.getByRole("button", { name: W.cancel }).click();
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await expect(page.getByRole("button", { name: W.epfEdit })).toBeFocused();
			expect(await sideways(page)).toBe(0);
			expect(offsite).toEqual([]);
		});

test("two tabs: EPF saved on What you own shows at once on Your map in the other, and Your map's figure on What you own (#311)", async ({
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
	const field = map.getByRole("textbox", { name: W.mapField });
	await expect(field).toHaveValue("RM\u00a045,000.00");
	await expect(map.getByText(W.alsoShown)).toBeVisible();
	await field.fill("47000");
	await expect
		.poll(async () => (await rows(own, W.list))[0])
		.toContain(
			"Persaraan RM 47,000.00 · Sejahtera RM 0.00 · Fleksibel RM 1,000.00",
		);
});

// #312: net worth, the split by when money can be used and what's owed from Commitments.
const COMMITMENTS_KEY = "petawang-commitments";
const NW = {
	en: {
		hero: "Net worth",
		heroText:
			"Net worth RM 154,300.50 What you own RM 542,500.50, minus what you owe RM 388,200.00 Without EPF RM 94,300.50 1 loan without an amount owed isn't counted. Left after saving and investing, this month RM 188.20",
		uncounted:
			"1 loan without an amount owed isn't counted. Add it on Commitments",
		addOn: "Add it on Commitments",
		split: "By when you can use it",
		bar: "Of RM 542,500.50 you own: available now RM 18,500.50 (3.41%), set purposes or later RM 12,000.00 (2.21%), locked until 55 or 60 RM 52,000.00 (9.59%), property and things RM 460,000.00 (84.79%).",
		owe: "What you owe",
		oweRows: [
			"Rumah Kajang House loan RM 382,000.00",
			"Credit card RM 6,200.00",
			"Personal loan Amount owed not given",
		],
		negative: "You owe more than you've listed as owned.",
		commitments: "/commitments",
		commitmentsH1: "Your commitments",
		addCommitment: "Add a commitment",
		card: "Credit card",
		cardAmount: "Amount owed on your latest statement",
		saveCommitment: "Save commitment",
	},
	ms: {
		hero: "Nilai bersih",
		heroText:
			"Nilai bersih RM 154,300.50 Harta anda RM 542,500.50, tolak hutang anda RM 388,200.00 Tanpa KWSP RM 94,300.50 1 pinjaman tanpa baki hutang tidak dikira. Baki bulan ini selepas simpanan dan pelaburan RM 188.20",
		uncounted: "1 pinjaman tanpa baki hutang tidak dikira. Tambah di Komitmen",
		addOn: "Tambah di Komitmen",
		split: "Mengikut bila boleh digunakan",
		bar: "Daripada harta RM 542,500.50: boleh guna sekarang RM 18,500.50 (3.41%), untuk tujuan tertentu atau kemudian RM 12,000.00 (2.21%), terkunci hingga umur 55 atau 60 RM 52,000.00 (9.59%), hartanah dan barang RM 460,000.00 (84.79%).",
		owe: "Hutang anda",
		oweRows: [
			"Rumah Kajang Pinjaman rumah RM 382,000.00",
			"Kad kredit RM 6,200.00",
			"Pinjaman peribadi Baki hutang tidak dimasukkan",
		],
		negative: "Hutang anda lebih daripada harta yang anda senaraikan.",
		commitments: "/ms/commitments",
		commitmentsH1: "Komitmen anda",
		addCommitment: "Tambah komitmen",
		card: "Kad kredit",
		cardAmount: "Jumlah terhutang dalam penyata terkini",
		saveCommitment: "Simpan komitmen",
	},
} as const;

/** The worked case: EPF by account, a bank account, PRS and a house, RM 542,500.50 in all. */
const NW_ITEMS = [
	{
		id: 1,
		kind: "epf",
		name: "",
		asAt: "2026-12",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
		enteredOn: "2026-12-01",
	},
	{
		id: 2,
		kind: "bank",
		name: "Salary account",
		asAt: "2026-12",
		value: 1_250_050,
	},
	{ id: 3, kind: "prs", name: "", asAt: "2026-12", value: 1_000_000 },
	{ id: 4, kind: "property", name: "", asAt: "2026-12", value: 46_000_000 },
];
/** Against a house loan, rent (owes nothing), a card and a personal loan with no amount owed. */
const NW_LINES = [
	{
		id: 1,
		kind: "house",
		amount: 185_000,
		name: "Rumah Kajang",
		enteredIn: "2026-12",
		owed: 38_200_000,
	},
	{ id: 2, kind: "rent", amount: 150_000, name: "", enteredIn: "2026-12" },
	{ id: 3, kind: "card", amount: 620_000, name: "", enteredIn: "2026-12" },
	{ id: 4, kind: "personal", amount: 42_000, name: "", enteredIn: "2026-12" },
];

/** Commitments' saved lines, on the first load only. */
async function seedCommitments(page: Page, lines: Record<string, unknown>[]) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("lines-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("lines-seeded", "1");
			}
		},
		[COMMITMENTS_KEY, JSON.stringify({ lines })],
	);
}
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
/** The net worth card's box and whether it sticks, after scrolling to the foot of the page. */
const heroAtFoot = async (page: Page, name: string) => {
	await page.evaluate(() =>
		window.scrollTo(0, document.documentElement.scrollHeight),
	);
	await page.waitForFunction(
		() =>
			Math.abs(
				window.scrollY +
					window.innerHeight -
					document.documentElement.scrollHeight,
			) < 2,
	);
	const region = page.getByRole("region", { name, exact: true });
	// Crossing lg moves the card to the other column (#418), so for a moment after a resize there
	// is none: wait for it rather than read its box mid-move.
	await region.waitFor();
	const box = await region.boundingBox();
	if (!box) throw new Error("no net worth card");
	return {
		top: box.y,
		bottom: box.y + box.height,
		position: await region.evaluate(
			(el) => getComputedStyle(el.parentElement as HTMLElement).position,
		),
	};
};

for (const lang of LANGS)
	for (const width of [390, 1280] as const)
		test(`${WORDS[lang].path} at ${width}px: net worth, the split with its text alternative, and what's owed from Commitments with the way there (#312)`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			const N = NW[lang];
			await fixClock(page);
			await page.setViewportSize({ width, height: 900 });
			await seedSalary(page, 30);
			await seedItems(page, NW_ITEMS);
			await seedCommitments(page, NW_LINES);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			expect(said(await readRegion(page, N.hero))).toBe(N.heroText);
			const split = page.getByRole("region", { name: N.split });
			expect(
				said((await split.getByRole("img").getAttribute("aria-label")) ?? ""),
			).toBe(N.bar);
			// The bar's segments, each as wide as its share, to the pixel.
			const widths = await split
				.locator("[role=img] [data-group]")
				.evaluateAll((segments) =>
					segments.map((s) => s.getBoundingClientRect().width),
				);
			const total = widths.reduce((sum, w) => sum + w, 0);
			expect(widths.map((w) => Math.round((w / total) * 100))).toEqual([
				3, 2, 10, 85,
			]);
			expect((await rows(page, N.owe)).map((row) => said(row))).toEqual(
				N.oweRows,
			);
			// Phone: net worth and the split first, then the list, then what's owed.
			const y = async (name: string) =>
				(await page.getByRole("region", { name, exact: true }).boundingBox())
					?.y ?? Number.NaN;
			if (width === 390) {
				expect(await y(N.hero)).toBeLessThan(await y(N.split));
				expect(await y(N.split)).toBeLessThan(await y(W.list));
				expect(await y(W.list)).toBeLessThan(await y(N.owe));
			} else {
				// Laptop: what's owed under the list, the results beside them on the right.
				expect(await y(W.list)).toBeLessThan(await y(N.owe));
				expect(await y(N.hero)).toBeLessThan(await y(W.list));
				const owe = await page
					.getByRole("region", { name: N.owe, exact: true })
					.boundingBox();
				const hero = await page
					.getByRole("region", { name: N.hero, exact: true })
					.boundingBox();
				if (!owe || !hero) throw new Error("not on the page");
				expect(owe.x + owe.width).toBeLessThan(hero.x);
			}
			expect(await sideways(page)).toBe(0);
			// The loan not counted is said under the lines it's about, with the way to Commitments
			// (PM312-1), and by the net worth figure, with no link there (#438). The measures' card has
			// its own link, where the ratios aren't shown.
			expect(said(await readRegion(page, N.owe)).endsWith(N.uncounted)).toBe(
				true,
			);
			await expect(
				page
					.getByRole("region", { name: N.hero, exact: true })
					.getByRole("link"),
			).toHaveCount(0);
			await expect(page.getByRole("link", { name: N.addOn })).toHaveCount(2);
			await page
				.getByRole("region", { name: N.owe })
				.getByRole("link", { name: N.addOn })
				.click();
			await expect(page).toHaveURL(new RegExp(`${N.commitments}$`));
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				N.commitmentsH1,
			);
			await page.goBack();
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				W.heading,
			);
			expect(said(await readRegion(page, N.hero))).toBe(N.heroText);
		});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: the net worth card stays in view on a laptop while the list scrolls, only while it fits the window, and never on a phone (#312)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		const N = NW[lang];
		await fixClock(page);
		// A list far taller than the window.
		await seedItems(page, [
			...NW_ITEMS,
			...Array.from({ length: 30 }, (_, i) => ({
				id: 10 + i,
				kind: "bank",
				name: `Account ${i + 1}`,
				asAt: "2026-12",
				value: 100_000,
			})),
		]);
		await seedCommitments(page, NW_LINES);
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await page.evaluate(() => document.fonts.ready);
		// Laptop: 2rem from the top of the window, far down the list. Since #418 the card heads the
		// result column, which sticks whole: the split stays in view under it. (At the very foot the
		// end of the page's main takes the column up with it, as any sticky column's end does.)
		await page.evaluate(() => window.scrollTo(0, 1500));
		await page.waitForFunction(() => Math.abs(window.scrollY - 1500) < 2);
		const hero = page.getByRole("region", { name: N.hero, exact: true });
		const heroBox = await hero.boundingBox();
		if (!heroBox) throw new Error("no net worth card");
		let at = {
			top: heroBox.y,
			bottom: heroBox.y + heroBox.height,
			position: await hero.evaluate(
				(el) => getComputedStyle(el.parentElement as HTMLElement).position,
			),
		};
		expect(at.position).toBe("sticky");
		expect(Math.abs(at.top - 32)).toBeLessThan(1);
		const split = await page
			.getByRole("region", { name: N.split })
			.boundingBox();
		if (!split) throw new Error("no split");
		expect(split.y).toBeGreaterThanOrEqual(at.bottom);
		expect(split.y + split.height).toBeLessThanOrEqual(800);
		// The list's last Edit, beside it, is never under it.
		const lastEdit = await page
			.getByRole("region", { name: W.list, exact: true })
			.getByRole("button")
			.last()
			.boundingBox();
		if (!lastEdit) throw new Error("no Edit");
		expect(lastEdit.x + lastEdit.width).toBeLessThan(
			(await page.getByRole("region", { name: N.hero }).boundingBox())?.x ?? 0,
		);
		// A window a pixel too short for it with 2rem above and below: it scrolls with the page.
		// The column's height (the card's parent, #418) in whole pixels, as the page measures it.
		const height = await page
			.getByRole("region", { name: N.hero })
			.evaluate((el) => (el.parentElement as HTMLElement).offsetHeight);
		await page.setViewportSize({ width: 1280, height: height + 64 - 1 });
		await expect
			.poll(async () => (await heroAtFoot(page, N.hero)).position)
			.toBe("static");
		at = await heroAtFoot(page, N.hero);
		expect(at.bottom).toBeLessThan(0);
		// Just tall enough: it sticks again, without a reload.
		await page.setViewportSize({ width: 1280, height: height + 64 });
		await expect
			.poll(async () => (await heroAtFoot(page, N.hero)).position)
			.toBe("sticky");
		// Phone: it scrolls away with the page.
		await page.setViewportSize({ width: 390, height: 844 });
		await expect
			.poll(async () => (await heroAtFoot(page, N.hero)).position)
			.toBe("static");
		at = await heroAtFoot(page, N.hero);
		expect(at.bottom).toBeLessThan(0);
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
	await add(own, W, W.bank, "5000");
	expect(said(await readRegion(own, N.hero))).toBe(
		`${N.hero} RM 2,000.00 What you own RM 5,000.00, minus what you owe RM 3,000.00 Without EPF RM 2,000.00`,
	);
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

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark with net worth below zero, the split and loans not counted (#312)`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		const N = NW[lang];
		for (const theme of ["light", "dark"] as const)
			for (const width of [390, 1280] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width, height: 900 });
				await fixClock(page);
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await seedItems(page, NW_ITEMS);
				await seedCommitments(page, [
					...NW_LINES,
					{
						id: 5,
						kind: "card",
						amount: 100_000_000,
						name: "",
						enteredIn: "2026-12",
					},
				]);
				await page.goto(W.path);
				await expect(
					page.getByRole("region", { name: N.hero }).getByText(N.negative),
				).toBeVisible();
				await page.addScriptTag({ content: AXE });
				await atRest(page);
				expect(await axeViolations(page), `${theme} ${width}`).toEqual([]);
				await context.close();
			}
	});

/** #313's words, typed from the copy (§3, §7, §8, §22). */
const MW = {
	en: {
		heading: "Against your commitments",
		heroLeft: "Left after saving and investing, this month",
		parts: [
			"Months of commitments covered 4.5 months",
			"Available now RM 18,500.50 ÷ commitments RM 4,080.00 a month.",
			"Beside Malaysian households overall",
			"Financial assets to debt Yours 0.2 times Households 2.1 times",
			"Liquid financial assets to debt Yours 3.2% Households 131.3%",
			"Households: Bank Negara Malaysia, Financial Stability Review, second half 2025 (31 March 2026). A reference, not a target.",
			"Checked 12 December 2026.",
			"Take-home pay RM 4,268.20",
			"Commitments -RM 4,080.00",
			"Saving and investing (11.71% of take-home) -RM 500.00",
			"Left after saving and investing -RM 311.80",
			"Your commitments and saving add up to more than your take-home.",
		],
		noSalary: "Add your salary to see this against your take-\u2060home.",
		noSalaryLink: "Add your salary",
		working: "How it's worked out",
		firstWorking:
			"Each value is the one you typed, at its own date. Petawang doesn't grow it to today or look up prices.",
		salaryEdit: "/salary#edit",
		commitments: "/commitments",
		fromLink: "Take-home uses 2026 rules, from the salary in the link.",
	},
	ms: {
		heading: "Berbanding komitmen anda",
		heroLeft: "Baki bulan ini selepas simpanan dan pelaburan",
		parts: [
			"Komitmen yang boleh ditampung 4.5 bulan",
			"Boleh guna sekarang RM 18,500.50 ÷ komitmen RM 4,080.00 sebulan.",
			"Berbanding isi rumah Malaysia secara keseluruhan",
			"Aset kewangan berbanding hutang Anda 0.2 kali Isi rumah 2.1 kali",
			"Aset kewangan mudah tunai berbanding hutang Anda 3.2% Isi rumah 131.3%",
			"Isi rumah: Bank Negara Malaysia, Tinjauan Kestabilan Kewangan, separuh kedua tahun 2025 (31 Mac 2026). Sebagai rujukan, bukan sasaran.",
			"Disemak 12 Disember 2026.",
			"Gaji bersih RM 4,268.20",
			"Komitmen -RM 4,080.00",
			"Simpanan dan pelaburan (11.71% daripada gaji bersih) -RM 500.00",
			"Baki selepas simpanan dan pelaburan -RM 311.80",
			"Komitmen dan simpanan anda melebihi gaji bersih.",
		],
		noSalary:
			"Masukkan gaji untuk melihat komitmen dan simpanan anda berbanding gaji bersih.",
		noSalaryLink: "Masukkan gaji",
		working: "Cara ia dikira",
		firstWorking:
			"Setiap nilai ialah angka yang anda masukkan, pada tarikh angka itu. Petawang tidak menyelaraskannya kepada nilai hari ini dan tidak mencari harga semasa.",
		salaryEdit: "/ms/salary#edit",
		commitments: "/ms/commitments",
		fromLink:
			"Gaji bersih menggunakan peraturan tahun 2026, daripada gaji dalam pautan.",
	},
} as const;

/** #312's worked case with RM 500.00 a month paid into EPF on top: saving and investing. */
const MW_ITEMS = [
	{ ...NW_ITEMS[0], monthly: 50_000, route: "simpan" },
	...NW_ITEMS.slice(1),
];
/**
 * #312's lines with the personal loan's amount owed given, RM 0.01, so every loan is counted and
 * the ratios show (#438): RM 388,200.01 owed reads the same 0.2 times and 3.2%.
 */
const MW_LINES = NW_LINES.map((line) =>
	line.kind === "personal" ? { ...line, owed: 1 } : line,
);
/** A region's text as it shows, each line and cell apart. */
const shown = (page: Page, name: string) =>
	page
		.getByRole("region", { name, exact: true })
		.evaluate((el) => (el as HTMLElement).innerText);

for (const lang of LANGS)
	for (const width of [390, 1280] as const)
		test(`${WORDS[lang].path} at ${width}px: against your commitments, the hero's month, and How it's worked out by keyboard (#313)`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			const N = NW[lang];
			const M = MW[lang];
			await fixClock(page);
			await page.setViewportSize({ width, height: 900 });
			await seedSalary(page, 30);
			await seedItems(page, MW_ITEMS);
			await seedCommitments(page, MW_LINES);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			// Months RM 18,500.50 ÷ RM 4,080.00 = 4.53 → 4.5; financial RM 82,500.50 and liquid
			// RM 12,500.50 against RM 388,200.01 owed; RM 4,268.20 − RM 4,080.00 − RM 500.00.
			const text = said(await shown(page, M.heading));
			let from = 0;
			for (const part of M.parts) {
				const at = text.indexOf(part, from);
				expect(at, part).toBeGreaterThanOrEqual(0);
				from = at + part.length;
			}
			expect(said(await readRegion(page, N.hero))).toContain(
				`${M.heroLeft} -RM 311.80`,
			);
			// The source opens BNM's own document, in a new tab.
			const source = page
				.getByRole("region", { name: M.heading })
				.getByRole("link");
			await expect(source).toHaveAttribute(
				"href",
				/^https:\/\/www\.bnm\.gov\.my\//,
			);
			await expect(source).toHaveAttribute("target", "_blank");
			// Phone: under the split, before the list. Laptop (#418): under the list, the split in the
			// result column beside it.
			const box = async (name: string) => {
				const b = await page
					.getByRole("region", { name, exact: true })
					.boundingBox();
				if (!b) throw new Error(`no ${name}`);
				return b;
			};
			if (width === 390) {
				expect((await box(N.split)).y).toBeLessThan((await box(M.heading)).y);
				expect((await box(M.heading)).y).toBeLessThan((await box(W.list)).y);
			} else {
				const [list, against, split] = await Promise.all(
					[W.list, M.heading, N.split].map(box),
				);
				expect(Math.abs(against.x - list.x)).toBeLessThan(1);
				expect(against.y).toBeGreaterThan(list.y + list.height);
				expect(split.x).toBeGreaterThan(list.x + list.width);
			}
			// How it's worked out opens and closes by keyboard.
			const toggle = page.getByRole("button", { name: M.working });
			await expect(toggle).toHaveAttribute("aria-expanded", "false");
			await toggle.focus();
			await page.keyboard.press("Enter");
			await expect(toggle).toHaveAttribute("aria-expanded", "true");
			await expect(page.getByText(M.firstWorking)).toBeVisible();
			await expect(toggle).toBeFocused();
			await page.keyboard.press("Space");
			await expect(toggle).toHaveAttribute("aria-expanded", "false");
			expect(await sideways(page)).toBe(0);
		});

/** #438's words: the ratios' place while a loan has no amount owed (drafts), and the hero's line. */
const NS = {
	en: {
		notShown: "Not shown: 1 loan has no amount owed. Add it on Commitments",
		heroUncounted: "1 loan without an amount owed isn't counted.",
	},
	ms: {
		notShown:
			"Tidak dipaparkan kerana baki hutang bagi 1 pinjaman belum dimasukkan. Tambah di Komitmen",
		heroUncounted: "1 pinjaman tanpa baki hutang tidak dikira.",
	},
} as const;

for (const lang of LANGS)
	for (const width of [390, 1280] as const)
		test(`${WORDS[lang].path} at ${width}px: while a loan has no amount owed, no ratios, the line why with the way to Commitments, and the hero says it isn't counted (#438)`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			const N = NW[lang];
			const M = MW[lang];
			const S = NS[lang];
			await fixClock(page);
			await page.setViewportSize({ width, height: 900 });
			await seedSalary(page, 30);
			await seedItems(page, MW_ITEMS);
			await seedCommitments(page, NW_LINES);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			const card = page.getByRole("region", { name: M.heading, exact: true });
			await expect(card.locator('[data-figure="ratios"]')).toHaveCount(0);
			const text = said(await shown(page, M.heading));
			// Months covered still shows; the ratios' heading, then why they aren't shown.
			for (const part of [M.parts[0], `${M.parts[2]} ${S.notShown}`])
				expect(text, part).toContain(part);
			expect(text).not.toContain(M.parts[3]);
			expect(text).not.toContain(M.parts[5]);
			expect(said(await readRegion(page, N.hero))).toContain(S.heroUncounted);
			await expect(
				page
					.getByRole("region", { name: N.hero, exact: true })
					.getByRole("link"),
			).toHaveCount(0);
			expect(await sideways(page)).toBe(0);
			await card.getByRole("link", { name: N.addOn }).click();
			await expect(page).toHaveURL(new RegExp(`${N.commitments}$`));
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				N.commitmentsH1,
			);
		});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: without a saved salary, the way to add one in the month's place, and no line in the hero (#313)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		const N = NW[lang];
		const M = MW[lang];
		await fixClock(page);
		await seedItems(page, MW_ITEMS);
		await seedCommitments(page, NW_LINES);
		await page.goto(W.path);
		const card = page.getByRole("region", { name: M.heading });
		await expect(card.getByText(M.noSalary)).toBeVisible();
		expect(said(await readRegion(page, N.hero))).not.toContain(M.heroLeft);
		await expect(card.getByText(M.parts[0].split(" 4.5")[0])).toBeVisible();
		const link = card.getByRole("link", { name: M.noSalaryLink });
		await expect(link).toHaveAttribute("href", M.salaryEdit);
		await link.click();
		// Salary opens its form and takes the hash away (CR121-2).
		await expect(page).toHaveURL(
			new RegExp(`${M.salaryEdit.split("#")[0]}(#edit)?$`),
		);
	});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark with the measures, the month below zero and How it's worked out open (#313)`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		const M = MW[lang];
		for (const theme of ["light", "dark"] as const)
			for (const width of [390, 1280] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width, height: 900 });
				await fixClock(page);
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await seedSalary(page, 30);
				await seedItems(page, MW_ITEMS);
				await seedCommitments(page, NW_LINES);
				await page.goto(W.path);
				await page.getByRole("button", { name: M.working }).click();
				await expect(page.getByText(M.firstWorking)).toBeVisible();
				await page.addScriptTag({ content: AXE });
				await atRest(page);
				expect(await axeViolations(page), `${theme} ${width}`).toEqual([]);
				await context.close();
			}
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
		await page.getByRole("region", { name: M.heading }).waitFor();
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
	test(`at ${width}px with 200% text: against your commitments and How it's worked out stay in view at their longest, amounts breaking only after a comma, in both languages (#313)`, async ({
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
		// The smallest salary Salary takes: RM 1,700.00, the minimum wage.
		await page.addInitScript(
			([key, value]) => {
				if (!sessionStorage.getItem("salary-seeded")) {
					localStorage.setItem(key, value);
					sessionStorage.setItem("salary-seeded", "1");
				}
			},
			[SALARY_KEY, JSON.stringify({ ...salaryAt(30), salary: 170_000 })],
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

for (const lang of LANGS)
	test(`${WORDS[lang].path}: with a link's salary and zakat showing, commitments a month are Commitments' own total, from the same take-home (#313, QA313-1)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		const M = MW[lang];
		await fixClock(page);
		await page.setViewportSize({ width: 390, height: 900 });
		// Saved: RM 5,000.00 at 30, zakat off, and a different list.
		await seedSalary(page, 30);
		await seedItems(page, MW_ITEMS);
		await seedCommitments(page, NW_LINES);
		// The link: RM 8,000.00 at 30, zakat on, a car loan and a card. Its details stay unsaved in
		// this tab (sessionStorage) as the person goes on to What you own.
		await page.goto(
			`${M.commitments}#gross=8000&age=30&zakat=1&loan=car:706.71&card=3123.45`,
		);
		const sen = async (name: string) =>
			Number(
				await page
					.locator(`[data-figure="${name}"]`)
					.first()
					.getAttribute("data-sen"),
			);
		await page.locator('[data-figure="hero-loans"]').waitFor();
		// Commitments' hero: loans and credit, and other payments with the link's zakat.
		const total = (await sen("hero-loans")) + (await sen("hero-payments"));
		const takeHome = await sen("take-home");
		// RM 706.71 + the card's minimum RM 156.17 + zakat RM 153.00; take-home RM 6,519.50.
		expect(total).toBe(101_588);
		expect(takeHome).toBe(651_950);
		await page.goto(W.path);
		const card = page.getByRole("region", { name: M.heading });
		await card.waitFor();
		await expect(card.locator('[data-figure="commitments"]')).toHaveAttribute(
			"data-sen",
			String(total),
		);
		await expect(card.locator('[data-figure="take-home"]')).toHaveAttribute(
			"data-sen",
			String(takeHome),
		);
		expect(said(await shown(page, M.heading))).toContain(
			lang === "en"
				? "commitments RM 1,015.88 a month."
				: "komitmen RM 1,015.88 sebulan.",
		);
		await expect(card.getByText(M.fromLink)).toBeVisible();
		// RM 6,519.50 − RM 1,015.88 − RM 500.00, in the card and the hero.
		await expect(card.locator('[data-figure="left"]')).toHaveAttribute(
			"data-sen",
			"500362",
		);
		await expect(page.locator('[data-figure="hero-left"]')).toHaveAttribute(
			"data-sen",
			"500362",
		);
	});

/** #314's words, typed from the copy (§5, §9, §10.2, §23) and Commitments' copy. */
const PW = {
	en: {
		commitments: "/commitments",
		addCommitment: "Add a commitment",
		houseLoan: "House loan",
		instalment: "Monthly instalment",
		saveCommitment: "Save commitment",
		editHouseLoan: "Edit house loan",
		removeCommitment: "Remove this commitment",
		removeYes: "Remove",
		offer: "Add this property to What you own?",
		offerAdd: "Add on What you own",
		share: "Your share",
		loanQuestion: "Is there a loan on it?",
		noLoan: "No loan",
		loanNotGiven: "House loan (amount owed not given)",
		loanOption: (name: string, owed: string) => `${name} (owed ${owed})`,
		shareLine: (share: string, value: string) =>
			`Your share: ${share}% of ${value}`,
		afterLoan: (after: string, owed: string) =>
			`Yours after the loan: ${after} (owed ${owed})`,
		notGiven:
			"Linked to a loan on Commitments. Add its amount owed there to see what's yours after the loan.",
		edit: (name: string, value: string) => `Edit ${name}, ${value}`,
	},
	ms: {
		commitments: "/ms/commitments",
		addCommitment: "Tambah komitmen",
		houseLoan: "Pinjaman rumah",
		instalment: "Ansuran bulanan",
		saveCommitment: "Simpan komitmen",
		editHouseLoan: "Edit pinjaman rumah",
		removeCommitment: "Buang komitmen ini",
		removeYes: "Buang",
		offer: "Tambah hartanah ini ke Harta anda?",
		offerAdd: "Tambah ke Harta anda",
		share: "Bahagian anda",
		loanQuestion: "Adakah terdapat pinjaman untuknya?",
		noLoan: "Tiada pinjaman",
		loanNotGiven: "Pinjaman rumah (baki hutang tidak dimasukkan)",
		loanOption: (name: string, owed: string) => `${name} (baki hutang ${owed})`,
		shareLine: (share: string, value: string) =>
			`Bahagian anda: ${share}% daripada ${value}`,
		afterLoan: (after: string, owed: string) =>
			`Milik anda selepas pinjaman: ${after} (baki hutang ${owed})`,
		notGiven:
			"Dipautkan kepada pinjaman di Komitmen. Masukkan baki hutangnya di sana untuk melihat milik anda selepas pinjaman.",
		edit: (name: string, value: string) => `Ubah ${name}, ${value}`,
	},
} as const;

/** What you own's items at version 3, with a share (#314), on the first load only. */
async function seedShared(page: Page, items: Record<string, unknown>[]) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("own-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("own-seeded", "1");
			}
		},
		[KEY, JSON.stringify({ version: 3, items })],
	);
}
const storedLines = (page: Page) =>
	page.evaluate(
		(key) =>
			(JSON.parse(localStorage.getItem(key) ?? "null")?.lines ?? []) as {
				id: number;
				assetId?: number;
			}[],
		COMMITMENTS_KEY,
	);

for (const lang of LANGS)
	test(`${WORDS[lang].path}: Commitments' offer opens the property form with the new house loan linked; removing the loan later keeps the property, unlinked (#314)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		const P = PW[lang];
		const offsite = forbidOffsite(page);
		await fixClock(page);
		await page.setViewportSize({ width: 390, height: 900 });
		await page.goto(P.commitments);
		const dialog = page.getByRole("dialog");
		await page.getByRole("button", { name: P.addCommitment }).click();
		await dialog.getByRole("button", { name: P.houseLoan }).click();
		await dialog.getByRole("textbox", { name: P.instalment }).fill("1850");
		await dialog.getByRole("button", { name: P.saveCommitment }).click();
		await expect(dialog).toHaveCount(0);
		// The offer, after Add, which keeps focus.
		await expect(page.getByRole("heading", { name: P.offer })).toBeVisible();
		await expect(
			page.getByRole("button", { name: P.addCommitment }),
		).toBeFocused();
		await page.getByRole("link", { name: P.offerAdd }).click();
		await expect(page).toHaveURL(new RegExp(`${W.path}$`));
		await expect(dialog).toHaveAccessibleName(W.property);
		await expect(
			dialog.getByRole("radio", { name: P.loanNotGiven }),
		).toBeChecked();
		await dialog.getByRole("textbox", { name: W.valueThing }).fill("900000");
		await dialog.getByRole("textbox", { name: P.share }).fill("50");
		await dialog.getByRole("button", { name: W.save }).click();
		await expect(dialog).toHaveCount(0);
		const [row] = (await rows(page, W.list)).filter((text) =>
			text.startsWith(W.property),
		);
		expect(row).toContain(
			plain(
				`${W.property} ${P.shareLine("50", "RM 900,000.00")} ${P.notGiven} ${W.asAt} RM 450,000.00`,
			),
		);
		expect(await total(page)).toBe("45000000");
		expect(await storedLines(page)).toMatchObject([{ id: 1, assetId: 1 }]);
		// A reload doesn't open the form again: the hand-over was taken once.
		await page.reload();
		await page.getByRole("region", { name: W.list, exact: true }).waitFor();
		await expect(dialog).toHaveCount(0);
		// The loan removed on Commitments: the property stays, unlinked.
		await page.goto(P.commitments);
		await page.getByRole("button", { name: P.editHouseLoan }).click();
		await dialog.getByRole("button", { name: P.removeCommitment }).click();
		await dialog
			.getByRole("group")
			.getByRole("button", { name: P.removeYes, exact: true })
			.click();
		await expect(dialog).toHaveCount(0);
		await page.goto(W.path);
		await page.getByRole("region", { name: W.list, exact: true }).waitFor();
		expect(await total(page)).toBe("45000000");
		await expect(page.locator("[data-after-loan]")).toHaveCount(0);
		expect((await stored(page)).items).toMatchObject([
			{ id: 1, kind: "property", share: 5000 },
		]);
		expect(await storedLines(page)).toEqual([]);
		expect(offsite).toEqual([]);
	});

/** The longest a linked property's row and form get: RM 100,000,000.00 at 33.33%, long names. */
const LINKED = [
	{
		id: 1,
		kind: "property",
		name: "Rumah teres dua tingkat, Seri Kembangan",
		asAt: "2026-12",
		value: 10_000_000_000,
		share: 3333,
	},
];
const LINKED_LINES = [
	{
		id: 1,
		kind: "house",
		amount: 10_000_000,
		name: "Pinjaman perumahan kerajaan di Putrajaya",
		enteredIn: "2026-12",
		owed: 1_000_000_000,
		assetId: 1,
	},
	{
		id: 2,
		kind: "house",
		amount: 10_000_000,
		name: "Pembiayaan semula rumah di Seri Kembangan",
		enteredIn: "2026-12",
	},
];

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark with a shared, linked property and its form open (#314)`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		const P = PW[lang];
		for (const theme of ["light", "dark"] as const)
			for (const width of [390, 1280] as const) {
				const context = await browser.newContext({ bypassCSP: true });
				const page = await context.newPage();
				await page.setViewportSize({ width, height: 900 });
				await fixClock(page);
				await page.addInitScript(
					([key, value]) => localStorage.setItem(key, value),
					[THEME_KEY, theme],
				);
				await seedShared(page, LINKED);
				await seedCommitments(page, LINKED_LINES);
				await page.goto(W.path);
				await expect(
					page.getByText(P.afterLoan("RM 23,330,000.00", "RM 10,000,000.00"), {
						exact: true,
					}),
				).toBeVisible();
				await page.addScriptTag({ content: AXE });
				await atRest(page);
				expect(await axeViolations(page), `${theme} ${width} list`).toEqual([]);
				await page
					.getByRole("button", {
						name: P.edit(LINKED[0].name, "RM 33,330,000.00"),
					})
					.click();
				await expect(
					page.getByRole("radiogroup", { name: P.loanQuestion }),
				).toBeVisible();
				await atRest(page);
				expect(await axeViolations(page), `${theme} ${width} form`).toEqual([]);
				await context.close();
			}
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
			for (const run of await textPast(page, "main li", "li"))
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

// ---------------------------------------------------------------------------------------------
// Keeping it current (#315): "Last updated … Worth checking." from 6 months, a matured deposit,
// the year's amounts with their year and January's prompt, the fixed deposit's date rule, Clear
// saved details clearing What you own and the Simulator's settings, axe in light and dark, and
// 320px and 375px at 200% text.

/** #315's words, typed from the copy (§5, §10, §14, §24). */
const CW = {
	en: {
		fd: "Fixed deposit",
		sspn: "SSPN",
		stale: "Last updated May 2026. Worth checking.",
		matured: "Matured on October 2026; assumed renewed at the same rate",
		rate: "3.85% a year",
		paid: (year: number) => `Paid in so far in ${year}: RM 3,000.00`,
		taken: "Taken out so far in 2026: RM 500.00",
		paidEpf: (year: number) =>
			`Voluntary contributions paid in so far in ${year}: RM 99,999,999.99`,
		newYear: "It's a new year: add what you've paid in for 2027.",
		rateField: "Rate a year (optional)",
		placed: "Placed in (optional)",
		matures: "Matures on (optional)",
		month: "Month",
		year: "Year",
		jan: "January",
		feb: "February",
		errorMatures: "Please choose a date after the deposit was placed.",
		edit: (name: string, value: string) => `Edit ${name}, ${value}`,
	},
	ms: {
		fd: "Deposit tetap",
		sspn: "SSPN",
		stale: "Kemas kini terakhir Mei 2026. Elok disemak.",
		matured:
			"Telah matang pada Oktober 2026; dianggap diperbaharui pada kadar yang sama",
		rate: "3.85% setahun",
		paid: (year: number) =>
			`Jumlah dibayar bagi tahun ${year} setakat ini: RM 3,000.00`,
		taken: "Jumlah dikeluarkan bagi tahun 2026 setakat ini: RM 500.00",
		paidEpf: (year: number) =>
			`Caruman sukarela bagi tahun ${year} setakat ini: RM 99,999,999.99`,
		newYear: "Tahun baharu: masukkan jumlah yang anda bayar bagi tahun 2027.",
		rateField: "Kadar setahun (pilihan)",
		placed: "Bermula pada (pilihan)",
		matures: "Matang pada (pilihan)",
		month: "Bulan",
		year: "Tahun",
		jan: "Januari",
		feb: "Februari",
		errorMatures: "Sila pilih bulan selepas deposit bermula.",
		edit: (name: string, value: string) => `Ubah ${name}, ${value}`,
	},
} as const;

/** An old bank account, a matured deposit with a long name, SSPN and EPF with this year's amounts. */
const CURRENT_ITEMS = [
	{
		id: 1,
		kind: "bank",
		name: "Old account",
		asAt: "2026-05",
		value: 1_000_000,
	},
	{
		id: 2,
		kind: "fd",
		name: "Twelve-month deposit renewed",
		asAt: "2026-09",
		value: 9_999_999_999,
		rate: 385,
		placed: "2025-10",
		maturity: "2026-10",
	},
	{
		id: 3,
		kind: "sspn",
		name: "",
		asAt: "2026-12",
		value: 1_200_000,
		paidThisYear: { year: 2026, amount: 300_000 },
		takenOutThisYear: { year: 2026, amount: 50_000 },
	},
	{
		id: 4,
		kind: "epf",
		name: "",
		asAt: "2026-12",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
		enteredOn: "2026-12-01",
		paidThisYear: { year: 2026, amount: 9_999_999_999 },
	},
];

/** What you own's items at version 4 (#315), on the first load only. */
async function seedCurrent(page: Page, items: Record<string, unknown>[]) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("own-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("own-seeded", "1");
			}
		},
		[KEY, JSON.stringify({ version: 4, items })],
	);
}

for (const lang of LANGS)
	test(`${WORDS[lang].path}: an old value, a matured deposit, the year's amounts, and in January the prompt for the new year's (#315)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		const C = CW[lang];
		await fixClock(page);
		await seedCurrent(page, CURRENT_ITEMS);
		await seedSalary(page, 30);
		await page.goto(W.path);
		const list = page.getByRole("region", { name: W.list, exact: true });
		await list.waitFor();
		const text = plain(await list.innerText()).replace(/\s+/g, " ");
		expect(text).toContain(C.stale);
		expect(text).toContain(C.matured);
		expect(text).toContain(C.rate);
		expect(text).toContain(plain(C.paid(2026)).replaceAll(" ", " "));
		expect(text).toContain(C.taken.replaceAll(" ", " "));
		expect(text).not.toContain(C.newYear);
		// A month later, it's January 2027: last year's figures, each with its year, and the prompt.
		await page.clock.setFixedTime(new Date("2027-01-05T09:00:00"));
		await page.reload();
		await list.waitFor();
		const january = plain(await list.innerText()).replace(/\s+/g, " ");
		expect(january).toContain(C.paid(2026).replaceAll(" ", " "));
		expect(january.split(C.newYear).length - 1).toBe(2);
		// The fixed deposit's maturity must come after the month it was placed.
		await page
			.getByRole("button", {
				name: C.edit("Twelve-month deposit renewed", "RM 99,999,999.99"),
			})
			.click();
		const sheet = page.getByRole("dialog");
		await sheet
			.getByRole("group", { name: C.matures })
			.getByRole("button", { name: new RegExp(`${C.month}$`) })
			.click();
		await page.getByRole("option", { name: C.feb, exact: true }).click();
		await expect(page.getByRole("listbox")).toHaveCount(0);
		await sheet
			.getByRole("group", { name: C.matures })
			.getByRole("button", { name: new RegExp(`${C.year}$`) })
			.click();
		await page.getByRole("option", { name: "2025", exact: true }).click();
		await sheet.getByRole("button", { name: W.save }).click();
		await expect(sheet.getByText(C.errorMatures)).toBeVisible();
		await expect(
			sheet
				.getByRole("group", { name: C.matures })
				.getByRole("button", { name: new RegExp(`${C.month}$`) }),
		).toBeFocused();
		expect((await stored(page)).items[1].maturity).toBe("2026-10");
	});

test("Clear saved details clears What you own and the Simulator's settings, and leaves the display settings (#315)", async ({
	page,
}) => {
	const W = WORDS.en;
	await fixClock(page);
	await seedCurrent(page, CURRENT_ITEMS);
	await seedSalary(page, 30);
	await page.addInitScript(
		([theme]) => {
			if (!sessionStorage.getItem("sim-seeded")) {
				localStorage.setItem("petawang-simulator", '{"retire":55}');
				localStorage.setItem(theme, "dark");
				sessionStorage.setItem("sim-seeded", "1");
			}
		},
		[THEME_KEY],
	);
	await page.goto(W.path);
	await page.getByRole("region", { name: W.list, exact: true }).waitFor();
	await page.goto(W.from);
	await page.getByRole("button", { name: "Clear saved details" }).click();
	await page
		.getByRole("group", {
			name: "This clears everything Petawang keeps about you on this device: your salary, savings, commitments, tax reliefs, what you own and Simulator settings. Language and display settings stay.",
		})
		.getByRole("button", { name: "Clear saved details" })
		.click();
	expect(await stored(page)).toBeNull();
	expect(
		await page.evaluate(() => localStorage.getItem("petawang-simulator")),
	).toBeNull();
	expect(
		await page.evaluate((key) => localStorage.getItem(key), THEME_KEY),
	).toBe("dark");
	await page.goto(W.path);
	await expect(page.getByText(W.empty)).toBeVisible();
});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark with what keeps it current and the deposit's form with its error (#315)`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		const C = CW[lang];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await page.clock.setFixedTime(new Date("2027-01-05T09:00:00"));
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedCurrent(page, CURRENT_ITEMS);
			await seedSalary(page, 30);
			await page.goto(W.path);
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			await page.addScriptTag({ content: AXE });
			await atRest(page);
			expect(await axeViolations(page), `${theme} list`).toEqual([]);
			await page.getByRole("button", { name: W.add }).click();
			await page
				.getByRole("dialog")
				.getByRole("button", { name: tileName(C.fd) })
				.click();
			const sheet = page.getByRole("dialog");
			await sheet.getByRole("textbox", { name: W.value }).fill("100");
			await sheet.getByRole("textbox", { name: C.rateField }).fill("3.85");
			for (const legend of [C.placed, C.matures]) {
				await sheet
					.getByRole("group", { name: legend })
					.getByRole("button", { name: new RegExp(`${C.month}$`) })
					.click();
				// January 2027 both: this month, so placed is fine, and maturing in it isn't after it.
				await page.getByRole("option", { name: C.jan, exact: true }).click();
				await expect(page.getByRole("listbox")).toHaveCount(0);
			}
			await sheet.getByRole("button", { name: W.save }).click();
			await expect(sheet.getByText(C.errorMatures)).toBeVisible();
			await atRest(page);
			expect(await axeViolations(page), `${theme} form`).toEqual([]);
			await context.close();
		}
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
			for (const run of await textPast(page, "main li", "li"))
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

/** #316's words, typed from the copy (§5, §10, §25), never imported from the wording modules. */
const PJ = {
	en: {
		uses: "Projections use retirement age 60. Amounts in today's money are what they would buy now, with prices rising 1.8% a year. Change the retirement age on the Simulator",
		at60: "At 60: about ",
		basis: {
			asnb: "ASB's distributions and bonuses, 2017 to 2026",
			th: "Tabung Haji's profit distributions, 2019 to 2025",
			sspn: "SSPN's dividends, 2016 to 2025",
			bank: "commercial banks' average conventional savings rate (BNM), 2016 to 2025",
		},
		latest: {
			asnb: "ASB's distribution and bonus for 2026 was 6.00 sen a unit (PNB, 17 December 2026)",
			th: "Tabung Haji's profit distribution for 2025 was 3.50% (Tabung Haji, 18 March 2026)",
			sspn: "SSPN's dividend for 2025 was 4.10% (PTPTN, 6 May 2026)",
		},
		needsRate: "Add your own rate to see it at 60",
		atOwn: "in today's money, at your rate of 4.00% a year",
		ownRate: "Your rate a year (optional)",
		backToRecord: "Use the published record",
		asnb: "ASNB unit trust",
		edit: (name: string, value: string) => `Edit ${name}, ${value}`,
	},
	ms: {
		uses: "Unjuran menggunakan umur persaraan 60. Nilai wang hari ini menunjukkan apa yang boleh dibeli dengan jumlah itu sekarang, selepas mengambil kira kenaikan harga 1.8% setahun. Ubah umur persaraan di Simulator",
		at60: "Pada umur 60: kira-kira ",
		basis: {
			asnb: "rekod agihan dan bonus ASB dari 2017 hingga 2026",
			th: "rekod agihan keuntungan Tabung Haji dari 2019 hingga 2025",
			sspn: "rekod dividen SSPN dari 2016 hingga 2025",
			bank: "kadar simpanan purata bank perdagangan konvensional (BNM) dari 2016 hingga 2025",
		},
		latest: {
			asnb: "ASB membayar agihan dan bonus 6.00 sen seunit bagi tahun 2026 (PNB, 17 Disember 2026)",
			th: "Tabung Haji membayar agihan keuntungan 3.50% bagi tahun 2025 (Tabung Haji, 18 Mac 2026)",
			sspn: "SSPN membayar dividen 4.10% bagi tahun 2025 (PTPTN, 6 Mei 2026)",
		},
		needsRate: "Masukkan kadar anda untuk melihatnya pada umur 60",
		atOwn: "dalam nilai wang hari ini, pada kadar anda 4.00% setahun",
		ownRate: "Kadar anda setahun (pilihan)",
		backToRecord: "Guna rekod yang diterbitkan",
		asnb: "Unit amanah ASNB",
		edit: (name: string, value: string) => `Ubah ${name}, ${value}`,
	},
} as const;

/** A scheme of each kind, a bank account, a PRS without a rate, a deposit with its rate, and EPF. */
const PROJECTED_ITEMS = [
	{ id: 1, kind: "asnb", name: "", asAt: "2026-12", value: 2_000_000 },
	{ id: 2, kind: "th", name: "", asAt: "2026-12", value: 1_000_000 },
	{ id: 3, kind: "sspn", name: "", asAt: "2026-12", value: 500_000 },
	{ id: 4, kind: "bank", name: "", asAt: "2026-12", value: 800_000 },
	{ id: 5, kind: "prs", name: "", asAt: "2026-12", value: 1_500_000 },
	{
		id: 6,
		kind: "fd",
		name: "Twelve-month deposit renewed",
		asAt: "2026-12",
		value: 9_999_999_999,
		rate: 385,
	},
	{
		id: 7,
		kind: "epf",
		name: "",
		asAt: "2026-12",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
		enteredOn: "2026-12-01",
	},
];

/** What you own's items at version 5 (#316), on the first load only. */
async function seedProjected(page: Page, items: Record<string, unknown>[]) {
	await page.addInitScript(
		([key, value]) => {
			if (!sessionStorage.getItem("own-seeded")) {
				localStorage.setItem(key, value);
				sessionStorage.setItem("own-seeded", "1");
			}
		},
		[KEY, JSON.stringify({ version: 5, items })],
	);
}

/** Each row's kind, its projection's basis and the schemes its latest-rate lines name. */
const projectionRows = (page: Page) =>
	page.locator("main li[data-kind]").evaluateAll((items) =>
		items.map((li) => ({
			kind: li.getAttribute("data-kind"),
			basis: li
				.querySelector('[data-line="projection"]')
				?.getAttribute("data-basis"),
			latest: [...li.querySelectorAll('[data-line="latest"]')].map((line) =>
				line.getAttribute("data-scheme"),
			),
			needsRate: li.querySelectorAll('[data-line="needs-rate"]').length,
			text: (li as HTMLElement).innerText
				.replaceAll("⁠", "")
				.replace(/\s+/g, " ")
				.trim(),
		})),
	);

for (const lang of LANGS)
	for (const width of [390, 1280] as const)
		test(`${WORDS[lang].path} at ${width}px: each entry at 60 in today's money, a scheme's latest rate on its own entry only, and an own rate and back (#316)`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			const P = PJ[lang];
			const offsite = forbidOffsite(page);
			await fixClock(page);
			await page.setViewportSize({ width, height: 900 });
			await seedProjected(page, PROJECTED_ITEMS);
			await seedSalary(page, 30);
			await page.goto(W.path);
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			await expect(page.locator('[data-note="projections"]')).toHaveText(
				P.uses,
			);
			const byKind = Object.fromEntries(
				(await projectionRows(page)).map((row) => [row.kind, row]),
			);
			for (const scheme of ["asnb", "th", "sspn"] as const) {
				// Its own record, and its own latest rate: never another scheme's beside it.
				expect(byKind[scheme].basis, scheme).toBe("record");
				expect(byKind[scheme].latest, scheme).toEqual([scheme]);
				expect(byKind[scheme].text).toContain(P.latest[scheme]);
				expect(byKind[scheme].text).toContain(P.at60);
				expect(byKind[scheme].text).toContain(P.basis[scheme]);
			}
			for (const kind of ["bank", "prs", "fd", "epf"])
				expect(byKind[kind].latest, kind).toEqual([]);
			expect(byKind.bank.text).toContain(P.basis.bank);
			expect(byKind.prs.basis).toBeUndefined();
			expect(byKind.prs.needsRate).toBe(1);
			expect(byKind.prs.text).toContain(P.needsRate);
			expect(byKind.fd.basis).toBe("deposit");
			expect(byKind.epf.basis).toBe("record");
			// The value typed and "as at" come first, the projection under them (PM316-2, QA316-2).
			for (const kind of ["asnb", "fd", "epf"]) {
				const li = page.locator(`main li[data-kind="${kind}"]`);
				const value = await li.locator('[data-figure="value"]').boundingBox();
				const asAt = await li.locator("[data-as-at]").boundingBox();
				const lines = await li.locator("[data-projection]").boundingBox();
				if (!value || !asAt || !lines) throw new Error(kind);
				expect(lines.y, kind).toBeGreaterThanOrEqual(
					value.y + value.height - 1,
				);
				expect(lines.y, kind).toBeGreaterThanOrEqual(asAt.y + asAt.height - 1);
			}

			// An own rate on ASB, then back to its published record.
			await page
				.getByRole("button", { name: P.edit(P.asnb, "RM 20,000.00") })
				.click();
			let sheet = page.getByRole("dialog");
			await sheet.getByRole("textbox", { name: P.ownRate }).fill("4");
			await sheet.getByRole("button", { name: W.save }).click();
			await expect(page.getByRole("dialog")).toHaveCount(0);
			expect((await stored(page)).items[0].ownRate).toBe(400);
			const own = page.locator('main li[data-kind="asnb"]');
			await expect(own.locator('[data-line="projection"]')).toHaveAttribute(
				"data-basis",
				"own",
			);
			expect(plain(await own.innerText()).replace(/\s+/g, " ")).toContain(
				P.atOwn,
			);
			await expect(own.locator('[data-line="latest"]')).toHaveCount(1);
			await page
				.getByRole("button", { name: P.edit(P.asnb, "RM 20,000.00") })
				.click();
			sheet = page.getByRole("dialog");
			await sheet.getByRole("button", { name: P.backToRecord }).click();
			const box = sheet.getByRole("textbox", { name: P.ownRate });
			await expect(box).toHaveValue("");
			await expect(box).toBeFocused();
			await sheet.getByRole("button", { name: W.save }).click();
			await expect(page.getByRole("dialog")).toHaveCount(0);
			expect((await stored(page)).items[0]).not.toHaveProperty("ownRate");
			await expect(own.locator('[data-line="projection"]')).toHaveAttribute(
				"data-basis",
				"record",
			);
			await page.reload();
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			expect(plain(await own.innerText()).replace(/\s+/g, " ")).toContain(
				P.basis.asnb,
			);
			expect(offsite).toEqual([]);
		});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: no axe violations in light and dark with projections and the own rate's form (#316)`, async ({
		browser,
	}) => {
		const W = WORDS[lang];
		const P = PJ[lang];
		for (const theme of ["light", "dark"] as const) {
			const context = await browser.newContext({ bypassCSP: true });
			const page = await context.newPage();
			await fixClock(page);
			await page.addInitScript(
				([key, value]) => localStorage.setItem(key, value),
				[THEME_KEY, theme],
			);
			await seedProjected(page, PROJECTED_ITEMS);
			await seedSalary(page, 30);
			await page.goto(W.path);
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			await page.addScriptTag({ content: AXE });
			await atRest(page);
			expect(await axeViolations(page), `${theme} list`).toEqual([]);
			await page
				.getByRole("button", { name: P.edit(P.asnb, "RM 20,000.00") })
				.click();
			const sheet = page.getByRole("dialog");
			// Out of range, so the form shows its error too.
			await sheet.getByRole("textbox", { name: P.ownRate }).fill("60");
			await sheet.getByRole("button", { name: W.save }).click();
			await expect(sheet.getByRole("button", { name: W.save })).toBeVisible();
			await atRest(page);
			expect(await axeViolations(page), `${theme} form`).toEqual([]);
			await context.close();
		}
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
			for (const run of await textPast(page, "main li", "li"))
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

// ---------------------------------------------------------------------------------------------
// Each form's shape, filled through the picker (#322): a fixed deposit with its rate and months,
// a vehicle with a share (and no loan to link yet), SSPN and PRS with what's paid in this year,
// and EPF's voluntary contributions paid in this year, its form with no Remove; Remove asking
// first, Keep keeping it. Then a loan linked from What you own's own form: only the loans of the
// item's kind are offered, the link is kept on Commitments' line, and No loan takes it off.

/** #322's words, typed from the copy (§5, §10, §23, §24). */
const FW = {
	en: {
		fd: "Fixed deposit",
		vehicle: "Vehicle",
		sspn: "SSPN",
		prs: "PRS",
		rateField: "Rate a year (optional)",
		placed: "Placed in (optional)",
		matures: "Matures on (optional)",
		month: "Month",
		year: "Year",
		feb: "February",
		share: "Your share",
		paidIn: "Paid in so far in 2026 (optional)",
		takenOut: "Taken out so far in 2026 (optional)",
		paidInEpf: "Voluntary contributions paid in so far in 2026 (optional)",
		fdLines: ["3.85% a year", "Matures in February 2027"],
		shareLine: "Your share: 50% of RM 60,000.00",
		paidLine: (amount: string) => `Paid in so far in 2026: ${amount}`,
		takenLine: "Taken out so far in 2026: RM 500.00",
		paidEpfLine: "Voluntary contributions paid in so far in 2026: RM 1,200.00",
		removeAsk: (name: string) => `Remove ${name}?`,
		keep: "Keep",
		loanQuestion: "Is there a loan on it?",
		noLoan: "No loan",
		loanOption: (name: string, owed: string) => `${name} (owed ${owed})`,
		afterLoan: "Yours after the loan: RM 200,000.00 (owed RM 300,000.00)",
		edit: (name: string, value: string) => `Edit ${name}, ${value}`,
	},
	ms: {
		fd: "Deposit tetap",
		vehicle: "Kenderaan",
		sspn: "SSPN",
		prs: "PRS",
		rateField: "Kadar setahun (pilihan)",
		placed: "Bermula pada (pilihan)",
		matures: "Matang pada (pilihan)",
		month: "Bulan",
		year: "Tahun",
		feb: "Februari",
		share: "Bahagian anda",
		paidIn: "Jumlah dibayar bagi tahun 2026 setakat ini (pilihan)",
		takenOut: "Jumlah dikeluarkan bagi tahun 2026 setakat ini (pilihan)",
		paidInEpf: "Caruman sukarela bagi tahun 2026 setakat ini (pilihan)",
		fdLines: ["3.85% setahun", "Akan matang pada Februari 2027"],
		shareLine: "Bahagian anda: 50% daripada RM 60,000.00",
		paidLine: (amount: string) =>
			`Jumlah dibayar bagi tahun 2026 setakat ini: ${amount}`,
		takenLine: "Jumlah dikeluarkan bagi tahun 2026 setakat ini: RM 500.00",
		paidEpfLine: "Caruman sukarela bagi tahun 2026 setakat ini: RM 1,200.00",
		removeAsk: (name: string) => `Buang ${name}?`,
		keep: "Kekalkan",
		loanQuestion: "Adakah terdapat pinjaman untuknya?",
		noLoan: "Tiada pinjaman",
		loanOption: (name: string, owed: string) => `${name} (baki hutang ${owed})`,
		afterLoan:
			"Milik anda selepas pinjaman: RM 200,000.00 (baki hutang RM 300,000.00)",
		edit: (name: string, value: string) => `Ubah ${name}, ${value}`,
	},
} as const;

/** Opens a kind's form through the picker, focus on its name. */
async function pickKind(page: Page, W: (typeof WORDS)[Lang], kind: string) {
	await page.getByRole("button", { name: W.add }).click();
	const sheet = page.getByRole("dialog");
	await expect(sheet).toHaveAccessibleName(W.picker);
	await sheet.getByRole("button", { name: tileName(kind) }).click();
	await expect(sheet).toHaveAccessibleName(kind);
	await expect(sheet.getByRole("textbox", { name: W.name })).toBeFocused();
	return sheet;
}

/** Picks a month and a year in one of a form's month fields, by its legend. */
async function pickMonth(
	page: Page,
	legend: string,
	F: (typeof FW)[Lang],
	month: string,
	year: string,
) {
	const group = page.getByRole("dialog").getByRole("group", { name: legend });
	await group.getByRole("button", { name: new RegExp(`${F.month}$`) }).click();
	await page.getByRole("option", { name: month, exact: true }).click();
	await expect(page.getByRole("listbox")).toHaveCount(0);
	await group.getByRole("button", { name: new RegExp(`${F.year}$`) }).click();
	await page.getByRole("option", { name: year, exact: true }).click();
	await expect(page.getByRole("listbox")).toHaveCount(0);
}

/** An item's row in the list, by the start of its text. */
const rowOf = async (page: Page, W: (typeof WORDS)[Lang], start: string) =>
	(await rows(page, W.list)).find((text) => text.startsWith(start)) ?? "";

for (const lang of LANGS)
	test(`${WORDS[lang].path}: each form's shape through the picker: a deposit's rate and months, a vehicle's share, what's paid in this year, EPF with no Remove, and Remove asking first (#322)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		const F = FW[lang];
		const offsite = forbidOffsite(page);
		await fixClock(page);
		await seedSalary(page, 30);
		await page.setViewportSize({ width: 390, height: 900 });
		await page.goto(W.path);
		await page.getByRole("region", { name: W.list, exact: true }).waitFor();

		// A fixed deposit: its value, its rate, the month placed and the month it matures.
		let sheet = await pickKind(page, W, F.fd);
		await sheet.getByRole("textbox", { name: W.value }).fill("10000");
		await sheet.getByRole("textbox", { name: F.rateField }).fill("3.85");
		await pickMonth(page, F.placed, F, F.feb, "2026");
		await pickMonth(page, F.matures, F, F.feb, "2027");
		await sheet.getByRole("button", { name: W.save }).click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		const fd = await rowOf(page, W, F.fd);
		for (const line of F.fdLines) expect(fd).toContain(line);
		expect(fd).toContain("RM 10,000.00");

		// A vehicle owned with someone: its share, and no loan question with no car loan to link.
		sheet = await pickKind(page, W, F.vehicle);
		await sheet.getByRole("textbox", { name: W.valueThing }).fill("60000");
		await sheet.getByRole("textbox", { name: F.share }).fill("50");
		await expect(
			sheet.getByRole("radiogroup", { name: F.loanQuestion }),
		).toHaveCount(0);
		await sheet.getByRole("button", { name: W.save }).click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		expect(await rowOf(page, W, F.vehicle)).toContain(F.shareLine);

		// SSPN: paid in and taken out this year, kept with the year.
		sheet = await pickKind(page, W, F.sspn);
		await sheet.getByRole("textbox", { name: W.value }).fill("12000");
		await sheet.getByRole("textbox", { name: F.paidIn }).fill("3000");
		await sheet.getByRole("textbox", { name: F.takenOut }).fill("500");
		await sheet.getByRole("button", { name: W.save }).click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		const sspn = await rowOf(page, W, F.sspn);
		expect(sspn).toContain(F.paidLine("RM 3,000.00"));
		expect(sspn).toContain(F.takenLine);

		// PRS: paid in this year, and nothing to take out.
		sheet = await pickKind(page, W, F.prs);
		await sheet.getByRole("textbox", { name: W.value }).fill("15000");
		await expect(sheet.getByRole("textbox", { name: /2026/ })).toHaveCount(1);
		await sheet.getByRole("textbox", { name: F.paidIn }).fill("2000");
		await sheet.getByRole("button", { name: W.save }).click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		expect(await rowOf(page, W, F.prs)).toContain(F.paidLine("RM 2,000.00"));

		// EPF: the voluntary contributions paid in this year; its form has no Remove.
		await page.getByRole("button", { name: W.epfEdit }).click();
		sheet = page.getByRole("dialog");
		await expect(sheet).toHaveAccessibleName(W.epf);
		await sheet.getByRole("textbox", { name: W.persaraan }).fill("45000");
		await sheet.getByRole("textbox", { name: F.paidInEpf }).fill("1200");
		await expect(
			sheet.getByRole("button", { name: new RegExp(`^${W.yes}`) }),
		).toHaveCount(0);
		await sheet.getByRole("button", { name: W.save }).click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		expect(await rowOf(page, W, W.epf)).toContain(F.paidEpfLine);
		await page.getByRole("button", { name: W.epfEdit }).click();
		await expect(
			page.getByRole("dialog").getByRole("button", { name: W.cancel }),
		).toBeVisible();
		await expect(
			page
				.getByRole("dialog")
				.getByRole("button", { name: new RegExp(`^${W.yes}`) }),
		).toHaveCount(0);
		await page.keyboard.press("Escape");
		await expect(page.getByRole("dialog")).toHaveCount(0);

		// Kept as typed: whole sen, a rate in basis points, a share in hundredths of a percent.
		const items = (await stored(page)).items;
		expect(items).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					kind: "fd",
					value: 1_000_000,
					rate: 385,
					placed: "2026-02",
					maturity: "2027-02",
				}),
				expect.objectContaining({
					kind: "vehicle",
					value: 6_000_000,
					share: 5000,
				}),
				expect.objectContaining({
					kind: "sspn",
					value: 1_200_000,
					paidThisYear: { year: 2026, amount: 300_000 },
					takenOutThisYear: { year: 2026, amount: 50_000 },
				}),
				expect.objectContaining({
					kind: "prs",
					value: 1_500_000,
					paidThisYear: { year: 2026, amount: 200_000 },
				}),
				expect.objectContaining({
					kind: "epf",
					paidThisYear: { year: 2026, amount: 120_000 },
				}),
			]),
		);

		// Remove asks first: Keep keeps it, focus back on Remove; Remove then takes it off.
		await page
			.getByRole("button", { name: F.edit(F.vehicle, "RM 30,000.00") })
			.click();
		sheet = page.getByRole("dialog");
		const remove = sheet.getByRole("button", { name: W.remove(F.vehicle) });
		await remove.click();
		const ask = sheet.getByRole("group", { name: F.removeAsk(F.vehicle) });
		await expect(ask).toBeVisible();
		await ask.getByRole("button", { name: F.keep, exact: true }).click();
		await expect(ask).toHaveCount(0);
		await expect(remove).toBeFocused();
		await remove.click();
		await sheet
			.getByRole("group", { name: F.removeAsk(F.vehicle) })
			.getByRole("button", { name: W.yes, exact: true })
			.click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		expect(await rowOf(page, W, F.vehicle)).toBe("");
		expect(
			(await stored(page)).items.some(
				(item: { kind: string }) => item.kind === "vehicle",
			),
		).toBe(false);
		expect(await sideways(page)).toBe(0);
		expect(offsite).toEqual([]);
	});

/** A house loan with its amount owed, and a car loan: one of each kind to link. */
const LOAN_LINES = [
	{
		id: 1,
		kind: "house",
		amount: 185_000,
		name: "Rumah Kajang",
		enteredIn: "2026-12",
		owed: 30_000_000,
	},
	{
		id: 2,
		kind: "car",
		amount: 70_000,
		name: "Myvi",
		enteredIn: "2026-12",
		owed: 2_000_000,
	},
];

for (const lang of LANGS)
	test(`${WORDS[lang].path}: a loan linked from What you own's own form, only the item's kind offered, and No loan taking it off (#322)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		const F = FW[lang];
		const offsite = forbidOffsite(page);
		await fixClock(page);
		await seedCommitments(page, LOAN_LINES);
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto(W.path);
		await page.getByRole("region", { name: W.list, exact: true }).waitFor();

		// A property: the house loan is offered, the car loan isn't, and No loan is chosen.
		const sheet = await pickKind(page, W, W.property);
		const loans = sheet.getByRole("radiogroup", { name: F.loanQuestion });
		await expect(loans.getByRole("radio")).toHaveCount(2);
		await expect(loans.getByRole("radio", { name: F.noLoan })).toBeChecked();
		await expect(loans.getByRole("radio", { name: /Myvi/ })).toHaveCount(0);
		await sheet.getByRole("textbox", { name: W.valueThing }).fill("500000");
		// The radio's drawn circle sits over its input: its label is the target, as a person's.
		await loans
			.getByText(F.loanOption("Rumah Kajang", "RM 300,000.00"), { exact: true })
			.click();
		await expect(
			loans.getByRole("radio", {
				name: F.loanOption("Rumah Kajang", "RM 300,000.00"),
			}),
		).toBeChecked();
		await sheet.getByRole("button", { name: W.save }).click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		expect(await rowOf(page, W, W.property)).toContain(F.afterLoan);
		const id = (await stored(page)).items.find(
			(item: { kind: string }) => item.kind === "property",
		).id;
		expect(await storedLines(page)).toMatchObject([
			{ id: 1, assetId: id },
			{ id: 2 },
		]);
		expect((await storedLines(page))[1]).not.toHaveProperty("assetId");

		// A vehicle is offered the car loan only.
		const vehicle = await pickKind(page, W, F.vehicle);
		const carLoans = vehicle.getByRole("radiogroup", {
			name: F.loanQuestion,
		});
		await expect(carLoans.getByRole("radio")).toHaveCount(2);
		await expect(
			carLoans.getByRole("radio", {
				name: F.loanOption("Myvi", "RM 20,000.00"),
			}),
		).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(page.getByRole("dialog")).toHaveCount(0);

		// No loan takes the link off; the loan stays on Commitments.
		await page
			.getByRole("button", { name: F.edit(W.property, "RM 500,000.00") })
			.click();
		const choice = page
			.getByRole("dialog")
			.getByRole("radiogroup", { name: F.loanQuestion });
		await choice.getByText(F.noLoan, { exact: true }).click();
		await expect(choice.getByRole("radio", { name: F.noLoan })).toBeChecked();
		await page
			.getByRole("dialog")
			.getByRole("button", { name: W.save })
			.click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		await expect(page.locator("[data-after-loan]")).toHaveCount(0);
		const lines = await storedLines(page);
		expect(lines).toHaveLength(2);
		expect(lines[0]).not.toHaveProperty("assetId");
		expect(offsite).toEqual([]);
	});

/** #438's small projections (drafts): "less than RM 1,000", and one figure when a range's ends round alike. */
const SMALL = {
	en: {
		less: "At 60: less than RM 1,000 in today's money, on commercial banks' average conventional savings rate (BNM), 2016 to 2025",
		one: "At 60: about RM 6,000 in today's money, on commercial banks' average conventional savings rate (BNM), 2016 to 2025",
	},
	ms: {
		less: "Pada umur 60: kurang daripada RM 1,000 dalam nilai wang hari ini, berdasarkan kadar simpanan purata bank perdagangan konvensional (BNM) dari 2016 hingga 2025",
		one: "Pada umur 60: kira-kira RM 6,000 dalam nilai wang hari ini, berdasarkan kadar simpanan purata bank perdagangan konvensional (BNM) dari 2016 hingga 2025",
	},
} as const;

for (const lang of LANGS)
	for (const width of [390, 1280] as const)
		test(`${WORDS[lang].path} at ${width}px: a small projection reads less than RM 1,000, and a range whose ends round alike one figure (#438)`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			await fixClock(page);
			await page.setViewportSize({ width, height: 900 });
			// RM 400 and RM 8,000 in bank accounts, at BNM's record, 30 years from 60.
			await seedProjected(page, [
				{ id: 1, kind: "bank", name: "Small", asAt: "2026-12", value: 40_000 },
				{
					id: 2,
					kind: "bank",
					name: "Larger",
					asAt: "2026-12",
					value: 800_000,
				},
			]);
			await seedSalary(page, 30);
			await page.goto(W.path);
			await page.getByRole("region", { name: W.list, exact: true }).waitFor();
			const lines = await page
				.locator('main [data-line="projection"]')
				.evaluateAll((all) =>
					all.map((line) =>
						(line as HTMLElement).innerText
							.replaceAll("\u2060", "")
							.replace(/\s+/g, " ")
							.trim(),
					),
				);
			expect(lines).toEqual([SMALL[lang].less, SMALL[lang].one]);
			expect(await sideways(page)).toBe(0);
		});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: a click and typing in a new EPF item's account keeps every digit, and a minus sign stays with its error (#436)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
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
		expect(await stored(page)).toBeNull();
		// Put right, it saves every digit typed.
		await sejahtera.fill("500");
		await epf.getByRole("button", { name: W.save }).click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		const item = (await stored(page)).items.find(
			(each: { kind: string }) => each.kind === "epf",
		);
		expect(item.epf).toEqual({
			persaraan: 6_800_000,
			sejahtera: 50_000,
			fleksibel: 0,
		});
		expect(offsite).toEqual([]);
	});
