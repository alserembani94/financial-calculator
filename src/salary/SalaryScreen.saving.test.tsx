// What the Salary screen saves on the device: return visits, the age note, clearing, and another tab
// (#454, #504).

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderInApp } from "#/design-system/test/render";
import { stubResizableWidth } from "#/design-system/test/width";
import { SalaryScreen } from "./SalaryScreen";
import { clearSaved } from "./shared/test/clear-saved";
import { salaryStorageKey } from "./storage";
import {
	ageBox,
	freshSalary,
	salaryBox,
	saved,
	takeHome,
	wait,
} from "./test/salary-screen";

freshSalary();

describe("Salary screen: on the device", () => {
	it("a return visit opens collapsed on the summary, with the breakdown", () => {
		saved({ status: "married-spouse-working", children: 2 });
		renderInApp(<SalaryScreen />);
		expect(
			screen.getByText(
				/RM\s5,000\.00 a month · age 30 · Married, spouse works · 2 children/,
			),
		).toBeInTheDocument();
		expect(
			screen.getByText("Using the details saved on this device."),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("textbox", { name: "Monthly salary" }),
		).toBeNull();
		expect(takeHome()).toBeInTheDocument();
	});

	it("never works out a breakdown from saved Details that fail their check", () => {
		saved({ salary: -100, status: "constructor" });
		renderInApp(<SalaryScreen />);
		expect(takeHome()).toBeNull();
		expect(salaryBox()).toHaveValue("");
	});

	it("clears the device and the form at once, keeping appearance and motion", async () => {
		saved();
		localStorage.setItem("petawang-theme", "dark");
		localStorage.setItem(
			"petawang-commitments",
			JSON.stringify({ lines: [{ id: 1, kind: "rent", amount: 80000 }] }),
		);
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		const record = localStorage.getItem(salaryStorageKey);
		await user.click(
			screen.getByRole("button", { name: "Clear saved details" }),
		);
		// First, the inline question names what goes and what stays (#223, copy §11), and Keep has
		// focus: nothing is cleared yet.
		const question = screen.getByRole("group", {
			name: "This clears everything Petawang keeps about you on this device: your salary, pay changes, savings, commitments, tax reliefs, what you own, how Your map's tiles are arranged and Simulator settings. Language and display settings stay.",
		});
		const keep = within(question).getByRole("button", { name: "Keep" });
		await waitFor(() => expect(keep).toHaveFocus());
		expect(localStorage.getItem(salaryStorageKey)).toBe(record);
		// Keep leaves everything, and focus goes back to Clear saved details.
		await user.click(keep);
		expect(screen.queryByRole("group", { name: /^This clears/ })).toBeNull();
		await waitFor(() =>
			expect(
				screen.getByRole("button", { name: "Clear saved details" }),
			).toHaveFocus(),
		);
		expect(localStorage.getItem(salaryStorageKey)).toBe(record);
		expect(localStorage.getItem("petawang-commitments")).not.toBeNull();
		// Asked again, Clear saved details clears.
		await clearSaved(user);
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		// All personal data, the commitments list with it (spec #205, PM218-1).
		expect(localStorage.getItem("petawang-commitments")).toBeNull();
		expect(localStorage.getItem("petawang-theme")).toBe("dark");
		expect(salaryBox()).toHaveValue("");
		expect(takeHome()).toBeNull();
		await waitFor(() =>
			expect(document.activeElement?.textContent).toMatch(
				/Cleared from this device/,
			),
		);
		expect(
			screen.queryByRole("button", { name: "Clear saved details" }),
		).toBeNull();
	});

	it("saves what's typed, without the year", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.type(salaryBox(), "5000");
		await user.type(ageBox(), "30");
		await waitFor(() =>
			expect(
				JSON.parse(localStorage.getItem(salaryStorageKey) ?? "{}"),
			).toMatchObject({ salary: 500000, age: 30, status: "single" }),
		);
		expect(localStorage.getItem(salaryStorageKey)).not.toMatch(/year/);
	});

	it("works with storage blocked, says so, and offers no Clear", async () => {
		vi.stubGlobal("localStorage", {
			getItem: () => null,
			setItem: () => {
				throw new Error("blocked");
			},
			removeItem: () => {},
		});
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		expect(
			screen.getByText(/This browser isn't letting Petawang keep it/),
		).toBeInTheDocument();
		await user.type(salaryBox(), "5000");
		await user.type(ageBox(), "30");
		await waitFor(() => expect(takeHome()).toBeInTheDocument());
		expect(
			screen.queryByRole("button", { name: "Clear saved details" }),
		).toBeNull();
	});

	it("shows the age note after 6 months, and Edit your age focuses age", async () => {
		saved({ savedOn: "2026-01-01" });
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		expect(
			screen.getByText("You saved these details on 1 January 2026"),
		).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Edit your age" }));
		await waitFor(() => expect(ageBox()).toHaveFocus());
		await user.tab();
		expect(screen.queryByText(/You saved these details/)).toBeNull();
	});
});

const stored = () =>
	JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null") as Record<
		string,
		unknown
	> | null;

describe("Salary screen: what's saved", () => {
	it("an invalid value keeps its last valid saved value", async () => {
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		await user.clear(salaryBox());
		await user.type(salaryBox(), "-300");
		await user.click(
			screen.getByRole("radio", { name: /Divorced or widowed/ }),
		);
		await waitFor(() =>
			expect(stored()).toMatchObject({
				salary: 500000,
				status: "divorced-or-widowed",
			}),
		);
	});

	it("the age note goes once the age is changed", async () => {
		saved({ savedOn: "2026-01-01" });
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.click(screen.getByRole("button", { name: "Edit your age" }));
		await waitFor(() => expect(ageBox()).toHaveFocus());
		await user.clear(ageBox());
		await user.type(ageBox(), "31");
		await waitFor(() =>
			expect(screen.queryByText(/You saved these details/)).toBeNull(),
		);
		await waitFor(() => expect(stored()).toMatchObject({ age: 31 }));
	});

	it("after Clear, quick typing never saves the cleared values again", async () => {
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await clearSaved(user);
		await user.type(salaryBox(), "-6");
		expect(stored()?.salary ?? null).not.toBe(500000);
		await wait(400);
		expect(stored()).toMatchObject({ salary: null, age: null });
	});
});

describe("Salary screen: the age confirmed", () => {
	it("confirming the age through Edit your age saves today's date, so the note doesn't return", async () => {
		saved({ savedOn: "2026-01-01" });
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.click(screen.getByRole("button", { name: "Edit your age" }));
		await waitFor(() => expect(ageBox()).toHaveFocus());
		await user.tab();
		await waitFor(() => expect(stored()?.savedOn).not.toBe("2026-01-01"));
		expect(stored()).toMatchObject({ age: 30, salary: 500000 });
	});
});

describe("Salary screen: the Cleared note stays through the edits after a clear (#454)", () => {
	it("keeps 'Cleared from this device' while the form is filled in again, until Done", async () => {
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await clearSaved(user);
		const note = await screen.findByText("Cleared from this device");
		// The first edits used to take the note away, and the form moved up under the cursor.
		await user.type(salaryBox(), "5000");
		await user.type(ageBox(), "30");
		await user.click(
			screen.getByRole("radio", { name: /Married, spouse works/ }),
		);
		// The children count too (CR454-3).
		await user.click(screen.getByRole("button", { name: /Increase/ }));
		expect(
			screen.getByRole("textbox", { name: "Children under 18" }),
		).toHaveValue("1");
		expect(note).toBeInTheDocument();
		expect(screen.getByText("Cleared from this device")).toBe(note);
		// On a phone, leaving the card keeps it too: what's below would move up (CR454-1).
		const card = note.closest("section");
		for (let i = 0; i < 40 && card?.contains(document.activeElement); i++)
			await user.tab();
		expect(card?.contains(document.activeElement)).toBe(false);
		expect(screen.getByText("Cleared from this device")).toBe(note);
		// Done closes the form, and the note goes with it.
		await user.click(await screen.findByRole("button", { name: "Done" }));
		expect(screen.queryByText("Cleared from this device")).toBeNull();
	});

	it("on a wide screen, with no Done, keeps it through the edits and the save, until focus leaves the card (CR454-1)", async () => {
		stubResizableWidth(true);
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await clearSaved(user);
		const note = await screen.findByText("Cleared from this device");
		const card = note.closest("section");
		await user.type(salaryBox(), "5000");
		await user.type(ageBox(), "30");
		// Saved again, quietly: the note stays while focus is in the card.
		await waitFor(() =>
			expect(localStorage.getItem(salaryStorageKey)).toContain(
				'"salary":500000',
			),
		);
		await screen.findByRole("button", { name: "Clear saved details" });
		expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
		expect(screen.getByText("Cleared from this device")).toBe(note);
		// Moving within the card keeps it.
		await user.click(screen.getByRole("radio", { name: "Single" }));
		expect(screen.getByText("Cleared from this device")).toBe(note);
		// Tabbing out of the card ends it.
		for (let i = 0; i < 40 && card?.contains(document.activeElement); i++)
			await user.tab();
		expect(card?.contains(document.activeElement)).toBe(false);
		expect(screen.queryByText("Cleared from this device")).toBeNull();
	});

	it("on a wide screen, a press outside the card ends it only once the press is released (QA454-1)", async () => {
		stubResizableWidth(true);
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await clearSaved(user);
		const note = await screen.findByText("Cleared from this device");
		const card = note.closest("section");
		// Pressed: focus leaves the card, and the note stays, so nothing moves under the pointer.
		await user.pointer({ keys: "[MouseLeft>]", target: document.body });
		expect(card?.contains(document.activeElement)).toBe(false);
		expect(screen.getByText("Cleared from this device")).toBe(note);
		// Released: the click has gone through, and the note goes.
		await user.pointer({ keys: "[/MouseLeft]", target: document.body });
		await waitFor(() =>
			expect(screen.queryByText("Cleared from this device")).toBeNull(),
		);
	});

	it("keeps the heading row at the button's height on a phone, so Done appearing doesn't move the form (QA454-2)", async () => {
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await clearSaved(user);
		const row = screen.getByRole("heading", {
			name: "Your details",
		}).parentElement;
		expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
		expect(row).toHaveClass("min-h-12");
	});
});

describe("what's typed last, and another tab (#504)", () => {
	const elsewhere = (value: string | null) =>
		act(() => {
			if (value === null) localStorage.removeItem(salaryStorageKey);
			else localStorage.setItem(salaryStorageKey, value);
			window.dispatchEvent(
				new StorageEvent("storage", {
					key: salaryStorageKey,
					storageArea: localStorage,
				}),
			);
		});
	const retype = async (box: HTMLElement, value: string) => {
		const user = userEvent.setup();
		await user.clear(box);
		await user.type(box, value);
		return user;
	};
	const open = async () => {
		const user = userEvent.setup();
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
	};

	it("saves a salary as soon as its field is left", async () => {
		saved();
		renderInApp(<SalaryScreen />);
		await open();
		const user = await retype(salaryBox(), "6000");
		await user.tab();
		expect(stored()).toMatchObject({ salary: 600_000, age: 30 });
	});

	it("saves a salary typed just before the page is left, with the field still in use", async () => {
		saved();
		const { unmount } = renderInApp(<SalaryScreen />);
		await open();
		await retype(salaryBox(), "6000");
		unmount();
		expect(stored()).toMatchObject({ salary: 600_000, age: 30 });
	});

	it("keeps the last valid salary when the page is left on one that isn't", async () => {
		saved();
		const { unmount } = renderInApp(<SalaryScreen />);
		await open();
		await retype(salaryBox(), "-6");
		unmount();
		expect(stored()).toMatchObject({ salary: 500_000 });
	});

	it("empties when another tab clears the details, and an edit brings none of them back", async () => {
		saved();
		renderInApp(<SalaryScreen />);
		await elsewhere(null);
		expect(salaryBox()).toHaveValue("");
		expect(ageBox()).toHaveValue("");
		await retype(ageBox(), "31");
		await wait(400);
		expect(stored()).toMatchObject({ salary: null, age: 31 });
	});

	it("shows what another tab saved, and keeps a salary still being typed", async () => {
		saved();
		renderInApp(<SalaryScreen />);
		await open();
		await retype(salaryBox(), "7000");
		await elsewhere(JSON.stringify({ ...stored(), salary: 550_000, age: 41 }));
		expect(ageBox()).toHaveValue("41");
		await wait(400);
		expect(stored()).toMatchObject({ salary: 700_000, age: 41 });
	});
});
