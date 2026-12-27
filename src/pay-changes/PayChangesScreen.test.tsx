// Pay changes (#578, #579): what a person does and reads on the page. The rules are in
// change-form.test.ts, months.test.ts, storage.test.ts and year.test.ts. Take-home on RM5,000 and
// RM6,000 is #575's worked example: RM4,268.20 a month, and RM790.50 more after the raise.

import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { text } from "#/design-system/test/text";
import { salaryStorageKey } from "#/salary/storage";
import { visit } from "#/site/test/visit";
import { clearPayChanges, payChangesStorageKey } from "./storage";
import {
	button,
	choose,
	closed,
	dialog,
	earlier,
	figure,
	keep,
	kept,
	later,
	open,
	refuseWrites,
	unpaid,
} from "./test/page";

vi.mock("#/devtools", () => ({ default: () => null }));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clearPayChanges();
});

const main = () => text(screen.getByRole("main"));
const otherTab = (key: string) =>
	act(async () => {
		window.dispatchEvent(new StorageEvent("storage", { key }));
	});
const row = (name: string) =>
	screen.getByRole("rowheader", { name }).closest("tr") as HTMLElement;

describe("Pay changes (#578)", () => {
	it("leads to Salary without a filled-in salary", async () => {
		await visit("/pay-changes");
		expect(
			screen.getByRole("heading", { name: "Start with your salary" }),
		).toBeVisible();
		expect(
			screen.getByRole("link", { name: "Add your salary" }),
		).toHaveAttribute("href", "/salary#edit");
		expect(screen.queryByRole("button", { name: "Add a change" })).toBeNull();
	});

	it("shows Salary's take-home and what can be added while nothing has changed", async () => {
		await open([], { salary: 500_000 });
		expect(figure()).toBe("426820");
		expect(main()).toContain("Your take-home each month");
		expect(main()).toContain("The same pay every month. Add a change");
		expect(screen.queryByRole("table")).toBeNull();
		expect(screen.queryByRole("button", { name: /Reset/ })).toBeNull();
		expect(
			screen.getByRole("link", { name: "Change your pay on Salary" }),
		).toHaveAttribute("href", "/salary#edit");
	});

	it("adds an earlier salary, and says how much take-home rose", async () => {
		const user = await open();
		await user.click(button("Add a change"));
		await user.click(dialog().getByRole("button", { name: /was different/ }));
		await user.type(dialog().getByRole("textbox"), "5000");
		await choose(user, "Last month at that salary", /^June/);
		expect(text(screen.getByRole("dialog"))).toContain(
			"January to June, 6 months. Your next salary starts in July.",
		);
		await user.click(dialog().getByRole("button", { name: "Add" }));
		await closed();
		expect(kept()).toEqual([earlier(1, 500_000, 6)]);
		expect(figure()).toBe("505870");
		expect(main()).toContain("Your take-home in July");
		expect(main()).toContain("RM 790.50 more than in June");
		await waitFor(() => expect(button("Add a change")).toHaveFocus());
		// Salary keeps the pay of today.
		expect(
			JSON.parse(localStorage.getItem(salaryStorageKey) ?? "").salary,
		).toBe(600_000);
	});

	it("adds a new salary that starts later", async () => {
		const user = await open([], { salary: 500_000 });
		await user.click(button("Add a change"));
		await user.click(dialog().getByRole("button", { name: /will change/ }));
		await user.type(dialog().getByRole("textbox"), "6000");
		await choose(user, "First month at that salary", "July");
		await user.click(dialog().getByRole("button", { name: "Add" }));
		await closed();
		expect(kept()).toEqual([later(1, 600_000, 7)]);
		expect(main()).toContain("RM 790.50 more than in June");
	});

	it("says so when the salaries added leave no month for Salary's own", async () => {
		await open([earlier(1, 500_000, 6), later(2, 700_000, 7)]);
		expect(main()).toContain(
			"Your pay on Salary, RM 6,000.00, isn't in this list",
		);
	});

	it("says when months without pay follow an earlier salary", async () => {
		const user = await open([unpaid(1, 5, 6)]);
		await user.click(button("Add a change"));
		await user.click(dialog().getByRole("button", { name: /was different/ }));
		await choose(user, "Last month at that salary", /^April/);
		expect(text(screen.getByRole("dialog"))).toContain(
			"January to April, 4 months. Your months without pay start in May.",
		);
		// They began before its last month, so it doesn't say they start after it.
		await choose(user, "Last month at that salary", /^May/);
		expect(text(screen.getByRole("dialog"))).toContain(
			"January to May, 5 months.",
		);
		expect(text(screen.getByRole("dialog"))).not.toContain("start in");
	});

	it("works out a salary below the minimum wage, and says so (#596)", async () => {
		const user = await open([], { salary: 170_000 });
		const note = "The minimum wage is the rate for full-time work";
		expect(main()).not.toContain("inimum wage");
		await user.click(button("Add a change"));
		await user.click(dialog().getByRole("button", { name: /was different/ }));
		await user.type(dialog().getByRole("textbox"), "1699.99");
		await choose(user, "Last month at that salary", /^June/);
		await user.click(dialog().getByRole("button", { name: "Add" }));
		await closed();
		expect(kept()).toEqual([earlier(1, 169_999, 6)]);
		expect(main()).toContain(
			"January to June, 6 months Below the minimum wage, RM 1,700.00 a month RM 1,699.99",
		);
		expect(main().split("Below the minimum wage")).toHaveLength(2);
		expect(main().split(note)).toHaveLength(2);
	});

	it("warns about today's salary with its other pay, even at RM0 (#596)", async () => {
		await open([], {
			salary: 0,
			otherPay: [{ id: 1, kind: "overtime", amount: 300_000 }],
		});
		expect(main()).toContain(
			"Your salary now All year Below the minimum wage, RM 1,700.00 a month RM 0.00",
		);
	});

	it("measures someone paid only by commission by the commission", async () => {
		await open([], {
			salary: 0,
			otherPay: [{ id: 1, kind: "commission", amount: 300_000 }],
		});
		expect(main()).toContain("Your salary now All year RM 0.00");
		expect(main()).not.toContain("inimum wage");
	});

	it("refuses a salary or other allowances below RM0", async () => {
		const user = await open();
		await user.click(button("Add a change"));
		await user.click(dialog().getByRole("button", { name: /was different/ }));
		await user.click(
			dialog().getByRole("radio", { name: "I moved to a new employer" }),
		);
		const [pay, extra] = dialog().getAllByRole("textbox");
		await user.type(pay, "-5000");
		await user.type(extra, "-50");
		await choose(user, "Last month at that salary", /^June/);
		await user.click(dialog().getByRole("button", { name: "Add" }));
		expect(dialog().getAllByText("Enter RM0 or more")).toHaveLength(2);
		expect(kept()).toBeUndefined();
	});

	it("lists salaries in date order with their months", async () => {
		await open([later(3, 700_000, 10), unpaid(2, 5, 6), earlier(1, 5e5, 4)]);
		const items = [...document.querySelectorAll("[data-change]")].map((li) =>
			text(li),
		);
		expect(items).toEqual([
			"Earlier salary January to April, 4 months RM 5,000.00",
			"No pay May to June, 2 months RM 0.00",
			"Your salary on Salary July to September, 3 months RM 6,000.00",
			"New salary October to December, 3 months RM 7,000.00",
		]);
	});

	it("explains a wrong month beside the field, and a missing amount after Add", async () => {
		const user = await open([earlier(1, 500_000, 6)]);
		await user.click(button("Add a change"));
		await user.click(dialog().getByRole("button", { name: /was different/ }));
		await choose(user, "Last month at that salary", "June");
		expect(text(screen.getByRole("dialog"))).toContain(
			"Another earlier salary already ends in that month.",
		);
		await user.click(dialog().getByRole("button", { name: "Add" }));
		expect(text(screen.getByRole("dialog"))).toContain("Enter the salary");
		expect(dialog().getByRole("textbox")).toHaveFocus();
		await user.type(dialog().getByRole("textbox"), "4000");
		await user.click(dialog().getByRole("button", { name: "Add" }));
		// The month is what's left to correct.
		expect(button(/Last month at that salary/)).toHaveFocus();
		expect(kept()).toHaveLength(1);
	});

	it("points to Salary for a salary that starts next January", async () => {
		const user = await open();
		await user.click(button("Add a change"));
		await user.click(dialog().getByRole("button", { name: /will change/ }));
		await choose(user, "First month", "January 2027 or later");
		expect(text(screen.getByRole("dialog"))).toContain(
			"This page covers 2026 only.",
		);
		expect(dialog().getByRole("link", { name: "Salary" })).toHaveAttribute(
			"href",
			"/salary#edit",
		);
	});

	it("edits a salary, and goes back to it", async () => {
		const user = await open([earlier(1, 400_000, 6)]);
		await user.click(button("Edit earlier salary, January to June"));
		const pay = dialog().getByRole("textbox");
		await user.clear(pay);
		await user.type(pay, "5000");
		await user.click(dialog().getByRole("button", { name: "Save changes" }));
		await closed();
		expect(kept()).toEqual([earlier(1, 500_000, 6)]);
		await waitFor(() =>
			expect(button("Edit earlier salary, January to June")).toHaveFocus(),
		);
	});

	it("asks before it removes a salary", async () => {
		const user = await open([earlier(1, 500_000, 6)]);
		await user.click(button(/^Edit earlier/));
		await user.click(
			dialog().getByRole("button", { name: "Remove this salary" }),
		);
		expect(text(screen.getByRole("dialog"))).toContain(
			"Remove RM 5,000.00, January to June?",
		);
		await user.click(dialog().getByRole("button", { name: "Remove" }));
		await closed();
		expect(kept()).toEqual([]);
		await waitFor(() => expect(button("Add a change")).toHaveFocus());
	});

	it("adds nothing when the sheet is closed halfway", async () => {
		const user = await open();
		await user.click(button("Add a change"));
		await user.click(dialog().getByRole("button", { name: /was different/ }));
		await user.type(dialog().getByRole("textbox"), "5000");
		await user.keyboard("{Escape}");
		await closed();
		expect(kept()).toBeUndefined();
		expect(document.querySelectorAll("[data-change]")).toHaveLength(1);
	});

	it("stops at 20 changes and says why", async () => {
		await open(
			Array.from({ length: 20 }, (_, i) => ({
				type: "once",
				id: i + 1,
				kind: "bonus",
				amount: 100_000,
				month: 12,
			})),
		);
		expect(screen.queryByRole("button", { name: "Add a change" })).toBeNull();
		expect(main()).toContain("You've added 20 changes, the most");
	});

	it("asks before a reset, then clears only this page", async () => {
		const user = await open([earlier(1, 500_000, 6)]);
		await user.click(button("Reset your changes"));
		await user.click(button("Keep them"));
		expect(kept()).toHaveLength(1);
		await user.click(button("Reset your changes"));
		await user.click(button("Reset"));
		expect(localStorage.getItem(payChangesStorageKey)).toBeNull();
		expect(localStorage.getItem(salaryStorageKey)).not.toBeNull();
		expect(main()).toContain("Your take-home each month");
		await waitFor(() => expect(button("Add a change")).toHaveFocus());
	});

	it("shows another tab's change, and closes a form whose salary is gone", async () => {
		const user = await open([earlier(1, 500_000, 6)]);
		await user.click(button(/^Edit earlier/));
		keep([earlier(2, 500_000, 3)]);
		await otherTab(payChangesStorageKey);
		await closed();
		expect(main()).toContain("January to March");
	});

	it("says so when the browser won't keep the changes", async () => {
		const user = await open([earlier(1, 500_000, 6)]);
		expect(main()).toContain("Saved on this device.");
		refuseWrites();
		await user.click(button(/^Edit earlier/));
		await user.click(dialog().getByRole("button", { name: "Save changes" }));
		await closed();
		expect(main()).toContain("This browser isn't saving details");
	});
});

describe("Two months side by side (#579)", () => {
	it("has the seven rows of June and July", async () => {
		await open([earlier(1, 500_000, 6)]);
		const table = screen.getByRole("table", {
			name: "June and July, side by side",
		});
		expect(
			within(table)
				.getAllByRole("columnheader")
				.map((th) => text(th)),
		).toEqual(["Figure", "Jun", "Jul", "Change"]);
		const cells = (name: string) =>
			[...row(name).querySelectorAll("[data-sen]")].map((td) => text(td));
		expect(within(table).getAllByRole("rowheader")).toHaveLength(7);
		expect(cells("Pay")).toEqual(["5,000.00", "6,000.00", "+1,000.00"]);
		expect(cells("EPF")).toEqual(["550.00", "660.00", "+110.00"]);
		expect(cells("Take-home")).toEqual(["4,268.20", "5,058.70", "+790.50"]);
		// The employer's 13% of RM5,000, then 12% of RM6,000.
		expect(cells("Into EPF with employer")).toEqual([
			"1,200.00",
			"1,380.00",
			"+180.00",
		]);
	});

	it("opens a row to say why it changed, one at a time", async () => {
		const user = await open([earlier(1, 500_000, 6)]);
		await user.click(button("EPF"));
		expect(button("EPF")).toHaveAttribute("aria-expanded", "true");
		expect(main()).toContain(
			"11% of the pay EPF counts: RM 5,000.00 in June and RM 6,000.00 in July.",
		);
		await user.click(button("SOCSO"));
		expect(main()).not.toContain("11% of the pay");
		expect(main()).toContain("It stops rising above RM 6,000.00.");
		expect(main()).toContain("Social Security (SOCSO)");
	});

	it("has a button for each change that jumps to its months", async () => {
		const user = await open([earlier(1, 500_000, 3), earlier(2, 550_000, 8)]);
		const group = within(screen.getByRole("group", { name: "Go to a change" }));
		expect(
			group.getByRole("button", { name: "Raise, September" }),
		).toHaveAttribute("aria-pressed", "true");
		await user.click(group.getByRole("button", { name: "Raise, April" }));
		expect(
			screen.getByRole("table", { name: "March and April, side by side" }),
		).toBeVisible();
		// The first figure stays with the latest change.
		expect(main()).toContain("Your take-home in September");
	});

	it("compares any two months", async () => {
		const user = await open([earlier(1, 500_000, 6)]);
		expect(screen.queryByRole("group", { name: "Go to a change" })).toBeNull();
		await choose(user, "Compare", "January");
		await choose(user, "With", "December");
		expect(
			screen.getByRole("table", { name: "January and December, side by side" }),
		).toBeVisible();
	});

	it("says when PCB differs in a full year on the new pay", async () => {
		const user = await open([earlier(1, 500_000, 6)]);
		expect(main()).toContain("In a full year on this pay, PCB would be");
		await choose(user, "With", "May");
		expect(main()).not.toContain("In a full year on this pay");
	});

	it("has no accessibility problems, closed or in the form", async () => {
		const user = await open([earlier(1, 500_000, 3), later(2, 700_000, 10)]);
		await user.click(button("PCB"));
		expect(await axe(document.body)).toHaveNoViolations();
		await user.click(button(/^Edit new salary/));
		expect(await axe(document.body)).toHaveNoViolations();
	});
});
