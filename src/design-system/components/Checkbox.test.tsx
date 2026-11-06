import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
	it("toggles from its label and reads its description", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(
			<Checkbox onChange={onChange} description="Information only.">
				Show zakat on income
			</Checkbox>,
		);
		const box = screen.getByRole("checkbox", { name: "Show zakat on income" });
		expect(box).toHaveAccessibleDescription("Information only.");

		await user.click(screen.getByText("Show zakat on income"));
		expect(box).toBeChecked();
		expect(onChange).toHaveBeenLastCalledWith(true);
	});

	it("toggles with Space", async () => {
		const user = userEvent.setup();
		renderInApp(<Checkbox>Show zakat on income</Checkbox>);
		await user.tab();
		await user.keyboard(" ");
		expect(screen.getByRole("checkbox")).toBeChecked();
	});

	it("reports an indeterminate state", () => {
		renderInApp(<Checkbox isIndeterminate>Select all</Checkbox>);
		expect(screen.getByRole("checkbox")).toBePartiallyChecked();
	});

	it("can't be changed when disabled", async () => {
		const user = userEvent.setup();
		renderInApp(<Checkbox isDisabled>Show zakat on income</Checkbox>);
		await user.click(screen.getByText("Show zakat on income"));
		expect(screen.getByRole("checkbox")).not.toBeChecked();
		expect(screen.getByRole("checkbox")).toBeDisabled();
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<div>
				<Checkbox description="Information only.">
					Show zakat on income
				</Checkbox>
				<Checkbox defaultSelected>Include LINDUNG 24 Jam</Checkbox>
				<Checkbox isDisabled>Disabled</Checkbox>
			</div>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
