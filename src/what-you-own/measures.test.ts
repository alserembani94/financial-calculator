// What you own's measures (#313): months covered, the ratios beside households', and the month to
// "Left after saving and investing". Whole sen in, every figure worked by hand.

import { describe, expect, it } from "vitest";
import type { Line } from "#/commitments";
import { toolWarnings } from "#/seo/pages";
import { whatYouOwn } from "./calculate";
import type { EpfItem, Item, ValueItem } from "./index";
import { KINDS } from "./index";
import {
	FINANCIAL_KINDS,
	formatTenths,
	LIQUID_KINDS,
	measures,
	savingAMonth,
	tenths,
} from "./measures";
import { FSR_2025_H2, HOUSEHOLD_RATIOS } from "./sources";

const item = (
	id: number,
	value: number,
	kind: ValueItem["kind"] = "bank",
): ValueItem => ({ id, kind, name: "", asAt: "2026-12", value });

/** EPF under 55: RM 45,000.00, RM 9,000.00 and RM 6,000.00, with RM 500.00 a month voluntary. */
const EPF: EpfItem = {
	id: 1,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
	enteredOn: "2026-12-01",
	monthly: 50_000,
	route: "simpan",
};

const line = (extra: Partial<Line>): Line =>
	({ id: 1, name: "", enteredIn: "2026-12", ...extra }) as Line;

/** The measures of these items against these lines, as the page works them out. */
const of = (
	items: Item[],
	{
		lines = [],
		commitments = 0,
		takeHome = null,
	}: { lines?: Line[]; commitments?: number; takeHome?: number | null } = {},
) =>
	measures(whatYouOwn(items, { lines, month: "2026-12" }), items, {
		commitments,
		takeHome,
	});

describe("tenths", () => {
	it("rounds halves up, in whole numbers", () => {
		expect(tenths(10, 4)).toBe(25);
		expect(tenths(1, 20)).toBe(1); // 0.05 → 0.1
		expect(tenths(1, 21)).toBe(0); // 0.0476 → 0.0
		expect(tenths(0, 7)).toBe(0);
		expect(tenths(7, 7)).toBe(10);
	});
});

describe("formatTenths", () => {
	it("shows one decimal place, with thousands commas, and 0 as 0.0", () => {
		expect(formatTenths(0)).toBe("0.0");
		expect(formatTenths(46)).toBe("4.6");
		expect(formatTenths(1313)).toBe("131.3");
		expect(formatTenths(5_000_000_000_000)).toBe("500,000,000,000.0");
		expect(() => formatTenths(4.5)).toThrow();
	});
});

describe("months of commitments covered (#281, 4)", () => {
	it("is available now ÷ commitments a month, to a tenth", () => {
		// Available now: RM 12,500.50 in the bank and EPF's Fleksibel RM 6,000.00 = RM 18,500.50.
		// ÷ RM 4,000.00 a month = 4.625 → 4.6.
		const { months } = of([EPF, item(2, 1_250_050)], {
			commitments: 400_000,
		});
		expect(months).toEqual({
			tenths: 46,
			available: 1_850_050,
			commitments: 400_000,
		});
	});

	it("rounds a half up: RM 1,250.00 ÷ RM 1,000.00 is 1.25, shown 1.3", () => {
		expect(
			of([item(1, 125_000)], { commitments: 100_000 }).months?.tenths,
		).toBe(13);
		// Just under the half: 1.2499 → 1.2.
		expect(
			of([item(1, 124_990)], { commitments: 100_000 }).months?.tenths,
		).toBe(12);
	});

	it("is 0.0 with nothing available now, and 0.0 below a twentieth of a month", () => {
		expect(of([], { commitments: 100_000 }).months?.tenths).toBe(0);
		// Only a house: nothing available now.
		expect(
			of([item(1, 50_000_000, "property")], { commitments: 100_000 }).months,
		).toEqual({ tenths: 0, available: 0, commitments: 100_000 });
		// RM 49.99 against RM 1,000.00 is 0.04999 → 0.0; RM 50.00 is 0.05 → 0.1.
		expect(of([item(1, 4_999)], { commitments: 100_000 }).months?.tenths).toBe(
			0,
		);
		expect(of([item(1, 5_000)], { commitments: 100_000 }).months?.tenths).toBe(
			1,
		);
	});

	it("is none with no commitments a month", () => {
		expect(of([item(1, 100_000)], { commitments: 0 }).months).toBeNull();
	});

	it("counts only what's available now: PRS's 30% and Sejahtera are for set purposes", () => {
		const { months } = of([EPF, item(2, 1_000_000, "prs")], {
			commitments: 100_000,
		});
		expect(months?.available).toBe(600_000);
	});

	it("stays exact with a full list: RM 5,000,000,000.00 ÷ RM 0.01", () => {
		const items = Array.from({ length: 50 }, (_, i) =>
			item(i + 1, 10_000_000_000),
		);
		expect(of(items, { commitments: 1 }).months?.tenths).toBe(
			5_000_000_000_000,
		);
	});
});

describe("ratios beside Malaysian households (#281, 2)", () => {
	const HOUSE = line({ kind: "house", amount: 185_000, owed: 38_200_000 });

	it("are hidden unless something is owed", () => {
		expect(of([EPF, item(2, 100_000)]).ratios).toBeNull();
		// A loan with no amount owed isn't counted, so nothing is owed.
		expect(
			of([EPF], { lines: [line({ kind: "personal", amount: 42_000 })] }).ratios,
		).toBeNull();
		// Rent owes nothing.
		expect(
			of([EPF], { lines: [line({ kind: "rent", amount: 150_000 })] }).ratios,
		).toBeNull();
	});

	it("are hidden while a loan has no amount owed, with how many (#438; no balance is estimated, #276, 5)", () => {
		const PERSONAL = line({ id: 2, kind: "personal", amount: 42_000 });
		const CAR = line({ id: 3, kind: "car", amount: 90_000 });
		// Something is owed, but one loan isn't counted: the ratios would be too high.
		const one = of([EPF], { lines: [HOUSE, PERSONAL] });
		expect(one.ratios).toBeNull();
		expect(one.uncounted).toBe(1);
		expect(of([EPF], { lines: [HOUSE, PERSONAL, CAR] }).uncounted).toBe(2);
		// Nothing counted at all: still said, by count.
		expect(of([EPF], { lines: [PERSONAL] }).uncounted).toBe(1);
		// Every loan counted: the ratios, and none uncounted.
		const all = of([EPF], { lines: [HOUSE] });
		expect(all.ratios).not.toBeNull();
		expect(all.uncounted).toBe(0);
		// A loan past its last month owes nothing more: it isn't uncounted either.
		const ended = line({
			id: 4,
			kind: "personal",
			amount: 42_000,
			monthsLeft: 1,
			enteredIn: "2026-01",
		});
		const withEnded = of([EPF], { lines: [HOUSE, ended] });
		expect(withEnded.uncounted).toBe(0);
		expect(withEnded.ratios).not.toBeNull();
	});

	it("count financial assets and liquid ones, as BNM does, against what's owed", () => {
		const items: Item[] = [
			{ ...EPF, invest: { value: 1_000_000, asAt: "2026-11" } }, // RM 70,000.00 with i-Invest
			item(2, 1_000_000), // bank RM 10,000.00: liquid
			item(3, 500_000, "fd"), // liquid
			item(4, 300_000, "asnb"), // liquid: a fixed-price unit trust
			item(5, 200_000, "th"), // financial, not liquid
			item(6, 100_000, "sspn"), // financial, not liquid
			item(7, 400_000, "prs"), // financial, not liquid
			{
				id: 8,
				kind: "shares",
				name: "",
				asAt: "2026-12",
				units: "100",
				price: "12.5",
			}, // RM 1,250.00: liquid
			item(9, 50_000, "otherinvest"), // financial
			item(10, 46_000_000, "property"), // neither
			item(11, 3_000_000, "vehicle"), // neither
			item(12, 10_000, "other"), // neither
		];
		const { ratios } = of(items, { lines: [HOUSE] });
		// Financial: 7,000,000 + 1,000,000 + 500,000 + 300,000 + 200,000 + 100,000 + 400,000 +
		// 125,000 + 50,000 = 9,675,000. Liquid: 1,000,000 + 500,000 + 300,000 + 125,000 = 1,925,000.
		expect(ratios?.financial).toBe(9_675_000);
		expect(ratios?.liquid).toBe(1_925_000);
		// 9,675,000 ÷ 38,200,000 = 0.2533 → 0.3 times; 1,925,000 ÷ 38,200,000 = 5.039% → 5.0%.
		expect(ratios?.financialTenths).toBe(3);
		expect(ratios?.liquidTenths).toBe(50);
		expect(ratios?.households).toEqual({
			financialTenths: 21,
			liquidTenths: 1313,
		});
	});

	it("round halves up, and show 0.0 with nothing financial", () => {
		// RM 2,050.00 against RM 1,000.00 owed on a card: 2.05 times → 2.1; 205.0%.
		const CARD = line({ kind: "card", amount: 100_000 });
		const { ratios } = of([item(1, 205_000)], { lines: [CARD] });
		expect(ratios?.financialTenths).toBe(21);
		expect(ratios?.liquidTenths).toBe(2050);
		// Only a house against the card.
		const house = of([item(1, 500_000, "property")], { lines: [CARD] }).ratios;
		expect(house?.financialTenths).toBe(0);
		expect(house?.liquidTenths).toBe(0);
	});

	it("stay exact at their largest: a full list in the bank against RM 0.01 owed", () => {
		const items = Array.from({ length: 50 }, (_, i) =>
			item(i + 1, 10_000_000_000),
		);
		const { ratios } = of(items, {
			lines: [line({ kind: "card", amount: 1 })],
		});
		// RM 5,000,000,000.00 ÷ RM 0.01: 500,000,000,000 times, and that × 100 as a percentage. The
		// liquid figure's `part × 20` is 1e15, under 2^53 (about 9e15).
		expect(ratios?.financialTenths).toBe(5_000_000_000_000);
		expect(ratios?.liquidTenths).toBe(500_000_000_000_000);
		expect(Number.isSafeInteger(ratios?.liquidTenths)).toBe(true);
	});

	it("leave EPF out of liquid, and in financial", () => {
		const { ratios } = of([EPF], {
			lines: [line({ kind: "card", amount: 6_000_000 })],
		});
		expect(ratios?.liquid).toBe(0);
		expect(ratios?.financial).toBe(6_000_000);
		expect(ratios?.financialTenths).toBe(10);
	});

	it("decides every kind, and liquid only among financial ones", () => {
		for (const kind of LIQUID_KINDS) expect(FINANCIAL_KINDS).toContain(kind);
		expect(FINANCIAL_KINDS.filter((kind) => !KINDS.includes(kind))).toEqual([]);
		expect(KINDS.filter((kind) => !FINANCIAL_KINDS.includes(kind))).toEqual([
			"property",
			"vehicle",
			"other",
		]);
		expect(LIQUID_KINDS).not.toContain("epf");
	});
});

describe("the households' figures and their source (source check rows 23 to 25)", () => {
	it("are BNM's, from the FSR second half 2025, published 31 March 2026, checked again by its next", () => {
		expect(HOUSEHOLD_RATIOS.financial.basisPoints).toBe(21_360);
		expect(HOUSEHOLD_RATIOS.liquid.basisPoints).toBe(13_130);
		expect(HOUSEHOLD_RATIOS.asAt).toBe("2025-12");
		expect(FSR_2025_H2.publisher).toBe("BNM");
		expect(FSR_2025_H2.dated).toBe("2026-03-31");
		expect(FSR_2025_H2.checkedOn).toBe("2026-12-12");
		expect(FSR_2025_H2.checkAgainBy).toBe("2027-03-31");
		expect(FSR_2025_H2.href.en).toMatch(/^https:\/\/www\.bnm\.gov\.my\//);
	});

	it("make a build warn once the check-again date has passed, never before", () => {
		expect(toolWarnings("2027-03-31")).toEqual([]);
		expect(toolWarnings("2027-04-01")).toEqual([
			'tools: /what-you-own: the "check again by" date of its source "Financial Stability Review, second half 2025", 2027-03-31, has passed. Check for a newer edition, then set a new date in src/what-you-own/sources.ts.',
		]);
	});
});

describe("saving and investing, and what's left after it (#281, 7, 10, 11)", () => {
	it("adds the monthly amounts given on what's owned: EPF's voluntary contribution", () => {
		expect(savingAMonth([EPF, item(2, 100_000)])).toBe(50_000);
		expect(savingAMonth([{ ...EPF, monthly: undefined }])).toBe(0);
		expect(savingAMonth([])).toBe(0);
	});

	it("is hidden with no salary saved", () => {
		expect(of([EPF], { commitments: 100_000 }).waterfall).toBeNull();
	});

	it("takes commitments and saving off take-home, with saving's share of it", () => {
		// RM 4,268.20 − RM 1,500.00 − RM 500.00 = RM 2,268.20; 500 ÷ 4,268.20 = 11.714…% → 11.71%.
		expect(
			of([EPF], { commitments: 150_000, takeHome: 426_820 }).waterfall,
		).toEqual({
			takeHome: 426_820,
			commitments: 150_000,
			saving: 50_000,
			savingShare: 1171,
			left: 226_820,
		});
	});

	it("goes below zero when commitments and saving are more than take-home", () => {
		const { waterfall } = of([EPF], {
			commitments: 300_000,
			takeHome: 320_000,
		});
		expect(waterfall?.left).toBe(-30_000);
		expect(waterfall?.savingShare).toBe(1563); // 15.625% → 15.63%
	});

	it("has no share of a take-home of RM0", () => {
		expect(of([EPF], { takeHome: 0 }).waterfall).toEqual({
			takeHome: 0,
			commitments: 0,
			saving: 50_000,
			savingShare: null,
			left: -50_000,
		});
	});

	it("works with no commitments and no saving: all of take-home is left", () => {
		expect(of([], { takeHome: 426_820 }).waterfall).toEqual({
			takeHome: 426_820,
			commitments: 0,
			saving: 0,
			savingShare: 0,
			left: 426_820,
		});
	});
});
