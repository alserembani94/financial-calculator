// What the Salary screen shows of other pages: the Commitments card (#228) and the ways to Tax relief
// (#333) and Pay changes (#586).

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { breakdown, DEFAULT_OPTIONS, LATEST_YEAR, YEARS } from "#/breakdown";
import { renderInApp } from "#/design-system/test/render";
import { text } from "#/design-system/test/text";
import { SalaryScreen } from "./SalaryScreen";
import { clearSaved } from "./shared/test/clear-saved";
import { ageBox, freshSalary, salaryBox, saved } from "./test/salary-screen";
import { EMPTY } from "./wording";

freshSalary();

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
	const figure = (name: string) =>
		card()?.querySelector(`[data-figure="${name}"]`)?.getAttribute("data-sen");

	it("with none saved, says what Commitments adds, with the way there, before Your map's card", () => {
		saved();
		renderInApp(<SalaryScreen />);
		expect(text(card())).toBe(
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
		expect(text(card())).toBe(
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
		expect(text(card())).toBe(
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
		expect(text(card())).toBe(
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
			{ salary: 600_000, otherPay: [], age: 30, status: "single", children: 0 },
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
			expect(text(card())).toBe(
				"Your commitments Add your commitments to see what's left after them. Add your commitments",
			),
		);
	});
});

describe("Salary screen: the ways to Pay changes (#586)", () => {
	it("links it under the pay fields, and where a bonus is left out", async () => {
		const user = userEvent.setup();
		renderInApp(<SalaryScreen />);
		const link = () => screen.getByRole("link", { name: "Pay changes" });
		const add = screen.getByRole("button", { name: "Add other pay" });
		expect(link()).toHaveAttribute("href", "/pay-changes");
		expect(add.compareDocumentPosition(link())).toBe(
			Node.DOCUMENT_POSITION_FOLLOWING,
		);
		expect(link().compareDocumentPosition(ageBox())).toBe(
			Node.DOCUMENT_POSITION_FOLLOWING,
		);
		await user.click(add);
		const sheet = screen.getByRole("dialog");
		expect(text(sheet)).toContain(
			"and any yearly bonus. Add a bonus on Pay changes.",
		);
		expect(
			within(sheet).getByRole("link", { name: "Pay changes" }),
		).toHaveAttribute("href", "/pay-changes");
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
			{ salary: 500_000, otherPay: [], age: 30, status: "single", children: 0 },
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

describe("Salary screen: where its zakat also counts (#652)", () => {
	const line = () =>
		screen.queryByText(/^This zakat also counts in/, { selector: "p" });

	it("says so with two links while zakat shows, and nothing without it", async () => {
		saved({ zakat: true });
		renderInApp(<SalaryScreen />);
		expect(text(line())).toBe(
			"This zakat also counts in Commitments and Tax relief. You can add other kinds in Commitments.",
		);
		expect(
			within(line() as HTMLElement)
				.getAllByRole("link")
				.map((link) => [link.textContent, link.getAttribute("href")]),
		).toEqual([
			["Commitments", "/commitments"],
			["Tax relief", "/tax-relief"],
		]);
		await userEvent
			.setup()
			.click(screen.getByRole("switch", { name: /Show zakat/ }));
		expect(line()).toBeNull();
	});
});
