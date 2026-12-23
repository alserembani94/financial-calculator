// Tests only (#331): the whole Tax relief page with a house loan on Commitments, in one language:
// "Counts as" a first home's loan interest, the price band, the estimate and its note, the
// statement's figure over it and kept for its year only, above RM750,000 counting nothing, and the
// row with neither saying what's needed. TaxReliefScreen.first-home.test.tsx runs it in English and
// TaxReliefScreen.first-home.ms.test.tsx in Malay, each with every expected word typed from
// docs/research/tax-relief-copy.md §6.3 in its language. The figures are worked by hand in
// ../first-home.test.ts.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { Line } from "#/commitments";
import { clearCommitments, saveCommitments } from "#/commitments/storage";
import { recordState, TELLS_THE_PERSON } from "#/guides/test/names";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { clearTax, taxStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface FirstHomeWords {
	path: string;
	commitmentsPath: string;
	heading: string;
	countsAs: string;
	yearFigure: (amount: string, year: number) => string;
	yes: string;
	none: string;
	who: string;
	before: string;
	priceQuestion: string;
	prices: [string, string, string];
	interestField: (year: number) => string;
	interestHint: string;
	/** A figure typed below 0.00 (#436). Draft. */
	interestNegative: string;
	islamic: string;
	estimate: (interest: string, year: number) => string;
	needed: string;
	/** In `needed`'s place when the loan's figures give no estimate (#437). */
	noEstimate: (
		monthly: string,
		months: number,
		total: string,
		owed: string,
	) => string;
	checkLink: string;
	neededEarlier: (year: number, thisYear: number) => string;
	figureEstimate: (amount: string) => string;
	today: (year: number) => string;
	shared: string;
	link: string;
	limitsEstimate: (name: string, amount: string) => string;
	limitsCommitments: (name: string, amount: string) => string;
	advice: RegExp;
	englishIn?: (text: string) => string[];
}

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as it reads, each part apart from the next, without the word joiners. */
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	for (const part of copy.querySelectorAll(
		"span, p, li, div, h1, h2, h3, label, button, a, legend, th, td",
	))
		part.append(" ");
	return norm(copy.textContent ?? "").replaceAll("⁠", "");
};
const nbsp = (text: string) => text.replaceAll(" ", " ");
/** An option's text as one string: its amounts are kept whole in parts of their own (QA331-1). */
const optionText = (node: Element) => nbsp(norm(node.textContent ?? ""));

const savedSalary = () =>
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
		}),
	);
const savedTax = (record: Record<string, unknown>) =>
	localStorage.setItem(
		taxStorageKey,
		JSON.stringify({ version: 1, years: {}, ...record }),
	);
const kept = () => JSON.parse(localStorage.getItem(taxStorageKey) ?? "null");

/** RM400,000 owed, RM2,000 a month, 300 months left: about RM13,791.28 of interest a year. */
const HOUSE: Line = {
	id: 1,
	kind: "house",
	amount: 200_000,
	name: "Rumah Kajang",
	enteredIn: "2026-12",
	owed: 40_000_000,
	monthsLeft: 300,
	contract: "islamic",
};
/** The same loan without its details on Commitments. */
const BARE: Line = {
	id: 1,
	kind: "house",
	amount: 200_000,
	name: "Rumah Kajang",
	enteredIn: "2026-12",
};

const sen = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`)?.getAttribute("data-sen");

export function firstHomeCases(W: FirstHomeWords) {
	const behaviour = inEnglish(W.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		clear();
		clearTax();
		clearCommitments();
		localStorage.clear();
	});

	async function visit() {
		const router = getRouter(createMemoryHistory({ initialEntries: [W.path] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		await act(async () => {});
		return view;
	}

	const row = () =>
		document.querySelector('[data-line="1"]') as HTMLElement | null;
	const inRow = () => within(row() as HTMLElement);
	const select = (label: string) =>
		inRow().getByRole("button", { name: new RegExp(label) });
	const option = (name: string) => {
		const found = screen
			.getAllByRole("option")
			.find((o) => optionText(o) === nbsp(name));
		if (!found) throw new Error(`No option ${name}`);
		return found;
	};
	const note = (id: string) =>
		read(row()?.querySelector(`[data-note="${id}"]`) ?? null);
	/** A select's description: what it's read with (CR331-5). */
	const described = (label: string) => {
		const ids = select(label).getAttribute("aria-describedby") ?? "";
		return ids
			.split(" ")
			.map((id) => read(document.getElementById(id)))
			.filter((text) => text !== "");
	};
	/** "{line}: Interest paid in {year}", the line named first (QA331-2). */
	const fieldName = (year: number) => `Rumah Kajang: ${W.interestField(year)}`;
	const limits = () =>
		nbsp(
			read(
				document.querySelector('[data-limit="firstHomeLoanInterest"]') ?? null,
			),
		);

	describe(`${W.path}: a first home's loan interest (#331)`, () => {
		it("Counts as, the price band, the estimate: it counts up to RM7,000, kept once, the page in one language", async () => {
			savedSalary();
			saveCommitments([HOUSE]);
			const { container } = await visit();
			const before = Number(sen("refund"));
			expect(described(W.countsAs)).toContain(W.who);
			const user = userEvent.setup();
			await user.click(select(W.countsAs));
			expect(screen.getAllByRole("option").map((o) => read(o))).toEqual([
				W.yes,
				W.none,
			]);
			await user.click(option(W.yes));
			await waitFor(() =>
				expect(
					document.querySelector('[data-list="checked"] [data-line="1"]'),
				).not.toBeNull(),
			);
			// No band yet: nothing counts, and the band is asked.
			expect(Number(sen("refund"))).toBe(before);
			expect(row()?.querySelector('[data-figure="line-year"]')).toBeNull();
			await user.click(select(W.priceQuestion));
			expect(screen.getAllByRole("option").map(optionText)).toEqual(
				W.prices.map(nbsp),
			);
			// Each amount in a band is kept whole: "RM" and its number, never broken inside it.
			for (const number of document.querySelectorAll(
				'[role="option"] [data-number]',
			))
				expect(number.className).toContain("whitespace-nowrap");
			await user.click(option(W.prices[0]));
			// The estimate counts, limited to RM7,000: RM752.50 off the tax (../first-home.test.ts).
			await waitFor(() => expect(Number(sen("refund"))).toBe(before + 75_250));
			// The row's figure says it's an estimate (CR331-4).
			expect(
				nbsp(read(row()?.querySelector('[data-figure="line-year"]') ?? null)),
			).toBe(W.figureEstimate("RM 13,791.28"));
			expect(nbsp(note("house-estimate"))).toBe(
				W.estimate("RM 13,791.28", 2026),
			);
			expect(note("house-islamic")).toBe(W.islamic);
			expect(note("house-shared")).toBe(W.shared);
			const field = inRow().getByRole("textbox", {
				name: fieldName(2026),
			});
			expect(field).toHaveValue("");
			expect(read(row())).toContain(W.interestHint);
			expect(limits()).toContain(
				W.limitsEstimate("Rumah Kajang", "RM 13,791.28"),
			);
			expect(kept().lines).toEqual([
				{
					line: 1,
					kind: "house",
					countsAs: "firstHomeLoanInterest",
					price: "low",
				},
			]);
			const page = read(container);
			expect(page).not.toMatch(TELLS_THE_PERSON);
			expect(page).not.toMatch(W.advice);
			expect(recordState(page)).toEqual([]);
			if (W.englishIn) expect(W.englishIn(page)).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("the statement's figure counts in place of the estimate, kept for its year only; cleared, the estimate is back", async () => {
			savedSalary();
			saveCommitments([HOUSE]);
			savedTax({
				lines: [
					{
						line: 1,
						kind: "house",
						countsAs: "firstHomeLoanInterest",
						price: "low",
					},
				],
			});
			await visit();
			const before = Number(sen("refund"));
			const user = userEvent.setup();
			const field = inRow().getByRole("textbox", {
				name: fieldName(2026),
			});
			await user.type(field, "4000");
			await user.tab();
			await waitFor(() =>
				expect(nbsp(read(row()))).toContain(W.yearFigure("RM 4,000.00", 2026)),
			);
			expect(row()?.querySelector('[data-note="house-estimate"]')).toBeNull();
			// RM4,000 in place of RM7,000: RM312.50 less off the tax (RM752.50 less RM440.00).
			expect(Number(sen("refund"))).toBe(before - 31_250);
			expect(limits()).toContain(
				W.limitsCommitments("Rumah Kajang", "RM 4,000.00"),
			);
			expect(kept().years["2026"].statementInterest).toEqual([
				{ line: 1, kind: "house", amount: 400_000 },
			]);
			// 2025 has none typed: its own field is blank, and an earlier year has no estimate, as
			// Commitments' details are today's: only the statement's figure counts (CR331-1).
			await user.click(screen.getByRole("radio", { name: "2025" }));
			await waitFor(() =>
				expect(
					inRow().getByRole("textbox", { name: fieldName(2025) }),
				).toHaveValue(""),
			);
			expect(row()?.querySelector('[data-note="house-estimate"]')).toBeNull();
			expect(note("house-needed")).toBe(W.neededEarlier(2025, 2026));
			expect(inRow().queryByRole("link")).toBeNull();
			expect(row()?.querySelector('[data-figure="line-year"]')).toBeNull();
			expect(
				document.querySelector('[data-limit="firstHomeLoanInterest"]'),
			).toBeNull();
			// The house loan is listed as it is today: the page says so (CR331-1).
			expect(
				read(document.querySelector('[data-note="commitments-today"]')),
			).toBe(W.today(2025));
			// A statement's figure for 2025 counts, for 2025 only.
			const in2025 = inRow().getByRole("textbox", { name: fieldName(2025) });
			await user.type(in2025, "3000");
			await user.tab();
			await waitFor(() =>
				expect(nbsp(read(row()))).toContain(W.yearFigure("RM 3,000.00", 2025)),
			);
			expect(row()?.querySelector('[data-note="house-needed"]')).toBeNull();
			expect(kept().years["2025"].statementInterest).toEqual([
				{ line: 1, kind: "house", amount: 300_000 },
			]);
			await user.click(screen.getByRole("radio", { name: "2026" }));
			const again = await waitFor(() =>
				inRow().getByRole("textbox", { name: fieldName(2026) }),
			);
			await user.clear(again);
			await user.tab();
			await waitFor(() =>
				expect(nbsp(note("house-estimate"))).toBe(
					W.estimate("RM 13,791.28", 2026),
				),
			);
			expect(Number(sen("refund"))).toBe(before);
			expect(kept().years["2026"].statementInterest).toEqual([]);
		});

		it("a statement's figure below 0.00 keeps its minus sign and says so, and the estimate counts (#436)", async () => {
			savedSalary();
			saveCommitments([HOUSE]);
			savedTax({
				lines: [
					{
						line: 1,
						kind: "house",
						countsAs: "firstHomeLoanInterest",
						price: "low",
					},
				],
			});
			await visit();
			const before = Number(sen("refund"));
			const user = userEvent.setup();
			const field = inRow().getByRole("textbox", {
				name: fieldName(2026),
			});
			await user.type(field, "-500");
			await user.tab();
			expect(field).toHaveValue("-RM\u00a0500.00");
			expect(field).toHaveAttribute("aria-invalid", "true");
			expect(norm(read(row()))).toContain(norm(W.interestNegative));
			expect(Number(sen("refund"))).toBe(before);
			expect(kept()?.years?.["2026"]?.statementInterest ?? []).toEqual([]);
			// Put right, the message goes and the figure counts.
			await user.clear(field);
			await user.type(field, "4000");
			await user.tab();
			expect(field).not.toHaveAttribute("aria-invalid");
			expect(norm(read(row()))).not.toContain(norm(W.interestNegative));
			await waitFor(() =>
				expect(nbsp(read(row()))).toContain(W.yearFigure("RM 4,000.00", 2026)),
			);
		});

		behaviour(
			"a minus typed over a saved statement figure says so and keeps the figure (CR436-1)",
			async () => {
				savedSalary();
				saveCommitments([HOUSE]);
				savedTax({
					lines: [
						{
							line: 1,
							kind: "house",
							countsAs: "firstHomeLoanInterest",
							price: "low",
						},
					],
				});
				await visit();
				const user = userEvent.setup();
				const field = inRow().getByRole("textbox", {
					name: fieldName(2026),
				});
				await user.type(field, "4000");
				await user.tab();
				await waitFor(() =>
					expect(nbsp(read(row()))).toContain(
						W.yearFigure("RM 4,000.00", 2026),
					),
				);
				const saved = Number(sen("refund"));
				await user.clear(field);
				await user.type(field, "-500");
				await user.tab();
				expect(field).toHaveValue("-RM\u00a0500.00");
				expect(field).toHaveAttribute("aria-invalid", "true");
				expect(norm(read(row()))).toContain(norm(W.interestNegative));
				expect(kept().years["2026"].statementInterest).toEqual([
					{ line: 1, kind: "house", amount: 400_000 },
				]);
				expect(nbsp(read(row()))).toContain(W.yearFigure("RM 4,000.00", 2026));
				expect(row()?.querySelector('[data-note="house-estimate"]')).toBeNull();
				expect(Number(sen("refund"))).toBe(saved);
			},
		);

		behaviour(
			"RM500,001 to RM750,000 counts up to RM5,000; above RM750,000 counts nothing and asks no interest",
			async () => {
				savedSalary();
				saveCommitments([HOUSE]);
				savedTax({
					lines: [
						{
							line: 1,
							kind: "house",
							countsAs: "firstHomeLoanInterest",
							price: "mid",
						},
					],
				});
				const { container } = await visit();
				expect(limits()).not.toBe("");
				expect(
					document
						.querySelector('[data-limit="firstHomeLoanInterest"]')
						?.textContent?.replaceAll(" ", " "),
				).toContain("RM 5,000.00");
				const user = userEvent.setup();
				await user.click(select(W.priceQuestion));
				await user.click(option(W.prices[2]));
				await waitFor(() =>
					expect(
						document.querySelector('[data-limit="firstHomeLoanInterest"]'),
					).toBeNull(),
				);
				expect(inRow().queryByRole("textbox")).toBeNull();
				expect(row()?.querySelector('[data-figure="line-year"]')).toBeNull();
				// No relief: no notes about how it counts (QA331-3).
				expect(row()?.querySelector('[data-note="house-islamic"]')).toBeNull();
				expect(row()?.querySelector('[data-note="house-shared"]')).toBeNull();
				expect(kept().lines[0].price).toBe("high");
				expect(await axe(container)).toHaveNoViolations();
			},
		);

		it("with neither the statement nor the loan's details: the row says what's needed, links to Commitments, and nothing counts", async () => {
			savedSalary();
			saveCommitments([BARE]);
			savedTax({
				lines: [
					{
						line: 1,
						kind: "house",
						countsAs: "firstHomeLoanInterest",
						price: "low",
					},
				],
			});
			const { container } = await visit();
			expect(
				read(row()?.querySelector('[data-note="house-needed"]') ?? null),
			).toBe(norm(`${W.needed} ${W.link}`));
			expect(inRow().getByRole("link", { name: W.link })).toHaveAttribute(
				"href",
				W.commitmentsPath,
			);
			expect(
				document.querySelector('[data-limit="firstHomeLoanInterest"]'),
			).toBeNull();
			expect(row()?.querySelector('[data-figure="line-year"]')).toBeNull();
			expect(await axe(container)).toHaveNoViolations();
		});

		it.each([
			// RM420,000 owed, RM2,000 a month for 12 months: RM24,000, far short (#437's report).
			[42_000_000, 12, "RM 2,000.00", "RM 24,000.00", "RM 420,000.00"],
			// Exactly paid off: no interest left to work out, so no estimate either.
			[2_400_000, 12, "RM 2,000.00", "RM 24,000.00", "RM 24,000.00"],
		])(
			"owed %j over %j months left: no estimate, and the row says why in one line (#437)",
			async (owed, monthsLeft, monthly, total, owedText) => {
				savedSalary();
				saveCommitments([{ ...HOUSE, owed, monthsLeft }]);
				savedTax({
					lines: [
						{
							line: 1,
							kind: "house",
							countsAs: "firstHomeLoanInterest",
							price: "low",
						},
					],
				});
				const { container } = await visit();
				const why = row()?.querySelector('[data-note="house-no-estimate"]');
				const [line, link] = [...(why?.querySelectorAll("p") ?? [])].map((p) =>
					nbsp(norm(p.textContent ?? "")),
				);
				expect(line).toBe(
					nbsp(W.noEstimate(monthly, monthsLeft, total, owedText)),
				);
				expect(link).toBe(W.checkLink);
				// Not the line asking for details already given.
				expect(row()?.querySelector('[data-note="house-needed"]')).toBeNull();
				expect(row()?.querySelector('[data-note="house-estimate"]')).toBeNull();
				expect(
					inRow().getByRole("link", { name: W.checkLink }),
				).toHaveAttribute("href", W.commitmentsPath);
				expect(row()?.querySelector('[data-figure="line-year"]')).toBeNull();
				expect(await axe(container)).toHaveNoViolations();
			},
		);

		behaviour(
			"one sen more paid than owed gives an estimate, and no reason line (#437)",
			async () => {
				savedSalary();
				// RM2,000.00 × 12 = RM24,000.00, owed a sen less.
				saveCommitments([{ ...HOUSE, owed: 2_399_999, monthsLeft: 12 }]);
				savedTax({
					lines: [
						{
							line: 1,
							kind: "house",
							countsAs: "firstHomeLoanInterest",
							price: "low",
						},
					],
				});
				await visit();
				expect(
					row()?.querySelector('[data-note="house-no-estimate"]'),
				).toBeNull();
				expect(
					row()?.querySelector('[data-note="house-estimate"]'),
				).not.toBeNull();
			},
		);

		behaviour(
			"short figures in an earlier year: only the earlier year's line, not why there's no estimate (CR437-2)",
			async () => {
				savedSalary();
				saveCommitments([{ ...HOUSE, owed: 42_000_000, monthsLeft: 12 }]);
				savedTax({
					lines: [
						{
							line: 1,
							kind: "house",
							countsAs: "firstHomeLoanInterest",
							price: "low",
						},
					],
				});
				await visit();
				const user = userEvent.setup();
				expect(
					row()?.querySelector('[data-note="house-no-estimate"]'),
				).not.toBeNull();
				await user.click(screen.getByRole("radio", { name: "2025" }));
				await waitFor(() =>
					expect(note("house-needed")).toBe(W.neededEarlier(2025, 2026)),
				);
				expect(
					row()?.querySelector('[data-note="house-no-estimate"]'),
				).toBeNull();
				expect(inRow().queryByRole("link", { name: W.checkLink })).toBeNull();
			},
		);

		it("Doesn't count: the agreement-date note, and no band or interest asked", async () => {
			savedSalary();
			saveCommitments([HOUSE]);
			savedTax({ lines: [{ line: 1, kind: "house", countsAs: "none" }] });
			await visit();
			expect(described(W.countsAs)).toContain(W.before);
			expect(row()?.querySelector('[data-note="house-islamic"]')).toBeNull();
			expect(row()?.querySelector('[data-note="house-shared"]')).toBeNull();
			expect(
				inRow().queryByRole("button", { name: new RegExp(W.priceQuestion) }),
			).toBeNull();
			expect(inRow().queryByRole("textbox")).toBeNull();
			expect(read(select(W.countsAs))).toContain(W.none);
		});
	});
}
