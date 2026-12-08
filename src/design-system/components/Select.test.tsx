import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { CONTROLS } from "#/site/wording";
import { renderInApp } from "../test/render";
import { Select, SelectItem } from "./Select";

function MaritalStatus(props: {
	onSelectionChange?: (key: unknown) => void;
	isInvalid?: boolean;
}) {
	return (
		<Select
			label="Marital status"
			placeholder={CONTROLS.choose}
			errorMessage="Please choose your marital status."
			{...props}
		>
			<SelectItem id="single">Single</SelectItem>
			<SelectItem id="married-spouse-not-working">
				Married, spouse not working
			</SelectItem>
			<SelectItem id="married-spouse-working">
				Married, spouse working
			</SelectItem>
		</Select>
	);
}

describe("Select", () => {
	it("shows a placeholder until something is chosen", () => {
		renderInApp(<MaritalStatus />);
		expect(
			screen.getByRole("button", { name: /marital status/i }),
		).toHaveTextContent("Choose one");
	});

	it("opens a list and reports the chosen option", async () => {
		const user = userEvent.setup();
		const onSelectionChange = vi.fn();
		renderInApp(<MaritalStatus onSelectionChange={onSelectionChange} />);

		await user.click(screen.getByRole("button", { name: /marital status/i }));
		await user.click(
			screen.getByRole("option", { name: "Married, spouse working" }),
		);

		expect(onSelectionChange).toHaveBeenCalledWith("married-spouse-working");
		expect(
			screen.getByRole("button", { name: /marital status/i }),
		).toHaveTextContent("Married, spouse working");
	});

	it("can be chosen with the keyboard by typing an option's name", async () => {
		// Arrow keys inside the open list are React Aria's own behaviour; happy-dom
		// doesn't move focus into the popover, so this checks type-ahead instead.
		const user = userEvent.setup();
		const onSelectionChange = vi.fn();
		renderInApp(<MaritalStatus onSelectionChange={onSelectionChange} />);

		await user.tab();
		await user.keyboard("Married, spouse w");

		expect(onSelectionChange).toHaveBeenLastCalledWith(
			"married-spouse-working",
		);
	});

	it("shows the error message while invalid", () => {
		renderInApp(<MaritalStatus isInvalid />);
		expect(
			screen.getByText("Please choose your marital status."),
		).toBeInTheDocument();
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(<MaritalStatus />);
		expect(await axe(container)).toHaveNoViolations();
	});
});
