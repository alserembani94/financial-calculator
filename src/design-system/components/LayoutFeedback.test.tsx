import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Info } from "lucide-react";
import { RouterProvider } from "react-aria-components";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { CONTROLS } from "#/site/wording";
import { renderInApp } from "../test/render";
import { Card } from "./Card";
import { Disclosure } from "./Disclosure";
import { Icon } from "./Icon";
import { InlineAlert } from "./InlineAlert";
import { Link } from "./Link";
import { VisuallyHidden } from "./VisuallyHidden";

describe("Card", () => {
	it("renders its content and adds a caller's className", () => {
		const { container } = renderInApp(
			<Card className="max-w-md">Your details</Card>,
		);
		const card = container.firstElementChild as HTMLElement;
		expect(card).toHaveTextContent("Your details");
		expect(card.className).toContain("max-w-md");
		expect(card.className).toContain("rounded-card");
	});
});

describe("Disclosure", () => {
	it("is a heading with a button that shows and hides the content", async () => {
		const user = userEvent.setup();
		renderInApp(
			<Disclosure title="Assumptions used">
				Dividends of 5.5% a year.
			</Disclosure>,
		);
		const trigger = screen.getByRole("button", { name: "Assumptions used" });

		expect(
			screen.getByRole("heading", { level: 3, name: "Assumptions used" }),
		).toBeInTheDocument();
		expect(trigger).toHaveAttribute("aria-expanded", "false");

		await user.click(trigger);
		expect(trigger).toHaveAttribute("aria-expanded", "true");
		expect(screen.getByText("Dividends of 5.5% a year.")).toBeVisible();
	});

	it("opens with the keyboard", async () => {
		const user = userEvent.setup();
		renderInApp(
			<Disclosure title="Assumptions used">
				Dividends of 5.5% a year.
			</Disclosure>,
		);
		await user.tab();
		await user.keyboard("{Enter}");
		expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "true");
	});
});

describe("InlineAlert", () => {
	it("announces errors straight away and successes politely", () => {
		renderInApp(
			<>
				<InlineAlert tone="negative" title="Please check your salary" />
				<InlineAlert tone="positive" title="Saved on this device" />
			</>,
		);
		expect(screen.getByRole("alert")).toHaveTextContent(
			"Please check your salary",
		);
		expect(screen.getByRole("status")).toHaveTextContent(
			"Saved on this device",
		);
	});

	it("doesn't interrupt for neutral information", () => {
		renderInApp(<InlineAlert title="Proposed in Budget 2027, not yet law" />);
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
		expect(
			screen.getByText("Proposed in Budget 2027, not yet law"),
		).toBeInTheDocument();
	});
});

describe("Icon", () => {
	it("is hidden from screen readers unless labelled", () => {
		renderInApp(
			<>
				<Icon icon={Info} />
				<Icon icon={Info} label="More information" />
			</>,
		);
		expect(screen.getAllByRole("img", { hidden: false })).toHaveLength(1);
		expect(
			screen.getByRole("img", { name: "More information" }),
		).toBeInTheDocument();
	});
});

describe("VisuallyHidden", () => {
	it("keeps text in the accessible name", () => {
		renderInApp(
			<button type="button">
				Change<VisuallyHidden> EPF rate</VisuallyHidden>
			</button>,
		);
		expect(
			screen.getByRole("button", { name: "Change EPF rate" }),
		).toBeInTheDocument();
	});
});

describe("Link", () => {
	it("navigates through the app router without a page load", async () => {
		const user = userEvent.setup();
		const navigate = vi.fn();
		renderInApp(
			<RouterProvider navigate={navigate}>
				<Link href="/map">See your map</Link>
			</RouterProvider>,
		);
		await user.click(screen.getByRole("link", { name: "See your map" }));
		expect(navigate).toHaveBeenCalledWith("/map", undefined);
	});

	it("tells screen readers when it opens a new tab", () => {
		renderInApp(
			<Link
				href="https://www.kwsp.gov.my"
				target="_blank"
				newTabLabel={CONTROLS.newTab}
			>
				EPF's Basic Savings table
			</Link>,
		);
		const link = screen.getByRole("link", {
			name: "EPF's Basic Savings table (opens in a new tab)",
		});
		expect(link).toHaveAttribute("rel", "noreferrer");
	});
});

describe("layout and feedback components", () => {
	it("have no accessibility violations", async () => {
		const { container } = renderInApp(
			<main>
				<Card>
					<h2>Your details</h2>
				</Card>
				<Disclosure title="Assumptions used" defaultExpanded>
					Dividends of 5.5% a year.
				</Disclosure>
				<InlineAlert
					tone="warning"
					title="SOCSO and EIS stop rising at RM 6,000"
				>
					Above that wage, both stay the same.
				</InlineAlert>
				<p>
					<Icon icon={Info} /> Read with the field.
				</p>
				<Link href="/map">See your map</Link>
			</main>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
