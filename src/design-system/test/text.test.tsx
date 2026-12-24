import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { read, text } from "./text";

const main = (ui: React.ReactNode) => render(<main>{ui}</main>).container;

describe("text", () => {
	it("sets parts apart, but adds no space before punctuation", () => {
		expect(
			text(
				main(
					<>
						<h2>Guides</h2>
						<p>
							<a href="/epf">EPF</a>, <a href="/socso">SOCSO</a>.
						</p>
						<p>
							RM{"\u00a0"}5 di mana-{"\u2060"}mana
						</p>
					</>,
				),
			),
		).toBe("Guides EPF, SOCSO. RM 5 di mana-mana");
	});

	it("keeps a stray space that's in the page itself, so a test can see it", () => {
		expect(
			text(
				main(
					<p>
						<a href="/epf">EPF</a> , then
					</p>,
				),
			),
		).toBe("EPF , then");
	});
});

describe("read", () => {
	it("leaves out what screen readers skip", () => {
		const page = main(
			<p>
				RM 5<span aria-hidden="true">→</span>
			</p>,
		);
		expect(read(page)).toBe("RM 5");
		expect(text(page)).toContain("→");
	});
});
