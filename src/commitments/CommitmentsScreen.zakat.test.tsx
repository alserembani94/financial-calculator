// The Zakat row and its sheet (#651): every kind of zakat in one row, Salary's beside them.
// RM 5,000.00 at 30, single: RM 1,035.00 of zakat a year, RM 86.25 a month (PPZ), and RM 4,283.20
// take-home.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, read, text } from "#/design-system/test/text";
import { salaryStorageKey } from "#/salary/storage";
import type { Line } from ".";
import {
	commitmentsStorageKey,
	loadCommitments,
	saveSalaryPaid,
} from "./storage";
import {
	addButton,
	figureOf,
	freshCommitments,
	PAYMENTS,
	pick,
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

type User = ReturnType<typeof userEvent.setup>;

const ZAKAT: Partial<Line> = { kind: "otherPayment", purpose: "zakat" };
const FITRAH: Partial<Line> = {
	...ZAKAT,
	zakatKind: "fitrah",
	amount: 12_000,
	often: "yearly",
};
/** As saved before kinds: "Zakat paid directly". */
const BEFORE: Partial<Line> = { ...ZAKAT, amount: 10_000 };

const editRow = () => screen.getByRole("button", { name: "Edit Zakat" });
const openRow = async (user: User) => {
	await user.click(editRow());
	return sheet();
};
/** The sheet's list, a row each, as it reads. */
const inSheet = () =>
	within(sheet())
		.getAllByRole("listitem")
		.map((row) => read(row));
const sheetFigure = (name: string) =>
	norm(sheet().querySelector(`[data-figure="${name}"]`)?.textContent);
const press = (user: User, name: string | RegExp) =>
	user.click(within(sheet()).getByRole("button", { name }));
/** What's chosen for how often, then how it's paid, once it is. */
const chosen = () =>
	within(sheet())
		.getAllByRole<HTMLInputElement>("radio")
		.filter((radio) => radio.checked)
		.map((radio) => norm(radio.closest("label")?.textContent));

/** Under each zakat whose payment isn't answered, and once under the row. */
const ASKS = "Choose how it's paid. Until then, all of it is counted here.";
const radio = (name: string) => within(sheet()).getByRole("radio", { name });
const SALARY_ROW = `Income (pendapatan) From your salary breakdown ${ASKS} RM 86.25`;

describe("Commitments: the Zakat row", () => {
	it("holds Salary's zakat, counted and never stored", async () => {
		savedSalary({ zakat: true });
		savedLines([{ amount: 70_670 }, { kind: "rent", amount: 90_000 }]);
		const { container } = await visit();
		expect(rows(PAYMENTS)).toEqual([
			"Rent RM 900.00",
			`Zakat Income (pendapatan) ${ASKS} RM 86.25`,
		]);
		expect(total(PAYMENTS)).toBe("RM 986.25");
		// RM 4,283.20 − RM 706.70 − RM 986.25.
		expect(text(figureOf("hero-left"))).toBe("RM 2,590.25");
		expect(JSON.stringify(stored())).not.toMatch(/zakat/i);
		expect(await axe(container)).toHaveNoViolations();

		const user = userEvent.setup();
		const dialog = await openRow(user);
		expect(dialog).toHaveAccessibleName("Zakat you pay");
		expect(inSheet()).toEqual([SALARY_ROW]);
		expect(sheetFigure("zakat-counted")).toBe("RM 86.25");
		// RM 86.25 × 12.
		expect(sheetFigure("zakat-year")).toBe("RM 1,035.00");
		expect(await axe(dialog)).toHaveNoViolations();
		await press(user, "Close");
		await waitFor(() => expect(editRow()).toHaveFocus());
	});

	it("isn't there without any zakat: only the choice in the picker", async () => {
		// RM 2,500.00 is below the nisab: Salary's option is on, and none is due (PM221-1).
		savedSalary({ zakat: true, salary: 250_000 });
		savedLines([{ kind: "rent", amount: 90_000 }]);
		await visit();
		expect(rows(PAYMENTS)).toEqual(["Rent RM 900.00"]);
		expect(screen.queryByText(/zakat/i)).toBeNull();
		await userEvent.setup().click(addButton());
		expect(
			within(sheet()).getByRole("button", { name: "Zakat" }),
		).toBeInTheDocument();
	});

	it("says none is due from Salary below the nisab, beside another kind", async () => {
		savedSalary({ zakat: true, salary: 250_000 });
		savedLines([FITRAH]);
		await visit();
		expect(rows(PAYMENTS)).toEqual(["Zakat Fitrah RM 10.00"]);
		await openRow(userEvent.setup());
		expect(inSheet()).toEqual([
			"Income (pendapatan) None due, below the nisab",
			"Fitrah RM 120.00 a year, counted as RM 10.00 a month RM 10.00",
		]);
	});

	it("keeps the other kinds with Salary's zakat off", async () => {
		savedSalary();
		savedLines([FITRAH, FITRAH]);
		await visit();
		// A kind added twice is named once.
		expect(rows(PAYMENTS)).toEqual(["Zakat Fitrah RM 20.00"]);
		await openRow(userEvent.setup());
		expect(inSheet()).toHaveLength(2);
	});

	it("shows a due month as any payment does, in the sheet and under the main total", async () => {
		savedSalary();
		savedLines([{ ...FITRAH, nextDue: "2026-12" }]);
		await visit();
		expect(
			norm(document.querySelector('[data-note="due-now"]')?.textContent),
		).toBe(
			"Due this month: Zakat fitrah, RM 120.00. Counted above as RM 10.00 a month.",
		);
		await openRow(userEvent.setup());
		expect(inSheet()[0]).toContain("Due this month");
	});
});

describe("Commitments: adding, changing and removing zakat", () => {
	it("adds the first from the picker: the kind, its usual how often, then the list", async () => {
		await visit();
		const user = userEvent.setup();
		await pick(user, "Zakat");
		expect(sheet()).toHaveAccessibleName("Which kind of zakat?");
		const kinds = within(sheet()).getByRole("list");
		expect(
			within(kinds)
				.getAllByRole("button")
				.map((b) => norm(within(b).getAllByText(/./)[0].textContent)),
		).toEqual([
			"Income (pendapatan)",
			"Fitrah",
			"Savings (wang simpanan)",
			"Gold (emas)",
			"Shares and investments (saham)",
			"Digital assets (aset digital)",
			"Business (perniagaan)",
			"Other zakat",
		]);
		expect(await axe(sheet())).toHaveNoViolations();
		// Back goes to the picker, as there's no list yet.
		await press(user, "Back to the kinds of commitment");
		expect(sheet()).toHaveAccessibleName("Add a commitment");
		await press(user, "Zakat");

		await press(user, "Income (pendapatan)");
		expect(chosen()).toEqual(["Every month"]);
		await press(user, "Back to the kinds of zakat");
		await waitFor(() =>
			expect(
				within(sheet()).getByRole("button", { name: "Income (pendapatan)" }),
			).toHaveFocus(),
		);
		await press(user, "Savings (wang simpanan)");
		expect(chosen()).toEqual(["Every year", "I pay it myself"]);
		expect(await axe(sheet())).toHaveNoViolations();

		// Nothing typed: it says so, and saves nothing.
		await press(user, "Save commitment");
		const amount = within(sheet()).getAllByRole("textbox")[0];
		expect(amount).toHaveAccessibleDescription(/./);
		expect(amount).toBeInvalid();
		expect(stored()).toBeNull();
		await user.type(amount, "1200");
		await press(user, "Save commitment");
		expect(sheet()).toHaveAccessibleName("Zakat you pay");
		expect(inSheet()).toEqual([
			"Savings (wang simpanan) RM 1,200.00 a year, counted as RM 100.00 a month RM 100.00",
		]);
		await waitFor(() =>
			expect(
				within(sheet()).getByRole("button", {
					name: "Edit Savings (wang simpanan)",
				}),
			).toHaveFocus(),
		);
		expect(stored()?.lines).toEqual([
			expect.objectContaining({
				purpose: "zakat",
				zakatKind: "savings",
				often: "yearly",
				zakatPaid: "self",
				amount: 120_000,
			}),
		]);
	});

	it("opens the row's list from the picker once there is one, and takes the same kind twice, by name", async () => {
		savedSalary({ zakat: true });
		savedLines([FITRAH]);
		await visit();
		const user = userEvent.setup();
		await pick(user, "Zakat");
		expect(sheet()).toHaveAccessibleName("Zakat you pay");
		await press(user, "Add zakat");
		await press(user, "Fitrah");
		const [amount, name] = within(sheet()).getAllByRole("textbox");
		await user.type(amount, "24");
		await user.type(name, "For my parents");
		await press(user, "Save commitment");
		expect(inSheet()).toEqual([
			SALARY_ROW,
			"Fitrah RM 120.00 a year, counted as RM 10.00 a month RM 10.00",
			"For my parents Fitrah · RM 24.00 a year, counted as RM 2.00 a month RM 2.00",
		]);
		// Salary's RM 86.25 + RM 10.00 + RM 2.00, and RM 1,035.00 + RM 120.00 + RM 24.00.
		expect(sheetFigure("zakat-counted")).toBe("RM 98.25");
		expect(sheetFigure("zakat-year")).toBe("RM 1,179.00");
		await press(user, "Close");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(PAYMENTS)).toEqual([
			`Zakat Income (pendapatan) · Fitrah · For my parents ${ASKS} RM 98.25`,
		]);
	});

	it("zakat pendapatan replaces Salary's, and removing it brings Salary's back", async () => {
		savedSalary({ zakat: true });
		savedLines([
			{
				...ZAKAT,
				zakatKind: "pendapatan",
				zakatPaid: "self",
				amount: 10_000,
			},
			FITRAH,
		]);
		await visit();
		expect(total(PAYMENTS)).toBe("RM 110.00");
		const user = userEvent.setup();
		await openRow(user);
		expect(inSheet()).toHaveLength(2);
		await press(user, "Edit Income (pendapatan)");
		const amount = within(sheet()).getAllByRole("textbox")[0];
		await user.clear(amount);
		await user.type(amount, "150");
		await press(user, "Save changes");
		expect(inSheet()[0]).toBe(
			"Income (pendapatan) Used instead of Salary's RM 86.25 RM 150.00",
		);
		await press(user, "Edit Income (pendapatan)");
		await press(user, "Remove this commitment");
		await press(user, "Remove");
		expect(inSheet()).toEqual([
			SALARY_ROW,
			"Fitrah RM 120.00 a year, counted as RM 10.00 a month RM 10.00",
		]);
		await waitFor(() =>
			expect(
				within(sheet()).getByRole("button", { name: "Add zakat" }),
			).toHaveFocus(),
		);
		expect(stored()?.lines).toHaveLength(1);
	});

	it("closes once the last zakat is removed, as there's no row left", async () => {
		savedLines([FITRAH]);
		await visit();
		const user = userEvent.setup();
		await openRow(user);
		await press(user, "Edit Fitrah");
		await press(user, "Remove this commitment");
		await press(user, "Remove");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(stored()?.lines).toEqual([]);
		await waitFor(() => expect(addButton()).toHaveFocus());
	});

	it("each counts towards the 20: the sheet says the list is full instead of Add zakat", async () => {
		savedLines([
			FITRAH,
			...Array.from({ length: 19 }, () => ({ kind: "rent" as const })),
		]);
		await visit();
		await openRow(userEvent.setup());
		expect(
			within(sheet()).queryByRole("button", { name: "Add zakat" }),
		).toBeNull();
		expect(text(sheet())).toMatch(/You've added 20 lines/);
	});
});

it("Commitments: zakat typed while another tab fills the list goes to the message, and isn't added", async () => {
	savedLines([
		FITRAH,
		...Array.from({ length: 18 }, () => ({ kind: "rent" as const })),
	]);
	await visit();
	const user = userEvent.setup();
	await openRow(user);
	await press(user, "Add zakat");
	await press(user, "Gold (emas)");
	await user.type(within(sheet()).getAllByRole("textbox")[0], "50");
	savedLines([
		FITRAH,
		...Array.from({ length: 19 }, () => ({ kind: "rent" as const })),
	]);
	await press(user, "Save commitment");
	expect(stored()?.lines).toHaveLength(20);
	await waitFor(() =>
		expect(within(sheet()).getByText(/You've added 20 lines/)).toHaveFocus(),
	);
});

describe("Commitments: zakat saved before kinds (#632)", () => {
	it("is kept in the row, asks for its kind, and replaces Salary's until another kind is chosen", async () => {
		savedSalary({ zakat: true });
		savedLines([{ ...BEFORE, name: "PPZ" }]);
		await visit();
		expect(rows(PAYMENTS)).toEqual([
			"Zakat PPZ Choose which kind this is RM 100.00",
		]);
		const user = userEvent.setup();
		await openRow(user);
		expect(inSheet()).toEqual([
			"PPZ Used instead of Salary's RM 86.25 Choose which kind this is RM 100.00",
		]);
		await press(user, "Edit PPZ");
		expect(sheet()).toHaveAccessibleName("Which kind of zakat?");

		// Zakat pendapatan is what Salary's is: nothing more would count.
		await press(user, "Income (pendapatan)");
		expect(text(sheet())).not.toContain("will count as well");
		await press(user, "Back to the kinds of zakat");
		await press(user, "Savings (wang simpanan)");
		expect(text(sheet())).toContain(
			"Zakat from your salary breakdown, RM 86.25 a month, will count as well.",
		);
		// Its amount, how often and name are as saved.
		const [amount, name] = within(sheet()).getAllByRole("textbox");
		expect(norm((amount as HTMLInputElement).value)).toBe("RM 100.00");
		expect(name).toHaveValue("PPZ");
		expect(chosen()).toEqual(["Every month", "I pay it myself"]);
		await press(user, "Save changes");
		expect(inSheet()).toEqual([
			SALARY_ROW,
			"PPZ Savings (wang simpanan) RM 100.00",
		]);
		expect(sheetFigure("zakat-counted")).toBe("RM 186.25");
	});

	it("can be removed without choosing a kind", async () => {
		savedLines([BEFORE]);
		await visit();
		const user = userEvent.setup();
		await openRow(user);
		await press(user, /^Edit/);
		await press(user, "Remove this commitment");
		await press(user, "Remove");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(stored()?.lines).toEqual([]);
	});
});

describe("Commitments: Salary's zakat or your own amount (#652)", () => {
	const OWN: Partial<Line> = {
		...ZAKAT,
		zakatKind: "pendapatan",
		amount: 10_000,
	};
	const openSalary = async (user: User) => {
		await openRow(user);
		await press(user, "Income (pendapatan)");
	};
	const button = (name: string) =>
		within(sheet()).queryByRole("button", { name });

	it("opens Salary's with its figure, a link and no field; typing your own says what it replaces, and can be undone", async () => {
		savedSalary({ zakat: true });
		await visit();
		const user = userEvent.setup();
		await openSalary(user);
		expect(sheet()).toHaveAccessibleName("Income (pendapatan)");
		expect(text(sheet())).toContain("From your salary breakdown RM 86.25");
		expect(
			within(sheet()).getByRole("link", { name: "Change in Salary" }),
		).toHaveAttribute("href", "/salary");
		expect(within(sheet()).queryByRole("textbox")).toBeNull();
		expect(button("Remove this commitment")).toBeNull();
		await waitFor(() => expect(button("Type my own amount")).toHaveFocus());
		expect(await axe(sheet())).toHaveNoViolations();
		// Back to the list, on the row it came from.
		await press(user, "Back to zakat you pay");
		await waitFor(() => expect(button("Income (pendapatan)")).toHaveFocus());
		await press(user, "Income (pendapatan)");

		await press(user, "Type my own amount");
		expect(text(sheet())).toContain(
			"This replaces RM 86.25 a month from your salary breakdown.",
		);
		// Nothing of their own to undo yet.
		expect(button("Use Salary's figure")).toBeNull();
		await press(user, "Cancel");
		await waitFor(() => expect(button("Income (pendapatan)")).toHaveFocus());
		await press(user, "Income (pendapatan)");
		await press(user, "Type my own amount");
		await user.type(within(sheet()).getAllByRole("textbox")[0], "100");
		await user.click(radio("I pay it myself"));
		await press(user, "Save commitment");
		expect(inSheet()).toEqual([
			"Income (pendapatan) Used instead of Salary's RM 86.25 RM 100.00",
		]);
		expect(sheetFigure("zakat-counted")).toBe("RM 100.00");

		// One of their own: no question.
		await press(user, "Edit Income (pendapatan)");
		await press(user, "Use Salary's figure");
		expect(inSheet()).toEqual([SALARY_ROW]);
		await waitFor(() => expect(button("Income (pendapatan)")).toHaveFocus());
		expect(stored()?.lines).toEqual([]);
	});

	it.each([
		[2, "Remove both amounts you typed and use Salary's figure?"],
		[3, "Remove all 3 amounts you typed and use Salary's figure?"],
	])(
		"asks before %i of your own go, and keeps the other kinds",
		async (count, question) => {
			savedSalary({ zakat: true });
			savedLines([FITRAH, ...Array.from({ length: count }, () => OWN)]);
			await visit();
			const user = userEvent.setup();
			await openRow(user);
			// Said once, not on each.
			expect(
				inSheet().filter((row) => row.includes("Used instead")),
			).toHaveLength(1);
			const edits = () =>
				within(sheet()).getAllByRole("button", {
					name: "Edit Income (pendapatan)",
				});
			await user.click(edits()[0]);
			await press(user, "Use Salary's figure");
			const asked = within(sheet()).getByRole("group", { name: question });
			await user.click(
				within(asked).getByRole("button", { name: "Keep mine" }),
			);
			expect(stored()?.lines).toHaveLength(count + 1);
			await press(user, "Use Salary's figure");
			await press(user, "Use Salary's figure");
			expect(inSheet()).toEqual([
				SALARY_ROW,
				"Fitrah RM 120.00 a year, counted as RM 10.00 a month RM 10.00",
			]);
		},
	);

	it("doesn't offer Salary's figure while a line with no kind would still replace it", async () => {
		savedSalary({ zakat: true });
		savedLines([OWN, BEFORE]);
		await visit();
		const user = userEvent.setup();
		await openRow(user);
		await press(user, "Edit Income (pendapatan)");
		expect(text(sheet())).toContain("This replaces RM 86.25 a month");
		expect(button("Use Salary's figure")).toBeNull();
	});

	it.each([
		["with Show zakat off", () => savedSalary()],
		["with no saved salary", () => undefined],
	])(
		"%s, says Salary can estimate it, for zakat pendapatan only",
		async (_, seed) => {
			seed();
			await visit();
			const user = userEvent.setup();
			await pick(user, "Zakat");
			await press(user, "Savings (wang simpanan)");
			expect(within(sheet()).queryByRole("link")).toBeNull();
			await press(user, "Back to the kinds of zakat");
			await press(user, "Income (pendapatan)");
			expect(
				within(sheet()).getByRole("link", {
					name: "Salary can estimate this for you",
				}),
			).toHaveAttribute("href", "/salary");
			expect(text(sheet())).not.toContain("This replaces");
		},
	);

	it("neither replaces nor estimates anything when Salary's is RM 0.00 below the nisab", async () => {
		savedSalary({ zakat: true, salary: 250_000 });
		await visit();
		const user = userEvent.setup();
		await pick(user, "Zakat");
		await press(user, "Income (pendapatan)");
		expect(text(sheet())).not.toMatch(/This replaces|can estimate/);
	});

	it("with the list full, says so instead of Type my own amount", async () => {
		savedSalary({ zakat: true });
		savedLines(Array.from({ length: 20 }, () => ({ kind: "rent" as const })));
		await visit();
		await openSalary(userEvent.setup());
		expect(button("Type my own amount")).toBeNull();
		await waitFor(() =>
			expect(within(sheet()).getByText(/You've added 20 lines/)).toHaveFocus(),
		);
	});

	it.each([
		["turned off", () => savedSalary(), salaryStorageKey],
		["replaced", () => savedLines([OWN]), commitmentsStorageKey],
	])(
		"goes back to the list when Salary's is %s in another tab",
		async (_, change, key) => {
			savedSalary({ zakat: true });
			savedLines([FITRAH]);
			await visit();
			await openSalary(userEvent.setup());
			change();
			act(() => {
				window.dispatchEvent(new StorageEvent("storage", { key }));
			});
			await waitFor(() => expect(button("Add zakat")).toHaveFocus());
			expect(inSheet()).toHaveLength(1);
		},
	);
});

describe("Commitments: how each zakat is paid (#653)", () => {
	const PAYROLL = "Through my employer (from my salary or Form TP1)";

	it("zakat pendapatan can't be saved until it's answered", async () => {
		await visit();
		const user = userEvent.setup();
		await pick(user, "Zakat");
		await press(user, "Income (pendapatan)");
		await user.type(within(sheet()).getAllByRole("textbox")[0], "100");
		await press(user, "Save commitment");
		expect(stored()).toBeNull();
		const group = within(sheet()).getByRole("radiogroup", {
			name: "How is it paid?",
		});
		expect(group).toHaveAccessibleDescription("Please choose how it's paid");
		expect(radio(PAYROLL)).toHaveFocus();
		expect(await axe(sheet())).toHaveNoViolations();
		await user.click(radio(PAYROLL));
		await press(user, "Save commitment");
		expect(stored()?.lines).toEqual([
			expect.objectContaining({ zakatPaid: "payroll" }),
		]);
		expect(inSheet()).toEqual(["Income (pendapatan) RM 100.00"]);
	});

	it("fitrah isn't asked, as the person always pays it", async () => {
		savedLines([FITRAH]);
		await visit();
		expect(rows(PAYMENTS)).toEqual(["Zakat Fitrah RM 10.00"]);
		const user = userEvent.setup();
		await openRow(user);
		await press(user, "Edit Fitrah");
		expect(text(sheet())).not.toContain("How is it paid?");
		await press(user, "Save changes");
		expect(stored()?.lines[0]).not.toHaveProperty("zakatPaid");
	});

	it("Salary's is answered where it's opened, kept beside the lines, and no longer asked", async () => {
		savedSalary({ zakat: true });
		const { unmount } = await visit();
		const user = userEvent.setup();
		await openRow(user);
		await press(user, "Income (pendapatan)");
		await user.click(radio("I pay it myself"));
		expect(stored()).toEqual({ salaryZakat: { paid: "self" } });
		await press(user, "Back to zakat you pay");
		expect(inSheet()).toEqual([
			"Income (pendapatan) From your salary breakdown RM 86.25",
		]);
		unmount();
		await visit();
		expect(rows(PAYMENTS)).toEqual(["Zakat Income (pendapatan) RM 86.25"]);
		await openRow(user);
		await press(user, "Income (pendapatan)");
		// The person pays it, so it can be once a year too (#657).
		expect(chosen()).toEqual(["I pay it myself", "Every month"]);
	});
});

describe("Commitments: zakat lower PCB covers (#654)", () => {
	// RM7,000 a month: PCB RM324.20, Salary's zakat RM130.75, and savings' RM1,200 a year.
	const savings = (zakatPaid: Line["zakatPaid"]): Partial<Line> => ({
		...ZAKAT,
		zakatKind: "savings",
		often: "yearly",
		amount: 120_000,
		zakatPaid,
	});
	const KINDS = "Zakat Income (pendapatan) · Savings (wang simpanan)";

	it("the row shows only what counts and says what's covered, and stays at RM 0.00 when all of it is", async () => {
		savedSalary({ salary: 700_000, zakat: true });
		savedLines([savings("self")]);
		saveSalaryPaid("payroll");
		const { unmount } = await visit();
		expect(rows(PAYMENTS)).toEqual([
			`${KINDS} RM 130.75 more is covered by lower PCB RM 100.00`,
		]);
		const user = userEvent.setup();
		await openRow(user);
		// Each kind in full, then what counts, what's covered, and the year: RM1,569 + RM1,200.
		expect(inSheet()).toEqual([
			"Income (pendapatan) From your salary breakdown RM 130.75",
			"Savings (wang simpanan) RM 1,200.00 a year, counted as RM 100.00 a month RM 100.00",
		]);
		expect(text(sheet())).toContain(
			"Counted a month RM 100.00 Covered by lower PCB RM 130.75 Zakat for the year RM 2,769.00",
		);
		expect(await axe(sheet())).toHaveNoViolations();
		unmount();

		savedLines([savings("payroll")]);
		saveSalaryPaid("payroll");
		await visit();
		expect(rows(PAYMENTS)).toEqual([
			`${KINDS} RM 230.75 is covered by lower PCB RM 0.00`,
		]);
	});

	it("with no saved salary, all of it counts, and the row says what to add", async () => {
		savedLines([savings("payroll")]);
		const { unmount } = await visit();
		expect(rows(PAYMENTS)).toEqual([
			"Zakat Savings (wang simpanan) Add your salary to see how much lower PCB covers. RM 100.00",
		]);
		unmount();
		// Paid by the person, no PCB covers it, so there's nothing a salary would show.
		savedLines([savings("self")]);
		await visit();
		expect(rows(PAYMENTS)).toEqual(["Zakat Savings (wang simpanan) RM 100.00"]);
		await openRow(userEvent.setup());
		expect(text(sheet())).not.toContain("Covered by lower PCB");
	});
});

// #657. "Now" is 10 December 2026.
describe("Commitments: when zakat is due", () => {
	const savings = (more: Partial<Line> = {}): Partial<Line> => ({
		...ZAKAT,
		zakatKind: "savings",
		often: "yearly",
		amount: 120_000,
		zakatPaid: "self",
		...more,
	});
	const dueNow = () => {
		const line = document.querySelector('[data-note="due-now"]');
		return line && norm(line.textContent ?? "");
	};
	const rowDue = () =>
		[...document.querySelectorAll('[data-note="zakat-due"]')].map((line) =>
			norm(line.textContent ?? ""),
		);
	const ISLAMIC =
		"If you follow the Islamic calendar, check this month each year, as it comes about 11 days earlier.";
	const DUE = /Next month it's due \(optional\)$/;
	const due = () => within(sheet()).queryByRole("button", { name: DUE });

	it("the row names only the next, by a short name or its own, and counts the same", async () => {
		savedSalary();
		savedLines([
			savings({ nextDue: "2027-02" }),
			// The same kind and month reads once.
			savings({ nextDue: "2027-02" }),
			savings({ zakatKind: "gold", nextDue: "2027-05" }),
		]);
		const { unmount } = await visit();
		expect(rowDue()).toEqual(["Next: Savings, February 2027"]);
		expect(dueNow()).toBeNull();
		expect(total(PAYMENTS)).toBe("RM 300.00");
		unmount();
		savedLines([savings({ nextDue: "2026-12", name: "For my parents" })]);
		await visit();
		expect(rowDue()).toEqual(["Due this month: For my parents, RM 1,200.00"]);
		// Its month's share, in the month it's due too.
		expect(total(PAYMENTS)).toBe("RM 100.00");
	});

	it("Salary's can be once a year when the person pays it: its yearly figure, its month and the hint", async () => {
		savedSalary({ salary: 510_000, zakat: true });
		saveSalaryPaid("payroll");
		const { unmount } = await visit();
		const user = userEvent.setup();
		await openRow(user);
		await press(user, "Income (pendapatan)");
		expect(chosen()).toEqual([
			"Through my employer (from my salary or Form TP1)",
		]);
		await user.click(radio("I pay it myself"));
		expect(due()).toBeNull();
		await user.click(radio("Every year"));
		expect(due()).toHaveAccessibleDescription(ISLAMIC);
		await user.click(due() as HTMLElement);
		await user.click(
			await screen.findByRole("option", { name: "February 2027" }),
		);
		expect(stored()).toEqual({
			salaryZakat: { paid: "self", often: "yearly", nextDue: "2027-02" },
		});
		expect(due()).toHaveTextContent("February 2027");
		expect(await axe(sheet())).toHaveNoViolations();
		await press(user, "Back to zakat you pay");
		// RM 1,061.70 a year, as Salary shows it; a month is still RM 88.48.
		expect(inSheet()).toEqual([
			"Income (pendapatan) From your salary breakdown · RM 1,061.70 a year · Next in February 2027 RM 88.48",
		]);
		expect(sheetFigure("zakat-year")).toBe("RM 1,061.70");
		unmount();
		await visit();
		expect(rows(PAYMENTS)).toEqual([
			"Zakat Income (pendapatan) Next: Income, February 2027 RM 88.48",
		]);
		// Through the employer, it's every month again, with nothing due.
		await openRow(user);
		await press(user, "Income (pendapatan)");
		await user.click(radio("Through my employer (from my salary or Form TP1)"));
		expect(stored()).toEqual({ salaryZakat: { paid: "payroll" } });
		expect(rowDue()).toEqual([]);
	});

	it("Salary's due month is kept through a change and back, by how often and by who pays; Not set takes it out", async () => {
		savedSalary({ zakat: true });
		const yearly = { paid: "self", often: "yearly" } as const;
		saveSalaryPaid({ ...yearly, nextDue: "2027-02" });
		await visit();
		const user = userEvent.setup();
		await openRow(user);
		await press(user, "Income (pendapatan)");
		// RM 86.25 is a month's, so the year's is beside it.
		expect(text(sheet())).toContain(
			"RM 1,035.00 a year, counted as RM 86.25 a month",
		);
		const kept = () => loadCommitments().salaryPaid;
		await user.click(radio("Every month"));
		expect(kept()).toBe("self");
		await user.click(radio("Every year"));
		expect(kept()).toEqual({ ...yearly, nextDue: "2027-02" });
		await user.click(radio("Through my employer (from my salary or Form TP1)"));
		expect(kept()).toBe("payroll");
		await user.click(radio("I pay it myself"));
		expect(kept()).toEqual({ ...yearly, nextDue: "2027-02" });
		await user.click(due() as HTMLElement);
		await user.click(await screen.findByRole("option", { name: "Not set" }));
		expect(kept()).toEqual(yearly);
		await user.click(radio("Every month"));
		await user.click(radio("Every year"));
		expect(kept()).toEqual(yearly);
	});

	it("the hint shows by a yearly zakat's due month only", async () => {
		savedLines([savings()]);
		await visit();
		const user = userEvent.setup();
		await openRow(user);
		await press(user, "Edit Savings (wang simpanan)");
		expect(due()).toHaveAccessibleDescription(ISLAMIC);
		await user.click(radio("Every 6 months"));
		expect(due()).not.toHaveAccessibleDescription(ISLAMIC);
	});

	it("under the main total, each is its own payment, and lower PCB's share is said", async () => {
		// RM7,000 a month: PCB RM324.20. Savings' share a month is RM100.
		savedSalary({ salary: 700_000 });
		savedLines([savings({ nextDue: "2026-12", zakatPaid: "payroll" })]);
		const first = await visit();
		expect(dueNow()).toBe(
			"Due this month: Zakat on savings, RM 1,200.00. Lower PCB covers some or all of this.",
		);
		first.unmount();
		// With Salary's, once a year (RM1,569), and another payment.
		savedSalary({ salary: 700_000, zakat: true });
		const others: Partial<Line>[] = [
			{
				kind: "insurance",
				amount: 39_000,
				often: "quarterly",
				nextDue: "2026-12",
			},
			savings({ nextDue: "2026-12", zakatPaid: "payroll" }),
		];
		savedLines(others);
		saveSalaryPaid({ paid: "self", often: "yearly", nextDue: "2026-12" });
		const second = await visit();
		// RM390 + RM1,569 + RM1,200.
		expect(dueNow()).toBe(
			"Due this month: 3 payments, RM 3,159.00 in all. Lower PCB covers some or all of the zakat.",
		);
		second.unmount();
		// Salary's alone, paid by the person.
		savedLines([]);
		saveSalaryPaid({ paid: "self", often: "yearly", nextDue: "2026-12" });
		await visit();
		expect(dueNow()).toBe(
			"Due this month: Zakat on income, RM 1,569.00. Counted above as RM 130.75 a month.",
		);
	});

	it("Salary's month goes round once it's gone by, in its picker too", async () => {
		savedSalary({ zakat: true });
		saveSalaryPaid({ paid: "self", often: "yearly", nextDue: "2026-02" });
		await visit();
		const user = userEvent.setup();
		await openRow(user);
		await press(user, "Income (pendapatan)");
		expect(due()).toHaveTextContent("February 2027");
	});

	it("says nothing of lower PCB when what's due isn't covered by it", async () => {
		// RM2,500 a month: no PCB.
		savedSalary({ salary: 250_000 });
		savedLines([savings({ nextDue: "2026-12", zakatPaid: "payroll" })]);
		const { unmount } = await visit();
		expect(dueNow()).toBe(
			"Due this month: Zakat on savings, RM 1,200.00. Counted above as RM 100.00 a month.",
		);
		unmount();
		// PCB covers Salary's, through the employer; the person pays the one due.
		savedSalary({ salary: 700_000, zakat: true });
		savedLines([savings({ nextDue: "2026-12" })]);
		saveSalaryPaid("payroll");
		await visit();
		expect(dueNow()).toBe(
			"Due this month: Zakat on savings, RM 1,200.00. Counted above as RM 100.00 a month.",
		);
	});
});
