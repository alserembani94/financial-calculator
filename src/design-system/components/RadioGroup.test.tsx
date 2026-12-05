import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { Radio, RadioGroup } from "./RadioGroup";

function Year(props: {
	variant?: "default" | "segmented";
	onChange?: (v: string) => void;
	isInvalid?: boolean;
}) {
	return (
		<RadioGroup
			label="Financial year"
			defaultValue="2026"
			errorMessage="Please choose a year."
			{...props}
		>
			<Radio value="2025">2025</Radio>
			<Radio value="2026">2026</Radio>
		</RadioGroup>
	);
}

describe("RadioGroup", () => {
	it("is a labelled group with the default option selected", () => {
		renderInApp(<Year />);
		expect(
			screen.getByRole("radiogroup", { name: "Financial year" }),
		).toBeInTheDocument();
		expect(screen.getByRole("radio", { name: "2026" })).toBeChecked();
	});

	it("changes on click and with arrow keys", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(<Year onChange={onChange} />);

		await user.click(screen.getByText("2025"));
		expect(onChange).toHaveBeenLastCalledWith("2025");

		await user.keyboard("{ArrowDown}");
		expect(onChange).toHaveBeenLastCalledWith("2026");
	});

	it("lays the segmented variant out in a row", () => {
		renderInApp(<Year variant="segmented" />);
		expect(screen.getByRole("radiogroup")).toHaveAttribute(
			"aria-orientation",
			"horizontal",
		);
		expect(screen.getByText("2026").closest("label")?.className).toContain(
			"rounded-chip",
		);
	});

	it("shows the error message while invalid", () => {
		renderInApp(<Year isInvalid />);
		expect(screen.getByText("Please choose a year.")).toBeInTheDocument();
	});

	it("has no accessibility violations in either variant", async () => {
		const { container } = renderInApp(
			<div>
				<Year />
				<Year variant="segmented" />
			</div>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
