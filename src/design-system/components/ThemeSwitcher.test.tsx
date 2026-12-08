import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { DISPLAY } from "#/site/wording";
import { renderInApp } from "../test/render";
import { ThemeSwitcher, themeStorageKey } from "./ThemeSwitcher";

/** The site's words, as the header's display settings pass them. */
const words = {
	"aria-label": DISPLAY.appearance,
	deviceLabel: DISPLAY.themes.device,
	lightLabel: DISPLAY.themes.light,
	darkLabel: DISPLAY.themes.dark,
};

afterEach(() => {
	localStorage.clear();
	document.documentElement.removeAttribute("data-theme");
});

describe("ThemeSwitcher", () => {
	it("defaults to following the device, named Appearance from the site's words", () => {
		renderInApp(<ThemeSwitcher {...words} />);
		expect(
			screen.getByRole("radiogroup", { name: "Appearance" }),
		).toBeInTheDocument();
		expect(screen.getByRole("radio", { name: "Same as device" })).toBeChecked();
		expect(document.documentElement).not.toHaveAttribute("data-theme");
	});

	it("sets the theme on the page and remembers it in this browser", async () => {
		const user = userEvent.setup();
		renderInApp(<ThemeSwitcher {...words} />);

		await user.click(screen.getByText("Dark"));
		expect(document.documentElement).toHaveAttribute("data-theme", "dark");
		expect(localStorage.getItem(themeStorageKey)).toBe("dark");

		await user.click(screen.getByText("Same as device"));
		expect(document.documentElement).not.toHaveAttribute("data-theme");
		expect(localStorage.getItem(themeStorageKey)).toBeNull();
	});

	it("starts from the saved choice", () => {
		localStorage.setItem(themeStorageKey, "light");
		renderInApp(<ThemeSwitcher {...words} />);
		expect(screen.getByRole("radio", { name: "Light" })).toBeChecked();
	});

	it("takes its words as props", () => {
		renderInApp(
			<ThemeSwitcher
				aria-label="Tampilan"
				deviceLabel="Ikut peranti"
				lightLabel="Cerah"
				darkLabel="Gelap"
			/>,
		);
		expect(
			screen.getByRole("radiogroup", { name: "Tampilan" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("radio", { name: "Ikut peranti" }),
		).toBeInTheDocument();
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(<ThemeSwitcher {...words} />);
		expect(await axe(container)).toHaveNoViolations();
	});
});

/** The compact size, with the short words a drawer would pass. */
function Compact(props: { label?: string }) {
	return props.label ? (
		<ThemeSwitcher
			size="compact"
			label={props.label}
			deviceLabel="Device"
			lightLabel="Light"
			darkLabel="Dark"
		/>
	) : (
		<ThemeSwitcher
			size="compact"
			aria-label="Appearance"
			deviceLabel="Device"
			lightLabel="Light"
			darkLabel="Dark"
		/>
	);
}

describe("ThemeSwitcher compact", () => {
	it("is still a radio group, each option named by its short word alone", () => {
		renderInApp(<Compact />);
		const group = screen.getByRole("radiogroup", { name: "Appearance" });
		expect(
			within(group)
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent),
		).toEqual(["Device", "Light", "Dark"]);
		expect(screen.getByRole("radio", { name: "Device" })).toBeChecked();
	});

	it("moves the choice with the arrow keys and keeps it", async () => {
		const user = userEvent.setup();
		renderInApp(<Compact />);
		await user.tab();
		expect(screen.getByRole("radio", { name: "Device" })).toHaveFocus();
		await user.keyboard("{ArrowRight}");
		expect(screen.getByRole("radio", { name: "Light" })).toBeChecked();
		expect(document.documentElement).toHaveAttribute("data-theme", "light");
		await user.keyboard("{ArrowRight}");
		expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();
		expect(localStorage.getItem(themeStorageKey)).toBe("dark");
		await user.keyboard("{ArrowLeft}");
		expect(screen.getByRole("radio", { name: "Light" })).toBeChecked();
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
		renderInApp(<ThemeSwitcher {...words} />);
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
		// With large text it wraps inside its column rather than running past it.
		expect(row).toHaveClass("max-w-full", "flex-wrap");
	});

	it("when disabled, dims the chosen word too: sea-teal is only for what you can act on", () => {
		renderInApp(
			<ThemeSwitcher
				size="compact"
				aria-label="Appearance"
				isDisabled
				deviceLabel="Device"
				lightLabel="Light"
				darkLabel="Dark"
			/>,
		);
		const chosen = screen
			.getByRole("radio", { name: "Device" })
			.closest("label");
		expect(chosen).toHaveAttribute("data-disabled");
		expect(chosen).toHaveAttribute("data-selected");
		expect(chosen).toHaveClass(
			"data-disabled:data-selected:text-content-tertiary",
			"data-disabled:data-selected:bg-surface-neutral",
		);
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
