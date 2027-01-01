// Commitments on phones with 200% text, in both languages: nothing runs off sideways or is clipped,
// and a list opens in view.

import type { Page } from "@playwright/test";
import { axeViolations } from "./axe";
import {
	addLoan,
	CCRIS_226,
	eachZakatStep,
	FORMS_221,
	FORMS_222,
	KEY,
	LEARN_227,
	LINES_223,
	LINES_226,
	line,
	OFFER,
	openAll222,
	seedLines,
	seedSalary,
	TAGS_226,
	WORDS_223,
	ZAKAT_651,
} from "./commitments";
import { expect, test } from "./fixtures";
import {
	clippedIn,
	fixClock,
	pick,
	runsPast,
	setTextSize,
	sideways,
} from "./page";
import { settle } from "./settle";

/** The lists' facts where a "·" starts a line, apart from the word before it: none should. */
const factsWithLooseDots = (page: Page) =>
	page.locator("[data-fact]").evaluateAll((facts) =>
		facts.flatMap((fact) => {
			const found: string[] = [];
			const texts = document.createTreeWalker(fact, NodeFilter.SHOW_TEXT);
			while (texts.nextNode()) {
				const text = texts.currentNode as Text;
				const at = text.data.indexOf("·");
				if (at < 0) continue;
				const topOf = (i: number) => {
					const range = document.createRange();
					range.setStart(text, i);
					range.setEnd(text, i + 1);
					return range.getBoundingClientRect().top;
				};
				if (at === 0 || Math.abs(topOf(at) - topOf(at - 1)) > 2)
					found.push(fact.textContent ?? "");
			}
			return found;
		}),
	);

/** 20 lines, the most the list holds, with long names. */
const FULL = Array.from({ length: 20 }, (_, i) =>
	line(
		i + 1,
		["house", "personal", "bnpl", "ptptn", "otherLoan", "otherPayment"][i % 6],
		99_999_999,
		i % 2 ? "Pinjaman koperasi untuk ubah suai rumah" : "",
	),
);

for (const width of [314, 320, 375])
	test(`no sideways scroll at ${width}px with 200% text: a full list, the picker and a form, in both languages`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedLines(page, FULL);
		const wide: string[] = [];
		for (const path of ["/commitments", "/ms/commitments"]) {
			await page.goto(path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} ${at} by ${by}px`);
				const past = await page.evaluate(() =>
					[
						...document.querySelectorAll(
							"main li, main section, [role=dialog] *",
						),
					]
						.filter(
							(el) =>
								el.getBoundingClientRect().right >
								document.documentElement.clientWidth + 0.5,
						)
						.map((el) => el.tagName.toLowerCase()),
				);
				for (const tag of past) wide.push(`${path} ${at}: a ${tag} runs past`);
			};
			await check("list");
			// The totals' figures sit under their words when they don't fit beside them.
			const totals = await page
				.locator("[data-figure$='-total']")
				.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
			for (const right of totals)
				expect(right).toBeLessThanOrEqual(
					await page.evaluate(() => document.documentElement.clientWidth),
				);
			await page.locator("main li button").first().click();
			await page.getByRole("dialog").waitFor();
			await settle(page);
			await check("form");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			// The list is full: remove one line to reach the picker.
			await page.locator("main li button").first().click();
			await page.getByRole("dialog").getByRole("button").last().click();
			await page.getByRole("group").getByRole("button").first().click();
			await expect(page.getByRole("dialog")).toHaveCount(0);
			await page.locator("#commitment-add").click();
			await page.getByRole("dialog").waitFor();
			await settle(page);
			await check("picker");
			await page.keyboard.press("Escape");
			// Back to 20 for the other language.
			await page.evaluate(
				([key, value]) => localStorage.setItem(key, value),
				[KEY, JSON.stringify({ lines: FULL })],
			);
		}
		expect(wide).toEqual([]);
	});

const HERO = {
	"/commitments": "Left after commitments a month",
	"/ms/commitments": "Baki selepas komitmen sebulan",
} as const;

for (const width of [314, 320, 375])
	test(`no sideways scroll at ${width}px with 200% text: the results' legend and the totals stack, in both languages`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page);
		await seedLines(page, FULL);
		const wide: string[] = [];
		for (const path of ["/commitments", "/ms/commitments"]) {
			await page.goto(path);
			await page.locator('[data-figure="left-after"]').waitFor();
			await page.evaluate(() => document.fonts.ready);
			const by = await sideways(page);
			if (by > 0) wide.push(`${path} by ${by}px`);
			const view = await page.evaluate(
				() => document.documentElement.clientWidth,
			);
			// Every figure in the results and the lists ends inside the page, and the results don't
			// scroll inside themselves.
			for (const [figure, right] of await page
				.locator("[data-figure]")
				.evaluateAll((els) =>
					els.map(
						(e) =>
							[
								e.getAttribute("data-figure"),
								e.getBoundingClientRect().right,
							] as const,
					),
				))
				if (right > view + 0.5) wide.push(`${path} ${figure} ends at ${right}`);
			const hero = page.getByRole("region", {
				name: HERO[path as keyof typeof HERO],
			});
			const inner = await hero.evaluate((e) => e.scrollWidth - e.clientWidth);
			if (inner > 0) wide.push(`${path} the results scroll by ${inner}px`);
			// The legend's figures sit under their names when they don't fit beside them. Each dot stays
			// on its name's first line (QA219-1), and the "·" ends the amount's line rather than
			// starting the share's.
			for (const legend of await hero
				.getByRole("listitem")
				.evaluateAll((items) =>
					items.map((li) => {
						const [named, figures] = li.children;
						const [dot, name] = named.children;
						const [amount, dotAfter] = figures.children[0].children;
						const box = (e: Element) => e.getBoundingClientRect();
						const nameLine = name.getClientRects()[0];
						return {
							name: box(name).bottom,
							figures: box(figures).top,
							dotBeside:
								box(dot).right <= box(name).left &&
								box(dot).top >= nameLine.top - 0.5 &&
								box(dot).bottom <= nameLine.bottom + 0.5,
							separatorWithAmount:
								Math.abs(box(dotAfter).bottom - box(amount).bottom) < 1,
						};
					}),
				)) {
				expect(legend.figures, path).toBeGreaterThanOrEqual(legend.name - 0.5);
				expect(legend.dotBeside, path).toBe(true);
				expect(legend.separatorWithAmount, path).toBe(true);
			}
		}
		expect(wide).toEqual([]);
	});

// #220: the DSR and NDI cards.
const MEASURES = {
	"/commitments": {
		dsr: "Debt service ratio (DSR)",
		ndi: "Net disposable income (NDI)",
	},
	"/ms/commitments": {
		dsr: "Nisbah khidmat hutang (DSR)",
		ndi: "Pendapatan boleh guna bersih (NDI)",
	},
} as const;

for (const width of [314, 320, 375])
	test(`no sideways scroll at ${width}px with 200% text: the DSR scale's labels stay in its card, in both languages`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page);
		const wide: string[] = [];
		// DSR above 100%, at the scale's right end; then a small one, near its left end.
		for (const lines of [FULL, [line(1, "personal", 1_000)]])
			for (const path of ["/commitments", "/ms/commitments"] as const) {
				await page.goto(path);
				await page.evaluate(
					([key, value]) => localStorage.setItem(key, value),
					[KEY, JSON.stringify({ lines })],
				);
				await page.reload();
				await page.locator('[data-figure="dsr"]').waitFor();
				// With how each is worked out open too (#523).
				for (const fold of await page.locator("[data-measure] h3 button").all())
					await fold.click();
				await page.evaluate(() => document.fonts.ready);
				const by = await sideways(page);
				if (by > 0) wide.push(`${path} by ${by}px`);
				const card = page.getByRole("region", { name: MEASURES[path].dsr });
				const out = await card.evaluate((section) => {
					const edge = section.getBoundingClientRect();
					return [...section.querySelectorAll("[role=img] span, [role=img] p")]
						.map((e) => e.getBoundingClientRect())
						.filter(
							(r) => r.left < edge.left - 0.5 || r.right > edge.right + 0.5,
						)
						.map(
							(r) => `${r.left}-${r.right} outside ${edge.left}-${edge.right}`,
						);
				});
				for (const each of out) wide.push(`${path}: ${each}`);
				for (const name of [MEASURES[path].dsr, MEASURES[path].ndi]) {
					const region = page.getByRole("region", { name });
					const inner = await region.evaluate(
						(e) => e.scrollWidth - e.clientWidth,
					);
					if (inner > 0) wide.push(`${path} ${name} scrolls by ${inner}px`);
				}
			}
		expect(wide).toEqual([]);
	});

for (const width of [314, 320, 375])
	test(`no sideways scroll at ${width}px with 200% text: the #221 forms, an open list and the lines' facts, in both languages`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await fixClock(page);
		await seedSalary(page, 500_000, true);
		await seedLines(page, [
			{
				...line(1, "card", 99_999_999, "Kad kredit untuk perbelanjaan"),
				statement: "2026-09",
			},
			{
				...line(2, "bnpl", 99_999_999),
				paymentsLeft: 60,
				often: "fortnightly",
			},
			// The longest how often there is (#637).
			{ ...line(3, "insurance", 99_999_999), often: "halfYearly" },
			// Its due month too (#638): next year's, or this month's.
			{
				...line(5, "insurance", 99_999_999, "Insurans perubatan keluarga"),
				often: "halfYearly",
				nextDue: "2026-09",
			},
			{
				...line(6, "insurance", 99_999_999),
				often: "quarterly",
				nextDue: "2026-12",
			},
			{
				...line(4, "otherPayment", 99_999_999),
				often: "yearly",
				purpose: "property",
			},
			...ZAKAT_651,
		]);
		const wide: string[] = [];
		const orphans: string[] = [];
		for (const lang of ["en", "ms"] as const) {
			const W = FORMS_221[lang];
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${W.path} ${at} by ${by}px`);
				const past = await page.evaluate(() => {
					const ancestors = (el: Element) => {
						const all: Element[] = [];
						for (let a = el.parentElement; a; a = a.parentElement) all.push(a);
						return all;
					};
					return [
						...document.querySelectorAll(
							"main li, main section, [role=dialog] *, [role=listbox] *",
						),
					]
						.filter(
							(el) =>
								el.getBoundingClientRect().right >
									document.documentElement.clientWidth + 0.5 &&
								// The Select's native copy, for forms, is visually hidden: never seen.
								!el.closest("[data-react-aria-prevent-focus]") &&
								![el, ...ancestors(el)].some(
									(a) => getComputedStyle(a).clipPath === "inset(50%)",
								),
						)
						.map((el) => el.tagName.toLowerCase());
				});
				for (const tag of past)
					wide.push(`${W.path} ${at}: a ${tag} runs past`);
			};
			await check("lists");
			// No line of a fact starts with its "·".
			await expect(
				page.locator("[data-fact]").filter({ hasText: "·" }),
			).not.toHaveCount(0);
			orphans.push(...(await factsWithLooseDots(page)));
			// What's due this month shows over the bar, so the check above saw it (#639).
			await expect(page.locator('[data-note="due-now"]')).toBeVisible();
			// A form with its due month, and the one after it (#638).
			await page.locator("#commitment-5-edit").click();
			await expect(
				page.locator('[role=dialog] [data-note="due-after"]'),
			).not.toBeEmpty();
			await settle(page);
			await check("due month");
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
			for (const kind of [W.card, W.bnpl, W.insurance, W.other]) {
				await page.locator("#commitment-add").click();
				const dialog = page.getByRole("dialog");
				await dialog.getByRole("button", { name: kind, exact: true }).click();
				// The form has taken focus before a key is pressed: on a slow runner (CI) a key sent
				// while the picker gives way to the form is lost.
				await expect(dialog.locator("#commitment-amount")).toBeFocused();
				await settle(page);
				if (kind === W.bnpl) {
					await page.keyboard.type("99999");
					await pick(page, W.fortnightly, "radio");
					await dialog.getByRole("button", { name: W.save }).click();
				}
				await check(kind);
				if (kind === W.card || kind === W.other) {
					// By keyboard here; the mouse's own test is the next one (QA221-1).
					await dialog
						.getByRole("button", {
							name: kind === W.card ? W.statement : W.purpose,
						})
						.focus();
					await page.keyboard.press("Enter");
					await page.getByRole("listbox").waitFor();
					await settle(page);
					await check(`${kind} list`);
					await page.keyboard.press("Escape");
					await expect(page.getByRole("listbox")).toHaveCount(0);
				}
				await settle(page);
				await page.keyboard.press("Escape");
				await expect(page.getByRole("dialog")).toHaveCount(0);
			}
			await eachZakatStep(page, W, async (at) => {
				await check(at);
				orphans.push(...(await factsWithLooseDots(page)));
			});
		}
		expect(wide).toEqual([]);
		expect(orphans).toEqual([]);
	});

// #652: Salary's zakat and the person's own in its place, with axe too, as its steps are the same.
test("no sideways scroll at 320px with 200% text, and axe finds nothing: Salary's zakat or your own amount, in both languages", async ({
	browser,
}) => {
	const own = (id: number, name = "") => ({
		...line(id, "otherPayment", 99_999_999, name),
		purpose: "zakat",
		zakatKind: "pendapatan",
	});
	for (const lang of ["en", "ms"] as const) {
		const context = await browser.newContext({ bypassCSP: true });
		const page = await context.newPage();
		await page.setViewportSize({ width: 320, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page, 500_000, true);
		await seedLines(page, [own(1, "Majlis Agama Islam Negeri"), own(2)]);
		const W = FORMS_221[lang];
		await page.goto(W.path);
		await page.locator("#commitment-zakat-edit").click();
		const kept = await page.evaluate(
			() => localStorage.getItem("petawang-commitments") ?? "",
		);
		const dialog = page.getByRole("dialog");
		const check = async (at: string) => {
			await settle(page);
			expect(await sideways(page), `${lang} ${at}`).toBe(0);
			expect(await runsPast(page), `${lang} ${at}`).toEqual([]);
			expect(await axeViolations(page), `${lang} ${at}`).toEqual([]);
		};
		await expect(dialog.locator('[data-note="instead-of-salary"]')).toHaveCount(
			1,
		);
		await check("list");
		await dialog.locator("#zakat-1-edit").click();
		await dialog.getByRole("button", { name: W.useSalary }).click();
		await check("question");
		await dialog.getByRole("button", { name: W.useSalary }).click();
		await dialog.locator("#zakat-salary-edit").click();
		await dialog.getByRole("button", { name: W.typeOwn }).waitFor();
		await check("Salary's");
		// With no salary, its form offers Salary's estimate, in one long Malay word. At 314px too:
		// what a phone leaves with a scroll bar.
		await page.evaluate((lines) => {
			localStorage.clear();
			localStorage.setItem("petawang-commitments", lines);
		}, kept);
		await page.goto(W.path);
		await page.locator("#commitment-zakat-edit").click();
		await dialog.locator("#zakat-1-edit").click();
		await dialog.getByRole("link").waitFor();
		await check("estimate");
		// How it's paid isn't answered yet, and Save says so (#653).
		await dialog.locator('button[type="submit"]').click();
		await expect(dialog.getByRole("radiogroup").last()).toHaveAttribute(
			"aria-describedby",
			/./,
		);
		await check("how it's paid, not answered");
		await page.setViewportSize({ width: 314, height: 900 });
		await check("estimate at 314px");
		await context.close();
	}
});

// A phone's height with 200% text: the list has room for only a few months above or below its
// button. Before QA221-1 the list ran past its popover, over the page and its own button, so a
// click opened it on press and picked the month under the pointer on release.
for (const [width, height] of [
	[320, 568],
	[375, 667],
] as const)
	test(`${width}px with 200% text: a mouse click opens a Select without choosing, its list stays in view and off its button, and a click picks (QA221-1)`, async ({
		page,
	}) => {
		const W = FORMS_221.en;
		await page.setViewportSize({ width, height });
		await setTextSize(page, 200);
		await page.goto(W.path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await page.evaluate(() => document.fonts.ready);
		for (const [kind, name] of [
			[W.card, W.statement],
			[W.other, W.purpose],
		] as const) {
			await page.locator("#commitment-add").click();
			const dialog = page.getByRole("dialog");
			await dialog.getByRole("button", { name: kind, exact: true }).click();
			// The form has taken focus before a key is pressed: on a slow runner (CI) a key sent
			// while the picker gives way to the form is lost.
			await expect(dialog.locator("#commitment-amount")).toBeFocused();
			await settle(page);
			const trigger = dialog.getByRole("button", { name });
			await trigger.scrollIntoViewIfNeeded();
			const before = await trigger.textContent();
			const at = await trigger.boundingBox();
			if (!at) throw new Error("no button");
			// One press and release, in the middle of the button, by mouse.
			await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
			const listbox = page.getByRole("listbox");
			await listbox.waitFor();
			await settle(page);
			await expect(trigger).toHaveText(before ?? "");
			const panel = await listbox.evaluate((el) => {
				const box = (el.parentElement as HTMLElement).getBoundingClientRect();
				const list = el.getBoundingClientRect();
				return {
					top: box.top,
					bottom: box.bottom,
					listTop: list.top,
					listBottom: list.bottom,
					viewport: window.innerHeight,
				};
			});
			const button = await trigger.boundingBox();
			if (!button) throw new Error("no button");
			expect(panel.top, kind).toBeGreaterThanOrEqual(0);
			expect(panel.bottom, kind).toBeLessThanOrEqual(panel.viewport);
			// The list is inside its panel, which scrolls it, not over the page.
			expect(panel.listTop, kind).toBeGreaterThanOrEqual(panel.top);
			expect(panel.listBottom, kind).toBeLessThanOrEqual(panel.bottom + 0.5);
			// Above or below its button, never over it.
			expect(
				panel.bottom <= button.y + 0.5 ||
					panel.top >= button.y + button.height - 0.5,
				`${kind}: panel ${panel.top}–${panel.bottom}, button ${button.y}–${button.y + button.height}`,
			).toBe(true);
			// A mouse picks a different option: the second one, scrolled to inside the list.
			const option = listbox.getByRole("option").nth(1);
			const text = (await option.textContent()) ?? "";
			await option.click();
			await expect(listbox).toHaveCount(0);
			await expect(trigger).toContainText(text);
			await page.keyboard.press("Escape");
			await expect(page.getByRole("dialog")).toHaveCount(0);
		}
	});

for (const width of [314, 320, 375] as const)
	test(`no sideways scroll at ${width}px with 200% text: the interest choice, its example and the loan details, with who lends open by mouse, in both languages (#222)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 700 });
		await setTextSize(page, 200);
		const wide: string[] = [];
		for (const lang of ["en", "ms"] as const) {
			const W = FORMS_222[lang];
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			for (const kind of [W.car, W.otherLoan]) {
				const dialog = await openAll222(page, W, kind);
				const past = async (at: string) => {
					const by = await sideways(page);
					if (by > 0) wide.push(`${W.path} ${at} by ${by}px`);
					for (const tag of await runsPast(page))
						wide.push(`${W.path} ${at}: ${tag} runs past`);
					// And nothing is cut off inside a box that clips, such as an open disclosure's panel.
					for (const text of await clippedIn(page))
						wide.push(`${W.path} ${at}: cut off in ${text}`);
				};
				await past(kind);
				if (kind === W.otherLoan) {
					const who = dialog.getByRole("button", { name: W.lender });
					await who.scrollIntoViewIfNeeded();
					const at = await who.boundingBox();
					if (!at) throw new Error("no button");
					const before = await who.textContent();
					await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
					await page.getByRole("listbox").waitFor();
					await settle(page);
					// Opened, not chosen.
					await expect(who).toHaveText(before ?? "");
					await past(`${kind} list`);
					await page.getByRole("option").last().click();
					await expect(page.getByRole("listbox")).toHaveCount(0);
				}
				await page.keyboard.press("Escape");
				await expect(page.getByRole("dialog")).toHaveCount(0);
			}
		}
		expect(wide).toEqual([]);
	});

for (const width of [314, 320, 375] as const)
	test(`no sideways scroll at ${width}px with 200% text: ended lines, reminders and the questions, in both languages (#223)`, async ({
		page,
	}) => {
		await fixClock(page);
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		await seedSalary(page);
		await seedLines(page, [
			...LINES_223,
			{
				...line(
					5,
					"otherLoan",
					99_999_999,
					"Pinjaman koperasi untuk ubah suai rumah",
				),
				monthsLeft: 1,
				enteredIn: "2025-01",
				interest: "flat",
			},
			{
				...line(
					6,
					"personal",
					99_999_999,
					"Pinjaman peribadi untuk perniagaan",
				),
				monthsLeft: 420,
				interest: "flat",
				flatRate: 300,
				enteredIn: "2026-12",
			},
		]);
		const wide: string[] = [];
		const orphans: string[] = [];
		for (const lang of ["en", "ms"] as const) {
			const W = WORDS_223[lang];
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${W.path} ${at} by ${by}px`);
				for (const tag of await runsPast(page, "main *", "main"))
					wide.push(`${W.path} ${at}: ${tag} runs past`);
			};
			await check("lists");
			// No line of a fact starts with its "·", the joined facts' included.
			await expect(
				page.locator("[data-fact]").filter({ hasText: "·" }),
			).not.toHaveCount(0);
			orphans.push(...(await factsWithLooseDots(page)));
			await page
				.getByRole("button", { name: W.remove, exact: true })
				.first()
				.click();
			await check("an ended line's question");
			await page.getByRole("button", { name: W.removeAll }).click();
			await check("Remove all's question");
		}
		expect(wide).toEqual([]);
		expect(orphans).toEqual([]);
	});

for (const lang of ["en", "ms"] as const) {
	const W = CCRIS_226[lang];

	for (const width of [320, 375])
		test(`no sideways scroll at ${width}px with 200% text: ${W.path}'s tags, summary line, guarantor card and the sheet (#226)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, 200);
			await seedSalary(page);
			await seedLines(page, LINES_226);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const wide: string[] = [];
			const check = async (at: string, selector = "main *", box = "main") => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${at} by ${by}px`);
				for (const tag of await runsPast(page, selector, box))
					wide.push(`${at}: ${tag} runs past`);
			};
			const tags = page.getByRole("button", { name: W.tags });
			await expect(tags).toHaveCount(TAGS_226);
			for (let i = 0; i < TAGS_226; i++) await tags.nth(i).click();
			await page.getByRole("radio", { name: W.yes }).check({ force: true });
			await check("tags open");
			await page
				.locator("#commitment-ccris-summary")
				.getByRole("button", { name: W.what })
				.click();
			await expect(page.getByRole("dialog")).toBeVisible();
			await settle(page);
			await check("the sheet", "[role=dialog] *", "[role=dialog]");
			wide.push(...(await clippedIn(page)));
			expect(wide).toEqual([]);
		});
}

for (const lang of ["en", "ms"] as const) {
	const W = LEARN_227[lang];

	for (const width of [320, 375])
		test(`no sideways scroll at ${width}px with 200% text: ${W.path}'s ${W.title}, with lines and without (#227)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await setTextSize(page, 200);
			await page.goto(W.path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			const wide: string[] = [];
			const check = async (at: string) => {
				const by = await sideways(page);
				if (by > 0) wide.push(`${at} by ${by}px`);
				for (const tag of await runsPast(
					page,
					"#commitment-learn-more *",
					"#commitment-learn-more",
				))
					wide.push(`${at}: ${tag} runs past`);
			};
			await check("empty");
			await seedSalary(page);
			await seedLines(page, LINES_226);
			await page.reload();
			await page.getByRole("heading", { level: 1 }).waitFor();
			await expect(page.locator('[data-figure="dsr"]')).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			await check("with lines");
			wide.push(...(await clippedIn(page)));
			expect(wide).toEqual([]);
		});
}

for (const width of [320, 375] as const)
	test(`at ${width}px with 200% text: the offer to add a property to What you own stays in view, in both languages (#314)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await setTextSize(page, 200);
		const wide: string[] = [];
		for (const path of ["/commitments", "/ms/commitments"] as const) {
			const O = OFFER[path];
			await page.goto(path);
			await page.getByRole("heading", { level: 1 }).waitFor();
			await page.evaluate(() => document.fonts.ready);
			await addLoan(page, O, O.house);
			await page.getByRole("heading", { name: O.property }).waitFor();
			const by = await sideways(page);
			if (by > 0) wide.push(`${path}: sideways by ${by}px`);
			for (const el of await runsPast(page, "[data-offer] *", "[data-offer]"))
				wide.push(`${path}: ${el}`);
			for (const el of await clippedIn(page, "[data-offer]"))
				wide.push(`${path}: clipped ${el}`);
			await page.evaluate(() => localStorage.clear());
		}
		expect(wide).toEqual([]);
	});
