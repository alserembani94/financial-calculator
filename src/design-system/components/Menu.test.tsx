import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ArrowLeft, EyeOff } from "lucide-react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { Menu, MenuItem, MenuSection, MenuSeparator } from "./Menu";

function Options({
	onEarlier = () => {},
	onHide = () => {},
	onSize = () => {},
}: {
	onEarlier?: () => void;
	onHide?: () => void;
	onSize?: (key: unknown) => void;
}) {
	const [size, setSize] = useState("1x1");
	return (
		<Menu label="Options for Net worth" data={{ "data-testid": "trigger" }}>
			<MenuSection>
				<MenuItem id="earlier" icon={<ArrowLeft />} onAction={onEarlier}>
					Move earlier
				</MenuItem>
				<MenuItem id="later" isDisabled>
					Move later
				</MenuItem>
			</MenuSection>
			<MenuSeparator />
			<MenuSection
				title="Size"
				selectedKey={size}
				onSelect={(key) => {
					onSize(key);
					setSize(String(key));
				}}
			>
				<MenuItem id="1x1">Small</MenuItem>
				<MenuItem id="2x1">Wide</MenuItem>
			</MenuSection>
			<MenuSeparator />
			<MenuSection>
				<MenuItem id="hide" icon={<EyeOff />} onAction={onHide}>
					Hide
				</MenuItem>
			</MenuSection>
		</Menu>
	);
}

describe("Menu", () => {
	it("is an icon button named by its label, at least 44px, that opens a menu", async () => {
		const user = userEvent.setup();
		renderInApp(<Options />);
		const trigger = screen.getByRole("button", {
			name: "Options for Net worth",
		});
		expect(trigger).toHaveAttribute("aria-haspopup", "true");
		expect(trigger).toHaveClass("size-11");
		expect(trigger).toHaveAttribute("data-testid", "trigger");
		await user.click(trigger);
		expect(screen.getByRole("menu")).toBeInTheDocument();
	});

	it("runs an item's action and closes, focus back on the button", async () => {
		const user = userEvent.setup();
		const onEarlier = vi.fn();
		renderInApp(<Options onEarlier={onEarlier} />);
		const trigger = screen.getByRole("button", {
			name: "Options for Net worth",
		});
		await user.click(trigger);
		await user.click(screen.getByRole("menuitem", { name: "Move earlier" }));
		expect(onEarlier).toHaveBeenCalledOnce();
		expect(screen.queryByRole("menu")).toBeNull();
		expect(trigger).toHaveFocus();
	});

	it("a disabled item can't be chosen", async () => {
		const user = userEvent.setup();
		renderInApp(<Options />);
		await user.click(screen.getByRole("button", { name: /options/i }));
		expect(
			screen.getByRole("menuitem", { name: "Move later" }),
		).toHaveAttribute("aria-disabled", "true");
	});

	it("a selectable section is a named group; the chosen item is checked, with a tick", async () => {
		const user = userEvent.setup();
		const onSize = vi.fn();
		renderInApp(<Options onSize={onSize} />);
		await user.click(screen.getByRole("button", { name: /options/i }));
		const group = screen.getByRole("group", { name: "Size" });
		const small = within(group).getByRole("menuitemradio", { name: "Small" });
		const wide = within(group).getByRole("menuitemradio", { name: "Wide" });
		expect(small).toHaveAttribute("aria-checked", "true");
		expect(wide).toHaveAttribute("aria-checked", "false");
		expect(small.querySelector("svg.lucide-check")).not.toBeNull();
		expect(wide.querySelector("svg.lucide-check")).toBeNull();
		await user.click(wide);
		expect(onSize).toHaveBeenCalledWith("2x1");
		await user.click(screen.getByRole("button", { name: /options/i }));
		expect(screen.getByRole("menuitemradio", { name: "Wide" })).toHaveAttribute(
			"aria-checked",
			"true",
		);
	});

	it("choosing the chosen size again changes nothing", async () => {
		const user = userEvent.setup();
		const onSize = vi.fn();
		renderInApp(<Options onSize={onSize} />);
		await user.click(screen.getByRole("button", { name: /options/i }));
		await user.click(screen.getByRole("menuitemradio", { name: "Small" }));
		expect(onSize).not.toHaveBeenCalled();
	});

	it("opens with Enter and closes with Escape, focus back on the button", async () => {
		const user = userEvent.setup();
		renderInApp(<Options />);
		await user.tab();
		await user.keyboard("{Enter}");
		expect(screen.getByRole("menu")).toBeInTheDocument();
		await user.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
		expect(screen.getByRole("button", { name: /options/i })).toHaveFocus();
	});

	it("has no axe violations, open", async () => {
		const user = userEvent.setup();
		const { container } = renderInApp(<Options />);
		await user.click(screen.getByRole("button", { name: /options/i }));
		expect(await axe(document.body)).toHaveNoViolations();
		expect(container).toBeTruthy();
	});
});
