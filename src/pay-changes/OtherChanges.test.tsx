// Pay changes' other changes: a new employer (#580), allowances for some months (#581), and a bonus,
// overtime or commission in one month (#582). The rules are in other-form.test.ts, change-form.test.ts
// and storage.test.ts, and the figures in year.test.ts.

import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { text } from "#/design-system/test/text";
import { freshSalary, saved } from "#/salary/test/salary-screen";
import { clearPayChanges, type Entry, savePayChanges } from "./storage";
import {
	button,
	choose,
	closed,
	dialog,
	earlier,
	figure,
	kept,
	open,
	unpaid,
} from "./test/page";

freshSalary();

vi.mock("#/devtools", () => ({ default: () => null }));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clearPayChanges();
});

const travel = {
	id: 1,
	kind: "travel",
	amount: 60_000,
	epf: false,
	taxed: false,
};
const housing = {
	id: 2,
	kind: "allowance",
	name: "Housing",
	amount: 20_000,
	epf: true,
	taxed: true,
};
const overtime = { id: 3, kind: "overtime", amount: 30_000 };
const main = () => text(screen.getByRole("main"));
const sheet = () => text(screen.getByRole("dialog"));
const tp3 = () =>
	screen.queryByRole("table", { name: "With and without Form TP3" });
type User = Awaited<ReturnType<typeof open>>;
const start = async (user: User, name: RegExp | string) => {
	await user.click(button("Add a change"));
	await user.click(dialog().getByRole("button", { name }));
};
const add = async (user: User) => {
	await user.click(dialog().getByRole("button", { name: "Add" }));
	await closed();
};

describe("a new employer (#580)", () => {
	it("asks what the earlier one paid, with nothing ticked, and shows PCB with and without Form TP3", async () => {
		const user = await open([], { otherPay: [travel, housing, overtime] });
		expect(tp3()).toBeNull();
		await start(user, /was different/);
		await user.type(dialog().getByRole("textbox"), "5000");
		await choose(user, "Last month at that salary", /^June/);
		expect(dialog().queryByRole("checkbox")).toBeNull();
		await user.click(
			dialog().getByRole("radio", { name: "I moved to a new employer" }),
		);
		const boxes = dialog().getAllByRole("checkbox");
		// Usual overtime isn't one of the choices: it counts at both.
		expect(boxes.map((box) => box.closest("label")?.textContent)).toEqual([
			expect.stringContaining("Travel allowance"),
			expect.stringContaining("Housing"),
		]);
		for (const box of boxes) expect(box).not.toBeChecked();
		expect(sheet()).toContain("Your usual overtime and commission");
		expect(sheet()).toContain("its first payslip can be smaller");
		await user.click(boxes[1]);
		await user.type(
			dialog().getByRole("textbox", { name: /Other allowances there/ }),
			"100",
		);
		await add(user);
		expect(kept()).toEqual([
			{
				...earlier(1, 500_000, 6),
				moved: true,
				keeps: [2],
				extra: 10_000,
			},
		]);
		expect(main()).toContain("July to December, 6 months New employer");
		expect(main()).toContain("Other allowances there: RM 100.00 a month");
		// Travel wasn't ticked, so it's only in the months here.
		expect(main()).toContain("Travel allowance July to December. Its amount");
		expect(main()).toContain("Housing Every month, from Salary");
		expect(tp3()).toBeVisible();
	});

	it("shows the tax left to pay without the form", async () => {
		await open([{ ...earlier(1, 500_000, 6), moved: true } as Entry]);
		const rows = within(tp3() as HTMLElement)
			.getAllByRole("row")
			.map((row) => text(row));
		// Six months of RM6,000 alone owe no tax. The year's RM66,000 owes RM1,830, and RM660 was
		// taken by June.
		expect(rows[1]).toContain("RM 0.00");
		expect(rows[2]).toContain("Nothing to settle");
		expect(rows[2]).toContain("RM 1,170.00 to pay");
	});

	it("sends focus to the other allowances' amount when it's too large", async () => {
		const user = await open([
			{ ...earlier(1, 500_000, 6), moved: true } as Entry,
		]);
		await user.click(button(/^Edit earlier/));
		const extra = dialog().getByRole("textbox", { name: /Other allowances/ });
		await user.type(extra, "100001");
		await user.click(dialog().getByRole("button", { name: "Save changes" }));
		expect(sheet()).toContain("Enter an amount up to RM100,000");
		expect(extra).toHaveFocus();
	});
});

describe("months without pay (#593)", () => {
	const lines = () =>
		[...document.querySelectorAll("[data-change]")].map((li) => text(li));

	it("adds some still to come, and the year stops there", async () => {
		const user = await open();
		await start(user, /Months without pay/);
		await waitFor(() =>
			expect(
				dialog().getByRole("button", { name: /First month/ }),
			).toHaveFocus(),
		);
		expect(sheet()).toContain("Any months after these have your salary again.");
		await user.click(dialog().getByRole("button", { name: "Add" }));
		for (const name of [/First month/, /Last month/])
			expect(
				dialog().getByRole("button", { name }),
			).toHaveAccessibleDescription("Choose a month");
		await choose(user, "First month", "October");
		await choose(user, "Last month", "December");
		await add(user);
		expect(kept()).toEqual([unpaid(1, 10, 12)]);
		expect(lines()).toEqual([
			"Your salary on Salary January to September, 9 months RM 6,000.00",
			"No pay October to December, 3 months RM 0.00",
		]);
		expect(figure()).toBe("0");
		expect(main()).toContain("less than in September");
		expect(button(/^No pay, October to December/)).toBeVisible();
	});

	it("lets the same salary go on after them, and edits or removes them", async () => {
		const user = await open([unpaid(1, 5, 6)]);
		expect(lines()).toEqual([
			"Your salary on Salary January to April, 4 months RM 6,000.00",
			"No pay May to June, 2 months RM 0.00",
			"Your salary on Salary July to December, 6 months RM 6,000.00",
		]);
		expect(button("Pay starts, July")).toHaveAttribute("aria-pressed", "true");
		await user.click(button("Edit no pay, May to June"));
		await choose(user, "Last month", "April");
		expect(sheet()).toContain("Choose the first month or a later one");
		await choose(user, "Last month", "May");
		await user.click(dialog().getByRole("button", { name: "Save changes" }));
		await closed();
		await waitFor(() => expect(button("Edit no pay, May")).toHaveFocus());
		await user.click(button("Edit no pay, May"));
		expect(await axe(document.body)).toHaveNoViolations();
		await user.click(
			dialog().getByRole("button", { name: "Remove this change" }),
		);
		expect(sheet()).toContain("Remove the months without pay, May?");
		await user.click(dialog().getByRole("button", { name: "Remove" }));
		await closed();
		expect(kept()).toEqual([]);
	});

	it("says which of today's salary and an allowance isn't counted", async () => {
		await open([
			earlier(1, 500_000, 6),
			unpaid(2, 6, 12),
			{ type: "part", id: 3, item: housing, from: 5, to: 7 } as Entry,
		]);
		expect(lines()).toContain(
			"Your salary on Salary July to December, 6 months. Months without pay aren't counted. RM 6,000.00",
		);
		expect(main()).not.toContain("isn't in this list");
		expect(main()).toContain(
			"Housing May to July, 3 months. Months without pay aren't counted.",
		);
	});

	it("doesn't add ones another tab has added meanwhile", async () => {
		const user = await open();
		await start(user, /Months without pay/);
		await choose(user, "First month", "May");
		await choose(user, "Last month", "June");
		savePayChanges([unpaid(1, 6, 7)], { year: 2026, pay: 600_000 });
		await user.click(dialog().getByRole("button", { name: "Add" }));
		expect(kept()).toEqual([unpaid(1, 6, 7)]);
	});

	it("keeps the line of a salary with none of its months paid", async () => {
		await open([
			{ ...earlier(1, 500_000, 4), moved: true } as Entry,
			earlier(2, 400_000, 6),
			unpaid(3, 5, 6),
		]);
		// One move, said once: on the first pay after it.
		expect(lines().filter((li) => li.includes("New employer"))).toEqual([
			expect.stringContaining("July to December"),
		]);
		expect(lines()[1]).toBe("No pay May to June, 2 months RM 0.00");
		expect(lines()[2]).toBe(
			"Earlier salary May to June, 2 months. Months without pay aren't counted. RM 4,000.00",
		);
		expect(button("Edit earlier salary, May to June")).toBeVisible();
	});

	it("takes a salary of RM0, and keeps the move after it", async () => {
		const user = await open([earlier(1, 500_000, 3)]);
		await start(user, /was different/);
		await user.type(dialog().getByRole("textbox"), "0");
		expect(sheet()).toContain("RM0 counts as months without pay.");
		await choose(user, "Last month at that salary", /^June/);
		await user.click(
			dialog().getByRole("radio", { name: "I moved to a new employer" }),
		);
		// The salary before it had the same employer, whose allowances these are.
		expect(
			dialog().getByRole("textbox", { name: /Other allowances there/ }),
		).toBeVisible();
		await add(user);
		expect(lines()).toEqual([
			"Earlier salary January to March, 3 months RM 5,000.00",
			"No pay April to June, 3 months RM 0.00",
			"Your salary on Salary July to December, 6 months New employer RM 6,000.00",
		]);
		expect(tp3()).toBeVisible();
		await user.click(button("Edit no pay, April to June"));
		expect(dialog().getAllByRole("textbox")[0]).toHaveValue("RM\u00a00.00");
		await user.click(
			dialog().getByRole("button", { name: "Remove this salary" }),
		);
		expect(sheet()).toContain("Remove the months without pay, April to June?");
	});

	it("doesn't add a salary of RM0 when another tab has taken the pay left", async () => {
		const user = await open();
		await start(user, /will change/);
		await user.type(dialog().getByRole("textbox"), "0");
		expect(dialog().queryByRole("radio")).toBeNull();
		await choose(user, "First month at that salary", "June");
		savePayChanges([unpaid(1, 1, 5)], { year: 2026, pay: 600_000 });
		await user.click(dialog().getByRole("button", { name: "Add" }));
		expect(kept()).toEqual([unpaid(1, 1, 5)]);
	});

	it("counts RM0 on Salary as them, once there's a salary beside it (#596)", async () => {
		const user = await open([], { salary: 0 });
		expect(main()).toContain("The same pay every month.");
		expect(lines()).toEqual(["No pay All year RM 0.00"]);
		await user.click(button("Add a change"));
		// Nothing else has a month with pay to change yet.
		expect(
			dialog().queryByRole("button", { name: /Months without pay|A bonus/ }),
		).toBeNull();
		await user.click(dialog().getByRole("button", { name: /was different/ }));
		await user.type(dialog().getByRole("textbox"), "5000");
		await choose(user, "Last month at that salary", /^June/);
		expect(sheet()).toContain("Your months without pay start in July.");
		await add(user);
		expect(lines()).toEqual([
			"Earlier salary January to June, 6 months RM 5,000.00",
			"No pay July to December, 6 months RM 0.00",
		]);
		expect(main()).toContain("No pay, July to December");
		expect(main()).toContain("January's pay for 12 months");
		expect(main()).not.toContain("minimum wage");
	});

	it("names each month once when some were added before Salary had RM0 (#596)", async () => {
		await open([earlier(1, 500_000, 6), unpaid(2, 7, 12)], { salary: 0 });
		expect(lines()).toHaveLength(2);
	});

	it("takes a salary of RM0 while there's other pay all year (#596)", async () => {
		const user = await open([], {
			salary: 0,
			otherPay: [{ id: 1, kind: "commission", amount: 300_000 }],
		});
		await start(user, /was different/);
		await user.type(dialog().getByRole("textbox"), "0");
		await choose(user, "Last month at that salary", /^June/);
		expect(sheet()).not.toContain("Leave at least one month");
		await add(user);
	});

	it("refuses a salary of RM0 that leaves no month with pay", async () => {
		const user = await open([unpaid(1, 1, 6)]);
		await start(user, /will change/);
		await user.type(dialog().getByRole("textbox"), "0");
		await choose(user, "First month at that salary", "July");
		await user.click(dialog().getByRole("button", { name: "Add" }));
		expect(sheet()).toContain("Leave at least one month of the year with pay");
		expect(
			dialog().getByRole("button", { name: /First month at that/ }),
		).toHaveFocus();
	});
});

describe("an allowance for some months (#581)", () => {
	it("adds one, with its kind's usual answers picked", async () => {
		const user = await open();
		await start(user, /An allowance for part of the year/);
		await user.click(dialog().getByRole("button", { name: /Meal allowance/ }));
		const answers = within(
			dialog().getByRole("radiogroup", { name: "Is it taxed?" }),
		);
		expect(answers.getByRole("radio", { name: "No" })).toBeChecked();
		await user.type(dialog().getByRole("textbox"), "150");
		await user.click(dialog().getByRole("button", { name: "Add" }));
		expect(dialog().getByRole("button", { name: /First month/ })).toHaveFocus();
		await choose(user, "First month", "August");
		await choose(user, "Last month", "July");
		expect(sheet()).toContain("Choose the first month or a later one");
		await choose(user, "Last month", "October");
		await add(user);
		expect(main()).toContain(
			"Meal allowance August to October, 3 months RM 150.00",
		);
		// It counts in the first figure and the two months: August is the latest change's month.
		expect(main()).toContain("Your take-home in August");
		expect(
			screen.getByRole("table", { name: "July and August, side by side" }),
		).toBeVisible();
	});

	it("goes back a step at a time, to the choice it came from", async () => {
		const user = await open();
		await start(user, /An allowance for part of the year/);
		await user.click(dialog().getByRole("button", { name: /Parking/ }));
		await user.click(button("Back to the kinds of allowance"));
		await waitFor(() =>
			expect(dialog().getByRole("button", { name: /Parking/ })).toHaveFocus(),
		);
		await user.click(button("Back to the kinds of change"));
		await waitFor(() =>
			expect(
				dialog().getByRole("button", { name: /An allowance for part/ }),
			).toHaveFocus(),
		);
	});

	it("asks only when Salary's own allowance started", async () => {
		const user = await open([], { otherPay: [travel, housing] });
		expect(main()).toContain("Travel allowance Every month, from Salary");
		await start(user, /An allowance on Salary/);
		expect(dialog().getByRole("link", { name: "Salary" })).toHaveAttribute(
			"href",
			"/salary#edit",
		);
		await user.click(dialog().getByRole("radio", { name: "Housing" }));
		expect(dialog().queryByRole("textbox")).toBeNull();
		await user.click(dialog().getByRole("button", { name: "Add" }));
		expect(sheet()).toContain("Choose a month");
		await choose(user, "First month you got it", "September");
		await add(user);
		expect(kept()).toEqual([
			{ type: "start", id: 1, item: 2, kind: "allowance", from: 9 },
		]);
		expect(main()).toContain(
			"Housing September to December. Its amount is on Salary.",
		);
	});

	it("gives the yearly limit, not Salary's monthly one, for an untaxed one", async () => {
		const user = await open();
		await start(user, /An allowance for part of the year/);
		await user.click(dialog().getByRole("button", { name: /Childcare/ }));
		expect(sheet()).toContain("the first RM 3,000.00 a year");
		expect(sheet()).not.toContain("a month (");
	});

	it("closes the first month's form when Salary's last allowance goes in another tab", async () => {
		const user = await open([], { otherPay: [housing] });
		await start(user, /An allowance on Salary/);
		saved({ salary: 600_000, age: 30 });
		act(() => {
			window.dispatchEvent(new StorageEvent("storage", { key: null }));
		});
		await closed();
		await waitFor(() => expect(button("Add a change")).toHaveFocus());
	});

	it("keeps a new change when the list is full only by a removed allowance's", async () => {
		const bonuses = Array.from({ length: 19 }, (_, i) => ({
			type: "once" as const,
			id: i + 1,
			kind: "bonus" as const,
			amount: 100_000,
			month: 5,
		}));
		const user = await open([
			...bonuses,
			{ type: "start", id: 20, item: 7, kind: "meal", from: 4 },
		]);
		await start(user, /A bonus/);
		await user.type(dialog().getByRole("textbox"), "2000");
		await choose(user, "Month it's paid", "June");
		await add(user);
		expect(kept()).toHaveLength(20);
		expect(kept().at(-1)).toMatchObject({ amount: 200_000, month: 6 });
	});

	it("says how the yearly limit was used once part of an untaxed one is taxed", async () => {
		await open([], { otherPay: [travel] });
		expect(main()).toContain(
			"Yours comes to RM 7,200.00 in 2026, so RM 1,200.00 of it is taxed",
		);
	});
});

describe("pay in one month (#582)", () => {
	it("adds a bonus, which the first figure then uses", async () => {
		const user = await open();
		await start(user, /A bonus/);
		expect(sheet()).toContain(
			"paid more than once a year, add it as commission",
		);
		await user.type(dialog().getByRole("textbox"), "6000");
		await choose(user, "Month it's paid", "December");
		await add(user);
		expect(main()).toContain("Your take-home in December");
		expect(Number(figure())).toBeGreaterThan(505_870);
		await user.click(button("SOCSO"));
		expect(main()).toContain("SOCSO isn't taken from the bonus.");
		await user.click(button("PCB"));
		expect(main()).toContain("PCB on a bonus is worked out separately");
	});

	it("puts a month's overtime in place of the usual one, down to nothing", async () => {
		const user = await open([], { otherPay: [overtime] });
		await start(user, /Overtime in one month/);
		expect(sheet()).toContain("It replaces your usual RM 300.00.");
		await user.type(dialog().getByRole("textbox"), "0");
		await choose(user, "Month it's paid", "May");
		await add(user);
		expect(main()).toContain("May, instead of your usual RM 300.00");
		await start(user, /Overtime in one month/);
		await choose(user, "Month it's paid", "May");
		expect(sheet()).toContain("You've already added this for that month.");
	});

	it("says a bonus isn't counted once its month has no pay", async () => {
		const user = await open([
			{ type: "once", id: 2, kind: "bonus", amount: 100_000, month: 3 },
			unpaid(1, 1, 4),
		]);
		expect(main()).toContain(
			"There's no pay that month, so this isn't counted.",
		);
		await start(user, /A bonus/);
		await choose(user, "Month it's paid", "April");
		expect(sheet()).toContain("Choose a month with pay.");
	});

	it("asks before one goes", async () => {
		const user = await open([
			{ type: "once", id: 1, kind: "bonus", amount: 600_000, month: 12 },
		]);
		await user.click(button(/^Edit bonus, December, RM.6,000.00$/));
		await user.click(
			dialog().getByRole("button", { name: "Remove this change" }),
		);
		expect(sheet()).toContain("Remove bonus, December?");
		await user.click(dialog().getByRole("button", { name: "Remove" }));
		await closed();
		expect(kept()).toEqual([]);
	});

	it("offers no more salaries at 6, and still a bonus", async () => {
		const user = await open(
			[1, 2, 3, 4, 5, 6].map((n) => earlier(n, 500_000, n)),
		);
		await user.click(button("Add a change"));
		expect(sheet()).toContain("You've added 6 salaries, the most");
		expect(dialog().queryByRole("button", { name: /salary/i })).toBeNull();
		expect(await axe(document.body)).toHaveNoViolations();
		await user.click(dialog().getByRole("button", { name: /A bonus/ }));
		expect(await axe(document.body)).toHaveNoViolations();
	});
});
