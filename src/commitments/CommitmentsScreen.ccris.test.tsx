// Commitments: what lenders can see in CCRIS (#226).

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { read } from "#/design-system/test/text";
import { stubResizableWidth } from "#/design-system/test/width";
import { NAMED_BUREAUS_AND_LENDERS, recordState } from "#/guides/test/names";
import type { Line } from "./index";
import { commitmentsStorageKey } from "./storage";
import {
	add,
	addButton,
	EXAMPLE,
	freshCommitments,
	LOANS,
	list,
	PAYMENTS,
	savedLines,
	savedSalary,
	stored,
	visit,
} from "./test/commitments-screen";

freshCommitments();

vi.mock("#/devtools", () => ({ default: () => null }));

// #226: CCRIS on Commitments. Each loan's tag by its kind with its one line; on phones, the summary
// line under the loans and the guarantor card after the lists; on laptops, "What lenders can see in
// CCRIS" with the guarantor question at its end; and "What is CCRIS?", a sheet
// on phones and inline on laptops. Phones are happy-dom's own width (no `min-width` query matches);
// laptops stub every `min-width` query to match, as the header's tests do.
describe("Commitments: CCRIS (#226)", () => {
	const CARD = "What lenders can see in CCRIS";
	const QUESTION = "Have you guaranteed a loan for someone else?";
	const GUARANTEED =
		"A loan you guarantee shows in your CCRIS report too, though you don't pay it. It isn't counted here.";
	const SHOWS_LINE =
		"Lenders that take part in CCRIS report this kind of loan, with 12 months of repayments.";
	const MAY_NOT_LINE =
		"Plans from banks are reported. Other providers may report to private credit bureaus only.";
	const DEPENDS_LINE =
		"Some cooperative loans show in CCRIS, depending on who funds them. Loans from family don't.";
	const ECCRIS = "https://eccris.bnm.gov.my/eccris/";
	const EXPLAINER = [
		"CCRIS (Central Credit Reference Information System) is Bank Negara Malaysia's record of the loans and credit people have with banks and some other lenders. For each one it keeps the amount, what's left to pay, and whether each of the last 12 monthly repayments was on time.",
		"It's a record, not a blacklist and not a score. It doesn't approve or turn down anyone: each lender makes its own decision.",
		"Lenders look at it when someone applies for a loan or a credit card.",
		"Anyone can see their own report for free on eCCRIS, Bank Negara Malaysia's website.",
		"A wrong entry is corrected by the lender that reported it.",
		"Petawang never sees your report. It only shows which kinds of loan usually appear there.",
	];
	/** Every kind, each once, the other loan from family. */
	const EVERY_KIND: Partial<Line>[] = [
		{ kind: "house", amount: 150_000 },
		{ kind: "car", amount: 70_670, name: "Myvi" },
		{ kind: "personal", amount: 30_000 },
		{ kind: "card", amount: 300_000 },
		{ kind: "bnpl", amount: 12_000 },
		{ kind: "ptptn", amount: 17_813 },
		{ kind: "otherLoan", amount: 20_000, lender: "family" },
		{ kind: "rent", amount: 90_000 },
		{ kind: "insurance", amount: 10_000 },
		{ kind: "otherPayment", amount: 5_000 },
	];
	const tagsIn = (name: string) =>
		within(list(name))
			.queryAllByRole("listitem")
			.map(
				(row) =>
					row.querySelector("[data-ccris-tag] button")?.textContent ?? null,
			);
	const guarantorGroups = () =>
		screen.queryAllByRole("radiogroup", { name: QUESTION });
	const keptGuarantor = () =>
		(
			JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null") as {
				guarantor?: string;
			} | null
		)?.guarantor;
	const follows = (a: Element, b: Element) =>
		Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

	it("tags each loan by its kind alone, with its one line; other monthly payments have none", async () => {
		savedLines(EVERY_KIND);
		const { container } = await visit();
		expect(tagsIn(LOANS)).toEqual([
			"Shows in CCRIS",
			"Shows in CCRIS",
			"Shows in CCRIS",
			"Shows in CCRIS",
			"May not show in CCRIS",
			"Shows in CCRIS",
			"Depends on the lender",
		]);
		expect(tagsIn(PAYMENTS)).toEqual([null, null, null]);
		const user = userEvent.setup();
		const tags = within(list(LOANS)).getAllByRole("button", {
			name: /CCRIS|lender/,
			expanded: false,
		});
		// Each is told apart by its line's name, and opens its one line, then "What is CCRIS?".
		expect(tags[1]).toHaveAccessibleDescription("Myvi");
		expect(tags[6]).toHaveAccessibleDescription("Other loan");
		for (const [i, line] of [
			[0, SHOWS_LINE],
			[4, MAY_NOT_LINE],
			[6, DEPENDS_LINE],
		] as const) {
			await user.click(tags[i]);
			expect(tags[i]).toHaveAttribute("aria-expanded", "true");
			const opened = document.getElementById(
				tags[i].getAttribute("aria-controls") ?? "",
			) as HTMLElement;
			expect(read(opened)).toBe(`${line} What is CCRIS?`);
		}
		await user.click(tags[0]);
		expect(tags[0]).toHaveAttribute("aria-expanded", "false");
		expect(screen.queryByText(SHOWS_LINE)).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("phones: the summary line closes the loans list, with eCCRIS and What is CCRIS?, and no card", async () => {
		savedSalary();
		savedLines(EXAMPLE);
		const { container } = await visit();
		const summary = within(list(LOANS))
			.getByText(/^3 of your 4/)
			.closest("div") as HTMLElement;
		expect(read(summary)).toBe(
			"3 of your 4 loans and credit are the kind lenders see in your CCRIS report, with the last 12 months of repayments. Check it free on eCCRIS. (opens in a new tab) What is CCRIS?",
		);
		expect(summary).toHaveAttribute("data-ccris-kinds", "3");
		expect(summary).toHaveAttribute("data-ccris-loans", "4");
		const eccris = within(summary).getByRole("link", {
			name: "Check it free on eCCRIS. (opens in a new tab)",
		});
		expect(eccris).toHaveAttribute("href", ECCRIS);
		expect(eccris).toHaveAttribute("target", "_blank");
		// After the total, in the loans list; nothing in the other payments' list.
		expect(
			follows(
				list(LOANS).querySelector('[data-figure="loans-total"]') as Element,
				summary,
			),
		).toBe(true);
		expect(within(list(PAYMENTS)).queryByText(/CCRIS/)).toBeNull();
		expect(screen.queryByRole("region", { name: CARD })).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("phones: no summary line with only other monthly payments, and an ended loan isn't counted", async () => {
		savedLines([
			{ kind: "rent", amount: 90_000 },
			{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" },
		]);
		await visit();
		expect(within(list(LOANS)).queryByText(/of your/)).toBeNull();
		// The ended loan keeps its tag: the tag is its kind's.
		expect(tagsIn(LOANS)).toEqual(["Shows in CCRIS"]);
	});

	it("phones: the guarantor question after the lists, kept as yes or no, with its line for yes", async () => {
		savedSalary();
		savedLines(EXAMPLE);
		const { container, unmount } = await visit();
		const [group] = guarantorGroups();
		expect(guarantorGroups()).toHaveLength(1);
		expect(group).toHaveAttribute("id", "commitment-guarantor");
		// Its fixed id only: it's no prefilled link's key.
		for (const radio of within(group).getAllByRole("radio"))
			expect(["loan", "card", "bnpl", "pay", "guarantor"]).not.toContain(
				radio.getAttribute("name"),
			);
		// After both lists, before Add, then DSR and NDI.
		expect(follows(list(PAYMENTS), group)).toBe(true);
		expect(follows(group, addButton())).toBe(true);
		const [yes, no] = within(group).getAllByRole("radio");
		expect(yes).toHaveAccessibleName("Yes");
		expect(no).toHaveAccessibleName("No");
		expect(yes).not.toBeChecked();
		expect(no).not.toBeChecked();
		expect(screen.queryByText(GUARANTEED)).toBeNull();
		expect(keptGuarantor()).toBeUndefined();
		const user = userEvent.setup();
		await user.click(yes);
		expect(screen.getByText(GUARANTEED)).toBeInTheDocument();
		expect(keptGuarantor()).toBe("yes");
		// The lines are kept as they were.
		expect(stored()?.lines).toHaveLength(EXAMPLE.length);
		await user.click(no);
		expect(screen.queryByText(GUARANTEED)).toBeNull();
		expect(keptGuarantor()).toBe("no");
		expect(await axe(container)).toHaveNoViolations();
		// Adding a line keeps the answer; so does coming back.
		await add(user, "Rent", "100");
		expect(keptGuarantor()).toBe("no");
		unmount();
		await visit();
		expect(
			within(guarantorGroups()[0]).getByRole("radio", { name: "No" }),
		).toBeChecked();
	});

	it("phones: What is CCRIS? opens a sheet, focus moves into it, and goes back on Close or Escape", async () => {
		savedLines(EXAMPLE);
		await visit();
		const user = userEvent.setup();
		const open = within(list(LOANS)).getByRole("button", {
			name: "What is CCRIS?",
		});
		await user.click(open);
		const dialog = await screen.findByRole("dialog", {
			name: "What is CCRIS?",
		});
		await waitFor(() =>
			expect(dialog.contains(document.activeElement)).toBe(true),
		);
		expect(within(dialog).getByText(EXPLAINER[0])).toBeInTheDocument();
		expect(
			within(dialog)
				.getAllByRole("listitem")
				.map((item) => item.textContent),
		).toEqual(EXPLAINER.slice(1));
		expect(
			within(dialog).getByRole("link", { name: "Read the full guide" }),
		).toHaveAttribute("href", "/ccris");
		expect(await axe(dialog)).toHaveNoViolations();
		const closes = within(dialog).getAllByRole("button", { name: "Close" });
		await user.click(closes[closes.length - 1]);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(document.activeElement).toBe(open));
		await user.click(open);
		await screen.findByRole("dialog", { name: "What is CCRIS?" });
		await user.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(document.activeElement).toBe(open));
	});

	it("an empty page: What is CCRIS? beside its CCRIS line, and no guarantor question", async () => {
		await visit();
		const line = screen.getByText(/^Not sure what you owe\?/);
		expect(
			within(line.parentElement as HTMLElement).getByRole("button", {
				name: "What is CCRIS?",
			}),
		).toBeInTheDocument();
		expect(guarantorGroups()).toHaveLength(0);
	});

	describe("on a laptop", () => {
		beforeEach(() => {
			stubResizableWidth(true);
		});

		it("the card groups the person's own lines by kind, with the guarantor question at its end", async () => {
			savedSalary();
			savedLines([
				...EVERY_KIND,
				{ kind: "car", amount: 10_000, monthsLeft: 1, enteredIn: "2026-10" },
			]);
			const { container } = await visit();
			const card = screen.getByRole("region", { name: CARD });
			expect(read(card)).toBe(
				[
					CARD,
					"By kind of loan. Petawang doesn't see your report.",
					"What is CCRIS?",
					"Shows in CCRIS, with 12 months of repayments",
					"House loan\u00a0· Car or motorbike loan (Myvi)\u00a0· Personal loan\u00a0· Credit card\u00a0· PTPTN or study loan",
					"May not show",
					"Buy now, pay later",
					MAY_NOT_LINE,
					"Depends on the lender",
					"Other loan",
					DEPENDS_LINE,
					"Not part of CCRIS",
					"Rent\u00a0· Insurance or takaful\u00a0· Other regular payment",
					"Rent, insurance and other payments aren't loans.",
					"Check your own report free on eCCRIS (opens in a new tab)",
					QUESTION,
					"Yes No",
				]
					.join(" ")
					.replace(/\s+/g, " "),
			);
			expect(
				within(card).getByRole("link", {
					name: "Check your own report free on eCCRIS (opens in a new tab)",
				}),
			).toHaveAttribute("href", ECCRIS);
			// The guarantor question is in the card, once; the lists carry no summary line.
			expect(guarantorGroups()).toHaveLength(1);
			expect(card.contains(guarantorGroups()[0])).toBe(true);
			expect(screen.queryByText(/of your \d+ loans/)).toBeNull();
			// Tags stay on each row.
			expect(tagsIn(LOANS)).toContain("May not show in CCRIS");
			const user = userEvent.setup();
			await user.click(within(card).getByRole("radio", { name: "Yes" }));
			expect(within(card).getByText(GUARANTEED)).toBeInTheDocument();
			expect(keptGuarantor()).toBe("yes");
			expect(await axe(container)).toHaveNoViolations();
		});

		it("with no salary, the card still shows", async () => {
			savedLines([{ kind: "bnpl", amount: 12_000 }]);
			await visit();
			const card = screen.getByRole("region", { name: CARD });
			expect(within(card).getByText("Buy now, pay later")).toBeInTheDocument();
			expect(
				screen.queryByRole("region", { name: "Debt service ratio (DSR)" }),
			).toBeNull();
		});

		it("What is CCRIS? opens inline in the card, focus moves to it, and goes back on Close", async () => {
			savedSalary();
			savedLines(EXAMPLE);
			const { container } = await visit();
			const card = screen.getByRole("region", { name: CARD });
			const open = within(card).getByRole("button", { name: "What is CCRIS?" });
			expect(open).toHaveAttribute("aria-expanded", "false");
			const user = userEvent.setup();
			await user.click(open);
			expect(screen.queryByRole("dialog")).toBeNull();
			const inline = within(card).getByRole("region", {
				name: "What is CCRIS?",
			});
			expect(open).toHaveAttribute("aria-expanded", "true");
			expect(open).toHaveAttribute("aria-controls", inline.id);
			await waitFor(() =>
				expect(document.activeElement).toBe(
					within(inline).getByRole("heading", { name: "What is CCRIS?" }),
				),
			);
			expect(
				within(inline)
					.getAllByRole("listitem")
					.map((item) => item.textContent),
			).toEqual(EXPLAINER.slice(1));
			expect(within(inline).getByText(EXPLAINER[0])).toBeInTheDocument();
			expect(
				within(inline).getByRole("link", { name: "Read the full guide" }),
			).toHaveAttribute("href", "/ccris");
			expect(await axe(container)).toHaveNoViolations();
			await user.click(within(inline).getByRole("button", { name: "Close" }));
			expect(
				within(card).queryByRole("region", { name: "What is CCRIS?" }),
			).toBeNull();
			await waitFor(() => expect(document.activeElement).toBe(open));
		});

		it("narrowed to a phone, the answer moves to the guarantor card, as kept", async () => {
			const width = stubResizableWidth(true);
			savedLines(EXAMPLE);
			await visit();
			const user = userEvent.setup();
			await user.click(
				within(guarantorGroups()[0]).getByRole("radio", { name: "No" }),
			);
			width.resize(false);
			expect(screen.queryByRole("region", { name: CARD })).toBeNull();
			expect(guarantorGroups()).toHaveLength(1);
			expect(
				within(guarantorGroups()[0]).getByRole("radio", { name: "No" }),
			).toBeChecked();
			expect(within(list(LOANS)).getByText(/^3 of your 4/)).toBeInTheDocument();
		});

		it("crossing the width keeps the focus on the guarantor answer as the question moves (QA418-4)", async () => {
			const width = stubResizableWidth(true);
			savedLines(EXAMPLE);
			await visit();
			const no = () =>
				within(guarantorGroups()[0]).getByRole("radio", { name: "No" });
			act(() => no().focus());
			width.resize(false);
			expect(screen.queryByRole("region", { name: CARD })).toBeNull();
			expect(no()).toHaveFocus();
			width.resize(true);
			expect(
				within(screen.getByRole("region", { name: CARD })).getByRole("radio", {
					name: "No",
				}),
			).toHaveFocus();
		});

		it("crossing the width with a tag's explainer open starts the other one closed, with focus on its button (CR226-4)", async () => {
			const width = stubResizableWidth(true);
			savedLines(EXAMPLE);
			await visit();
			const user = userEvent.setup();
			const [tag] = within(list(LOANS)).getAllByRole("button", {
				name: "Shows in CCRIS",
			});
			await user.click(tag);
			const row = tag.closest("[data-ccris-tag]") as HTMLElement;
			await user.click(
				within(row).getByRole("button", { name: "What is CCRIS?" }),
			);
			const heading = within(row).getByRole("heading", {
				name: "What is CCRIS?",
			});
			await waitFor(() => expect(document.activeElement).toBe(heading));
			width.resize(false);
			// Phones: the sheet isn't open by itself; focus is on the tag's own button, not <body>.
			expect(screen.queryByRole("dialog")).toBeNull();
			const phoneButton = within(row).getByRole("button", {
				name: "What is CCRIS?",
			});
			await waitFor(() => expect(document.activeElement).toBe(phoneButton));
			width.resize(true);
			// And back: the inline panel doesn't come back by itself.
			expect(
				within(row).queryByRole("region", { name: "What is CCRIS?" }),
			).toBeNull();
			expect(
				within(row).getByRole("button", { name: "What is CCRIS?" }),
			).toHaveAttribute("aria-expanded", "false");
		});

		it("crossing to a phone with the card's explainer open puts focus on the summary's button (CR226-4)", async () => {
			const width = stubResizableWidth(true);
			savedLines(EXAMPLE);
			await visit();
			const user = userEvent.setup();
			const card = screen.getByRole("region", { name: CARD });
			await user.click(
				within(card).getByRole("button", { name: "What is CCRIS?" }),
			);
			await waitFor(() =>
				expect(document.activeElement).toHaveAccessibleName("What is CCRIS?"),
			);
			width.resize(false);
			const summary = document.getElementById(
				"commitment-ccris-summary",
			) as HTMLElement;
			await waitFor(() =>
				expect(document.activeElement).toBe(
					within(summary).getByRole("button", { name: "What is CCRIS?" }),
				),
			);
			expect(screen.queryByRole("dialog")).toBeNull();
		});
	});

	it('phones: one loan has a sentence of its own, not "1 of your 1 loans" (PM226-1, draft)', async () => {
		savedLines([{ name: "Myvi" }]);
		const { unmount } = await visit();
		expect(
			within(list(LOANS)).getByText(
				"Your 1 loan or credit line is the kind lenders see in your CCRIS report, with the last 12 months of repayments.",
				{ exact: false },
			),
		).toBeInTheDocument();
		unmount();
		localStorage.clear();
		savedLines([{ kind: "bnpl", amount: 12_000, paymentsLeft: 4 }]);
		await visit();
		expect(
			within(list(LOANS)).getByText(
				"Your 1 loan or credit line isn't a kind that always shows in your CCRIS report.",
				{ exact: false },
			),
		).toBeInTheDocument();
		expect(within(list(LOANS)).queryByText(/of your 1/)).toBeNull();
	});

	it("nothing on the page implies the state of the person's record, asks for a report, or names a bureau or a lender", async () => {
		savedSalary();
		savedLines([...EVERY_KIND]);
		const user = userEvent.setup();
		const texts: string[] = [];
		for (const wide of [false, true]) {
			vi.unstubAllGlobals();
			if (wide) stubResizableWidth(true);
			const { container, unmount } = await visit();
			for (const tag of within(list(LOANS)).getAllByRole("button", {
				expanded: false,
				name: /CCRIS|lender/,
			}))
				await user.click(tag);
			await user.click(screen.getAllByRole("radio", { name: "Yes" })[0]);
			// Read with a space between parts, so no phrase hides across two elements.
			texts.push(read(container));
			if (wide) {
				const card = screen.getByRole("region", { name: CARD });
				await user.click(
					within(card).getByRole("button", { name: "What is CCRIS?" }),
				);
				texts.push(read(container));
			} else {
				await user.click(
					within(list(LOANS))
						.getAllByRole("button", { name: "What is CCRIS?" })
						.at(-1) as HTMLElement,
				);
				texts.push(read(await screen.findByRole("dialog")));
				// No field, button or link asks for a file, with the sheet open too.
				expect(document.querySelector('input[type="file"]')).toBeNull();
				await user.keyboard("{Escape}");
			}
			// No field, button or link asks for a file: no file input anywhere, while the page is
			// still there to look in.
			expect(container.querySelectorAll("input")).not.toHaveLength(0);
			expect(document.querySelector('input[type="file"]')).toBeNull();
			unmount();
		}
		for (const text of texts) {
			expect(text).toContain("CCRIS");
			expect(recordState(text)).toEqual([]);
			expect(text).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
		}
	});

	it("the record-state check catches what it's for, and lets the copy's facts about kinds through", () => {
		for (const said of [
			"Your CCRIS report shows 2 late payments.",
			"Your record is clean.",
			"You have a clean CCRIS.",
			"You're blacklisted.",
			"Upload your report",
			"Paste your CCRIS report here",
			"Laporan CCRIS anda menunjukkan tunggakan.",
			"Rekod anda bersih.",
			"Muat naik laporan anda",
			// The ones the first version let through (CR226-3).
			"Your CCRIS report will show these loans.",
			"Your report doesn't show any arrears.",
			"Your report includes 3 late payments.",
			"Your report lists every loan you have.",
			"You have no late payments.",
			"You don't have any arrears.",
			"Your credit score is good.",
			"Check your credit score.",
			"Laporan CCRIS anda tidak ada tunggakan.",
			"Anda tiada tunggakan.",
			"Skor kredit anda baik.",
		])
			expect(recordState(said)).not.toEqual([]);
		for (const fact of [
			GUARANTEED,
			"Lenders usually work this out from the loans in your CCRIS report.",
			"3 of your 4 loans and credit are the kind lenders see in your CCRIS report, with the last 12 months of repayments.",
			"It's a record, not a blacklist and not a score.",
			"Not sure what you owe? Your CCRIS report from Bank Negara Malaysia lists the loans banks have on record. It's free on eCCRIS.",
			"A loan you guarantee shows in your CCRIS report too, even if you don't pay it.",
			"Pinjaman yang anda jamin juga tersenarai dalam laporan CCRIS anda, walaupun anda tidak membayarnya.",
		])
			expect(recordState(fact)).toEqual([]);
	});
});
