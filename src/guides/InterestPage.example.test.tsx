// "How loan interest works" (#225): the worked example's instalment and yearly rate come from the
// Commitments module's `flatExample`, the conversion the form uses, never typed in. With that one
// function giving other figures, the page and the form's "What's the difference?" both show them.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getRouter } from "#/router";

vi.mock("#/devtools", () => ({ default: () => null }));

/** Figures no real loan here gives: RM 12,345.67 at 4.25% over 3 years, RM 98.76, about 9.99%. */
vi.mock("#/commitments", async (actual) => {
	const module = await actual<typeof import("#/commitments")>();
	return {
		...module,
		flatExample: () => ({
			principal: 1_234_567,
			years: 3,
			flatRate: 425,
			interest: 157_407,
			instalment: 9_876,
			onBalance: 999,
		}),
	};
});

const norm = (value: string) => value.replace(/\s+/g, " ").trim();

describe("the worked example (#225)", () => {
	it.each([
		[
			"/interest",
			"The same loan, both ways",
			"RM 12,345.67 over 3 years at a 4.25% flat rate: RM 1,574.07 of interest and an instalment of RM 98.76. The same instalment on the balance is a yearly rate of about 9.99%.",
		],
		[
			"/ms/interest",
			"Pinjaman yang sama, dua cara",
			"RM 12,345.67 selama 3 tahun pada kadar rata 4.25%: faedah RM 1,574.07 dan ansuran RM 98.76. Ansuran yang sama atas baki bersamaan kadar tahunan lebih kurang 9.99%.",
		],
	])(
		"%s shows whatever the form's flatExample gives",
		async (path, heading, line) => {
			const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
			await act(() => router.load());
			render(<RouterProvider router={router} />);
			const region = await screen.findByRole("region", { name: heading });
			expect(norm(region.querySelector("p")?.textContent ?? "")).toBe(line);
		},
	);

	it("is the same function the form's worked example reads", async () => {
		const form = await import("#/commitments/wording");
		expect(norm(form.FORM.interest.example)).toContain(
			"On RM 12,345.67 over 3 years, a 4.25% flat rate charges RM 1,574.07 of interest. That's about 9.99% a year on the balance.",
		);
	});
});
