// Prefilled links on Your map in a real browser (#183, spec #181 "Testing Decisions", seam 3): the
// link's values leave the address and history at once, stay in this tab across a reload, don't
// reach another tab, and never travel in a request. The band fits a phone with 200% text.

import type { Page, Request } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize, sideways } from "./page";

const TITLE = "These details came from a link";
const MALAY_TITLE = "Butiran ini daripada pautan";
/** Values no page would hold by chance, so finding them anywhere means the link's. */
const LINK = "gross=5123.45&age=37&epf=67891";
const VALUES = ["5123", "67891", "gross", "epf="];

const band = (page: Page, name = TITLE) => page.getByRole("region", { name });
const field = (page: Page) =>
	page.getByRole("textbox", { name: "Akaun Persaraan now" });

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
	await expect(field(page)).toHaveValue(/67,891\.00/);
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

test("a reload keeps the unsaved details; another tab doesn't see them", async ({
	page,
	context,
}) => {
	await page.goto(`/map#${LINK}`);
	await expect(band(page)).toBeVisible();
	await page.reload();
	await expect(band(page)).toBeVisible();
	await expect(field(page)).toHaveValue(/67,891\.00/);

	const other = await context.newPage();
	await other.goto("/map");
	await expect(other.getByRole("heading", { level: 1 })).toBeVisible();
	await expect(band(other)).toHaveCount(0);
	await expect(
		other.getByRole("heading", { name: "Your map starts from your salary" }),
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
	await page.goto(`/map#${LINK}&pad=${"x".repeat(1000)}`);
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
	await expect(field(page)).toHaveValue(/67,891\.00/);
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
	await expect(field(page)).toHaveValue(/67,891\.00/);
	const other = await context.newPage();
	await other.goto("/map");
	await expect(field(other)).toHaveValue(/67,891\.00/);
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
	await expect(field(page)).toHaveValue(/67,891\.00/);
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
