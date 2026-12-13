// "How tax relief works" (#334): every figure the guide names comes from `reliefsGuideFigures`,
// worked out from the year's rules, never typed in. With that one function giving other figures,
// both pages show them, in every sentence that names one.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getRouter } from "#/router";

vi.mock("#/devtools", () => ({ default: () => null }));

/** Figures no year's rules give: a made-up year's limits and tax. */
vi.mock("#/guides/relief-example", async (actual) => {
	const module = await actual<typeof import("#/guides/relief-example")>();
	return {
		...module,
		reliefsGuideFigures: () => ({
			year: 2026,
			lifeInsuranceCap: 312_300,
			epfCap: 456_700,
			donationShareBp: 1_250,
			rebate: 41_100,
			rebateUpTo: 3_210_000,
			salary: 654_300,
			amount: 123_400,
			chargeable: 6_123_400,
			tax: 271_100,
			rateBp: 1_350,
			lessByRelief: 16_659,
			lessByDonation: 16_658,
			lessByZakat: 123_400,
			edge: {
				from: 3_333_400,
				taxFrom: 77_700,
				to: 3_210_000,
				taxTo: 22_200,
				less: 55_500,
			},
		}),
	};
});

const norm = (value: string) =>
	value.replace(/ /g, " ").replace(/\s+/g, " ").trim();
const page = () => norm(document.querySelector("main")?.textContent ?? "");

describe("the guide's figures (#334)", () => {
	it.each([
		[
			"/reliefs",
			[
				"such as RM 3,123 for life insurance",
				"The common ones are RM 411 when chargeable income is RM 32,100 or less",
				"up to 12.50% of your income for the year",
				"The same RM 1,234, three ways",
				"someone single earning RM 6,543 a month has chargeable income of RM 61,234 and tax of RM 2,711 for the year",
				"RM 1,234 more of tax relief lowers the tax by RM 166.59, because the rate on the top part of their chargeable income is 13.50%",
				"RM 1,234 to an approved body lowers it by the same RM 166.58",
				"RM 1,234 of zakat lowers it by RM 1,234",
				"Near RM 32,100 it's different. On chargeable income of RM 33,334 the tax is RM 777. RM 1,234 of relief brings it to RM 32,100, where the RM 411 rebate applies, so the tax falls to RM 222: RM 555 less.",
				"up to 12.50% of that income",
				"Less rebates, such as RM 411 and zakat",
				"for EPF up to RM 4,567",
			],
		],
		[
			"/ms/reliefs",
			[
				"contohnya RM 3,123 untuk insurans hayat",
				"Yang biasa ialah RM 411 jika pendapatan bercukai RM 32,100 atau kurang",
				"sehingga 12.50% daripada pendapatan agregat anda",
				"RM 1,234 yang sama, tiga cara",
				"seorang bujang bergaji RM 6,543 sebulan mempunyai pendapatan bercukai RM 61,234 dan cukai RM 2,711 setahun",
				"mengurangkan cukai sebanyak RM 166.59, kerana kadar bagi bahagian teratas pendapatan bercukai itu ialah 13.50%",
				"juga mengurangkannya sebanyak RM 166.58",
				"Zakat RM 1,234 mengurangkannya sebanyak RM 1,234",
				"Berhampiran RM 32,100, kesannya berbeza. Bagi pendapatan bercukai RM 33,334, cukainya RM 777. Pelepasan RM 1,234 menurunkannya kepada RM 32,100, iaitu had rebat RM 411, jadi cukai turun kepada RM 222: kurang RM 555.",
				"sehingga 12.50% daripada pendapatan agregat, dan kepada kerajaan",
				"Tolak rebat, seperti RM 411 dan zakat",
				"KWSP sehingga RM 4,567",
			],
		],
	] as const)("%s shows whatever the working gives", async (path, lines) => {
		const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
		await act(() => router.load());
		render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		for (const line of lines) expect(page()).toContain(line);
		// None of the real year's figures is left.
		expect(page()).not.toMatch(/RM 2,490|RM 59,000|RM 110\b|RM 660|RM 35,000/);
	});
});
