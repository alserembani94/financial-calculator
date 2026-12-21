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

/** The walkthrough's (#371), from rules no year has: three bands, a different example. */
vi.mock("#/guides/tax-walkthrough", async (actual) => {
	const module = await actual<typeof import("#/guides/tax-walkthrough")>();
	return {
		...module,
		walkthroughFigures: () => ({
			year: 2026,
			salary: 654_300,
			salaryYear: 7_851_600,
			bonus: 321_000,
			income: 8_172_600,
			donation: 111_100,
			donationShareBp: 1_250,
			afterDonations: 8_061_500,
			reliefs: {
				self: 912_300,
				epf: 456_700,
				epfCap: 456_700,
				socsoEis: 37_700,
				socsoEisCap: 37_700,
				lifeInsurance: 312_300,
				lifeInsuranceCap: 312_300,
				total: 1_719_000,
			},
			chargeable: 6_342_500,
			slices: [
				{ from: 0, width: 612_300, rateBp: 0, tax: 0, taxSoFar: 0 },
				{
					from: 612_300,
					width: 2_000_000,
					rateBp: 250,
					tax: 50_000,
					taxSoFar: 50_000,
				},
				{
					from: 2_600_000,
					width: 3_742_500,
					rateBp: 1_350,
					tax: 505_237,
					taxSoFar: 555_237,
				},
			],
			taxAtRates: 555_237,
			rebate: { amount: 41_100, upTo: 3_210_000, taken: 0 },
			zakat: 77_700,
			taxForYear: 477_537,
			pcbMonth: 23_450,
			pcbOnSalary: 281_400,
			pcbOnBonus: 88_800,
			pcbForYear: 489_882,
			refund: 12_345,
			balance: 0,
			shares: { pcbBp: 599, taxAtRatesBp: 679, taxForYearBp: 584 },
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
				"someone single, aged 30, who earns RM 6,543 a month and gets a RM 3,210 bonus",
				"Salary, 12 × RM 6,543RM 78,516",
				"up to 12.50% of income",
				"Income for the yearRM 81,726",
				"After donationsRM 80,615",
				"Life insurance, up to RM 3,123− RM 3,123",
				"Chargeable incomeRM 63,425",
				"First RM 6,1230%Next RM 20,0002.50%Last RM 37,42513.50%",
				"The 13.50% slice",
				"The next RM 20,000 is taxed at 2.50%: 2.50% of RM 20,000 is RM 500.",
				"The last RM 37,425 is the only part taxed at 13.50%: 13.50% of RM 37,425 is RM 5,052.37.",
				"Tax so farRM 5,552.37",
				"The RM 411 rebate doesn't apply here, because it's only for chargeable income of RM 32,100 or less.",
				"Zakat− RM 777Tax for the yearRM 4,775.37",
				"PCB on salary, 12 months of about RM 234.50RM 2,814PCB on the bonusRM 888PCB taken in the yearRM 4,898.82",
				"RefundRM 123.45",
				"Step 1 of 10",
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
				"seorang bujang berumur 30 tahun yang bergaji RM 6,543 sebulan dan menerima bonus RM 3,210",
				"Gaji, 12 × RM 6,543RM 78,516",
				"sehingga 12.50% daripada pendapatan agregat.",
				"Insurans hayat, had RM 3,123− RM 3,123",
				"Bahagian 13.50%",
				"RM 37,425 terakhir sahaja yang dikenakan 13.50%: 13.50% daripada RM 37,425 ialah RM 5,052.37.",
				"Rebat RM 411 tidak terpakai di sini, kerana ia hanya untuk pendapatan bercukai RM 32,100 atau kurang.",
				"Bayaran balikRM 123.45",
				"Langkah 1 daripada 10",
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
		expect(page()).not.toMatch(
			/RM 2,490|RM 59,000|RM 110\b|RM 660|RM 35,000|RM 6,000|RM 78,000|RM 60,650|RM 2,671\.50|RM 2,071\.50|RM 3,150|RM 1,078\.50|RM 207\.50|Step \d+ of 12|daripada 12/,
		);
	});
});
