// Commitments' results: what's left of take-home (#219), DSR and NDI (#220), and Salary's zakat
// counted once (#190, #221).

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, read, text } from "#/design-system/test/text";
import { arrive, readUnsaved } from "#/prefill/unsaved";
import { load } from "#/salary/storage";
import type { Line } from ".";
import {
	add,
	addButton,
	EXAMPLE,
	figureOf,
	freshCommitments,
	HERO,
	hero,
	LOANS,
	list,
	PAYMENTS,
	pick,
	rows,
	savedLines,
	savedSalary,
	sheet,
	stored,
	total,
	visit,
} from "./test/commitments-screen";

freshCommitments();

vi.mock("#/devtools", () => ({ default: () => null }));

/** The bar, found by its whole text alternative, read with plain spaces. */
const bar = (alternative: string) =>
	within(hero()).getByRole("img", {
		name: (name) => norm(name) === alternative,
	});

// #639. "Now" is 10 December 2026.
describe("Commitments: what's due this month", () => {
	const DOOR: Partial<Line> = {
		kind: "otherPayment",
		purpose: "property",
		name: "Cukai pintu",
		amount: 30_000,
		often: "halfYearly",
		nextDue: "2026-12",
	};
	const dueNow = () => {
		const line = document.querySelector('[data-note="due-now"]');
		return line && norm(line.textContent ?? "");
	};

	it.each([
		["by its name", DOOR, "Cukai pintu"],
		["by what it's for", { ...DOOR, name: "" }, "Property charges"],
		[
			"by its kind, when that says nothing",
			{ ...DOOR, name: "", purpose: "other" },
			"Other regular payment",
		],
	] as const)("names the one payment %s", async (_, line, name) => {
		savedSalary();
		savedLines([line, { kind: "rent", amount: 90_000 }]);
		await visit();
		expect(dueNow()).toBe(
			`Due this month: ${name}, RM 300.00. Counted above as RM 50.00 a month.`,
		);
		// The figure is the same as in any other month: RM 4,268.20 less RM 950.00.
		expect(figureOf("left-after")).toHaveAttribute("data-sen", "331820");
	});

	it("adds up several, each share as it's counted, and leaves out one due another month", async () => {
		savedSalary();
		savedLines([
			DOOR,
			{
				kind: "insurance",
				amount: 10_000,
				often: "quarterly",
				nextDue: "2026-09",
			},
			{
				kind: "insurance",
				amount: 120_000,
				often: "yearly",
				nextDue: "2027-01",
			},
		]);
		await visit();
		expect(dueNow()).toBe(
			"Due this month: 2 payments, RM 400.00 in all. Counted above as RM 83.33 a month.",
		);
	});

	it("says nothing when none is due this month", async () => {
		savedSalary();
		savedLines([{ ...DOOR, nextDue: "2027-02" }]);
		await visit();
		expect(hero()).toBeInTheDocument();
		expect(dueNow()).toBeNull();
	});

	it("with no salary there's no line, and the row still says so", async () => {
		savedLines([DOOR]);
		await visit();
		expect(dueNow()).toBeNull();
		expect(rows(PAYMENTS)[0]).toContain("Due this month");
	});
});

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
		expect(within(hero()).getAllByRole("listitem").map(text)).toEqual([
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
		expect(within(hero()).getAllByRole("listitem").map(text)).toEqual([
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
		expect(within(hero()).getAllByRole("listitem").map(text)).toEqual([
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
		'Source: BNM, Financial Stability Review, first half 2024, box "Looking Beyond DSR" (opens in a new tab). Checked 10 December 2026. Source: PIDM, "What is debt service ratio?" (opens in a new tab). Checked 10 December 2026.';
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
		// The folded working is in the page, though not read until it opens.
		for (const words of [
			"27.06% of your take-home goes to loans and credit.",
			"Below BNM's 60% high-DSR line",
			"PIDM, Malaysia's deposit insurer, calls a DSR of 30% to 40% \"advisable\". It isn't a lending limit: lenders set their own.",
			"Lenders usually work this out from the loans in your CCRIS report.",
			`Loans and credit a month (RM 1,154.83) divided by take-home (RM 4,268.20). ${DSR_WORKING}`,
			SOURCES,
		])
			expect(text(dsr)).toContain(words);
		// The working is folded, and named by its measure: both cards have one (#523).
		expect(
			within(dsr).getByRole("button", {
				name: `How this is worked out: ${DSR}`,
				expanded: false,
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
		expect(text(ndi)).toContain(
			[
				"RM 3,113.37 a month left after loans and credit.",
				"Outside the group BNM's analysis flags",
				"How this is worked out",
				"Take-home (RM 4,268.20) minus loans and credit a month (RM 1,154.83). It's Bank Negara Malaysia's measure, so other monthly payments such as rent aren't taken off. That's what \"Left after commitments\" does.",
				"BNM also notes that RM 1,000 is well below what EPF's Belanjawanku (2023) guides a single person in a major city to spend: RM 1,840 to RM 2,440 a month. Those amounts are for one person, not a household. Belanjawanku has figures for other households too.",
				"Lenders set their own minimum NDI. That's their practice, not a benchmark.",
				"Source: BNM, Financial Stability Review, first half 2024 (opens in a new tab). Checked 10 December 2026.",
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

	it("with a salary of RM0: the amounts and what's over, no shares, and why there's no DSR or NDI", async () => {
		savedSalary({ salary: 0 });
		savedLines([{ kind: "car", amount: 50_000 }]);
		const { container } = await visit();
		expect(read(hero())).toContain(
			"Your commitments are RM 500.00 a month more than your take-home.",
		);
		expect(read(hero())).toContain("DSR and NDI need a take-home above RM0.");
		expect(read(hero())).not.toContain("%");
		expect(screen.queryByRole("heading", { name: DSR })).toBeNull();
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
