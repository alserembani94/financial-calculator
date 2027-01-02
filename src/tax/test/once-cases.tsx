// Tests only (#656): zakat paid once on Tax relief, in one language: its choice and form, how it
// counts by who pays it, its row on the Zakat card, and the page without a salary.
// TaxReliefScreen.once.test.tsx runs it in English and TaxReliefScreen.once.ms.test.tsx in Malay, each
// with its words typed from docs/research/zakat-copy.md. Every figure is worked by hand.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { read } from "#/design-system/test/text";
import { clear } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { visit as openPage } from "#/site/test/visit";
import { on2026Rules } from "#/tax/test/rules-year";
import { clearTax, taxStorageKey } from "../storage";
import {
	type AnswersWords,
	description,
	kept,
	savedSalary,
	savedTax,
	sen,
} from "./answers-cases";

/** The words a language's run expects, typed from the copy. */
export interface OnceWords
	extends Pick<
		AnswersWords,
		| "path"
		| "add"
		| "save"
		| "saveChanges"
		| "amount"
		| "errorKind"
		| "errorEmpty"
		| "zakat"
		| "zakatQuestion"
		| "zakatPayroll"
		| "englishIn"
	> {
	tile: string;
	hint: string;
	regular: string;
	which: string;
	kinds: string[];
	asnbHint: string;
	kwsp: string;
	tabungHaji: string;
	cardRow: string;
	otherHint: string;
}

export function onceCases(W: OnceWords) {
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
		localStorage.clear();
	});

	const visit = () => openPage(W.path);
	/** The Zakat card, when it shows. */
	const zakatCard = () =>
		screen
			.queryByRole("heading", { level: 3, name: W.zakat })
			?.closest("section") ?? null;
	const sheet = () => screen.getByRole("dialog");

	describe(`${W.path}: zakat paid once (#656)`, () => {
		it("its words: the choice, the kinds, the notes, and its row on the card", async () => {
			savedSalary();
			const { container } = await visit();
			const user = userEvent.setup();
			await user.click(screen.getByRole("button", { name: W.add }));
			const tile = within(sheet()).getByRole("button", { name: W.tile });
			expect(description(tile)).toBe(W.hint);
			await user.click(tile);
			expect(
				within(sheet()).getByRole("heading", { name: W.tile }),
			).toBeInTheDocument();
			for (const note of [W.regular, W.kwsp, W.tabungHaji])
				expect(read(sheet())).toContain(note);
			const kinds = within(sheet()).getByRole("radiogroup", { name: W.which });
			expect(
				within(kinds)
					.getAllByRole("radio")
					.map((radio) => read(radio.closest("label"))),
			).toEqual(W.kinds);
			const amount = () =>
				within(sheet()).getByRole("textbox", { name: W.amount(2026) });
			const save = () =>
				user.click(within(sheet()).getByRole("button", { name: W.save }));
			await save();
			expect(read(sheet())).toContain(W.errorKind);
			expect(read(sheet())).toContain(W.errorEmpty);
			expect(await axe(sheet())).toHaveNoViolations();
			if (W.englishIn) expect(W.englishIn(read(sheet()))).toEqual([]);
			const pick = (name: string) =>
				user.click(within(sheet()).getByRole("radio", { name }));
			const asked = () =>
				within(sheet()).queryByRole("radiogroup", { name: W.zakatQuestion });
			await pick(W.kinds[0]);
			expect(asked()).toBeNull();
			await pick(W.kinds[8]);
			expect(asked()).toBeNull();
			expect(read(sheet())).toContain(W.asnbHint);
			await pick(W.kinds[6]);
			expect(read(sheet())).not.toContain(W.asnbHint);
			expect(asked()).not.toBeNull();
			await pick(W.kinds[9]);
			expect(read(sheet())).toContain(W.otherHint);
			await pick(W.kinds[6]);
			await pick(W.zakatPayroll);
			await user.type(amount(), "600");
			await save();
			expect(read(zakatCard()?.querySelector("li") ?? null)).toBe(W.cardRow);
			expect(await axe(container)).toHaveNoViolations();
			if (W.englishIn) expect(W.englishIn(read(container))).toEqual([]);
		});

		behaviour(
			"added with nothing in Commitments, it counts by how it's paid, and an edit changes it",
			async () => {
				savedSalary();
				await visit();
				const user = userEvent.setup();
				await user.click(screen.getByRole("button", { name: W.add }));
				await user.click(within(sheet()).getByRole("button", { name: W.tile }));
				const pick = (name: string) =>
					user.click(within(sheet()).getByRole("radio", { name }));
				const save = (name: string) =>
					user.click(within(sheet()).getByRole("button", { name }));
				await save(W.save);
				expect(within(sheet()).getAllByRole("radio")[0]).toHaveFocus();
				await pick(W.kinds[6]);
				// Most is paid by the person, so that's already chosen: RM2,490 − RM1,851.50.
				await user.type(
					within(sheet()).getByRole("textbox", { name: W.amount(2026) }),
					"600",
				);
				await user.type(
					within(sheet()).getByRole("textbox", { name: /^Name/ }),
					"From Account 2",
				);
				await save(W.save);
				expect(sen("refund")).toBe("63850");
				const entry = {
					id: 1,
					relief: "zakat",
					amount: 60_000,
					name: "From Account 2",
					zakatKind: "epfWithdrawal",
				};
				expect(kept().years[2026].entries).toEqual([
					{ ...entry, zakatPaid: "self" },
				]);
				// Edited: the notes for adding are gone. RM50 a month through the employer: PCB
				// (RM207.50 − RM50) × 12; tax RM2,451.50 − RM600.
				await user.click(
					screen.getByRole("button", { name: "Edit From Account 2" }),
				);
				for (const note of [W.regular, W.kwsp, W.tabungHaji])
					expect(read(sheet())).not.toContain(note);
				await pick(W.zakatPayroll);
				await save(W.saveChanges);
				expect(sen("zakat-payroll")).toBe("60000");
				expect(sen("pcb-year")).toBe("189000");
				expect(sen("refund")).toBe("3850");
				expect(kept().years[2026].entries).toEqual([
					{ ...entry, zakatPaid: "payroll" },
				]);
			},
		);

		behaviour(
			"zakat paid once without a salary is listed, with no card, and is removed where it was added",
			async () => {
				savedTax({
					2026: {
						entries: [
							{
								id: 1,
								relief: "zakat",
								amount: 1_400,
								name: "Ramadan",
								zakatKind: "fitrah",
							},
						],
					},
				});
				await visit();
				expect(zakatCard()).toBeNull();
				// Its hints are about these, so they're listed without the card too.
				expect(
					document
						.querySelector('[data-source="asnb"] a')
						?.getAttribute("href"),
				).toMatch(/^https:\/\/www\.asnb\.com\.my\//);
				expect(read(document.getElementById("relief-entry-1"))).toBe(
					"Ramadan Fitrah Zakat paid once RM 14.00",
				);
				const user = userEvent.setup();
				await user.click(screen.getByRole("button", { name: "Edit Ramadan" }));
				await user.click(
					screen.getByRole("button", { name: "Remove this entry" }),
				);
				expect(read(sheet())).toContain("Remove Ramadan?");
				await user.click(screen.getByRole("button", { name: "Remove" }));
				expect(document.getElementById("relief-entry-1")).toBeNull();
				expect(screen.getByRole("button", { name: W.add })).toHaveFocus();
			},
		);

		behaviour(
			"the card doesn't say how fitrah and ASNB's are paid, as only the person can",
			async () => {
				savedSalary();
				const zakat = (id: number, zakatKind: string) => ({
					id,
					relief: "zakat",
					amount: 1_400,
					name: "",
					zakatKind,
				});
				savedTax({ 2026: { entries: [zakat(1, "fitrah"), zakat(2, "asnb")] } });
				await visit();
				expect(
					within(zakatCard() as HTMLElement)
						.getAllByRole("listitem")
						.map(read),
				).toEqual([
					'Fitrah Added under "Paid in 2026" RM 14.00',
					'ASNB Class B zakat Added under "Paid in 2026" RM 14.00',
				]);
			},
		);

		behaviour(
			"zakat paid once, saved with no answer, asks how it's paid before it saves; its form closes when another tab removes it",
			async () => {
				savedSalary();
				const arrears = {
					id: 1,
					relief: "zakat",
					amount: 12_000,
					name: "",
					zakatKind: "arrears",
				};
				savedTax({ 2026: { entries: [arrears] } });
				await visit();
				expect(read(zakatCard())).toContain(
					"RM 120.00, not counted until you choose how it's paid",
				);
				const user = userEvent.setup();
				const edit = () =>
					user.click(
						screen.getByRole("button", { name: "Edit Arrears (qadha)" }),
					);
				const save = () =>
					user.click(
						within(sheet()).getByRole("button", { name: W.saveChanges }),
					);
				await edit();
				await save();
				expect(read(sheet())).toContain("Please choose how it's paid");
				const payroll = within(sheet()).getByRole("radio", {
					name: W.zakatPayroll,
				});
				expect(payroll).toHaveFocus();
				await user.click(payroll);
				await save();
				expect(sen("zakat-payroll")).toBe("12000");
				expect(read(zakatCard())).toContain("If you declared this late");
				await edit();
				savedTax({ 2026: { entries: [] } });
				act(() => {
					window.dispatchEvent(
						new StorageEvent("storage", { key: taxStorageKey }),
					);
				});
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(zakatCard()).toBeNull();
			},
		);

		behaviour(
			"Back from zakat paid once goes to its choice in the list",
			async () => {
				await visit();
				const user = userEvent.setup();
				await user.click(screen.getByRole("button", { name: W.add }));
				const tile = () =>
					within(sheet()).getByRole("button", { name: W.tile });
				await user.click(tile());
				await user.click(
					within(sheet()).getByRole("button", { name: "Back to the reliefs" }),
				);
				expect(tile()).toHaveFocus();
			},
		);
	});
}
