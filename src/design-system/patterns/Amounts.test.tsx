import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { AmountRow } from "./AmountRow";
import { AmountTable } from "./AmountTable";
import { SourceNote } from "./SourceNote";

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

	it("marks totals with a quiet fill", () => {
		const { container } = renderInApp(
			<AmountRow title="Total deductions" amount={73180} emphasis="total" />,
		);
		expect((container.firstElementChild as HTMLElement).className).toContain(
			"bg-surface-neutral",
		);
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
			screen.getByRole("cell", { name: `RM${nbsp}650.00` }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("rowheader", { name: "Total" }),
		).toBeInTheDocument();
	});
});

describe("SourceNote", () => {
	it("names the publisher and the date checked, in the app's locale", () => {
		renderInApp(
			<SourceNote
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
		renderInApp(<SourceNote publisher="EPF" href="https://www.kwsp.gov.my" />);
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
				<SourceNote publisher="EPF" checkedOn="2026-11-06" />
			</main>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
