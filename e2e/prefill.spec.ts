// Prefilled links on Your map in a real browser (#183, spec #181 "Testing Decisions", seam 3): the
// link's values leave the address and history at once, stay in this tab across a reload, don't
// reach another tab, and never travel in a request. The band fits a phone with 200% text.

import type { Page, Request } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize, sideways, WHAT_YOU_OWN_KEY } from "./page";
import { SIMULATOR_KEY } from "./simulator";

const TITLE = "These details came from a link";
const MALAY_TITLE = "Butiran ini daripada pautan";
/** Values no page would hold by chance, so finding them anywhere means the link's. */
const LINK = "gross=5123.45&age=37&epf=67891";
const VALUES = ["5123", "67891", "gross", "epf="];

const band = (page: Page, name = TITLE) => page.getByRole("region", { name });
/** The EPF retirement savings tile's figure (#421): `data-now` is the savings it starts from, in sen. */
const retire = (page: Page) => page.locator('[data-figure="retire"]');

/** Every request the page makes, with its body, from now on. */
function recordRequests(page: Page): string[] {
	const seen: string[] = [];
	const add = (request: Request) =>
		seen.push(`${request.url()} ${request.postData() ?? ""}`);
	page.on("request", add);
	return seen;
}

test("opening a link: the values show, the address and history lose them, and nothing is saved", async ({
	page,
}) => {
	const requests = recordRequests(page);
	await page.goto("/salary");
	await page.goto(`/map?utm_source=chatgpt.com#${LINK}`);
	await expect(band(page)).toBeVisible();
	await expect(retire(page)).toHaveAttribute("data-now", "6789100");
	await expect(page).toHaveURL(/\/map\?utm_source=chatgpt\.com$/);
	expect(await page.evaluate(() => location.hash)).toBe("");
	// Nothing saved to the device before Save.
	expect(
		await page.evaluate((key) => localStorage.getItem(key), SALARY_KEY),
	).toBeNull();
	// No entry in this tab's history holds the link: Back goes to the page before it, and Forward
	// returns to Your map without it.
	await page.goBack();
	await expect(page).toHaveURL(/\/salary$/);
	await page.goForward();
	await expect(page).toHaveURL(/\/map\?utm_source=chatgpt\.com$/);
	await expect(band(page)).toBeVisible();
	// No request carried a link value, to this site or any other.
	const carrying = requests.filter((r) => VALUES.some((v) => r.includes(v)));
	expect(carrying).toEqual([]);
});

test("an ordinary link with `epf` doesn't say the Simulator uses what you own from a link (#320, Q8)", async ({
	page,
}) => {
	await page.goto(`/map#${LINK}`);
	await expect(band(page)).toBeVisible();
	await page.goto("/simulator");
	await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	await expect(page.locator('[data-note="from-link"]')).toHaveCount(0);
});

test("a reload keeps the unsaved details; another tab doesn't see them", async ({
	page,
	context,
}) => {
	await page.goto(`/map#${LINK}`);
	await expect(band(page)).toBeVisible();
	await page.reload();
	await expect(band(page)).toBeVisible();
	await expect(retire(page)).toHaveAttribute("data-now", "6789100");

	const other = await context.newPage();
	await other.goto("/map");
	await expect(other.getByRole("heading", { level: 1 })).toBeVisible();
	await expect(band(other)).toHaveCount(0);
	await expect(
		other.getByRole("heading", { name: "Nothing on your map yet" }),
	).toBeVisible();
	await other.close();
});

test("the language switch keeps the unsaved details", async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto(`/map#${LINK}`);
	await expect(band(page)).toBeVisible();
	await page.getByRole("link", { name: "Bahasa Melayu" }).first().click();
	await expect(page).toHaveURL(/\/ms\/map$/);
	await expect(band(page, MALAY_TITLE)).toBeVisible();
});

test("Discard brings back the saved Details and leaves them as they were", async ({
	page,
}) => {
	await page.goto("/salary");
	const record = savedRecord();
	await page.evaluate(
		([key, value]) => localStorage.setItem(key, value),
		[SALARY_KEY, record],
	);
	await page.goto(`/map#${LINK}`);
	await expect(band(page)).toBeVisible();
	await page.getByRole("button", { name: "Discard" }).click();
	await expect(page.locator(":focus")).toHaveText(
		/Link details discarded\.\s*Showing your saved details\./,
	);
	await expect(band(page)).toHaveCount(0);
	expect(
		await page.evaluate((key) => localStorage.getItem(key), SALARY_KEY),
	).toBe(record);
	await page.reload();
	await expect(band(page)).toHaveCount(0);
});

test("the band scrolls with the page", async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 700 });
	await page.goto(`/map#${LINK}`);
	await expect(band(page)).toBeVisible();
	const position = await band(page).evaluate(
		(el) => getComputedStyle(el).position,
	);
	expect(["static", "relative"]).toContain(position);
	await page.mouse.wheel(0, 2000);
	await expect(band(page)).not.toBeInViewport();
});

for (const width of [320, 375] as const)
	for (const path of ["/map", "/ms/map", "/salary", "/ms/salary"] as const)
		test(`the band at ${width}px with 200% text, ${path}: no sideways scroll`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, 200);
			await page.goto("/salary");
			await page.evaluate(
				([key, value]) => localStorage.setItem(key, value),
				[SALARY_KEY, savedRecord()],
			);
			// Saved Details that differ, and every note: the band at its longest.
			await page.goto(`${path}#${LINK}&kids=x&year=2027`);
			await expect(
				band(page, path.startsWith("/ms") ? MALAY_TITLE : TITLE),
			).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			expect(await sideways(page)).toBe(0);
		});

test("a link too long to be real is cleared from the address, with its note (SEC183-1)", async ({
	page,
}) => {
	// Past 2,000 characters (#320 raised it from 1,000 for 20 What you own items).
	await page.goto(`/map#${LINK}&pad=${"x".repeat(2000)}`);
	await expect(
		page.getByRole("region", {
			name: "Some values in the link couldn't be used.",
		}),
	).toBeVisible();
	await expect(page).toHaveURL(/\/map$/);
});

test("a link with nothing usable keeps the earlier unsaved details, with its note (CR183-1)", async ({
	page,
}) => {
	await page.goto(`/map#${LINK}`);
	await expect(band(page)).toBeVisible();
	await page.evaluate(() => {
		location.hash = "gross=abc";
	});
	await expect(
		band(page).getByText("Some values in the link couldn't be used."),
	).toBeVisible();
	await expect(retire(page)).toHaveAttribute("data-now", "6789100");
	await expect(page).toHaveURL(/\/map$/);
});

test("Save as my details keeps them on this device: a reload and another tab show them, with no band (#184)", async ({
	page,
	context,
}) => {
	await page.goto(`/map#${LINK}&year=2025`);
	await page.getByRole("button", { name: "Save as my details" }).click();
	await expect(page.locator(":focus")).toHaveText(
		"Saved as your details on this device",
	);
	const saved = JSON.parse(
		(await page.evaluate((key) => localStorage.getItem(key), SALARY_KEY)) ??
			"null",
	);
	expect(saved).toMatchObject({ salary: 512345, age: 37 });
	expect(saved).not.toHaveProperty("year");
	await page.reload();
	await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	await expect(band(page)).toHaveCount(0);
	await expect(retire(page)).toHaveAttribute("data-now", "6789100");
	const other = await context.newPage();
	await other.goto("/map");
	await expect(retire(other)).toHaveAttribute("data-now", "6789100");
	await other.close();
});

test("a link opened on Salary: the same unsaved details on Your map and in Malay, hash cleared, nothing sent (#185)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	const requests = recordRequests(page);
	await page.goto(`/salary?utm_source=chatgpt.com#${LINK}&status=single`);
	await expect(band(page)).toBeVisible();
	await expect(page).toHaveURL(/\/salary\?utm_source=chatgpt\.com$/);
	await page.getByRole("link", { name: "See Your map" }).first().click();
	await expect(page).toHaveURL(/\/map$/);
	await expect(band(page)).toBeVisible();
	await expect(retire(page)).toHaveAttribute("data-now", "6789100");
	await page.getByRole("link", { name: "Bahasa Melayu" }).first().click();
	await expect(page).toHaveURL(/\/ms\/map$/);
	await expect(band(page, MALAY_TITLE)).toBeVisible();
	await page.goto("/ms/salary");
	await expect(band(page, MALAY_TITLE)).toBeVisible();
	expect(
		await page.evaluate((key) => localStorage.getItem(key), SALARY_KEY),
	).toBeNull();
	const carrying = requests.filter((r) => VALUES.some((v) => r.includes(v)));
	expect(carrying).toEqual([]);
});

// Commitments from a prefilled link (#229, decided on #193): the link's lines show unsaved, the
// address loses them, Replace swaps the whole saved list, and Discard leaves it as it was, in
// English and Malay.
const COMMITMENTS_KEY = "petawang-commitments";
const COMMITMENT_LINK = "loan=car:706.71&card=3123.45&pay=rent:901.23";
const COMMITMENT_VALUES = ["706.71", "3123", "901.23", "loan=", "pay="];
const COMMITMENTS = {
	"/commitments": {
		title: TITLE,
		line: "This page shows commitments from a link. They aren't saved yet.",
		replaceNote: "Saving replaces your whole commitments list.",
		replace: "Replace my details",
		discard: "Discard",
		saved: "Saved as your details on this device",
		discarded: "Link details discarded.",
		loans: "Loans and credit",
		payments: "Other monthly payments",
		rows: [
			"Car or motorbike loan",
			"RM 706.71",
			"Credit card",
			"RM 156.17",
			"Rent",
			"RM 901.23",
		],
	},
	"/ms/commitments": {
		title: MALAY_TITLE,
		line: "Halaman ini menunjukkan komitmen daripada pautan. Komitmen ini belum disimpan.",
		replaceNote: "Menyimpan akan menggantikan seluruh senarai komitmen anda.",
		replace: "Gantikan butiran saya",
		save: "Simpan sebagai butiran saya",
		discard: "Buang",
		saved: "Disimpan sebagai butiran anda pada peranti ini",
		discarded: "Butiran daripada pautan dibuang.",
		loans: "Pinjaman dan kredit",
		payments: "Bayaran bulanan lain",
		rows: [
			"Pinjaman kereta atau motosikal",
			"RM 706.71",
			"Kad kredit",
			"RM 156.17",
			"Sewa",
			"RM 901.23",
		],
	},
} as const;
/** A saved list the link would replace: one named loan, entered this month. */
const SAVED_COMMITMENTS = () => {
	const today = new Date();
	const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
	return JSON.stringify({
		lines: [
			{
				id: 1,
				kind: "house",
				amount: 150_000,
				name: "Rumah",
				enteredIn: month,
			},
		],
		guarantor: "no",
	});
};
const storedCommitments = (page: Page) =>
	page.evaluate((key) => localStorage.getItem(key), COMMITMENTS_KEY);

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: a link's commitments show unsaved, leave the address, and Replace swaps the whole list (#229)`, async ({
		page,
	}) => {
		const w = COMMITMENTS[path];
		const requests = recordRequests(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(path);
		await page.evaluate(
			([key, value]) => localStorage.setItem(key, value),
			[COMMITMENTS_KEY, SAVED_COMMITMENTS()],
		);
		const before = await storedCommitments(page);
		await page.goto(`${path}?utm_source=chatgpt.com#${COMMITMENT_LINK}`);
		const region = band(page, w.title);
		await expect(region).toBeVisible();
		await expect(region).toContainText(w.line);
		await expect(region).toContainText(w.replaceNote);
		await expect(page).toHaveURL(
			new RegExp(`${path}\\?utm_source=chatgpt\\.com$`),
		);
		expect(await page.evaluate(() => location.hash)).toBe("");
		// Only the link's lines, named by their kind: the saved house loan isn't among them.
		const lists = page.getByRole("main");
		for (const words of w.rows) await expect(lists).toContainText(words);
		await expect(lists).not.toContainText("Rumah");
		expect(await storedCommitments(page)).toBe(before);
		// A reload keeps them in this tab, still unsaved.
		await page.reload();
		await expect(band(page, w.title)).toBeVisible();
		await expect(page.getByRole("main")).toContainText(w.rows[0]);
		expect(await storedCommitments(page)).toBe(before);

		await page.getByRole("button", { name: w.replace }).click();
		await expect(page.locator("#unsaved-done")).toBeFocused();
		await expect(page.locator("#unsaved-done")).toContainText(w.saved);
		// Numbered past the replaced list's id, so none is given again (QA330-1).
		expect(JSON.parse((await storedCommitments(page)) ?? "null")).toEqual({
			lines: [
				expect.objectContaining({
					id: 2,
					kind: "car",
					amount: 70_671,
					name: "",
				}),
				expect.objectContaining({
					id: 3,
					kind: "card",
					amount: 312_345,
					name: "",
				}),
				expect.objectContaining({
					id: 4,
					kind: "rent",
					amount: 90_123,
					name: "",
				}),
			],
			guarantor: "no",
		});
		// No request carried a link value, to this site or any other.
		const carrying = requests.filter((r) =>
			COMMITMENT_VALUES.some((v) => r.includes(v)),
		);
		expect(carrying).toEqual([]);
	});

for (const path of ["/commitments", "/ms/commitments"] as const)
	test(`${path}: Discard drops the link's lines and the saved list shows as it was (#229)`, async ({
		page,
	}) => {
		const w = COMMITMENTS[path];
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto(path);
		await page.evaluate(
			([key, value]) => localStorage.setItem(key, value),
			[COMMITMENTS_KEY, SAVED_COMMITMENTS()],
		);
		const before = await storedCommitments(page);
		await page.goto(`${path}#${COMMITMENT_LINK}`);
		await expect(band(page, w.title)).toBeVisible();
		await band(page, w.title)
			.getByRole("button", { name: w.discard, exact: true })
			.click();
		await expect(page.locator("#unsaved-done")).toBeFocused();
		await expect(page.locator("#unsaved-done")).toContainText(w.discarded);
		await expect(page.getByRole("region", { name: w.loans })).toContainText(
			"Rumah",
		);
		await expect(page.getByRole("region", { name: w.payments })).toHaveCount(1);
		await expect(page.getByRole("main")).not.toContainText(w.rows[0]);
		expect(await storedCommitments(page)).toBe(before);
	});

for (const width of [320, 375] as const)
	for (const path of ["/commitments", "/ms/commitments"] as const)
		test(`the band with commitments at ${width}px with 200% text, ${path}: no sideways scroll (#229)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, 200);
			await page.goto(path);
			await page.evaluate(
				([key, value]) => localStorage.setItem(key, value),
				[COMMITMENTS_KEY, SAVED_COMMITMENTS()],
			);
			// Every line of the band: commitments only, Replace, and the unusable note.
			await page.goto(`${path}#${COMMITMENT_LINK}&loan=boat:1`);
			await expect(band(page, COMMITMENTS[path].title)).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			expect(await sideways(page)).toBe(0);
		});

// What you own (#320, decided on #283): `own` items and EPF's keys, held unsaved in the tab, on
// What you own, Your map's Net worth tile and the Simulator; Replace swaps the whole list and takes
// the Simulator's include boxes back on; form hashes are never links.
const OWN = {
	"/what-you-own": {
		title: TITLE,
		line: "This link brought what you own. It isn't saved yet.",
		replaceNote: "Saving replaces your whole What you own list.",
		replace: "Replace my details",
		save: "Save as my details",
		discard: "Discard",
		saved: "Saved as your details on this device",
		discarded: "Link details discarded.",
		rows: ["ASNB unit trust", "RM 12,345.67", "Gold", "RM 8,765.43"],
		map: "/map",
		simulator: "/simulator",
		simulatorLine:
			"This page uses what you own from a link. It isn't saved yet.",
	},
	"/ms/what-you-own": {
		title: MALAY_TITLE,
		line: "Pautan ini mengandungi senarai harta anda. Senarai ini belum disimpan.",
		replaceNote: "Menyimpan akan menggantikan seluruh senarai di Harta anda.",
		replace: "Gantikan butiran saya",
		save: "Simpan sebagai butiran saya",
		discard: "Buang",
		saved: "Disimpan sebagai butiran anda pada peranti ini",
		discarded: "Butiran daripada pautan dibuang.",
		rows: ["Unit amanah ASNB", "RM 12,345.67", "Emas", "RM 8,765.43"],
		map: "/ms/map",
		simulator: "/ms/simulator",
		simulatorLine:
			"Halaman ini menggunakan senarai harta anda daripada pautan. Senarai ini belum disimpan.",
	},
} as const;
const OWN_LINK = "own=asnb:12345.67&own=gold:8765.43&epfs=1234.56";
const OWN_VALUES = ["12345", "8765", "1234.56", "own=", "epfs"];
const SAVED_OWN = () =>
	JSON.stringify({
		version: 5,
		items: [
			{
				id: 1,
				kind: "bank",
				name: "Kopi fund",
				asAt: "2026-01",
				value: 10_000,
			},
			{ id: 2, kind: "property", name: "", asAt: "2026-01", value: 100_000 },
		],
	});
const SAVED_SALARY = () =>
	JSON.stringify({
		salary: 500_000,
		age: 30,
		status: "single",
		children: 0,
		skbbk: true,
		zakat: false,
		wifeDeduction: false,
		savedOn: "2026-06-05",
	});
const stored = (page: Page, key: string) =>
	page.evaluate((k) => localStorage.getItem(k), key);
const seed = (page: Page, more: [string, string][] = []) =>
	page.evaluate(
		(pairs) => {
			for (const [key, value] of pairs) localStorage.setItem(key, value);
		},
		[
			[SALARY_KEY, SAVED_SALARY()],
			[WHAT_YOU_OWN_KEY, SAVED_OWN()],
			...more,
		] as [string, string][],
	);

for (const path of ["/what-you-own", "/ms/what-you-own"] as const)
	test(`${path}: a link's items show unsaved on What you own, Your map and the Simulator; Replace swaps the whole list and clears the include boxes (#320)`, async ({
		page,
	}) => {
		const w = OWN[path];
		const requests = recordRequests(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(path);
		await seed(page, [
			[SIMULATOR_KEY, JSON.stringify({ version: 2, off: [1] })],
		]);
		const before = await stored(page, WHAT_YOU_OWN_KEY);
		await page.goto(`${path}?utm_source=chatgpt.com#${OWN_LINK}`);
		const region = band(page, w.title);
		await expect(region).toBeVisible();
		await expect(region).toContainText(w.line);
		await expect(region).toContainText(w.replaceNote);
		await expect(page).toHaveURL(
			new RegExp(`${path}\\?utm_source=chatgpt\\.com$`),
		);
		expect(await page.evaluate(() => location.hash)).toBe("");
		const main = page.getByRole("main");
		for (const words of w.rows) await expect(main).toContainText(words);
		await expect(main).not.toContainText("Kopi fund");
		expect(await stored(page, WHAT_YOU_OWN_KEY)).toBe(before);
		// The link's list, unsaved, on Your map's card and in the Simulator too.
		await page.goto(w.map);
		await expect(
			page.locator('[data-figure="net-worth"]').last(),
		).toHaveAttribute("data-sen", String(1_234_567 + 876_543 + 123_456));
		await page.goto(w.simulator);
		await expect(page.locator('[data-note="from-link"]')).toContainText(
			w.simulatorLine,
		);
		// A reload keeps them in this tab, still unsaved.
		await page.goto(path);
		await page.reload();
		await expect(band(page, w.title)).toBeVisible();
		expect(await stored(page, WHAT_YOU_OWN_KEY)).toBe(before);

		await page.getByRole("button", { name: w.replace }).click();
		await expect(page.locator("#unsaved-done")).toBeFocused();
		await expect(page.locator("#unsaved-done")).toContainText(w.saved);
		const after = JSON.parse((await stored(page, WHAT_YOU_OWN_KEY)) ?? "null");
		// Numbered past the replaced list's ids, so none is given again.
		expect(after.items).toEqual([
			{
				id: 3,
				kind: "asnb",
				name: "",
				asAt: expect.any(String),
				value: 1_234_567,
			},
			{
				id: 4,
				kind: "gold",
				name: "",
				asAt: expect.any(String),
				value: 876_543,
			},
			expect.objectContaining({
				kind: "epf",
				epf: { persaraan: 0, sejahtera: 123_456, fleksibel: 0 },
			}),
		]);
		expect(
			JSON.parse((await stored(page, SIMULATOR_KEY)) ?? "{}"),
		).not.toHaveProperty("off");
		// No request carried a link value, to this site or any other.
		expect(
			requests.filter((r) => OWN_VALUES.some((v) => r.includes(v))),
		).toEqual([]);
	});

// With nothing saved on What you own, the band offers Save, not Replace, and says nothing of
// replacing (#322): Save keeps the link's items, and a reload shows them with no band.
for (const path of ["/what-you-own", "/ms/what-you-own"] as const)
	test(`${path}: with nothing saved, Save keeps the link's items on this device, and a reload shows them with no band (#322)`, async ({
		page,
	}) => {
		const w = OWN[path];
		const requests = recordRequests(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${path}#${OWN_LINK}`);
		const region = band(page, w.title);
		await expect(region).toContainText(w.line);
		await expect(region).not.toContainText(w.replaceNote);
		await expect(region.getByRole("button", { name: w.replace })).toHaveCount(
			0,
		);
		expect(await stored(page, WHAT_YOU_OWN_KEY)).toBeNull();
		await region.getByRole("button", { name: w.save }).click();
		await expect(page.locator("#unsaved-done")).toBeFocused();
		await expect(page.locator("#unsaved-done")).toContainText(w.saved);
		const after = JSON.parse((await stored(page, WHAT_YOU_OWN_KEY)) ?? "null");
		expect(after.items).toEqual([
			expect.objectContaining({ kind: "asnb", value: 1_234_567 }),
			expect.objectContaining({ kind: "gold", value: 876_543 }),
			expect.objectContaining({
				kind: "epf",
				epf: { persaraan: 0, sejahtera: 123_456, fleksibel: 0 },
			}),
		]);
		await page.reload();
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
		await expect(band(page, w.title)).toHaveCount(0);
		const main = page.getByRole("main");
		for (const words of w.rows) await expect(main).toContainText(words);
		expect(
			requests.filter((r) => OWN_VALUES.some((v) => r.includes(v))),
		).toEqual([]);
	});

for (const path of ["/what-you-own", "/ms/what-you-own"] as const)
	test(`${path}: Discard drops the link's items and the saved list shows as it was (#320)`, async ({
		page,
	}) => {
		const w = OWN[path];
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto(path);
		await seed(page);
		const before = await stored(page, WHAT_YOU_OWN_KEY);
		await page.goto(`${path}#${OWN_LINK}`);
		await band(page, w.title)
			.getByRole("button", { name: w.discard, exact: true })
			.click();
		await expect(page.locator("#unsaved-done")).toBeFocused();
		await expect(page.locator("#unsaved-done")).toContainText(w.discarded);
		await expect(page.getByRole("main")).toContainText("Kopi fund");
		await expect(page.getByRole("main")).not.toContainText(w.rows[0]);
		expect(await stored(page, WHAT_YOU_OWN_KEY)).toBe(before);
	});

test("What you own's form hashes aren't links: #edit-epf and #edit-1 open a form, no band, nothing held (#320)", async ({
	page,
}) => {
	await page.goto("/what-you-own");
	await seed(page);
	for (const hash of ["#edit-epf", "#edit-1"]) {
		// From another page: the screen reads the hash once, as it arrives, and going from this page to
		// its own hash loads nothing. That opened the form only when the app hadn't started yet.
		await page.goto("about:blank");
		await page.goto(`/what-you-own${hash}`);
		await expect(page.getByRole("dialog")).toBeVisible();
		await expect(band(page)).toHaveCount(0);
		expect(
			await page.evaluate(() => sessionStorage.getItem("petawang-unsaved")),
		).toBeNull();
	}
});

for (const width of [320, 375] as const)
	for (const path of ["/what-you-own", "/ms/what-you-own"] as const)
		test(`the band with What you own's items at ${width}px with 200% text, ${path}: no sideways scroll (#320)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, 200);
			await page.goto(path);
			await seed(page);
			// Every line of the band: What you own only, Replace, and the unusable note.
			await page.goto(`${path}#${OWN_LINK}&own=boat:1`);
			await expect(band(page, OWN[path].title)).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			expect(await sideways(page)).toBe(0);
		});

// Your map's overview from a link (#423, stories 45 to 47): a link with every part fills every
// tile under the band, in English and Malay; Save keeps the figures, Discard brings back what's
// saved; the kept tile layout is never read or changed by a link.
const MAP_LINK =
	"gross=5123.45&age=37&status=single&loan=car:706.71&card=3123.45&own=bank:12345.67&own=asnb:2345.67&epf=67891&epfs=1234.56";
const MAP_VALUES = ["5123", "706.71", "3123", "12345", "67891", "1234.56"];
const MAP_LAYOUT_KEY = "petawang-map-layout";
/** Net worth first, in both kinds: an arrangement no link could make. */
const KEPT_LAYOUT = JSON.stringify({
	version: 1,
	desktop: {
		order: [
			{ id: "networth", w: 1, h: 1 },
			{ id: "left", w: 2, h: 2 },
			{ id: "takehome", w: 2, h: 1 },
			{ id: "buffer", w: 1, h: 1 },
			{ id: "retire", w: 2, h: 1 },
			{ id: "owe", w: 1, h: 1 },
			{ id: "tax", w: 1, h: 1 },
		],
		hidden: [],
	},
	phone: {
		order: [
			{ id: "networth", w: 1, h: 1 },
			{ id: "left", w: 2, h: 2 },
			{ id: "takehome", w: 2, h: 1 },
			{ id: "buffer", w: 1, h: 1 },
			{ id: "retire", w: 1, h: 1 },
			{ id: "owe", w: 1, h: 1 },
			{ id: "tax", w: 2, h: 1 },
		],
		hidden: [],
	},
});
/** Each tile's figure and the attribute holding its number. */
const TILE_FIGURES = [
	["left", "left-after", "data-sen"],
	["takehome", "take-home", "data-sen"],
	["buffer", "months", "data-tenths"],
	["retire", "retire", "data-now"],
	["owe", "owe", "data-sen"],
	["networth", "net-worth", "data-sen"],
	["tax", "refund", "data-sen"],
] as const;
const tileFigures = (page: Page) =>
	page.evaluate(
		(each) =>
			Object.fromEntries(
				each.map(([tile, figure, attribute]) => [
					tile,
					document
						.querySelector(`[data-tile="${tile}"] [data-figure="${figure}"]`)
						?.getAttribute(attribute) ?? null,
				]),
			),
		TILE_FIGURES as unknown as [string, string, string][],
	);
const tileOrder = (page: Page) =>
	page
		.locator("[data-tile]")
		.evaluateAll((tiles) =>
			tiles.map((tile) => (tile as HTMLElement).dataset.tile),
		);

for (const [path, w] of [
	["/map", OWN["/what-you-own"]],
	["/ms/map", OWN["/ms/what-you-own"]],
] as const) {
	test(`${path}: a link fills every tile under the band, in the kept layout; Discard brings back the saved figures and the layout stays as kept (#423)`, async ({
		page,
	}) => {
		const requests = recordRequests(page);
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto(path);
		await seed(page, [[MAP_LAYOUT_KEY, KEPT_LAYOUT]]);
		await page.reload();
		await expect(page.locator('[data-tile="left"]')).toBeVisible();
		const saved = await tileFigures(page);
		const order = await tileOrder(page);
		expect(order[0]).toBe("networth");

		await page.goto(`${path}?utm_source=chatgpt.com#${MAP_LINK}`);
		await expect(band(page, w.title)).toBeVisible();
		await expect(page).toHaveURL(
			new RegExp(`${path}\\?utm_source=chatgpt\\.com$`),
		);
		// Every tile shows a figure from the link: none of them the saved one, none a prompt.
		await expect(page.locator('[data-figure="retire"]')).toHaveAttribute(
			"data-now",
			"6789100",
		);
		const fromLink = await tileFigures(page);
		for (const [tile, figure] of Object.entries(fromLink)) {
			expect([tile, figure]).not.toEqual([tile, null]);
			expect([tile, figure]).not.toEqual([tile, saved[tile]]);
		}
		expect(fromLink).toMatchObject({
			// The card owing RM 3,123.45, less nothing else owed.
			owe: "312345",
			// RM 14,691.34 owned, EPF's RM 69,125.56, less the card.
			networth: String(1_469_134 + 6_912_556 - 312_345),
		});
		expect(await tileOrder(page)).toEqual(order);
		expect(await stored(page, MAP_LAYOUT_KEY)).toBe(KEPT_LAYOUT);
		expect(await stored(page, SALARY_KEY)).toBe(SAVED_SALARY());

		await page.getByRole("button", { name: w.discard }).click();
		await expect(page.locator(":focus")).toContainText(w.discarded);
		await expect(band(page, w.title)).toHaveCount(0);
		expect(await tileFigures(page)).toEqual(saved);
		expect(await tileOrder(page)).toEqual(order);
		expect(await stored(page, MAP_LAYOUT_KEY)).toBe(KEPT_LAYOUT);
		// No request carried a link value, to this site or any other.
		expect(
			requests.filter((r) => MAP_VALUES.some((v) => r.includes(v))),
		).toEqual([]);
	});

	test(`${path}: Save keeps every tile's figures from the link, on a reload with no band, and keeps no layout (#423)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${path}#${MAP_LINK}`);
		await expect(band(page, w.title)).toBeVisible();
		await expect(page.locator('[data-figure="retire"]')).toHaveAttribute(
			"data-now",
			"6789100",
		);
		const fromLink = await tileFigures(page);
		await page.getByRole("button", { name: w.save }).click();
		await expect(page.locator(":focus")).toHaveText(w.saved);
		await page.reload();
		await expect(page.locator('[data-tile="left"]')).toBeVisible();
		await expect(band(page, w.title)).toHaveCount(0);
		expect(await tileFigures(page)).toEqual(fromLink);
		expect(await stored(page, MAP_LAYOUT_KEY)).toBeNull();
	});
}

// A link's year (PM423-2, PM423-3): before Save the About line names it beside Take-home's rules,
// as the EPF and tax tiles use it; Save drops it, never saved, so the tax tile and the Tax relief
// page it opens are on one year.
test("/map: a link's year shows in the About line while the tiles use it; after Save the tax tile and Tax relief are on one year (#423)", async ({
	page,
}) => {
	await page.goto("/map#gross=8000&age=35&status=single&year=2025");
	const about = page.locator("[data-about]");
	const refund = page.locator('[data-tile="tax"] [data-note="refund"]');
	await expect(about).toContainText(
		"2026 rules (2025 rules for EPF retirement savings and Tax relief this year)",
	);
	await expect(refund).toContainText("for 2025");
	await page.getByRole("button", { name: "Save as my details" }).click();
	await expect(page.locator(":focus")).toHaveText(
		"Saved as your details on this device",
	);
	await expect(refund).toContainText("for 2026");
	await expect(about).not.toContainText("2025");
	await page
		.locator('[data-tile="tax"]')
		.getByRole("link", { name: "Tax relief this year" })
		.click();
	await expect(page).toHaveURL(/\/tax-relief$/);
	await expect(
		page
			.getByRole("radiogroup", { name: "Financial year" })
			.getByRole("radio", { name: "2026" }),
	).toBeChecked();
});
