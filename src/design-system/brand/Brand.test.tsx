import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { ContourLines } from "./ContourLines";
import { Mark } from "./Mark";
import { Wordmark } from "./Wordmark";

describe("brand", () => {
	it("reads the wordmark as text and hides the decorative mark", () => {
		renderInApp(<Wordmark />);
		expect(screen.getByText("petawang")).toBeInTheDocument();
		expect(screen.queryByRole("img")).not.toBeInTheDocument();
	});

	it("is a link named by the word when given an address, and plain text without one", () => {
		const { unmount } = renderInApp(<Wordmark href="/" />);
		expect(
			screen.getByRole("link", { name: "petawang" }).getAttribute("href"),
		).toBe("/");
		unmount();
		renderInApp(<Wordmark />);
		expect(screen.queryByRole("link")).not.toBeInTheDocument();
	});

	it("names a standalone mark when given a label", () => {
		renderInApp(<Mark label="Petawang" />);
		expect(screen.getByRole("img", { name: "Petawang" })).toBeInTheDocument();
	});

	it("draws the requested number of contour rings, hidden from screen readers", () => {
		const { container } = renderInApp(<ContourLines rings={5} />);
		const svg = container.querySelector("svg");
		expect(svg).toHaveAttribute("aria-hidden", "true");
		expect(svg?.querySelectorAll("path")).toHaveLength(5);
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<header>
				<Wordmark size="large" />
				<Wordmark href="/" />
				<Mark size="small" label="Petawang" />
				<ContourLines />
			</header>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
