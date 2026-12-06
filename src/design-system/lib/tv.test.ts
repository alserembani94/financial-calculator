import { describe, expect, it } from "vitest";
import { tv } from "./tv";

const merge = (...classes: string[]) =>
	tv({ base: classes[0] })({ class: classes.slice(1).join(" ") });

describe("tv merging with Petawang tokens", () => {
	it("keeps a custom text size and a text colour together", () => {
		expect(merge("text-small text-content-secondary")).toBe(
			"text-small text-content-secondary",
		);
	});

	it("lets a later text size replace an earlier one", () => {
		expect(merge("text-body text-content-primary", "text-small")).toBe(
			"text-content-primary text-small",
		);
	});

	it("lets a later text colour replace an earlier one, keeping the size", () => {
		expect(merge("text-body text-content-primary", "text-negative")).toBe(
			"text-body text-negative",
		);
	});

	it("treats radius roles as one group", () => {
		expect(merge("rounded-control", "rounded-card")).toBe("rounded-card");
	});

	it("keeps a font family and a font weight together", () => {
		expect(merge("font-numeric font-semibold")).toBe(
			"font-numeric font-semibold",
		);
	});

	it("treats the overlay shadow as a shadow", () => {
		expect(merge("shadow-overlay", "shadow-none")).toBe("shadow-none");
	});
});
