// Commitments (#218, spec #205 "Testing Decisions", seam 4): the whole page rendered in the app,
// through the router, with what's saved in storage. Every expected word is typed here from
// docs/research/commitments-copy.md, never imported from the wording module, so a change of
// wording fails a test. Only `Date` is faked, so timers and typing run as usual.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubResizableWidth } from "#/design-system/test/width";
import {
	NAMED_BUREAUS_AND_LENDERS,
	recordState,
	TELLS_THE_PERSON,
} from "#/guides/test/names";
import { arrive, readUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, load, salaryStorageKey } from "#/salary/storage";
import { PAGES, type PageEntry } from "#/seo/pages";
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
	localStorage.clear();
	sessionStorage.clear();
});

/** One space for any run of white space, the no-break space after "RM" included. */
const norm = (value: string) => value.replace(/\s+/g, " ").trim();

/** Each kind's name example (#437), by the kind's name on the picker: none names a brand. */
const NAME_EXAMPLES: Record<string, string> = {
	"House loan": "Family home",
	"Car or motorbike loan": "Everyday car",
	"Personal loan": "Home renovation",
	"Credit card": "Groceries card",
	"Buy now, pay later": "New phone",
	"PTPTN or study loan": "Degree loan",
	"Other loan": "Cooperative loan",
	Rent: "Room near work",
	"Insurance or takaful": "Medical card",
	"Other regular payment": "Gym membership",
};

async function visit(path = "/commitments") {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

const savedLines = (lines: Partial<Line>[]) =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: lines.map((line, i) => ({
				id: i + 1,
				kind: "car",
				amount: 70_670,
				name: "",
				enteredIn: "2026-11",
				...line,
			})),
		}),
	);
const stored = () =>
	JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null") as {
		lines: Line[];
	} | null;

const sheet = () => screen.getByRole("dialog");
const addButton = () =>
	screen.getByRole("button", { name: "Add a commitment" });
const list = (name: string) => screen.getByRole("region", { name });
const LOANS = "Loans and credit";
const PAYMENTS = "Other monthly payments";

/** A node's text as it reads, each part apart from the next. */
const read = (node: Element) => {
	const copy = node.cloneNode(true) as Element;
	for (const part of copy.querySelectorAll("span, p, div, button, h2, h3"))
		part.append(" ");
	return norm(copy.textContent ?? "");
};
/** The page's foot line to Tax relief (#333), or null when it isn't shown. */
const TAX_RELIEF_LINE =
	"Some of these may count for tax relief. See Tax relief.";
const taxReliefLine = () =>
	screen
		.queryAllByRole("paragraph")
		.find((p) => norm(p.textContent ?? "") === TAX_RELIEF_LINE) ?? null;
/** A row as it reads without its CCRIS tag, which the #226 tests read on their own. */
const untagged = (row: Element) => {
	const copy = row.cloneNode(true) as Element;
	for (const tag of copy.querySelectorAll("[data-ccris-tag]")) tag.remove();
	return read(copy);
};
/** A list's rows as they read: the name, any kind under it, and the amount. */
const rows = (name: string) =>
	within(list(name)).queryAllByRole("listitem").map(untagged);
const total = (name: string) =>
	norm(list(name).querySelector(`[data-figure$="-total"]`)?.textContent ?? "");

/** Opens the picker and the kind's form. */
async function pick(user: ReturnType<typeof userEvent.setup>, kind: string) {
	await user.click(addButton());
	await user.click(within(sheet()).getByRole("button", { name: kind }));
	return sheet();
}

/** Adds a line through the sheet: the amount, and a name if given. */
async function add(
	user: ReturnType<typeof userEvent.setup>,
	kind: string,
	amount: string,
	name?: string,
) {
	const form = await pick(user, kind);
	const field = within(form).getAllByRole("textbox")[0];
	await user.type(field, amount);
	if (name)
		await user.type(
			within(form).getByRole("textbox", { name: "Name (optional)" }),
			name,
		);
	await user.click(within(form).getByRole("button", { name: /^Save/ }));
	await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

describe("Commitments: the page", () => {
	it("is its own route, with the registry's title, the h1, the intro and the privacy line", async () => {
		const { router, container } = await visit();
		expect(router.state.matches.at(-1)?.routeId).toBe("/commitments");
		expect(document.title).toBe(
			"Your commitments: loans and monthly payments · Petawang",
		);
		expect(document.title).toBe(
			(PAGES.find((p) => p.id === "commitments") as PageEntry).title,
		);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Your commitments",
		);
		for (const line of [
			"Your loans and other monthly payments, and what's left of your take-home after them.",
			"What you enter stays on this device. Petawang doesn't send it anywhere.",
			"Nothing added yet. Add a loan, a card or a payment you make every month.",
			"Not sure what you owe? Your CCRIS report from Bank Negara Malaysia lists the loans banks have on record. It's free on eCCRIS.",
		])
			expect(screen.getByText(line)).toBeInTheDocument();
		// Under Tools, between Salary and Your map in the header (#324): Tools is marked, as this page
		// is one of its tools.
		const nav = within(screen.getByRole("banner")).getByRole("navigation", {
			name: "Pages",
		});
		expect(
			within(nav)
				.getAllByRole("link")
				.map((a) => [a.textContent, a.getAttribute("href")]),
		).toEqual([
			["Salary", "/salary"],
			["Your map", "/map"],
		]);
		const tools = within(nav).getByRole("button", { name: "Tools" });
		expect(tools).toHaveAttribute("data-current", "true");
		expect(tools).toHaveAccessibleDescription("This page is in this list");
		// No lists and no saved note before anything is added.
		expect(screen.queryByRole("region", { name: LOANS })).toBeNull();
		expect(screen.queryByText("Saved on this device.")).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("works with no salary saved, and reads none", async () => {
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		await visit();
		const user = userEvent.setup();
		await add(user, "House loan", "1500");
		expect(total(LOANS)).toBe("RM 1,500.00");
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
	});
});

/** Saved Salary details: RM 5,000.00 at 30, single, gives RM 4,268.20 take-home on 2026 rules. */
const savedSalary = (record: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500_000,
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
/** The prototype's worked example (#197): RM 1,154.83 of loans and credit, RM 1,000.00 of others. */
const EXAMPLE: Partial<Line>[] = [
	{ kind: "car", amount: 70_670, name: "Myvi" },
	{ kind: "ptptn", amount: 17_813 },
	{ kind: "card", amount: 300_000 },
	{ kind: "bnpl", amount: 12_000 },
	{ kind: "rent", amount: 90_000, name: "Room in Setapak" },
	{ kind: "insurance", amount: 10_000 },
];
const HERO = "Left after commitments a month";
const hero = () => screen.getByRole("region", { name: HERO });
/** The bar, found by its whole text alternative, read with plain spaces. */
const bar = (alternative: string) =>
	within(hero()).getByRole("img", {
		name: (name) => norm(name) === alternative,
	});
const figureOf = (name: string) =>
	hero().querySelector(`[data-figure="${name}"]`);

describe("Commitments: what's left after them (#219)", () => {
	it("leads with what's left of take-home, the line under it, the bar, the legend and the rules line", async () => {
		savedSalary();
		savedLines(EXAMPLE);
		const { container } = await visit();
		expect(
			screen.getByRole("heading", { level: 2, name: HERO }),
		).toBeInTheDocument();
		expect(norm(figureOf("left-after")?.textContent ?? "")).toBe(
			// Shown once, and read once.
			"RM 2,113.37RM 2,113.37",
		);
		expect(figureOf("left-after")).toHaveAttribute("data-sen", "211337");
		expect(
			within(hero()).getByText(
				"From RM 4,268.20 take-home, after RM 2,154.83 of commitments",
			),
		).toHaveAttribute("data-sen", "426820");
		expect(
			bar(
				"Of RM 4,268.20 take-home: loans and credit RM 1,154.83 (27.06%), other monthly payments RM 1,000.00 (23.43%), left after these RM 2,113.37 (49.51%).",
			),
		).toBeInTheDocument();
		// Three legend lines, each amount and its share; the share is read as a share of take-home.
		expect(within(hero()).getAllByRole("listitem").map(read)).toEqual([
			"Loans and credit RM 1,154.83 · 27.06% 27.06% of take-home",
			"Other monthly payments RM 1,000.00 · 23.43% 23.43% of take-home",
			"Left after these RM 2,113.37 · 49.51% 49.51% of take-home",
		]);
		expect(
			[...hero().querySelectorAll("[data-figure^='hero-']")].map((f) => [
				f.getAttribute("data-figure"),
				f.getAttribute("data-sen") ?? f.getAttribute("data-basis-points"),
			]),
		).toEqual([
			["hero-loans", "115483"],
			["hero-loans-share", "2706"],
			["hero-payments", "100000"],
			["hero-payments-share", "2343"],
			["hero-left", "211337"],
			["hero-left-share", "4951"],
		]);
		for (const share of ["27.06%", "23.43%", "49.51%"])
			expect(within(hero()).getByText(`${share} of take-home`)).toHaveClass(
				"sr-only",
			);
		expect(
			within(hero()).getByText(
				"Take-home uses 2026 rules, from your saved salary.",
			),
		).toBeInTheDocument();
		// Three segments, in the legend's order; no "Add your salary" card; nothing over.
		expect(
			[...hero().querySelectorAll("[role=img] [data-part]")].map((b) =>
				b.getAttribute("data-part"),
			),
		).toEqual(["loans", "payments", "left"]);
		expect(screen.queryByText("Add your salary to compare")).toBeNull();
		expect(figureOf("over")).toBeNull();
		// The lists are still there, after the results in the page's order.
		expect(total(LOANS)).toBe("RM 1,154.83");
		expect(
			hero().compareDocumentPosition(list(LOANS)) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("follows the list as lines are added, edited and removed", async () => {
		savedSalary();
		await visit();
		const user = userEvent.setup();
		// No lines yet: all of take-home is left.
		expect(figureOf("left-after")).toHaveAttribute("data-sen", "426820");
		expect(within(hero()).getAllByRole("listitem").map(read)).toEqual([
			"Loans and credit RM 0.00 · 0.00% 0.00% of take-home",
			"Other monthly payments RM 0.00 · 0.00% 0.00% of take-home",
			"Left after these RM 4,268.20 · 100.00% 100.00% of take-home",
		]);
		expect(
			[...hero().querySelectorAll("[role=img] [data-part]")].map((b) =>
				b.getAttribute("data-part"),
			),
		).toEqual(["left"]);
		await add(user, "House loan", "1500");
		expect(figureOf("left-after")).toHaveAttribute("data-sen", "276820");
		expect(
			within(hero()).getByText(
				"From RM 4,268.20 take-home, after RM 1,500.00 of commitments",
			),
		).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Edit house loan" }));
		const amount = within(sheet()).getAllByRole("textbox")[0];
		await user.clear(amount);
		await user.type(amount, "1000");
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(figureOf("left-after")).toHaveAttribute("data-sen", "326820");
		await user.click(screen.getByRole("button", { name: "Edit house loan" }));
		await user.click(
			within(sheet()).getByRole("button", { name: "Remove this commitment" }),
		);
		await user.click(
			within(within(sheet()).getByRole("group")).getByRole("button", {
				name: "Remove",
			}),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(figureOf("left-after")).toHaveAttribute("data-sen", "426820");
	});

	it("states commitments above take-home as an amount, and the figure goes below zero", async () => {
		// RM 1,700.00 gives RM 1,489.10 take-home.
		savedSalary({ salary: 170_000 });
		savedLines([
			{ kind: "house", amount: 150_000 },
			{ kind: "rent", amount: 50_000 },
		]);
		const { container } = await visit();
		expect(figureOf("left-after")).toHaveAttribute("data-sen", "-51090");
		expect(
			norm(
				figureOf("left-after")?.querySelector(".sr-only")?.textContent ?? "",
			),
		).toBe("-RM 510.90");
		expect(
			within(hero()).getByText(
				"Your commitments are RM 510.90 a month more than your take-home.",
			),
		).toHaveAttribute("data-sen", "51090");
		expect(
			bar(
				"Of RM 1,489.10 take-home: loans and credit RM 1,500.00 (100.73%), other monthly payments RM 500.00 (33.58%), left after these -RM 510.90 (-34.31%).",
			),
		).toBeInTheDocument();
		expect(within(hero()).getAllByRole("listitem").map(read)).toEqual([
			"Loans and credit RM 1,500.00 · 100.73% 100.73% of take-home",
			"Other monthly payments RM 500.00 · 33.58% 33.58% of take-home",
			"Left after these -RM 510.90 · -34.31% -34.31% of take-home",
		]);
		// The bar shows the two groups only: nothing is left to draw.
		expect(
			[...hero().querySelectorAll("[role=img] [data-part]")].map((b) =>
				b.getAttribute("data-part"),
			),
		).toEqual(["loans", "payments"]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("uses this year's rules and the saved SKBBK choice, whatever year Salary showed last", async () => {
		// Without SKBBK, RM 5,000.00 gives RM 4,305.35. The year isn't saved: 2026 is the latest.
		savedSalary({ skbbk: false, year: 2025 });
		await visit();
		expect(figureOf("left-after")).toHaveAttribute("data-sen", "430535");
		expect(
			within(hero()).getByText(
				"Take-home uses 2026 rules, from your saved salary.",
			),
		).toBeInTheDocument();
	});

	it("uses a prefilled link's unsaved details while they show, and says so (#229)", async () => {
		savedSalary();
		arrive("#gross=8000&age=40&status=single", load());
		expect(readUnsaved()?.values.salary).toBe(800_000);
		await visit();
		// RM 8,000 at 40, single: take-home RM 6,519.50, this year's rules.
		expect(figureOf("left-after")).toHaveAttribute("data-sen", "651950");
		expect(
			within(hero()).getByText(
				"Take-home uses 2026 rules, from the salary in the link.",
			),
		).toBeInTheDocument();
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Discard" }));
		await waitFor(() =>
			expect(figureOf("left-after")).toHaveAttribute("data-sen", "426820"),
		);
		expect(
			within(hero()).getByText(
				"Take-home uses 2026 rules, from your saved salary.",
			),
		).toBeInTheDocument();
	});

	it.each([
		["no salary saved", undefined],
		["saved details without a salary", { salary: null }],
		["saved details without an age", { age: null }],
	])(
		"with %s, says to add the salary, linking to Salary's details form",
		async (_, record) => {
			if (record) savedSalary(record);
			savedLines(EXAMPLE);
			const { router, container } = await visit();
			expect(screen.queryByRole("region", { name: HERO })).toBeNull();
			const card = screen.getByRole("region", {
				name: "Add your salary to compare",
			});
			expect(
				within(card).getByRole("heading", {
					level: 2,
					name: "Add your salary to compare",
				}),
			).toBeInTheDocument();
			expect(
				within(card).getByText(
					"Your commitments are listed with their totals. Add your salary to see what's left after them.",
				),
			).toBeInTheDocument();
			// The lists and their totals still work.
			expect(total(LOANS)).toBe("RM 1,154.83");
			expect(total(PAYMENTS)).toBe("RM 1,000.00");
			expect(screen.queryByText(/rules, from your saved salary/)).toBeNull();
			const link = within(card).getByRole("link", { name: "Add your salary" });
			expect(link).toHaveAttribute("href", "/salary#edit");
			expect(await axe(container)).toHaveNoViolations();
			await userEvent.setup().click(link);
			await waitFor(() =>
				expect(router.state.location.pathname).toBe("/salary"),
			);
			// Salary opens its details form there, and takes `#edit` out of the address once read.
			await screen.findByRole("heading", { level: 1, name: /salary/i });
		},
	);
});

describe("Commitments: the picker", () => {
	it("shows the ten kinds in their two groups, each group's DSR note and each kind's example", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		await user.click(addButton());
		const dialog = sheet();
		expect(dialog).toHaveAccessibleName("Add a commitment");
		expect(
			within(dialog).getByText("What kind of commitment?"),
		).toBeInTheDocument();
		const group = (name: string) =>
			within(dialog).getByRole("region", { name });
		const kinds = (name: string) =>
			within(group(name))
				.getAllByRole("button")
				.map((b) => [
					b.textContent,
					b.getAttribute("aria-describedby") &&
						norm(
							document.getElementById(b.getAttribute("aria-describedby") ?? "")
								?.textContent ?? "",
						),
				]);
		expect(
			within(group(LOANS)).getByText(
				"Counted in your debt service ratio (DSR).",
			),
		).toBeInTheDocument();
		expect(
			within(group(PAYMENTS)).getByText("Not counted in DSR."),
		).toBeInTheDocument();
		expect(
			within(group(LOANS))
				.getAllByRole("button")
				.map((b) => b.getAttribute("aria-describedby") === null),
		).not.toContain(true);
		expect(kinds(LOANS).map(([, example]) => example)).toEqual([
			"Home financing, a mortgage",
			"Hire purchase",
			"Personal financing, a cash loan",
			"Including charge cards",
			"Paying in instalments at checkout",
			"Education loans and financing",
			"Cooperative, family or any other loan",
		]);
		expect(
			within(group(LOANS))
				.getAllByRole("button")
				.map(
					(b) =>
						b.getAttribute("aria-labelledby") &&
						norm(
							document.getElementById(b.getAttribute("aria-labelledby") ?? "")
								?.textContent ?? "",
						),
				),
		).toEqual([
			"House loan",
			"Car or motorbike loan",
			"Personal loan",
			"Credit card",
			"Buy now, pay later",
			"PTPTN or study loan",
			"Other loan",
		]);
		expect(
			within(group(PAYMENTS))
				.getAllByRole("button")
				.map((b) => [
					within(b).getAllByText(/./)[0].textContent,
					within(b).getAllByText(/./)[1].textContent,
				]),
		).toEqual([
			["Rent", "A room, a house or a shop"],
			["Insurance or takaful", "Life, medical, car"],
			["Other regular payment", "Childcare, family support, subscriptions"],
		]);
		expect(
			within(group(LOANS)).getByRole("button", { name: "Credit card" }),
		).toHaveAccessibleDescription("Including charge cards");
		expect(await axe(container)).toHaveNoViolations();
		// Cancel closes it, and focus goes back to Add a commitment.
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(addButton()).toHaveFocus());
	});

	it("opens a kind's form at its number, and Back returns to the kinds with that kind focused", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Rent");
		expect(form).toHaveAccessibleName("Add rent");
		const amount = within(form).getByRole("textbox", {
			name: "Amount each month",
		});
		await waitFor(() => expect(amount).toHaveFocus());
		await user.click(
			within(form).getByRole("button", {
				name: "Back to the kinds of commitment",
			}),
		);
		expect(sheet()).toHaveAccessibleName("Add a commitment");
		await waitFor(() =>
			expect(
				within(sheet()).getByRole("button", { name: "Rent" }),
			).toHaveFocus(),
		);
	});
});

describe("Commitments: each kind's form (copy §5.2)", () => {
	it.each([
		[
			"House loan",
			"Add house loan",
			"Monthly instalment",
			"loan",
			"The amount you pay each month, as on your statement.",
		],
		[
			"Car or motorbike loan",
			"Add car or motorbike loan",
			"Monthly instalment",
			"loan",
			null,
		],
		["Personal loan", "Add personal loan", "Monthly instalment", "loan", null],
		[
			"Credit card",
			"Add credit card",
			"Amount owed on your latest statement",
			"card",
			"Counted as the minimum payment: 5% of what's owed or RM 50.00, whichever is higher. This is an estimate. Easy payment plan instalments come on top.",
		],
		[
			"Buy now, pay later",
			"Add buy now, pay later",
			"Amount per payment",
			"bnpl",
			null,
		],
		[
			"PTPTN or study loan",
			"Add PTPTN or study loan",
			"Monthly instalment",
			"loan",
			"Your monthly repayment, including the 1% ujrah. If it's taken from your salary, enter the same amount.",
		],
		["Other loan", "Add other loan", "Amount each month", "loan", null],
		["Rent", "Add rent", "Amount each month", "pay", null],
		["Insurance or takaful", "Add insurance or takaful", "Amount", "pay", null],
		[
			"Other regular payment",
			"Add other regular payment",
			"Amount",
			"pay",
			"Fixed payments you've agreed to keep making. Day-to-day spending such as food and petrol isn't counted here.",
		],
	])(
		"%s: its title, its one required number first, its hint and the optional name",
		async (kind, title, label, key, hint) => {
			await visit();
			const form = await pick(userEvent.setup(), kind);
			expect(form).toHaveAccessibleName(title);
			const fields = within(form).getAllByRole("textbox");
			// BNPL asks its payments left too (#221), between the two.
			expect(fields).toHaveLength(key === "bnpl" ? 3 : 2);
			const [amount] = fields;
			const name = fields.at(-1);
			expect(amount).toHaveAccessibleName(label);
			// Its HTML name is its prefilled-link key, its id fixed (#206).
			expect(amount).toHaveAttribute("name", key);
			expect(amount).toHaveAttribute("id", "commitment-amount");
			if (hint)
				expect(
					norm(
						amount.getAttribute("aria-describedby")
							? (document.getElementById(
									amount.getAttribute("aria-describedby")?.split(" ")[0] ?? "",
								)?.textContent ?? "")
							: "",
					),
				).toBe(norm(hint));
			else expect(amount).not.toHaveAttribute("aria-describedby");
			expect(name).toHaveAccessibleName("Name (optional)");
			// Its own example, with no brand or product in it, and the most a name keeps (#437).
			expect(name).toHaveAccessibleDescription(
				`Only for you, such as "${NAME_EXAMPLES[kind]}". Up to 40 characters.`,
			);
			expect(name).toHaveAttribute("id", "commitment-name");
			// A public body's figure shows its source and date (CLAUDE.md): the card's 5% and RM 50.00.
			const source = within(form).queryByText(/^Source:/);
			if (key === "card")
				expect(norm(source?.textContent ?? "")).toBe(
					"Source: BNM, Credit Card and Credit Card-i policy document, 19 December 2025. The RM 50.00 comes from its worked example.",
				);
			else expect(source).toBeNull();
			expect(
				within(form).getByRole("button", { name: "Save commitment" }),
			).toBeInTheDocument();
			expect(
				within(form).getByRole("button", { name: "Cancel" }),
			).toBeInTheDocument();
			// Adding, there's nothing to remove.
			expect(
				within(form).queryByRole("button", { name: "Remove this commitment" }),
			).toBeNull();
		},
	);

	it.each([
		["", "Please enter the amount"],
		["0", "Please enter an amount above RM 0.00"],
		// The issue's own example: the minus stays and the error shows (#436).
		["-500", "Please enter an amount above RM 0.00"],
		["1000000.01", "Please enter an amount up to RM 1,000,000.00"],
	])(
		"%j: Save shows the error, keeps the form and moves focus to the number",
		async (typed, error) => {
			await visit();
			const user = userEvent.setup();
			const form = await pick(user, "House loan");
			const amount = within(form).getByRole("textbox", {
				name: "Monthly instalment",
			});
			if (typed) await user.type(amount, typed);
			await user.click(
				within(form).getByRole("button", { name: "Save commitment" }),
			);
			expect(
				norm(within(form).getByText(/^Please enter/).textContent ?? ""),
			).toBe(error);
			expect(amount).toHaveAttribute("aria-invalid", "true");
			expect(amount).toHaveFocus();
			if (typed === "-500") expect(amount).toHaveValue("-RM\u00a0500.00");
			expect(stored()).toBeNull();
			// Fixed, the error goes as it's typed.
			await user.clear(amount);
			await user.type(amount, "1500");
			expect(within(form).queryByText(/^Please enter/)).toBeNull();
			expect(await axe(form)).toHaveNoViolations();
		},
	);
});

describe("Commitments: the lists", () => {
	it("show each line in its group with its amount a month, and each group's total, to the sen", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		await add(user, "Car or motorbike loan", "706.70", "Myvi");
		await add(user, "Rent", "900", "Room in Setapak");
		await add(user, "PTPTN or study loan", "178.13");
		await add(user, "Credit card", "3000");
		await add(user, "Insurance or takaful", "100");
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan RM 706.70",
			"PTPTN or study loan RM 178.13",
			// Counted as the minimum payment: 5% of RM 3,000.00, with the statement month (#221).
			"Credit card Minimum: 5% of RM 3,000.00 · Statement, December 2026 RM 150.00",
		]);
		expect(total(LOANS)).toBe("RM 1,034.83");
		expect(rows(PAYMENTS)).toEqual([
			"Room in Setapak Rent RM 900.00",
			"Insurance or takaful RM 100.00",
		]);
		expect(total(PAYMENTS)).toBe("RM 1,000.00");
		expect(within(list(LOANS)).getByText("Total a month")).toBeInTheDocument();
		// Figures carry their whole sen, rows their line's id (#206).
		const figures = [...container.querySelectorAll("[data-figure]")].map(
			(f) => [
				f.closest("li")?.id ?? null,
				f.closest("li")?.getAttribute("data-kind") ?? null,
				f.getAttribute("data-figure"),
				f.getAttribute("data-sen"),
			],
		);
		expect(figures).toEqual([
			["commitment-1", "car", "monthly", "70670"],
			["commitment-3", "ptptn", "monthly", "17813"],
			["commitment-4", "card", "monthly", "15000"],
			[null, null, "loans-total", "103483"],
			["commitment-2", "rent", "monthly", "90000"],
			["commitment-5", "insurance", "monthly", "10000"],
			[null, null, "payments-total", "100000"],
		]);
		expect(screen.getByText("Saved on this device.")).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("keep a name of at most 40 characters, counted after leading spaces", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Rent");
		await user.type(within(form).getAllByRole("textbox")[0], "900");
		const name = within(form).getByRole("textbox", { name: "Name (optional)" });
		await user.type(
			name,
			"   Pinjaman Kereta Proton Saga Untuk Isteri Saya Yang Baik",
		);
		expect(name).toHaveValue("Pinjaman Kereta Proton Saga Untuk Isteri");
		await user.click(within(form).getByRole("button", { name: /^Save/ }));
		expect(stored()?.lines[0].name).toBe(
			"Pinjaman Kereta Proton Saga Untuk Isteri",
		);
	});

	it("are saved in their own record, and a reload keeps them", async () => {
		const { unmount } = await visit();
		const user = userEvent.setup();
		await add(user, "Car or motorbike loan", "706.70", "  Myvi  ");
		await add(user, "Rent", "900");
		expect(stored()).toEqual({
			lines: [
				{
					id: 1,
					kind: "car",
					amount: 70_670,
					name: "Myvi",
					enteredIn: "2026-12",
					// The interest choice as the form showed it (#222): On the balance, untouched.
					interest: "balance",
				},
				{ id: 2, kind: "rent", amount: 90_000, name: "", enteredIn: "2026-12" },
			],
		});
		unmount();
		await visit();
		expect(rows(LOANS)).toEqual(["Myvi Car or motorbike loan RM 706.70"]);
		expect(rows(PAYMENTS)).toEqual(["Rent RM 900.00"]);
	});

	it("show a group with nothing in it with its total, RM 0.00", async () => {
		savedLines([{ kind: "rent", amount: 90_000 }]);
		await visit();
		expect(rows(LOANS)).toEqual([]);
		expect(total(LOANS)).toBe("RM 0.00");
		expect(total(PAYMENTS)).toBe("RM 900.00");
	});

	it("ignore a saved record that isn't one, and a line that fails its check", async () => {
		localStorage.setItem(commitmentsStorageKey, "{not json");
		const { unmount } = await visit();
		expect(screen.getByText(/^Nothing added yet/)).toBeInTheDocument();
		unmount();
		savedLines([
			{ amount: -5 },
			{ kind: "boat" as Line["kind"] },
			{ name: "Myvi" },
		]);
		await visit();
		expect(rows(LOANS)).toEqual(["Myvi Car or motorbike loan RM 706.70"]);
	});

	it("hold 20 lines: then Add gives way to the message", async () => {
		savedLines(Array.from({ length: 20 }, () => ({ kind: "rent" as const })));
		const { unmount } = await visit();
		expect(rows(PAYMENTS)).toHaveLength(20);
		expect(
			screen.queryByRole("button", { name: "Add a commitment" }),
		).toBeNull();
		expect(
			screen.getByText(
				"You've added 20 lines, the most this list holds. Remove one to add another.",
			),
		).toBeInTheDocument();
		unmount();
		savedLines(Array.from({ length: 19 }, () => ({ kind: "rent" as const })));
		await visit();
		const user = userEvent.setup();
		await add(user, "Rent", "100");
		expect(stored()?.lines).toHaveLength(20);
		// Add, which opened the sheet, is gone: focus goes to the message in its place.
		const message = screen.getByText(/^You've added 20 lines/);
		expect(message).toHaveAttribute("id", "commitment-full");
		// A browser only focuses a paragraph with a tabindex; happy-dom focuses any element.
		expect(message).toHaveAttribute("tabindex", "-1");
		await waitFor(() => expect(message).toHaveFocus());
		// Editing a line in the full list gives focus back to its row's button, as before.
		const edit = screen.getAllByRole("button", { name: "Edit rent" })[19];
		await user.click(edit);
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(edit).toHaveFocus());
		// Removing one brings Add back, and focus to it.
		await user.click(edit);
		await user.click(
			within(sheet()).getByRole("button", { name: "Remove this commitment" }),
		);
		await user.click(within(sheet()).getByRole("button", { name: "Remove" }));
		await waitFor(() => expect(addButton()).toHaveFocus());
	});

	it("with storage blocked, keep the list for this tab and say so", async () => {
		const blocked = () => {
			throw new Error("blocked");
		};
		vi.stubGlobal("localStorage", {
			getItem: blocked,
			setItem: blocked,
			removeItem: blocked,
			clear: () => {},
		});
		const { unmount } = await visit();
		const user = userEvent.setup();
		await add(user, "Rent", "900");
		// With #223's draft: the language link loads the page whole, so the tab's copy is lost (QA218-3).
		const message =
			"This browser isn't saving details, so your commitments last only while this tab is open. Changing the language reloads the page, so they'd be lost.";
		expect(screen.getByText(message)).toBeInTheDocument();
		unmount();
		await visit();
		expect(rows(PAYMENTS)).toEqual(["Rent RM 900.00"]);
	});
});

describe("Commitments: editing", () => {
	it("opens the same form with Save changes, the kind fixed, and saves the change", async () => {
		savedLines([{ name: "Myvi" }, { kind: "card", amount: 300_000 }]);
		await visit();
		const user = userEvent.setup();
		const edit = screen.getByRole("button", { name: "Edit Myvi" });
		expect(edit).toHaveTextContent("Myvi");
		await user.click(edit);
		const form = sheet();
		expect(form).toHaveAccessibleName("Edit car or motorbike loan");
		expect(
			within(form).getByText(
				"To change the kind, remove this one and add a new one.",
			),
		).toBeInTheDocument();
		expect(
			within(form).queryByRole("button", {
				name: "Back to the kinds of commitment",
			}),
		).toBeNull();
		const amount = within(form).getByRole("textbox", {
			name: "Monthly instalment",
		});
		expect(norm((amount as HTMLInputElement).value)).toBe("RM 706.70");
		await waitFor(() => expect(amount).toHaveFocus());
		expect(
			within(form).getByRole("textbox", { name: "Name (optional)" }),
		).toHaveValue("Myvi");
		await user.clear(amount);
		await user.type(amount, "650");
		await user.click(
			within(form).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan RM 650.00",
			// Saved before #221, with no statement month: the minimum's part only.
			"Credit card Minimum: 5% of RM 3,000.00 RM 150.00",
		]);
		// Edited this month: #223 counts from it.
		expect(stored()?.lines[0]).toEqual({
			id: 1,
			kind: "car",
			amount: 65_000,
			name: "Myvi",
			enteredIn: "2026-12",
			// Saved before #222 with none: the form showed On the balance, and that's what's kept.
			interest: "balance",
		});
		expect(stored()?.lines[1].enteredIn).toBe("2026-11");
		// A line with no name of its own is named by its kind.
		expect(
			screen.getByRole("button", { name: "Edit credit card" }),
		).toHaveTextContent("Credit card");
		await waitFor(() =>
			expect(screen.getByRole("button", { name: "Edit Myvi" })).toHaveFocus(),
		);
	});

	it("Cancel leaves the line as it was", async () => {
		savedLines([{ name: "Myvi" }]);
		await visit();
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Edit Myvi" }));
		const amount = within(sheet()).getByRole("textbox", {
			name: "Monthly instalment",
		});
		await user.clear(amount);
		await user.type(amount, "1");
		await user.click(within(sheet()).getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual(["Myvi Car or motorbike loan RM 706.70"]);
		expect(stored()?.lines[0].amount).toBe(70_670);
	});

	it("Remove asks inline first: Keep keeps it, Remove removes it", async () => {
		savedLines([{ name: "Myvi" }, { kind: "rent", amount: 90_000 }]);
		const { container } = await visit();
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Edit Myvi" }));
		let form = sheet();
		await user.click(
			within(form).getByRole("button", { name: "Remove this commitment" }),
		);
		const question = within(form).getByRole("group", { name: "Remove Myvi?" });
		expect(within(question).getByText("Remove Myvi?")).toBeInTheDocument();
		const keep = within(question).getByRole("button", { name: "Keep" });
		await waitFor(() => expect(keep).toHaveFocus());
		expect(await axe(container)).toHaveNoViolations();
		await user.click(keep);
		expect(within(form).queryByRole("group")).toBeNull();
		await waitFor(() =>
			expect(
				within(form).getByRole("button", { name: "Remove this commitment" }),
			).toHaveFocus(),
		);
		expect(stored()?.lines).toHaveLength(2);
		// Now remove it.
		await user.click(
			within(form).getByRole("button", { name: "Remove this commitment" }),
		);
		await user.click(
			within(
				within(form).getByRole("group", { name: "Remove Myvi?" }),
			).getByRole("button", { name: "Remove" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual([]);
		expect(stored()?.lines.map((l) => l.kind)).toEqual(["rent"]);
		await waitFor(() => expect(addButton()).toHaveFocus());
		// A line with no name: the question names its kind.
		await user.click(screen.getByRole("button", { name: "Edit rent" }));
		form = sheet();
		await user.click(
			within(form).getByRole("button", { name: "Remove this commitment" }),
		);
		expect(
			within(form).getByRole("group", { name: "Remove rent?" }),
		).toBeInTheDocument();
	});
});

// #220: BNM's two measures under the hero, each with its own signal (copy §8 and §9).
describe("Commitments: DSR and NDI (#220)", () => {
	const DSR = "Debt service ratio (DSR)";
	const NDI = "Net disposable income (NDI)";
	const card = (name: string) => screen.getByRole("region", { name });
	const figureIn = (name: string, figure: string) =>
		card(name).querySelector(`[data-figure="${figure}"]`);
	const DSR_WORKING =
		"Take-home is your pay after EPF, SOCSO, EIS and PCB, as BNM and PIDM both use net income. Other monthly payments aren't counted.";
	// Each source note as Salary's and Your map's read (PM220-2): `read` spaces out the link.
	const SOURCES =
		'Source: BNM, Financial Stability Review, first half 2024, box "Looking Beyond DSR" (opens in a new tab) . Checked 10 December 2026. Source: PIDM, "What is debt service ratio?" (opens in a new tab) . Checked 10 December 2026.';
	const FSR_BOX =
		"https://www.bnm.gov.my/documents/20124/15829666/fsr24h1_en_box1.pdf";
	const PIDM_PAGE =
		"https://www.pidm.gov.my/finlit/manage-your-financial-commitments/what-is-debt-service-ratio";
	/** A card's links: each source, opening in a new tab. */
	const links = (region: HTMLElement) =>
		within(region)
			.queryAllByRole("link")
			.map((link) => [
				norm(link.textContent ?? ""),
				link.getAttribute("href"),
				link.getAttribute("target"),
			]);

	it("show the worked example: DSR below BNM's 60% line, NDI outside the group BNM's analysis flags", async () => {
		savedSalary();
		savedLines(EXAMPLE);
		const { container } = await visit();
		const dsr = card(DSR);
		expect(
			within(dsr).getByRole("heading", { level: 2, name: DSR }),
		).toBeInTheDocument();
		expect(figureIn(DSR, "dsr")?.textContent).toBe("27.06%");
		expect(figureIn(DSR, "dsr")).toHaveAttribute("data-basis-points", "2706");
		for (const text of [
			"27.06% of your take-home goes to loans and credit.",
			"Below BNM's 60% high-DSR line",
			"PIDM, Malaysia's deposit insurer, calls a DSR of 30% to 40% \"advisable\". It isn't a lending limit: lenders set their own.",
			"Lenders usually work this out from the loans in your CCRIS report.",
			`Loans and credit a month (RM 1,154.83) divided by take-home (RM 4,268.20). ${DSR_WORKING}`,
			SOURCES,
		])
			expect(read(dsr)).toContain(text);
		expect(
			within(dsr).getByRole("heading", {
				level: 3,
				name: "How this is worked out",
			}),
		).toBeInTheDocument();
		// The scale: one image, its text alternative giving every figure on it.
		expect(
			within(dsr).getByRole("img", {
				name: "27.06% of your take-home goes to loans and credit. BNM 60%. PIDM 30% to 40%.",
			}),
		).toBeInTheDocument();
		expect(within(dsr).queryByText(/stress tests/)).toBeNull();
		expect(links(dsr)).toEqual([
			[
				'BNM, Financial Stability Review, first half 2024, box "Looking Beyond DSR" (opens in a new tab)',
				FSR_BOX,
				"_blank",
			],
			[
				'PIDM, "What is debt service ratio?" (opens in a new tab)',
				PIDM_PAGE,
				"_blank",
			],
		]);

		const ndi = card(NDI);
		expect(
			within(ndi).getByRole("heading", { level: 2, name: NDI }),
		).toBeInTheDocument();
		expect(norm(figureIn(NDI, "ndi")?.textContent ?? "")).toBe("RM 3,113.37");
		expect(figureIn(NDI, "ndi")).toHaveAttribute("data-sen", "311337");
		expect(read(ndi)).toContain(
			[
				"RM 3,113.37 a month left after loans and credit.",
				"Outside the group BNM's analysis flags",
				"How this is worked out",
				"Take-home (RM 4,268.20) minus loans and credit a month (RM 1,154.83). It's Bank Negara Malaysia's measure, so other monthly payments such as rent aren't taken off. That's what \"Left after commitments\" does.",
				"BNM also notes that RM 1,000 is well below what EPF's Belanjawanku (2023) guides a single person in a major city to spend: RM 1,840 to RM 2,440 a month. Those amounts are for one person, not a household. Belanjawanku has figures for other households too.",
				"Lenders set their own minimum NDI. That's their practice, not a benchmark.",
				"Source: BNM, Financial Stability Review, first half 2024 (opens in a new tab) . Checked 10 December 2026.",
			].join(" "),
		);
		expect(links(ndi)).toEqual([
			[
				"BNM, Financial Stability Review, first half 2024 (opens in a new tab)",
				FSR_BOX,
				"_blank",
			],
		]);
		expect(
			within(ndi).queryByText(/more likely to fall into arrears/),
		).toBeNull();
		// In the order a phone shows them, so it reads as it shows (PM220-3, CR220-3): the hero, the
		// lists, then DSR and NDI, whose source links come after Add in the tab order.
		const follows = (a: Element, b: Element) =>
			Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
		expect(follows(hero(), list(LOANS))).toBe(true);
		expect(follows(addButton(), dsr)).toBe(true);
		expect(follows(dsr, ndi)).toBe(true);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("above 60% with NDI under RM 1,000: DSR's concern side with BNM's finding, and NDI's pair", async () => {
		// RM 1,700.00 gives RM 1,489.10 take-home; RM 1,500.00 of loans is 100.73%, NDI -RM 10.90.
		savedSalary({ salary: 170_000 });
		savedLines([
			{ kind: "house", amount: 150_000 },
			{ kind: "rent", amount: 50_000 },
		]);
		const { container } = await visit();
		const dsr = card(DSR);
		expect(figureIn(DSR, "dsr")).toHaveAttribute("data-basis-points", "10073");
		expect(read(dsr)).toContain(
			"100.73% of your take-home goes to loans and credit. Above BNM's 60% high-DSR line",
		);
		expect(
			within(dsr).getByText(
				"BNM's stress tests found borrowers with a DSR above 60% up to 5.5 times more likely to default in a severe downturn.",
			),
		).toBeInTheDocument();
		expect(
			within(dsr).getByRole("img", {
				name: "100.73% of your take-home goes to loans and credit. BNM 60%. PIDM 30% to 40%.",
			}),
		).toBeInTheDocument();
		const ndi = card(NDI);
		expect(figureIn(NDI, "ndi")).toHaveAttribute("data-sen", "-1090");
		expect(norm(figureIn(NDI, "ndi")?.textContent ?? "")).toBe("-RM 10.90");
		// Below zero, by how much loans and credit are more than take-home, as the hero says it
		// (PM220-1, draft): never "-RM 10.90 a month left".
		expect(within(ndi).queryByText(/a month left after/)).toBeNull();
		expect(read(ndi)).toContain(
			"Your loans and credit are RM 10.90 a month more than your take-home. Under RM 1,000 with a DSR above 60%, the pair BNM's analysis flags In BNM's analysis, loans held by borrowers with both were more likely to fall into arrears or need repayment help within 12 months.",
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("NDI under RM 1,000 with a DSR not above 60%: the neutral line, and no concern", async () => {
		// RM 600.00 of loans on RM 1,489.10 is 40.29%; NDI RM 889.10.
		savedSalary({ salary: 170_000 });
		savedLines([{ kind: "personal", amount: 60_000 }]);
		await visit();
		expect(read(card(DSR))).toContain("Below BNM's 60% high-DSR line");
		const ndi = card(NDI);
		expect(figureIn(NDI, "ndi")).toHaveAttribute("data-sen", "88910");
		expect(read(ndi)).toContain(
			"RM 889.10 a month left after loans and credit. BNM's analysis looked at NDI under RM 1,000 together with a DSR above 60%.",
		);
		expect(within(ndi).queryByText(/the pair BNM's analysis flags/)).toBeNull();
		expect(
			within(ndi).queryByText(/more likely to fall into arrears/),
		).toBeNull();
	});

	it("with no loans and credit: the DSR card asks for one, and there's no NDI card", async () => {
		savedSalary();
		savedLines([{ kind: "rent", amount: 90_000 }]);
		const { container } = await visit();
		const dsr = card(DSR);
		expect(
			within(dsr).getByRole("heading", { level: 2, name: DSR }),
		).toBeInTheDocument();
		expect(read(dsr)).toBe(`${DSR} Add a loan or card to see your DSR.`);
		expect(screen.queryByRole("region", { name: NDI })).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("follow the list: a first loan brings both cards, and removing it takes them back", async () => {
		savedSalary();
		await visit();
		const user = userEvent.setup();
		expect(read(card(DSR))).toContain("Add a loan or card to see your DSR.");
		await add(user, "Car or motorbike loan", "2600");
		// RM 2,600.00 of RM 4,268.20 is 60.92%; NDI RM 1,668.20.
		expect(figureIn(DSR, "dsr")).toHaveAttribute("data-basis-points", "6092");
		expect(read(card(DSR))).toContain("Above BNM's 60% high-DSR line");
		expect(figureIn(NDI, "ndi")).toHaveAttribute("data-sen", "166820");
		expect(read(card(NDI))).toContain("Outside the group BNM's analysis flags");
		await user.click(
			screen.getByRole("button", { name: "Edit car or motorbike loan" }),
		);
		await user.click(
			within(sheet()).getByRole("button", { name: "Remove this commitment" }),
		);
		await user.click(
			within(within(sheet()).getByRole("group")).getByRole("button", {
				name: "Remove",
			}),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(read(card(DSR))).toContain("Add a loan or card to see your DSR.");
		expect(screen.queryByRole("region", { name: NDI })).toBeNull();
	});

	it("aren't shown without a salary: the card asking for one stands in for every result", async () => {
		savedLines(EXAMPLE);
		await visit();
		expect(screen.queryByRole("region", { name: DSR })).toBeNull();
		expect(screen.queryByRole("region", { name: NDI })).toBeNull();
		expect(screen.queryByText(/DSR above 60%/)).toBeNull();
	});
});

describe("Commitments: card, BNPL, insurance and other payments (#221)", () => {
	const amountIn = (form: HTMLElement) =>
		within(form).getAllByRole("textbox")[0];
	const save = (user: ReturnType<typeof userEvent.setup>, form: HTMLElement) =>
		user.click(within(form).getByRole("button", { name: /^Save/ }));
	const closed = () =>
		waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	const trigger = (form: HTMLElement, label: RegExp) =>
		within(form).getByRole("button", { name: label });
	async function choose(
		user: ReturnType<typeof userEvent.setup>,
		form: HTMLElement,
		label: RegExp,
		option: string,
	) {
		await user.click(trigger(form, label));
		await user.click(screen.getByRole("option", { name: option }));
	}
	const options = async (
		user: ReturnType<typeof userEvent.setup>,
		form: HTMLElement,
		label: RegExp,
	) => {
		await user.click(trigger(form, label));
		const names = screen
			.getAllByRole("option")
			.map((o) => norm(o.textContent ?? ""));
		await user.keyboard("{Escape}");
		return names;
	};

	it("a card: the statement month, this month first and a year back, saved and shown in its fact", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Credit card");
		// The month is asked after the hint and its source, and before the name.
		expect(trigger(form, /Statement month$/)).toHaveTextContent(
			"December 2026",
		);
		expect(await options(user, form, /Statement month$/)).toEqual([
			"December 2026",
			"November 2026",
			"October 2026",
			"September 2026",
			"August 2026",
			"July 2026",
			"June 2026",
			"May 2026",
			"April 2026",
			"March 2026",
			"February 2026",
			"January 2026",
		]);
		// Escape closed the list, not the sheet.
		expect(sheet()).toBeInTheDocument();
		// No "I pay it in full" choice (#198): a card counts its minimum.
		expect(within(form).queryByRole("checkbox")).toBeNull();
		expect(within(form).queryByRole("switch")).toBeNull();
		expect(within(form).queryByText(/in full/i)).toBeNull();
		// Its fixed id (#206), and no name: it's no link's key (#209, CR221-1).
		expect(form.querySelector("select[name]")).toBeNull();
		expect(form.querySelector("#commitment-statement")).not.toBeNull();
		expect(await axe(form)).toHaveNoViolations();
		await user.type(amountIn(form), "3000");
		await choose(user, form, /Statement month$/, "November 2026");
		await save(user, form);
		await closed();
		expect(rows(LOANS)).toEqual([
			"Credit card Minimum: 5% of RM 3,000.00 · Statement, November 2026 RM 150.00",
		]);
		// The "·" holds to the figure before it, so no line starts with it.
		expect(
			container.querySelector('[data-fact="card"]')?.textContent,
		).toContain("RM 3,000.00 · Statement");
		expect(stored()?.lines).toEqual([
			{
				id: 1,
				kind: "card",
				amount: 300_000,
				name: "",
				enteredIn: "2026-12",
				statement: "2026-11",
			},
		]);
		// Editing starts from the saved month.
		await user.click(screen.getByRole("button", { name: "Edit credit card" }));
		expect(trigger(sheet(), /Statement month$/)).toHaveTextContent(
			"November 2026",
		);
	});

	it("a card: under RM 1,000.00 counts RM 50.00, under RM 50.00 its whole balance", async () => {
		await visit();
		const user = userEvent.setup();
		await add(user, "Credit card", "999.99");
		await add(user, "Credit card", "1000.20");
		await add(user, "Credit card", "30");
		expect(
			[...list(LOANS).querySelectorAll('[data-figure="monthly"]')].map((f) =>
				f.getAttribute("data-sen"),
			),
		).toEqual(["5000", "5001", "3000"]);
	});

	it("a card saved with a statement older than a year still offers its month", async () => {
		savedLines([{ kind: "card", amount: 300_000, statement: "2025-06" }]);
		await visit();
		const user = userEvent.setup();
		expect(rows(LOANS)).toEqual([
			"Credit card Minimum: 5% of RM 3,000.00 · Statement, June 2025 Statement from June 2025. A newer one may show a different amount. RM 150.00",
		]);
		await user.click(screen.getByRole("button", { name: "Edit credit card" }));
		const form = sheet();
		expect(trigger(form, /Statement month$/)).toHaveTextContent("June 2025");
		expect((await options(user, form, /Statement month$/)).at(-1)).toBe(
			"June 2025",
		);
	});

	it("BNPL: payments left and how often, every two weeks counted a month as it's typed", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Buy now, pay later");
		const left = within(form).getByRole("textbox", { name: "Payments left" });
		expect(left).toHaveAttribute("id", "commitment-payments-left");
		// No name: payments left is no link's key (#209, CR221-1).
		expect(left).not.toHaveAttribute("name");
		const often = within(form).getByRole("radiogroup", { name: "How often" });
		expect(
			within(often)
				.getAllByRole("radio")
				.map((r) => [r.getAttribute("value"), r.closest("label")?.textContent]),
		).toEqual([
			["monthly", "Monthly"],
			["fortnightly", "Every two weeks"],
		]);
		expect(within(often).getByRole("radio", { name: "Monthly" })).toBeChecked();
		const counted = () =>
			norm(
				container.ownerDocument.querySelector('[data-figure="counted-as"]')
					?.textContent ?? "",
			);
		await user.type(amountIn(form), "120");
		// Monthly: nothing to convert.
		expect(counted()).toBe("");
		await user.click(
			within(often).getByRole("radio", { name: "Every two weeks" }),
		);
		expect(counted()).toBe("Counted as RM 260.00 a month.");
		await user.clear(amountIn(form));
		await user.type(amountIn(form), "100");
		expect(counted()).toBe("Counted as RM 216.67 a month.");
		// Past 60, they can't be saved: the average, until they can.
		await user.type(left, "61");
		expect(counted()).toBe("Counted as RM 216.67 a month.");
		await user.clear(left);
		await user.type(left, "4");
		// 4 payments left are paid in 2 months: RM 400.00 over 2, under the average (#446).
		expect(counted()).toBe("Counted as RM 200.00 a month.");
		expect(await axe(form)).toHaveNoViolations();
		await save(user, form);
		await closed();
		expect(rows(LOANS)).toEqual([
			"Buy now, pay later 4 payments left RM 200.00",
		]);
		expect(stored()?.lines[0]).toEqual({
			id: 1,
			kind: "bnpl",
			amount: 10_000,
			name: "",
			enteredIn: "2026-12",
			often: "fortnightly",
			paymentsLeft: 4,
		});
		// Editing keeps both.
		await user.click(
			screen.getByRole("button", { name: "Edit buy now, pay later" }),
		);
		expect(
			within(sheet()).getByRole("radio", { name: "Every two weeks" }),
		).toBeChecked();
		expect(
			within(sheet()).getByRole("textbox", { name: "Payments left" }),
		).toHaveValue("4");
		expect(counted()).toBe("Counted as RM 200.00 a month.");
	});

	it("BNPL: one payment left reads in the singular", async () => {
		// Entered this month: its one payment is this month's (#223).
		savedLines([
			{ kind: "bnpl", amount: 12_000, paymentsLeft: 1, enteredIn: "2026-12" },
		]);
		await visit();
		expect(rows(LOANS)).toEqual([
			"Buy now, pay later 1 payment left RM 120.00",
		]);
	});

	it("BNPL saved before #221, or from a link: no payments left, monthly", async () => {
		savedLines([{ kind: "bnpl", amount: 12_000 }]);
		await visit();
		expect(rows(LOANS)).toEqual(["Buy now, pay later RM 120.00"]);
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("button", { name: "Edit buy now, pay later" }),
		);
		// Saving asks for the payments left now.
		await save(user, sheet());
		expect(
			norm(within(sheet()).getByText(/^Please enter/).textContent ?? ""),
		).toBe("Please enter a whole number of payments left, from 1 to 60");
	});

	it.each([
		["", "empty"],
		["0", "zero"],
		["61", "above 60"],
		["12.5", "not whole (#436)"],
	])(
		"BNPL: payments left %j (%s) shows the error and takes focus; 60 saves",
		async (typed) => {
			await visit();
			const user = userEvent.setup();
			const form = await pick(user, "Buy now, pay later");
			await user.type(amountIn(form), "120");
			const left = within(form).getByRole("textbox", { name: "Payments left" });
			if (typed) await user.type(left, typed);
			await save(user, form);
			expect(
				norm(within(form).getByText(/^Please enter/).textContent ?? ""),
			).toBe("Please enter a whole number of payments left, from 1 to 60");
			expect(left).toHaveAttribute("aria-invalid", "true");
			expect(left).toHaveFocus();
			expect(stored()).toBeNull();
			expect(await axe(form)).toHaveNoViolations();
			await user.clear(left);
			await user.type(left, "60");
			expect(within(form).queryByText(/^Please enter/)).toBeNull();
			await save(user, form);
			await closed();
			expect(stored()?.lines[0].paymentsLeft).toBe(60);
		},
	);

	it("BNPL: an empty amount takes focus before the payments left", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Buy now, pay later");
		await save(user, form);
		expect(amountIn(form)).toHaveFocus();
		expect(
			within(form)
				.getAllByText(/^Please enter/)
				.map((e) => norm(e.textContent ?? "")),
		).toEqual([
			"Please enter the amount",
			"Please enter a whole number of payments left, from 1 to 60",
		]);
	});

	it("insurance: every month or every year, a yearly amount counted a twelfth a month", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Insurance or takaful");
		const often = within(form).getByRole("radiogroup", { name: "How often" });
		expect(
			within(often)
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent),
		).toEqual(["Every month", "Every year"]);
		await user.type(amountIn(form), "1200");
		await user.click(within(often).getByRole("radio", { name: "Every year" }));
		expect(
			within(form).getByText("Counted as RM 100.00 a month."),
		).toBeInTheDocument();
		await save(user, form);
		await closed();
		await add(user, "Insurance or takaful", "50");
		expect(rows(PAYMENTS)).toEqual([
			"Insurance or takaful RM 1,200.00 a year, counted as RM 100.00 a month RM 100.00",
			"Insurance or takaful RM 50.00",
		]);
		expect(total(PAYMENTS)).toBe("RM 150.00");
		expect(stored()?.lines.map((l) => l.often)).toEqual(["yearly", "monthly"]);
	});

	it("other regular payment: what it's for, in #190's order, with its hint, and yearly too", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Other regular payment");
		expect(trigger(form, /What it's for$/)).toHaveTextContent("Choose one");
		expect(await options(user, form, /What it's for$/)).toEqual([
			"Zakat paid directly",
			"Childcare or school fees",
			"Family support",
			"Utilities and phone",
			"Subscriptions",
			"Road tax",
			"Property charges",
			"Something else",
		]);
		expect(form.querySelector("select[name]")).toBeNull();
		expect(form.querySelector("#commitment-purpose")).not.toBeNull();
		await user.type(amountIn(form), "90");
		await user.click(within(form).getByRole("radio", { name: "Every year" }));
		await choose(user, form, /What it's for$/, "Road tax");
		expect(await axe(form)).toHaveNoViolations();
		await save(user, form);
		await closed();
		expect(rows(PAYMENTS)).toEqual([
			"Other regular payment RM 90.00 a year, counted as RM 7.50 a month RM 7.50",
		]);
		expect(stored()?.lines[0]).toMatchObject({
			purpose: "roadTax",
			often: "yearly",
		});
		expect(
			container.querySelector(
				'[data-kind="otherPayment"] [data-figure="monthly"]',
			),
		).toHaveAttribute("data-sen", "750");
	});

	it("other regular payment: what it's for is optional", async () => {
		await visit();
		const user = userEvent.setup();
		await add(user, "Other regular payment", "40");
		expect(stored()?.lines[0]).not.toHaveProperty("purpose");
		expect(stored()?.lines[0]).toMatchObject({ often: "monthly" });
	});
});

describe("Commitments: Salary's zakat (#190, #221)", () => {
	const ZAKAT_ROW =
		"Zakat, from your salary breakdown Change it on Salary RM 86.25";

	it("shows once as a read-only line under other monthly payments, counted, linking to Salary, never stored", async () => {
		// RM 5,000.00 at 30, single: RM 1,035.00 of zakat a year, RM 86.25 a month (PPZ).
		savedSalary({ zakat: true });
		savedLines([
			{ kind: "car", amount: 70_670 },
			{ kind: "rent", amount: 90_000 },
		]);
		const { container } = await visit();
		expect(rows(PAYMENTS)).toEqual(["Rent RM 900.00", ZAKAT_ROW]);
		expect(total(PAYMENTS)).toBe("RM 986.25");
		expect(
			within(list(PAYMENTS)).getByRole("link", { name: "Change it on Salary" }),
		).toHaveAttribute("href", "/salary");
		// Read only: nothing to edit on it.
		expect(screen.queryByRole("button", { name: /zakat/i })).toBeNull();
		const row = container.querySelector("#commitment-zakat");
		expect(row?.querySelector('[data-figure="zakat"]')).toHaveAttribute(
			"data-sen",
			"8625",
		);
		// Counted in what's left (RM 4,268.20 − RM 706.70 − RM 986.25), not in DSR.
		expect(
			norm(
				hero().querySelector('[data-figure="hero-left"]')?.textContent ?? "",
			),
		).toBe("RM 2,575.25");
		expect(
			norm(
				hero().querySelector('[data-figure="hero-payments"]')?.textContent ??
					"",
			),
		).toBe("RM 986.25");
		expect(container.querySelector("[data-basis-points]")).not.toBeNull();
		// Never stored as a commitment.
		expect(stored()?.lines.map((l) => l.kind)).toEqual(["car", "rent"]);
		const user = userEvent.setup();
		await add(user, "Rent", "100");
		expect(stored()?.lines.map((l) => l.kind)).toEqual(["car", "rent", "rent"]);
		expect(JSON.stringify(stored())).not.toMatch(/zakat/i);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("hides zakat paid directly while it shows", async () => {
		savedSalary({ zakat: true });
		await visit();
		const user = userEvent.setup();
		// With no lines, the lists show for the zakat line alone.
		expect(rows(PAYMENTS)).toEqual([ZAKAT_ROW]);
		expect(rows(LOANS)).toEqual([]);
		expect(screen.queryByText(/^Nothing added yet/)).toBeNull();
		const form = await pick(user, "Other regular payment");
		await user.click(
			within(form).getByRole("button", { name: /What it's for$/ }),
		);
		expect(
			screen.queryByRole("option", { name: "Zakat paid directly" }),
		).toBeNull();
		expect(screen.getAllByRole("option")).toHaveLength(7);
	});

	it("with Salary's zakat off: no line, and zakat paid directly offered", async () => {
		savedSalary();
		await visit();
		expect(screen.queryByText("Zakat, from your salary breakdown")).toBeNull();
		const user = userEvent.setup();
		const form = await pick(user, "Other regular payment");
		await user.click(
			within(form).getByRole("button", { name: /What it's for$/ }),
		);
		expect(
			screen.getByRole("option", { name: "Zakat paid directly" }),
		).toBeInTheDocument();
	});

	it("under the nisab: no RM 0.00 line, and zakat paid directly offered (PM221-1)", async () => {
		// RM 2,500.00 at 30, single, zakat on: Salary says none is due.
		savedSalary({ zakat: true, salary: 250_000 });
		savedLines([{ kind: "rent", amount: 90_000 }]);
		const { container } = await visit();
		expect(container.querySelector("#commitment-zakat")).toBeNull();
		expect(rows(PAYMENTS)).toEqual(["Rent RM 900.00"]);
		expect(total(PAYMENTS)).toBe("RM 900.00");
		const user = userEvent.setup();
		const form = await pick(user, "Other regular payment");
		await user.click(
			within(form).getByRole("button", { name: /What it's for$/ }),
		);
		expect(
			screen.getByRole("option", { name: "Zakat paid directly" }),
		).toBeInTheDocument();
	});

	it("isn't counted when a line is zakat paid directly: the person's own line is kept, never both", async () => {
		savedSalary({ zakat: true });
		savedLines([{ kind: "otherPayment", amount: 10_000, purpose: "zakat" }]);
		await visit();
		expect(rows(PAYMENTS)).toEqual(["Other regular payment RM 100.00"]);
		expect(total(PAYMENTS)).toBe("RM 100.00");
		// Removing that line brings Salary's back.
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("button", { name: "Edit other regular payment" }),
		);
		const form = sheet();
		// Its own choice is still offered while it's the zakat line.
		await user.click(
			within(form).getByRole("button", { name: /What it's for$/ }),
		);
		expect(
			screen.getByRole("option", { name: "Zakat paid directly" }),
		).toBeInTheDocument();
		await user.keyboard("{Escape}");
		await user.click(
			within(form).getByRole("button", { name: "Remove this commitment" }),
		);
		await user.click(within(form).getByRole("button", { name: "Remove" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(PAYMENTS)).toEqual([ZAKAT_ROW]);
	});
});

describe("Commitments: how interest is charged and loan details (#222)", () => {
	const amountIn = (form: HTMLElement) =>
		within(form).getAllByRole("textbox")[0];
	const save = (user: ReturnType<typeof userEvent.setup>, form: HTMLElement) =>
		user.click(within(form).getByRole("button", { name: /^Save/ }));
	const closed = () =>
		waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	const interestIn = (form: HTMLElement) =>
		within(form).getByRole("radiogroup", { name: "How is interest charged?" });
	const field = (form: HTMLElement, name: string) =>
		within(form).getByRole("textbox", { name });
	const onBalance = () =>
		norm(
			document.querySelector('[data-figure="on-balance"]')?.textContent ?? "",
		);
	const detailsToggle = (form: HTMLElement) =>
		within(form).getByRole("button", { name: "Add loan details (optional)" });
	const CAR_BALANCE =
		"Interest only on what you still owe, so it shrinks as you pay. The rule for new car loans since June 2026.";
	const CAR_FLAT =
		"Interest worked out once on the full amount, for the whole loan. Most car loans signed before June 2026.";
	const OLDER =
		"Loans signed before June 2026 were usually flat rate. Your agreement or Product Disclosure Sheet says which.";
	const EXAMPLE =
		"On RM 50,000.00 over 7 years, a 3.00% flat rate charges RM 10,500.00 of interest. That's about 5.57% a year on the balance. If you pay off early, a flat-rate loan gives a rebate worked out by the Rule of 78, so you save less than on the balance.";

	it("a car loan: On the balance by default, each option with its plain line, and the older-agreement hint", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Car or motorbike loan");
		const group = interestIn(form);
		expect(group).toHaveAttribute("id", "commitment-interest");
		const [balance, flat] = within(group).getAllByRole("radio");
		// Each option's line, then the group's hint, which every option is read with.
		expect(balance).toHaveAccessibleName("On the balance");
		expect(balance).toHaveAccessibleDescription(`${CAR_BALANCE} ${OLDER}`);
		expect(flat).toHaveAccessibleName("Flat rate");
		expect(flat).toHaveAccessibleDescription(`${CAR_FLAT} ${OLDER}`);
		expect(balance).toBeChecked();
		// Not a link key: no name (#193).
		expect(balance).not.toHaveAttribute("name", "loan");
		// On the balance carries the hint, read with the group; never switched for the person.
		expect(norm(read(form))).toContain(OLDER);
		await user.click(flat);
		expect(flat).toBeChecked();
		expect(read(form)).not.toContain(OLDER);
		expect(flat).toHaveAccessibleDescription(CAR_FLAT);
		await user.click(balance);
		expect(read(form)).toContain(OLDER);
		expect(await axe(form)).toHaveNoViolations();
	});

	it("a personal loan: the same choice, On the balance by default, with its own lines and no hint", async () => {
		await visit();
		const form = await pick(userEvent.setup(), "Personal loan");
		const [balance, flat] = within(interestIn(form)).getAllByRole("radio");
		expect(balance).toBeChecked();
		expect(balance).toHaveAccessibleDescription(
			"Interest only on what you still owe, so it shrinks as you pay. Banks can't offer flat-rate personal loans from January 2027.",
		);
		expect(flat).toHaveAccessibleDescription(
			"Interest worked out once on the full amount, for the whole loan. Common in older loans, and with cooperatives and moneylenders.",
		);
		expect(read(form)).not.toContain(OLDER);
	});

	it.each([
		["House loan", false, true],
		["PTPTN or study loan", false, true],
		["Other loan", false, true],
		["Credit card", false, false],
		["Buy now, pay later", false, false],
		["Rent", false, false],
		["Insurance or takaful", false, false],
		["Other regular payment", false, false],
	])(
		"%s: interest asked %s, loan details offered %s",
		async (kind, interest, details) => {
			await visit();
			const form = await pick(userEvent.setup(), kind);
			expect(
				within(form).queryByRole("radiogroup", {
					name: "How is interest charged?",
				}) !== null,
			).toBe(interest);
			expect(
				within(form).queryByRole("button", {
					name: "Add loan details (optional)",
				}) !== null,
			).toBe(details);
			expect(
				within(form).queryByRole("button", { name: "What's the difference?" }),
			).toBeNull();
		},
	);

	it("What's the difference? is closed, and opens on the worked example, worked out by the module, and the full guide (#225)", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Car or motorbike loan");
		const toggle = within(form).getByRole("button", {
			name: "What's the difference?",
		});
		expect(toggle).toHaveAttribute("aria-expanded", "false");
		// The guide's link is only in the page while the panel is open.
		expect(
			within(form).queryByRole("link", {
				name: /^Read how loan interest works/,
			}),
		).toBeNull();
		await user.click(toggle);
		expect(toggle).toHaveAttribute("aria-expanded", "true");
		expect(within(form).getByText(EXAMPLE)).toBeVisible();
		// The guide, in a new tab, so the form stays as typed.
		const guide = within(form).getByRole("link", {
			name: "Read how loan interest works (opens in a new tab)",
		});
		expect(guide).toHaveAttribute("href", "/interest");
		expect(guide).toHaveAttribute("target", "_blank");
		expect(guide).toHaveAttribute("id", "commitment-interest-guide");
		await user.click(toggle);
		expect(
			within(form).queryByRole("link", {
				name: /^Read how loan interest works/,
			}),
		).toBeNull();
	});

	it("a flat rate: its rate and months, about how much that is a year on the balance, saved and shown", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Car or motorbike loan");
		// Only with Flat rate chosen.
		expect(
			within(form).queryByRole("textbox", {
				name: "Flat rate a year (optional)",
			}),
		).toBeNull();
		await user.type(amountIn(form), "720.24");
		await user.click(within(form).getByRole("radio", { name: "Flat rate" }));
		const rate = field(form, "Flat rate a year (optional)");
		const months = field(form, "Months in the agreement (optional)");
		expect(rate).toHaveAttribute("id", "commitment-flat-rate");
		expect(months).toHaveAttribute("id", "commitment-agreement-months");
		// Details are no link's key: no name (#193).
		expect(rate).not.toHaveAttribute("name");
		expect(months).not.toHaveAttribute("name");
		// Nothing until a rate is given.
		expect(onBalance()).toBe("");
		await user.type(rate, "3");
		// A rate without its months: they're needed to work it out (#453).
		expect(onBalance()).toBe(
			"Enter the months in the agreement to see that rate a year on the balance.",
		);
		await user.type(months, "84");
		expect(onBalance()).toBe("That's about 5.57% a year on the balance.");
		await user.clear(months);
		await user.type(months, "12");
		expect(onBalance()).toBe("That's about 5.49% a year on the balance.");
		// Months that can't be saved: their error says so after Save, not this line.
		await user.clear(months);
		await user.type(months, "500");
		expect(onBalance()).toBe("");
		await user.clear(months);
		expect(onBalance()).toBe(
			"Enter the months in the agreement to see that rate a year on the balance.",
		);
		// A rate that can't be saved: its own error, not this line.
		await user.clear(rate);
		await user.type(rate, "31");
		expect(onBalance()).toBe("");
		await user.clear(rate);
		expect(onBalance()).toBe("");
		await user.type(rate, "3");
		await user.type(months, "84");
		expect(await axe(form)).toHaveNoViolations();
		await save(user, form);
		await closed();
		// The monthly amount is still the one counted.
		expect(rows(LOANS)).toEqual([
			"Car or motorbike loan Flat rate 3.00% RM 720.24",
		]);
		expect(stored()?.lines[0]).toEqual({
			id: 1,
			kind: "car",
			amount: 72_024,
			name: "",
			enteredIn: "2026-12",
			interest: "flat",
			flatRate: 300,
			agreementMonths: 84,
		});
		// Editing shows them, as saved.
		await user.click(
			screen.getByRole("button", { name: "Edit car or motorbike loan" }),
		);
		expect(
			within(sheet()).getByRole("radio", { name: "Flat rate" }),
		).toBeChecked();
		expect(field(sheet(), "Flat rate a year (optional)")).toHaveValue("3.00%");
		expect(field(sheet(), "Months in the agreement (optional)")).toHaveValue(
			"84",
		);
		expect(onBalance()).toBe("That's about 5.57% a year on the balance.");
	});

	it.each([
		["0", "", "Please enter a rate from 0.01% to 30%", "rate"],
		["30.01", "", "Please enter a rate from 0.01% to 30%", "rate"],
		// A minus stays as typed (#436).
		["-3", "", "Please enter a rate from 0.01% to 30%", "rate"],
		[
			"3",
			"0",
			"Please enter the months in the agreement as a whole number, from 1 to 420",
			"months",
		],
		[
			"3",
			"421",
			"Please enter the months in the agreement as a whole number, from 1 to 420",
			"months",
		],
		[
			"3",
			"12.5",
			"Please enter the months in the agreement as a whole number, from 1 to 420",
			"months",
		],
	])(
		"a flat rate of %j over %j months: Save says %j and focuses the field",
		async (typedRate, typedMonths, error, which) => {
			await visit();
			const user = userEvent.setup();
			const form = await pick(user, "Personal loan");
			await user.type(amountIn(form), "433.33");
			await user.click(within(form).getByRole("radio", { name: "Flat rate" }));
			const rate = field(form, "Flat rate a year (optional)");
			const months = field(form, "Months in the agreement (optional)");
			await user.type(rate, typedRate);
			if (typedMonths) await user.type(months, typedMonths);
			await save(user, form);
			expect(
				norm(within(form).getByText(/^Please enter/).textContent ?? ""),
			).toBe(error);
			const wrong = which === "rate" ? rate : months;
			expect(wrong).toHaveAttribute("aria-invalid", "true");
			expect(wrong).toHaveFocus();
			if (typedRate === "-3") expect(rate).toHaveValue("-3.00%");
			expect(onBalance()).toBe("");
			expect(stored()).toBeNull();
			expect(await axe(form)).toHaveNoViolations();
		},
	);

	it("a flat rate at its bounds, 0.01% and 30%, over 1 and 420 months, saves", async () => {
		await visit();
		const user = userEvent.setup();
		for (const [typedRate, typedMonths, saved, months, about] of [
			["0.01", "420", 1, 420, "That's about 0.02% a year on the balance."],
			["30", "1", 3_000, 1, "That's about 30.00% a year on the balance."],
		] as const) {
			const form = await pick(user, "Personal loan");
			await user.type(amountIn(form), "100");
			await user.click(within(form).getByRole("radio", { name: "Flat rate" }));
			await user.type(field(form, "Flat rate a year (optional)"), typedRate);
			await user.type(
				field(form, "Months in the agreement (optional)"),
				typedMonths,
			);
			expect(onBalance()).toBe(about);
			await save(user, form);
			await closed();
			expect(stored()?.lines.at(-1)).toMatchObject({
				interest: "flat",
				flatRate: saved,
				agreementMonths: months,
			});
		}
	});

	it("keeps the choice as made: Flat rate with no rate, then On the balance takes the rate away", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Car or motorbike loan");
		await user.type(amountIn(form), "706.70");
		await user.click(within(form).getByRole("radio", { name: "Flat rate" }));
		await save(user, form);
		await closed();
		expect(stored()?.lines[0]).toMatchObject({ interest: "flat" });
		expect(stored()?.lines[0]).not.toHaveProperty("flatRate");
		// No rate given: no fact.
		expect(rows(LOANS)).toEqual(["Car or motorbike loan RM 706.70"]);
		// A rate, then On the balance: the rate goes with the method.
		await user.click(
			screen.getByRole("button", { name: "Edit car or motorbike loan" }),
		);
		expect(
			within(sheet()).getByRole("radio", { name: "Flat rate" }),
		).toBeChecked();
		await user.type(field(sheet(), "Flat rate a year (optional)"), "2.5");
		await user.click(
			within(sheet()).getByRole("radio", { name: "On the balance" }),
		);
		await user.click(within(sheet()).getByRole("radio", { name: "Flat rate" }));
		// Typed, then hidden and shown again: still there.
		expect(field(sheet(), "Flat rate a year (optional)")).toHaveValue("2.50%");
		await user.click(
			within(sheet()).getByRole("radio", { name: "On the balance" }),
		);
		await save(user, sheet());
		await closed();
		expect(stored()?.lines[0]).toEqual({
			id: 1,
			kind: "car",
			amount: 70_670,
			name: "",
			enteredIn: "2026-12",
			interest: "balance",
		});
	});

	it("a car loan saved before #222 opens on the balance, and isn't changed until it's saved", async () => {
		savedLines([{ kind: "car", amount: 70_670 }]);
		await visit();
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("button", { name: "Edit car or motorbike loan" }),
		);
		expect(
			within(sheet()).getByRole("radio", { name: "On the balance" }),
		).toBeChecked();
		await user.click(within(sheet()).getByRole("button", { name: "Cancel" }));
		await closed();
		expect(stored()?.lines[0]).not.toHaveProperty("interest");
	});

	it("loan details: closed by default; months left, amount still owed with its note, Islamic or conventional", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "House loan");
		const toggle = detailsToggle(form);
		expect(toggle).toHaveAttribute("aria-expanded", "false");
		expect(
			within(form).queryByRole("textbox", { name: "Months left" }),
		).toBeNull();
		await user.click(toggle);
		expect(toggle).toHaveAttribute("aria-expanded", "true");
		expect(read(form)).toContain(
			"With these, the line counts down to its last month.",
		);
		const left = field(form, "Months left");
		expect(left).toHaveAttribute("id", "commitment-months-left");
		expect(left).not.toHaveAttribute("name");
		expect(left).toHaveAccessibleDescription(
			"On your latest statement, or the months in the agreement minus the months paid.",
		);
		const owed = field(form, "Amount still owed (optional)");
		expect(owed).toHaveAttribute("id", "commitment-owed");
		expect(owed).not.toHaveAttribute("name");
		const contract = within(form).getByRole("radiogroup", {
			name: "Islamic or conventional? (optional)",
		});
		expect(contract).toHaveAttribute("id", "commitment-contract");
		const choices = within(contract).getAllByRole("radio");
		expect(
			choices.map((r) => norm(r.closest("label")?.textContent ?? "")),
		).toEqual(["Islamic", "Conventional", "Not sure"]);
		// None chosen for the person.
		for (const choice of choices) expect(choice).not.toBeChecked();
		// Who lends is an other loan's.
		expect(
			within(form).queryByRole("button", { name: /Who lends/ }),
		).toBeNull();
		const note = () =>
			norm(
				document.querySelector('[data-note="both-given"]')?.textContent ?? "",
			);
		await user.type(amountIn(form), "1500");
		expect(note()).toBe("");
		await user.type(owed, "350000");
		expect(note()).toBe(
			"You gave the monthly amount, so that's the one counted.",
		);
		await user.type(left, "240");
		await user.click(within(contract).getByRole("radio", { name: "Islamic" }));
		expect(await axe(form)).toHaveNoViolations();
		await save(user, form);
		await closed();
		// The monthly amount is the one counted, not the amount owed; 240 months from December 2026
		// end in November 2046 (#223).
		expect(rows(LOANS)).toEqual(["House loan Ends November 2046 RM 1,500.00"]);
		expect(total(LOANS)).toBe("RM 1,500.00");
		expect(stored()?.lines[0]).toEqual({
			id: 1,
			kind: "house",
			amount: 150_000,
			name: "",
			enteredIn: "2026-12",
			monthsLeft: 240,
			owed: 35_000_000,
			contract: "islamic",
		});
		// A line with details opens with them showing.
		await user.click(screen.getByRole("button", { name: "Edit house loan" }));
		expect(detailsToggle(sheet())).toHaveAttribute("aria-expanded", "true");
		expect(field(sheet(), "Months left")).toHaveValue("240");
		expect(
			norm(
				(field(sheet(), "Amount still owed (optional)") as HTMLInputElement)
					.value,
			),
		).toBe("RM 350,000.00");
		expect(
			within(sheet()).getByRole("radio", { name: "Islamic" }),
		).toBeChecked();
	});

	it("loan details keep what's typed when closed and opened again, and a line without them opens closed", async () => {
		savedLines([{ kind: "ptptn", amount: 17_813 }]);
		await visit();
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("button", { name: "Edit PTPTN or study loan" }),
		);
		const toggle = detailsToggle(sheet());
		expect(toggle).toHaveAttribute("aria-expanded", "false");
		await user.click(toggle);
		await user.type(field(sheet(), "Months left"), "36");
		await user.click(toggle);
		expect(
			within(sheet()).queryByRole("textbox", { name: "Months left" }),
		).toBeNull();
		await user.click(toggle);
		expect(field(sheet(), "Months left")).toHaveValue("36");
		// Closed, they're still saved.
		await user.click(toggle);
		await save(user, sheet());
		await closed();
		expect(stored()?.lines[0]).toMatchObject({ monthsLeft: 36 });
	});

	it.each([
		["0", "Please enter a whole number of months left, from 1 to 420"],
		["421", "Please enter a whole number of months left, from 1 to 420"],
		["12.5", "Please enter a whole number of months left, from 1 to 420"],
	])(
		"months left of %j: Save says %j, opening the details if they were closed, with focus there",
		async (typed, error) => {
			await visit();
			const user = userEvent.setup();
			const form = await pick(user, "Other loan");
			await user.type(amountIn(form), "200");
			await user.click(detailsToggle(form));
			await user.type(field(form, "Months left"), typed);
			// Closed again before Save.
			await user.click(detailsToggle(form));
			await save(user, form);
			await waitFor(() => expect(field(form, "Months left")).toHaveFocus());
			expect(detailsToggle(form)).toHaveAttribute("aria-expanded", "true");
			expect(field(form, "Months left")).toHaveAttribute(
				"aria-invalid",
				"true",
			);
			expect(
				norm(within(form).getByText(/^Please enter/).textContent ?? ""),
			).toBe(error);
			expect(stored()).toBeNull();
			expect(await axe(form)).toHaveNoViolations();
			// Fixed, the error goes as it's typed.
			await user.clear(field(form, "Months left"));
			await user.type(field(form, "Months left"), "12");
			expect(within(form).queryByText(/^Please enter/)).toBeNull();
		},
	);

	it("months left at its bounds, 1 and 420, and empty, save", async () => {
		await visit();
		const user = userEvent.setup();
		for (const typed of ["1", "420", ""]) {
			const form = await pick(user, "Car or motorbike loan");
			await user.type(amountIn(form), "500");
			await user.click(detailsToggle(form));
			if (typed) await user.type(field(form, "Months left"), typed);
			await save(user, form);
			await closed();
			const saved = stored()?.lines.at(-1);
			if (typed) expect(saved?.monthsLeft).toBe(Number(typed));
			else expect(saved).not.toHaveProperty("monthsLeft");
		}
	});

	it("an amount still owed of RM 0.00 or above RM 10,000,000.00 can't be saved", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Personal loan");
		await user.type(amountIn(form), "300");
		await user.click(detailsToggle(form));
		const owed = field(form, "Amount still owed (optional)");
		await user.type(owed, "0");
		await save(user, form);
		expect(
			norm(within(form).getByText(/^Please enter/).textContent ?? ""),
		).toBe("Please enter an amount above RM 0.00");
		expect(owed).toHaveFocus();
		// No note while it can't be counted.
		expect(read(form)).not.toContain("so that's the one counted");
		await user.clear(owed);
		await user.type(owed, "10000000.01");
		await save(user, form);
		expect(
			norm(within(form).getByText(/^Please enter/).textContent ?? ""),
		).toBe("Please enter an amount owed up to RM 10,000,000.00");
		expect(owed).toHaveFocus();
		expect(stored()).toBeNull();
		// Its own limit, not a monthly amount's (PM222-3): RM 10,000,000.00 saves.
		await user.clear(owed);
		await user.type(owed, "10000000");
		expect(within(form).queryByText(/^Please enter/)).toBeNull();
		await save(user, form);
		await closed();
		expect(stored()?.lines[0].owed).toBe(1_000_000_000);
	});

	it("a detail with an error opens the details even when an earlier field takes focus (QA222-1)", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Car or motorbike loan");
		// No monthly instalment, and months left out of range, with the details closed.
		await user.click(detailsToggle(form));
		await user.type(field(form, "Months left"), "0");
		await user.click(detailsToggle(form));
		expect(detailsToggle(form)).toHaveAttribute("aria-expanded", "false");
		await save(user, form);
		expect(amountIn(form)).toHaveFocus();
		expect(detailsToggle(form)).toHaveAttribute("aria-expanded", "true");
		expect(field(form, "Months left")).toHaveAttribute("aria-invalid", "true");
		expect(
			within(form)
				.getAllByText(/^Please enter/)
				.map((each) => norm(each.textContent ?? "")),
		).toEqual([
			"Please enter the amount",
			"Please enter a whole number of months left, from 1 to 420",
		]);
		// Focus stays on the first to fix after the details have opened.
		await new Promise((done) => requestAnimationFrame(() => done(null)));
		expect(amountIn(form)).toHaveFocus();
		expect(stored()).toBeNull();
	});

	it("an other loan: who lends, in the copy's order, saved", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Other loan");
		await user.type(amountIn(form), "200");
		await user.click(detailsToggle(form));
		const who = within(form).getByRole("button", {
			name: /Who lends \(optional\)$/,
		});
		expect(who).toHaveAttribute("id", "commitment-lender");
		await user.click(who);
		expect(
			screen.getAllByRole("option").map((o) => norm(o.textContent ?? "")),
		).toEqual([
			"A cooperative",
			"A licensed moneylender",
			"Family or friends",
			"Other",
		]);
		await user.click(screen.getByRole("option", { name: "Family or friends" }));
		await save(user, form);
		await closed();
		expect(stored()?.lines[0]).toMatchObject({
			kind: "otherLoan",
			lender: "family",
		});
		expect(stored()?.lines[0]).not.toHaveProperty("contract");
	});
});

// #223: lines with an end count down by the calendar and stop counting after their last month,
// with nothing removed without the person; reminders on lines with no end and old statements;
// Remove all; and storage that refused the last save said so. "Now" is 10 December 2026.
describe("Commitments: keeping the list current (#223)", () => {
	const edit = (name: string) => screen.getByRole("button", { name });
	const figures = (name: string) =>
		[...list(name).querySelectorAll('[data-figure="monthly"]')].map((f) => [
			f.getAttribute("data-sen"),
			f.getAttribute("data-counted"),
		]);

	it("a loan with months left shows its last month, counted down from the month entered", async () => {
		savedLines([
			// 3 months left in November: November, December, January.
			{ name: "Myvi", monthsLeft: 3, enteredIn: "2026-11" },
			// 1 month left this month: this one is its last.
			{ kind: "ptptn", amount: 17_813, monthsLeft: 1, enteredIn: "2026-12" },
		]);
		await visit();
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan Ends January 2027 RM 706.70",
			"PTPTN or study loan Ends December 2026 RM 178.13",
		]);
		expect(total(LOANS)).toBe("RM 884.83");
		expect(figures(LOANS)).toEqual([
			["70670", "true"],
			["17813", "true"],
		]);
	});

	it("an ended loan says when it was scheduled to end, isn't counted anywhere, and is still kept", async () => {
		savedSalary();
		savedLines([
			// 2 months left in October: its last month was November.
			{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" },
			{ kind: "rent", amount: 90_000, enteredIn: "2026-12" },
		]);
		const before = localStorage.getItem(commitmentsStorageKey);
		const { container } = await visit();
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan Scheduled to end in November 2026 Not counted in the totals since then. Remove Still paying RM 706.70",
		]);
		expect(figures(LOANS)).toEqual([["70670", "false"]]);
		expect(total(LOANS)).toBe("RM 0.00");
		// Not in the hero either: RM 4,268.20 less the rent alone.
		expect(norm(figureOf("take-home")?.textContent ?? "")).toBe(
			"From RM 4,268.20 take-home, after RM 900.00 of commitments",
		);
		// No loans and credit still counting: no DSR to show.
		expect(
			screen.getByText("Add a loan or card to see your DSR."),
		).toBeInTheDocument();
		// Each action is told apart by the line's name alone: the name as shown, never the edit
		// button's own label, "Edit Myvi", which a browser would read in its place (QA223-3).
		for (const name of ["Remove", "Still paying"]) {
			const action = screen.getByRole("button", { name });
			expect(action).toHaveAccessibleDescription("Myvi");
			const by = document.getElementById(
				action.getAttribute("aria-describedby") ?? "",
			);
			expect(by?.tagName).toBe("SPAN");
			expect(by).not.toHaveAttribute("aria-label");
			expect(by?.textContent).toBe("Myvi");
		}
		// Nothing is removed or rewritten for the person.
		expect(localStorage.getItem(commitmentsStorageKey)).toBe(before);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("turns over the year: a loan whose last month was December has ended in January", async () => {
		vi.setSystemTime(new Date("2027-01-01T00:30:00"));
		savedLines([{ name: "Myvi", monthsLeft: 1, enteredIn: "2026-12" }]);
		await visit();
		expect(rows(LOANS)[0]).toMatch(
			/^Myvi Car or motorbike loan Scheduled to end in December 2026 /,
		);
	});

	it("Still paying opens the form with the details open and months left to give again; saved, the line counts", async () => {
		savedLines([
			{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10", owed: 1_000_000 },
		]);
		await visit();
		const user = userEvent.setup();
		const stillPaying = edit("Still paying");
		await user.click(stillPaying);
		const form = sheet();
		expect(
			within(form).getByRole("heading", { name: "Edit car or motorbike loan" }),
		).toBeInTheDocument();
		expect(
			within(form).getByRole("button", { name: "Add loan details (optional)" }),
		).toHaveAttribute("aria-expanded", "true");
		const left = within(form).getByRole("textbox", { name: "Months left" });
		expect(left).toHaveValue("");
		// Focus starts at what's asked again (QA223-4).
		await waitFor(() => expect(left).toHaveFocus());
		// Its other details are as saved.
		expect(
			norm(
				(
					within(form).getByRole("textbox", {
						name: "Amount still owed (optional)",
					}) as HTMLInputElement
				).value,
			),
		).toBe("RM 10,000.00");
		// Cancel changes nothing, and focus goes back to Still paying.
		await user.click(within(form).getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(edit("Still paying")).toHaveFocus());
		expect(stored()?.lines[0]).toMatchObject({
			monthsLeft: 2,
			enteredIn: "2026-10",
		});
		await user.click(edit("Still paying"));
		await user.type(
			within(sheet()).getByRole("textbox", { name: "Months left" }),
			"12",
		);
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan Ends November 2027 RM 706.70",
		]);
		expect(total(LOANS)).toBe("RM 706.70");
		expect(stored()?.lines[0]).toMatchObject({
			monthsLeft: 12,
			enteredIn: "2026-12",
			owed: 1_000_000,
		});
		// Still paying is gone with the ended note: focus goes to the line's own button.
		await waitFor(() => expect(edit("Edit Myvi")).toHaveFocus());
	});

	it("Still paying, saved with no months left, counts the line again with no end", async () => {
		savedLines([{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" }]);
		await visit();
		const user = userEvent.setup();
		await user.click(edit("Still paying"));
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual(["Myvi Car or motorbike loan RM 706.70"]);
		expect(stored()?.lines[0].monthsLeft).toBeUndefined();
	});

	it("an ended line's own button opens it as Still paying does, so a plain Save never brings it back unseen", async () => {
		// No other details: before CR223-3, its form opened with the details closed.
		savedLines([{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" }]);
		const before = localStorage.getItem(commitmentsStorageKey);
		await visit();
		const user = userEvent.setup();
		await user.click(edit("Edit Myvi"));
		const form = sheet();
		expect(
			within(form).getByRole("button", { name: "Add loan details (optional)" }),
		).toHaveAttribute("aria-expanded", "true");
		const left = within(form).getByRole("textbox", { name: "Months left" });
		expect(left).toHaveValue("");
		await waitFor(() => expect(left).toHaveFocus());
		// Cancel changes nothing; focus goes back to the line's button.
		await user.click(within(form).getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(edit("Edit Myvi")).toHaveFocus());
		expect(localStorage.getItem(commitmentsStorageKey)).toBe(before);
		// Renamed, with months left given again in view: it counts down again.
		await user.click(edit("Edit Myvi"));
		const name = within(sheet()).getByRole("textbox", {
			name: "Name (optional)",
		});
		await user.clear(name);
		await user.type(name, "Axia");
		await user.type(
			within(sheet()).getByRole("textbox", { name: "Months left" }),
			"4",
		);
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual([
			"Axia Car or motorbike loan Ends March 2027 RM 706.70",
		]);
		expect(stored()?.lines[0]).toMatchObject({
			name: "Axia",
			monthsLeft: 4,
			enteredIn: "2026-12",
		});
		// A line still counting opens as before, at the amount.
		await user.click(edit("Edit Axia"));
		await waitFor(() =>
			expect(
				within(sheet()).getByRole("textbox", { name: "Monthly instalment" }),
			).toHaveFocus(),
		);
	});

	it("a page left open into a new month dates an edit to the month it counted to, so the end stays (CR223-2)", async () => {
		savedLines([{ name: "Myvi", monthsLeft: 3, enteredIn: "2026-11" }]);
		await visit();
		// The page counted to December; the clock passes into January before the edit.
		vi.setSystemTime(new Date("2027-01-02T09:00:00"));
		const user = userEvent.setup();
		await user.click(edit("Edit Myvi"));
		expect(
			within(sheet()).getByRole("textbox", { name: "Months left" }),
		).toHaveValue("2");
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(stored()?.lines[0]).toMatchObject({
			monthsLeft: 2,
			enteredIn: "2026-12",
		});
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan Ends January 2027 RM 706.70",
		]);
	});

	it("a page left open into a new month dates a new line to the month it's added in (RE223-1)", async () => {
		await visit();
		// The page counted to December; the clock passes into January before the add.
		vi.setSystemTime(new Date("2027-01-02T09:00:00"));
		const user = userEvent.setup();
		await add(user, "Car or motorbike loan", "706.70", "Myvi");
		expect(stored()?.lines[0]).toMatchObject({
			name: "Myvi",
			enteredIn: "2027-01",
		});
	});

	it("Remove on an ended line asks first: Keep keeps it, Remove removes it and focus goes to Add", async () => {
		savedLines([
			{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" },
			{ kind: "rent", amount: 90_000, enteredIn: "2026-12" },
		]);
		const { container } = await visit();
		const user = userEvent.setup();
		await user.click(edit("Remove"));
		const question = screen.getByRole("group", { name: "Remove Myvi?" });
		const keep = within(question).getByRole("button", { name: "Keep" });
		await waitFor(() => expect(keep).toHaveFocus());
		expect(await axe(container)).toHaveNoViolations();
		await user.click(keep);
		await waitFor(() => expect(edit("Remove")).toHaveFocus());
		expect(stored()?.lines).toHaveLength(2);
		await user.click(edit("Remove"));
		await user.click(
			within(screen.getByRole("group", { name: "Remove Myvi?" })).getByRole(
				"button",
				{ name: "Remove" },
			),
		);
		expect(rows(LOANS)).toEqual([]);
		expect(stored()?.lines.map(({ kind }) => kind)).toEqual(["rent"]);
		await waitFor(() => expect(addButton()).toHaveFocus());
	});

	it("editing a line still counting down starts from what's left now, so its last month stays", async () => {
		savedLines([{ name: "Myvi", monthsLeft: 3, enteredIn: "2026-11" }]);
		await visit();
		const user = userEvent.setup();
		await user.click(edit("Edit Myvi"));
		expect(
			within(sheet()).getByRole("textbox", { name: "Months left" }),
		).toHaveValue("2");
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan Ends January 2027 RM 706.70",
		]);
		expect(stored()?.lines[0]).toMatchObject({
			monthsLeft: 2,
			enteredIn: "2026-12",
		});
	});

	it("BNPL counts its payments down, every two weeks at 26 a year, and ends after its last", async () => {
		savedLines([
			// 6 every two weeks from November: 2 made by December.
			{
				kind: "bnpl",
				amount: 12_000,
				paymentsLeft: 6,
				often: "fortnightly",
				enteredIn: "2026-11",
			},
			// 1 a month from November: its last was November.
			{ kind: "bnpl", amount: 5_000, paymentsLeft: 1, enteredIn: "2026-11" },
		]);
		await visit();
		const user = userEvent.setup();
		// 4 payments left this month, paid in 2 months: RM 480.00 over 2, not the average's
		// RM 260.00 (#446).
		expect(rows(LOANS)).toEqual([
			"Buy now, pay later 4 payments left RM 240.00",
			"Buy now, pay later Scheduled to end in November 2026 Not counted in the totals since then. Remove Still paying RM 50.00",
		]);
		expect(total(LOANS)).toBe("RM 240.00");
		// Still paying asks for payments left again: required for a plan.
		await user.click(edit("Still paying"));
		const left = within(sheet()).getByRole("textbox", {
			name: "Payments left",
		});
		expect(left).toHaveValue("");
		await waitFor(() => expect(left).toHaveFocus());
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		expect(left).toHaveFocus();
		expect(left).toHaveAttribute("aria-invalid", "true");
		await user.type(left, "2");
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(LOANS)[1]).toBe("Buy now, pay later 2 payments left RM 50.00");
		expect(total(LOANS)).toBe("RM 290.00");
	});

	it("a line with no end asks whether it's still the same from 6 months after it was entered", async () => {
		savedLines([
			{ kind: "rent", amount: 90_000, name: "Room", enteredIn: "2026-06" },
			{ kind: "insurance", amount: 10_000, enteredIn: "2026-07" },
			{ name: "Myvi", enteredIn: "2025-12" },
		]);
		await visit();
		expect(rows(PAYMENTS)).toEqual([
			"Room Rent Entered in June 2026. Still the same? RM 900.00",
			"Insurance or takaful RM 100.00",
		]);
		expect(rows(LOANS)).toEqual([
			"Myvi Car or motorbike loan Entered in December 2025. Still the same? RM 706.70",
		]);
		// A reminder changes nothing that's counted.
		expect(total(PAYMENTS)).toBe("RM 1,000.00");
		// Saved again, as it is, it's entered this month, and the note goes.
		const user = userEvent.setup();
		await user.click(edit("Edit Room"));
		await user.click(
			within(sheet()).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rows(PAYMENTS)[0]).toBe("Room Rent RM 900.00");
		expect(stored()?.lines[0].enteredIn).toBe("2026-12");
	});

	it("a card always shows its statement month, with a note once it's 2 months old", async () => {
		savedLines([
			{
				kind: "card",
				amount: 300_000,
				statement: "2026-11",
				enteredIn: "2026-01",
			},
			{ kind: "card", amount: 200_000, statement: "2026-10", name: "Visa" },
		]);
		await visit();
		expect(rows(LOANS)).toEqual([
			"Credit card Minimum: 5% of RM 3,000.00 · Statement, November 2026 RM 150.00",
			"Visa Credit card Minimum: 5% of RM 2,000.00 · Statement, October 2026 Statement from October 2026. A newer one may show a different amount. RM 100.00",
		]);
	});

	it("Remove all, from 2 lines, asks with the count: Keep keeps them, Remove clears the list", async () => {
		savedSalary({ zakat: true });
		savedLines([{ name: "Myvi" }]);
		const { unmount } = await visit();
		// One line: its own Remove is enough.
		expect(
			screen.queryByRole("button", { name: "Remove all commitments" }),
		).toBeNull();
		unmount();
		savedLines([
			{ name: "Myvi" },
			{ kind: "rent", amount: 90_000 },
			{ name: "Old", monthsLeft: 1, enteredIn: "2026-01" },
		]);
		const { container } = await visit();
		const user = userEvent.setup();
		const removeAll = edit("Remove all commitments");
		// After the lists and Add, before the note on saving.
		expect(
			addButton().compareDocumentPosition(removeAll) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		expect(
			removeAll.compareDocumentPosition(
				screen.getByText("Saved on this device."),
			) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		await user.click(removeAll);
		const question = screen.getByRole("group", {
			name: "Remove all 3 commitments? This can't be undone.",
		});
		const keep = within(question).getByRole("button", { name: "Keep" });
		await waitFor(() => expect(keep).toHaveFocus());
		expect(await axe(container)).toHaveNoViolations();
		await user.click(keep);
		await waitFor(() => expect(edit("Remove all commitments")).toHaveFocus());
		expect(stored()?.lines).toHaveLength(3);
		await user.click(edit("Remove all commitments"));
		await user.click(
			within(screen.getByRole("group", { name: /^Remove all 3/ })).getByRole(
				"button",
				{ name: "Remove" },
			),
		);
		// The largest id given stays, so none is given again (QA330-1).
		expect(stored()).toEqual({ lines: [], lastId: 3 });
		expect(rows(LOANS)).toEqual([]);
		// Salary's zakat isn't a commitment saved here: it stays, from Salary.
		expect(rows(PAYMENTS)).toEqual([
			expect.stringMatching(/^Zakat, from your salary breakdown /),
		]);
		expect(
			screen.queryByRole("button", { name: "Remove all commitments" }),
		).toBeNull();
		await waitFor(() => expect(addButton()).toHaveFocus());
	});

	it("Remove all with storage blocked empties this tab's list", async () => {
		const blocked = () => {
			throw new Error("blocked");
		};
		vi.stubGlobal("localStorage", {
			getItem: blocked,
			setItem: blocked,
			removeItem: blocked,
			clear: () => {},
		});
		const { unmount } = await visit();
		const user = userEvent.setup();
		await add(user, "Rent", "900");
		await add(user, "Rent", "100");
		await user.click(edit("Remove all commitments"));
		await user.click(
			within(screen.getByRole("group", { name: /^Remove all 2/ })).getByRole(
				"button",
				{ name: "Remove" },
			),
		);
		unmount();
		await visit();
		expect(screen.getByText(/^Nothing added yet/)).toBeInTheDocument();
	});

	it("storage full: the list holds for the tab, and the page says it isn't kept, then and on the way back (CR218-2)", async () => {
		savedLines([{ kind: "rent", amount: 90_000 }]);
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: (key: string, value: string) => {
				if (key === commitmentsStorageKey)
					throw new DOMException("Full", "QuotaExceededError");
				real.setItem(key, value);
			},
			removeItem: (key: string) => real.removeItem(key),
			clear: () => real.clear(),
		});
		const { unmount } = await visit();
		expect(screen.getByText("Saved on this device.")).toBeInTheDocument();
		await add(userEvent.setup(), "Rent", "100");
		const note =
			"This browser isn't saving details, so your commitments last only while this tab is open. Changing the language reloads the page, so they'd be lost.";
		expect(screen.getByText(note)).toBeInTheDocument();
		unmount();
		// Back in the same tab, as from Salary: this tab's copy, and still said so.
		await visit();
		expect(rows(PAYMENTS)).toHaveLength(2);
		expect(screen.getByText(note)).toBeInTheDocument();
		expect(screen.queryByText("Saved on this device.")).toBeNull();
	});

	it("Clear saved details on Salary clears the list, ended lines too", async () => {
		savedSalary();
		savedLines([
			{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" },
			{ kind: "rent", amount: 90_000 },
		]);
		const { router } = await visit("/salary");
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("button", { name: "Clear saved details" }),
		);
		await user.click(
			within(
				screen.getByRole("group", { name: /^This clears everything/ }),
			).getByRole("button", { name: "Clear saved details" }),
		);
		expect(localStorage.getItem(commitmentsStorageKey)).toBeNull();
		await act(() => router.navigate({ to: "/commitments" }));
		await screen.findByRole("heading", { level: 1, name: "Your commitments" });
		expect(screen.getByText(/^Nothing added yet/)).toBeInTheDocument();
	});
});

// #226: CCRIS on Commitments. Each loan's tag by its kind with its one line; on phones, the summary
// line under the loans and the guarantor card after the lists; on laptops, "What lenders can see in
// CCRIS" in the results column with the guarantor question at its end; and "What is CCRIS?", a sheet
// on phones and inline on laptops. Phones are happy-dom's own width (no `min-width` query matches);
// laptops stub every `min-width` query to match, as the header's tests do.
describe("Commitments: CCRIS (#226)", () => {
	const CARD = "What lenders can see in CCRIS";
	const QUESTION = "Have you guaranteed a loan for someone else?";
	const GUARANTEED =
		"A loan you guarantee shows in your CCRIS report too, though you don't pay it. It isn't counted here.";
	const SHOWS_LINE =
		"Lenders that take part in CCRIS report this kind of loan, with 12 months of repayments.";
	const MAY_NOT_LINE =
		"Plans from banks are reported. Other providers may report to private credit bureaus only.";
	const DEPENDS_LINE =
		"Some cooperative loans show in CCRIS, depending on who funds them. Loans from family don't.";
	const ECCRIS = "https://eccris.bnm.gov.my/eccris/";
	const EXPLAINER = [
		"CCRIS (Central Credit Reference Information System) is Bank Negara Malaysia's record of the loans and credit people have with banks and some other lenders. For each one it keeps the amount, what's left to pay, and whether each of the last 12 monthly repayments was on time.",
		"It's a record, not a blacklist and not a score. It doesn't approve or turn down anyone: each lender makes its own decision.",
		"Lenders look at it when someone applies for a loan or a credit card.",
		"Anyone can see their own report for free on eCCRIS, Bank Negara Malaysia's website.",
		"A wrong entry is corrected by the lender that reported it.",
		"Petawang never sees your report. It only shows which kinds of loan usually appear there.",
	];
	/** Every kind, each once, the other loan from family. */
	const EVERY_KIND: Partial<Line>[] = [
		{ kind: "house", amount: 150_000 },
		{ kind: "car", amount: 70_670, name: "Myvi" },
		{ kind: "personal", amount: 30_000 },
		{ kind: "card", amount: 300_000 },
		{ kind: "bnpl", amount: 12_000 },
		{ kind: "ptptn", amount: 17_813 },
		{ kind: "otherLoan", amount: 20_000, lender: "family" },
		{ kind: "rent", amount: 90_000 },
		{ kind: "insurance", amount: 10_000 },
		{ kind: "otherPayment", amount: 5_000 },
	];
	const tagsIn = (name: string) =>
		within(list(name))
			.queryAllByRole("listitem")
			.map(
				(row) =>
					row.querySelector("[data-ccris-tag] button")?.textContent ?? null,
			);
	const guarantorGroups = () =>
		screen.queryAllByRole("radiogroup", { name: QUESTION });
	const keptGuarantor = () =>
		(
			JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null") as {
				guarantor?: string;
			} | null
		)?.guarantor;
	const follows = (a: Element, b: Element) =>
		Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

	it("tags each loan by its kind alone, with its one line; other monthly payments have none", async () => {
		savedLines(EVERY_KIND);
		const { container } = await visit();
		expect(tagsIn(LOANS)).toEqual([
			"Shows in CCRIS",
			"Shows in CCRIS",
			"Shows in CCRIS",
			"Shows in CCRIS",
			"May not show in CCRIS",
			"Shows in CCRIS",
			"Depends on the lender",
		]);
		expect(tagsIn(PAYMENTS)).toEqual([null, null, null]);
		const user = userEvent.setup();
		const tags = within(list(LOANS)).getAllByRole("button", {
			name: /CCRIS|lender/,
			expanded: false,
		});
		// Each is told apart by its line's name, and opens its one line, then "What is CCRIS?".
		expect(tags[1]).toHaveAccessibleDescription("Myvi");
		expect(tags[6]).toHaveAccessibleDescription("Other loan");
		for (const [i, line] of [
			[0, SHOWS_LINE],
			[4, MAY_NOT_LINE],
			[6, DEPENDS_LINE],
		] as const) {
			await user.click(tags[i]);
			expect(tags[i]).toHaveAttribute("aria-expanded", "true");
			const opened = document.getElementById(
				tags[i].getAttribute("aria-controls") ?? "",
			) as HTMLElement;
			expect(read(opened)).toBe(`${line} What is CCRIS?`);
		}
		await user.click(tags[0]);
		expect(tags[0]).toHaveAttribute("aria-expanded", "false");
		expect(screen.queryByText(SHOWS_LINE)).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("phones: the summary line closes the loans list, with eCCRIS and What is CCRIS?, and no card", async () => {
		savedSalary();
		savedLines(EXAMPLE);
		const { container } = await visit();
		const summary = within(list(LOANS))
			.getByText(/^3 of your 4/)
			.closest("div") as HTMLElement;
		expect(read(summary)).toBe(
			"3 of your 4 loans and credit are the kind lenders see in your CCRIS report, with the last 12 months of repayments. Check it free on eCCRIS. (opens in a new tab) What is CCRIS?",
		);
		expect(summary).toHaveAttribute("data-ccris-kinds", "3");
		expect(summary).toHaveAttribute("data-ccris-loans", "4");
		const eccris = within(summary).getByRole("link", {
			name: "Check it free on eCCRIS. (opens in a new tab)",
		});
		expect(eccris).toHaveAttribute("href", ECCRIS);
		expect(eccris).toHaveAttribute("target", "_blank");
		// After the total, in the loans list; nothing in the other payments' list.
		expect(
			follows(
				list(LOANS).querySelector('[data-figure="loans-total"]') as Element,
				summary,
			),
		).toBe(true);
		expect(within(list(PAYMENTS)).queryByText(/CCRIS/)).toBeNull();
		expect(screen.queryByRole("region", { name: CARD })).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("phones: no summary line with only other monthly payments, and an ended loan isn't counted", async () => {
		savedLines([
			{ kind: "rent", amount: 90_000 },
			{ name: "Myvi", monthsLeft: 2, enteredIn: "2026-10" },
		]);
		await visit();
		expect(within(list(LOANS)).queryByText(/of your/)).toBeNull();
		// The ended loan keeps its tag: the tag is its kind's.
		expect(tagsIn(LOANS)).toEqual(["Shows in CCRIS"]);
	});

	it("phones: the guarantor question after the lists, kept as yes or no, with its line for yes", async () => {
		savedSalary();
		savedLines(EXAMPLE);
		const { container, unmount } = await visit();
		const [group] = guarantorGroups();
		expect(guarantorGroups()).toHaveLength(1);
		expect(group).toHaveAttribute("id", "commitment-guarantor");
		// Its fixed id only: it's no prefilled link's key.
		for (const radio of within(group).getAllByRole("radio"))
			expect(["loan", "card", "bnpl", "pay", "guarantor"]).not.toContain(
				radio.getAttribute("name"),
			);
		// After both lists, before Add, then DSR and NDI.
		expect(follows(list(PAYMENTS), group)).toBe(true);
		expect(follows(group, addButton())).toBe(true);
		const [yes, no] = within(group).getAllByRole("radio");
		expect(yes).toHaveAccessibleName("Yes");
		expect(no).toHaveAccessibleName("No");
		expect(yes).not.toBeChecked();
		expect(no).not.toBeChecked();
		expect(screen.queryByText(GUARANTEED)).toBeNull();
		expect(keptGuarantor()).toBeUndefined();
		const user = userEvent.setup();
		await user.click(yes);
		expect(screen.getByText(GUARANTEED)).toBeInTheDocument();
		expect(keptGuarantor()).toBe("yes");
		// The lines are kept as they were.
		expect(stored()?.lines).toHaveLength(EXAMPLE.length);
		await user.click(no);
		expect(screen.queryByText(GUARANTEED)).toBeNull();
		expect(keptGuarantor()).toBe("no");
		expect(await axe(container)).toHaveNoViolations();
		// Adding a line keeps the answer; so does coming back.
		await add(user, "Rent", "100");
		expect(keptGuarantor()).toBe("no");
		unmount();
		await visit();
		expect(
			within(guarantorGroups()[0]).getByRole("radio", { name: "No" }),
		).toBeChecked();
	});

	it("phones: What is CCRIS? opens a sheet, focus moves into it, and goes back on Close or Escape", async () => {
		savedLines(EXAMPLE);
		await visit();
		const user = userEvent.setup();
		const open = within(list(LOANS)).getByRole("button", {
			name: "What is CCRIS?",
		});
		await user.click(open);
		const dialog = await screen.findByRole("dialog", {
			name: "What is CCRIS?",
		});
		await waitFor(() =>
			expect(dialog.contains(document.activeElement)).toBe(true),
		);
		expect(within(dialog).getByText(EXPLAINER[0])).toBeInTheDocument();
		expect(
			within(dialog)
				.getAllByRole("listitem")
				.map((item) => item.textContent),
		).toEqual(EXPLAINER.slice(1));
		expect(
			within(dialog).getByRole("link", { name: "Read the full guide" }),
		).toHaveAttribute("href", "/ccris");
		expect(await axe(dialog)).toHaveNoViolations();
		const closes = within(dialog).getAllByRole("button", { name: "Close" });
		await user.click(closes[closes.length - 1]);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(document.activeElement).toBe(open));
		await user.click(open);
		await screen.findByRole("dialog", { name: "What is CCRIS?" });
		await user.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(document.activeElement).toBe(open));
	});

	it("an empty page: What is CCRIS? beside its CCRIS line, and no guarantor question", async () => {
		await visit();
		const line = screen.getByText(/^Not sure what you owe\?/);
		expect(
			within(line.parentElement as HTMLElement).getByRole("button", {
				name: "What is CCRIS?",
			}),
		).toBeInTheDocument();
		expect(guarantorGroups()).toHaveLength(0);
	});

	describe("on a laptop", () => {
		beforeEach(() => {
			stubResizableWidth(true);
		});

		it("the card in the results column groups the person's own lines by kind, with the guarantor question at its end", async () => {
			savedSalary();
			savedLines([
				...EVERY_KIND,
				{ kind: "car", amount: 10_000, monthsLeft: 1, enteredIn: "2026-10" },
			]);
			const { container } = await visit();
			const card = screen.getByRole("region", { name: CARD });
			expect(read(card)).toBe(
				[
					CARD,
					"By kind of loan. Petawang doesn't see your report.",
					"What is CCRIS?",
					"Shows in CCRIS, with 12 months of repayments",
					"House loan\u00a0· Car or motorbike loan (Myvi)\u00a0· Personal loan\u00a0· Credit card\u00a0· PTPTN or study loan",
					"May not show",
					"Buy now, pay later",
					MAY_NOT_LINE,
					"Depends on the lender",
					"Other loan",
					DEPENDS_LINE,
					"Not part of CCRIS",
					"Rent\u00a0· Insurance or takaful\u00a0· Other regular payment",
					"Rent, insurance and other payments aren't loans.",
					"Check your own report free on eCCRIS (opens in a new tab)",
					QUESTION,
					"Yes No",
				]
					.join(" ")
					.replace(/\s+/g, " "),
			);
			expect(
				within(card).getByRole("link", {
					name: "Check your own report free on eCCRIS (opens in a new tab)",
				}),
			).toHaveAttribute("href", ECCRIS);
			// The guarantor question is in the card, once; the lists carry no summary line.
			expect(guarantorGroups()).toHaveLength(1);
			expect(card.contains(guarantorGroups()[0])).toBe(true);
			expect(screen.queryByText(/of your \d+ loans/)).toBeNull();
			// The page's order (two columns, #418): the lists, then the hero in the result column, then
			// DSR, NDI and the card, under the lists.
			const dsr = screen.getByRole("region", {
				name: "Debt service ratio (DSR)",
			});
			const ndi = screen.getByRole("region", {
				name: "Net disposable income (NDI)",
			});
			expect(follows(list(LOANS), hero())).toBe(true);
			expect(follows(addButton(), dsr)).toBe(true);
			expect(follows(ndi, card)).toBe(true);
			expect(hero().closest("[data-column]")).toBe(
				document.querySelector("[data-column='result']"),
			);
			expect(dsr.closest("[data-column]")).toBe(
				document.querySelector("[data-column='more']"),
			);
			expect(card.closest("[data-column]")).toBe(
				document.querySelector("[data-column='more']"),
			);
			// Tags stay on each row.
			expect(tagsIn(LOANS)).toContain("May not show in CCRIS");
			const user = userEvent.setup();
			await user.click(within(card).getByRole("radio", { name: "Yes" }));
			expect(within(card).getByText(GUARANTEED)).toBeInTheDocument();
			expect(keptGuarantor()).toBe("yes");
			expect(await axe(container)).toHaveNoViolations();
		});

		it("with no salary, the card still shows, in the results column", async () => {
			savedLines([{ kind: "bnpl", amount: 12_000 }]);
			await visit();
			const card = screen.getByRole("region", { name: CARD });
			expect(within(card).getByText("Buy now, pay later")).toBeInTheDocument();
			expect(
				screen.queryByRole("region", { name: "Debt service ratio (DSR)" }),
			).toBeNull();
		});

		it("What is CCRIS? opens inline in the card, focus moves to it, and goes back on Close", async () => {
			savedSalary();
			savedLines(EXAMPLE);
			const { container } = await visit();
			const card = screen.getByRole("region", { name: CARD });
			const open = within(card).getByRole("button", { name: "What is CCRIS?" });
			expect(open).toHaveAttribute("aria-expanded", "false");
			const user = userEvent.setup();
			await user.click(open);
			expect(screen.queryByRole("dialog")).toBeNull();
			const inline = within(card).getByRole("region", {
				name: "What is CCRIS?",
			});
			expect(open).toHaveAttribute("aria-expanded", "true");
			expect(open).toHaveAttribute("aria-controls", inline.id);
			await waitFor(() =>
				expect(document.activeElement).toBe(
					within(inline).getByRole("heading", { name: "What is CCRIS?" }),
				),
			);
			expect(
				within(inline)
					.getAllByRole("listitem")
					.map((item) => item.textContent),
			).toEqual(EXPLAINER.slice(1));
			expect(within(inline).getByText(EXPLAINER[0])).toBeInTheDocument();
			expect(
				within(inline).getByRole("link", { name: "Read the full guide" }),
			).toHaveAttribute("href", "/ccris");
			expect(await axe(container)).toHaveNoViolations();
			await user.click(within(inline).getByRole("button", { name: "Close" }));
			expect(
				within(card).queryByRole("region", { name: "What is CCRIS?" }),
			).toBeNull();
			await waitFor(() => expect(document.activeElement).toBe(open));
		});

		it("narrowed to a phone, the answer moves to the guarantor card, as kept", async () => {
			const width = stubResizableWidth(true);
			savedLines(EXAMPLE);
			await visit();
			const user = userEvent.setup();
			await user.click(
				within(guarantorGroups()[0]).getByRole("radio", { name: "No" }),
			);
			width.resize(false);
			expect(screen.queryByRole("region", { name: CARD })).toBeNull();
			expect(guarantorGroups()).toHaveLength(1);
			expect(
				within(guarantorGroups()[0]).getByRole("radio", { name: "No" }),
			).toBeChecked();
			expect(within(list(LOANS)).getByText(/^3 of your 4/)).toBeInTheDocument();
		});

		it("crossing the width keeps the focus on the guarantor answer as the question moves (QA418-4)", async () => {
			const width = stubResizableWidth(true);
			savedLines(EXAMPLE);
			await visit();
			const no = () =>
				within(guarantorGroups()[0]).getByRole("radio", { name: "No" });
			act(() => no().focus());
			width.resize(false);
			expect(screen.queryByRole("region", { name: CARD })).toBeNull();
			expect(no()).toHaveFocus();
			width.resize(true);
			expect(
				within(screen.getByRole("region", { name: CARD })).getByRole("radio", {
					name: "No",
				}),
			).toHaveFocus();
		});

		it("crossing the width with a tag's explainer open starts the other one closed, with focus on its button (CR226-4)", async () => {
			const width = stubResizableWidth(true);
			savedLines(EXAMPLE);
			await visit();
			const user = userEvent.setup();
			const [tag] = within(list(LOANS)).getAllByRole("button", {
				name: "Shows in CCRIS",
			});
			await user.click(tag);
			const row = tag.closest("[data-ccris-tag]") as HTMLElement;
			await user.click(
				within(row).getByRole("button", { name: "What is CCRIS?" }),
			);
			const heading = within(row).getByRole("heading", {
				name: "What is CCRIS?",
			});
			await waitFor(() => expect(document.activeElement).toBe(heading));
			width.resize(false);
			// Phones: the sheet isn't open by itself; focus is on the tag's own button, not <body>.
			expect(screen.queryByRole("dialog")).toBeNull();
			const phoneButton = within(row).getByRole("button", {
				name: "What is CCRIS?",
			});
			await waitFor(() => expect(document.activeElement).toBe(phoneButton));
			width.resize(true);
			// And back: the inline panel doesn't come back by itself.
			expect(
				within(row).queryByRole("region", { name: "What is CCRIS?" }),
			).toBeNull();
			expect(
				within(row).getByRole("button", { name: "What is CCRIS?" }),
			).toHaveAttribute("aria-expanded", "false");
		});

		it("crossing to a phone with the card's explainer open puts focus on the summary's button (CR226-4)", async () => {
			const width = stubResizableWidth(true);
			savedLines(EXAMPLE);
			await visit();
			const user = userEvent.setup();
			const card = screen.getByRole("region", { name: CARD });
			await user.click(
				within(card).getByRole("button", { name: "What is CCRIS?" }),
			);
			await waitFor(() =>
				expect(document.activeElement).toHaveAccessibleName("What is CCRIS?"),
			);
			width.resize(false);
			const summary = document.getElementById(
				"commitment-ccris-summary",
			) as HTMLElement;
			await waitFor(() =>
				expect(document.activeElement).toBe(
					within(summary).getByRole("button", { name: "What is CCRIS?" }),
				),
			);
			expect(screen.queryByRole("dialog")).toBeNull();
		});
	});

	it('phones: one loan has a sentence of its own, not "1 of your 1 loans" (PM226-1, draft)', async () => {
		savedLines([{ name: "Myvi" }]);
		const { unmount } = await visit();
		expect(
			within(list(LOANS)).getByText(
				"Your 1 loan or credit line is the kind lenders see in your CCRIS report, with the last 12 months of repayments.",
				{ exact: false },
			),
		).toBeInTheDocument();
		unmount();
		localStorage.clear();
		savedLines([{ kind: "bnpl", amount: 12_000, paymentsLeft: 4 }]);
		await visit();
		expect(
			within(list(LOANS)).getByText(
				"Your 1 loan or credit line isn't a kind that always shows in your CCRIS report.",
				{ exact: false },
			),
		).toBeInTheDocument();
		expect(within(list(LOANS)).queryByText(/of your 1/)).toBeNull();
	});

	it("nothing on the page implies the state of the person's record, asks for a report, or names a bureau or a lender", async () => {
		savedSalary();
		savedLines([...EVERY_KIND]);
		const user = userEvent.setup();
		const texts: string[] = [];
		for (const wide of [false, true]) {
			vi.unstubAllGlobals();
			if (wide) stubResizableWidth(true);
			const { container, unmount } = await visit();
			for (const tag of within(list(LOANS)).getAllByRole("button", {
				expanded: false,
				name: /CCRIS|lender/,
			}))
				await user.click(tag);
			await user.click(screen.getAllByRole("radio", { name: "Yes" })[0]);
			// Read with a space between parts, so no phrase hides across two elements.
			texts.push(read(container));
			if (wide) {
				const card = screen.getByRole("region", { name: CARD });
				await user.click(
					within(card).getByRole("button", { name: "What is CCRIS?" }),
				);
				texts.push(read(container));
			} else {
				await user.click(
					within(list(LOANS))
						.getAllByRole("button", { name: "What is CCRIS?" })
						.at(-1) as HTMLElement,
				);
				texts.push(read(await screen.findByRole("dialog")));
				// No field, button or link asks for a file, with the sheet open too.
				expect(document.querySelector('input[type="file"]')).toBeNull();
				await user.keyboard("{Escape}");
			}
			// No field, button or link asks for a file: no file input anywhere, while the page is
			// still there to look in.
			expect(container.querySelectorAll("input")).not.toHaveLength(0);
			expect(document.querySelector('input[type="file"]')).toBeNull();
			unmount();
		}
		for (const text of texts) {
			expect(text).toContain("CCRIS");
			expect(recordState(text)).toEqual([]);
			expect(text).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
		}
	});

	it("the record-state check catches what it's for, and lets the copy's facts about kinds through", () => {
		for (const said of [
			"Your CCRIS report shows 2 late payments.",
			"Your record is clean.",
			"You have a clean CCRIS.",
			"You're blacklisted.",
			"Upload your report",
			"Paste your CCRIS report here",
			"Laporan CCRIS anda menunjukkan tunggakan.",
			"Rekod anda bersih.",
			"Muat naik laporan anda",
			// The ones the first version let through (CR226-3).
			"Your CCRIS report will show these loans.",
			"Your report doesn't show any arrears.",
			"Your report includes 3 late payments.",
			"Your report lists every loan you have.",
			"You have no late payments.",
			"You don't have any arrears.",
			"Your credit score is good.",
			"Check your credit score.",
			"Laporan CCRIS anda tidak ada tunggakan.",
			"Anda tiada tunggakan.",
			"Skor kredit anda baik.",
		])
			expect(recordState(said)).not.toEqual([]);
		for (const fact of [
			GUARANTEED,
			"Lenders usually work this out from the loans in your CCRIS report.",
			"3 of your 4 loans and credit are the kind lenders see in your CCRIS report, with the last 12 months of repayments.",
			"It's a record, not a blacklist and not a score.",
			"Not sure what you owe? Your CCRIS report from Bank Negara Malaysia lists the loans banks have on record. It's free on eCCRIS.",
			"A loan you guarantee shows in your CCRIS report too, even if you don't pay it.",
			"Pinjaman yang anda jamin juga tersenarai dalam laporan CCRIS anda, walaupun anda tidak membayarnya.",
		])
			expect(recordState(fact)).toEqual([]);
	});
});

describe("Commitments: where to learn more (#227)", () => {
	const TITLE = "Where to learn more";
	const learnMore = () => screen.getByRole("region", { name: TITLE });

	it("keeps the focus on a link as the card moves across lg, both ways (CR418-1)", async () => {
		const width = stubResizableWidth(true);
		savedSalary();
		savedLines(EXAMPLE);
		await visit();
		const second = () => within(learnMore()).getAllByRole("link")[1];
		act(() => second().focus());
		width.resize(false);
		expect(document.querySelector("[data-column='more']")).toBeNull();
		expect(second()).toHaveFocus();
		width.resize(true);
		expect(
			document.querySelector("[data-column='more']")?.contains(learnMore()),
		).toBe(true);
		expect(second()).toHaveFocus();
	});
	/** The card's links, in order: text as read, address, tab and rel (copy §10, typed here). */
	const LINKS = [
		[
			"AKPK, set up by Bank Negara Malaysia, offers free counselling on managing money and debt. (opens in a new tab)",
			"https://www.akpk.org.my/",
		],
		[
			"eCCRIS, from Bank Negara Malaysia, shows your own CCRIS report for free. (opens in a new tab)",
			"https://eccris.bnm.gov.my/eccris/",
		],
		[
			"PIDM's financial literacy pages explain loans, cards and DSR. (opens in a new tab)",
			"https://www.pidm.gov.my/finlit/manage-your-financial-commitments",
		],
		[
			"BNMLINK takes questions and complaints about banks and other financial service providers. (opens in a new tab)",
			"https://www.bnm.gov.my/contact-us/enquiries-or-complaints/",
		],
		[
			"The Financial Markets Ombudsman Service (FMOS) settles disputes with banks and insurers, for free. (opens in a new tab)",
			"https://www.fmos.org.my/",
		],
	];
	const CHECKED = "Links checked 11 December 2026.";
	const linksIn = (card: HTMLElement) =>
		within(card)
			.getAllByRole("link")
			.map((link) => [norm(link.textContent ?? ""), link.getAttribute("href")]);
	/** The card, whole: its heading, each line, and the day the links were checked. */
	const expectCard = () => {
		const card = learnMore();
		expect(
			within(card).getByRole("heading", { level: 2, name: TITLE }),
		).toBeInTheDocument();
		expect(linksIn(card)).toEqual(LINKS);
		for (const link of within(card).getAllByRole("link")) {
			expect(link).toHaveAttribute("target", "_blank");
			expect(link).toHaveAttribute("rel", "noreferrer");
		}
		expect(within(card).getAllByRole("listitem")).toHaveLength(5);
		// Each link says it opens a new tab, to screen readers.
		expect(read(card)).toBe(
			[TITLE, ...LINKS.map(([text]) => text), CHECKED].join(" "),
		);
		// Says what each body offers, never what the person should do (ADR-0001).
		expect(read(card)).not.toMatch(TELLS_THE_PERSON);
		return card;
	};
	/** The results column: the DSR card's parent, whatever it holds. */
	const results = () => learnMore().parentElement as HTMLElement;
	const follows = (a: Element, b: Element) =>
		Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

	it.each([
		["a phone", false],
		["a laptop", true],
	])(
		"on %s: last in the results column, after DSR, NDI and (on a laptop) the CCRIS card",
		async (_, wide) => {
			if (wide) stubResizableWidth(true);
			savedSalary();
			savedLines(EXAMPLE);
			const { container } = await visit();
			const card = expectCard();
			const column = results();
			const dsr = screen.getByRole("region", {
				name: "Debt service ratio (DSR)",
			});
			const ndi = screen.getByRole("region", {
				name: "Net disposable income (NDI)",
			});
			if (wide) {
				// Two columns (#418): DSR, NDI and the card under the lists, followed only by the page's
				// foot; the hero alone on the right.
				expect(column).toBe(document.querySelector("[data-column='more']"));
				expect(column.lastElementChild).toBe(taxReliefLine());
				expect(taxReliefLine()?.previousElementSibling).toBe(card);
				expect(dsr.parentElement).toBe(column);
			} else {
				expect(column.lastElementChild).toBe(card);
				expect(dsr.parentElement).toBe(column);
			}
			expect(follows(dsr, ndi)).toBe(true);
			expect(follows(ndi, card)).toBe(true);
			// After the hero, the lists and Add, so on a phone it reads last.
			expect(follows(hero(), card)).toBe(true);
			expect(follows(list(PAYMENTS), card)).toBe(true);
			expect(follows(addButton(), card)).toBe(true);
			const ccris = screen.queryByRole("region", {
				name: "What lenders can see in CCRIS",
			});
			if (wide) {
				expect(ccris?.parentElement).toBe(column);
				expect(follows(ccris as HTMLElement, card)).toBe(true);
			} else {
				expect(ccris).toBeNull();
				expect(
					follows(
						document.getElementById("commitment-ccris-summary") as HTMLElement,
						card,
					),
				).toBe(true);
			}
			// Nothing of the main column's comes after it: only the page's foot, the line to Tax relief
			// (#333), in a row of its own on a phone, last under the lists from lg.
			const main = screen.getByRole("main");
			if (wide) expect(main.lastElementChild).toBe(column);
			else {
				expect(main.lastElementChild).toBe(taxReliefLine());
				expect(taxReliefLine()?.previousElementSibling).toBe(column);
			}
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it.each([
		["a phone", false],
		["a laptop", true],
	])(
		"on %s with no salary and no lines: still shown, after Add your salary to compare and the empty list",
		async (_, wide) => {
			if (wide) stubResizableWidth(true);
			const { container } = await visit();
			expect(
				screen.queryByRole("region", { name: "Debt service ratio (DSR)" }),
			).toBeNull();
			const card = expectCard();
			expect(
				follows(
					screen.getByRole("region", { name: "Add your salary to compare" }),
					card,
				),
			).toBe(true);
			expect(follows(addButton(), card)).toBe(true);
			expect(screen.getByRole("main").lastElementChild).toBe(results());
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it.each([
		["a phone", false],
		["a laptop", true],
	])(
		"on %s with lines and no salary: still shown, the same",
		async (_, wide) => {
			if (wide) stubResizableWidth(true);
			savedLines(EXAMPLE);
			await visit();
			expect(screen.queryByRole("region", { name: HERO })).toBeNull();
			expectCard();
			expect(follows(list(PAYMENTS), learnMore())).toBe(true);
		},
	);

	it.each([
		// RM 4,268.20 take-home throughout but for the last two (RM 1,489.10).
		["no lines", undefined, []],
		[
			"no loans: DSR asks for one, no NDI",
			undefined,
			[{ kind: "rent", amount: 90_000 }],
		],
		[
			"DSR below 60%, NDI outside the group BNM's analysis flags",
			undefined,
			EXAMPLE,
		],
		[
			"DSR above 60%, NDI over RM 1,000",
			undefined,
			[{ kind: "house", amount: 300_000 }],
		],
		[
			"DSR above 60% and NDI under RM 1,000: the pair BNM's analysis flags, commitments above take-home",
			{ salary: 170_000 },
			[
				{ kind: "house", amount: 150_000 },
				{ kind: "rent", amount: 50_000 },
			],
		],
		[
			"NDI under RM 1,000 with DSR below 60%: the neutral line",
			{ salary: 170_000 },
			[{ kind: "personal", amount: 60_000 }],
		],
	] as const)(
		"is the same card whatever the signals: %s",
		async (_, salary, lines) => {
			savedSalary(salary);
			savedLines([...lines]);
			await visit();
			expectCard();
			// Last but the page's foot, the line to Tax relief, which shows with lines (#333).
			const main = screen.getByRole("main");
			const foot = taxReliefLine();
			expect(foot !== null).toBe(lines.length > 0);
			expect(foot ? foot.previousElementSibling : main.lastElementChild).toBe(
				results(),
			);
			if (foot) expect(main.lastElementChild).toBe(foot);
		},
	);

	it("no link carries what the person entered or saved, nor unsaved values from a prefilled link", async () => {
		savedSalary({ salary: 612_345 });
		savedLines([
			{ kind: "car", amount: 70_671, name: "Myvi Kuning" },
			{
				kind: "card",
				amount: 312_399,
				statement: "2026-11",
			},
			{ kind: "rent", amount: 91_234, name: "Bilik Setapak" },
		]);
		arrive("#gross=9876&age=41&status=single", load());
		for (const wide of [false, true]) {
			vi.unstubAllGlobals();
			if (wide) stubResizableWidth(true);
			const { container, unmount } = await visit();
			const hrefs = within(learnMore())
				.getAllByRole("link")
				.map((link) => link.getAttribute("href") ?? "");
			expect(hrefs).toEqual(LINKS.map(([, href]) => href));
			for (const href of hrefs) {
				const url = new URL(href);
				expect(url.protocol).toBe("https:");
				expect(url.search).toBe("");
				expect(url.hash).toBe("");
				expect(href).not.toMatch(
					/Myvi|Kuning|Bilik|Setapak|6123|612345|707|3123|912|9876|41|single/i,
				);
			}
			// Every link out of Petawang on the page is as plain.
			for (const link of container.querySelectorAll("a[href^='http']"))
				expect(link.getAttribute("href")).not.toMatch(
					/Myvi|Kuning|Bilik|Setapak|612345|9876/i,
				);
			unmount();
		}
	});
});

describe("Commitments: the way to Tax relief (#333)", () => {
	const linkIn = (line: HTMLElement) => within(line).getByRole("link");

	it.each([
		["a phone", false],
		["a laptop", true],
	])(
		"on %s: one line at the page's foot, linking to /tax-relief",
		async (_, wide) => {
			if (wide) stubResizableWidth(true);
			savedSalary();
			savedLines([
				{ kind: "insurance", amount: 25_000 },
				{ kind: "otherPayment", amount: 60_000 },
				{ kind: "house", amount: 150_000 },
			]);
			const { container } = await visit();
			const line = taxReliefLine();
			expect(line).not.toBeNull();
			const foot = line as HTMLElement;
			// The page's last line: a row of its own on a phone; from `lg` (#418), the last thing under
			// the lists, after Where to learn more.
			if (wide) {
				const more = document.querySelector("[data-column='more']");
				expect(screen.getByRole("main").lastElementChild).toBe(more);
				expect(more?.lastElementChild).toBe(foot);
			} else expect(screen.getByRole("main").lastElementChild).toBe(foot);
			expect(linkIn(foot)).toHaveAccessibleName("Tax relief");
			expect(linkIn(foot)).toHaveAttribute("href", "/tax-relief");
			// One line, never one on each line: it's the only way to Tax relief in the page's main.
			expect(
				within(screen.getByRole("main"))
					.getAllByRole("link")
					.filter((a) => a.getAttribute("href") === "/tax-relief"),
			).toEqual([linkIn(foot)]);
			expect(norm(foot.textContent ?? "")).not.toMatch(TELLS_THE_PERSON);
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it("shows with Salary's zakat alone, and with a salary or without", async () => {
		savedSalary({ zakat: true });
		const first = await visit();
		expect(taxReliefLine()).not.toBeNull();
		first.unmount();
		clear();
		savedLines([{ kind: "rent", amount: 90_000 }]);
		await visit();
		expect(taxReliefLine()).not.toBeNull();
	});

	it("doesn't show with nothing listed: there are no lines for it to be about", async () => {
		savedSalary();
		await visit();
		expect(taxReliefLine()).toBeNull();
		expect(
			screen
				.queryAllByRole("link")
				.filter(
					(a) =>
						a.getAttribute("href") === "/tax-relief" &&
						screen.getByRole("main").contains(a),
				),
		).toEqual([]);
	});
});

describe("Commitments: two tabs, and lines this build can't read (#351)", () => {
	/** Another tab changed the saved record, and the browser says so. */
	const elsewhere = (key: string, value: unknown) =>
		act(() => {
			if (value === null) localStorage.removeItem(key);
			else localStorage.setItem(key, JSON.stringify(value));
			window.dispatchEvent(
				new StorageEvent("storage", { key, storageArea: localStorage }),
			);
		});
	const rent = (id: number, name: string) => ({
		id,
		kind: "rent",
		amount: 50_000,
		name,
		enteredIn: "2026-11",
	});
	const keptNames = () => stored()?.lines.map(({ id, name }) => [id, name]);
	const answer = (name: string) => screen.getByRole("radio", { name });

	it("shows what another tab added, and adding here keeps both", async () => {
		savedLines([{ name: "Here" }]);
		const user = userEvent.setup();
		await visit();
		await elsewhere(commitmentsStorageKey, {
			lines: [...(stored()?.lines ?? []), rent(2, "There")],
		});
		expect(rows(PAYMENTS)).toHaveLength(1);
		await add(user, "Rent", "700", "New");
		expect(keptNames()).toEqual([
			[1, "Here"],
			[2, "There"],
			[3, "New"],
		]);
		expect(rows(PAYMENTS)).toHaveLength(2);
	});

	it("reads the list again before a save, so one with no word from the other tab brings back nothing removed and loses nothing added", async () => {
		savedLines([{ name: "Removed" }]);
		const user = userEvent.setup();
		await visit();
		localStorage.setItem(
			commitmentsStorageKey,
			JSON.stringify({
				lines: [rent(2, "Added")],
				guarantor: "yes",
				lastId: 2,
			}),
		);
		await add(user, "Rent", "700", "New");
		expect(stored()).toMatchObject({ guarantor: "yes" });
		expect(keptNames()).toEqual([
			[2, "Added"],
			[3, "New"],
		]);
	});

	it("after Clear saved details elsewhere, the list empties, a half-typed line stays in its form, and saving it brings nothing back", async () => {
		savedLines([{ name: "Gone" }]);
		const user = userEvent.setup();
		await visit();
		await pick(user, "Rent");
		await user.type(within(sheet()).getAllByRole("textbox")[0], "7");
		await elsewhere(commitmentsStorageKey, null);
		expect(within(sheet()).getAllByRole("textbox")[0]).toHaveValue("7");
		expect(screen.queryByText("Gone")).toBeNull();
		await user.click(within(sheet()).getByRole("button", { name: /^Save/ }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(stored()?.lines).toMatchObject([{ id: 1, kind: "rent" }]);
	});

	it("closes a line's form when another tab removed the line, with focus on Add", async () => {
		savedLines([{ kind: "rent", name: "Room" }]);
		const user = userEvent.setup();
		await visit();
		await user.click(
			within(list(PAYMENTS)).getByRole("button", { name: /Room/ }),
		);
		expect(sheet()).toBeInTheDocument();
		await elsewhere(commitmentsStorageKey, { lines: [], lastId: 1 });
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(addButton()).toHaveFocus());
	});

	it("keeps the guarantor's answer given in another tab, and an answer here keeps its lines", async () => {
		savedLines([{ name: "Here" }]);
		const user = userEvent.setup();
		await visit();
		await elsewhere(commitmentsStorageKey, {
			lines: [...(stored()?.lines ?? []), rent(2, "There")],
			guarantor: "yes",
		});
		expect(answer("Yes")).toBeChecked();
		await user.click(answer("No"));
		expect(stored()).toMatchObject({ guarantor: "no" });
		expect(keptNames()).toEqual([
			[1, "Here"],
			[2, "There"],
		]);
	});

	it("keeps a line this build can't read through a save, and doesn't give its id again", async () => {
		const later = { ...rent(2, "Later"), kind: "a-later-kind", more: true };
		localStorage.setItem(
			commitmentsStorageKey,
			JSON.stringify({ lines: [rent(1, "Mine"), later] }),
		);
		const user = userEvent.setup();
		await visit();
		expect(rows(PAYMENTS)).toHaveLength(1);
		await add(user, "Rent", "700", "New");
		expect(stored()?.lines[1]).toEqual(later);
		expect(keptNames()).toEqual([
			[1, "Mine"],
			[2, "Later"],
			[3, "New"],
		]);
	});

	it("leaves a record a later version saved alone: adding is for this tab only, and the page says so", async () => {
		const newer = { version: 2, lines: [rent(1, "Mine")] };
		localStorage.setItem(commitmentsStorageKey, JSON.stringify(newer));
		const user = userEvent.setup();
		await visit();
		await add(user, "Rent", "700", "New");
		expect(rows(PAYMENTS)).toHaveLength(2);
		expect(stored()).toEqual(newer);
		expect(document.body).toHaveTextContent(
			"This browser isn't saving details, so your commitments last only while this tab is open.",
		);
	});
});
