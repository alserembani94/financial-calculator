import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
	breakdown,
	DEFAULT_OPTIONS,
	LATEST_YEAR,
	PPZ_SOURCE,
	sources,
	YEARS,
} from "#/breakdown";
import { renderInApp } from "#/design-system/test/render";
import { stubResizableWidth } from "#/design-system/test/width";
import { rulesFile } from "#/seo/rules-file";
import { escapeRegExp } from "../escape-reg-exp";
import { SalaryScreen } from "./SalaryScreen";
import { clearSaved } from "./shared/test/clear-saved";
import { clear, salaryStorageKey } from "./storage";
import { ASSUMPTIONS, EMPTY, OPTIONS_TEXT } from "./wording";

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

	it("keeps an age typed with a fraction and says it isn't whole, rather than reading 27.5 as 275 (#436)", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.type(ageBox(), "27.5");
		expect(ageBox()).toHaveValue("27.5");
		await user.tab();
		expect(ageBox()).toHaveValue("27.5");
		expect(ageBox()).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("Enter your age in whole years"),
		).toBeInTheDocument();
		expect(screen.queryByText("Enter an age from 15 to 99")).toBeNull();
	});

	it("keeps a minus sign typed in the salary and says what to enter (#436)", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.type(salaryBox(), "-5000");
		expect(salaryBox()).toHaveValue("-5000");
		await user.tab();
		expect(salaryBox()).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("Enter an amount from RM1,700, the minimum wage"),
		).toBeInTheDocument();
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

/** The breakdown's headings that are in a dimmed layer (§4.1: the out-of-date state). */
const dimmed = () =>
	within(screen.getByRole("region", { name: "Your breakdown" }))
		.getAllByRole("heading")
		.filter((h) => h.closest(".opacity-60"))
		.map((h) => h.textContent);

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
		// Dimmed under it, every card with a figure or a rule for it (#522). The sources aren't.
		expect(dimmed()).toEqual([
			"Take-home a month",
			"Where your salary goes",
			"Zakat, for information",
			"What your employer pays",
			"Your commitments",
			"What this adds up to by 60",
			"How this is worked out",
		]);
		await user.type(salaryBox(), "6000");
		await waitFor(() =>
			expect(screen.queryByText("Not updated. Check your salary.")).toBeNull(),
		);
		expect(dimmed()).toEqual([]);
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
			name: "This clears everything Petawang keeps about you on this device: your salary, savings, commitments, tax reliefs, what you own, how Your map's tiles are arranged and Simulator settings. Language and display settings stay.",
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
					name: new RegExp(`^${escapeRegExp(`${publisher}, ${source.title}`)}`),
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

	it("shares one row between the form and the empty card, with no empty rows below (#522)", () => {
		renderInApp(<SalaryScreen />);
		const spans = [...document.querySelectorAll("[data-span]")].map((el) =>
			el.getAttribute("data-span"),
		);
		expect(spans).toEqual(["5", "7"]);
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

describe("Salary screen: the commitments card (#228, copy §12)", () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => vi.useRealTimers());

	const lines = (...each: Record<string, unknown>[]) =>
		localStorage.setItem(
			"petawang-commitments",
			JSON.stringify({
				lines: each.map((line, i) => ({
					id: i + 1,
					name: "",
					enteredIn: "2026-12",
					...line,
				})),
			}),
		);
	const card = () =>
		screen.queryByRole("heading", { name: "Your commitments", level: 3 })
			?.parentElement ?? null;
	/** A node's text as it reads, each block apart from the next. */
	const read = (node: Element | null) => {
		if (!node) return "";
		const copy = node.cloneNode(true) as Element;
		for (const block of copy.querySelectorAll("p, h3, div, a"))
			block.append(" ");
		return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
	};
	const figure = (name: string) =>
		card()?.querySelector(`[data-figure="${name}"]`)?.getAttribute("data-sen");

	it("with none saved, says what Commitments adds, with the way there, before Your map's card", () => {
		saved();
		renderInApp(<SalaryScreen />);
		expect(read(card())).toBe(
			"Your commitments Add your commitments to see what's left after them. Add your commitments",
		);
		expect(
			within(card() as HTMLElement).getByRole("link", {
				name: "Add your commitments",
			}),
		).toHaveAttribute("href", "/commitments");
		const mapCard = screen.getByRole("heading", {
			name: "What this adds up to by 60",
		}).parentElement as HTMLElement;
		expect(
			(card() as HTMLElement).compareDocumentPosition(mapCard) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		// It's in the breakdown, and nothing on Salary says "Left after commitments" (spec #205).
		expect(
			screen.getByRole("region", { name: "Your breakdown" }),
		).toContainElement(card() as HTMLElement);
		expect(document.body.textContent).not.toMatch(/Left after commitments/);
	});

	it("puts the method after the cards that lead to other pages (#522)", () => {
		saved();
		renderInApp(<SalaryScreen />);
		const breakdown = screen.getByRole("region", { name: "Your breakdown" });
		expect(
			within(breakdown)
				.getAllByRole("heading")
				.map((h) => `${h.tagName} ${h.textContent}`),
		).toEqual([
			"H2 Take-home a month",
			"H2 Where your salary goes",
			"H2 Zakat, for information",
			"H2 What your employer pays",
			"H2 On your other pages",
			"H3 Your commitments",
			"H3 What this adds up to by 60",
			"H2 How this is worked out",
			"H2 Sources",
		]);
	});

	it("with commitments, what goes to each group and what's left, from the saved salary", async () => {
		saved();
		lines({ kind: "car", amount: 115_483 }, { kind: "rent", amount: 100_000 });
		const { container } = renderInApp(<SalaryScreen />);
		// RM 5,000, age 30, single: take-home RM 4,268.20.
		expect(read(card())).toBe(
			"Your commitments RM 1,154.83 a month goes to loans and credit and RM 1,000.00 to other monthly payments, leaving RM 2,113.37. Take-home uses 2026 rules, from your saved salary. See your commitments",
		);
		expect(figure("loans-total")).toBe("115483");
		expect(figure("payments-total")).toBe("100000");
		expect(figure("left-after")).toBe("211337");
		expect(
			within(card() as HTMLElement).getByRole("link", {
				name: "See your commitments",
			}),
		).toHaveAttribute("href", "/commitments");
		expect(await axe(container)).toHaveNoViolations();
	});

	it("counts as Commitments does: Salary's zakat once, an ended line not at all, a card's minimum", () => {
		saved({ zakat: true });
		lines(
			{ kind: "card", amount: 300_000, statement: "2026-12" },
			// Its last month was November.
			{ kind: "personal", amount: 50_000, monthsLeft: 2, enteredIn: "2026-10" },
			{ kind: "insurance", amount: 120_000, often: "yearly" },
		);
		renderInApp(<SalaryScreen />);
		expect(read(card())).toBe(
			"Your commitments RM 150.00 a month goes to loans and credit and RM 186.25 to other monthly payments, leaving RM 3,931.95. Take-home uses 2026 rules, from your saved salary. See your commitments",
		);
	});

	it("above take-home, says by how much in Commitments' own words, with no figure below zero", () => {
		saved({ salary: 300_000 });
		lines(
			{ kind: "house", amount: 180_000 },
			{ kind: "rent", amount: 120_000 },
		);
		renderInApp(<SalaryScreen />);
		// RM 3,000: take-home RM 2,627.20, so RM 372.80 over.
		expect(read(card())).toBe(
			"Your commitments RM 1,800.00 a month goes to loans and credit and RM 1,200.00 to other monthly payments. Your commitments are RM 372.80 a month more than your take-home. Take-home uses 2026 rules, from your saved salary. See your commitments",
		);
		expect(figure("over")).toBe("37280");
		expect(figure("left-after")).toBeUndefined();
	});

	it("follows the saved salary as it's edited, and this year's rules whatever year is shown", async () => {
		saved();
		lines({ kind: "car", amount: 115_483 });
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		expect(figure("left-after")).toBe(String(426_820 - 115_483));
		const rules = "Take-home uses 2026 rules, from your saved salary.";
		expect(within(card() as HTMLElement).getByText(rules)).toBeVisible();
		// Another year's rules on Salary: the card stays on this year's, as Commitments does, and
		// says so (PM228-1).
		await user.click(screen.getByRole("button", { name: /rules/ }));
		await user.click(screen.getByRole("radio", { name: "2025" }));
		expect(figure("left-after")).toBe(String(426_820 - 115_483));
		expect(within(card() as HTMLElement).getByText(rules)).toBeVisible();
		expect(within(card() as HTMLElement).queryByText(/2025/)).toBeNull();
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		await user.clear(salaryBox());
		await user.type(salaryBox(), "6000");
		const six = breakdown(
			{ salary: 600_000, age: 30, status: "single", children: 0 },
			{ ...DEFAULT_OPTIONS, year: LATEST_YEAR },
		).takeHome;
		await waitFor(() =>
			expect(figure("left-after")).toBe(String(six - 115_483)),
		);
	});

	it("shows at 60 and over too, where Your map's card doesn't", () => {
		saved({ age: 62 });
		lines({ kind: "rent", amount: 100_000 });
		renderInApp(<SalaryScreen />);
		expect(card()).not.toBeNull();
		expect(
			screen.queryByRole("heading", { name: "What this adds up to by 60" }),
		).toBeNull();
		// Alone in its row, it takes the full width (#522).
		expect(card()?.closest("[data-span]")).toHaveAttribute("data-span", "12");
	});

	it("goes with the breakdown after Clear saved details, the commitments with it", async () => {
		saved();
		lines({ kind: "rent", amount: 100_000 });
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		expect(card()).not.toBeNull();
		await clearSaved(user);
		expect(card()).toBeNull();
		// A new salary: the card, with nothing saved.
		await user.type(salaryBox(), "5000");
		await user.type(ageBox(), "30");
		await waitFor(() =>
			expect(read(card())).toBe(
				"Your commitments Add your commitments to see what's left after them. Add your commitments",
			),
		);
	});
});

describe("Salary screen: the way to Tax relief (#333)", () => {
	const SENTENCE = (year: number) =>
		`PCB counts only some reliefs. See what else counts for ${year} on Tax relief.`;
	const lineFor = (year: number) =>
		screen
			.getAllByRole("paragraph")
			.find(
				(p) => (p.textContent ?? "").replace(/\s+/g, " ") === SENTENCE(year),
			);

	it("without a salary: in the empty card, for the latest year's rules, linking to /tax-relief", () => {
		renderInApp(<SalaryScreen />);
		const card = screen.getByRole("heading", { name: EMPTY.title })
			.parentElement as HTMLElement;
		const line = lineFor(LATEST_YEAR) as HTMLElement;
		expect(card.contains(line)).toBe(true);
		expect(card.lastElementChild).toBe(line);
		expect(
			within(line).getByRole("link", { name: "Tax relief" }),
		).toHaveAttribute("href", "/tax-relief");
	});

	it("with a salary: under the tax result, for the year shown, and no figure changes", async () => {
		saved();
		const user = userEvent.setup();
		const { container } = renderInApp(<SalaryScreen />);
		const card = screen.getByRole("heading", { name: "Where your salary goes" })
			.parentElement as HTMLElement;
		const pcb = card.querySelector('[data-figure="pcb"]') as HTMLElement;
		const list = pcb.closest("ul") as HTMLElement;
		const line = lineFor(LATEST_YEAR) as HTMLElement;
		// Right under the deductions, PCB among them, the last thing in their card.
		expect(list.nextElementSibling).toBe(line);
		expect(card.lastElementChild).toBe(line);
		expect(
			within(line).getByRole("link", { name: "Tax relief" }),
		).toHaveAttribute("href", "/tax-relief");
		// One line: the only way to Tax relief on the page.
		expect(
			[...container.querySelectorAll("a")].filter(
				(a) => a.getAttribute("href") === "/tax-relief",
			),
		).toHaveLength(1);
		// The figures are Salary's own, as before (#333): PCB is the breakdown's.
		const expected = breakdown(
			{ salary: 500_000, age: 30, status: "single", children: 0 },
			{ ...DEFAULT_OPTIONS, year: LATEST_YEAR },
		);
		expect(pcb.getAttribute("data-sen")).toBe(String(expected.pcb.amount));
		expect(line.querySelector("[data-figure]")).toBeNull();
		// The year follows Salary's year option.
		const other = YEARS.find((y) => y !== LATEST_YEAR) as number;
		await user.click(
			screen.getByRole("button", {
				name: `${LATEST_YEAR} rules, change the year`,
			}),
		);
		await user.click(screen.getByRole("radio", { name: String(other) }));
		expect(lineFor(other)).toBeDefined();
		expect(lineFor(LATEST_YEAR)).toBeUndefined();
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

describe("Salary screen: hints for an adopted child and the wife deduction (#447)", () => {
	it("says under Divorced or widowed that a single person with an adopted child picks it, with the label kept", async () => {
		renderInApp(<SalaryScreen />);
		const option = screen.getByRole("radio", { name: /^Divorced or widowed/ });
		expect(option.closest("label")).toHaveTextContent(
			"Divorced or widowedAlso for a single person with an adopted child: LHDN groups them with divorced or widowed people.",
		);
		expect(option).toHaveAttribute("value", "divorced-or-widowed");
		expect(screen.getByRole("radio", { name: "Single" })).toBeInTheDocument();
	});

	it("says PPZ publishes no deduction for a husband, under the wife deduction", () => {
		saved({ status: "married-spouse-working", zakat: true });
		renderInApp(<SalaryScreen />);
		expect(
			screen.getByRole("switch", { name: "Include the deduction for a wife" }),
		).toHaveAccessibleDescription(
			"PPZ lets a husband deduct RM 5,000 a year for his wife. PPZ publishes no deduction for a husband.",
		);
		// brand.md: "RM 5,000" with a no-break space (PM447-4).
		expect(OPTIONS_TEXT.wife.help).toContain("RM\u00a05,000");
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
		await retype(salaryBox(), "6");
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
