// "Add other pay" on Salary (#567, #569): what a person does with the list and the sheet, where
// focus goes, and the card about overtime and commission. The rules are other-pay-form.test.ts's.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { OtherPay } from "#/breakdown";
import { text } from "#/design-system/test/text";
import { dropUnsaved, readUnsaved } from "#/prefill/unsaved";
import { visit } from "#/site/test/visit";
import { salaryStorageKey } from "./storage";
import { freshSalary, saved } from "./test/salary-screen";

freshSalary();

vi.mock("#/devtools", () => ({ default: () => null }));

afterEach(() => {
	dropUnsaved();
	sessionStorage.clear();
});

const MEAL: OtherPay = {
	id: 1,
	kind: "meal",
	amount: 20_000,
	epf: true,
	taxed: false,
};
const OVERTIME: OtherPay = { id: 2, kind: "overtime", amount: 30_000 };
const stored = () =>
	JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null").otherPay;

const open = async (otherPay: readonly OtherPay[] = [], path = "/salary") => {
	saved({ otherPay });
	await visit(path);
	const user = userEvent.setup();
	// A return visit's form is closed on a narrow window.
	await user.click(
		within(screen.getByRole("main")).getByRole("button", {
			name: /^(Edit details|Edit butiran)$/,
		}),
	);
	return user;
};
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const dialog = () => screen.getByRole("dialog");
const inSheet = (name: string | RegExp) =>
	within(dialog()).getByRole("button", { name });
const closed = () =>
	waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
const chosen = (question: string) =>
	within(
		within(dialog()).getByRole("radiogroup", { name: question }),
	).getByRole("radio", { checked: true });
const figure = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`)?.getAttribute("data-sen");

describe("Adding other pay (#567)", () => {
	it("adds an allowance with its usual answers, saves it, and goes back to Add", async () => {
		const user = await open();
		await user.click(button("Add other pay"));
		expect(dialog()).toHaveAccessibleName("What do you get every month?");
		expect(text(dialog())).toContain(
			"Leave out claims for money you spent, and any yearly bonus.",
		);
		await user.click(inSheet("Travel allowance"));
		expect(dialog()).toHaveAccessibleName("Add travel allowance");
		const amount = within(dialog()).getByRole("textbox", {
			name: "Travel allowance a month",
		});
		await waitFor(() => expect(amount).toHaveFocus());
		expect(chosen("Is EPF taken from this?")).toHaveAccessibleName("No");
		expect(chosen("Is it taxed?")).toHaveAccessibleName("Yes");
		expect(text(dialog())).toContain(
			"LHDN doesn't tax the first RM 500.00 a month (RM 6,000.00 a year) of an allowance for official duties.",
		);
		await user.type(amount, "600");
		await user.click(
			within(
				within(dialog()).getByRole("radiogroup", { name: "Is it taxed?" }),
			).getByRole("radio", { name: "No" }),
		);
		await user.click(inSheet("Add"));
		await closed();
		await waitFor(() => expect(button("Add other pay")).toHaveFocus());
		const list = screen.getByRole("region", {
			name: "Other pay you get every month",
		});
		expect(text(list)).toContain(
			"No EPF, SOCSO or EIS. Taxed above RM 500.00 RM 600.00",
		);
		expect(stored()).toEqual([
			{ id: 1, kind: "travel", amount: 60_000, epf: false, taxed: false },
		]);
		// Used up: the picker no longer offers it.
		await user.click(button("Add other pay"));
		expect(inSheet("Meal allowance")).toBeInTheDocument();
		expect(
			within(dialog()).queryByRole("button", { name: "Travel allowance" }),
		).toBeNull();
	});

	it("lists an allowance under the person's own name, and opens it again as it was left", async () => {
		const user = await open();
		await user.click(button("Add other pay"));
		await user.click(inSheet("Another allowance"));
		await user.type(
			within(dialog()).getByRole("textbox", { name: "Allowance a month" }),
			"150",
		);
		await user.click(
			within(
				within(dialog()).getByRole("radiogroup", {
					name: "Is EPF taken from this?",
				}),
			).getByRole("radio", { name: "No" }),
		);
		await user.type(
			within(dialog()).getByRole("textbox", { name: "Name (optional)" }),
			"Shift",
		);
		await user.click(inSheet("Add"));
		await closed();
		expect(button(/^Edit Shift, RM\s150\.00$/)).toHaveTextContent("Shift");
		await user.click(button(/^Edit Shift, RM\s150\.00$/));
		expect(
			within(dialog()).getByRole("textbox", { name: "Name (optional)" }),
		).toHaveValue("Shift");
		expect(
			within(dialog()).getByRole("textbox", { name: "Allowance a month" }),
		).toHaveValue("RM\u00a0150.00");
		expect(chosen("Is EPF taken from this?")).toHaveAccessibleName("No");
		await user.click(inSheet("Cancel"));
		await closed();
	});

	it("adds nothing when the sheet is closed halfway, and Back returns to the kind", async () => {
		const user = await open();
		await user.click(button("Add other pay"));
		await user.click(inSheet("Another allowance"));
		await user.click(inSheet("Back to the kinds of pay"));
		expect(inSheet("Another allowance")).toHaveFocus();
		await user.click(inSheet("Another allowance"));
		await user.type(
			within(dialog()).getByRole("textbox", { name: "Allowance a month" }),
			"100",
		);
		await user.keyboard("{Escape}");
		await closed();
		expect(stored()).toEqual([]);
		expect(
			screen.queryByRole("button", { name: /^Edit allowance/ }),
		).toBeNull();
	});

	it("asks for an amount before it saves", async () => {
		const user = await open();
		await user.click(button("Add other pay"));
		await user.click(inSheet("Meal allowance"));
		expect(text(dialog())).not.toContain("Enter the amount");
		await user.click(inSheet("Add"));
		expect(text(dialog())).toContain("Enter the amount");
		const amount = within(dialog()).getByRole("textbox");
		expect(amount).toHaveFocus();
		await user.type(amount, "100000.01");
		expect(text(dialog())).toContain("Enter an amount up to RM100,000");
	});

	it("says the list is full in place of the button, and focus goes there", async () => {
		const others = [3, 4, 5, 6, 7].map(
			(id): OtherPay => ({ ...MEAL, id, kind: "allowance" }) as OtherPay,
		);
		const user = await open([
			MEAL,
			OVERTIME,
			...others,
			{ ...MEAL, id: 8, kind: "travel" } as OtherPay,
			{ ...MEAL, id: 9, kind: "parking" } as OtherPay,
			{ ...MEAL, id: 10, kind: "childcare" } as OtherPay,
		]);
		await user.click(button("Add other pay"));
		await user.click(inSheet("Commission"));
		await user.type(within(dialog()).getByRole("textbox"), "50");
		await user.click(inSheet("Add"));
		await closed();
		const full = screen.getByText(/^You've added every kind of pay/);
		await waitFor(() => expect(full).toHaveFocus());
		expect(screen.queryByRole("button", { name: "Add other pay" })).toBeNull();
	});
});

describe("Changing other pay (#567)", () => {
	it("edits one in place and goes back to it", async () => {
		const user = await open([MEAL, OVERTIME]);
		await user.click(button(/^Edit meal allowance, RM\s200\.00$/));
		expect(dialog()).toHaveAccessibleName("Edit meal allowance");
		const amount = within(dialog()).getByRole("textbox");
		await user.clear(amount);
		await user.type(amount, "250");
		await user.click(inSheet("Save changes"));
		await closed();
		await waitFor(() =>
			expect(button(/^Edit meal allowance, RM\s250\.00$/)).toHaveFocus(),
		);
		expect(stored()).toEqual([{ ...MEAL, amount: 25_000 }, OVERTIME]);
	});

	it("asks before it removes one, then goes to the next, and to Add after the last", async () => {
		const user = await open([MEAL, OVERTIME]);
		await user.click(button(/^Edit meal allowance/));
		await user.click(inSheet("Remove meal allowance"));
		expect(
			within(dialog()).getByRole("group", {
				name: /^Remove meal allowance, RM\s200\.00\?$/,
			}),
		).toBeInTheDocument();
		await user.click(inSheet("Remove"));
		await closed();
		await waitFor(() => expect(button(/^Edit overtime/)).toHaveFocus());
		expect(stored()).toEqual([OVERTIME]);
		await user.click(button(/^Edit overtime/));
		await user.click(inSheet("Remove overtime"));
		await user.click(inSheet("Remove"));
		await closed();
		await waitFor(() => expect(button("Add other pay")).toHaveFocus());
		expect(stored()).toEqual([]);
	});

	const elsewhere = (otherPay: readonly OtherPay[]) => {
		saved({ otherPay });
		act(() => {
			window.dispatchEvent(
				new StorageEvent("storage", { key: salaryStorageKey }),
			);
		});
	};

	it.each<[string, readonly OtherPay[]]>([
		["removed it", []],
		// The first free id is used again, so another kind can come to have it.
		[
			"put another kind under its id",
			[{ ...MEAL, kind: "parking" } as OtherPay],
		],
	])("closes an open form when another tab has %s", async (_, otherPay) => {
		const user = await open([MEAL]);
		await user.click(button(/^Edit meal allowance/));
		elsewhere(otherPay);
		await closed();
		await waitFor(() => expect(button("Add other pay")).toHaveFocus());
	});

	it("closes the form of one allowance when another tab has kept only the other", async () => {
		const first = { ...MEAL, kind: "allowance", name: "Shift" } as OtherPay;
		const second = { ...first, id: 2, name: "Phone" } as OtherPay;
		const user = await open([first, second]);
		await user.click(button(/^Edit Shift/));
		elsewhere([second]);
		await closed();
	});

	it("closes the picker once another tab has used up every kind", async () => {
		const user = await open();
		await user.click(button("Add other pay"));
		const kinds = ["travel", "meal", "parking", "childcare"];
		const others = Array.from({ length: 5 }, () => "allowance");
		elsewhere([
			...[...kinds, ...others].map(
				(kind, i) => ({ ...MEAL, id: i + 3, kind }) as OtherPay,
			),
			{ ...OVERTIME, id: 1 },
			{ ...OVERTIME, id: 2, kind: "commission" } as OtherPay,
		]);
		await closed();
		await waitFor(() =>
			expect(screen.getByText(/^You've added every kind of pay/)).toHaveFocus(),
		);
	});

	it("closes a form to add a kind another tab has used up", async () => {
		const user = await open();
		await user.click(button("Add other pay"));
		await user.click(inSheet("Meal allowance"));
		elsewhere([MEAL]);
		await closed();
		await waitFor(() => expect(button("Add other pay")).toHaveFocus());
	});

	it("keeps pay added while a link's details show with them, and saves both (#565)", async () => {
		await visit("/salary#gross=6000&age=30&status=single");
		const user = userEvent.setup();
		const edit = within(screen.getByRole("main")).queryByRole("button", {
			name: "Edit details",
		});
		if (edit) await user.click(edit);
		await user.click(button("Add other pay"));
		await user.click(inSheet("Meal allowance"));
		await user.type(within(dialog()).getByRole("textbox"), "200");
		await user.click(inSheet("Add"));
		await closed();
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		expect(readUnsaved()?.otherPay).toEqual([MEAL]);
		await user.click(button("Save as my details"));
		expect(stored()).toEqual([MEAL]);
	});
});

describe("Overtime and commission (#569)", () => {
	it("asks only for a usual month's amount, then shows take-home without it", async () => {
		const user = await open();
		expect(figure("take-home-without")).toBeUndefined();
		await user.click(button("Add other pay"));
		await user.click(inSheet("Overtime"));
		expect(within(dialog()).queryByRole("radiogroup")).toBeNull();
		expect(text(dialog())).toContain("A yearly bonus doesn't go here.");
		await user.type(
			within(dialog()).getByRole("textbox", {
				name: "Overtime in a usual month",
			}),
			"300",
		);
		await user.click(inSheet("Add"));
		await closed();
		expect(
			screen.getByRole("heading", { name: "Overtime can change each month" }),
		).toBeInTheDocument();
		// RM 5,300.00 less EPF 550.00, SOCSO, EIS and PCB 113.00 is 4,560.90; RM 5,000.00's
		// take-home is 4,283.20 (tests/other-pay.test.ts).
		expect(figure("take-home")).toBe("456090");
		expect(figure("take-home-without")).toBe("428320");
		expect(figure("take-home-difference")).toBe("27770");
	});

	it("gives the difference without a minus when a small amount leaves a little less", async () => {
		// RM 30.00 on RM 4,250.00 crosses the RM 35,000 rebate's limit.
		saved({ salary: 425_000, otherPay: [{ ...OVERTIME, amount: 3_000 }] });
		await visit("/salary");
		expect(figure("take-home")).toBe("369760");
		expect(figure("take-home-without")).toBe("370270");
		expect(figure("take-home-difference")).toBe("510");
	});

	it("shows no such card for an allowance alone", async () => {
		await open([MEAL]);
		expect(figure("other-pay")).toBe("20000");
		expect(figure("take-home-without")).toBeUndefined();
	});
});

it("is in Malay on the Malay page, with no accessibility violations", async () => {
	const user = await open([MEAL, OVERTIME], "/ms/salary");
	const main = screen.getByRole("main");
	expect(
		screen.getByRole("region", {
			name: "Elaun dan bayaran tambahan setiap bulan",
		}),
	).toBeInTheDocument();
	expect(
		screen.getByRole("heading", {
			name: "Bayaran kerja lebih masa boleh berubah setiap bulan",
		}),
	).toBeInTheDocument();
	expect(text(main)).toContain("Gaji bersih tanpa bayaran kerja lebih masa");
	expect(await axe(main)).toHaveNoViolations();
	await user.click(button("Tambah bayaran tambahan"));
	expect(dialog()).toHaveAccessibleName(
		"Apakah yang anda terima setiap bulan?",
	);
	expect(await axe(dialog())).toHaveNoViolations();
	await user.click(inSheet("Elaun lain"));
	expect(dialog()).toHaveAccessibleName("Tambah elaun");
	expect(chosen("Adakah bayaran ini dikenakan cukai?")).toHaveAccessibleName(
		"Ya",
	);
	expect(await axe(dialog())).toHaveNoViolations();
	await user.keyboard("{Escape}");
	await closed();
	await user.click(button(/^Edit elaun makan, RM\s200\.00$/));
	expect(inSheet("Buang elaun makan")).toBeInTheDocument();
});
