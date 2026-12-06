import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { TextField } from "./TextField";

describe("TextField", () => {
	it("labels the input and reads the description with it", () => {
		renderInApp(
			<TextField
				label="Employer name"
				description="As it appears on your payslip."
			/>,
		);
		const input = screen.getByRole("textbox", { name: "Employer name" });
		expect(input).toHaveAccessibleDescription("As it appears on your payslip.");
	});

	it("reports what's typed", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(<TextField label="Employer name" onChange={onChange} />);
		await user.type(screen.getByRole("textbox"), "Petronas");
		expect(onChange).toHaveBeenLastCalledWith("Petronas");
	});

	it("shows the error message, linked to the input, only while invalid", () => {
		const { rerender } = renderInApp(
			<TextField
				label="Employer name"
				errorMessage="Please enter your employer's name."
			/>,
		);
		expect(
			screen.queryByText("Please enter your employer's name."),
		).not.toBeInTheDocument();

		rerender(
			<TextField
				label="Employer name"
				isInvalid
				errorMessage="Please enter your employer's name."
			/>,
		);
		const input = screen.getByRole("textbox");
		expect(input).toHaveAttribute("aria-invalid", "true");
		expect(input).toHaveAccessibleDescription(
			"Please enter your employer's name.",
		);
	});

	it("can't be edited when disabled", async () => {
		const user = userEvent.setup();
		renderInApp(<TextField label="Employer name" isDisabled />);
		const input = screen.getByRole("textbox");
		await user.type(input, "x");
		expect(input).toBeDisabled();
		expect(input).toHaveValue("");
	});

	it("adds a caller's className to the wrapper", () => {
		const { container } = renderInApp(
			<TextField label="Employer name" className="max-w-sm" />,
		);
		const wrapper = container.firstElementChild as HTMLElement;
		expect(wrapper.className).toContain("max-w-sm");
		expect(wrapper.className).toContain("flex-col");
	});

	it("has no accessibility violations, valid or invalid", async () => {
		const { container } = renderInApp(
			<div>
				<TextField
					label="Employer name"
					description="As it appears on your payslip."
				/>
				<TextField
					label="Job title"
					isInvalid
					errorMessage="Please enter your job title."
				/>
				<TextField label="Branch" isDisabled />
			</div>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
