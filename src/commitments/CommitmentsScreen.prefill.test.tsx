// Commitments from a prefilled link (#229, spec #205 stories 70 to 75, decided on #193): the page
// rendered in the app through the router, opened at an address with a link after its `#`. Every
// expected word is typed here from docs/research/commitments-copy.md §13 and the band's words
// (#180), never imported from the wording modules, so a change of wording fails a test.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { dropUnsaved, readUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import type { Line } from "./index";
import { clearCommitments, commitmentsStorageKey } from "./storage";

vi.mock("#/devtools", () => ({ default: () => null }));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clear();
	clearCommitments();
	dropUnsaved();
	localStorage.clear();
	sessionStorage.clear();
});

const norm = (value: string) => value.replace(/\s+/g, " ").trim();

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

/** Saved Salary details: RM 5,000.00 at 30, single: RM 4,268.20 take-home on 2026 rules. */
const SALARY = {
	salary: 500_000,
	age: 30,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-06-05",
	savingsNow: null,
	savingsType: "conventional",
};
const savedSalary = () =>
	localStorage.setItem(salaryStorageKey, JSON.stringify(SALARY));
const SAVED_LINES: Line[] = [
	{
		id: 1,
		kind: "car",
		amount: 70_670,
		name: "Myvi",
		enteredIn: "2026-11",
		monthsLeft: 40,
	},
	{ id: 2, kind: "rent", amount: 90_000, name: "", enteredIn: "2026-11" },
];
const savedLines = (record: Record<string, unknown> = {}) =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({ lines: SAVED_LINES, ...record }),
	);
const storedText = () => localStorage.getItem(commitmentsStorageKey);
const stored = () =>
	JSON.parse(storedText() ?? "null") as {
		lines: Line[];
		guarantor?: string;
	} | null;

const TITLE = "These details came from a link";
const LINE_COMMITMENTS =
	"This page shows commitments from a link. They aren't saved yet.";
const REPLACE_NOTE = "Saving replaces your whole commitments list.";
const LINE_NEW =
	"They aren't saved yet. If you save them, they stay on this device. The year isn't saved.";
const LINE_REPLACE =
	"They aren't saved yet. Replacing your saved details also clears anything this link didn't include. The year isn't saved.";
const UNUSABLE = "Some values in the link couldn't be used.";
const BLOCKED =
	"This browser isn't letting Petawang keep details, so these go when you close it.";
const SAVED_DONE = "Saved as your details on this device";
const SAVED_NOTE = "Saved on this device.";

const band = () => screen.queryByRole("region", { name: TITLE });
const bandText = () => {
	const region = band();
	if (!region) return [];
	return [...region.querySelectorAll("h2, p, button, a")].map((node) =>
		norm(node.textContent ?? ""),
	);
};
const button = (name: string) => screen.queryByRole("button", { name });
const list = (name: string) => screen.queryByRole("region", { name });
/** A list's rows as they read: the name, any facts, and the amount, without the CCRIS tag. */
const rows = (name: string) => {
	const region = list(name);
	if (!region) return [];
	return within(region)
		.queryAllByRole("listitem")
		.map((row) => {
			const copy = row.cloneNode(true) as Element;
			for (const tag of copy.querySelectorAll("[data-ccris-tag]")) tag.remove();
			for (const part of copy.querySelectorAll("span, p, div, button"))
				part.append(" ");
			return norm(copy.textContent ?? "");
		});
};
const total = (name: string) =>
	list(name)
		?.querySelector('[data-figure$="-total"]')
		?.getAttribute("data-sen");
const heroFigure = (name: string) =>
	screen
		.queryByRole("region", { name: "Left after commitments a month" })
		?.querySelector(`[data-figure="${name}"]`)
		?.getAttribute("data-sen");

/** The worked example's link (llms.txt's first example): RM 5,000, 30, single, four lines. */
const EXAMPLE =
	"gross=5000&age=30&status=single&loan=car:706.70&loan=ptptn:178.13&card=3000&pay=rent:900";
const LINKED_LINES = "loan=car:706.70&loan=ptptn:178.13&card=3000&pay=rent:900";

describe("Commitments from a prefilled link (#229): nothing saved", () => {
	it("shows the link's lines, named by their kind, with the band; saves nothing and clears the address", async () => {
		const { router, container } = await visit(`/commitments#${LINKED_LINES}`);
		expect(bandText()).toEqual([
			TITLE,
			LINE_COMMITMENTS,
			"Save as my details",
			"Discard",
		]);
		expect(rows("Loans and credit")).toEqual([
			"Car or motorbike loan RM 706.70",
			"PTPTN or study loan RM 178.13",
			expect.stringMatching(/^Credit card .*RM 150\.00$/),
		]);
		expect(rows("Other monthly payments")).toEqual(["Rent RM 900.00"]);
		expect(total("Loans and credit")).toBe(String(70_670 + 17_813 + 15_000));
		// Not saved, so the list doesn't say it is.
		expect(screen.queryByText(SAVED_NOTE)).toBeNull();
		expect(storedText()).toBeNull();
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		// No salary saved or in the link: the lists with their totals, and the way to add one.
		expect(
			screen.getByRole("region", { name: "Add your salary to compare" }),
		).toBeInTheDocument();
		await waitFor(() => expect(router.state.location.hash).toBe(""));
		expect(router.state.location.pathname).toBe("/commitments");
		expect(await axe(container)).toHaveNoViolations();
	});

	it("with a saved salary, compares the link's lines with it, and leaves it alone", async () => {
		savedSalary();
		await visit(`/commitments#${LINKED_LINES}`);
		expect(bandText()).toEqual([
			TITLE,
			LINE_COMMITMENTS,
			"Save as my details",
			"Discard",
		]);
		// RM 4,268.20 − (RM 706.70 + RM 178.13 + RM 150.00 + RM 900.00).
		expect(heroFigure("left-after")).toBe(
			String(426_820 - 70_670 - 17_813 - 15_000 - 90_000),
		);
		expect(
			screen.getByText("Take-home uses 2026 rules, from your saved salary."),
		).toBeInTheDocument();
		// The header's Edit details: saved Details, not a link's.
		expect(
			within(screen.getByRole("banner")).getByRole("link", {
				name: "Edit details",
			}),
		).toBeInTheDocument();
	});

	it("with a salary in the link, compares with the link's take-home and says so", async () => {
		savedSalary();
		await visit(
			"/commitments#gross=8000&age=40&status=single&loan=house:1819.40",
		);
		expect(bandText()).toEqual([
			TITLE,
			LINE_REPLACE,
			"Replace my details",
			"Discard",
		]);
		// RM 8,000 at 40: RM 6,519.53 take-home.
		expect(heroFigure("left-after")).toBe(String(651_953 - 181_940));
		expect(
			screen.getByText(
				"Take-home uses 2026 rules, from the salary in the link.",
			),
		).toBeInTheDocument();
	});

	it("takes zakat from the link's salary breakdown, as from a saved one", async () => {
		await visit(
			"/commitments#gross=8000&age=27&status=single&zakat=1&pay=other:300",
		);
		const payments = rows("Other monthly payments");
		expect(payments).toHaveLength(2);
		expect(payments[0]).toBe("Other regular payment RM 300.00");
		expect(payments[1]).toMatch(/^Zakat, from your salary breakdown/);
	});

	it("over 20 lines: the first 20, with the usual note, and the list is full", async () => {
		const many = Array.from({ length: 23 }, (_, i) => `bnpl=${i + 1}`);
		await visit(`/commitments#${many.join("&")}`);
		expect(bandText()).toEqual([
			TITLE,
			LINE_COMMITMENTS,
			UNUSABLE,
			"Save as my details",
			"Discard",
		]);
		const loans = rows("Loans and credit");
		expect(loans).toHaveLength(20);
		expect(loans[0]).toBe("Buy now, pay later RM 1.00");
		expect(loans[19]).toBe("Buy now, pay later RM 20.00");
		expect(
			screen.getByText(
				"You've added 20 lines, the most this list holds. Remove one to add another.",
			),
		).toBeInTheDocument();
		expect(button("Add a commitment")).toBeNull();
	});

	it("leaves out a kind or amount it can't use, with the note", async () => {
		await visit(
			"/commitments#loan=boat:500&card=3000&pay=zakat:100&bnpl=0&loan=car:abc&pay=insurance:100",
		);
		expect(bandText()).toContain(UNUSABLE);
		expect(rows("Loans and credit")).toEqual([
			expect.stringMatching(/^Credit card .*RM 150\.00$/),
		]);
		expect(rows("Other monthly payments")).toEqual([
			"Insurance or takaful RM 100.00",
		]);
	});

	it("a link of nothing usable: the note only, and the saved list as it was", async () => {
		savedLines();
		await visit("/commitments#loan=boat:500");
		expect(screen.getByRole("region", { name: UNUSABLE })).toBeInTheDocument();
		expect(button("Save as my details")).toBeNull();
		expect(rows("Loans and credit")).toEqual([
			expect.stringMatching(/^Myvi .*RM 706\.70$/),
		]);
		expect(readUnsaved()).toBeNull();
	});

	it("a link equal to the saved list: no band, nothing held", async () => {
		localStorage.setItem(
			commitmentsStorageKey,
			JSON.stringify({
				lines: [
					{
						id: 4,
						kind: "car",
						amount: 70_670,
						name: "",
						enteredIn: "2026-11",
					},
					{
						id: 9,
						kind: "rent",
						amount: 90_000,
						name: "",
						enteredIn: "2026-11",
					},
				],
			}),
		);
		await visit("/commitments#loan=car:706.70&pay=rent:900");
		expect(band()).toBeNull();
		expect(readUnsaved()).toBeNull();
		expect(screen.getByText(SAVED_NOTE)).toBeInTheDocument();
	});

	it("a saved line with a name or details of its own isn't equal: the link's would replace it", async () => {
		savedLines();
		await visit("/commitments#loan=car:706.70&pay=rent:900");
		expect(bandText()).toContain(REPLACE_NOTE);
	});
});

describe("Commitments from a prefilled link (#229): Save, Replace and Discard", () => {
	it("Save adds the lines when none are saved, named by their kind; the confirmation takes focus", async () => {
		savedSalary();
		const before = localStorage.getItem(salaryStorageKey);
		await visit(`/commitments#${LINKED_LINES}`);
		await userEvent.setup().click(button("Save as my details") as HTMLElement);
		const done = await screen.findByText(SAVED_DONE);
		await waitFor(() => expect(done.closest("[tabindex='-1']")).toHaveFocus());
		expect(stored()).toEqual({
			lines: [
				{ id: 1, kind: "car", amount: 70_670, name: "", enteredIn: "2026-12" },
				{
					id: 2,
					kind: "ptptn",
					amount: 17_813,
					name: "",
					enteredIn: "2026-12",
				},
				{
					id: 3,
					kind: "card",
					amount: 300_000,
					name: "",
					enteredIn: "2026-12",
				},
				{ id: 4, kind: "rent", amount: 90_000, name: "", enteredIn: "2026-12" },
			],
		});
		// A link of commitments only leaves the saved salary as it was.
		expect(localStorage.getItem(salaryStorageKey)).toBe(before);
		expect(readUnsaved()).toBeNull();
		expect(screen.getByText(SAVED_NOTE)).toBeInTheDocument();
		expect(rows("Loans and credit")[0]).toBe("Car or motorbike loan RM 706.70");
	});

	it("Replace swaps the whole saved list, and the band says so; the guarantor's answer stays", async () => {
		savedLines({ guarantor: "yes" });
		await visit("/commitments#bnpl=89&loan=other:250");
		expect(bandText()).toEqual([
			TITLE,
			LINE_COMMITMENTS,
			REPLACE_NOTE,
			"Replace my details",
			"Discard",
		]);
		// Only the link's lines show, not the saved ones beside them.
		expect(rows("Loans and credit")).toEqual([
			"Buy now, pay later RM 89.00",
			"Other loan RM 250.00",
		]);
		expect(rows("Other monthly payments")).toEqual([]);
		await userEvent.setup().click(button("Replace my details") as HTMLElement);
		await screen.findByText(SAVED_DONE);
		// Numbered past the replaced list's ids, so none is given again (QA330-1).
		expect(stored()).toEqual({
			lines: [
				{ id: 3, kind: "bnpl", amount: 8_900, name: "", enteredIn: "2026-12" },
				{
					id: 4,
					kind: "otherLoan",
					amount: 25_000,
					name: "",
					enteredIn: "2026-12",
				},
			],
			guarantor: "yes",
		});
	});

	it("a link with details and lines: one Save writes both records", async () => {
		await visit(`/commitments#${EXAMPLE}`);
		expect(bandText()).toEqual([
			TITLE,
			LINE_NEW,
			"Save as my details",
			"Discard",
		]);
		await userEvent.setup().click(button("Save as my details") as HTMLElement);
		await screen.findByText(SAVED_DONE);
		expect(
			JSON.parse(localStorage.getItem(salaryStorageKey) ?? "{}"),
		).toMatchObject({ salary: 500_000, age: 30, status: "single" });
		expect(stored()?.lines.map(({ kind, amount }) => [kind, amount])).toEqual([
			["car", 70_670],
			["ptptn", 17_813],
			["card", 300_000],
			["rent", 90_000],
		]);
		expect(
			screen.getByText("Take-home uses 2026 rules, from your saved salary."),
		).toBeInTheDocument();
	});

	it("a link without commitment keys leaves the saved list alone, shown and on Replace", async () => {
		savedSalary();
		savedLines();
		const before = storedText();
		await visit("/commitments#gross=8000&age=40");
		expect(bandText()).toEqual([
			TITLE,
			LINE_REPLACE,
			"Replace my details",
			"Discard",
		]);
		expect(rows("Loans and credit")).toEqual([
			expect.stringMatching(/^Myvi .*RM 706\.70$/),
		]);
		expect(screen.getByText(SAVED_NOTE)).toBeInTheDocument();
		await userEvent.setup().click(button("Replace my details") as HTMLElement);
		await screen.findByText(SAVED_DONE);
		expect(storedText()).toBe(before);
		expect(
			JSON.parse(localStorage.getItem(salaryStorageKey) ?? "{}"),
		).toMatchObject({ salary: 800_000, age: 40 });
	});

	it("Discard drops the link's lines: the saved list shows as it was, untouched", async () => {
		savedLines();
		const before = storedText();
		await visit("/commitments#loan=house:1500");
		expect(rows("Loans and credit")).toEqual(["House loan RM 1,500.00"]);
		await userEvent.setup().click(button("Discard") as HTMLElement);
		const done = await screen.findByText("Link details discarded.");
		await waitFor(() => expect(done.closest("[tabindex='-1']")).toHaveFocus());
		expect(screen.getByText("Showing your saved details.")).toBeInTheDocument();
		expect(rows("Loans and credit")).toEqual([
			expect.stringMatching(/^Myvi .*RM 706\.70$/),
		]);
		expect(storedText()).toBe(before);
		expect(readUnsaved()).toBeNull();
	});

	it("storage blocked: no Save, the blocked line, and Discard", async () => {
		const throws = () => {
			throw new DOMException("Blocked", "SecurityError");
		};
		vi.stubGlobal("localStorage", {
			getItem: throws,
			setItem: throws,
			removeItem: throws,
			clear: () => {},
		});
		await visit("/commitments#loan=car:500");
		expect(bandText()).toEqual([TITLE, BLOCKED, "Discard"]);
		expect(rows("Loans and credit")).toEqual([
			"Car or motorbike loan RM 500.00",
		]);
	});

	it("married without the spouse: Salary first, then Save", async () => {
		await visit("/commitments#gross=5000&age=30&status=married&loan=car:500");
		expect(button("Save as my details")).toBeNull();
		expect(
			within(band() as HTMLElement).getByRole("link", {
				name: "Choose on Salary",
			}),
		).toHaveAttribute("href", "/salary#edit");
	});
});

describe("Commitments from a prefilled link (#229): edits stay unsaved", () => {
	it("an added, edited or removed line changes the link's lines, never the saved list; Save writes them as edited", async () => {
		savedLines();
		const before = storedText();
		await visit("/commitments#loan=car:500&pay=rent:900");
		const user = userEvent.setup();
		// Add a line.
		await user.click(button("Add a commitment") as HTMLElement);
		await user.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: "House loan",
			}),
		);
		const form = screen.getByRole("dialog");
		await user.type(within(form).getAllByRole("textbox")[0], "1500");
		await user.click(within(form).getByRole("button", { name: /^Save/ }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		// Rename the car loan.
		await user.click(
			screen.getByRole("button", { name: /^Edit car or motorbike loan/ }),
		);
		await user.type(
			within(screen.getByRole("dialog")).getByRole("textbox", {
				name: "Name (optional)",
			}),
			"Axia",
		);
		await user.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: "Save changes",
			}),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows("Loans and credit")).toEqual([
			"Axia Car or motorbike loan RM 500.00",
			"House loan RM 1,500.00",
		]);
		expect(storedText()).toBe(before);
		expect(readUnsaved()?.commitments?.map((line) => line.name)).toEqual([
			"Axia",
			"",
			"",
		]);
		expect(screen.queryByText(SAVED_NOTE)).toBeNull();
		await user.click(button("Replace my details") as HTMLElement);
		await screen.findByText(SAVED_DONE);
		expect(
			stored()?.lines.map(({ kind, amount, name }) => [kind, amount, name]),
		).toEqual([
			["car", 50_000, "Axia"],
			["rent", 90_000, ""],
			["house", 150_000, ""],
		]);
	});

	it("Remove all empties the link's lines only: Replace then saves an empty list", async () => {
		savedLines();
		const before = storedText();
		await visit("/commitments#loan=car:500&pay=rent:900");
		const user = userEvent.setup();
		await user.click(button("Remove all commitments") as HTMLElement);
		await user.click(button("Remove") as HTMLElement);
		expect(list("Loans and credit")).toBeNull();
		expect(storedText()).toBe(before);
		await user.click(button("Replace my details") as HTMLElement);
		await screen.findByText(SAVED_DONE);
		expect(stored()?.lines).toEqual([]);
	});

	it("the guarantor's answer is saved with the saved list, never the link's", async () => {
		savedLines();
		await visit("/commitments#loan=car:500");
		await userEvent.setup().click(screen.getByRole("radio", { name: "Yes" }));
		expect(stored()).toEqual({ lines: SAVED_LINES, guarantor: "yes" });
		expect(readUnsaved()?.commitments).toHaveLength(1);
	});

	it("the link's lines stay for the tab: another page and back, they still show", async () => {
		const { unmount } = await visit("/commitments#loan=car:500");
		expect(readUnsaved()?.commitments).toHaveLength(1);
		unmount();
		// The page read again with no link: the tab's unsaved lines show.
		await visit("/commitments");
		expect(rows("Loans and credit").at(-1)).toBe(
			"Car or motorbike loan RM 500.00",
		);
		expect(band()).not.toBeNull();
	});

	it("a second link in the same tab replaces the first's lines", async () => {
		const { router } = await visit("/commitments#loan=car:500");
		await act(() => router.navigate({ href: "/commitments#bnpl=60" }));
		await waitFor(() =>
			expect(rows("Loans and credit")).toEqual(["Buy now, pay later RM 60.00"]),
		);
	});
});
