// Commitments in a real browser (#218), for what only one can check: a list that opens clear of its
// button, nothing moving under a click, the keyboard through the sheet, new tabs, and two tabs at
// once. And one short journey through the page in each language. Large text on phones is in
// commitments-large-text.spec.ts, and contrast and names in commitments-axe.spec.ts.
//
// What the page says, works out and saves is checked in src/commitments: a form's rule, a figure, or
// what a kind of line does belongs in the screen tests there (docs/testing.md). Elsewhere: the
// rows (commitments-rows.spec.ts), the figures on Salary and Your map
// (commitments-elsewhere.spec.ts), and the way here in the header (SiteHeader.test.tsx).

import type { Page } from "@playwright/test";
import {
	addLoan,
	CCRIS_226,
	FORMS_222,
	KEY,
	LINES_226,
	line,
	OFFER,
	region,
	seedLines,
	seedSalary,
	WORDS_223,
} from "./commitments";
import { expect, test } from "./fixtures";
import { forbidOffsite, newTabFrom, stored } from "./page";

type SavedLine = { kind: string; amount: number; name: string };

/** A list's rows as they read, each without its CCRIS tag (#226), which its own tests read. */
const rowsOf = async (page: Page, name: string) =>
	(
		await region(page, name)
			.getByRole("listitem")
			.evaluateAll((rows) =>
				rows.map((row) => {
					const copy = row.cloneNode(true) as HTMLElement;
					for (const tag of copy.querySelectorAll("[data-ccris-tag]"))
						tag.remove();
					// innerText needs the copy laid out: it reads as shown, as before.
					copy.style.position = "absolute";
					document.body.append(copy);
					const text = copy.innerText;
					copy.remove();
					return text;
				}),
			)
	).map((t) => t.replace(/\s+/g, " ").trim());

const WORDS = {
	en: {
		path: "/commitments",
		add: "Add a commitment",
		save: "Save commitment",
		saveEdit: "Save changes",
		remove: "Remove this commitment",
		yes: "Remove",
		loans: "Loans and credit",
		payments: "Other monthly payments",
		car: "Car or motorbike loan",
		rent: "Rent",
		amount: "Monthly instalment",
		rentAmount: "Amount each month",
		name: "Name (optional)",
		editMyvi: "Edit Myvi",
		editRent: "Edit rent",
	},
	ms: {
		path: "/ms/commitments",
		add: "Tambah komitmen",
		save: "Simpan komitmen",
		saveEdit: "Simpan perubahan",
		remove: "Buang komitmen ini",
		yes: "Buang",
		loans: "Pinjaman dan kredit",
		payments: "Bayaran bulanan lain",
		car: "Pinjaman kereta atau motosikal",
		rent: "Sewa",
		amount: "Ansuran bulanan",
		rentAmount: "Jumlah setiap bulan",
		name: "Nama (pilihan)",
		editMyvi: "Edit Myvi",
		editRent: "Edit sewa",
	},
} as const;

for (const [lang, width] of [
	["en", 1280],
	["ms", 390],
] as const) {
	const W = WORDS[lang];
	test(`${W.path} at ${width}px: add, edit and remove a line, and a reload keeps the list`, {
		tag: "@safari",
	}, async ({ page }) => {
		const offsite = forbidOffsite(page);
		await page.setViewportSize({ width, height: 844 });
		await page.goto(W.path);
		const dialog = page.getByRole("dialog");

		// Add a car loan, named.
		await page.getByRole("button", { name: W.add }).click();
		await dialog.getByRole("button", { name: W.car }).click();
		await expect(dialog.getByRole("textbox", { name: W.amount })).toBeFocused();
		await page.keyboard.type("706.70");
		await dialog.getByRole("textbox", { name: W.name }).fill("Myvi");
		await dialog.getByRole("button", { name: W.save }).click();
		await expect(dialog).toHaveCount(0);
		// Add rent, by Enter in its field.
		await page.getByRole("button", { name: W.add }).click();
		await dialog.getByRole("button", { name: W.rent, exact: true }).click();
		await expect(
			dialog.getByRole("textbox", { name: W.rentAmount }),
		).toBeFocused();
		await page.keyboard.type("900");
		await page.keyboard.press("Enter");
		await expect(dialog).toHaveCount(0);
		await expect(page.getByRole("button", { name: W.add })).toBeFocused();

		expect(await rowsOf(page, W.loans)).toEqual([`Myvi ${W.car} RM 706.70`]);
		expect(await rowsOf(page, W.payments)).toEqual([`${W.rent} RM 900.00`]);
		await expect(
			region(page, W.loans).locator('[data-figure="loans-total"]'),
		).toHaveAttribute("data-sen", "70670");

		// Reload: the list is still there.
		await page.reload();
		await page.getByRole("heading", { level: 1 }).waitFor();
		expect(await rowsOf(page, W.loans)).toEqual([`Myvi ${W.car} RM 706.70`]);

		// Edit it: the same form, with its figure, Save changes.
		await page.getByRole("button", { name: W.editMyvi }).click();
		const amount = dialog.getByRole("textbox", { name: W.amount });
		await expect(amount).toBeFocused();
		await expect(amount).toHaveValue(/706\.70/);
		await amount.fill("650");
		await dialog.getByRole("button", { name: W.saveEdit }).click();
		await expect(dialog).toHaveCount(0);
		await expect(page.getByRole("button", { name: W.editMyvi })).toBeFocused();
		expect(await rowsOf(page, W.loans)).toEqual([`Myvi ${W.car} RM 650.00`]);

		// Remove it: asked inline first.
		await page.getByRole("button", { name: W.editMyvi }).click();
		await dialog.getByRole("button", { name: W.remove }).click();
		const question = dialog.getByRole("group");
		await expect(question).toBeVisible();
		await question.getByRole("button", { name: W.yes, exact: true }).click();
		await expect(dialog).toHaveCount(0);
		// From lg Add is at the top of the page, so the next line takes focus (#523).
		await expect(
			page.getByRole("button", { name: width >= 1160 ? W.editRent : W.add }),
		).toBeFocused();
		expect(await rowsOf(page, W.loans)).toEqual([]);
		expect(
			(await stored(page, KEY))?.lines.map((l: SavedLine) => l.kind),
		).toEqual(["rent"]);

		await page.reload();
		// Wait for the list, not only the load (RE218-N1).
		await expect
			.poll(() => rowsOf(page, W.payments))
			.toEqual([`${W.rent} RM 900.00`]);
		expect(offsite).toEqual([]);
	});
}

test("the keyboard: the picker, Back, Escape, and focus back where it was", {
	tag: "@safari",
}, async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/commitments");
	const add = page.getByRole("button", { name: "Add a commitment" });
	await add.focus();
	await page.keyboard.press("Enter");
	const dialog = page.getByRole("dialog", { name: "Add a commitment" });
	await expect(dialog).toBeVisible();
	// Tab to Rent and choose it.
	const rent = dialog.getByRole("button", { name: "Rent", exact: true });
	for (
		let i = 0;
		i < 12 && !(await rent.evaluate((b) => b === document.activeElement));
		i++
	)
		await page.keyboard.press("Tab");
	await expect(rent).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page.getByRole("dialog", { name: "Add rent" })).toBeVisible();
	await page
		.getByRole("button", { name: "Back to the kinds of commitment" })
		.click();
	await expect(dialog).toBeVisible();
	await expect(rent).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toHaveCount(0);
	await expect(add).toBeFocused();
});

test("from laptop width, an amount over 12 characters isn't held to the phone's 40px", async ({
	page,
}) => {
	// RM 4,268.20 take-home less RM 24,268.20: "-RM 20,000.00", 13 characters (#219). The
	// laptop size is 48px, cut only by the card's width: 14% × 12 ÷ 13 of a 368px card is 47.6px.
	await page.setViewportSize({ width: 1440, height: 900 });
	await seedSalary(page);
	await seedLines(page, [line(1, "house", 2_426_820)]);
	await page.goto("/commitments");
	const figure = page.locator('[data-figure="left-after"]');
	await expect(figure).toHaveAttribute("data-sen", "-2000000");
	const size = await figure.evaluate((e) =>
		Number.parseFloat(getComputedStyle(e).fontSize),
	);
	expect(size).toBeGreaterThan(47);
	expect(size).toBeLessThanOrEqual(48);
});

test("at 1280px, a click on a footer link right after Clear goes through (#454)", async ({
	page,
}) => {
	const W = WORDS_223.en;
	await page.setViewportSize({ width: 1280, height: 900 });
	await seedSalary(page);
	await page.goto(W.salaryPath);
	await page.getByRole("heading", { level: 1 }).waitFor();
	await page.getByRole("button", { name: W.clear }).click();
	await page
		.getByRole("group", { name: W.clearQuestion })
		.getByRole("button", { name: W.clear })
		.click();
	await expect(page.locator(":focus")).toContainText(W.cleared);
	// The press takes focus out of the card; the note mustn't go before the release, or the
	// footer moves up under the pointer and the click lands on nothing.
	const about = page.locator('footer a[href$="/about"]');
	await about.hover();
	const before = await about.boundingBox();
	await page.mouse.down();
	await expect(page.getByText(W.cleared)).toBeVisible();
	expect(await about.boundingBox()).toEqual(before);
	await page.mouse.up();
	await expect(page).toHaveURL(/\/about$/);
});

test("on a phone, Done appearing after a clear doesn't move the form (#454)", {
	tag: "@safari",
}, async ({ page }) => {
	const W = WORDS_223.en;
	await page.setViewportSize({ width: 390, height: 900 });
	await seedSalary(page);
	await page.goto(W.salaryPath);
	await page.getByRole("heading", { level: 1 }).waitFor();
	await page.getByRole("button", { name: W.clear }).click();
	await page
		.getByRole("group", { name: W.clearQuestion })
		.getByRole("button", { name: W.clear })
		.click();
	const salary = page.locator("input#salary");
	await salary.fill("4500");
	const before = await salary.boundingBox();
	await page.locator("input#age").fill("27");
	// Done shows beside the heading once there's a summary.
	await expect(
		page
			.locator("section")
			.filter({ has: salary })
			.locator("button[aria-expanded]"),
	).toBeVisible();
	expect((await salary.boundingBox())?.y).toBe(before?.y);
});

// #225: "What's the difference?" links the full guide, How loan interest works, in a new tab, so
// the form in this one stays as typed.
test("What's the difference? opens the guide in a new tab, and the form stays as typed (#225)", async ({
	page,
	context,
}) => {
	const W = FORMS_222.en;
	const offsite = forbidOffsite(page);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto(W.path);
	await page.getByRole("heading", { level: 1 }).waitFor();
	const dialog = page.getByRole("dialog");
	await page.getByRole("button", { name: W.add }).click();
	await dialog.getByRole("button", { name: W.car, exact: true }).click();
	await expect(dialog.locator("#commitment-amount")).toBeFocused();
	await page.keyboard.type("720.24");
	// No link until the panel is open.
	await expect(dialog.locator("#commitment-interest-guide")).toHaveCount(0);
	await dialog.getByRole("button", { name: W.difference }).click();
	const link = dialog.getByRole("link", {
		name: /^Read how loan interest works/,
	});
	await expect(link).toHaveAttribute("target", "_blank");
	const [tab] = await Promise.all([context.waitForEvent("page"), link.click()]);
	await tab.waitForLoadState();
	expect(new URL(tab.url()).pathname).toBe("/interest");
	await expect(tab.getByRole("heading", { level: 1 })).toHaveText(
		"How loan interest works",
	);
	await expect(
		tab.getByRole("region", { name: "The same loan, both ways" }),
	).toContainText("RM 720.24");
	await tab.close();
	// The form, as typed (formatted once it lost focus).
	await expect(dialog.locator("#commitment-amount")).toHaveValue(
		/^RM\s720\.24$/,
	);
	expect(offsite).toEqual([]);
});

test("crossing 1160px with What is CCRIS? open, both ways, opens nothing by itself and keeps focus off <body> (#226)", async ({
	page,
}) => {
	const W = CCRIS_226.en;
	const PHONE = { width: 820, height: 1180 };
	const LAPTOP = { width: 1180, height: 820 };
	await seedSalary(page);
	await seedLines(page, LINES_226);
	await page.setViewportSize(LAPTOP);
	await page.goto(W.path);
	await page.getByRole("heading", { level: 1 }).waitFor();
	const onBody = () =>
		page.evaluate(() => document.activeElement === document.body);
	const card = page.getByRole("region", { name: W.card });
	const summary = page.locator("#commitment-ccris-summary");
	const inline = page.locator("[data-ccris-explainer=inline]");

	// Laptop to phone with the card's explainer open: the card goes, so focus goes to the
	// summary's button, and no sheet opens by itself.
	await card.getByRole("button", { name: W.what }).click();
	await expect(card.getByRole("heading", { name: W.what })).toBeFocused();
	await page.setViewportSize(PHONE);
	await expect(card).toHaveCount(0);
	await expect(summary.getByRole("button", { name: W.what })).toBeFocused();
	await expect(page.getByRole("dialog")).toHaveCount(0);
	expect(await onBody()).toBe(false);

	// Phone to laptop with the summary's sheet open: the summary goes, so focus goes to the
	// card's button, and the inline explainer stays closed.
	await summary.getByRole("button", { name: W.what }).click();
	await expect(page.getByRole("dialog", { name: W.what })).toBeVisible();
	await page.setViewportSize(LAPTOP);
	await expect(page.getByRole("dialog")).toHaveCount(0);
	await expect(card.getByRole("button", { name: W.what })).toBeFocused();
	await expect(inline).toHaveCount(0);
	expect(await onBody()).toBe(false);

	// A tag's explainer, inline on a laptop, then a phone, then a laptop again: focus stays on
	// that tag's own button, and nothing comes back open.
	const tag = page.getByRole("button", { name: W.tags }).first();
	await tag.click();
	const row = page.locator("[data-ccris-tag]").first();
	await row.getByRole("button", { name: W.what }).click();
	await expect(row.getByRole("heading", { name: W.what })).toBeFocused();
	await page.setViewportSize(PHONE);
	await expect(row.getByRole("button", { name: W.what })).toBeFocused();
	await expect(page.getByRole("dialog")).toHaveCount(0);
	await row.getByRole("button", { name: W.what }).click();
	await expect(page.getByRole("dialog", { name: W.what })).toBeVisible();
	await page.setViewportSize(LAPTOP);
	await expect(page.getByRole("dialog")).toHaveCount(0);
	await expect(row.getByRole("button", { name: W.what })).toBeFocused();
	await expect(inline).toHaveCount(0);
	expect(await onBody()).toBe(false);
	// No scroll lock or inert left behind by the sheet that went.
	expect(
		await page.evaluate(() => ({
			inert: document.querySelectorAll("[inert]").length,
			overflow: getComputedStyle(document.documentElement).overflow,
		})),
	).toEqual({ inert: 0, overflow: "visible" });
});

for (const { width, height, listed, motion } of [
	{ width: 390, height: 844, listed: false, motion: "reduce" },
	{ width: 1280, height: 800, listed: true, motion: "no-preference" },
] as const)
	test(`at ${width}×${height}${listed ? " with a line listed" : ", the first line"}: the offer is in view after Save, with Add focused above it (QA314-1)`, async ({
		page,
	}) => {
		const O = OFFER["/commitments"];
		await page.emulateMedia({ reducedMotion: motion });
		await page.setViewportSize({ width, height });
		if (listed) await seedLines(page, [line(1, "personal", 50_000)]);
		await page.goto("/commitments");
		await page.getByRole("heading", { level: 1 }).waitFor();
		await addLoan(page, O, O.house);
		await expect(page.getByRole("button", { name: O.add })).toBeFocused();
		await expect(page.locator("[data-offer]")).toBeInViewport({ ratio: 1 });
		await expect(page.getByRole("button", { name: O.add })).toBeInViewport({
			ratio: 1,
		});
	});

test("a Ctrl- or Cmd-clicked offer opens What you own in another tab and leaves no hand-off behind in this one (CR314-5, QA314-2)", async ({
	page,
}) => {
	const O = OFFER["/commitments"];
	// The offer scrolls itself into view after Save; reduced, that's one jump, so the click below
	// can't land mid-scroll (#492).
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/commitments");
	await page.getByRole("heading", { level: 1 }).waitFor();
	await addLoan(page, O, O.house);
	await expect(page.locator("[data-offer]")).toBeInViewport({ ratio: 1 });
	expect(
		await newTabFrom(page, () =>
			page
				.getByRole("link", { name: O.link })
				.click({ modifiers: ["ControlOrMeta"] }),
		),
	).toBe("newTab /what-you-own");
	// Still on Commitments here, with nothing held for What you own.
	await expect(page).toHaveURL(/\/commitments$/);
	expect(
		await page.evaluate(() => sessionStorage.getItem("petawang-own-from-loan")),
	).toBeNull();
	await page.getByRole("button", { name: O.close }).click();
	await page.goto("/what-you-own");
	await page.getByRole("heading", { level: 1 }).waitFor();
	await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("closing the offer with the mouse gives focus back to Add, and it stays there (QA314-5)", async ({
	page,
}) => {
	const O = OFFER["/commitments"];
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/commitments");
	await page.getByRole("heading", { level: 1 }).waitFor();
	await addLoan(page, O, O.car);
	await page.getByRole("button", { name: O.close }).click();
	await expect(page.getByRole("button", { name: O.add })).toBeFocused();
	await page.waitForTimeout(300);
	expect(await page.evaluate(() => document.activeElement?.id ?? "none")).toBe(
		"commitment-add",
	);
});

test("two tabs: what each adds is kept, and shows in the other (#351)", async ({
	context,
}) => {
	const [a, b] = [await context.newPage(), await context.newPage()];
	for (const page of [a, b]) {
		await page.goto("/commitments");
		await page.getByRole("heading", { level: 1 }).waitFor();
	}
	const addRent = async (page: Page, amount: string, name: string) => {
		// The tab in use is the one in front: a background tab is slowed to seconds a step.
		await page.bringToFront();
		await page.getByRole("button", { name: "Add a commitment" }).click();
		const sheet = page.getByRole("dialog");
		await sheet.getByRole("button", { name: "Rent", exact: true }).click();
		await sheet.getByRole("textbox").first().fill(amount);
		await sheet.getByRole("textbox", { name: "Name (optional)" }).fill(name);
		await sheet.getByRole("button", { name: /^Save/ }).click();
		await expect(sheet).toHaveCount(0);
	};
	const payments = (page: Page) =>
		page.getByRole("region", { name: "Other monthly payments" });
	await addRent(b, "500", "From B");
	await expect(payments(a)).toContainText("From B");
	await addRent(a, "700", "From A");
	await expect(payments(b)).toContainText("From A");
	expect((await stored(b, KEY))?.lines).toMatchObject([
		{ id: 1, name: "From B" },
		{ id: 2, name: "From A" },
	]);
	// Cleared in one tab, as Clear saved details does: the other's next save adds only itself.
	await b.evaluate((key) => localStorage.removeItem(key), KEY);
	await expect(payments(a)).toHaveCount(0);
	await addRent(a, "900", "After");
	expect(
		(await stored(b, KEY))?.lines.map(({ name }: SavedLine) => name),
	).toEqual(["After"]);
});
