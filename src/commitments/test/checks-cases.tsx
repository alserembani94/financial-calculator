// Tests only (#437): Commitments' checks on a loan's figures and what a remove says, the whole page
// in one language. CommitmentsScreen.checks.test.tsx runs it in English and
// CommitmentsScreen.checks.ms.test.tsx in Malay, each with every expected word typed in its
// language, never imported from the wording modules, so a change of wording fails a test.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { clear } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { clearTax, keepMatching, loadTax, taxStorageKey } from "#/tax/storage";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "#/what-you-own/storage";
import type { Kind, Line } from "../index";
import {
	clearCommitments,
	commitmentsStorageKey,
	loadCommitments,
} from "../storage";

/** The words a language's run expects, typed by hand. */
export interface ChecksWords {
	path: string;
	kinds: Record<Kind, string>;
	/** Each kind's name hint, with its own example and the limit. */
	nameHints: Record<Kind, string>;
	name: string;
	flat: string;
	balance: string;
	agreementMonths: string;
	details: string;
	monthsLeft: string;
	owed: string;
	save: string;
	saveEdit: string;
	monthsLeftRange: string;
	agreementRange: string;
	owedTooLarge: string;
	overAgreement: (agreement: number) => string;
	owedOver: (
		monthly: string,
		months: number,
		total: string,
		owed: string,
	) => string;
	edit: (name: string) => string;
	/** An unnamed line's kind inside a sentence, as its edit button names it. */
	inSentence: Record<"house" | "car", string>;
	remove: string;
	/** An ended line's own Remove. */
	endedRemove: string;
	removeConfirm: (name: string) => string;
	removeYes: string;
	removeTax: string;
	removeOwnNamed: (name: string) => string;
	removeOwnProperty: string;
	removeOwnVehicle: string;
}

const norm = (value: string) => value.replace(/\s+/g, " ").trim();

const savedLines = (lines: Partial<Line>[]) =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: lines.map((line, i) => ({
				id: i + 1,
				kind: "house",
				amount: 200_000,
				name: "",
				enteredIn: "2026-12",
				...line,
			})),
		}),
	);
const stored = () =>
	JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null") as {
		lines: Line[];
	} | null;
const own = (items: unknown[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 3, items }),
	);
const property = (id: number, name: string, kind = "property") => ({
	id,
	kind,
	name,
	value: 90_000_000,
	asAt: "2026-12",
});
/** A "Counts as" answer on Tax relief for line 1, a house loan's. */
const taxAnswer = () =>
	localStorage.setItem(
		taxStorageKey,
		JSON.stringify({
			version: 1,
			years: {},
			lines: [{ line: 1, kind: "house", countsAs: "none" }],
		}),
	);

export function checksCases(W: ChecksWords) {
	const behaviour = inEnglish(W.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		clear();
		clearCommitments();
		clearTax();
		clearWhatYouOwn();
		localStorage.clear();
		sessionStorage.clear();
	});

	async function visit() {
		const router = getRouter(createMemoryHistory({ initialEntries: [W.path] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		return view;
	}
	const sheet = () => screen.getByRole("dialog");
	const field = (name: string) =>
		within(sheet()).getByRole("textbox", { name });
	const amountIn = () => within(sheet()).getAllByRole("textbox")[0];
	const save = (user: ReturnType<typeof userEvent.setup>) =>
		user.click(within(sheet()).getByRole("button", { name: W.save }));
	const closed = () =>
		waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	async function pick(user: ReturnType<typeof userEvent.setup>, kind: Kind) {
		// The page's Add, by its fixed id (#206), whatever the language.
		await user.click(document.getElementById("commitment-add") as HTMLElement);
		await user.click(
			within(sheet()).getByRole("button", { name: W.kinds[kind] }),
		);
	}
	const owedNote = () =>
		norm(document.querySelector('[data-note="owed-over"]')?.textContent ?? "");

	describe(`${W.path}: a loan's figures and what a remove says (#437)`, () => {
		it.each([
			"house",
			"car",
			"personal",
			"card",
			"bnpl",
			"ptptn",
			"otherLoan",
			"rent",
			"insurance",
			"otherPayment",
		] as const)(
			"%s: the name's hint is the kind's own, with the limit",
			async (kind) => {
				await visit();
				const user = userEvent.setup();
				await pick(user, kind);
				const name = field(W.name);
				expect(name).toHaveAccessibleDescription(W.nameHints[kind]);
				// The limit said is the one kept: 41 characters typed, 40 kept.
				await user.type(name, "x".repeat(41));
				expect(name).toHaveValue("x".repeat(40));
			},
		);

		it("months left above the months in the agreement: Save says so on months left, with focus there, and nothing is saved", async () => {
			await visit();
			const user = userEvent.setup();
			await pick(user, "car");
			await user.type(amountIn(), "706.70");
			await user.click(within(sheet()).getByRole("radio", { name: W.flat }));
			await user.type(field(W.agreementMonths), "60");
			await user.click(
				within(sheet()).getByRole("button", { name: W.details }),
			);
			await user.type(field(W.monthsLeft), "100");
			// Closed again before Save: Save opens them.
			await user.click(
				within(sheet()).getByRole("button", { name: W.details }),
			);
			await save(user);
			await waitFor(() => expect(field(W.monthsLeft)).toHaveFocus());
			expect(field(W.monthsLeft)).toHaveAttribute("aria-invalid", "true");
			expect(field(W.monthsLeft)).toHaveAccessibleDescription(
				expect.stringContaining(W.overAgreement(60)),
			);
			expect(field(W.agreementMonths)).not.toHaveAttribute("aria-invalid");
			expect(stored()).toBeNull();
			expect(await axe(sheet())).toHaveNoViolations();
			// Months left out of range: that error, not this one.
			await user.clear(field(W.monthsLeft));
			await user.type(field(W.monthsLeft), "421");
			expect(field(W.monthsLeft)).toHaveAccessibleDescription(
				expect.stringContaining(W.monthsLeftRange),
			);
			expect(document.body.textContent).not.toContain(W.overAgreement(60));
			// Equal to the agreement saves.
			await user.clear(field(W.monthsLeft));
			await user.type(field(W.monthsLeft), "60");
			await save(user);
			await closed();
			expect(stored()?.lines[0]).toMatchObject({
				agreementMonths: 60,
				monthsLeft: 60,
			});
		});

		it("an agreement out of range with months left above it: only the agreement's error, as there's no agreement to compare with (CR437-1)", async () => {
			await visit();
			const user = userEvent.setup();
			await pick(user, "car");
			await user.type(amountIn(), "706.70");
			await user.click(within(sheet()).getByRole("radio", { name: W.flat }));
			await user.type(field(W.agreementMonths), "0");
			await user.click(
				within(sheet()).getByRole("button", { name: W.details }),
			);
			await user.type(field(W.monthsLeft), "5");
			await save(user);
			await waitFor(() =>
				expect(field(W.agreementMonths)).toHaveAttribute(
					"aria-invalid",
					"true",
				),
			);
			expect(field(W.agreementMonths)).toHaveAccessibleDescription(
				expect.stringContaining(W.agreementRange),
			);
			expect(field(W.monthsLeft)).not.toHaveAttribute("aria-invalid");
			expect(document.body.textContent).not.toContain(W.overAgreement(0));
			expect(stored()).toBeNull();
		});

		it("months left above the agreement's, with On the balance chosen: the agreement isn't asked, so it saves", async () => {
			savedLines([
				{ kind: "car", interest: "flat", agreementMonths: 60, amount: 70_670 },
			]);
			await visit();
			const user = userEvent.setup();
			await user.click(
				screen.getByRole("button", { name: W.edit(W.inSentence.car) }),
			);
			await user.click(
				within(sheet()).getByRole("button", { name: W.details }),
			);
			await user.type(field(W.monthsLeft), "100");
			await user.click(within(sheet()).getByRole("radio", { name: W.balance }));
			await user.click(
				within(sheet()).getByRole("button", { name: W.saveEdit }),
			);
			await closed();
			expect(stored()?.lines[0]).toMatchObject({
				interest: "balance",
				monthsLeft: 100,
			});
			expect(stored()?.lines[0]).not.toHaveProperty("agreementMonths");
		});

		it("more owed than the monthly amount pays in the months left: a note, heard as it fills, and Save still saves", async () => {
			await visit();
			const user = userEvent.setup();
			await pick(user, "house");
			await user.type(amountIn(), "2000");
			await user.click(
				within(sheet()).getByRole("button", { name: W.details }),
			);
			await user.type(field(W.monthsLeft), "12");
			expect(owedNote()).toBe("");
			// Exactly paid off: no note.
			await user.type(field(W.owed), "24000");
			expect(owedNote()).toBe("");
			await user.clear(field(W.owed));
			await user.type(field(W.owed), "24000.01");
			expect(owedNote()).toBe(
				norm(W.owedOver("RM 2,000.00", 12, "RM 24,000.00", "RM 24,000.01")),
			);
			await user.clear(field(W.owed));
			await user.type(field(W.owed), "420000");
			expect(owedNote()).toBe(
				norm(W.owedOver("RM 2,000.00", 12, "RM 24,000.00", "RM 420,000.00")),
			);
			const live = document.querySelector('[data-note="owed-over"]');
			expect(live).toHaveAttribute("aria-live", "polite");
			// Without months left, nothing to compare.
			await user.clear(field(W.monthsLeft));
			expect(owedNote()).toBe("");
			await user.type(field(W.monthsLeft), "12");
			expect(await axe(sheet())).toHaveNoViolations();
			await save(user);
			await closed();
			expect(stored()?.lines[0]).toMatchObject({
				amount: 200_000,
				monthsLeft: 12,
				owed: 42_000_000,
			});
		});

		behaviour.each([
			["0", "months left of 0"],
			["421", "months left above 420"],
		])(
			"months left %s, which can't be saved: no note, only its error (CR437-1, %s)",
			async (months) => {
				await visit();
				const user = userEvent.setup();
				await pick(user, "house");
				await user.type(amountIn(), "100");
				await user.click(
					within(sheet()).getByRole("button", { name: W.details }),
				);
				await user.type(field(W.monthsLeft), months);
				await user.type(field(W.owed), "420000");
				expect(owedNote()).toBe("");
				await save(user);
				await waitFor(() =>
					expect(field(W.monthsLeft)).toHaveAccessibleDescription(
						expect.stringContaining(W.monthsLeftRange),
					),
				);
				expect(owedNote()).toBe("");
				expect(stored()).toBeNull();
			},
		);

		behaviour(
			"an amount that can't be saved: no note, as there's no monthly amount to compare (CR437-1)",
			async () => {
				await visit();
				const user = userEvent.setup();
				await pick(user, "house");
				await user.type(amountIn(), "0");
				await user.click(
					within(sheet()).getByRole("button", { name: W.details }),
				);
				await user.type(field(W.monthsLeft), "12");
				await user.type(field(W.owed), "420000");
				expect(owedNote()).toBe("");
				// Once the amount can be saved, the note shows.
				await user.clear(amountIn());
				await user.type(amountIn(), "2000");
				expect(owedNote()).not.toBe("");
			},
		);

		it("an amount owed above its limit: no note, only the amount owed's error (CR437-1)", async () => {
			await visit();
			const user = userEvent.setup();
			await pick(user, "house");
			await user.type(amountIn(), "2000");
			await user.click(
				within(sheet()).getByRole("button", { name: W.details }),
			);
			await user.type(field(W.monthsLeft), "12");
			await user.type(field(W.owed), "10000000.01");
			expect(owedNote()).toBe("");
			await save(user);
			await waitFor(() =>
				expect(field(W.owed)).toHaveAttribute("aria-invalid", "true"),
			);
			expect(field(W.owed)).toHaveAccessibleDescription(
				expect.stringContaining(W.owedTooLarge),
			);
			expect(owedNote()).toBe("");
			expect(stored()).toBeNull();
		});

		it("a line with a Tax relief answer and a linked item: the question says both, as it opens", async () => {
			savedLines([{ name: "Rumah Bangi", assetId: 4 }]);
			own([property(4, "Teres Bangi")]);
			taxAnswer();
			await visit();
			const user = userEvent.setup();
			await user.click(
				screen.getByRole("button", { name: W.edit("Rumah Bangi") }),
			);
			await user.click(within(sheet()).getByRole("button", { name: W.remove }));
			const question = within(sheet()).getByRole("group", {
				name: W.removeConfirm("Rumah Bangi"),
			});
			expect(question).toHaveAccessibleDescription(
				norm(`${W.removeTax} ${W.removeOwnNamed("Teres Bangi")}`),
			);
			expect(
				[...question.querySelectorAll('[data-note="remove-notes"] p')].map(
					(p) => p.textContent,
				),
			).toEqual([W.removeTax, W.removeOwnNamed("Teres Bangi")]);
			expect(await axe(sheet())).toHaveNoViolations();
			// Before: Tax relief would keep the answer.
			expect(
				keepMatching(loadTax().record, loadCommitments().lines).lines,
			).toHaveLength(1);
			// What it says happens: the line goes, its link with it, and the item stays.
			await user.click(
				within(question).getByRole("button", { name: W.removeYes }),
			);
			await closed();
			expect(stored()?.lines).toEqual([]);
			expect(
				JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null").items,
			).toHaveLength(1);
			// And its Tax relief answer goes: Tax relief keeps only answers about lines still kept,
			// as it reads them (#330), and ids aren't given again (CR437-6).
			expect(
				keepMatching(loadTax().record, loadCommitments().lines).lines ?? [],
			).toEqual([]);
		});

		it.each([
			["property", "house", () => W.removeOwnProperty],
			["vehicle", "car", () => W.removeOwnVehicle],
		] as const)(
			"an unnamed %s linked: named by its kind, and no Tax relief line without an answer",
			async (itemKind, kind, words) => {
				savedLines([{ kind, assetId: 2 }]);
				own([property(2, "", itemKind)]);
				await visit();
				const user = userEvent.setup();
				await user.click(
					screen.getByRole("button", { name: W.edit(W.inSentence[kind]) }),
				);
				await user.click(
					within(sheet()).getByRole("button", { name: W.remove }),
				);
				const question = within(sheet()).getByRole("group");
				expect(question).toHaveAccessibleDescription(words());
			},
		);

		behaviour(
			"a line with neither: the question alone, described by nothing",
			async () => {
				savedLines([{ name: "Rumah Bangi" }]);
				// An answer about another line, and an item linked to nothing, aren't this line's.
				localStorage.setItem(
					taxStorageKey,
					JSON.stringify({
						version: 1,
						years: {},
						lines: [{ line: 2, kind: "house", countsAs: "none" }],
					}),
				);
				own([property(1, "Teres Bangi")]);
				await visit();
				const user = userEvent.setup();
				await user.click(
					screen.getByRole("button", { name: W.edit("Rumah Bangi") }),
				);
				await user.click(
					within(sheet()).getByRole("button", { name: W.remove }),
				);
				const question = within(sheet()).getByRole("group", {
					name: W.removeConfirm("Rumah Bangi"),
				});
				expect(question).not.toHaveAttribute("aria-describedby");
				expect(question.querySelector('[data-note="remove-notes"]')).toBeNull();
			},
		);

		it("an ended line's Remove says the same", async () => {
			savedLines([
				{
					name: "Rumah Bangi",
					monthsLeft: 1,
					enteredIn: "2026-06",
					assetId: 4,
				},
			]);
			own([property(4, "Teres Bangi")]);
			taxAnswer();
			await visit();
			const user = userEvent.setup();
			const row = document.querySelector('[data-note="ended"]')?.closest("li");
			expect(row).not.toBeNull();
			await user.click(
				within(row as HTMLElement).getByRole("button", { name: W.endedRemove }),
			);
			const question = within(row as HTMLElement).getByRole("group", {
				name: W.removeConfirm("Rumah Bangi"),
			});
			expect(question).toHaveAccessibleDescription(
				norm(`${W.removeTax} ${W.removeOwnNamed("Teres Bangi")}`),
			);
		});
	});
}
