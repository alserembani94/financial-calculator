// The Salary screen (#13): typing the details, their errors, and the breakdown that follows. What it
// saves is in SalaryScreen.saving.test.tsx; what it shows of other pages in
// SalaryScreen.elsewhere.test.tsx.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { LATEST_YEAR, PPZ_SOURCE, sources, YEARS } from "#/breakdown";
import { renderInApp } from "#/design-system/test/render";
import { rulesFile } from "#/seo/rules-file";
import { escapeRegExp } from "../escape-reg-exp";
import { SalaryScreen } from "./SalaryScreen";
import { clearSaved } from "./shared/test/clear-saved";
import { load } from "./storage";
import {
	ageBox,
	freshSalary,
	salaryBox,
	saved,
	status,
	takeHome,
	wait,
} from "./test/salary-screen";
import { ASSUMPTIONS, EMPTY, OPTIONS_TEXT } from "./wording";

freshSalary();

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
		expect(within(region).getAllByText(/RM\s4,283\.20/).length).toBeGreaterThan(
			0,
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("works out a salary below the minimum wage, with a warning and no error", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		await user.type(ageBox(), "30");
		await user.type(salaryBox(), "1500");
		await user.tab();
		await waitFor(() => expect(takeHome()).toBeInTheDocument());
		expect(salaryBox()).not.toHaveAttribute("aria-invalid");
		expect(
			screen.getByText(
				/^This salary is below the minimum wage, RM\s1,700\.00 a month$/,
			),
		).toBeInTheDocument();
	});

	it("takes a salary of RM0: nothing is deducted, and it's saved", async () => {
		const user = userEvent.setup();
		const { container } = renderInApp(<SalaryScreen />);
		const sen = (key: string) =>
			container
				.querySelector(`[data-figure="${key}"]`)
				?.getAttribute("data-sen");
		await user.type(ageBox(), "30");
		await user.type(salaryBox(), "0");
		await user.tab();
		await waitFor(() => expect(takeHome()).toBeInTheDocument());
		expect(sen("take-home")).toBe("0");
		expect(sen("total-deductions")).toBe("0");
		expect(screen.getByText(/^0% of RM\s0\.00/)).toBeInTheDocument();
		expect(container).not.toHaveTextContent("NaN");
		expect(load()).toMatchObject({ kind: "saved", saved: { salary: 0 } });
		expect(await axe(container)).toHaveNoViolations();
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
		expect(screen.getByText("Enter RM0 or more")).toBeInTheDocument();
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

describe("Salary screen: focus, announcements and the year's options", () => {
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
			screen.getByRole("button", { name: "2027 rules, change the year" }),
		);
		await user.click(screen.getByRole("radio", { name: "2025" }));
		expect(skbbk()).toBeNull();
		await user.click(screen.getByRole("radio", { name: "2026" }));
		expect(skbbk()).not.toBeChecked();
	});
});

describe("Salary screen: when an error shows", () => {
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
