// Commitments: keeping the list current as months pass (#223): loans that end, lines to check again,
// and Remove all.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm } from "#/design-system/test/text";
import { commitmentsStorageKey } from "./storage";
import {
	add,
	addButton,
	figureOf,
	freshCommitments,
	LOANS,
	list,
	PAYMENTS,
	rows,
	savedLines,
	savedSalary,
	sheet,
	stored,
	total,
	visit,
} from "./test/commitments-screen";

freshCommitments();

vi.mock("#/devtools", () => ({ default: () => null }));

// #223: lines with an end count down by the calendar and stop counting after their last month,
// with nothing removed without the person; reminders on lines with no end and old statements;
// Remove all; and storage that refused the last save said so. "Now" is 10 December 2026.
describe("Commitments: keeping the list current (#223)", () => {
	const edit = (name: string) => screen.getByRole("button", { name });
	const figures = (name: string) =>
		[...list(name).querySelectorAll('[data-figure="monthly"]')].map((f) => [
			f.getAttribute("data-sen"),
			f.getAttribute("data-counted"),
		]);

	it("a loan with months left shows its last month, counted down from the month entered", async () => {
		savedLines([
			// 3 months left in November: November, December, January.
			{ name: "Myvi", monthsLeft: 3, enteredIn: "2026-11" },
			// 1 month left this month: this one is its last.
			{ kind: "ptptn", amount: 17_813, monthsLeft: 1, enteredIn: "2026-12" },
		]);
		await visit();
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan · Ends January 2027 RM 706.70",
			"PTPTN or study loan Ends December 2026 RM 178.13",
		]);
		expect(total(LOANS)).toBe("RM 884.83");
		expect(figures(LOANS)).toEqual([
			["70670", "true"],
			["17813", "true"],
		]);
	});

	it("an ended loan says when it was scheduled to end, isn't counted anywhere, and is still kept", async () => {
		savedSalary();
		savedLines([
			// 2 months left in October: its last month was November.
			{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" },
			{ kind: "rent", amount: 90_000, enteredIn: "2026-12" },
		]);
		const before = localStorage.getItem(commitmentsStorageKey);
		const { container } = await visit();
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan Scheduled to end in November 2026 Not counted in the totals since then. Remove Still paying RM 706.70",
		]);
		expect(figures(LOANS)).toEqual([["70670", "false"]]);
		expect(total(LOANS)).toBe("RM 0.00");
		// Not in the hero either: RM 4,283.20 less the rent alone.
		expect(norm(figureOf("take-home")?.textContent ?? "")).toBe(
			"From RM 4,283.20 take-home, after RM 900.00 of commitments",
		);
		// No loans and credit still counting: no DSR to show.
		expect(
			screen.getByText("Add a loan or card to see your DSR."),
		).toBeInTheDocument();
		// Each action is told apart by the line's name alone: the name as shown, never the edit
		// button's own label, "Edit Myvi", which a browser would read in its place (QA223-3).
		for (const name of ["Remove", "Still paying"]) {
			const action = screen.getByRole("button", { name });
			expect(action).toHaveAccessibleDescription("Myvi");
			const by = document.getElementById(
				action.getAttribute("aria-describedby") ?? "",
			);
			expect(by?.tagName).toBe("SPAN");
			expect(by).not.toHaveAttribute("aria-label");
			expect(by?.textContent).toBe("Myvi");
		}
		// Nothing is removed or rewritten for the person.
		expect(localStorage.getItem(commitmentsStorageKey)).toBe(before);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("turns over the year: a loan whose last month was December has ended in January", async () => {
		vi.setSystemTime(new Date("2027-01-01T00:30:00"));
		savedLines([{ name: "Myvi", monthsLeft: 1, enteredIn: "2026-12" }]);
		await visit();
		expect(rows(LOANS)[0]).toMatch(
			/^Myvi Car or motorbike loan Scheduled to end in December 2026 /,
		);
	});

	it("Still paying opens the form with the details open and months left to give again; saved, the line counts", async () => {
		savedLines([
			{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10", owed: 1_000_000 },
		]);
		await visit();
		const user = userEvent.setup();
		const stillPaying = edit("Still paying");
		await user.click(stillPaying);
		const form = sheet();
		expect(
			within(form).getByRole("heading", { name: "Edit car or motorbike loan" }),
		).toBeInTheDocument();
		expect(
			within(form).getByRole("button", { name: "Add loan details (optional)" }),
		).toHaveAttribute("aria-expanded", "true");
		const left = within(form).getByRole("textbox", { name: "Months left" });
		expect(left).toHaveValue("");
		// Focus starts at what's asked again (QA223-4).
		await waitFor(() => expect(left).toHaveFocus());
		// Its other details are as saved.
		expect(
			norm(
				(
					within(form).getByRole("textbox", {
						name: "Amount still owed (optional)",
					}) as HTMLInputElement
				).value,
			),
		).toBe("RM 10,000.00");
		// Cancel changes nothing, and focus goes back to Still paying.
		await user.click(within(form).getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(edit("Still paying")).toHaveFocus());
		expect(stored()?.lines[0]).toMatchObject({
			monthsLeft: 2,
			enteredIn: "2026-10",
		});
		await user.click(edit("Still paying"));
		await user.type(
			within(sheet()).getByRole("textbox", { name: "Months left" }),
			"12",
		);
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan · Ends November 2027 RM 706.70",
		]);
		expect(total(LOANS)).toBe("RM 706.70");
		expect(stored()?.lines[0]).toMatchObject({
			monthsLeft: 12,
			enteredIn: "2026-12",
			owed: 1_000_000,
		});
		// Still paying is gone with the ended note: focus goes to the line's own button.
		await waitFor(() => expect(edit("Edit Myvi")).toHaveFocus());
	});

	it("Still paying, saved with no months left, counts the line again with no end", async () => {
		savedLines([{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" }]);
		await visit();
		const user = userEvent.setup();
		await user.click(edit("Still paying"));
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual(["Myvi Car or motorbike loan RM 706.70"]);
		expect(stored()?.lines[0].monthsLeft).toBeUndefined();
	});

	it("an ended line's own button opens it as Still paying does, so a plain Save never brings it back unseen", async () => {
		// No other details: before CR223-3, its form opened with the details closed.
		savedLines([{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" }]);
		const before = localStorage.getItem(commitmentsStorageKey);
		await visit();
		const user = userEvent.setup();
		await user.click(edit("Edit Myvi"));
		const form = sheet();
		expect(
			within(form).getByRole("button", { name: "Add loan details (optional)" }),
		).toHaveAttribute("aria-expanded", "true");
		const left = within(form).getByRole("textbox", { name: "Months left" });
		expect(left).toHaveValue("");
		await waitFor(() => expect(left).toHaveFocus());
		// Cancel changes nothing; focus goes back to the line's button.
		await user.click(within(form).getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(edit("Edit Myvi")).toHaveFocus());
		expect(localStorage.getItem(commitmentsStorageKey)).toBe(before);
		// Renamed, with months left given again in view: it counts down again.
		await user.click(edit("Edit Myvi"));
		const name = within(sheet()).getByRole("textbox", {
			name: "Name (optional)",
		});
		await user.clear(name);
		await user.type(name, "Axia");
		await user.type(
			within(sheet()).getByRole("textbox", { name: "Months left" }),
			"4",
		);
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual([
			"Axia Car or motorbike loan · Ends March 2027 RM 706.70",
		]);
		expect(stored()?.lines[0]).toMatchObject({
			name: "Axia",
			monthsLeft: 4,
			enteredIn: "2026-12",
		});
		// A line still counting opens as before, at the amount.
		await user.click(edit("Edit Axia"));
		await waitFor(() =>
			expect(
				within(sheet()).getByRole("textbox", { name: "Monthly instalment" }),
			).toHaveFocus(),
		);
	});

	it("a page left open into a new month dates an edit to the month it counted to, so the end stays (CR223-2)", async () => {
		savedLines([{ name: "Myvi", monthsLeft: 3, enteredIn: "2026-11" }]);
		await visit();
		// The page counted to December; the clock passes into January before the edit.
		vi.setSystemTime(new Date("2027-01-02T09:00:00"));
		const user = userEvent.setup();
		await user.click(edit("Edit Myvi"));
		expect(
			within(sheet()).getByRole("textbox", { name: "Months left" }),
		).toHaveValue("2");
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(stored()?.lines[0]).toMatchObject({
			monthsLeft: 2,
			enteredIn: "2026-12",
		});
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan · Ends January 2027 RM 706.70",
		]);
	});

	it("a page left open into a new month dates a new line to the month it's added in (RE223-1)", async () => {
		await visit();
		// The page counted to December; the clock passes into January before the add.
		vi.setSystemTime(new Date("2027-01-02T09:00:00"));
		const user = userEvent.setup();
		await add(user, "Car or motorbike loan", "706.70", "Myvi");
		expect(stored()?.lines[0]).toMatchObject({
			name: "Myvi",
			enteredIn: "2027-01",
		});
	});

	it("Remove on an ended line asks first: Keep keeps it, Remove removes it and focus goes to Add", async () => {
		savedLines([
			{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" },
			{ kind: "rent", amount: 90_000, enteredIn: "2026-12" },
		]);
		const { container } = await visit();
		const user = userEvent.setup();
		await user.click(edit("Remove"));
		const question = screen.getByRole("group", { name: "Remove Myvi?" });
		const keep = within(question).getByRole("button", { name: "Keep" });
		await waitFor(() => expect(keep).toHaveFocus());
		expect(await axe(container)).toHaveNoViolations();
		await user.click(keep);
		await waitFor(() => expect(edit("Remove")).toHaveFocus());
		expect(stored()?.lines).toHaveLength(2);
		await user.click(edit("Remove"));
		await user.click(
			within(screen.getByRole("group", { name: "Remove Myvi?" })).getByRole(
				"button",
				{ name: "Remove" },
			),
		);
		expect(rows(LOANS)).toEqual([]);
		expect(stored()?.lines.map(({ kind }) => kind)).toEqual(["rent"]);
		await waitFor(() => expect(addButton()).toHaveFocus());
	});

	it("editing a line still counting down starts from what's left now, so its last month stays", async () => {
		savedLines([{ name: "Myvi", monthsLeft: 3, enteredIn: "2026-11" }]);
		await visit();
		const user = userEvent.setup();
		await user.click(edit("Edit Myvi"));
		expect(
			within(sheet()).getByRole("textbox", { name: "Months left" }),
		).toHaveValue("2");
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan · Ends January 2027 RM 706.70",
		]);
		expect(stored()?.lines[0]).toMatchObject({
			monthsLeft: 2,
			enteredIn: "2026-12",
		});
	});

	it("BNPL counts its payments down, every two weeks at 26 a year, and ends after its last", async () => {
		savedLines([
			// 6 every two weeks from November: 2 made by December.
			{
				kind: "bnpl",
				amount: 12_000,
				paymentsLeft: 6,
				often: "fortnightly",
				enteredIn: "2026-11",
			},
			// 1 a month from November: its last was November.
			{ kind: "bnpl", amount: 5_000, paymentsLeft: 1, enteredIn: "2026-11" },
		]);
		await visit();
		const user = userEvent.setup();
		// 4 payments left this month, paid in 2 months: RM 480.00 over 2, not the average's
		// RM 260.00 (#446).
		expect(rows(LOANS)).toEqual([
			"Buy now, pay later 4 payments left RM 240.00",
			"Buy now, pay later Scheduled to end in November 2026 Not counted in the totals since then. Remove Still paying RM 50.00",
		]);
		expect(total(LOANS)).toBe("RM 240.00");
		// Still paying asks for payments left again: required for a plan.
		await user.click(edit("Still paying"));
		const left = within(sheet()).getByRole("textbox", {
			name: "Payments left",
		});
		expect(left).toHaveValue("");
		await waitFor(() => expect(left).toHaveFocus());
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		expect(left).toHaveFocus();
		expect(left).toHaveAttribute("aria-invalid", "true");
		await user.type(left, "2");
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)[1]).toBe("Buy now, pay later 2 payments left RM 50.00");
		expect(total(LOANS)).toBe("RM 290.00");
	});

	it("a line with no end asks whether it's still the same from 6 months after it was entered", async () => {
		savedLines([
			{ kind: "rent", amount: 90_000, name: "Room", enteredIn: "2026-06" },
			{ kind: "insurance", amount: 10_000, enteredIn: "2026-07" },
			{ name: "Myvi", enteredIn: "2025-12" },
		]);
		await visit();
		expect(rows(PAYMENTS)).toEqual([
			"Room Rent Entered in June 2026. Still the same? RM 900.00",
			"Insurance or takaful RM 100.00",
		]);
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan Entered in December 2025. Still the same? RM 706.70",
		]);
		// A reminder changes nothing that's counted.
		expect(total(PAYMENTS)).toBe("RM 1,000.00");
		// Saved again, as it is, it's entered this month, and the note goes.
		const user = userEvent.setup();
		await user.click(edit("Edit Room"));
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(PAYMENTS)[0]).toBe("Room Rent RM 900.00");
		expect(stored()?.lines[0].enteredIn).toBe("2026-12");
	});

	it("a card always shows its statement month, with a note once it's 2 months old", async () => {
		savedLines([
			{
				kind: "card",
				amount: 300_000,
				statement: "2026-11",
				enteredIn: "2026-01",
			},
			{ kind: "card", amount: 200_000, statement: "2026-10", name: "Visa" },
		]);
		await visit();
		expect(rows(LOANS)).toEqual([
			"Credit card Minimum: 5% of RM 3,000.00 · Statement, November 2026 RM 150.00",
			"Visa Credit card · Minimum: 5% of RM 2,000.00 · Statement, October 2026 Statement from October 2026. A newer one may show a different amount. RM 100.00",
		]);
	});

	it("Remove all, from 2 lines, asks with the count: Keep keeps them, Remove clears the list", async () => {
		savedSalary({ zakat: true });
		savedLines([{ name: "Myvi" }]);
		const { unmount } = await visit();
		// One line: its own Remove is enough.
		expect(
			screen.queryByRole("button", { name: "Remove all commitments" }),
		).toBeNull();
		unmount();
		savedLines([
			{ name: "Myvi" },
			{ kind: "rent", amount: 90_000 },
			{ name: "Old", monthsLeft: 1, enteredIn: "2026-01" },
		]);
		const { container } = await visit();
		const user = userEvent.setup();
		const removeAll = edit("Remove all commitments");
		// After the lists and Add, before the note on saving.
		expect(
			addButton().compareDocumentPosition(removeAll) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		expect(
			removeAll.compareDocumentPosition(
				screen.getByText("Saved on this device."),
			) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		await user.click(removeAll);
		const question = screen.getByRole("group", {
			name: "Remove all 3 commitments? This can't be undone.",
		});
		const keep = within(question).getByRole("button", { name: "Keep" });
		await waitFor(() => expect(keep).toHaveFocus());
		expect(await axe(container)).toHaveNoViolations();
		await user.click(keep);
		await waitFor(() => expect(edit("Remove all commitments")).toHaveFocus());
		expect(stored()?.lines).toHaveLength(3);
		await user.click(edit("Remove all commitments"));
		await user.click(
			within(screen.getByRole("group", { name: /^Remove all 3/ })).getByRole(
				"button",
				{ name: "Remove" },
			),
		);
		// The largest id given stays, so none is given again (QA330-1).
		expect(stored()).toEqual({ lines: [], lastId: 3 });
		expect(rows(LOANS)).toEqual([]);
		// Salary's zakat isn't a commitment saved here: it stays, from Salary.
		expect(rows(PAYMENTS)).toEqual([
			expect.stringMatching(/^Zakat Income \(pendapatan\) .*RM 86\.25$/),
		]);
		expect(
			screen.queryByRole("button", { name: "Remove all commitments" }),
		).toBeNull();
		await waitFor(() => expect(addButton()).toHaveFocus());
	});

	it("Remove all with storage blocked empties this tab's list", async () => {
		const blocked = () => {
			throw new Error("blocked");
		};
		vi.stubGlobal("localStorage", {
			getItem: blocked,
			setItem: blocked,
			removeItem: blocked,
			clear: () => {},
		});
		const { unmount } = await visit();
		const user = userEvent.setup();
		await add(user, "Rent", "900");
		await add(user, "Rent", "100");
		await user.click(edit("Remove all commitments"));
		await user.click(
			within(screen.getByRole("group", { name: /^Remove all 2/ })).getByRole(
				"button",
				{ name: "Remove" },
			),
		);
		unmount();
		await visit();
		expect(screen.getByText(/^Nothing added yet/)).toBeInTheDocument();
	});

	it("storage full: the list holds for the tab, and the page says it isn't kept, then and on the way back (CR218-2)", async () => {
		savedLines([{ kind: "rent", amount: 90_000 }]);
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: (key: string, value: string) => {
				if (key === commitmentsStorageKey)
					throw new DOMException("Full", "QuotaExceededError");
				real.setItem(key, value);
			},
			removeItem: (key: string) => real.removeItem(key),
			clear: () => real.clear(),
		});
		const { unmount } = await visit();
		expect(screen.getByText("Saved on this device.")).toBeInTheDocument();
		await add(userEvent.setup(), "Rent", "100");
		const note =
			"This browser isn't saving details, so your commitments last only while this tab is open. Changing the language reloads the page, so they'd be lost.";
		expect(screen.getByText(note)).toBeInTheDocument();
		unmount();
		// Back in the same tab, as from Salary: this tab's copy, and still said so.
		await visit();
		expect(rows(PAYMENTS)).toHaveLength(2);
		expect(screen.getByText(note)).toBeInTheDocument();
		expect(screen.queryByText("Saved on this device.")).toBeNull();
	});

	it("Clear saved details on Salary clears the list, ended lines too", async () => {
		savedSalary();
		savedLines([
			{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" },
			{ kind: "rent", amount: 90_000 },
		]);
		const { router } = await visit("/salary");
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("button", { name: "Clear saved details" }),
		);
		await user.click(
			within(
				screen.getByRole("group", { name: /^This clears everything/ }),
			).getByRole("button", { name: "Clear saved details" }),
		);
		expect(localStorage.getItem(commitmentsStorageKey)).toBeNull();
		await act(() => router.navigate({ to: "/commitments" }));
		await screen.findByRole("heading", { level: 1, name: "Your commitments" });
		expect(screen.getByText(/^Nothing added yet/)).toBeInTheDocument();
	});
});
