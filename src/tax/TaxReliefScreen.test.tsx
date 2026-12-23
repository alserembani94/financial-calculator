// Tax relief, the page with Salary only (#326): the whole page in English, with a saved salary and
// without one. Every expected word is typed here from docs/research/tax-relief-copy.md (§2, §3, §5,
// §11, §12), and every figure is worked by hand (./calculate.test.ts has the working). Its Malay
// twin is TaxReliefScreen.ms.test.tsx.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubResizableWidth } from "#/design-system/test/width";
import { recordState, TELLS_THE_PERSON } from "#/guides/test/names";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { escapeRegExp } from "../escape-reg-exp";

vi.mock("#/devtools", () => ({ default: () => null }));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	localStorage.clear();
});

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as it reads, each part apart from the next, without the word joiners. */
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	// What screen readers skip: the result's characters, which it reads once, whole.
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	for (const part of copy.querySelectorAll(
		"span, p, li, div, h1, h2, h3, label, button, a",
	))
		part.append(" ");
	return norm(copy.textContent ?? "").replaceAll("⁠", "");
};

async function visit(path = "/tax-relief") {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	// The root sets the title in an effect, after the render.
	await act(async () => {});
	return { router, ...view };
}

/** Saved Salary details: RM 6,000.00 at 30, single, unless the record says otherwise. */
const savedSalary = (record: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 600_000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-05",
			...record,
		}),
	);

const figure = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`);
/** The result's amount as screen readers hear it: the figure's own text, read once. */
const refund = () =>
	norm(figure("refund")?.querySelector(".sr-only")?.textContent ?? "");
/** An accessible name, with the money's no-break space read as a space. */
const named = (text: string) => (name: string) => norm(name) === text;
const resultCard = () =>
	screen
		.getByRole("heading", { name: "Possible refund when you file" })
		.closest("section") as HTMLElement;
const yearGroup = () =>
	screen.getByRole("radiogroup", { name: "Financial year" });
const openIncluded = async (user: ReturnType<typeof userEvent.setup>) =>
	user.click(screen.getByRole("button", { name: "See what's included" }));

const TOP = [
	"Tax relief",
	"Your tax reliefs for the year against each limit, and what could come back when you file.",
	"Petawang only does the working-out. It isn't e-Filing and doesn't keep your receipts or records for LHDN, and nothing here is sent to LHDN. You file your return yourself on MyTax, and keep your own receipts.",
	"What you enter stays on this device. Petawang doesn't send it anywhere.",
];
const GOOD_TO_KNOW = [
	"Good to know",
	"Keep receipts for 7 years after the end of the year they're for. LHDN can ask to see them, and a relief without them can be disallowed.",
	"Donations only count when you file. They can't go on Form TP1.",
	"A relief goes to the person who paid. A couple can't both claim the same child's relief in full.",
	"Petawang works this out for a tax resident of Malaysia. A non-resident has no reliefs.",
];
const SOURCES: [string, string][] = [
	[
		"LHDN, Income Tax Act 1967, online version as at 1 January 2026",
		"https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf",
	],
	[
		"Finance Act 2025 (Act 874)",
		"https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3276537_BI/Act%20874%20-%20FINANCE%20ACT%202025.pdf",
	],
	[
		"LHDN, Explanatory notes for Form TP1, 2026",
		"https://www.hasil.gov.my/wp-content/uploads/nota-penerangan-tp1-2026.pdf",
	],
	[
		"LHDN, Public Ruling No. 7/2025, Taxation of a Resident Individual Part I, 5 December 2025",
		"https://www.hasil.gov.my/wp-content/uploads/pr-7-2025.pdf",
	],
	[
		"LHDN, Tax reliefs page",
		"https://www.hasil.gov.my/en/individu/pelepasan-cukai/",
	],
];

describe("Tax relief, with a saved salary (#326)", () => {
	it("the page: title, top, the result card with its figures and lines, and the header's Tools", async () => {
		savedSalary();
		const { container } = await visit();
		expect(document.title).toBe("Tax relief · Petawang");
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Tax relief",
		);
		const page = read(container);
		for (const line of TOP) expect(page).toContain(line);
		// RM 6,000.00 a month, single, 2026: PCB RM 207.50 a month, RM 2,490.00 a year; with the
		// SOCSO and EIS relief (RM 350.00 at 11%), the tax is RM 2,451.50, so about RM 38.50 back.
		const card = resultCard();
		expect(refund()).toBe("About RM 38.50");
		expect(figure("refund")).toHaveAttribute("data-sen", "3850");
		expect(figure("pcb-year")).toHaveAttribute("data-sen", "249000");
		expect(figure("tax-after")).toHaveAttribute("data-sen", "245150");
		expect(read(card)).toBe(
			norm(
				[
					"Possible refund when you file",
					"About RM 38.50",
					"This is an estimate. LHDN decides what counts when it assesses your return.",
					"PCB for the year RM 2,490.00 From Salary: RM 207.50 a month; the year is the 12 deductions LHDN's method makes, each rounded up to 5 sen",
					"Tax after reliefs RM 2,451.50 After your reliefs, donations and rebates",
					"How this is worked out",
					"A payslip's PCB can still differ a little from Petawang's, for example in how EPF relief is spread over the year.",
					"You could still owe tax when you file, for reasons Petawang doesn't know about, such as a bonus, allowances, rent you receive, or PCB taken too low.",
					"Salary's take-home doesn't change. It's an average month: with LHDN's month-by-month method, a payslip's PCB, and so its take-home, can differ from month to month.",
					"Uses 2026 rules, from your saved salary.",
				].join(" "),
			),
		);
		expect(page).not.toContain("No refund from what's entered here.");
		expect(page).not.toContain("Add your salary");
		// Tax relief is under Tools, which is marked.
		const nav = within(screen.getByRole("banner")).getByRole("navigation", {
			name: "Pages",
		});
		const tools = within(nav).getByRole("button", { name: "Tools" });
		expect(tools).toHaveAttribute("data-current", "true");
		expect(await axe(container)).toHaveNoViolations();
	});

	it("Already counted from Salary: one line, then what's included on opening it", async () => {
		savedSalary();
		const { container } = await visit();
		const user = userEvent.setup();
		const heading = screen.getByRole("heading", {
			name: named("RM 13,350.00 already counted from Salary"),
		});
		expect(heading).toHaveAttribute("data-sen", "1335000");
		const section = heading.closest("section") as HTMLElement;
		expect(within(section).getByText("Yourself")).not.toBeVisible();
		expect(
			within(section).queryByRole("link", { name: "Change these on Salary" }),
		).toBeNull();
		await openIncluded(user);
		expect(
			screen.getByRole("button", { name: "See what's included" }),
		).toHaveAttribute("aria-expanded", "true");
		expect(read(section)).toBe(
			norm(
				[
					"RM 13,350.00 already counted from Salary",
					"See what's included",
					"Yourself RM 9,000.00",
					"EPF RM 4,000.00 of RM 4,000.00",
					"SOCSO and EIS RM 350.00 of RM 350.00",
					"Your SOCSO and EIS for the year, without LINDUNG 24 Jam. Most employers leave this relief out of PCB, so it's counted here unless you gave Form TP1.",
					"Yourself, your spouse, your children and EPF are already in Salary's PCB.",
					"Change these on Salary",
				].join(" "),
			),
		);
		expect(figure("counted-socso-eis")).toHaveAttribute("data-sen", "35000");
		expect(
			within(section).getByRole("link", { name: "Change these on Salary" }),
		).toHaveAttribute("href", "/salary#edit");
		expect(await axe(container)).toHaveNoViolations();
	});

	it("a spouse at home and two children: their rows; Salary's zakat shows once, and counts nothing until asked how it's paid (#329)", async () => {
		savedSalary({
			salary: 800_000,
			age: 40,
			status: "married-spouse-not-working",
			children: 2,
			zakat: true,
		});
		await visit();
		const user = userEvent.setup();
		await openIncluded(user);
		const section = screen
			.getByRole("heading", {
				name: named("RM 21,350.00 already counted from Salary"),
			})
			.closest("section") as HTMLElement;
		const text = read(section);
		for (const line of [
			"Yourself RM 9,000.00",
			"Your spouse, who has no income RM 4,000.00",
			"2 children under 18, RM 2,000.00 each RM 4,000.00",
			"EPF RM 4,000.00 of RM 4,000.00",
			"SOCSO and EIS RM 350.00 of RM 350.00",
		])
			expect(text).toContain(line);
		// Salary's zakat, RM 144.67 a month × 12, shown once, outside "Already counted".
		expect(text).not.toMatch(/zakat/i);
		expect(figure("zakat")).toHaveAttribute("data-sen", "173604");
		expect(read(document.body)).toContain(
			"How is your zakat paid? Zakat: RM 1,736.04, not counted until you choose how it's paid",
		);
		expect(
			screen.getByRole("heading", {
				level: 3,
				name: "How is your zakat paid?",
			}),
		).toBeInTheDocument();
		expect(read(document.querySelector('[data-note="zakat-unanswered"]'))).toBe(
			"Zakat: RM 1,736.04, not counted until you choose how it's paid",
		);
		// The month's figure × 12 (#452): why it can be a few sen from Salary's yearly zakat.
		expect(read(document.querySelector('[data-note="zakat-working"]'))).toBe(
			"RM 144.67 a month × 12",
		);
		// Unanswered, zakat isn't in the tax after reliefs' note (PM329-1).
		expect(read(figure("tax-after")?.parentElement ?? null)).not.toMatch(
			/zakat/i,
		);
		// With zakat, PPZ's source is listed, apart, with the day it was checked (PM329-3).
		const sources = screen
			.getByRole("heading", { name: "Sources" })
			.closest("section") as HTMLElement;
		expect(read(sources)).toContain(
			"Checked 12 December 2026. PPZ, Zakat on income, and the nisab for each year (opens in a new tab) Checked 5 November 2026.",
		);
		// Not yet answered, nothing changes. PCB RM 387.50 a month, RM 4,650.00 in the year; the tax after reliefs is RM 4,583.50.
		expect(figure("pcb-year")).toHaveAttribute("data-sen", "465000");
		expect(figure("tax-after")).toHaveAttribute("data-sen", "458350");
		expect(refund()).toBe("About RM 66.50");
	});

	it("one child: the row says no amount in its words, only in its amount", async () => {
		savedSalary({ status: "married-spouse-working", children: 1 });
		await visit();
		await openIncluded(userEvent.setup());
		expect(read(document.body)).toContain("1 child under 18 RM 2,000.00");
	});

	it("no tax to refund: says so, with RM 0.00", async () => {
		savedSalary({ salary: 200_000 });
		await visit();
		expect(refund()).toBe("RM 0.00");
		expect(read(resultCard())).toContain(
			"This is an estimate. LHDN decides what counts when it assesses your return. No refund from what's entered here.",
		);
	});

	it("PCB's note: RM 0.00 a month ends there; under RM 10.00 a month it says later months take it (PM443-4)", async () => {
		savedSalary({ salary: 200_000 });
		const first = await visit();
		expect(read(resultCard())).toContain(
			"PCB for the year RM 0.00 From Salary: RM 0.00 a month Tax after reliefs",
		);
		first.unmount();
		// RM3,500: RM 1.70 a month on average, RM 20.00 in the year (pcb.md §3.11).
		savedSalary({ salary: 350_000 });
		await visit();
		expect(figure("pcb-year")).toHaveAttribute("data-sen", "2000");
		expect(read(resultCard())).toContain(
			"From Salary: RM 1.70 a month; the year is the 12 deductions LHDN's method makes, each rounded up to 5 sen, with nothing deducted in a month when PCB would be under RM 10.00, so later months take it Tax after reliefs",
		);
	});

	it("the Financial year option: Salary's, opening on 2026 in December, with no filing line", async () => {
		savedSalary();
		await visit();
		const group = yearGroup();
		expect(group).toHaveAccessibleDescription(
			"The year whose EPF, SOCSO, EIS and tax rules are used.",
		);
		expect(
			within(group)
				.getAllByRole("radio")
				.map((r) => [r.getAttribute("value"), (r as HTMLInputElement).checked]),
		).toEqual([
			["2025", false],
			["2026", true],
		]);
		const page = read(document.body);
		expect(page).toContain("Worked out for a tax resident of Malaysia.");
		expect(page).not.toContain("return by 30 April");
	});

	it("choosing 2025 works the year out under 2025's rules; kept for the visit in this tab, never saved (#449)", async () => {
		savedSalary();
		const before = localStorage.getItem(salaryStorageKey);
		const { unmount } = await visit();
		const user = userEvent.setup();
		await user.click(within(yearGroup()).getByRole("radio", { name: "2025" }));
		expect(read(resultCard())).toContain(
			"Uses 2025 rules, from your saved salary.",
		);
		expect(figure("pcb-year")).toHaveAttribute("data-sen", "249000");
		expect(localStorage.getItem(salaryStorageKey)).toBe(before);
		expect(Object.keys(localStorage)).toEqual([salaryStorageKey]);
		expect(sessionStorage.getItem("petawang-tax-year")).toBe("2025");
		unmount();
		// Back in the same tab: the year chosen, with its rules (#449).
		const again = await visit();
		expect(
			within(yearGroup()).getByRole("radio", { name: "2025" }),
		).toBeChecked();
		expect(read(resultCard())).toContain(
			"Uses 2025 rules, from your saved salary.",
		);
		again.unmount();
		// Clear saved details forgets it: the default again.
		clear();
		savedSalary();
		await visit();
		expect(
			within(yearGroup()).getByRole("radio", { name: "2026" }),
		).toBeChecked();
	});

	it("a stored year the page doesn't offer is ignored: the default (#449)", async () => {
		savedSalary();
		sessionStorage.setItem("petawang-tax-year", "2027");
		await visit();
		expect(
			within(yearGroup()).getByRole("radio", { name: "2026" }),
		).toBeChecked();
	});

	it("from 1 January to 30 April: opens on the year before, with the filing line", async () => {
		vi.setSystemTime(new Date("2026-02-15T09:00:00"));
		savedSalary();
		await visit();
		expect(
			within(yearGroup()).getByRole("radio", { name: "2025" }),
		).toBeChecked();
		expect(read(document.body)).toContain(
			"Most people file their 2025 return by 30 April.",
		);
		expect(read(resultCard())).toContain(
			"Uses 2025 rules, from your saved salary.",
		);
	});

	it("Good to know and the sources, each source opening in a new tab", async () => {
		savedSalary();
		await visit();
		const know = screen
			.getByRole("heading", { name: "Good to know" })
			.closest("section") as HTMLElement;
		expect(read(know)).toBe(norm(GOOD_TO_KNOW.join(" ")));
		const sources = screen
			.getByRole("heading", { name: "Sources" })
			.closest("section") as HTMLElement;
		const links = within(sources).getAllByRole("link");
		expect(
			links.map((a) => [
				norm(a.textContent ?? "").replace(" (opens in a new tab)", ""),
				a.getAttribute("href"),
			]),
		).toEqual(SOURCES);
		for (const a of links) expect(a).toHaveAttribute("target", "_blank");
		expect(read(sources)).toContain("Checked 12 December 2026.");
	});

	it("tells the person nothing to do, and says nothing about a record", async () => {
		savedSalary();
		const { container } = await visit();
		await openIncluded(userEvent.setup());
		const page = read(container);
		expect(page).not.toMatch(TELLS_THE_PERSON);
		expect(recordState(page)).toEqual([]);
	});
});

describe("Tax relief's link to its guide (#334, PM334-4)", () => {
	it("the top links to How tax relief works, with or without a saved salary", async () => {
		savedSalary();
		const { unmount } = await visit();
		const link = within(screen.getByRole("main")).getByRole("link", {
			name: "How tax relief works",
		});
		expect(link).toHaveAttribute("href", "/reliefs");
		expect(link).toHaveAttribute("id", "tax-relief-to-guide");
		// At the top, before the result card.
		expect(
			link.compareDocumentPosition(resultCard()) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		unmount();
		clear();
		await visit();
		expect(
			within(screen.getByRole("main")).getByRole("link", {
				name: "How tax relief works",
			}),
		).toHaveAttribute("href", "/reliefs");
	});
});

describe("Tax relief, without a saved salary (#295)", () => {
	it("asks for the salary, links to Salary's form, and shows no row from Salary", async () => {
		const { container } = await visit();
		const card = screen
			.getByRole("heading", { name: "Add your salary to see the tax" })
			.closest("section") as HTMLElement;
		expect(read(card)).toBe(
			norm(
				"Add your salary to see the tax Your reliefs and their limits are listed below. The tax and a possible refund need your salary. Add your salary",
			),
		);
		expect(
			within(card).getByRole("link", { name: "Add your salary" }),
		).toHaveAttribute("href", "/salary#edit");
		const page = read(container);
		for (const line of [...TOP, ...GOOD_TO_KNOW]) expect(page).toContain(line);
		// The year option still shows; the result, Already counted and every RM figure don't.
		expect(yearGroup()).toBeInTheDocument();
		expect(
			screen.queryByRole("heading", { name: "Possible refund when you file" }),
		).toBeNull();
		expect(page).not.toContain("already counted from Salary");
		expect(page).not.toContain("See what's included");
		expect(page).not.toMatch(/RM\s?\d/);
		expect(document.querySelector("[data-figure]")).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("a saved record without a salary is no salary", async () => {
		savedSalary({ salary: null });
		await visit();
		expect(
			screen.getByRole("heading", { name: "Add your salary to see the tax" }),
		).toBeInTheDocument();
		expect(document.querySelector("[data-figure]")).toBeNull();
	});
});

// Two columns from lg (#418, spec #415): the questions on the left; the result with Limits used
// on the right. Crossing lg (a window resized, text zoomed) moves the result, never the questions,
// so what's focused in them stays focused.
describe("Tax relief in two columns from lg (#418)", () => {
	afterEach(() => vi.unstubAllGlobals());

	it("puts the result and Limits used in the result column, after the questions", async () => {
		stubResizableWidth(true);
		savedSalary();
		await visit();
		const column = document.querySelector("[data-column='result']");
		expect(column).not.toBeNull();
		expect(column?.contains(resultCard())).toBe(true);
		expect(
			column?.contains(screen.getByRole("region", { name: "Limits used" })),
		).toBe(true);
		const inputs = document.querySelector("[data-column='inputs']");
		expect(inputs?.contains(yearGroup())).toBe(true);
		expect(
			Boolean(
				inputs &&
					column &&
					inputs.compareDocumentPosition(column) &
						Node.DOCUMENT_POSITION_FOLLOWING,
			),
		).toBe(true);
	});

	it("keeps the questions, and the focus in them, when the window crosses lg", async () => {
		const width = stubResizableWidth(true);
		savedSalary();
		await visit();
		const [radio] = within(yearGroup()).getAllByRole("radio");
		act(() => radio.focus());
		expect(radio).toHaveFocus();
		width.resize(false);
		expect(document.querySelector("[data-column='result']")).toBeNull();
		expect(radio.isConnected).toBe(true);
		expect(radio).toHaveFocus();
		width.resize(true);
		expect(document.querySelector("[data-column='result']")).not.toBeNull();
		expect(radio).toHaveFocus();
	});
});

// The result and the explanations move between the columns as the window crosses lg; what's
// focused or open in them is kept (CR418-1). And the order on each side of lg (CR418-3, QA418-2).
describe("Tax relief crossing lg (#418 review)", () => {
	afterEach(() => vi.unstubAllGlobals());

	const heading = (name: string) => screen.getByRole("heading", { name });
	const follows = (first: Element, then: Element) =>
		Boolean(
			first.compareDocumentPosition(then) & Node.DOCUMENT_POSITION_FOLLOWING,
		);
	const working = () =>
		within(resultCard()).getByRole("button", {
			name: "How this is worked out",
		});

	it("below lg reads the result, the questions, Limits used, then Good to know and the sources", async () => {
		stubResizableWidth(false);
		savedSalary();
		await visit();
		expect(document.querySelector("[data-column='result']")).toBeNull();
		expect(document.querySelector("[data-column='more']")).toBeNull();
		const limits = screen.getByRole("region", { name: "Limits used" });
		expect(follows(resultCard(), yearGroup())).toBe(true);
		expect(follows(yearGroup(), limits)).toBe(true);
		expect(follows(limits, heading("Good to know"))).toBe(true);
		expect(follows(heading("Good to know"), heading("Sources"))).toBe(true);
	});

	it("from lg puts Good to know and the sources under the questions, in the more column", async () => {
		stubResizableWidth(true);
		savedSalary();
		await visit();
		const more = document.querySelector("[data-column='more']");
		expect(more?.contains(heading("Good to know"))).toBe(true);
		expect(more?.contains(heading("Sources"))).toBe(true);
		expect(
			more?.contains(screen.getByRole("region", { name: "Limits used" })),
		).toBe(false);
	});

	it("keeps How this is worked out open, and focused, both ways", async () => {
		const width = stubResizableWidth(true);
		savedSalary();
		await visit();
		const user = userEvent.setup();
		await user.click(working());
		expect(working()).toHaveAttribute("aria-expanded", "true");
		expect(working()).toHaveFocus();
		width.resize(false);
		expect(document.querySelector("[data-column='result']")).toBeNull();
		expect(working()).toHaveAttribute("aria-expanded", "true");
		expect(working()).toHaveFocus();
		width.resize(true);
		expect(
			document.querySelector("[data-column='result']")?.contains(working()),
		).toBe(true);
		expect(working()).toHaveAttribute("aria-expanded", "true");
		expect(working()).toHaveFocus();
	});

	it("keeps the focus on a source link, both ways", async () => {
		const width = stubResizableWidth(true);
		savedSalary();
		await visit();
		const source = () =>
			screen.getByRole("link", {
				name: new RegExp(`^${escapeRegExp(SOURCES[4][0])}`),
			});
		act(() => source().focus());
		width.resize(false);
		expect(source()).toHaveFocus();
		width.resize(true);
		expect(source()).toHaveFocus();
		expect(
			document.querySelector("[data-column='more']")?.contains(source()),
		).toBe(true);
	});
});
