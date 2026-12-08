import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { DISPLAY } from "#/site/wording";
import { isMotionReduced, motionStorageKey } from "../lib/motion";
import { renderInApp } from "../test/render";
import { MotionSwitcher } from "./MotionSwitcher";

/** The site's words, as the header's display settings pass them. */
const words = {
	"aria-label": DISPLAY.motion,
	deviceLabel: DISPLAY.motions.device,
	reducedLabel: DISPLAY.motions.reduced,
	fullLabel: DISPLAY.motions.full,
};

afterEach(() => {
	localStorage.clear();
	document.documentElement.removeAttribute("data-motion");
});

describe("MotionSwitcher", () => {
	it("defaults to following the device, named Motion from the site's words", () => {
		renderInApp(<MotionSwitcher {...words} />);
		expect(
			screen.getByRole("radiogroup", { name: "Motion" }),
		).toBeInTheDocument();
		expect(screen.getByRole("radio", { name: "Same as device" })).toBeChecked();
		expect(document.documentElement).not.toHaveAttribute("data-motion");
	});

	it("sets less or full motion on the page, which JavaScript motion follows", async () => {
		const user = userEvent.setup();
		renderInApp(<MotionSwitcher {...words} />);

		await user.click(screen.getByText("Less motion"));
		expect(document.documentElement).toHaveAttribute("data-motion", "reduced");
		expect(localStorage.getItem(motionStorageKey)).toBe("reduced");
		expect(isMotionReduced()).toBe(true);

		await user.click(screen.getByText("Full motion"));
		expect(document.documentElement).toHaveAttribute("data-motion", "full");
		expect(isMotionReduced()).toBe(false);

		await user.click(screen.getByText("Same as device"));
		expect(document.documentElement).not.toHaveAttribute("data-motion");
		expect(localStorage.getItem(motionStorageKey)).toBeNull();
	});

	it("starts from the saved choice", () => {
		localStorage.setItem(motionStorageKey, "reduced");
		renderInApp(<MotionSwitcher {...words} />);
		expect(screen.getByRole("radio", { name: "Less motion" })).toBeChecked();
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(<MotionSwitcher {...words} />);
		expect(await axe(container)).toHaveNoViolations();
	});
});

/** The compact size, with the short words a drawer would pass. */
function Compact(props: { label?: string }) {
	return props.label ? (
		<MotionSwitcher
			size="compact"
			label={props.label}
			deviceLabel="Device"
			reducedLabel="Less"
			fullLabel="Full"
		/>
	) : (
		<MotionSwitcher
			size="compact"
			aria-label="Motion"
			deviceLabel="Device"
			reducedLabel="Less"
			fullLabel="Full"
		/>
	);
}

describe("MotionSwitcher compact", () => {
	it("is still a radio group, each option named by its short word alone", () => {
		renderInApp(<Compact />);
		const group = screen.getByRole("radiogroup", { name: "Motion" });
		expect(
			within(group)
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent),
		).toEqual(["Device", "Less", "Full"]);
		expect(screen.getByRole("radio", { name: "Device" })).toBeChecked();
	});

	it("moves the choice with the arrow keys and keeps it", async () => {
		const user = userEvent.setup();
		renderInApp(<Compact />);
		await user.tab();
		expect(screen.getByRole("radio", { name: "Device" })).toHaveFocus();
		await user.keyboard("{ArrowRight}");
		expect(screen.getByRole("radio", { name: "Less" })).toBeChecked();
		expect(document.documentElement).toHaveAttribute("data-motion", "reduced");
		await user.keyboard("{ArrowRight}");
		expect(screen.getByRole("radio", { name: "Full" })).toBeChecked();
		expect(localStorage.getItem(motionStorageKey)).toBe("full");
		await user.keyboard("{ArrowLeft}");
		expect(screen.getByRole("radio", { name: "Less" })).toBeChecked();
	});

	it("shows a hidden icon before each word; the default size shows none", () => {
		const { unmount } = renderInApp(<Compact />);
		for (const radio of screen.getAllByRole("radio")) {
			const option = radio.closest("label");
			// An option, not a list radio: no drawn circle, and a keyboard focus ring of its own.
			expect(option?.querySelector(".rounded-full")).toBeNull();
			expect(option).toHaveClass("data-focus-visible:outline-2");
			const icons = option?.querySelectorAll("svg") ?? [];
			expect(icons).toHaveLength(1);
			expect(icons[0]).toHaveAttribute("aria-hidden", "true");
		}
		unmount();
		renderInApp(<MotionSwitcher {...words} />);
		for (const radio of screen.getAllByRole("radio")) {
			expect(radio.closest("label")?.querySelector("svg")).toBeNull();
		}
	});

	it("sits in a small outlined row that never stacks or stretches", () => {
		renderInApp(<Compact />);
		const group = screen.getByRole("radiogroup");
		expect(group).not.toHaveClass("@container");
		expect(group).not.toHaveClass("w-full");
		expect(group).toHaveAttribute("aria-orientation", "horizontal");
		const row = screen
			.getAllByRole("radio")[0]
			?.closest("label")?.parentElement;
		expect(row).toHaveClass("inline-flex", "border");
		expect(row).not.toHaveClass("flex-col");
	});

	it("takes a visible label instead", () => {
		renderInApp(<Compact label="Paparan" />);
		expect(
			screen.getByRole("radiogroup", { name: "Paparan" }),
		).toBeInTheDocument();
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(<Compact />);
		expect(await axe(container)).toHaveNoViolations();
	});
});
