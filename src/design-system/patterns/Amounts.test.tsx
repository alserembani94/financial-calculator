import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { CONTROLS } from "#/site/wording";
import { renderInApp } from "../test/render";
import { AmountRow } from "./AmountRow";
import { AmountTable } from "./AmountTable";
import { SourceNote } from "./SourceNote";

/** A source line's words, as every page passes them. */
const sourceWords = {
	sourceLabel: CONTROLS.source,
	checkedLabel: CONTROLS.checked,
	newTabLabel: CONTROLS.newTab,
};

const nbsp = " ";

describe("AmountRow", () => {
	it("reads title, then amount, then basis", () => {
		const { container } = renderInApp(
			<AmountRow
				title="Employees Provident Fund (EPF)"
				basis="11% of RM 5,000.00"
				amount={55000}
			/>,
		);
		expect(container.textContent).toBe(
			`Employees Provident Fund (EPF)RM${nbsp}550.0011% of RM 5,000.00`,
		);
	});

	it("marks totals with a quiet fill, rounded at the bottom only", () => {
		const { container } = renderInApp(
			<AmountRow title="Total deductions" amount={73180} emphasis="total" />,
		);
		const root = container.firstElementChild as HTMLElement;
		expect(root.className).toContain("bg-surface-neutral");
		expect(root.className).toContain("rounded-b-control");
		expect(root.className).not.toMatch(/(^| )rounded-control/);
	});

	it("keeps the amount with a quiet RM, never split", () => {
		renderInApp(<AmountRow title="EPF" amount={55000} />);
		const rm = screen.getByText("RM");
		expect(rm.className).toContain("text-content-tertiary");
		expect(rm.parentElement?.className).toContain("whitespace-nowrap");
		expect(rm.parentElement?.textContent).toBe(`RM${nbsp}550.00`);
	});

	it("renders as a list item, so a list of rows is counted", () => {
		renderInApp(
			<ul aria-label="Deductions">
				<AmountRow as="li" title="EPF" amount={55000} />
				<AmountRow as="li" title="EIS" amount={1000} />
			</ul>,
		);
		const list = screen.getByRole("list", { name: "Deductions" });
		expect(within(list).getAllByRole("listitem")).toHaveLength(2);
		expect(screen.getAllByRole("listitem")[0]).toHaveAttribute(
			"data-slot",
			"amount-row",
		);
	});

	it("in a dl, pairs its title as the term with its amount, basis and hint (#236)", async () => {
		const { container } = renderInApp(
			<dl>
				<AmountRow
					as="dl"
					title="EPF"
					basis="11% of RM 5,000.00"
					hint={<span>What is EPF?</span>}
					amount={55000}
				/>
			</dl>,
		);
		const row = container.querySelector('[data-slot="amount-row"]');
		expect(row?.tagName).toBe("DIV");
		expect(screen.getByRole("term")).toHaveTextContent("EPF");
		expect(
			screen.getAllByRole("definition").map((dd) => dd.textContent),
		).toEqual([`RM${nbsp}550.00`, "11% of RM 5,000.00", "What is EPF?"]);
		expect(await axe(container)).toHaveNoViolations();
	});
});

describe("AmountTable", () => {
	it("names every amount by its row and column", () => {
		renderInApp(
			<AmountTable
				caption="What you and your employer pay each month"
				rowHeader="Scheme"
				columns={[
					{ id: "you", label: "You pay" },
					{ id: "employer", label: "Your employer pays" },
				]}
				rows={[
					{ id: "epf", label: "EPF", amounts: { you: 55000, employer: 65000 } },
				]}
				total={{
					id: "total",
					label: "Total",
					amounts: { you: 62180, employer: 74655 },
				}}
			/>,
		);
		expect(
			screen.getByRole("table", {
				name: "What you and your employer pay each month",
			}),
		).toBeInTheDocument();
		expect(screen.getByRole("rowheader", { name: "EPF" })).toBeInTheDocument();
		expect(
			screen.getByRole("columnheader", { name: "Your employer pays" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("cell", { name: /^RM\s650\.00$/ }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("rowheader", { name: "Total" }),
		).toBeInTheDocument();
	});

	it("has a stacked form for narrow containers, shown in place of the table", () => {
		const { container } = renderInApp(
			<AmountTable
				caption="What you and your employer pay each month"
				rowHeader="Scheme"
				columns={[
					{ id: "you", label: "You pay" },
					{ id: "employer", label: "Your employer pays" },
				]}
				rows={[
					{ id: "epf", label: "EPF", amounts: { you: 55000, employer: 65000 } },
				]}
			/>,
		);
		expect(container.firstElementChild?.className).toContain("@container");
		const table = screen.getByRole("table").parentElement as HTMLElement;
		const stack = screen.getByRole("list", {
			name: "What you and your employer pay each month",
		});
		// Only one shows at a time: the table from 24rem, the stack below it.
		expect(table.className).toMatch(/(^| )hidden( |$)/);
		expect(table.className).toContain("@sm:block");
		expect(stack.className).toContain("@sm:hidden");
		const [epf] = within(stack).getAllByRole("listitem");
		expect(epf).toHaveTextContent("EPF");
		expect(
			within(epf)
				.getAllByRole("term")
				.map((t) => t.textContent),
		).toEqual(["You pay", "Your employer pays"]);
		expect(within(epf).getAllByRole("definition")[1]).toHaveTextContent(
			/^RM\s650\.00$/,
		);
	});
});

describe("SourceNote", () => {
	it("names the publisher and the date checked, in the app's locale", () => {
		renderInApp(
			<SourceNote
				{...sourceWords}
				publisher="EPF"
				title="Basic Savings by age, 2026"
				checkedOn="2026-11-06"
			/>,
		);
		expect(
			screen.getByText(
				/Source: EPF, Basic Savings by age, 2026\. Checked 6 November 2026\./,
			),
		).toBeInTheDocument();
	});

	it("links to the source in a new tab when given one", () => {
		renderInApp(
			<SourceNote
				{...sourceWords}
				publisher="EPF"
				href="https://www.kwsp.gov.my"
			/>,
		);
		expect(
			screen.getByRole("link", { name: "EPF (opens in a new tab)" }),
		).toHaveAttribute("href", "https://www.kwsp.gov.my");
	});
});

describe("amount patterns", () => {
	it("have no accessibility violations", async () => {
		const { container } = renderInApp(
			<main>
				<AmountRow title="EPF" basis="11% of RM 5,000.00" amount={55000} />
				<AmountTable
					caption="What you and your employer pay"
					rowHeader="Scheme"
					columns={[{ id: "you", label: "You pay" }]}
					rows={[{ id: "epf", label: "EPF", amounts: { you: 55000 } }]}
				/>
				<SourceNote {...sourceWords} publisher="EPF" checkedOn="2026-11-06" />
			</main>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
