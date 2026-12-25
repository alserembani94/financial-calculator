// The Salary screen's whole-sentence functions (#106): each sentence that holds a figure is one
// function in wording.ts, so another language can order its own. These check what they return
// and what the screen shows, word for word.

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { breakdown, DEFAULT_OPTIONS } from "#/breakdown";
import { renderInApp } from "#/design-system/test/render";
import { EPF_ROUNDING_GAP } from "./facts";
import { SalaryScreen } from "./SalaryScreen";
import { clear, salaryStorageKey } from "./storage";
import { BREAKDOWN, DETAILS } from "./wording";

const nbsp = / /g;
const plain = (s: string | null | undefined) => (s ?? "").replace(nbsp, " ");

describe("the breakdown's sentences", () => {
	it("puts the take-home's share before the gross salary", () => {
		expect(plain(BREAKDOWN.share(426820, 500000))).toBe("85.4% of RM 5,000.00");
	});

	it("names what goes into EPF, then each side's part, in that order", () => {
		expect(plain(BREAKDOWN.employer.intoEpf(120000, 55000, 65000))).toBe(
			"RM 1,200.00 a month goes into your EPF account: RM 550.00 from you and RM 650.00 from your employer.",
		);
	});

	it("gives the employer's total cost as one sentence", () => {
		expect(plain(BREAKDOWN.employer.totalCost(573450))).toBe(
			"Your employer's total cost: RM 5,734.50 a month.",
		);
	});

	it("names the rules' year", () => {
		expect(BREAKDOWN.working.rules(2025)).toBe(
			"2025's rules. Older payslips may have used earlier ones.",
		);
	});

	it("gives the most EPF can differ by above the Third Schedule's rows: RM 1.00", () => {
		expect(plain(BREAKDOWN.working.epfRounding(EPF_ROUNDING_GAP))).toBe(
			"EPF may differ from your payslip by up to RM 1.00.",
		);
	});

	it("writes the saved day out in the age note's title", () => {
		expect(DETAILS.savedOn("2026-06-05")).toBe(
			"You saved these details on 5 June 2026",
		);
	});
});

describe("the Salary screen shows each sentence whole", () => {
	afterEach(() => {
		clear();
		localStorage.clear();
	});

	it("above RM 20,000, with zakat shown", () => {
		const salary = 2500000;
		localStorage.setItem(
			salaryStorageKey,
			JSON.stringify({
				salary,
				age: 30,
				status: "single",
				children: 0,
				skbbk: true,
				zakat: true,
				wifeDeduction: false,
				savedOn: "2026-12-01",
			}),
		);
		renderInApp(<SalaryScreen />);
		const b = breakdown(
			{ salary, otherPay: [], age: 30, status: "single", children: 0 },
			{ ...DEFAULT_OPTIONS, zakat: true },
		);
		const region = screen.getByRole("region", { name: "Your breakdown" });
		const texts = [...region.querySelectorAll("p, li")].map((el) =>
			plain(el.textContent),
		);
		const rm = (sen: number) =>
			`RM ${(sen / 100).toLocaleString("en-MY", { minimumFractionDigits: 2 })}`;
		expect(texts).toContain(
			`${rm(b.intoEpf)} a month goes into your EPF account: ${rm(b.epf.employee)} from you and ${rm(b.epf.employer)} from your employer.`,
		);
		expect(texts).toContain(
			`Your employer's total cost: ${rm(b.employerCost)} a month.`,
		);
		expect(texts).toContain(
			`${DEFAULT_OPTIONS.year}'s rules. Older payslips may have used earlier ones.`,
		);
		expect(texts).toContain(
			"EPF may differ from your payslip by up to RM 1.00.",
		);
		expect(
			texts.some((t) =>
				t.startsWith(
					`${Math.round((b.takeHome / salary) * 1000) / 10}% of RM 25,000.00 · `,
				),
			),
		).toBe(true);
		expect(
			within(region).getByRole("heading", {
				name: "Zakat, for information",
			}),
		).toBeInTheDocument();
		expect(
			plain(screen.getByRole("navigation", { name: "Guides" }).textContent),
		).toBe(
			"GuidesDeductions: EPF, SOCSO, EIS, PCB and tax relief.Loans and credit: What is CCRIS? · How loan interest worksSavings and investments: Kinds of savings and investments · How to check a firm or scheme · Your EPF accounts",
		);
	});
	it("at RM 5,000, without the EPF rounding line", () => {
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
			}),
		);
		renderInApp(<SalaryScreen />);
		const region = screen.getByRole("region", { name: "Your breakdown" });
		expect(
			within(region).getByText(/Older payslips may have used earlier ones\./),
		).toBeInTheDocument();
		expect(
			within(region).queryByText(/EPF may differ from your payslip/),
		).toBeNull();
	});

	const save = (salary: number, age: number, zakat: boolean) =>
		localStorage.setItem(
			salaryStorageKey,
			JSON.stringify({
				salary,
				age,
				status: "single",
				children: 0,
				skbbk: true,
				zakat,
				wifeDeduction: false,
				savedOn: "2026-12-01",
			}),
		);

	it("names 2025's rules once the 2025 financial year is picked", async () => {
		save(500000, 30, false);
		renderInApp(<SalaryScreen />);
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("button", { name: /rules, change the year$/ }),
		);
		const group = screen.getByRole("radiogroup", { name: "Financial year" });
		await user.click(within(group).getByRole("radio", { name: /2025/ }));
		const region = screen.getByRole("region", { name: "Your breakdown" });
		expect(
			within(region).getByText(
				"2025's rules. Older payslips may have used earlier ones.",
			),
		).toBeInTheDocument();
		expect(within(region).queryByText(/^2026's rules\./)).toBeNull();
	});

	it("says when zakat is more than the income tax, title and body", () => {
		save(390000, 60, true);
		renderInApp(<SalaryScreen />);
		const region = screen.getByRole("region", { name: "Your breakdown" });
		expect(
			within(region).getByText("Your zakat is more than your income tax"),
		).toBeInTheDocument();
		expect(
			within(region).getByText("The part above your tax isn't refunded."),
		).toBeInTheDocument();
	});

	it("labels the bar's legend and the deduction rows from the wording", () => {
		save(500000, 30, false);
		renderInApp(<SalaryScreen />);
		const region = screen.getByRole("region", { name: "Your breakdown" });
		for (const name of Object.values(BREAKDOWN.bar)) {
			expect(within(region).getAllByText(name).length).toBeGreaterThan(0);
		}
		for (const name of Object.values(BREAKDOWN.rows)) {
			expect(within(region).getAllByText(name).length).toBeGreaterThan(0);
		}
	});
});
