import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { LATEST_YEAR, PPZ_SOURCE, sources, YEARS } from "#/breakdown";
import { renderInApp } from "#/design-system/test/render";
import { rulesFile } from "#/seo/rules-file";
import { SalaryScreen } from "./SalaryScreen";
import { clearSaved } from "./shared/test/clear-saved";
import { clear, salaryStorageKey } from "./storage";
import { ASSUMPTIONS, EMPTY } from "./wording";

const saved = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-12-01",
			...more,
		}),
	);

const salaryBox = () => screen.getByRole("textbox", { name: "Monthly salary" });
const ageBox = () => screen.getByRole("textbox", { name: "Age" });
const takeHome = () =>
	screen.queryByRole("heading", { name: "Take-home a month", level: 2 });

afterEach(() => {
	vi.unstubAllGlobals();
	// The app's own Clear: it also forgets this tab's in-memory copy (#89).
	clear();
	localStorage.clear();
});

describe("Salary screen: first visit", () => {
	it("shows the open form and the empty state, then the breakdown once salary and age are valid", async () => {
		const user = userEvent.setup();
		const { container } = renderInApp(<SalaryScreen />);
		expect(
			screen.getByRole("heading", { name: "See where your salary goes" }),
		).toBeInTheDocument();
		expect(takeHome()).toBeNull();

		await user.type(salaryBox(), "5000");
		await user.type(ageBox(), "30");
		await waitFor(() => expect(takeHome()).toBeInTheDocument());
		const region = screen.getByRole("region", { name: "Your breakdown" });
		expect(within(region).getAllByText(/RM\s4,268\.20/).length).toBeGreaterThan(
			0,
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("keeps the minimum-wage error until the field is left, then shows it", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.type(salaryBox(), "300");
		await act(() => new Promise((r) => setTimeout(r, 1100)));
		expect(salaryBox()).not.toHaveAttribute("aria-invalid");
		await user.tab();
		expect(salaryBox()).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("Enter an amount from RM1,700, the minimum wage"),
		).toBeInTheDocument();
	});

	it("shows an age out of range after a 1 s pause, without leaving the field", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.type(ageBox(), "120");
		await waitFor(
			() =>
				expect(
					screen.getByText("Enter an age from 15 to 99"),
				).toBeInTheDocument(),
			{ timeout: 1500 },
		);
		expect(ageBox()).toHaveFocus();
	});

	it("hides children for Single and keeps the count", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		expect(screen.queryByText("Children under 18")).toBeNull();
		await user.click(
			screen.getByRole("radio", { name: /Married, spouse works/ }),
		);
		const children = screen.getByRole("textbox", { name: "Children under 18" });
		await user.click(screen.getByRole("button", { name: /Increase/ }));
		expect(children).toHaveValue("1");
		await user.click(screen.getByRole("radio", { name: "Single" }));
		expect(
			screen.queryByRole("textbox", { name: "Children under 18" }),
		).toBeNull();
		await user.click(
			screen.getByRole("radio", { name: /Divorced or widowed/ }),
		);
		expect(
			screen.getByRole("textbox", { name: "Children under 18" }),
		).toHaveValue("1");
	});
});

describe("Salary screen: with a breakdown", () => {
	it("keeps the last breakdown under the out-of-date line while a value is invalid", async () => {
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		await user.clear(salaryBox());
		expect(
			screen.getByText("Not updated. Check your salary."),
		).toBeInTheDocument();
		expect(takeHome()).toBeInTheDocument();
		await user.type(salaryBox(), "6000");
		await waitFor(() =>
			expect(screen.queryByText("Not updated. Check your salary.")).toBeNull(),
		);
	});

	it("Done with an invalid field stays open with focus on it", async () => {
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		await user.clear(ageBox());
		await user.click(screen.getByRole("button", { name: "Done" }));
		await waitFor(() => expect(ageBox()).toHaveFocus());
		expect(screen.getByText("Enter your age")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Done" })).toHaveAttribute(
			"aria-expanded",
			"true",
		);
	});

	it("turns zakat on without changing the take-home", async () => {
		saved({ salary: 300000 });
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		const figure = () =>
			takeHome()?.closest("[data-slot=result-figure]")?.textContent;
		const before = figure();
		await user.click(screen.getByRole("switch", { name: /Show zakat/ }));
		expect(screen.getByText(/PPZ counts RM\s20,040\.00/)).toBeInTheDocument();
		expect(figure()).toBe(before);
	});
});

describe("Salary screen: how this is worked out", () => {
	it("lists every fixed assumption /about lists too (#39)", () => {
		saved();
		renderInApp(<SalaryScreen />);
		const card = screen.getByRole("heading", {
			name: "How this is worked out",
		}).parentElement as HTMLElement;
		const items = within(card)
			.getAllByRole("listitem")
			.map((li) => li.textContent);
		for (const line of Object.values(ASSUMPTIONS))
			expect(items).toContain(line);
	});
});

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
		saved({ salary: 100, status: "constructor" });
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
			name: "This clears everything Petawang keeps about you on this device: your salary, savings and commitments. Language and display settings stay.",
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
const status = () =>
	screen
		.getByRole("heading", { name: "Take-home a month", level: 2 })
		.closest("[data-slot=result-figure]")
		?.querySelector("[role=status]")?.textContent;
const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

describe("Salary screen: focus and timing (code review)", () => {
	it("See your breakdown moves focus to the breakdown", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.type(salaryBox(), "5000");
		await user.type(ageBox(), "30");
		const see = await screen.findByRole("button", {
			name: "See your breakdown",
		});
		await user.click(see);
		await waitFor(() =>
			expect(document.activeElement).toBe(
				screen.getByRole("region", { name: "Your breakdown" }),
			),
		);
	});

	it("the header's Edit details opens the form with focus on salary", async () => {
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		const [header] = screen.getAllByRole("button", { name: "Edit details" });
		expect(header.closest("header")).not.toBeNull();
		await user.click(header);
		await waitFor(() => expect(salaryBox()).toHaveFocus());
	});

	it("announces the first breakdown on a first visit, not on a return visit, and again after Clear", async () => {
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await wait(700);
		expect(status()).toBe("");

		await clearSaved(user);
		await user.type(salaryBox(), "5000");
		await user.type(ageBox(), "30");
		// The announcement comes after the 300 ms debounce and ResultFigure's 600 ms delay, which
		// leaves little of waitFor's default 1 s on a slow runner (RM5-3), so this waits up to 3 s.
		await waitFor(() => expect(status()).toMatch(/Take-home a month: RM/), {
			timeout: 3_000,
		});
	}, 10_000);

	it("hides LINDUNG 24 Jam for 2025 and keeps the choice for 2026", async () => {
		saved({ skbbk: false });
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		const skbbk = () =>
			screen.queryByRole("switch", { name: /Include LINDUNG 24 Jam/ });
		expect(skbbk()).not.toBeChecked();
		await user.click(
			screen.getByRole("button", { name: "2026 rules, change the year" }),
		);
		await user.click(screen.getByRole("radio", { name: "2025" }));
		expect(skbbk()).toBeNull();
		await user.click(screen.getByRole("radio", { name: "2026" }));
		expect(skbbk()).not.toBeChecked();
	});
});

describe("Salary screen: what's saved (code review)", () => {
	it("an invalid value keeps its last valid saved value", async () => {
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		await user.clear(salaryBox());
		await user.type(salaryBox(), "300");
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
		await user.type(salaryBox(), "6");
		expect(stored()?.salary ?? null).not.toBe(500000);
		await wait(400);
		expect(stored()).toMatchObject({ salary: null, age: null });
	});
});

describe("Salary screen: product acceptance", () => {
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

describe("Salary screen: QA", () => {
	it("an error from leaving a field by pressing waits for the press to end", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.type(salaryBox(), "5000");
		await user.click(ageBox());
		const clear = screen.getByRole("button", { name: "Clear saved details" });
		await user.pointer({ keys: "[MouseLeft>]", target: clear });
		expect(screen.queryByText("Enter your age")).toBeNull();
		await user.pointer({ keys: "[/MouseLeft]", target: clear });
		// The press asked first (#223); confirmed, it clears.
		await user.click(
			within(screen.getByRole("group", { name: /^This clears/ })).getByRole(
				"button",
				{ name: "Clear saved details" },
			),
		);
		expect(salaryBox()).toHaveValue("");
	});

	it("shows that error once the press ends, when the press didn't clear it", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.click(ageBox());
		const salary = salaryBox();
		await user.pointer({ keys: "[MouseLeft>]", target: salary });
		expect(screen.queryByText("Enter your age")).toBeNull();
		await user.pointer({ keys: "[/MouseLeft]", target: salary });
		expect(screen.getByText("Enter your age")).toBeInTheDocument();
	});

	it("shows that error if the window loses focus mid-press", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.click(ageBox());
		await user.pointer({ keys: "[MouseLeft>]", target: salaryBox() });
		expect(screen.queryByText("Enter your age")).toBeNull();
		act(() => {
			window.dispatchEvent(new Event("blur"));
		});
		expect(screen.getByText("Enter your age")).toBeInTheDocument();
	});

	it("a right-click doesn't hold back the error from leaving by keyboard", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.pointer({ keys: "[MouseRight>]", target: document.body });
		await user.click(ageBox());
		await user.tab();
		expect(screen.getByText("Enter your age")).toBeInTheDocument();
	});
});

describe("Salary screen: the same sources as /rules.json (#37, QA10-4)", () => {
	it("lists each scheme's publisher, source title, address and checked date for its year", async () => {
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		const rules = rulesFile();
		const day = new Intl.DateTimeFormat("en-MY", {
			day: "numeric",
			month: "long",
			year: "numeric",
			timeZone: "UTC",
		});
		await user.click(
			screen.getByRole("button", { name: /rules, change the year$/ }),
		);
		for (const year of YEARS) {
			await user.click(
				await screen.findByRole("radio", { name: String(year) }),
			);
			const region = await screen.findByRole("region", { name: "Sources" });
			for (const scheme of ["epf", "socso", "eis", "pcb"] as const) {
				const { publisher, source, checkedOn } = rules.years[year][scheme];
				const link = within(region).getByRole("link", {
					name: new RegExp(
						`^${publisher}, ${source.title.replace(/[()]/g, "\\$&")}`,
					),
				});
				expect(link, `${year} ${scheme}`).toHaveAttribute("href", source.url);
				expect(link.closest("p")?.textContent, `${year} ${scheme}`).toContain(
					`Checked ${day.format(new Date(`${checkedOn}T00:00:00Z`))}.`,
				);
			}
		}
	});
});

describe("Salary screen: what it works out, before a breakdown (#36)", () => {
	const main = () => screen.getByRole("main").textContent ?? "";

	it("says what the screen works out, with the latest year's rules, in the empty card", async () => {
		const { container } = renderInApp(<SalaryScreen />);
		const heading = screen.getByRole("heading", { name: EMPTY.title });
		const card = heading.parentElement as HTMLElement;
		for (const sentence of EMPTY.explanation(LATEST_YEAR))
			expect(card.textContent).toContain(sentence);
		for (const word of ["Malaysia", "EPF", "SOCSO", "EIS", "PCB"])
			expect(main()).toContain(word);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("shows the latest year's sources before a breakdown, with publisher, title, checked date and link, and no PPZ", () => {
		renderInApp(<SalaryScreen />);
		const region = screen.getByRole("region", { name: "Sources" });
		const links = within(region).getAllByRole("link");
		expect(links).toHaveLength(sources(LATEST_YEAR).length);
		for (const source of sources(LATEST_YEAR)) {
			const link = within(region).getByRole("link", {
				name: new RegExp(`^${source.publisher}, `),
			});
			expect(link).toHaveAttribute("href", source.href);
			expect(link.closest("p")?.textContent).toMatch(
				/Checked \d{1,2} \w+ \d{4}\./,
			);
		}
		expect(
			within(region).queryByText(new RegExp(PPZ_SOURCE.publisher)),
		).toBeNull();
	});

	it("puts the explanation after the empty card's line, so the form still comes first", () => {
		renderInApp(<SalaryScreen />);
		const line = screen.getByText(EMPTY.line);
		const explanation = screen.getByText(EMPTY.explanation(LATEST_YEAR)[0], {
			exact: false,
		});
		const salary = salaryBox();
		expect(
			salary.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		expect(
			line.compareDocumentPosition(explanation) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});

	it("lists PPZ under a breakdown only while zakat shows", async () => {
		saved();
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		const region = await screen.findByRole("region", { name: "Sources" });
		const ppz = () =>
			within(region).queryByRole("link", {
				name: new RegExp(`^${PPZ_SOURCE.publisher}, `),
			});
		expect(ppz()).toBeNull();
		await user.click(screen.getByRole("switch", { name: /Show zakat/ }));
		expect(ppz()).toHaveAttribute("href", PPZ_SOURCE.href);
		await user.click(screen.getByRole("switch", { name: /Show zakat/ }));
		expect(ppz()).toBeNull();
	});

	it("goes with the empty card once there's a breakdown, leaving one Sources", async () => {
		saved();
		renderInApp(<SalaryScreen />);
		expect(
			await screen.findByRole("region", { name: "Your breakdown" }),
		).toBeInTheDocument();
		expect(main()).not.toContain(EMPTY.explanation(LATEST_YEAR)[0]);
		expect(screen.getAllByRole("region", { name: "Sources" })).toHaveLength(1);
	});
});
