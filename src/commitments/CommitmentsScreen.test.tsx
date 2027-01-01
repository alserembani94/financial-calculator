// Commitments (#218, spec #205 "Testing Decisions", seam 4): the page, the picker, each kind's
// form, the lists, editing, and the way to Tax relief, rendered in the app through the router with
// what's saved in storage. The rest of the page is in CommitmentsScreen.figures, .kinds, .loans,
// .months, .ccris, .learn-more and .tabs. Every expected word is typed in these files from
// docs/research/commitments-copy.md, never imported from the wording module, so a change of
// wording fails a test.

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm } from "#/design-system/test/text";
import { stubResizableWidth } from "#/design-system/test/width";
import { TELLS_THE_PERSON } from "#/guides/test/names";
import { clear, salaryStorageKey } from "#/salary/storage";
import { PAGES, type PageEntry } from "#/seo/pages";
import type { Line } from "./index";
import { commitmentsStorageKey } from "./storage";
import {
	add,
	addButton,
	freshCommitments,
	LOANS,
	list,
	PAYMENTS,
	pick,
	rows,
	savedLines,
	savedSalary,
	sheet,
	stored,
	taxReliefLine,
	total,
	visit,
} from "./test/commitments-screen";

freshCommitments();

vi.mock("#/devtools", () => ({ default: () => null }));

/** Each kind's name example (#437), by the kind's name on the picker: none names a brand. */
const NAME_EXAMPLES: Record<string, string> = {
	"House loan": "Family home",
	"Car or motorbike loan": "Everyday car",
	"Personal loan": "Home renovation",
	"Credit card": "Groceries card",
	"Buy now, pay later": "New phone",
	"PTPTN or study loan": "Degree loan",
	"Other loan": "Cooperative loan",
	Rent: "Room near work",
	"Insurance or takaful": "Medical card",
	"Other regular payment": "Gym membership",
};

describe("Commitments: the page", () => {
	it("is its own route, with the registry's title, the h1, the intro and the privacy line", async () => {
		const { router, container } = await visit();
		expect(router.state.matches.at(-1)?.routeId).toBe("/commitments");
		expect(document.title).toBe(
			"Your commitments: loans and monthly payments · Petawang",
		);
		expect(document.title).toBe(
			(PAGES.find((p) => p.id === "commitments") as PageEntry).title,
		);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Your commitments",
		);
		for (const line of [
			"Your loans and other monthly payments, and what's left of your take-home after them.",
			"What you enter stays on this device. Petawang doesn't send it anywhere.",
			"Nothing added yet. Add a loan, a card or a payment you make every month.",
			"Not sure what you owe? Your CCRIS report from Bank Negara Malaysia lists the loans banks have on record. It's free on eCCRIS.",
		])
			expect(screen.getByText(line)).toBeInTheDocument();
		// Under Tools, between Salary and Your map in the header (#324): Tools is marked, as this page
		// is one of its tools.
		const nav = within(screen.getByRole("banner")).getByRole("navigation", {
			name: "Pages",
		});
		expect(
			within(nav)
				.getAllByRole("link")
				.map((a) => [a.textContent, a.getAttribute("href")]),
		).toEqual([
			["Salary", "/salary"],
			["Your map", "/map"],
		]);
		const tools = within(nav).getByRole("button", { name: "Tools" });
		expect(tools).toHaveAttribute("data-current", "true");
		expect(tools).toHaveAccessibleDescription("This page is in this list");
		// No lists and no saved note before anything is added.
		expect(screen.queryByRole("region", { name: LOANS })).toBeNull();
		expect(screen.queryByText("Saved on this device.")).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("works with no salary saved, and reads none", async () => {
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		await visit();
		const user = userEvent.setup();
		await add(user, "House loan", "1500");
		expect(total(LOANS)).toBe("RM 1,500.00");
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
	});
});

describe("Commitments: the picker", () => {
	it("shows the kinds in their two groups, each group's DSR note and each kind's example", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		await user.click(addButton());
		const dialog = sheet();
		expect(dialog).toHaveAccessibleName("Add a commitment");
		expect(
			within(dialog).getByText("What kind of commitment?"),
		).toBeInTheDocument();
		const group = (name: string) =>
			within(dialog).getByRole("region", { name });
		const kinds = (name: string) =>
			within(group(name))
				.getAllByRole("button")
				.map((b) => [
					b.textContent,
					b.getAttribute("aria-describedby") &&
						norm(
							document.getElementById(b.getAttribute("aria-describedby") ?? "")
								?.textContent ?? "",
						),
				]);
		expect(
			within(group(LOANS)).getByText(
				"Counted in your debt service ratio (DSR).",
			),
		).toBeInTheDocument();
		expect(
			within(group(PAYMENTS)).getByText("Not counted in DSR."),
		).toBeInTheDocument();
		expect(
			within(group(LOANS))
				.getAllByRole("button")
				.map((b) => b.getAttribute("aria-describedby") === null),
		).not.toContain(true);
		expect(kinds(LOANS).map(([, example]) => example)).toEqual([
			"Home financing, a mortgage",
			"Hire purchase",
			"Personal financing, a cash loan",
			"Including charge cards",
			"Paying in instalments at checkout",
			"Education loans and financing",
			"Cooperative, family or any other loan",
		]);
		expect(
			within(group(LOANS))
				.getAllByRole("button")
				.map(
					(b) =>
						b.getAttribute("aria-labelledby") &&
						norm(
							document.getElementById(b.getAttribute("aria-labelledby") ?? "")
								?.textContent ?? "",
						),
				),
		).toEqual([
			"House loan",
			"Car or motorbike loan",
			"Personal loan",
			"Credit card",
			"Buy now, pay later",
			"PTPTN or study loan",
			"Other loan",
		]);
		expect(
			within(group(PAYMENTS))
				.getAllByRole("button")
				.map((b) => [
					within(b).getAllByText(/./)[0].textContent,
					within(b).getAllByText(/./)[1].textContent,
				]),
		).toEqual([
			["Rent", "A room, a house or a shop"],
			["Insurance or takaful", "Life, medical, car"],
			["Other regular payment", "Childcare, family support, subscriptions"],
			["Zakat", "Fitrah, savings, gold and other kinds you pay"],
		]);
		expect(
			within(group(LOANS)).getByRole("button", { name: "Credit card" }),
		).toHaveAccessibleDescription("Including charge cards");
		expect(await axe(container)).toHaveNoViolations();
		// Cancel closes it, and focus goes back to Add a commitment.
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(addButton()).toHaveFocus());
	});

	it("opens a kind's form at its number, and Back returns to the kinds with that kind focused", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Rent");
		expect(form).toHaveAccessibleName("Add rent");
		const amount = within(form).getByRole("textbox", {
			name: "Amount each month",
		});
		await waitFor(() => expect(amount).toHaveFocus());
		await user.click(
			within(form).getByRole("button", {
				name: "Back to the kinds of commitment",
			}),
		);
		expect(sheet()).toHaveAccessibleName("Add a commitment");
		await waitFor(() =>
			expect(
				within(sheet()).getByRole("button", { name: "Rent" }),
			).toHaveFocus(),
		);
	});
});

describe("Commitments: each kind's form (copy §5.2)", () => {
	it.each([
		[
			"House loan",
			"Add house loan",
			"Monthly instalment",
			"loan",
			"The amount you pay each month, as on your statement.",
		],
		[
			"Car or motorbike loan",
			"Add car or motorbike loan",
			"Monthly instalment",
			"loan",
			null,
		],
		["Personal loan", "Add personal loan", "Monthly instalment", "loan", null],
		[
			"Credit card",
			"Add credit card",
			"Amount owed on your latest statement",
			"card",
			"Counted as the minimum payment: 5% of what's owed or RM 50.00, whichever is higher. This is an estimate. Easy payment plan instalments come on top.",
		],
		[
			"Buy now, pay later",
			"Add buy now, pay later",
			"Amount per payment",
			"bnpl",
			null,
		],
		[
			"PTPTN or study loan",
			"Add PTPTN or study loan",
			"Monthly instalment",
			"loan",
			"Your monthly repayment, including the 1% ujrah. If it's taken from your salary, enter the same amount.",
		],
		["Other loan", "Add other loan", "Amount each month", "loan", null],
		["Rent", "Add rent", "Amount each month", "pay", null],
		["Insurance or takaful", "Add insurance or takaful", "Amount", "pay", null],
		[
			"Other regular payment",
			"Add other regular payment",
			"Amount",
			"pay",
			"Fixed payments you've agreed to keep making. Day-to-day spending such as food and petrol isn't counted here.",
		],
	])(
		"%s: its title, its one required number first, its hint and the optional name",
		async (kind, title, label, key, hint) => {
			await visit();
			const form = await pick(userEvent.setup(), kind);
			expect(form).toHaveAccessibleName(title);
			const fields = within(form).getAllByRole("textbox");
			// BNPL asks its payments left too (#221), between the two.
			expect(fields).toHaveLength(key === "bnpl" ? 3 : 2);
			const [amount] = fields;
			const name = fields.at(-1);
			expect(amount).toHaveAccessibleName(label);
			// Its HTML name is its prefilled-link key, its id fixed (#206).
			expect(amount).toHaveAttribute("name", key);
			expect(amount).toHaveAttribute("id", "commitment-amount");
			if (hint)
				expect(
					norm(
						amount.getAttribute("aria-describedby")
							? (document.getElementById(
									amount.getAttribute("aria-describedby")?.split(" ")[0] ?? "",
								)?.textContent ?? "")
							: "",
					),
				).toBe(norm(hint));
			else expect(amount).not.toHaveAttribute("aria-describedby");
			expect(name).toHaveAccessibleName("Name (optional)");
			// Its own example, with no brand or product in it, and the most a name keeps (#437).
			expect(name).toHaveAccessibleDescription(
				`Only for you, such as "${NAME_EXAMPLES[kind]}". Up to 40 characters.`,
			);
			expect(name).toHaveAttribute("id", "commitment-name");
			// A public body's figure shows its source and date (CLAUDE.md): the card's 5% and RM 50.00.
			const source = within(form).queryByText(/^Source:/);
			if (key === "card")
				expect(norm(source?.textContent ?? "")).toBe(
					"Source: BNM, Credit Card and Credit Card-i policy document, 19 December 2025. The RM 50.00 comes from its worked example.",
				);
			else expect(source).toBeNull();
			expect(
				within(form).getByRole("button", { name: "Save commitment" }),
			).toBeInTheDocument();
			expect(
				within(form).getByRole("button", { name: "Cancel" }),
			).toBeInTheDocument();
			// Adding, there's nothing to remove.
			expect(
				within(form).queryByRole("button", { name: "Remove this commitment" }),
			).toBeNull();
		},
	);

	it.each([
		["", "Please enter the amount"],
		["0", "Please enter an amount above RM 0.00"],
		// The issue's own example: the minus stays and the error shows (#436).
		["-500", "Please enter an amount above RM 0.00"],
		["1000000.01", "Please enter an amount up to RM 1,000,000.00"],
	])(
		"%j: Save shows the error, keeps the form and moves focus to the number",
		async (typed, error) => {
			await visit();
			const user = userEvent.setup();
			const form = await pick(user, "House loan");
			const amount = within(form).getByRole("textbox", {
				name: "Monthly instalment",
			});
			if (typed) await user.type(amount, typed);
			await user.click(
				within(form).getByRole("button", { name: "Save commitment" }),
			);
			expect(
				norm(within(form).getByText(/^Please enter/).textContent ?? ""),
			).toBe(error);
			expect(amount).toHaveAttribute("aria-invalid", "true");
			expect(amount).toHaveFocus();
			if (typed === "-500") expect(amount).toHaveValue("-RM\u00a0500.00");
			expect(stored()).toBeNull();
			// Fixed, the error goes as it's typed.
			await user.clear(amount);
			await user.type(amount, "1500");
			expect(within(form).queryByText(/^Please enter/)).toBeNull();
			expect(await axe(form)).toHaveNoViolations();
		},
	);
});

describe("Commitments: the lists", () => {
	it("show each line in its group with its amount a month, and each group's total, to the sen", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		await add(user, "Car or motorbike loan", "706.70", "Myvi");
		await add(user, "Rent", "900", "Room in Setapak");
		await add(user, "PTPTN or study loan", "178.13");
		await add(user, "Credit card", "3000");
		await add(user, "Insurance or takaful", "100");
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan RM 706.70",
			"PTPTN or study loan RM 178.13",
			// Counted as the minimum payment: 5% of RM 3,000.00, with the statement month (#221).
			"Credit card Minimum: 5% of RM 3,000.00 · Statement, December 2026 RM 150.00",
		]);
		expect(total(LOANS)).toBe("RM 1,034.83");
		expect(rows(PAYMENTS)).toEqual([
			"Room in Setapak Rent RM 900.00",
			"Insurance or takaful RM 100.00",
		]);
		expect(total(PAYMENTS)).toBe("RM 1,000.00");
		expect(within(list(LOANS)).getByText("Total a month")).toBeInTheDocument();
		// Figures carry their whole sen, rows their line's id (#206).
		const figures = [...container.querySelectorAll("[data-figure]")].map(
			(f) => [
				f.closest("li")?.id ?? null,
				f.closest("li")?.getAttribute("data-kind") ?? null,
				f.getAttribute("data-figure"),
				f.getAttribute("data-sen"),
			],
		);
		expect(figures).toEqual([
			["commitment-1", "car", "monthly", "70670"],
			["commitment-3", "ptptn", "monthly", "17813"],
			["commitment-4", "card", "monthly", "15000"],
			[null, null, "loans-total", "103483"],
			["commitment-2", "rent", "monthly", "90000"],
			["commitment-5", "insurance", "monthly", "10000"],
			[null, null, "payments-total", "100000"],
		]);
		expect(screen.getByText("Saved on this device.")).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("keep a name of at most 40 characters, counted after leading spaces", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Rent");
		await user.type(within(form).getAllByRole("textbox")[0], "900");
		const name = within(form).getByRole("textbox", { name: "Name (optional)" });
		await user.type(
			name,
			"   Pinjaman Kereta Proton Saga Untuk Isteri Saya Yang Baik",
		);
		expect(name).toHaveValue("Pinjaman Kereta Proton Saga Untuk Isteri");
		await user.click(within(form).getByRole("button", { name: /^Save/ }));
		expect(stored()?.lines[0].name).toBe(
			"Pinjaman Kereta Proton Saga Untuk Isteri",
		);
	});

	it("are saved in their own record, and a reload keeps them", async () => {
		const { unmount } = await visit();
		const user = userEvent.setup();
		await add(user, "Car or motorbike loan", "706.70", "  Myvi  ");
		await add(user, "Rent", "900");
		expect(stored()).toEqual({
			lines: [
				{
					id: 1,
					kind: "car",
					amount: 70_670,
					name: "Myvi",
					enteredIn: "2026-12",
					// The interest choice as the form showed it (#222): On the balance, untouched.
					interest: "balance",
				},
				{ id: 2, kind: "rent", amount: 90_000, name: "", enteredIn: "2026-12" },
			],
		});
		unmount();
		await visit();
		expect(rows(LOANS)).toEqual(["Myvi Car or motorbike loan RM 706.70"]);
		expect(rows(PAYMENTS)).toEqual(["Rent RM 900.00"]);
	});

	it("show a group with nothing in it with its total, RM 0.00", async () => {
		savedLines([{ kind: "rent", amount: 90_000 }]);
		await visit();
		expect(rows(LOANS)).toEqual([]);
		expect(total(LOANS)).toBe("RM 0.00");
		expect(total(PAYMENTS)).toBe("RM 900.00");
	});

	it("ignore a saved record that isn't one, and a line that fails its check", async () => {
		localStorage.setItem(commitmentsStorageKey, "{not json");
		const { unmount } = await visit();
		expect(screen.getByText(/^Nothing added yet/)).toBeInTheDocument();
		unmount();
		savedLines([
			{ amount: -5 },
			{ kind: "boat" as Line["kind"] },
			{ name: "Myvi" },
		]);
		await visit();
		expect(rows(LOANS)).toEqual(["Myvi Car or motorbike loan RM 706.70"]);
	});

	it("hold 20 lines: then Add gives way to the message", async () => {
		savedLines(Array.from({ length: 20 }, () => ({ kind: "rent" as const })));
		const { unmount } = await visit();
		expect(rows(PAYMENTS)).toHaveLength(20);
		expect(
			screen.queryByRole("button", { name: "Add a commitment" }),
		).toBeNull();
		expect(
			screen.getByText(
				"You've added 20 lines, the most this list holds. Remove one to add another.",
			),
		).toBeInTheDocument();
		unmount();
		savedLines(Array.from({ length: 19 }, () => ({ kind: "rent" as const })));
		await visit();
		const user = userEvent.setup();
		await add(user, "Rent", "100");
		expect(stored()?.lines).toHaveLength(20);
		// Add, which opened the sheet, is gone: focus goes to the message in its place.
		const message = screen.getByText(/^You've added 20 lines/);
		expect(message).toHaveAttribute("id", "commitment-full");
		// A browser only focuses a paragraph with a tabindex; happy-dom focuses any element.
		expect(message).toHaveAttribute("tabindex", "-1");
		await waitFor(() => expect(message).toHaveFocus());
		// Editing a line in the full list gives focus back to its row's button, as before.
		const edit = screen.getAllByRole("button", { name: "Edit rent" })[19];
		await user.click(edit);
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(edit).toHaveFocus());
		// Removing one brings Add back, and focus to it.
		await user.click(edit);
		await user.click(
			within(sheet()).getByRole("button", { name: "Remove this commitment" }),
		);
		await user.click(within(sheet()).getByRole("button", { name: "Remove" }));
		await waitFor(() => expect(addButton()).toHaveFocus());
	});

	it("with storage blocked, keep the list for this tab and say so", async () => {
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
		// With #223's draft: the language link loads the page whole, so the tab's copy is lost (QA218-3).
		const message =
			"This browser isn't saving details, so your commitments last only while this tab is open. Changing the language reloads the page, so they'd be lost.";
		expect(screen.getByText(message)).toBeInTheDocument();
		unmount();
		await visit();
		expect(rows(PAYMENTS)).toEqual(["Rent RM 900.00"]);
	});
});

describe("Commitments: editing", () => {
	it("opens the same form with Save changes, the kind fixed, and saves the change", async () => {
		savedLines([{ name: "Myvi" }, { kind: "card", amount: 300_000 }]);
		await visit();
		const user = userEvent.setup();
		const edit = screen.getByRole("button", { name: "Edit Myvi" });
		expect(edit).toHaveTextContent("Myvi");
		await user.click(edit);
		const form = sheet();
		expect(form).toHaveAccessibleName("Edit car or motorbike loan");
		expect(
			within(form).getByText(
				"To change the kind, remove this one and add a new one.",
			),
		).toBeInTheDocument();
		expect(
			within(form).queryByRole("button", {
				name: "Back to the kinds of commitment",
			}),
		).toBeNull();
		const amount = within(form).getByRole("textbox", {
			name: "Monthly instalment",
		});
		expect(norm((amount as HTMLInputElement).value)).toBe("RM 706.70");
		await waitFor(() => expect(amount).toHaveFocus());
		expect(
			within(form).getByRole("textbox", { name: "Name (optional)" }),
		).toHaveValue("Myvi");
		await user.clear(amount);
		await user.type(amount, "650");
		await user.click(
			within(form).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan RM 650.00",
			// Saved before #221, with no statement month: the minimum's part only.
			"Credit card Minimum: 5% of RM 3,000.00 RM 150.00",
		]);
		// Edited this month: #223 counts from it.
		expect(stored()?.lines[0]).toEqual({
			id: 1,
			kind: "car",
			amount: 65_000,
			name: "Myvi",
			enteredIn: "2026-12",
			// Saved before #222 with none: the form showed On the balance, and that's what's kept.
			interest: "balance",
		});
		expect(stored()?.lines[1].enteredIn).toBe("2026-11");
		// A line with no name of its own is named by its kind.
		expect(
			screen.getByRole("button", { name: "Edit credit card" }),
		).toHaveTextContent("Credit card");
		await waitFor(() =>
			expect(screen.getByRole("button", { name: "Edit Myvi" })).toHaveFocus(),
		);
	});

	it("Cancel leaves the line as it was", async () => {
		savedLines([{ name: "Myvi" }]);
		await visit();
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Edit Myvi" }));
		const amount = within(sheet()).getByRole("textbox", {
			name: "Monthly instalment",
		});
		await user.clear(amount);
		await user.type(amount, "1");
		await user.click(within(sheet()).getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual(["Myvi Car or motorbike loan RM 706.70"]);
		expect(stored()?.lines[0].amount).toBe(70_670);
	});

	it("Remove asks inline first: Keep keeps it, Remove removes it", async () => {
		savedLines([{ name: "Myvi" }, { kind: "rent", amount: 90_000 }]);
		const { container } = await visit();
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Edit Myvi" }));
		let form = sheet();
		await user.click(
			within(form).getByRole("button", { name: "Remove this commitment" }),
		);
		const question = within(form).getByRole("group", { name: "Remove Myvi?" });
		expect(within(question).getByText("Remove Myvi?")).toBeInTheDocument();
		const keep = within(question).getByRole("button", { name: "Keep" });
		await waitFor(() => expect(keep).toHaveFocus());
		expect(await axe(container)).toHaveNoViolations();
		await user.click(keep);
		expect(within(form).queryByRole("group")).toBeNull();
		await waitFor(() =>
			expect(
				within(form).getByRole("button", { name: "Remove this commitment" }),
			).toHaveFocus(),
		);
		expect(stored()?.lines).toHaveLength(2);
		// Now remove it.
		await user.click(
			within(form).getByRole("button", { name: "Remove this commitment" }),
		);
		await user.click(
			within(
				within(form).getByRole("group", { name: "Remove Myvi?" }),
			).getByRole("button", { name: "Remove" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual([]);
		expect(stored()?.lines.map((l) => l.kind)).toEqual(["rent"]);
		await waitFor(() => expect(addButton()).toHaveFocus());
		// A line with no name: the question names its kind.
		await user.click(screen.getByRole("button", { name: "Edit rent" }));
		form = sheet();
		await user.click(
			within(form).getByRole("button", { name: "Remove this commitment" }),
		);
		expect(
			within(form).getByRole("group", { name: "Remove rent?" }),
		).toBeInTheDocument();
	});
});

describe("Commitments: the way to Tax relief (#333)", () => {
	const linkIn = (line: HTMLElement) => within(line).getByRole("link");

	it.each([
		["a phone", false],
		["a laptop", true],
	])(
		"on %s: one line at the page's foot, linking to /tax-relief",
		async (_, wide) => {
			if (wide) stubResizableWidth(true);
			savedSalary();
			savedLines([
				{ kind: "insurance", amount: 25_000 },
				{ kind: "otherPayment", amount: 60_000 },
				{ kind: "house", amount: 150_000 },
			]);
			const { container } = await visit();
			const line = taxReliefLine();
			expect(line).not.toBeNull();
			const foot = line as HTMLElement;
			// The page's last line, in a row of its own (#523).
			expect(screen.getByRole("main").lastElementChild).toContainElement(foot);
			expect(linkIn(foot)).toHaveAccessibleName("Tax relief");
			expect(linkIn(foot)).toHaveAttribute("href", "/tax-relief");
			// One line, never one on each line: it's the only way to Tax relief in the page's main.
			expect(
				within(screen.getByRole("main"))
					.getAllByRole("link")
					.filter((a) => a.getAttribute("href") === "/tax-relief"),
			).toEqual([linkIn(foot)]);
			expect(norm(foot.textContent ?? "")).not.toMatch(TELLS_THE_PERSON);
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it("shows with Salary's zakat alone, and with a salary or without", async () => {
		savedSalary({ zakat: true });
		const first = await visit();
		expect(taxReliefLine()).not.toBeNull();
		first.unmount();
		clear();
		savedLines([{ kind: "rent", amount: 90_000 }]);
		await visit();
		expect(taxReliefLine()).not.toBeNull();
	});

	it("doesn't show with nothing listed: there are no lines for it to be about", async () => {
		savedSalary();
		await visit();
		expect(taxReliefLine()).toBeNull();
		expect(
			screen
				.queryAllByRole("link")
				.filter(
					(a) =>
						a.getAttribute("href") === "/tax-relief" &&
						screen.getByRole("main").contains(a),
				),
		).toEqual([]);
	});
});
