// Salary from a prefilled link (#185, spec #181 "Testing Decisions", seam 2): the screen rendered in
// the app through the router, opened at an address with a link after its `#`. Every expected word
// is typed here, never imported from the wording modules, so a change of wording fails a test.

import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, text } from "#/design-system/test/text";
import { dropUnsaved, readUnsaved } from "#/prefill/unsaved";
import { clear, salaryStorageKey } from "#/salary/storage";
import { visit } from "#/site/test/visit";
import { withEpfFigure } from "#/what-you-own/test/epf-figure";

vi.mock("#/devtools", () => ({ default: () => null }));

const SAVED = {
	salary: 500000,
	age: 30,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-12-01",
	savingsNow: { amount: 4500000, band: "under-55", enteredOn: "2026-12-01" },
	savingsType: "syariah",
};
const saved = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(salaryStorageKey, JSON.stringify({ ...SAVED, ...more }));
const record = () =>
	JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null") as Record<
		string,
		unknown
	> | null;

/**
 * Salary's record as kept, as text, with Your map's figure as What you own keeps it (#311): the same
 * before and after whichever page carried the figure there.
 */
const keptText = () =>
	JSON.stringify(
		withEpfFigure(JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null")),
	);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-07T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clear();
	dropUnsaved();
	localStorage.clear();
	sessionStorage.clear();
});

async function again(path = "/salary") {
	cleanup();
	return visit(path);
}

const TITLE = "These details came from a link";
const LINE_NEW =
	"They aren't saved yet. If you save them, they stay on this device. The year isn't saved.";
const LINE_REPLACE =
	"They aren't saved yet. Replacing your saved details also clears anything this link didn't include. The year isn't saved.";
const FROM_LINK = "Using details from a link. Not saved yet.";
const SAVED_DONE = "Saved as your details on this device";

const band = () => screen.queryByRole("region", { name: TITLE });
const salaryBox = () =>
	screen.getByRole("textbox", { name: "Monthly salary" }) as HTMLInputElement;
const ageBox = () =>
	screen.getByRole("textbox", { name: "Age" }) as HTMLInputElement;
const takeHome = () =>
	screen.queryByRole("heading", { name: "Take-home a month", level: 2 });
const breakdownText = () =>
	text(screen.queryByRole("region", { name: "Your breakdown" }));
const button = (name: string) => screen.queryByRole("button", { name });
/** Opens the details form, with the card's own Edit details (the header has one too). */
const openForm = async () => {
	const edit = screen.queryAllByRole("button", { name: "Edit details" }).at(-1);
	if (edit) await userEvent.setup().click(edit);
};

describe("Salary from a prefilled link (#185): nothing saved", () => {
	it("shows the breakdown from the link, the band, and the card's line; saves nothing", async () => {
		const { container, router } = await visit("/salary#gross=5000&age=30");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_NEW} Save as my details Discard`,
		);
		expect(takeHome()).toBeInTheDocument();
		expect(breakdownText()).toMatch(/RM 4,268\.20/);
		expect(screen.getByText(FROM_LINK)).toBeInTheDocument();
		expect(
			screen.queryByText("Using the details saved on this device."),
		).toBeNull();
		await waitFor(() => expect(router.history.location.hash).toBe(""));
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("applies the link's Options", async () => {
		await visit("/salary#gross=5000&age=30&skbbk=0&zakat=1");
		expect(screen.getByRole("switch", { name: "Show zakat" })).toBeChecked();
		expect(
			screen.getByRole("switch", { name: "Include LINDUNG 24 Jam (SKBBK)" }),
		).not.toBeChecked();
	});

	it("applies a published year while viewing, and never saves it", async () => {
		await visit("/salary#gross=5000&age=30&year=2025");
		expect(button("2025 rules, change the year")).not.toBeNull();
		await userEvent.setup().click(button("Save as my details") as HTMLElement);
		expect(record()).not.toHaveProperty("year");
		await again();
		expect(button("2026 rules, change the year")).not.toBeNull();
	});

	it("an unpublished year: the latest rules, with the year note", async () => {
		await visit("/salary#gross=5000&age=30&year=2023");
		expect(text(band())).toContain(
			"This link asked for 2023 rules, which Petawang doesn't have, so it uses 2026 rules.",
		);
		expect(button("2026 rules, change the year")).not.toBeNull();
	});

	it("a partial link asks for the rest, never filling it from saved Details", async () => {
		saved();
		await visit("/salary#gross=8000");
		expect(band()).not.toBeNull();
		expect(takeHome()).toBeNull();
		expect(norm(salaryBox().value)).toBe("RM 8,000.00");
		expect(ageBox().value).toBe("");
	});

	it("married without the spouse: the form asks, and Save waits for the answer", async () => {
		const { container } = await visit(
			"/salary#gross=5000&age=30&status=married&kids=2",
		);
		const statuses = screen.getAllByRole("radio", {
			name: /^(Single|Married|Divorced)/,
		});
		for (const radio of statuses) expect(radio).not.toBeChecked();
		expect(takeHome()).toBeNull();
		expect(text(band())).toBe(
			`${TITLE} ${LINE_NEW} To save these, first choose whether your spouse works. Discard`,
		);
		expect(await axe(container)).toHaveNoViolations();
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("radio", { name: "Married, spouse works" }),
		);
		await waitFor(() => expect(takeHome()).toBeInTheDocument());
		await user.click(button("Save as my details") as HTMLElement);
		expect(record()).toMatchObject({
			status: "married-spouse-working",
			children: 2,
		});
	});
});

describe("Salary from a prefilled link (#185): edits stay unsaved", () => {
	it("edits change the unsaved details, never the saved record, and Your map shows them too", async () => {
		saved();
		const before = keptText();
		await visit("/salary#gross=8000&age=40&status=single");
		await openForm();
		const user = userEvent.setup();
		await user.clear(salaryBox());
		await user.type(salaryBox(), "9000");
		await user.click(
			screen.getByRole("radio", { name: /^Divorced or widowed/ }),
		);
		await act(() => new Promise((r) => setTimeout(r, 400)));
		expect(keptText()).toBe(before);
		// The next page in this tab: Salary again, then Your map.
		await again();
		expect(band()).not.toBeNull();
		await openForm();
		expect(norm(salaryBox().value)).toBe("RM 9,000.00");
		expect(
			screen.getByRole("radio", { name: /^Divorced or widowed/ }),
		).toBeChecked();
		await again("/map");
		expect(band()).not.toBeNull();
		expect(
			screen.getByRole("link", { name: "Edit details" }),
		).toBeInTheDocument();
		expect(keptText()).toBe(before);
	});

	it("no Clear while unsaved details show", async () => {
		saved();
		await visit("/salary#gross=8000&age=40");
		await openForm();
		expect(button("Clear saved details")).toBeNull();
	});
});

describe("Salary from a prefilled link (#185): Save, Replace and Discard", () => {
	it("Replace writes the link's details, clearing what it didn't carry but EPF savings (#311), and focuses the confirmation", async () => {
		saved();
		const { savingsNow } = record() ?? {};
		expect(savingsNow).not.toBeNull();
		await visit("/salary#gross=8000&age=40&zakat=1");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_REPLACE} Replace my details Discard`,
		);
		await userEvent.setup().click(button("Replace my details") as HTMLElement);
		await waitFor(() => expect(text(document.activeElement)).toBe(SAVED_DONE));
		expect(record()).toEqual({
			salary: 800000,
			otherPay: [],
			age: 40,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: true,
			wifeDeduction: false,
			savedOn: "2026-12-07",
			// What you own's EPF, copied here for older builds: a link's Replace never takes it.
			savingsNow,
			savingsType: "conventional",
		});
		expect(band()).toBeNull();
		expect(screen.queryByText(FROM_LINK)).toBeNull();
		// Saving as you type is back.
		await openForm();
		const user = userEvent.setup();
		await user.clear(ageBox());
		await user.type(ageBox(), "41");
		await waitFor(() => expect(record()).toMatchObject({ age: 41 }));
	});

	it("a link with an age and EPF only: Replace keeps the saved salary and other pay, and the band says so", async () => {
		const otherPay = [{ id: 1, kind: "commission", amount: 10_000 }];
		saved({ otherPay });
		const { salary } = record() ?? {};
		expect(salary).toBeGreaterThan(0);
		await visit("/salary#age=57&epf=100000");
		expect(text(band())).toBe(
			`${TITLE} They aren't saved yet. Saving them keeps the rest of your saved details. The year isn't saved. Saving replaces your saved EPF accounts with this link's. Replace my details Discard`,
		);
		await userEvent.setup().click(button("Replace my details") as HTMLElement);
		expect(record()).toMatchObject({ salary, otherPay, age: 57 });
	});

	it("the same after correcting the link's age: only the age is swapped", async () => {
		saved({ children: 2, status: "divorced-or-widowed" });
		const { salary } = record() ?? {};
		await visit("/salary#age=57");
		await openForm();
		const user = userEvent.setup();
		await user.clear(ageBox());
		await user.type(ageBox(), "58");
		await user.click(button("Replace my details") as HTMLElement);
		expect(record()).toMatchObject({
			salary,
			age: 58,
			status: "divorced-or-widowed",
			children: 2,
		});
	});

	it("a figure still being typed never goes into the next link opened", async () => {
		saved();
		const { router } = await visit("/salary#gross=8000&age=30");
		await openForm();
		const user = userEvent.setup();
		await user.clear(salaryBox());
		await user.type(salaryBox(), "9000");
		await act(() => router.navigate({ href: "/salary#age=57" }));
		await waitFor(() => expect(ageBox().value).toBe("57"));
		expect(readUnsaved()?.values).toMatchObject({ salary: null, age: 57 });
	});

	it("saves a salary typed just before Save", async () => {
		await visit("/salary#gross=5000&age=30");
		await openForm();
		const user = userEvent.setup();
		await user.clear(salaryBox());
		await user.type(salaryBox(), "6000");
		await user.click(button("Save as my details") as HTMLElement);
		expect(record()).toMatchObject({ salary: 600000 });
	});

	it("Discard restores the saved Details as they were, and focuses the confirmation", async () => {
		saved();
		const before = keptText();
		const { container } = await visit("/salary#gross=8000&age=40");
		await userEvent.setup().click(button("Discard") as HTMLElement);
		await waitFor(() =>
			expect(text(document.activeElement)).toBe(
				"Link details discarded. Showing your saved details.",
			),
		);
		expect(breakdownText()).toMatch(/RM 4,268\.20/);
		expect(keptText()).toBe(before);
		await openForm();
		expect(norm(salaryBox().value)).toBe("RM 5,000.00");
		expect(await axe(container)).toHaveNoViolations();
		await again();
		expect(band()).toBeNull();
	});

	it("storage blocked: no Save, the blocked line", async () => {
		const thrower = () => {
			throw new DOMException("Blocked", "SecurityError");
		};
		const blocked = {
			getItem: thrower,
			setItem: thrower,
			removeItem: thrower,
			clear: () => {},
		};
		vi.stubGlobal("localStorage", blocked);
		vi.stubGlobal("sessionStorage", blocked);
		await visit("/salary#gross=5000&age=30");
		expect(text(band())).toBe(
			`${TITLE} This browser isn't letting Petawang keep details, so these go when you close it. Discard`,
		);
	});
});

describe("Salary from a prefilled link (#185): QC round 1", () => {
	it("Discard with nothing saved leaves the form to fill in, on a phone too (PM185-1)", async () => {
		await visit("/salary#gross=5000&age=30&status=single");
		await userEvent.setup().click(button("Discard") as HTMLElement);
		await waitFor(() =>
			expect(text(document.activeElement)).toBe("Link details discarded."),
		);
		expect(salaryBox().value).toBe("");
		expect(takeHome()).toBeNull();
	});

	it("Discard brings back every saved value, and saving as you type picks up from them", async () => {
		saved({
			status: "married-spouse-not-working",
			children: 2,
			zakat: true,
			skbbk: false,
		});
		await visit("/salary#gross=8000&age=40&status=single&zakat=0");
		await userEvent.setup().click(button("Discard") as HTMLElement);
		await openForm();
		expect(norm(ageBox().value)).toBe("30");
		expect(
			screen.getByRole("radio", { name: /Married, spouse doesn't work/ }),
		).toBeChecked();
		expect(
			(screen.getByRole("textbox", { name: /Children/ }) as HTMLInputElement)
				.value,
		).toBe("2");
		expect(screen.getByRole("switch", { name: "Show zakat" })).toBeChecked();
		// An age that isn't valid keeps the last valid saved one: the saved 30, not the link's 40.
		const user = userEvent.setup();
		await user.clear(ageBox());
		await user.type(ageBox(), "1");
		await act(() => new Promise((r) => setTimeout(r, 400)));
		expect(record()).toMatchObject({ salary: 500000, age: 30 });
	});

	it("after Save, Clear is offered and the link's year stays for the visit, unsaved (CR185-2)", async () => {
		await visit("/salary#gross=5000&age=30&year=2025");
		await userEvent.setup().click(button("Save as my details") as HTMLElement);
		expect(button("2025 rules, change the year")).not.toBeNull();
		await openForm();
		expect(button("Clear saved details")).not.toBeNull();
		await again();
		expect(button("2026 rules, change the year")).not.toBeNull();
	});

	it("saves the link's children and wife deduction (F2, F5)", async () => {
		await visit(
			"/salary#gross=5000&age=30&status=married&spouse=working&kids=3&wife=1",
		);
		await userEvent.setup().click(button("Save as my details") as HTMLElement);
		expect(record()).toMatchObject({
			status: "married-spouse-working",
			children: 3,
			wifeDeduction: true,
		});
	});

	it("an edit before the spouse is chosen keeps the question for the next page (M10)", async () => {
		await visit("/salary#gross=5000&age=30&status=married");
		const user = userEvent.setup();
		await user.clear(ageBox());
		await user.type(ageBox(), "31");
		await act(() => new Promise((r) => setTimeout(r, 400)));
		await again();
		for (const radio of screen.getAllByRole("radio", {
			name: /^(Single|Married|Divorced)/,
		}))
			expect(radio).not.toBeChecked();
		expect(text(band())).toContain(
			"To save these, first choose whether your spouse works.",
		);
	});

	it("an edit that isn't valid keeps the last valid value in the unsaved details (U2)", async () => {
		await visit("/salary#gross=8000&age=40&status=single");
		await openForm();
		const user = userEvent.setup();
		await user.clear(salaryBox());
		await user.type(salaryBox(), "-100");
		await act(() => new Promise((r) => setTimeout(r, 400)));
		await again();
		await openForm();
		expect(norm(salaryBox().value)).toBe("RM 8,000.00");
	});

	it("a year chosen while unsaved stays with them for the tab (Y1)", async () => {
		await visit("/salary#gross=5000&age=30&status=single");
		const user = userEvent.setup();
		await user.click(button("2026 rules, change the year") as HTMLElement);
		await user.click(screen.getByRole("radio", { name: "2025" }));
		await again();
		expect(button("2025 rules, change the year")).not.toBeNull();
	});

	it("no 6-month age note over unsaved details (A1)", async () => {
		saved({ savedOn: "2026-01-01" });
		await visit("/salary#gross=8000&age=40&status=single");
		expect(screen.queryByText("Check your age is still right.")).toBeNull();
	});

	it("the card keeps its line after an edit (C1)", async () => {
		await visit("/salary#gross=5000&age=30&status=single");
		await openForm();
		const user = userEvent.setup();
		await user.clear(ageBox());
		await user.type(ageBox(), "31");
		await act(() => new Promise((r) => setTimeout(r, 400)));
		await user.click(button("Done") as HTMLElement);
		expect(screen.getByText(FROM_LINK)).toBeInTheDocument();
	});

	it("a second link in the same tab starts the page over with it (P5)", async () => {
		const { router } = await visit("/salary#gross=5000&age=30&status=single");
		await waitFor(() => expect(router.history.location.hash).toBe(""));
		await act(() =>
			router.navigate({ href: "/salary#gross=9000&age=30&status=single" }),
		);
		await waitFor(() => expect(router.history.location.hash).toBe(""));
		await openForm();
		expect(norm(salaryBox().value)).toBe("RM 9,000.00");
	});

	it("unsaved details edited down to nothing are still this tab's (V3)", async () => {
		sessionStorage.setItem("petawang-unsaved", '{"link":""}');
		await visit("/salary");
		expect(band()).not.toBeNull();
	});

	it("saves a figure pasted just before Save", async () => {
		await visit("/salary#gross=5000&age=30&status=single");
		await openForm();
		const user = userEvent.setup();
		await user.click(salaryBox());
		await user.keyboard("{Control>}a{/Control}");
		await user.paste("7000");
		await user.click(button("Save as my details") as HTMLElement);
		expect(record()).toMatchObject({ salary: 700000 });
	});
});

describe("Salary from a prefilled link (#185): QC re-check", () => {
	const settle = () => act(() => new Promise((r) => setTimeout(r, 400)));

	it("a link without children saves none (F2)", async () => {
		await visit("/salary#gross=5000&age=30&status=married&spouse=working");
		await userEvent.setup().click(button("Save as my details") as HTMLElement);
		expect(record()).toMatchObject({ children: 0 });
	});

	it("an edit that isn't valid keeps the last valid edit, not the link's value (U2)", async () => {
		await visit("/salary#gross=8000&age=40&status=single");
		await openForm();
		const user = userEvent.setup();
		await user.clear(salaryBox());
		await user.type(salaryBox(), "9000");
		await settle();
		await user.clear(salaryBox());
		await user.type(salaryBox(), "-100");
		await settle();
		await again();
		await openForm();
		expect(norm(salaryBox().value)).toBe("RM 9,000.00");
	});

	it("an age that isn't valid stays out of the unsaved details (U4)", async () => {
		await visit("/salary#gross=8000&age=40&status=single");
		await openForm();
		const user = userEvent.setup();
		await user.clear(ageBox());
		await user.type(ageBox(), "41");
		await settle();
		await user.clear(ageBox());
		await user.type(ageBox(), "1");
		await settle();
		await again();
		await openForm();
		expect(norm(ageBox().value)).toBe("41");
	});

	it("saves an age typed just before Save (L2)", async () => {
		await visit("/salary#gross=5000&age=30&status=single");
		await openForm();
		const user = userEvent.setup();
		await user.clear(ageBox());
		await user.type(ageBox(), "33");
		await user.click(button("Save as my details") as HTMLElement);
		expect(record()).toMatchObject({ age: 33 });
	});

	it("a salary that isn't valid, typed just before Save, saves the last valid one (L3)", async () => {
		await visit("/salary#gross=5000&age=30&status=single");
		await openForm();
		const user = userEvent.setup();
		await user.clear(salaryBox());
		await user.type(salaryBox(), "-100");
		await user.click(button("Save as my details") as HTMLElement);
		expect(record()).toMatchObject({ salary: 500000 });
	});

	it("on a phone, Save folds the card to its summary (O2, O3, O6)", async () => {
		await visit("/salary#gross=5000&age=30&status=single");
		await openForm();
		expect(
			screen.queryByRole("textbox", { name: "Monthly salary" }),
		).not.toBeNull();
		await userEvent.setup().click(button("Save as my details") as HTMLElement);
		expect(
			screen.queryByRole("textbox", { name: "Monthly salary" }),
		).toBeNull();
		expect(
			screen.queryAllByRole("button", { name: "Edit details" }).length,
		).toBe(2);
	});

	it("on a phone, Discard over saved Details folds the card to its summary (O6)", async () => {
		saved();
		await visit("/salary#gross=8000&age=40");
		await openForm();
		expect(
			screen.queryByRole("textbox", { name: "Monthly salary" }),
		).not.toBeNull();
		await userEvent.setup().click(button("Discard") as HTMLElement);
		expect(
			screen.queryByRole("textbox", { name: "Monthly salary" }),
		).toBeNull();
	});

	it("Discard drops the link's year (Y3)", async () => {
		saved();
		await visit("/salary#gross=8000&age=40&year=2025");
		expect(button("2025 rules, change the year")).not.toBeNull();
		await userEvent.setup().click(button("Discard") as HTMLElement);
		expect(button("2026 rules, change the year")).not.toBeNull();
	});
});

describe("Every page shows the same unsaved details (QA182-2)", () => {
	it("Salary, Your map and another page's header agree", async () => {
		saved({ age: 50 });
		// No status: single, as on Salary, so every page has whole Details (CR185-1).
		await visit("/salary#gross=8000&age=40&epf=120000");
		expect(band()).not.toBeNull();
		await again("/map");
		expect(band()).not.toBeNull();
		// The link's details and EPF figure (age 40, RM 120,000.00), not the saved age 50: Your
		// map's EPF retirement savings tile projects from them (#421, in place of the field).
		expect(
			norm(
				document
					.querySelector(
						'[data-tile="retire"] [data-picture="curve"] [role="img"]',
					)
					?.getAttribute("aria-label") ?? "",
			),
		).toMatch(/^Your EPF retirement savings from RM 120,000 now, at 40, /);
		await again("/epf");
		expect(
			within(screen.getByRole("banner")).getByRole("link", {
				name: "Edit details",
			}),
		).toBeInTheDocument();
	});
});

describe("Divorced or widowed in a link (#208)", () => {
	const UNUSABLE = "Some values in the link couldn't be used.";

	it("counts the children, and saves the status with them", async () => {
		await visit(
			"/salary#gross=8000&age=40&status=divorced-or-widowed&kids=2&wife=1",
		);
		expect(text(band())).toBe(
			`${TITLE} ${LINE_NEW} Save as my details Discard`,
		);
		// Two children counted: RM450.85 PCB, not single's RM514.20.
		expect(breakdownText()).toContain("RM 6,582.85");
		await openForm();
		expect(
			screen.getByRole("radio", { name: /^Divorced or widowed/ }),
		).toBeChecked();
		await userEvent.setup().click(button("Save as my details") as HTMLElement);
		expect(record()).toMatchObject({
			status: "divorced-or-widowed",
			children: 2,
			wifeDeduction: false,
		});
	});

	it("keeps divorced or widowed in the link text, with no separate flag", async () => {
		await visit("/salary#gross=8000&age=40&status=divorced-or-widowed&kids=2");
		const kept = JSON.parse(sessionStorage.getItem("petawang-unsaved") ?? "{}");
		expect(kept.link).toContain("status=divorced-or-widowed&kids=2");
		expect(kept).not.toHaveProperty("divorced");
	});

	it("Replace saves the status with the children", async () => {
		saved();
		await visit("/salary#gross=8000&age=40&status=divorced-or-widowed&kids=1");
		await userEvent.setup().click(button("Replace my details") as HTMLElement);
		expect(record()).toMatchObject({
			status: "divorced-or-widowed",
			children: 1,
		});
	});

	it("single with children: the children are dropped, with the note", async () => {
		await visit("/salary#gross=8000&age=40&status=single&kids=2");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_NEW} ${UNUSABLE} Save as my details Discard`,
		);
		expect(breakdownText()).toContain("RM 6,519.50");
	});

	it("single with no children: no note", async () => {
		await visit("/salary#gross=8000&age=40&status=single&kids=0");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_NEW} Save as my details Discard`,
		);
	});

	it("reads unsaved details kept before #208, with divorced or widowed beside the link", async () => {
		sessionStorage.setItem(
			"petawang-unsaved",
			JSON.stringify({
				link: "gross=8000&age=40&kids=2",
				unusable: false,
				askedYear: null,
				divorced: true,
			}),
		);
		await visit("/salary");
		expect(band()).not.toBeNull();
		await openForm();
		expect(
			screen.getByRole("radio", { name: /^Divorced or widowed/ }),
		).toBeChecked();
		expect(breakdownText()).toContain("RM 6,582.85");
	});
});

describe("Salary from a prefilled link: the commitments card (#228)", () => {
	const card = () =>
		screen.queryByRole("heading", { name: "Your commitments", level: 3 });
	const left = () =>
		card()
			?.parentElement?.querySelector('[data-figure="left-after"]')
			?.getAttribute("data-sen");
	const lines = () =>
		localStorage.setItem(
			"petawang-commitments",
			JSON.stringify({
				lines: [
					{
						id: 1,
						kind: "car",
						amount: 115_483,
						name: "",
						enteredIn: "2026-12",
					},
				],
			}),
		);

	const rulesLine = () =>
		card()?.parentElement?.textContent?.match(/Take-home uses [^.]*\./)?.[0];

	it("while a link's details show, works out from their take-home and says so; Discard brings back the saved salary's (#229)", async () => {
		saved();
		lines();
		await visit("/salary#gross=8000&age=40");
		expect(takeHome()).toBeInTheDocument();
		// RM 8,000 at 40, single: take-home RM 6,519.50, this year's rules.
		expect(left()).toBe(String(651_950 - 115_483));
		expect(rulesLine()).toBe(
			"Take-home uses 2026 rules, from the salary in the link.",
		);
		await userEvent.setup().click(button("Discard") as HTMLElement);
		// The saved RM 5,000's take-home, RM 4,268.20.
		await waitFor(() => expect(left()).toBe(String(426_820 - 115_483)));
		expect(rulesLine()).toBe(
			"Take-home uses 2026 rules, from your saved salary.",
		);
	});

	it("follows an edit to the link's details, which stay unsaved", async () => {
		saved();
		lines();
		await visit("/salary#gross=8000&age=40");
		await openForm();
		const user = userEvent.setup();
		await user.clear(salaryBox());
		await user.type(salaryBox(), "3000");
		// RM 3,000: take-home RM 2,627.20.
		await waitFor(() => expect(left()).toBe(String(262_720 - 115_483)));
		expect(
			JSON.parse(localStorage.getItem("petawang-salary") ?? "{}"),
		).toMatchObject({
			salary: 500_000,
		});
	});

	it("after Save, works out from the details just saved", async () => {
		saved();
		lines();
		await visit("/salary#gross=3000&age=30");
		// RM 3,000: take-home RM 2,627.20, from the link before Save and from what's saved after.
		expect(left()).toBe(String(262_720 - 115_483));
		await userEvent.setup().click(button("Replace my details") as HTMLElement);
		await waitFor(() =>
			expect(rulesLine()).toBe(
				"Take-home uses 2026 rules, from your saved salary.",
			),
		);
		expect(left()).toBe(String(262_720 - 115_483));
	});
});

describe("Salary from a link with commitments (#229)", () => {
	const card = () =>
		screen.queryByRole("heading", { name: "Your commitments", level: 3 })
			?.parentElement ?? null;
	const figure = (name: string) =>
		card()?.querySelector(`[data-figure="${name}"]`)?.getAttribute("data-sen");
	const savedLines = () =>
		localStorage.setItem(
			"petawang-commitments",
			JSON.stringify({
				lines: [
					{
						id: 1,
						kind: "rent",
						amount: 90_000,
						name: "",
						enteredIn: "2026-12",
					},
				],
			}),
		);
	const LINE_COMMITMENTS =
		"This page shows commitments from a link. They aren't saved yet.";
	const REPLACE_NOTE = "Saving replaces your whole commitments list.";

	it("a link of commitments only: the card shows its lines against the saved take-home; the details stay saved ones", async () => {
		saved();
		savedLines();
		const { container } = await visit("/salary#loan=car:1154.83&card=3000");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_COMMITMENTS} ${REPLACE_NOTE} Replace my details Discard`,
		);
		// RM 1,154.83 and the card's RM 150.00 minimum, against the saved RM 4,268.20; no rent.
		expect(figure("loans-total")).toBe(String(115_483 + 15_000));
		expect(figure("payments-total")).toBe("0");
		expect(figure("left-after")).toBe(String(426_820 - 115_483 - 15_000));
		expect(text(card())).toContain(
			"Take-home uses 2026 rules, from your saved salary.",
		);
		// The Details are the saved ones, not a link's: no "Using details from a link".
		expect(screen.queryByText(FROM_LINK)).toBeNull();
		// Nothing would stay after "Cleared from this device" but the link's lines: no Clear yet.
		expect(button("Clear saved details")).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("Replace swaps the saved list only; Salary's record stays as it was", async () => {
		saved();
		savedLines();
		const before = keptText();
		await visit("/salary#loan=car:1154.83");
		await userEvent.setup().click(button("Replace my details") as HTMLElement);
		await screen.findByText(SAVED_DONE);
		expect(keptText()).toBe(before);
		expect(
			JSON.parse(localStorage.getItem("petawang-commitments") ?? "{}"),
		).toEqual({
			// Numbered past the replaced list's ids, so none is given again (QA330-1).
			lines: [
				{ id: 2, kind: "car", amount: 115_483, name: "", enteredIn: "2026-12" },
			],
		});
		expect(figure("left-after")).toBe(String(426_820 - 115_483));
		expect(button("Clear saved details")).not.toBeNull();
	});

	it("Discard: the saved list again", async () => {
		saved();
		savedLines();
		await visit("/salary#loan=car:1154.83");
		await userEvent.setup().click(button("Discard") as HTMLElement);
		await screen.findByText("Link details discarded.");
		expect(figure("loans-total")).toBe("0");
		expect(figure("payments-total")).toBe("90000");
	});

	it("a link of commitments only with no saved salary: no card, so the band links to Commitments (PM229-1)", async () => {
		const { container } = await visit("/salary#loan=car:500");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_COMMITMENTS} See this link's commitments on Commitments. Save as my details Discard`,
		);
		expect(
			screen
				.getByRole("link", {
					name: "See this link's commitments on Commitments.",
				})
				.getAttribute("href"),
		).toBe("/commitments");
		expect(figure("left-after")).toBeUndefined();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("a link with details and commitments: the link's lines against the link's take-home", async () => {
		saved();
		savedLines();
		await visit("/salary#gross=8000&age=40&loan=car:1154.83");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_REPLACE} ${REPLACE_NOTE} Replace my details Discard`,
		);
		expect(figure("left-after")).toBe(String(651_950 - 115_483));
		expect(text(card())).toContain(
			"Take-home uses 2026 rules, from the salary in the link.",
		);
	});
});
