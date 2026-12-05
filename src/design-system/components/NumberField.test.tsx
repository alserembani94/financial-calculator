import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { NumberField } from "./NumberField";

const nbsp = " ";

describe("NumberField", () => {
	it("formats ringgit when the field is left, not while typing", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(
			<NumberField
				label="Monthly salary"
				formatOptions={{ style: "currency", currency: "MYR" }}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox", { name: "Monthly salary" });

		await user.type(input, "5000");
		expect(input).toHaveValue("5000");

		await user.tab();
		expect(input).toHaveValue(`RM${nbsp}5,000.00`);
		expect(onChange).toHaveBeenLastCalledWith(5000);
	});

	it("opens a number keypad on phones", () => {
		renderInApp(<NumberField label="Age" />);
		expect(screen.getByRole("textbox")).toHaveAttribute("inputmode");
	});

	it("steps by one with the stepper and stops at its limits", async () => {
		const user = userEvent.setup();
		renderInApp(
			<NumberField
				label="Children under 18"
				showStepper
				defaultValue={0}
				minValue={0}
				maxValue={2}
			/>,
		);
		const increase = screen.getByRole("button", { name: /increase/i });
		const decrease = screen.getByRole("button", { name: /decrease/i });

		expect(decrease).toBeDisabled();
		await user.click(increase);
		await user.click(increase);
		expect(screen.getByRole("textbox")).toHaveValue("2");
		expect(increase).toBeDisabled();
	});

	it("has no stepper by default", () => {
		renderInApp(<NumberField label="Age" />);
		expect(screen.queryByRole("button")).not.toBeInTheDocument();
	});

	it("shows the error message while invalid", () => {
		renderInApp(
			<NumberField
				label="Age"
				isInvalid
				errorMessage="Please enter an age between 16 and 100."
			/>,
		);
		expect(screen.getByRole("textbox")).toHaveAccessibleDescription(
			"Please enter an age between 16 and 100.",
		);
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<div>
				<NumberField label="Age" description="Your age on 1 January." />
				<NumberField
					label="Children under 18"
					showStepper
					defaultValue={1}
					minValue={0}
				/>
				<NumberField
					label="Monthly salary"
					isInvalid
					errorMessage="Please enter a salary of RM 1 or more."
				/>
			</div>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
