import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { CONTROLS } from "#/site/wording";
import { Button } from "./Button";

describe("Button", () => {
	it("runs its action on click, Enter and Space", async () => {
		const user = userEvent.setup();
		const onPress = vi.fn();
		render(<Button onPress={onPress}>See your breakdown</Button>);

		const button = screen.getByRole("button", { name: "See your breakdown" });
		await user.click(button);
		expect(button).toHaveFocus();
		await user.keyboard("{Enter}");
		await user.keyboard(" ");

		expect(onPress).toHaveBeenCalledTimes(3);
	});

	it("shows the focus ring for keyboard focus only", async () => {
		const user = userEvent.setup();
		render(<Button>See your breakdown</Button>);
		const button = screen.getByRole("button");

		await user.click(button);
		expect(button).not.toHaveAttribute("data-focus-visible");

		await user.tab();
		await user.tab({ shift: true });
		expect(button).toHaveAttribute("data-focus-visible");
	});

	it("ignores presses when disabled", async () => {
		const user = userEvent.setup();
		const onPress = vi.fn();
		render(
			<Button isDisabled onPress={onPress}>
				See your breakdown
			</Button>,
		);

		const button = screen.getByRole("button");
		await user.click(button);

		expect(onPress).not.toHaveBeenCalled();
		expect(button).toBeDisabled();
		expect(button).toHaveAttribute("data-disabled");
	});

	it("while pending, ignores presses, stays focusable and announces its pending label", async () => {
		const user = userEvent.setup();
		const onPress = vi.fn();
		render(
			<Button isPending onPress={onPress} pendingLabel="Calculating">
				See your breakdown
			</Button>,
		);

		const button = screen.getByRole("button", { name: "See your breakdown" });
		await user.tab();
		expect(button).toHaveFocus();

		await user.keyboard("{Enter}");
		await user.click(button);

		expect(onPress).not.toHaveBeenCalled();
		expect(button).toHaveAttribute("data-pending");
		expect(
			screen.getByRole("progressbar", { name: "Calculating" }),
		).toBeInTheDocument();
	});

	it("defaults to the primary variant", () => {
		render(<Button>See your breakdown</Button>);
		expect(screen.getByRole("button").className).toContain(
			"bg-interactive-primary",
		);
	});

	it("styles the secondary and tertiary variants", () => {
		render(
			<>
				<Button variant="secondary">Change your details</Button>
				<Button variant="tertiary">Show as table</Button>
			</>,
		);
		expect(
			screen.getByRole("button", { name: "Change your details" }).className,
		).toContain("border-interactive-secondary");
		expect(
			screen.getByRole("button", { name: "Show as table" }).className,
		).toContain("underline");
	});

	it("adds a caller's className, letting it win where classes conflict", () => {
		render(<Button className="w-full rounded-card">See your breakdown</Button>);
		const { className } = screen.getByRole("button");

		expect(className).toContain("w-full");
		expect(className).toContain("rounded-card");
		expect(className).not.toContain("rounded-control");
		expect(className).toContain("bg-interactive-primary");
	});

	it("has no accessibility violations in any variant or state", async () => {
		const { container } = render(
			<div>
				<Button>Primary</Button>
				<Button variant="secondary">Secondary</Button>
				<Button variant="tertiary">Tertiary</Button>
				<Button isDisabled>Disabled</Button>
				<Button isPending pendingLabel={CONTROLS.pending}>
					Pending
				</Button>
			</div>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
