import { describe, expect, it } from "vitest";
import { focusRing } from "./styles";

describe("focusRing", () => {
	// Tailwind v4's outline-none sets the outline style to none, and outline-2 keeps that style,
	// so the focused state must set its own style or no ring shows (product acceptance, step 3).
	it("sets an outline style for the focused state, over its outline-none base", () => {
		const classes = focusRing().split(" ");
		expect(classes).toContain("outline-none");
		expect(classes).toContain("data-focus-visible:outline-solid");
	});
});
