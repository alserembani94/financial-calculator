// Tests only (#330): the whole Tax relief page with Commitments lines, in one language: the empty
// state, the married example's refund (RM1,007.00), answering "Counts as" and the row moving to
// "Checked", changing a year's figure and putting it back, an answer dropped when its line's id is
// reused for another kind, the add sheet's note, the earlier-year note, and Limits used's sources.
// TaxReliefScreen.commitments.test.tsx runs it in English and TaxReliefScreen.commitments.ms.test.tsx
// in Malay, each with every expected word typed from docs/research/tax-relief-copy.md §6, §7 and §9
// in its language. The figures are worked by hand in ../lines.test.ts.

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { Line } from "#/commitments";
import {
	clearCommitments,
	commitmentsStorageKey,
	saveCommitments,
} from "#/commitments/storage";
import { norm, read } from "#/design-system/test/text";
import { recordState, TELLS_THE_PERSON } from "#/guides/test/names";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { visit as openPage } from "#/site/test/visit";
import { on2026Rules } from "#/tax/test/rules-year";
import { clearTax, taxStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface CommitmentsWords {
	path: string;
	commitmentsPath: string;
	heading: string;
	toCheck: (n: number) => string;
	checked: string;
	unanswered: string;
	countsAs: string;
	/** The table's columns (#529). */
	columns: (year: number) => string[];
	monthly: (monthly: string) => string;
	change: (year: number) => string;
	changeField: (year: number) => string;
	changeDone: (monthly: string) => string;
	/** A payment every 6 months (#637): its working, and the line once it's changed here. */
	halfYearly: string;
	halfYearlyChanged: string;
	reset: string;
	today: (year: number) => string;
	noRelief: string;
	zakat: string;
	empty: string;
	emptyLink: string;
	save: string;
	cancel: string;
	lifeAnswer: string;
	medicalAnswer: string;
	insuranceNone: string;
	childcareAnswer: string;
	sportsAnswer: string;
	plainNone: string;
	/** Each main relief's name for 2026, in order, as "Something else" offers them. */
	mainReliefs: string[];
	donationChoices: [string, string];
	limitsCommitments: (name: string, amount: string) => string;
	limitsHere: (name: string, amount: string) => string;
	add: string;
	lifeTile: string;
	donationsTile: string;
	rider: string;
	sheetNote: (name: string) => string;
	year: string;
	advice: RegExp;
	englishIn?: (text: string) => string[];
}

const nbsp = (text: string) => text.replaceAll(" ", " ");

const savedSalary = (record: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 600_000,
			age: 32,
			status: "married-spouse-working",
			children: 1,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-05",
			...record,
		}),
	);
const savedTax = (record: Record<string, unknown>) =>
	localStorage.setItem(
		taxStorageKey,
		JSON.stringify({ version: 1, years: {}, ...record }),
	);
const kept = () => JSON.parse(localStorage.getItem(taxStorageKey) ?? "null");

const line = (part: Partial<Line> & Pick<Line, "id" | "kind">): Line => ({
	amount: 10_000,
	name: "",
	enteredIn: "2026-12",
	...part,
});

/** The married example's lines (../lines.test.ts). */
const LINES: Line[] = [
	line({ id: 1, kind: "house", name: "Rumah Kajang", amount: 185_000 }),
	line({ id: 2, kind: "car", name: "Myvi", amount: 65_000 }),
	line({ id: 3, kind: "insurance", name: "Life policy", amount: 25_000 }),
	line({
		id: 4,
		kind: "insurance",
		name: "Car insurance",
		amount: 120_000,
		often: "yearly",
	}),
	line({
		id: 5,
		kind: "otherPayment",
		purpose: "childcare",
		name: "Taska",
		amount: 45_000,
	}),
	line({
		id: 6,
		kind: "otherPayment",
		purpose: "subscriptions",
		name: "Gym",
		amount: 15_000,
	}),
	line({ id: 7, kind: "ptptn", amount: 20_000 }),
];
const ANSWERS = [
	{ line: 1, kind: "house", countsAs: "none" },
	{ line: 3, kind: "insurance", countsAs: "lifeInsurance" },
	{ line: 4, kind: "insurance", countsAs: "none" },
	{
		line: 5,
		kind: "otherPayment",
		purpose: "childcare",
		countsAs: "childcare",
	},
	{
		line: 6,
		kind: "otherPayment",
		purpose: "subscriptions",
		countsAs: "sports",
	},
];
const ENTRIES = [
	{ id: 1, relief: "medical", amount: 80_000, name: "Dental" },
	{ id: 2, relief: "lifestyle", amount: 230_000, name: "Laptop" },
	{
		id: 3,
		relief: "donations",
		amount: 50_000,
		name: "",
		donation: "approvedBody",
	},
];

const sen = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`)?.getAttribute("data-sen");

export function commitmentsCases(W: CommitmentsWords) {
	const behaviour = inEnglish(W.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
		on2026Rules();
	});
	afterEach(() => {
		vi.useRealTimers();
		clear();
		clearTax();
		clearCommitments();
		localStorage.clear();
	});

	const visit = () => openPage(W.path);

	const group = () =>
		screen
			.getByRole("heading", { level: 3, name: W.heading })
			.closest("section") as HTMLElement;
	const row = (id: number) =>
		document.querySelector(`[data-row="${id}"]`) as HTMLElement | null;
	const rowsIn = (list: string) =>
		[
			...(document.querySelectorAll(`[data-list="${list}"] [data-row]`) ?? []),
		].map((el) => Number(el.getAttribute("data-row")));
	/** A row's own figure for the year, not an amount in its notes. */
	const figure = (id: number) =>
		nbsp(read(row(id)?.querySelector('[data-figure="line-year"]') ?? null));
	/** A list's column headings. */
	const columns = (list: string) =>
		[...document.querySelectorAll(`[data-list="${list}"] thead th`)].map(read);
	/** A row's "Counts as" button: named by the label and the line's name. */
	const countsAs = (id: number) =>
		within(row(id) as HTMLElement).getByRole("button", {
			name: new RegExp(W.countsAs),
		});
	/** An open list's option, by its words as read (a Malay doubled word has a word joiner). */
	const option = (name: string) => {
		const found = screen.getAllByRole("option").find((o) => read(o) === name);
		if (!found) throw new Error(`No option ${name}`);
		return found;
	};
	const limitsCard = () =>
		document.querySelector('[data-limit="childcare"]')?.closest("section");

	describe(`${W.path}: From Commitments (#330)`, () => {
		it("with no saved commitments: the one line and the link to Commitments, and the rest of the page works", async () => {
			savedSalary();
			const { container } = await visit();
			expect(read(group())).toBe(
				norm(`${W.heading} ${W.empty} ${W.emptyLink}`),
			);
			expect(
				within(group()).getByRole("link", { name: W.emptyLink }),
			).toHaveAttribute("href", W.commitmentsPath);
			// RM350 of SOCSO and EIS at 11%: no commitment adds to it.
			expect(sen("refund")).toBe("3850");
			expect(await axe(container)).toHaveNoViolations();
		});

		it("golden: the married example's refund is RM1,007.00, every answered line listed under its relief", async () => {
			savedSalary();
			saveCommitments(LINES);
			savedTax({ lines: ANSWERS, years: { 2026: { entries: ENTRIES } } });
			const { container } = await visit();
			expect(sen("refund")).toBe("100700");
			expect(sen("tax-after")).toBe("126300");
			expect(sen("pcb-year")).toBe("227000");
			// Every asked line is answered: no "to check"; the house loan doesn't count (#331), and
			// the car and PTPTN aren't asked.
			expect(rowsIn("to-check")).toEqual([]);
			expect(rowsIn("checked")).toEqual([1, 3, 4, 5, 6]);
			expect(row(1)?.querySelector('[data-figure="line-year"]')).toBeNull();
			expect(row(2)).toBeNull();
			expect(row(7)).toBeNull();
			const text = read(group());
			expect(text).toContain(W.checked);
			expect(text).toContain(W.noRelief);
			expect(columns("checked")).toEqual(W.columns(2026));
			expect(figure(5)).toBe("RM 5,400.00");
			expect(nbsp(read(row(5)))).toContain(W.monthly("RM 450.00"));
			expect(figure(4)).toBe("RM 1,200.00");
			expect(read(countsAs(3))).toContain(W.lifeAnswer);
			expect(read(countsAs(4))).toContain(W.insuranceNone);
			// Limits used: each source under its relief, from Commitments or added here.
			const limits = nbsp(read(limitsCard() ?? null));
			expect(limits).toContain(W.limitsCommitments("Taska", "RM 5,400.00"));
			expect(limits).toContain(
				W.limitsCommitments("Life policy", "RM 3,000.00"),
			);
			expect(limits).toContain(W.limitsCommitments("Gym", "RM 1,800.00"));
			expect(limits).toContain(W.limitsHere("Laptop", "RM 2,300.00"));
			expect(limits).not.toContain("Car insurance");
			const page = read(container);
			expect(page).not.toMatch(TELLS_THE_PERSON);
			expect(page).not.toMatch(W.advice);
			expect(recordState(page)).toEqual([]);
			if (W.englishIn) expect(W.englishIn(page)).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("unanswered lines come first and count nothing; an answer moves the row to Checked, keyed by id and kind, and counts", async () => {
			savedSalary();
			saveCommitments(LINES);
			const { container } = await visit();
			expect(
				within(group()).getByRole("heading", { level: 4, name: W.toCheck(5) }),
			).toBeTruthy();
			expect(read(group())).toContain(W.unanswered);
			expect(rowsIn("to-check")).toEqual([1, 3, 4, 5, 6]);
			const before = Number(sen("refund"));
			const user = userEvent.setup();
			await user.click(countsAs(3));
			const options = screen.getAllByRole("option").map((o) => read(o));
			expect(options).toEqual([W.lifeAnswer, W.medicalAnswer, W.insuranceNone]);
			await user.click(option(W.lifeAnswer));
			await waitFor(() => expect(rowsIn("checked")).toEqual([3]));
			expect(
				within(group()).getByRole("heading", { level: 4, name: W.toCheck(4) }),
			).toBeTruthy();
			// Its "Counts as" keeps focus in the row's new place.
			await waitFor(() => expect(document.activeElement).toBe(countsAs(3)));
			expect(kept().lines).toEqual([
				{ line: 3, kind: "insurance", countsAs: "lifeInsurance" },
			]);
			// RM3,000 of life insurance: chargeable RM56,650 to RM53,650, at 11%: RM330 less tax.
			expect(Number(sen("refund"))).toBe(before + 33_000);
			// The last ones: "2 lines to check", then the house loan alone.
			await user.click(countsAs(4));
			await user.click(option(W.insuranceNone));
			await user.click(countsAs(5));
			await user.click(option(W.childcareAnswer));
			expect(
				within(group()).getByRole("heading", { level: 4, name: W.toCheck(2) }),
			).toBeTruthy();
			await user.click(countsAs(6));
			await user.click(option(W.sportsAnswer));
			// The house loan is left: "1 line to check" (#331).
			await waitFor(() => expect(rowsIn("to-check")).toEqual([1]));
			expect(
				within(group()).getByRole("heading", { level: 4, name: W.toCheck(1) }),
			).toBeTruthy();
			expect(await axe(container)).toHaveNoViolations();
		});

		it("Something else offers every main relief, then Doesn't count", async () => {
			savedSalary();
			saveCommitments([
				line({ id: 1, kind: "otherPayment", purpose: "other", name: "Kelas" }),
			]);
			await visit();
			const user = userEvent.setup();
			await user.click(countsAs(1));
			const options = screen.getAllByRole("option").map((o) => read(o));
			expect(options).toHaveLength(14);
			expect(options.at(-1)).toBe(W.plainNone);
			for (const name of W.mainReliefs.filter((n) => n !== "-"))
				expect(options).toContain(name);
			for (const choice of W.donationChoices)
				expect(options.some((o) => o.endsWith(choice))).toBe(true);
		});

		it("changes the figure for the year, keeps it for that year only, and puts it back", async () => {
			savedSalary();
			saveCommitments(LINES);
			savedTax({ lines: ANSWERS });
			await visit();
			const before = Number(sen("refund"));
			const user = userEvent.setup();
			await user.click(
				within(row(5) as HTMLElement).getByRole("button", {
					name: W.change(2026),
				}),
			);
			const field = within(row(5) as HTMLElement).getByRole("textbox", {
				name: W.changeField(2026),
			});
			await waitFor(() => expect(document.activeElement).toBe(field));
			await user.clear(field);
			await user.type(field, "2100");
			await user.click(
				within(row(5) as HTMLElement).getByRole("button", { name: W.save }),
			);
			expect(figure(5)).toBe("RM 2,100.00");
			expect(nbsp(read(row(5)))).toContain(W.changeDone("RM 450.00"));
			expect(kept().years["2026"].overrides).toEqual([
				{
					line: 5,
					kind: "otherPayment",
					purpose: "childcare",
					amount: 210_000,
				},
			]);
			// RM2,100 of childcare, not RM3,000 (the limit): chargeable RM49,650 to RM50,550, so tax
			// RM1,479.00 to RM1,560.50 (RM1,500 + 11% of RM550): RM81.50 less back.
			expect(Number(sen("refund"))).toBe(before - 8_150);
			// 2025 still follows Commitments.
			await user.click(screen.getByRole("radio", { name: "2025" }));
			expect(columns("checked")).toEqual(W.columns(2025));
			expect(figure(5)).toBe("RM 5,400.00");
			await user.click(screen.getByRole("radio", { name: "2026" }));
			await user.click(
				within(row(5) as HTMLElement).getByRole("button", { name: W.reset }),
			);
			expect(figure(5)).toBe("RM 5,400.00");
			expect(kept().years["2026"].overrides).toEqual([]);
			expect(Number(sen("refund"))).toBe(before);
		});

		it("an earlier year says these are today's commitments", async () => {
			savedSalary();
			saveCommitments(LINES);
			await visit();
			expect(
				document.querySelector('[data-note="commitments-today"]'),
			).toBeNull();
			const user = userEvent.setup();
			await user.click(screen.getByRole("radio", { name: "2025" }));
			expect(
				read(document.querySelector('[data-note="commitments-today"]')),
			).toBe(W.today(2025));
		});

		behaviour(
			"drops an answer whose line was removed, or whose id came back as another kind, and asks again",
			async () => {
				savedSalary();
				// Line 3 was life insurance; it's been removed and a family payment added, which took id 3.
				saveCommitments([
					line({
						id: 3,
						kind: "otherPayment",
						purpose: "family",
						name: "Mak",
						amount: 50_000,
					}),
				]);
				savedTax({
					lines: [
						{ line: 3, kind: "insurance", countsAs: "lifeInsurance" },
						{ line: 9, kind: "insurance", countsAs: "none" },
					],
					years: {
						2026: {
							entries: [],
							overrides: [{ line: 3, kind: "insurance", amount: 280_000 }],
						},
					},
				});
				await visit();
				expect(rowsIn("to-check")).toEqual([3]);
				expect(figure(3)).toBe("RM 6,000.00");
				// Dropped from what's kept as the page opens.
				expect(kept().lines).toEqual([]);
				expect(kept().years["2026"].overrides).toEqual([]);
			},
		);

		it("the add sheet says a Commitments line already counts under the relief picked", async () => {
			savedSalary();
			saveCommitments(LINES);
			savedTax({ lines: ANSWERS });
			await visit();
			const user = userEvent.setup();
			await user.click(screen.getByRole("button", { name: W.add }));
			await user.click(
				within(screen.getByRole("dialog")).getByRole("button", {
					name: W.lifeTile,
				}),
			);
			expect(
				read(document.querySelector('[data-note="from-commitments"]')),
			).toBe(W.sheetNote("Life policy"));
		});

		behaviour(
			"keeps every answer when Commitments couldn't be read whole: nothing is dropped (CR330-2)",
			async () => {
				savedSalary();
				const stored = {
					lines: ANSWERS,
					years: {
						2026: {
							entries: [],
							overrides: [{ line: 3, kind: "insurance", amount: 280_000 }],
						},
					},
				};
				// Lines 3 and 4 kept, plus one of a kind this build doesn't know.
				localStorage.setItem(
					commitmentsStorageKey,
					JSON.stringify({
						lines: [
							LINES[2],
							LINES[3],
							{ id: 5, kind: "goldScheme", amount: 10_000 },
						],
					}),
				);
				savedTax(stored);
				const first = await visit();
				// The lines read still show their answers.
				expect(rowsIn("checked")).toEqual([3, 4]);
				expect(kept().lines).toEqual(ANSWERS);
				expect(kept().years["2026"].overrides).toEqual(
					stored.years[2026].overrides,
				);
				// Not JSON at all: the empty state, and still nothing dropped.
				first.unmount();
				clearTax();
				localStorage.setItem(commitmentsStorageKey, "{lines");
				savedTax(stored);
				await visit();
				expect(kept().lines).toEqual(ANSWERS);
			},
		);

		behaviour(
			"focus comes back to Change the figure after Save, Cancel, Escape and Use the Commitments figure; the figure is selected (CR330-3, QA330-3)",
			async () => {
				savedSalary();
				saveCommitments(LINES);
				savedTax({ lines: ANSWERS });
				await visit();
				const user = userEvent.setup();
				const change = () =>
					within(row(5) as HTMLElement).getByRole("button", {
						name: W.change(2026),
					});
				const field = () =>
					within(row(5) as HTMLElement).getByRole("textbox", {
						name: W.changeField(2026),
					});
				await user.click(change());
				await waitFor(() => expect(document.activeElement).toBe(field()));
				// Typing replaces the figure: it opens selected.
				await waitFor(() => {
					const input = field() as HTMLInputElement;
					expect(input.selectionStart).toBe(0);
					expect(input.selectionEnd).toBe(input.value.length);
				});
				// Enter saves, as the Save button does in the test above.
				await user.keyboard("2100{Enter}");
				expect(kept().years["2026"].overrides[0].amount).toBe(210_000);
				await waitFor(() => expect(document.activeElement).toBe(change()));
				// Cancel.
				await user.click(change());
				await waitFor(() => expect(document.activeElement).toBe(field()));
				await user.click(
					within(row(5) as HTMLElement).getByRole("button", {
						name: W.cancel,
					}),
				);
				await waitFor(() => expect(document.activeElement).toBe(change()));
				// Escape.
				await user.click(change());
				await waitFor(() => expect(document.activeElement).toBe(field()));
				await user.keyboard("{Escape}");
				await waitFor(() => expect(document.activeElement).toBe(change()));
				// Use the Commitments figure, which goes once used.
				await user.click(
					within(row(5) as HTMLElement).getByRole("button", { name: W.reset }),
				);
				await waitFor(() => expect(document.activeElement).toBe(change()));
				expect(kept().years["2026"].overrides).toEqual([]);
			},
		);

		behaviour(
			"a line that doesn't count shows Commitments' figure, not a change kept for when it counts (PM330-1)",
			async () => {
				savedSalary();
				saveCommitments(LINES);
				savedTax({
					lines: ANSWERS,
					years: {
						2026: {
							entries: [],
							overrides: [
								{ line: 4, kind: "insurance", amount: 50_000 },
								{ line: 3, kind: "insurance", amount: 280_000 },
							],
						},
					},
				});
				await visit();
				// Line 4 doesn't count: its yearly figure from Commitments, and no "Changed here".
				expect(figure(4)).toBe("RM 1,200.00");
				expect(nbsp(read(row(4)))).not.toContain(
					W.changeDone("RM 1,200.00").split(".")[0],
				);
				// Line 3 counts: its change shows.
				expect(figure(3)).toBe("RM 2,800.00");
				expect(nbsp(read(row(3)))).toContain(W.changeDone("RM 250.00"));
			},
		);

		it("a payment every 6 months counts twice in the year, and says so (#637)", async () => {
			savedSalary();
			const policy = {
				...LINES[2],
				amount: 60_000,
				often: "halfYearly" as const,
			};
			saveCommitments([policy]);
			savedTax({ lines: [ANSWERS[1]] });
			const user = userEvent.setup();
			await visit();
			expect(figure(3)).toBe("RM 1,200.00");
			expect(nbsp(read(row(3)))).toContain(W.halfYearly);
			const change = within(row(3) as HTMLElement).getByRole("button", {
				name: W.change(2026),
			});
			await user.click(change);
			const field = within(row(3) as HTMLElement).getByRole("textbox", {
				name: W.changeField(2026),
			});
			await user.clear(field);
			await user.type(field, "900");
			await user.click(
				within(row(3) as HTMLElement).getByRole("button", { name: W.save }),
			);
			expect(nbsp(read(row(3)))).toContain(W.halfYearlyChanged);
		});

		it("the medical rider's note shows once, under the life policy (owner Q3, #529)", async () => {
			savedSalary();
			// The car insurance first and not answered yet, so the note goes by the answer.
			saveCommitments([LINES[3], LINES[2]]);
			savedTax({ lines: [ANSWERS[1]] });
			await visit();
			const notes = document.querySelectorAll('[data-note="rider"]');
			expect(notes).toHaveLength(1);
			expect(read(notes[0])).toBe(W.rider);
			expect(row(3)?.contains(notes[0])).toBe(true);
			expect(read(group()).split(W.rider)).toHaveLength(2);
			// The "Counts as" is read with its line first.
			expect(countsAs(3)).toHaveAccessibleName(
				new RegExp(`Life policy: ${W.countsAs}$`),
			);
		});

		it("the add sheet notes a donation line only under its own choice (CR330-5)", async () => {
			savedSalary();
			saveCommitments([
				line({ id: 1, kind: "otherPayment", purpose: "other", name: "Masjid" }),
			]);
			savedTax({
				lines: [
					{
						line: 1,
						kind: "otherPayment",
						purpose: "other",
						countsAs: "donations",
						donation: "government",
					},
				],
			});
			await visit();
			const user = userEvent.setup();
			await user.click(screen.getByRole("button", { name: W.add }));
			await user.click(
				within(screen.getByRole("dialog")).getByRole("button", {
					name: W.donationsTile,
				}),
			);
			const note = () =>
				document.querySelector('[data-note="from-commitments"]');
			expect(note()).toBeNull();
			await user.click(
				screen.getByRole("radio", { name: W.donationChoices[0] }),
			);
			expect(note()).toBeNull();
			await user.click(
				screen.getByRole("radio", { name: W.donationChoices[1] }),
			);
			expect(read(note())).toBe(W.sheetNote("Masjid"));
		});

		behaviour(
			"with no salary saved, zakat lines don't point to the zakat card, which isn't shown (PM330-2)",
			async () => {
				saveCommitments([
					line({
						id: 1,
						kind: "otherPayment",
						purpose: "zakat",
						amount: 10_000,
					}),
					line({ id: 2, kind: "car", amount: 10_000 }),
				]);
				await visit();
				expect(
					document.querySelector('[data-note="commitments-zakat"]'),
				).toBeNull();
				expect(read(group())).toContain(W.noRelief);
			},
		);

		it("zakat lines aren't asked: they point to the zakat card", async () => {
			savedSalary();
			saveCommitments([
				line({ id: 1, kind: "otherPayment", purpose: "zakat", amount: 10_000 }),
			]);
			await visit();
			expect(row(1)).toBeNull();
			expect(
				read(document.querySelector('[data-note="commitments-zakat"]')),
			).toBe(W.zakat);
		});
	});
}
