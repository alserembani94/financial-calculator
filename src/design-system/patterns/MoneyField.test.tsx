import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { MoneyField } from "./MoneyField";

const nbsp = " ";

describe("MoneyField", () => {
	it("hands typed ringgit to the app as whole sen", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(<MoneyField label="Monthly salary" onChange={onChange} />);
		const input = screen.getByRole("textbox", { name: "Monthly salary" });
		await user.type(input, "5000.10");
		await user.tab();
		expect(onChange).toHaveBeenLastCalledWith(500010);
		expect(input).toHaveValue(`RM${nbsp}5,000.10`);
	});

	it("shows a value given in sen", () => {
		renderInApp(<MoneyField label="Monthly salary" defaultValue={426820} />);
		expect(screen.getByRole("textbox")).toHaveValue(`RM${nbsp}4,268.20`);
	});

	it("reports an empty field as null", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(
			<MoneyField
				label="Monthly salary"
				defaultValue={500000}
				onChange={onChange}
			/>,
		);
		await user.clear(screen.getByRole("textbox"));
		await user.tab();
		expect(onChange).toHaveBeenLastCalledWith(null);
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<MoneyField
				label="Monthly salary"
				description="Before deductions, without allowances."
			/>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
