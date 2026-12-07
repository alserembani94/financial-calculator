import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useHeadingFocus } from "./useHeadingFocus";

function Page({
	page,
	heading,
}: {
	page: string | undefined;
	heading: string;
}) {
	useHeadingFocus(page);
	return (
		<>
			<a href="/x">A link before the heading</a>
			<h1>{heading}</h1>
		</>
	);
}

const h1 = () => document.querySelector("h1") as HTMLElement;

describe("useHeadingFocus (#44)", () => {
	it("leaves focus alone on the first load", () => {
		render(<Page page="/salary" heading="Salary breakdown" />);
		expect(document.activeElement).toBe(document.body);
		expect(h1().hasAttribute("tabindex")).toBe(false);
	});

	it("moves focus to the new page's h1 after a navigation, out of the tab order", () => {
		const { rerender } = render(
			<Page page="/salary" heading="Salary breakdown" />,
		);
		rerender(<Page page="/epf" heading="EPF" />);
		expect(document.activeElement).toBe(h1());
		expect(h1().textContent).toBe("EPF");
		expect(h1().getAttribute("tabindex")).toBe("-1");
	});

	it("waits while a navigation is pending, and does nothing when the page stays the same", () => {
		const { rerender } = render(
			<Page page="/salary" heading="Salary breakdown" />,
		);
		rerender(<Page page={undefined} heading="Salary breakdown" />);
		rerender(<Page page="/salary" heading="Salary breakdown" />);
		expect(document.activeElement).toBe(document.body);
		rerender(<Page page={undefined} heading="Salary breakdown" />);
		rerender(<Page page="/about" heading="About" />);
		expect(document.activeElement).toBe(h1());
	});
});
