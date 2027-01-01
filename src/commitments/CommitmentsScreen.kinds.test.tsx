// Commitments: what a card, buy now pay later, insurance and other payments ask for (#221).

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm } from "#/design-system/test/text";
import {
	add,
	freshCommitments,
	LOANS,
	list,
	PAYMENTS,
	pick,
	rows,
	savedLines,
	sheet,
	stored,
	total,
	visit,
} from "./test/commitments-screen";

freshCommitments();

vi.mock("#/devtools", () => ({ default: () => null }));

describe("Commitments: card, BNPL, insurance and other payments (#221)", () => {
	const amountIn = (form: HTMLElement) =>
		within(form).getAllByRole("textbox")[0];
	const save = (user: ReturnType<typeof userEvent.setup>, form: HTMLElement) =>
		user.click(within(form).getByRole("button", { name: /^Save/ }));
	const closed = () =>
		waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	const trigger = (form: HTMLElement, label: RegExp) =>
		within(form).getByRole("button", { name: label });
	async function choose(
		user: ReturnType<typeof userEvent.setup>,
		form: HTMLElement,
		label: RegExp,
		option: string,
	) {
		await user.click(trigger(form, label));
		await user.click(screen.getByRole("option", { name: option }));
	}
	const options = async (
		user: ReturnType<typeof userEvent.setup>,
		form: HTMLElement,
		label: RegExp,
	) => {
		await user.click(trigger(form, label));
		const names = screen
			.getAllByRole("option")
			.map((o) => norm(o.textContent ?? ""));
		await user.keyboard("{Escape}");
		return names;
	};

	it("a card: the statement month, this month first and a year back, saved and shown in its fact", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Credit card");
		// The month is asked after the hint and its source, and before the name.
		expect(trigger(form, /Statement month$/)).toHaveTextContent(
			"December 2026",
		);
		expect(await options(user, form, /Statement month$/)).toEqual([
			"December 2026",
			"November 2026",
			"October 2026",
			"September 2026",
			"August 2026",
			"July 2026",
			"June 2026",
			"May 2026",
			"April 2026",
			"March 2026",
			"February 2026",
			"January 2026",
		]);
		// Escape closed the list, not the sheet.
		expect(sheet()).toBeInTheDocument();
		// No "I pay it in full" choice (#198): a card counts its minimum.
		expect(within(form).queryByRole("checkbox")).toBeNull();
		expect(within(form).queryByRole("switch")).toBeNull();
		expect(within(form).queryByText(/in full/i)).toBeNull();
		// Its fixed id (#206), and no name: it's no link's key (#209, CR221-1).
		expect(form.querySelector("select[name]")).toBeNull();
		expect(form.querySelector("#commitment-statement")).not.toBeNull();
		expect(await axe(form)).toHaveNoViolations();
		await user.type(amountIn(form), "3000");
		await choose(user, form, /Statement month$/, "November 2026");
		await save(user, form);
		await closed();
		expect(rows(LOANS)).toEqual([
			"Credit card Minimum: 5% of RM 3,000.00 · Statement, November 2026 RM 150.00",
		]);
		// The "·" holds to the figure before it, so no line starts with it.
		expect(
			container.querySelector('[data-fact="card"]')?.textContent,
		).toContain("RM 3,000.00 · Statement");
		expect(stored()?.lines).toEqual([
			{
				id: 1,
				kind: "card",
				amount: 300_000,
				name: "",
				enteredIn: "2026-12",
				statement: "2026-11",
			},
		]);
		// Editing starts from the saved month.
		await user.click(screen.getByRole("button", { name: "Edit credit card" }));
		expect(trigger(sheet(), /Statement month$/)).toHaveTextContent(
			"November 2026",
		);
	});

	it("a card: under RM 1,000.00 counts RM 50.00, under RM 50.00 its whole balance", async () => {
		await visit();
		const user = userEvent.setup();
		await add(user, "Credit card", "999.99");
		await add(user, "Credit card", "1000.20");
		await add(user, "Credit card", "30");
		expect(
			[...list(LOANS).querySelectorAll('[data-figure="monthly"]')].map((f) =>
				f.getAttribute("data-sen"),
			),
		).toEqual(["5000", "5001", "3000"]);
	});

	it("a card saved with a statement older than a year still offers its month", async () => {
		savedLines([{ kind: "card", amount: 300_000, statement: "2025-06" }]);
		await visit();
		const user = userEvent.setup();
		expect(rows(LOANS)).toEqual([
			"Credit card Minimum: 5% of RM 3,000.00 · Statement, June 2025 Statement from June 2025. A newer one may show a different amount. RM 150.00",
		]);
		await user.click(screen.getByRole("button", { name: "Edit credit card" }));
		const form = sheet();
		expect(trigger(form, /Statement month$/)).toHaveTextContent("June 2025");
		expect((await options(user, form, /Statement month$/)).at(-1)).toBe(
			"June 2025",
		);
	});

	it("BNPL: payments left and how often, every two weeks counted a month as it's typed", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Buy now, pay later");
		const left = within(form).getByRole("textbox", { name: "Payments left" });
		expect(left).toHaveAttribute("id", "commitment-payments-left");
		// No name: payments left is no link's key (#209, CR221-1).
		expect(left).not.toHaveAttribute("name");
		const often = within(form).getByRole("radiogroup", { name: "How often" });
		expect(
			within(often)
				.getAllByRole("radio")
				.map((r) => [r.getAttribute("value"), r.closest("label")?.textContent]),
		).toEqual([
			["monthly", "Monthly"],
			["fortnightly", "Every two weeks"],
		]);
		expect(within(often).getByRole("radio", { name: "Monthly" })).toBeChecked();
		const counted = () =>
			norm(
				container.ownerDocument.querySelector('[data-figure="counted-as"]')
					?.textContent ?? "",
			);
		await user.type(amountIn(form), "120");
		// Monthly: nothing to convert.
		expect(counted()).toBe("");
		await user.click(
			within(often).getByRole("radio", { name: "Every two weeks" }),
		);
		expect(counted()).toBe("Counted as RM 260.00 a month.");
		await user.clear(amountIn(form));
		await user.type(amountIn(form), "100");
		expect(counted()).toBe("Counted as RM 216.67 a month.");
		// Past 60, they can't be saved: the average, until they can.
		await user.type(left, "61");
		expect(counted()).toBe("Counted as RM 216.67 a month.");
		await user.clear(left);
		await user.type(left, "4");
		// 4 payments left are paid in 2 months: RM 400.00 over 2, under the average (#446).
		expect(counted()).toBe("Counted as RM 200.00 a month.");
		expect(await axe(form)).toHaveNoViolations();
		await save(user, form);
		await closed();
		expect(rows(LOANS)).toEqual([
			"Buy now, pay later 4 payments left RM 200.00",
		]);
		expect(stored()?.lines[0]).toEqual({
			id: 1,
			kind: "bnpl",
			amount: 10_000,
			name: "",
			enteredIn: "2026-12",
			often: "fortnightly",
			paymentsLeft: 4,
		});
		// Editing keeps both.
		await user.click(
			screen.getByRole("button", { name: "Edit buy now, pay later" }),
		);
		expect(
			within(sheet()).getByRole("radio", { name: "Every two weeks" }),
		).toBeChecked();
		expect(
			within(sheet()).getByRole("textbox", { name: "Payments left" }),
		).toHaveValue("4");
		expect(counted()).toBe("Counted as RM 200.00 a month.");
	});

	it("BNPL: one payment left reads in the singular", async () => {
		// Entered this month: its one payment is this month's (#223).
		savedLines([
			{ kind: "bnpl", amount: 12_000, paymentsLeft: 1, enteredIn: "2026-12" },
		]);
		await visit();
		expect(rows(LOANS)).toEqual([
			"Buy now, pay later 1 payment left RM 120.00",
		]);
	});

	it("BNPL saved before #221, or from a link: no payments left, monthly", async () => {
		savedLines([{ kind: "bnpl", amount: 12_000 }]);
		await visit();
		expect(rows(LOANS)).toEqual(["Buy now, pay later RM 120.00"]);
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("button", { name: "Edit buy now, pay later" }),
		);
		// Saving asks for the payments left now.
		await save(user, sheet());
		expect(
			norm(within(sheet()).getByText(/^Please enter/).textContent ?? ""),
		).toBe("Please enter a whole number of payments left, from 1 to 60");
	});

	it.each([
		["", "empty"],
		["0", "zero"],
		["61", "above 60"],
		["12.5", "not whole (#436)"],
	])(
		"BNPL: payments left %j (%s) shows the error and takes focus; 60 saves",
		async (typed) => {
			await visit();
			const user = userEvent.setup();
			const form = await pick(user, "Buy now, pay later");
			await user.type(amountIn(form), "120");
			const left = within(form).getByRole("textbox", { name: "Payments left" });
			if (typed) await user.type(left, typed);
			await save(user, form);
			expect(
				norm(within(form).getByText(/^Please enter/).textContent ?? ""),
			).toBe("Please enter a whole number of payments left, from 1 to 60");
			expect(left).toHaveAttribute("aria-invalid", "true");
			expect(left).toHaveFocus();
			expect(stored()).toBeNull();
			expect(await axe(form)).toHaveNoViolations();
			await user.clear(left);
			await user.type(left, "60");
			expect(within(form).queryByText(/^Please enter/)).toBeNull();
			await save(user, form);
			await closed();
			expect(stored()?.lines[0].paymentsLeft).toBe(60);
		},
	);

	it("BNPL: an empty amount takes focus before the payments left", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Buy now, pay later");
		await save(user, form);
		expect(amountIn(form)).toHaveFocus();
		expect(
			within(form)
				.getAllByText(/^Please enter/)
				.map((e) => norm(e.textContent ?? "")),
		).toEqual([
			"Please enter the amount",
			"Please enter a whole number of payments left, from 1 to 60",
		]);
	});

	it("insurance: every month, 3 months, 6 months or year, counted a month (#637)", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Insurance or takaful");
		const often = within(form).getByRole("radiogroup", { name: "How often" });
		expect(
			within(often)
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent),
		).toEqual([
			"Every month",
			"Every 3 months",
			"Every 6 months",
			"Every year",
		]);
		expect(
			within(often).getByRole("radio", { name: "Every month" }),
		).toBeChecked();
		await user.type(amountIn(form), "1200");
		await user.click(within(often).getByRole("radio", { name: "Every year" }));
		expect(
			within(form).getByText("Counted as RM 100.00 a month."),
		).toBeInTheDocument();
		await save(user, form);
		await closed();
		await add(user, "Insurance or takaful", "50");
		const halfYearly = await pick(user, "Insurance or takaful");
		await user.type(amountIn(halfYearly), "300");
		await user.click(
			within(halfYearly).getByRole("radio", { name: "Every 6 months" }),
		);
		await save(user, halfYearly);
		await closed();
		expect(rows(PAYMENTS)).toEqual([
			"Insurance or takaful RM 1,200.00 a year, counted as RM 100.00 a month RM 100.00",
			"Insurance or takaful RM 50.00",
			"Insurance or takaful RM 300.00 every 6 months, counted as RM 50.00 a month RM 50.00",
		]);
		expect(total(PAYMENTS)).toBe("RM 200.00");
		expect(stored()?.lines.map((l) => l.often)).toEqual([
			"yearly",
			"monthly",
			"halfYearly",
		]);
	});

	it("other regular payment: what it's for, in #190's order, with its hint, and yearly too", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Other regular payment");
		expect(trigger(form, /What it's for$/)).toHaveTextContent("Choose one");
		expect(await options(user, form, /What it's for$/)).toEqual([
			"Zakat paid directly",
			"Childcare or school fees",
			"Family support",
			"Utilities and phone",
			"Subscriptions",
			"Road tax",
			"Property charges",
			"Something else",
		]);
		expect(form.querySelector("select[name]")).toBeNull();
		expect(form.querySelector("#commitment-purpose")).not.toBeNull();
		expect(trigger(form, /What it's for$/)).toHaveAccessibleDescription(
			'Cukai pintu, cukai tanah and maintenance fees go under "Property charges".',
		);
		await user.type(amountIn(form), "90");
		await user.click(within(form).getByRole("radio", { name: "Every year" }));
		await choose(user, form, /What it's for$/, "Road tax");
		expect(await axe(form)).toHaveNoViolations();
		await save(user, form);
		await closed();
		expect(rows(PAYMENTS)).toEqual([
			"Other regular payment RM 90.00 a year, counted as RM 7.50 a month RM 7.50",
		]);
		expect(stored()?.lines[0]).toMatchObject({
			purpose: "roadTax",
			often: "yearly",
		});
		expect(
			container.querySelector(
				'[data-kind="otherPayment"] [data-figure="monthly"]',
			),
		).toHaveAttribute("data-sen", "750");
	});

	it("other regular payment: what it's for is optional", async () => {
		await visit();
		const user = userEvent.setup();
		await add(user, "Other regular payment", "40");
		expect(stored()?.lines[0]).not.toHaveProperty("purpose");
		expect(stored()?.lines[0]).toMatchObject({ often: "monthly" });
	});

	// #638. "Now" is 10 December 2026.
	const DUE = /Next month it's due \(optional\)$/;
	const every = (form: HTMLElement, name: string) =>
		within(form).getByRole("radio", { name });

	it("the next month it's due: only for a payment that isn't monthly, optional, and on the row once picked", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Insurance or takaful");
		await user.type(amountIn(form), "300");
		expect(within(form).queryByRole("button", { name: DUE })).toBeNull();
		await user.click(every(form, "Every 3 months"));
		expect(await options(user, form, DUE)).toEqual([
			"Not set",
			"December 2026",
			"January 2027",
			"February 2027",
		]);
		await user.click(every(form, "Every 6 months"));
		await choose(user, form, DUE, "February 2027");
		const after = within(form).getByText(
			"Then August 2027, and every 6 months after that.",
		);
		expect(after).toHaveAttribute("aria-live", "polite");
		expect(await axe(form)).toHaveNoViolations();
		await save(user, form);
		await closed();
		expect(rows(PAYMENTS)).toEqual([
			"Insurance or takaful RM 300.00 every 6 months · Next in February 2027 RM 50.00",
		]);
		expect(stored()?.lines[0]).toMatchObject({ nextDue: "2027-02" });
	});

	it("changing how often keeps a due month still offered, and takes out one that isn't (#638)", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Insurance or takaful");
		await user.type(amountIn(form), "300");
		await user.click(every(form, "Every year"));
		await choose(user, form, DUE, "February 2027");
		expect(
			within(form).getByText("Then the same month every year."),
		).toBeInTheDocument();
		await user.click(every(form, "Every 3 months"));
		expect(trigger(form, DUE)).toHaveTextContent("February 2027");
		await user.click(every(form, "Every year"));
		await choose(user, form, DUE, "May 2027");
		await user.click(every(form, "Every 3 months"));
		expect(trigger(form, DUE)).toHaveTextContent("Not set");
		// Back again, as an arrow key does: the month is still there.
		await user.click(every(form, "Every year"));
		expect(trigger(form, DUE)).toHaveTextContent("May 2027");
		await user.click(every(form, "Every 3 months"));
		await save(user, form);
		await closed();
		expect(stored()?.lines[0]).not.toHaveProperty("nextDue");
	});

	it("a due month gone by: the row and the form show the next one, and one due now says so (#638)", async () => {
		savedLines([
			{
				kind: "otherPayment",
				name: "Cukai pintu",
				amount: 30_000,
				often: "halfYearly",
				nextDue: "2026-02",
			},
			{
				kind: "insurance",
				amount: 120_000,
				often: "yearly",
				nextDue: "2025-12",
			},
		]);
		await visit();
		expect(rows(PAYMENTS)).toEqual([
			"Cukai pintu Other regular payment · RM 300.00 every 6 months · Next in February 2027 RM 50.00",
			"Insurance or takaful RM 1,200.00 a year · Due this month RM 100.00",
		]);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: /Edit Cukai pintu/ }));
		expect(trigger(sheet(), DUE)).toHaveTextContent("February 2027");
		await choose(user, sheet(), DUE, "Not set");
		await save(user, sheet());
		await closed();
		expect(stored()?.lines[0]).not.toHaveProperty("nextDue");
	});
});
