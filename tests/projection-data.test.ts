// The retirement projection's data (#86; spec #85 "What is projected" and "Data upkeep"):
// EPF's dividend record (#58), DOSM's CPI (#59) and EPF's Basic Savings at 60 (#60), each with
// the fields the yearly upkeep reads (#70). The scenarios and the inflation rate are worked out
// from the yearly figures, so a changed figure changes them.

import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadRules, notLaw, pickNotLaw, proposalsAmong } from "../answer-files";
import asnb from "../docs/research/data/asnb-distributions.json";
import bnm from "../docs/research/data/bnm-deposit-rates.json";
import cpi from "../docs/research/data/dosm-cpi.json";
import basic from "../docs/research/data/epf-basic-savings-at-60.json";
import dividends from "../docs/research/data/epf-dividends.json";
import sspn from "../docs/research/data/sspn-dividends.json";
import th from "../docs/research/data/tabung-haji-profit.json";
import {
	ADEQUATE_AT_60,
	BASIC_SAVINGS_AT_60,
	basicSavingsFor,
	compoundAverage,
	DIVIDEND_SCENARIOS,
	DIVIDEND_YEARS,
	declaredYears,
	ENHANCED_AT_60,
	INFLATION_BP,
	rangeOf,
	scenarios,
} from "../src/projection/data";
import {
	ASNB_CLASS_B_RANGE,
	afterZakat,
	CLASS_B_ZAKAT_BP,
	oldestChecked,
	SCHEME_RECORDS,
} from "../src/projection/schemes";
import { rm } from "./calculator";

const dataDir = fileURLToPath(
	new URL("../docs/research/data/", import.meta.url),
);
const FILES = [
	["epf-dividends.json", dividends],
	["dosm-cpi.json", cpi],
	["epf-basic-savings-at-60.json", basic],
] as const;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (value: unknown) =>
	typeof value === "string" &&
	DAY.test(value) &&
	new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
const yearsOf = ({ from, to }: { from: number; to: number }) =>
	Array.from({ length: to - from + 1 }, (_, i) => String(from + i));

describe("the projection's data files", () => {
	it.each(FILES)(
		"%s names its source, the years it covers, the day it was checked and when new data is due",
		(_, data) => {
			expect(data.source).toEqual({
				publisher: expect.stringMatching(/^(EPF|DOSM)$/),
				title: expect.stringMatching(/\S/),
				url: expect.stringMatching(/^https:\/\/www\.(kwsp|dosm)\.gov\.my\//),
			});
			expect(data.coversYears, "coversYears").toEqual({
				from: expect.any(Number),
				to: expect.any(Number),
			});
			const { from, to } = data.coversYears;
			expect(Number.isInteger(from) && Number.isInteger(to)).toBe(true);
			expect(to).toBeGreaterThanOrEqual(from);
			expect(isDay(data.checkedOn), "checkedOn").toBe(true);
			expect(isDay(data.nextExpected), "nextExpected").toBe(true);
			expect(data.nextExpected > data.checkedOn).toBe(true);
		},
	);

	it("the dividend record and CPI cover the same 10 years, 2016 to 2025, and roll together (#70)", () => {
		expect(dividends.coversYears).toEqual({ from: 2016, to: 2025 });
		expect(cpi.coversYears).toEqual({ from: 2016, to: 2025 });
	});

	// A file may hold a year past its window, as CPI 2026 will from late January until the 2026
	// dividend is out in March (#70); the helper reads only the covered years.
	it("has a conventional rate for every covered year, a Syariah rate from 2017, and a CPI rate for every covered year", () => {
		const years: Record<
			string,
			{ conventional?: number; syariah?: number | null } | undefined
		> = dividends.years;
		for (const year of yearsOf(dividends.coversYears)) {
			expect(typeof years[year]?.conventional, year).toBe("number");
			expect(years[year]?.syariah === null, year).toBe(year === "2016");
		}
		const rates: Record<string, { rate?: number } | undefined> =
			cpi.annualInflationPercent;
		for (const year of yearsOf(cpi.coversYears))
			expect(typeof rates[year]?.rate, year).toBe("number");
	});

	// Basic Savings has no rolling window and the helper doesn't filter it, so its years are
	// exactly the ones it covers.
	it("has Basic Savings at 60 for every covered calendar year, and no other", () => {
		expect(Object.keys(basic.basicByYearRM)).toEqual(
			yearsOf(basic.coversYears),
		);
	});

	it("isn't read by /rules.json, which holds law only", async () => {
		const { files } = await loadRules();
		for (const [file] of FILES)
			expect(files).not.toContain(join(dataDir, file));
	});

	// SEC86-1, for the owner: the law-only bundle guard judges these files whole, and passes them.
	// Basic Savings 2027 to 2030 is EPF's published benchmark schedule (MOF-approved), not a
	// proposal; the projection uses each year's figure only in its own year (basicSavingsFor).
	// The guard would flag the schedule under ?pick=, so src/projection/data.ts imports whole files.
	it("passes the law-only bundle guard as whole files; a pick of the Basic Savings schedule wouldn't", () => {
		for (const [file, data] of FILES)
			expect(notLaw(file, data), file).toBeNull();
		expect(proposalsAmong(FILES.map(([file]) => join(dataDir, file)))).toEqual(
			[],
		);
		expect(pickNotLaw(basic, "basicByYearRM")).not.toBeNull();
	});
});

describe("what the projection reads from them", () => {
	it("conventional, 2016 to 2025: lowest 5.20%, median 5.90% (between 5.70% and 6.10%), highest 6.90%", () => {
		expect(DIVIDEND_SCENARIOS.conventional).toEqual({
			lowest: 520,
			median: 590,
			highest: 690,
		});
	});

	it("Syariah, 2017 to 2025 (nine years): lowest 4.75%, median 5.65%, highest 6.40%", () => {
		expect(DIVIDEND_SCENARIOS.syariah).toEqual({
			lowest: 475,
			median: 565,
			highest: 640,
		});
	});

	it("names the years each record's scenarios come from: conventional 2016 to 2025, Syariah 2017 to 2025 (#90)", () => {
		expect(DIVIDEND_YEARS).toEqual({
			conventional: { from: 2016, to: 2025 },
			syariah: { from: 2017, to: 2025 },
		});
		// Only declared years inside the span count, at either end.
		const record = {
			2015: { syariah: 4 },
			2017: { syariah: 5 },
			2019: { syariah: 6 },
			2021: { syariah: 7 },
		};
		expect(declaredYears(record, "syariah", { from: 2016, to: 2020 })).toEqual({
			from: 2017,
			to: 2019,
		});
		expect(() =>
			declaredYears(record, "conventional", { from: 2016, to: 2020 }),
		).toThrow("no conventional dividend in the span");
	});

	it("inflation is the compound average of 2016 to 2025: 1.77%", () => {
		expect(INFLATION_BP).toBe(177);
	});

	it("ignores a year outside the covered years", () => {
		const extreme = { conventional: 9.99, syariah: 0.01 };
		const record = { ...dividends.years, 2026: extreme, 2015: extreme };
		for (const savings of ["conventional", "syariah"] as const)
			expect(scenarios(record, savings, dividends.coversYears)).toEqual(
				DIVIDEND_SCENARIOS[savings],
			);
		expect(
			compoundAverage(
				{ ...cpi.annualInflationPercent, 2026: { rate: 9.9 } },
				cpi.coversYears,
			),
		).toBe(INFLATION_BP);
	});

	it("rounds an even count's median half up to a whole basis point: 5.75% and 6.10% give 593", () => {
		const record = {
			2026: { conventional: 5.75 },
			2027: { conventional: 6.1 },
		};
		expect(
			scenarios(record, "conventional", { from: 2026, to: 2027 }).median,
		).toBe(593);
	});

	it("turns a rate into basis points to the nearest: 4.35% is 435, though 4.35 × 100 is 434.99…", () => {
		expect(
			scenarios({ 2026: { syariah: 4.35 } }, "syariah", {
				from: 2026,
				to: 2026,
			}),
		).toEqual({ lowest: 435, median: 435, highest: 435 });
	});

	it("rounds the compound average to the nearest basis point: 1% and 2% give 150 (149.88)", () => {
		expect(
			compoundAverage(
				{ 2026: { rate: 1 }, 2027: { rate: 2 } },
				{ from: 2026, to: 2027 },
			),
		).toBe(150);
	});

	it("Basic Savings at 60 is RM270,000 in 2026, rising RM30,000 a year to RM390,000 in 2030", () => {
		expect(BASIC_SAVINGS_AT_60).toEqual({
			2026: rm(270_000),
			2027: rm(300_000),
			2028: rm(330_000),
			2029: rm(360_000),
			2030: rm(390_000),
		});
	});

	it("gives each year its own Basic Savings figure, and after 2030 the latest published one, labelled", () => {
		expect(basicSavingsFor(2026)).toEqual({
			amount: rm(270_000),
			year: 2026,
			latestPublished: false,
		});
		expect(basicSavingsFor(2030)).toEqual({
			amount: rm(390_000),
			year: 2030,
			latestPublished: false,
		});
		expect(basicSavingsFor(2041)).toEqual({
			amount: rm(390_000),
			year: 2030,
			latestPublished: true,
		});
		expect(() => basicSavingsFor(2025)).toThrow(/2025/);
	});

	it("Adequate is RM650,000 and Enhanced RM1,300,000", () => {
		expect(ADEQUATE_AT_60).toBe(rm(650_000));
		expect(ENHANCED_AT_60).toBe(rm(1_300_000));
	});

	it("every tier at 60 is a whole RM1,000, so Your map's rounding never shows an amount at or above Basic Savings below it (CR87-4)", () => {
		const tiers = [
			...Object.values(BASIC_SAVINGS_AT_60),
			ADEQUATE_AT_60,
			ENHANCED_AT_60,
		];
		expect(tiers).toHaveLength(7);
		for (const amount of tiers) expect((amount ?? 1) % rm(1_000)).toBe(0);
	});
});

// What you own's scheme records (#316; decision #278; ADR-0003 as amended 2026-12-12), from
// docs/research/what-you-own-source-check.md rows 1, 4, 5, 6 and 8.
describe("the scheme records", () => {
	const SCHEME_FILES = [
		["asnb-distributions.json", asnb, "PNB", /^https:\/\/www\.pnb\.com\.my\//],
		[
			"tabung-haji-profit.json",
			th,
			"Tabung Haji",
			/^https:\/\/tabunghaji\.gov\.my\//,
		],
		["sspn-dividends.json", sspn, "PTPTN", /^https:\/\/www\.ptptn\.gov\.my\//],
		["bnm-deposit-rates.json", bnm, "BNM", /^https:\/\/www\.bnm\.gov\.my\//],
	] as const;

	it.each(SCHEME_FILES)(
		"%s names its public body, the years it covers, the day it was checked and when new data is due",
		(_, data, publisher, url) => {
			expect(data.source.publisher).toBe(publisher);
			expect(data.source.title).toMatch(/\S/);
			expect(data.source.url).toMatch(url);
			expect(isDay(data.checkedOn)).toBe(true);
			// ASNB's record was checked again when ASB's FY2026 was declared.
			expect(data.checkedOn).toBe(data === asnb ? "2026-12-20" : "2026-12-12");
			expect(isDay(data.nextExpected)).toBe(true);
			expect(data.nextExpected > data.checkedOn).toBe(true);
		},
	);

	it("aren't read by /rules.json, and pass the law-only bundle guard as whole files", async () => {
		const { files } = await loadRules();
		for (const [file, data] of SCHEME_FILES) {
			expect(files).not.toContain(join(dataDir, file));
			expect(notLaw(file, data), file).toBeNull();
		}
		expect(
			proposalsAmong(SCHEME_FILES.map(([file]) => join(dataDir, file))),
		).toEqual([]);
	});

	it("ASNB: ASB's last 10 years, distribution plus bonus, never the special bonuses: 4.25 to 7.25, median 5.63", () => {
		expect(SCHEME_RECORDS.asnb).toMatchObject({
			range: { lowest: 425, median: 563, highest: 725 },
			years: { from: 2017, to: 2026 },
			count: 10,
			latest: { year: 2026, rate: 600, declared: "2026-12-17" },
			publisher: "PNB",
		});
		// The special bonuses are in the file, kept apart, and not counted.
		expect(asnb.funds.ASB.years["2017"].specialBonus.sen).toBe(1);
	});

	it("ASNB Class B: each year after 2.57% zakat, rounded half up to 0.01 sen, as ASNB's pages show", () => {
		expect(CLASS_B_ZAKAT_BP).toBe(257);
		expect(afterZakat(550)).toBe(536);
		expect(afterZakat(500)).toBe(487);
		expect(afterZakat(525)).toBe(512);
		expect(afterZakat(0)).toBe(0);
		expect(ASNB_CLASS_B_RANGE).toEqual({
			lowest: 414,
			median: 548,
			highest: 706,
		});
		expect(() => afterZakat(-1)).toThrow(RangeError);
	});

	it("Tabung Haji: 2019 onwards only (before 2019 it was a hibah), 3.05 to 3.50, median 3.10", () => {
		expect(SCHEME_RECORDS.th).toMatchObject({
			range: { lowest: 305, median: 310, highest: 350 },
			years: { from: 2019, to: 2025 },
			count: 7,
			latest: { year: 2025, rate: 350, declared: "2026-03-18" },
			publisher: "Tabung Haji",
		});
		expect(Object.keys(th.years).every((year) => Number(year) >= 2019)).toBe(
			true,
		);
	});

	it("SSPN: the last 10 years, 3.00 to 4.10, median 4.00; 2024's announced on 30 April 2025", () => {
		expect(SCHEME_RECORDS.sspn).toMatchObject({
			range: { lowest: 300, median: 400, highest: 410 },
			years: { from: 2016, to: 2025 },
			count: 10,
			latest: { year: 2025, rate: 410, declared: "2026-05-06" },
			publisher: "PTPTN",
		});
		expect(sspn.years["2024"]).toMatchObject({
			rate: 4.05,
			declared: "2025-04-30",
		});
	});

	it("bank savings: BNM's average savings deposit rate, the last 10 years, 0.54 to 1.04, median 0.91, with no declared rate", () => {
		expect(SCHEME_RECORDS.bank).toMatchObject({
			range: { lowest: 54, median: 91, highest: 104 },
			years: { from: 2016, to: 2025 },
			count: 10,
			latest: null,
			publisher: "BNM",
		});
	});

	// Every figure the projections read, written out from the source check (rows 1, 2, 5, 6 and 8),
	// so a changed or added figure in a file fails here until the test and the source check are
	// updated with it (CR316-6).
	describe("every yearly figure, as the source check has it", () => {
		const pick = <T, U>(years: Record<string, T>, f: (entry: T) => U) =>
			Object.fromEntries(
				Object.entries(years).map(([year, entry]) => [year, f(entry)]),
			);

		it("ASB: distribution and bonus, sen a unit, FY2015 to FY2026 (row 1; FY2015 and FY2016 are outside the record)", () => {
			expect(
				pick(
					asnb.funds.ASB.years as Record<
						string,
						{ distribution: number; bonus: number }
					>,
					(e) => [e.distribution, e.bonus],
				),
			).toEqual({
				"2015": [7.25, 0.5],
				"2016": [6.75, 0.5],
				"2017": [7.0, 0.25],
				"2018": [6.5, 0.5],
				"2019": [5.0, 0.5],
				"2020": [3.5, 0.75],
				"2021": [4.25, 0.75],
				"2022": [3.35, 1.25],
				"2023": [4.25, 1.0],
				"2024": [5.5, 0.25],
				"2025": [5.2, 0.55],
				// PNB's release, 17 Dec 2026: one figure, no bonus.
				"2026": [6.0, 0],
			});
		});

		it("ASB: the special bonuses, kept apart (row 2), and the declared days", () => {
			const years = asnb.funds.ASB.years as Record<
				string,
				{ specialBonus?: { sen: number }; declared?: string }
			>;
			expect(
				Object.fromEntries(
					Object.entries(years).flatMap(([year, e]) =>
						e.specialBonus ? [[year, e.specialBonus.sen]] : [],
					),
				),
			).toEqual({ "2017": 1.0, "2020": 0.75, "2022": 0.5 });
			expect(
				Object.fromEntries(
					Object.entries(years).flatMap(([year, e]) =>
						e.declared ? [[year, e.declared]] : [],
					),
				),
			).toEqual({
				"2024": "2024-12-24",
				"2025": "2025-12-19",
				"2026": "2026-12-17",
			});
			expect(asnb.classB.zakatPercent).toBe(2.57);
		});

		it("Tabung Haji: rate after zakat and the day declared, 2019 to 2025 (row 6)", () => {
			expect(pick(th.years, (e) => [e.rate, e.declared])).toEqual({
				"2019": [3.05, "2020-03-13"],
				"2020": [3.1, "2021-03-02"],
				"2021": [3.1, "2022-02-24"],
				"2022": [3.1, "2023-04-28"],
				"2023": [3.1, "2024-04-02"],
				"2024": [3.25, "2025-03-21"],
				"2025": [3.5, "2026-03-18"],
			});
		});

		it("SSPN: dividend and the day announced, 2016 to 2025 (row 8, with its 2024 correction)", () => {
			expect(pick(sspn.years, (e) => [e.rate, e.declared])).toEqual({
				"2016": [4.0, "2017-02-13"],
				"2017": [4.0, "2018-01-29"],
				"2018": [4.0, "2019-01-29"],
				"2019": [4.0, "2020-02-06"],
				"2020": [4.0, "2021-02-24"],
				"2021": [3.0, "2022-02-22"],
				"2022": [3.05, "2023-04-05"],
				"2023": [3.6, "2024-04-06"],
				"2024": [4.05, "2025-04-30"],
				"2025": [4.1, "2026-05-06"],
			});
		});

		it("BNM: savings, conventional (Table 2.1) and Islamic (Table 2.2), 2016 to 2025 (row 5)", () => {
			expect(
				pick(
					bnm.years as Record<
						string,
						{ conventional: { savings: number }; islamic: { savings: number } }
					>,
					(e) => [e.conventional.savings, e.islamic.savings],
				),
			).toEqual({
				"2016": [1.0, 0.66],
				"2017": [0.96, 0.66],
				"2018": [1.04, 0.75],
				"2019": [1.01, 0.74],
				"2020": [0.61, 0.44],
				"2021": [0.54, 0.33],
				"2022": [0.68, 0.35],
				"2023": [0.91, 0.41],
				"2024": [0.9, 0.45],
				"2025": [0.82, 0.42],
			});
		});

		it("Islamic banking's average savings rate was lower than the conventional one every year of the record, as How it's worked out says (CR316-4)", () => {
			const { from, to } = SCHEME_RECORDS.bank.years;
			const years = bnm.years as Record<
				string,
				{ conventional: { savings: number }; islamic: { savings: number } }
			>;
			for (let year = from; year <= to; year++) {
				const e = years[String(year)];
				expect(e.islamic.savings, String(year)).toBeLessThan(
					e.conventional.savings,
				);
			}
		});

		it("'last checked' is the oldest of the records' days (CR316-9)", () => {
			expect(oldestChecked()).toBe("2026-12-12");
			const later = { ...SCHEME_RECORDS.asnb, checkedOn: "2027-01-05" };
			const earlier = { ...SCHEME_RECORDS.bank, checkedOn: "2026-11-30" };
			expect(
				oldestChecked({ ...SCHEME_RECORDS, asnb: later, bank: earlier }),
			).toBe("2026-11-30");
		});
	});

	it("each record's range is the scheme's own: no two schemes share a range object", () => {
		const ranges = Object.values(SCHEME_RECORDS).map((r) => r.range);
		expect(new Set(ranges).size).toBe(ranges.length);
	});

	it("a range follows EPF's rule: an even count's median is the mean of the middle two, half up", () => {
		expect(rangeOf([575, 610])).toEqual({
			lowest: 575,
			median: 593,
			highest: 610,
		});
		expect(rangeOf([3, 1, 2])).toEqual({ lowest: 1, median: 2, highest: 3 });
		expect(() => rangeOf([])).toThrow("no rates");
	});
});
