// Commitments: how a loan's interest is charged, and its details (#222).

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, read } from "#/design-system/test/text";
import {
	freshCommitments,
	LOANS,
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

describe("Commitments: how interest is charged and loan details (#222)", () => {
	const amountIn = (form: HTMLElement) =>
		within(form).getAllByRole("textbox")[0];
	const save = (user: ReturnType<typeof userEvent.setup>, form: HTMLElement) =>
		user.click(within(form).getByRole("button", { name: /^Save/ }));
	const closed = () =>
		waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	const interestIn = (form: HTMLElement) =>
		within(form).getByRole("radiogroup", { name: "How is interest charged?" });
	const field = (form: HTMLElement, name: string) =>
		within(form).getByRole("textbox", { name });
	const onBalance = () =>
		norm(
			document.querySelector('[data-figure="on-balance"]')?.textContent ?? "",
		);
	const detailsToggle = (form: HTMLElement) =>
		within(form).getByRole("button", { name: "Add loan details (optional)" });
	const CAR_BALANCE =
		"Interest only on what you still owe, so it shrinks as you pay. The rule for new car loans since June 2026.";
	const CAR_FLAT =
		"Interest worked out once on the full amount, for the whole loan. Most car loans signed before June 2026.";
	const OLDER =
		"Loans signed before June 2026 were usually flat rate. Your agreement or Product Disclosure Sheet says which.";
	const EXAMPLE =
		"On RM 50,000.00 over 7 years, a 3.00% flat rate charges RM 10,500.00 of interest. That's about 5.57% a year on the balance. If you pay off early, a flat-rate loan gives a rebate worked out by the Rule of 78, so you save less than on the balance.";

	it("a car loan: On the balance by default, each option with its plain line, and the older-agreement hint", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Car or motorbike loan");
		const group = interestIn(form);
		expect(group).toHaveAttribute("id", "commitment-interest");
		const [balance, flat] = within(group).getAllByRole("radio");
		// Each option's line, then the group's hint, which every option is read with.
		expect(balance).toHaveAccessibleName("On the balance");
		expect(balance).toHaveAccessibleDescription(`${CAR_BALANCE} ${OLDER}`);
		expect(flat).toHaveAccessibleName("Flat rate");
		expect(flat).toHaveAccessibleDescription(`${CAR_FLAT} ${OLDER}`);
		expect(balance).toBeChecked();
		// Not a link key: no name (#193).
		expect(balance).not.toHaveAttribute("name", "loan");
		// On the balance carries the hint, read with the group; never switched for the person.
		expect(norm(read(form))).toContain(OLDER);
		await user.click(flat);
		expect(flat).toBeChecked();
		expect(read(form)).not.toContain(OLDER);
		expect(flat).toHaveAccessibleDescription(CAR_FLAT);
		await user.click(balance);
		expect(read(form)).toContain(OLDER);
		expect(await axe(form)).toHaveNoViolations();
	});

	it("a personal loan: the same choice, On the balance by default, with its own lines and no hint", async () => {
		await visit();
		const form = await pick(userEvent.setup(), "Personal loan");
		const [balance, flat] = within(interestIn(form)).getAllByRole("radio");
		expect(balance).toBeChecked();
		expect(balance).toHaveAccessibleDescription(
			"Interest only on what you still owe, so it shrinks as you pay. Banks can't offer flat-rate personal loans from January 2027.",
		);
		expect(flat).toHaveAccessibleDescription(
			"Interest worked out once on the full amount, for the whole loan. Common in older loans, and with cooperatives and moneylenders.",
		);
		expect(read(form)).not.toContain(OLDER);
	});

	it.each([
		["House loan", false, true],
		["PTPTN or study loan", false, true],
		["Other loan", false, true],
		["Credit card", false, false],
		["Buy now, pay later", false, false],
		["Rent", false, false],
		["Insurance or takaful", false, false],
		["Other regular payment", false, false],
	])(
		"%s: interest asked %s, loan details offered %s",
		async (kind, interest, details) => {
			await visit();
			const form = await pick(userEvent.setup(), kind);
			expect(
				within(form).queryByRole("radiogroup", {
					name: "How is interest charged?",
				}) !== null,
			).toBe(interest);
			expect(
				within(form).queryByRole("button", {
					name: "Add loan details (optional)",
				}) !== null,
			).toBe(details);
			expect(
				within(form).queryByRole("button", { name: "What's the difference?" }),
			).toBeNull();
		},
	);

	it("What's the difference? is closed, and opens on the worked example, worked out by the module, and the full guide (#225)", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Car or motorbike loan");
		const toggle = within(form).getByRole("button", {
			name: "What's the difference?",
		});
		expect(toggle).toHaveAttribute("aria-expanded", "false");
		// The guide's link is only in the page while the panel is open.
		expect(
			within(form).queryByRole("link", {
				name: /^Read how loan interest works/,
			}),
		).toBeNull();
		await user.click(toggle);
		expect(toggle).toHaveAttribute("aria-expanded", "true");
		expect(within(form).getByText(EXAMPLE)).toBeVisible();
		// The guide, in a new tab, so the form stays as typed.
		const guide = within(form).getByRole("link", {
			name: "Read how loan interest works (opens in a new tab)",
		});
		expect(guide).toHaveAttribute("href", "/interest");
		expect(guide).toHaveAttribute("target", "_blank");
		expect(guide).toHaveAttribute("id", "commitment-interest-guide");
		await user.click(toggle);
		expect(
			within(form).queryByRole("link", {
				name: /^Read how loan interest works/,
			}),
		).toBeNull();
	});

	it("a flat rate: its rate and months, about how much that is a year on the balance, saved and shown", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Car or motorbike loan");
		// Only with Flat rate chosen.
		expect(
			within(form).queryByRole("textbox", {
				name: "Flat rate a year (optional)",
			}),
		).toBeNull();
		await user.type(amountIn(form), "720.24");
		await user.click(within(form).getByRole("radio", { name: "Flat rate" }));
		const rate = field(form, "Flat rate a year (optional)");
		const months = field(form, "Months in the agreement (optional)");
		expect(rate).toHaveAttribute("id", "commitment-flat-rate");
		expect(months).toHaveAttribute("id", "commitment-agreement-months");
		// Details are no link's key: no name (#193).
		expect(rate).not.toHaveAttribute("name");
		expect(months).not.toHaveAttribute("name");
		// Nothing until a rate is given.
		expect(onBalance()).toBe("");
		await user.type(rate, "3");
		// A rate without its months: they're needed to work it out (#453).
		expect(onBalance()).toBe(
			"Enter the months in the agreement to see that rate a year on the balance.",
		);
		await user.type(months, "84");
		expect(onBalance()).toBe("That's about 5.57% a year on the balance.");
		await user.clear(months);
		await user.type(months, "12");
		expect(onBalance()).toBe("That's about 5.49% a year on the balance.");
		// Months that can't be saved: their error says so after Save, not this line.
		await user.clear(months);
		await user.type(months, "500");
		expect(onBalance()).toBe("");
		await user.clear(months);
		expect(onBalance()).toBe(
			"Enter the months in the agreement to see that rate a year on the balance.",
		);
		// A rate that can't be saved: its own error, not this line.
		await user.clear(rate);
		await user.type(rate, "31");
		expect(onBalance()).toBe("");
		await user.clear(rate);
		expect(onBalance()).toBe("");
		await user.type(rate, "3");
		await user.type(months, "84");
		expect(await axe(form)).toHaveNoViolations();
		await save(user, form);
		await closed();
		// The monthly amount is still the one counted.
		expect(rows(LOANS)).toEqual([
			"Car or motorbike loan Flat rate 3.00% RM 720.24",
		]);
		expect(stored()?.lines[0]).toEqual({
			id: 1,
			kind: "car",
			amount: 72_024,
			name: "",
			enteredIn: "2026-12",
			interest: "flat",
			flatRate: 300,
			agreementMonths: 84,
		});
		// Editing shows them, as saved.
		await user.click(
			screen.getByRole("button", { name: "Edit car or motorbike loan" }),
		);
		expect(
			within(sheet()).getByRole("radio", { name: "Flat rate" }),
		).toBeChecked();
		expect(field(sheet(), "Flat rate a year (optional)")).toHaveValue("3.00%");
		expect(field(sheet(), "Months in the agreement (optional)")).toHaveValue(
			"84",
		);
		expect(onBalance()).toBe("That's about 5.57% a year on the balance.");
	});

	it.each([
		["0", "", "Please enter a rate from 0.01% to 30%", "rate"],
		["30.01", "", "Please enter a rate from 0.01% to 30%", "rate"],
		// A minus stays as typed (#436).
		["-3", "", "Please enter a rate from 0.01% to 30%", "rate"],
		[
			"3",
			"0",
			"Please enter the months in the agreement as a whole number, from 1 to 420",
			"months",
		],
		[
			"3",
			"421",
			"Please enter the months in the agreement as a whole number, from 1 to 420",
			"months",
		],
		[
			"3",
			"12.5",
			"Please enter the months in the agreement as a whole number, from 1 to 420",
			"months",
		],
	])(
		"a flat rate of %j over %j months: Save says %j and focuses the field",
		async (typedRate, typedMonths, error, which) => {
			await visit();
			const user = userEvent.setup();
			const form = await pick(user, "Personal loan");
			await user.type(amountIn(form), "433.33");
			await user.click(within(form).getByRole("radio", { name: "Flat rate" }));
			const rate = field(form, "Flat rate a year (optional)");
			const months = field(form, "Months in the agreement (optional)");
			await user.type(rate, typedRate);
			if (typedMonths) await user.type(months, typedMonths);
			await save(user, form);
			expect(
				norm(within(form).getByText(/^Please enter/).textContent ?? ""),
			).toBe(error);
			const wrong = which === "rate" ? rate : months;
			expect(wrong).toHaveAttribute("aria-invalid", "true");
			expect(wrong).toHaveFocus();
			if (typedRate === "-3") expect(rate).toHaveValue("-3.00%");
			expect(onBalance()).toBe("");
			expect(stored()).toBeNull();
			expect(await axe(form)).toHaveNoViolations();
		},
	);

	it("a flat rate at its bounds, 0.01% and 30%, over 1 and 420 months, saves", async () => {
		await visit();
		const user = userEvent.setup();
		for (const [typedRate, typedMonths, saved, months, about] of [
			["0.01", "420", 1, 420, "That's about 0.02% a year on the balance."],
			["30", "1", 3_000, 1, "That's about 30.00% a year on the balance."],
		] as const) {
			const form = await pick(user, "Personal loan");
			await user.type(amountIn(form), "100");
			await user.click(within(form).getByRole("radio", { name: "Flat rate" }));
			await user.type(field(form, "Flat rate a year (optional)"), typedRate);
			await user.type(
				field(form, "Months in the agreement (optional)"),
				typedMonths,
			);
			expect(onBalance()).toBe(about);
			await save(user, form);
			await closed();
			expect(stored()?.lines.at(-1)).toMatchObject({
				interest: "flat",
				flatRate: saved,
				agreementMonths: months,
			});
		}
	});

	it("keeps the choice as made: Flat rate with no rate, then On the balance takes the rate away", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Car or motorbike loan");
		await user.type(amountIn(form), "706.70");
		await user.click(within(form).getByRole("radio", { name: "Flat rate" }));
		await save(user, form);
		await closed();
		expect(stored()?.lines[0]).toMatchObject({ interest: "flat" });
		expect(stored()?.lines[0]).not.toHaveProperty("flatRate");
		// No rate given: no fact.
		expect(rows(LOANS)).toEqual(["Car or motorbike loan RM 706.70"]);
		// A rate, then On the balance: the rate goes with the method.
		await user.click(
			screen.getByRole("button", { name: "Edit car or motorbike loan" }),
		);
		expect(
			within(sheet()).getByRole("radio", { name: "Flat rate" }),
		).toBeChecked();
		await user.type(field(sheet(), "Flat rate a year (optional)"), "2.5");
		await user.click(
			within(sheet()).getByRole("radio", { name: "On the balance" }),
		);
		await user.click(within(sheet()).getByRole("radio", { name: "Flat rate" }));
		// Typed, then hidden and shown again: still there.
		expect(field(sheet(), "Flat rate a year (optional)")).toHaveValue("2.50%");
		await user.click(
			within(sheet()).getByRole("radio", { name: "On the balance" }),
		);
		await save(user, sheet());
		await closed();
		expect(stored()?.lines[0]).toEqual({
			id: 1,
			kind: "car",
			amount: 70_670,
			name: "",
			enteredIn: "2026-12",
			interest: "balance",
		});
	});

	it("a car loan saved before #222 opens on the balance, and isn't changed until it's saved", async () => {
		savedLines([{ kind: "car", amount: 70_670 }]);
		await visit();
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("button", { name: "Edit car or motorbike loan" }),
		);
		expect(
			within(sheet()).getByRole("radio", { name: "On the balance" }),
		).toBeChecked();
		await user.click(within(sheet()).getByRole("button", { name: "Cancel" }));
		await closed();
		expect(stored()?.lines[0]).not.toHaveProperty("interest");
	});

	it("loan details: closed by default; months left, amount still owed with its note, Islamic or conventional", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "House loan");
		const toggle = detailsToggle(form);
		expect(toggle).toHaveAttribute("aria-expanded", "false");
		expect(
			within(form).queryByRole("textbox", { name: "Months left" }),
		).toBeNull();
		await user.click(toggle);
		expect(toggle).toHaveAttribute("aria-expanded", "true");
		expect(read(form)).toContain(
			"With these, the line counts down to its last month.",
		);
		const left = field(form, "Months left");
		expect(left).toHaveAttribute("id", "commitment-months-left");
		expect(left).not.toHaveAttribute("name");
		expect(left).toHaveAccessibleDescription(
			"On your latest statement, or the months in the agreement minus the months paid.",
		);
		const owed = field(form, "Amount still owed (optional)");
		expect(owed).toHaveAttribute("id", "commitment-owed");
		expect(owed).not.toHaveAttribute("name");
		const contract = within(form).getByRole("radiogroup", {
			name: "Islamic or conventional? (optional)",
		});
		expect(contract).toHaveAttribute("id", "commitment-contract");
		const choices = within(contract).getAllByRole("radio");
		expect(
			choices.map((r) => norm(r.closest("label")?.textContent ?? "")),
		).toEqual(["Islamic", "Conventional", "Not sure"]);
		// None chosen for the person.
		for (const choice of choices) expect(choice).not.toBeChecked();
		// Who lends is an other loan's.
		expect(
			within(form).queryByRole("button", { name: /Who lends/ }),
		).toBeNull();
		const note = () =>
			norm(
				document.querySelector('[data-note="both-given"]')?.textContent ?? "",
			);
		await user.type(amountIn(form), "1500");
		expect(note()).toBe("");
		await user.type(owed, "350000");
		expect(note()).toBe(
			"You gave the monthly amount, so that's the one counted.",
		);
		await user.type(left, "240");
		await user.click(within(contract).getByRole("radio", { name: "Islamic" }));
		expect(await axe(form)).toHaveNoViolations();
		await save(user, form);
		await closed();
		// The monthly amount is the one counted, not the amount owed; 240 months from December 2026
		// end in November 2046 (#223).
		expect(rows(LOANS)).toEqual(["House loan Ends November 2046 RM 1,500.00"]);
		expect(total(LOANS)).toBe("RM 1,500.00");
		expect(stored()?.lines[0]).toEqual({
			id: 1,
			kind: "house",
			amount: 150_000,
			name: "",
			enteredIn: "2026-12",
			monthsLeft: 240,
			owed: 35_000_000,
			contract: "islamic",
		});
		// A line with details opens with them showing.
		await user.click(screen.getByRole("button", { name: "Edit house loan" }));
		expect(detailsToggle(sheet())).toHaveAttribute("aria-expanded", "true");
		expect(field(sheet(), "Months left")).toHaveValue("240");
		expect(
			norm(
				(field(sheet(), "Amount still owed (optional)") as HTMLInputElement)
					.value,
			),
		).toBe("RM 350,000.00");
		expect(
			within(sheet()).getByRole("radio", { name: "Islamic" }),
		).toBeChecked();
	});

	it("loan details keep what's typed when closed and opened again, and a line without them opens closed", async () => {
		savedLines([{ kind: "ptptn", amount: 17_813 }]);
		await visit();
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("button", { name: "Edit PTPTN or study loan" }),
		);
		const toggle = detailsToggle(sheet());
		expect(toggle).toHaveAttribute("aria-expanded", "false");
		await user.click(toggle);
		await user.type(field(sheet(), "Months left"), "36");
		await user.click(toggle);
		expect(
			within(sheet()).queryByRole("textbox", { name: "Months left" }),
		).toBeNull();
		await user.click(toggle);
		expect(field(sheet(), "Months left")).toHaveValue("36");
		// Closed, they're still saved.
		await user.click(toggle);
		await save(user, sheet());
		await closed();
		expect(stored()?.lines[0]).toMatchObject({ monthsLeft: 36 });
	});

	it.each([
		["0", "Please enter a whole number of months left, from 1 to 420"],
		["421", "Please enter a whole number of months left, from 1 to 420"],
		["12.5", "Please enter a whole number of months left, from 1 to 420"],
	])(
		"months left of %j: Save says %j, opening the details if they were closed, with focus there",
		async (typed, error) => {
			await visit();
			const user = userEvent.setup();
			const form = await pick(user, "Other loan");
			await user.type(amountIn(form), "200");
			await user.click(detailsToggle(form));
			await user.type(field(form, "Months left"), typed);
			// Closed again before Save.
			await user.click(detailsToggle(form));
			await save(user, form);
			await waitFor(() => expect(field(form, "Months left")).toHaveFocus());
			expect(detailsToggle(form)).toHaveAttribute("aria-expanded", "true");
			expect(field(form, "Months left")).toHaveAttribute(
				"aria-invalid",
				"true",
			);
			expect(
				norm(within(form).getByText(/^Please enter/).textContent ?? ""),
			).toBe(error);
			expect(stored()).toBeNull();
			expect(await axe(form)).toHaveNoViolations();
			// Fixed, the error goes as it's typed.
			await user.clear(field(form, "Months left"));
			await user.type(field(form, "Months left"), "12");
			expect(within(form).queryByText(/^Please enter/)).toBeNull();
		},
	);

	it("months left at its bounds, 1 and 420, and empty, save", async () => {
		await visit();
		const user = userEvent.setup();
		for (const typed of ["1", "420", ""]) {
			const form = await pick(user, "Car or motorbike loan");
			await user.type(amountIn(form), "500");
			await user.click(detailsToggle(form));
			if (typed) await user.type(field(form, "Months left"), typed);
			await save(user, form);
			await closed();
			const saved = stored()?.lines.at(-1);
			if (typed) expect(saved?.monthsLeft).toBe(Number(typed));
			else expect(saved).not.toHaveProperty("monthsLeft");
		}
	});

	it("an amount still owed of RM 0.00 or above RM 10,000,000.00 can't be saved", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Personal loan");
		await user.type(amountIn(form), "300");
		await user.click(detailsToggle(form));
		const owed = field(form, "Amount still owed (optional)");
		await user.type(owed, "0");
		await save(user, form);
		expect(
			norm(within(form).getByText(/^Please enter/).textContent ?? ""),
		).toBe("Please enter an amount above RM 0.00");
		expect(owed).toHaveFocus();
		// No note while it can't be counted.
		expect(read(form)).not.toContain("so that's the one counted");
		await user.clear(owed);
		await user.type(owed, "10000000.01");
		await save(user, form);
		expect(
			norm(within(form).getByText(/^Please enter/).textContent ?? ""),
		).toBe("Please enter an amount owed up to RM 10,000,000.00");
		expect(owed).toHaveFocus();
		expect(stored()).toBeNull();
		// Its own limit, not a monthly amount's (PM222-3): RM 10,000,000.00 saves.
		await user.clear(owed);
		await user.type(owed, "10000000");
		expect(within(form).queryByText(/^Please enter/)).toBeNull();
		await save(user, form);
		await closed();
		expect(stored()?.lines[0].owed).toBe(1_000_000_000);
	});

	it("a detail with an error opens the details even when an earlier field takes focus (QA222-1)", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Car or motorbike loan");
		// No monthly instalment, and months left out of range, with the details closed.
		await user.click(detailsToggle(form));
		await user.type(field(form, "Months left"), "0");
		await user.click(detailsToggle(form));
		expect(detailsToggle(form)).toHaveAttribute("aria-expanded", "false");
		await save(user, form);
		expect(amountIn(form)).toHaveFocus();
		expect(detailsToggle(form)).toHaveAttribute("aria-expanded", "true");
		expect(field(form, "Months left")).toHaveAttribute("aria-invalid", "true");
		expect(
			within(form)
				.getAllByText(/^Please enter/)
				.map((each) => norm(each.textContent ?? "")),
		).toEqual([
			"Please enter the amount",
			"Please enter a whole number of months left, from 1 to 420",
		]);
		// Focus stays on the first to fix after the details have opened.
		await new Promise((done) => requestAnimationFrame(() => done(null)));
		expect(amountIn(form)).toHaveFocus();
		expect(stored()).toBeNull();
	});

	it("an other loan: who lends, in the copy's order, saved", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Other loan");
		await user.type(amountIn(form), "200");
		await user.click(detailsToggle(form));
		const who = within(form).getByRole("button", {
			name: /Who lends \(optional\)$/,
		});
		expect(who).toHaveAttribute("id", "commitment-lender");
		await user.click(who);
		expect(
			screen.getAllByRole("option").map((o) => norm(o.textContent ?? "")),
		).toEqual([
			"A cooperative",
			"A licensed moneylender",
			"Family or friends",
			"Other",
		]);
		await user.click(screen.getByRole("option", { name: "Family or friends" }));
		await save(user, form);
		await closed();
		expect(stored()?.lines[0]).toMatchObject({
			kind: "otherLoan",
			lender: "family",
		});
		expect(stored()?.lines[0]).not.toHaveProperty("contract");
	});
});
