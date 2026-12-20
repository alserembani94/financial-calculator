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
			<h2 id="a-section">A section</h2>
			<input id="a-field" aria-label="A field" />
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

	it("focuses the section a fragment names, from another page or the same one (#321, QA321-1)", () => {
		const h2 = () => document.getElementById("a-section") as HTMLElement;
		const { rerender } = render(<Page page="/salary" heading="Salary" />);
		rerender(<Page page="/epf#a-section" heading="EPF" />);
		expect(document.activeElement).toBe(h2());
		expect(h2().getAttribute("tabindex")).toBe("-1");
		// Back to the top of the same page: nothing named, so focus stays.
		rerender(<Page page="/epf" heading="EPF" />);
		expect(document.activeElement).toBe(h2());
		// The same page's section again, from the header's menu.
		(document.querySelector("a") as HTMLElement).focus();
		rerender(<Page page="/epf#a-section" heading="EPF" />);
		expect(document.activeElement).toBe(h2());
		// A fragment that names nothing on another page: the h1, as for any page.
		rerender(<Page page="/about#nothing" heading="About" />);
		expect(document.activeElement).toBe(h1());
	});

	it("takes a stray % in the fragment as naming nothing, without throwing (RE321-2)", () => {
		const { rerender } = render(<Page page="/salary" heading="Salary" />);
		expect(() =>
			rerender(<Page page="/epf#50%zz" heading="EPF" />),
		).not.toThrow();
		expect(document.activeElement).toBe(h1());
	});

	it("leaves a control the fragment names in the tab order, and focuses the h1 (RE321-3)", () => {
		const { rerender } = render(<Page page="/salary" heading="Salary" />);
		rerender(<Page page="/epf#a-field" heading="EPF" />);
		expect(document.activeElement).toBe(h1());
		expect(document.getElementById("a-field")?.hasAttribute("tabindex")).toBe(
			false,
		);
	});
});
