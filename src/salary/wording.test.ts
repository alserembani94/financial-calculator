import { describe, expect, it } from "vitest";
import {
	breakdown,
	DEFAULT_OPTIONS,
	type Details,
	LATEST_YEAR,
	type Options,
	YEARS,
} from "#/breakdown";
import { avoidedWords } from "#/seo/wording-check";
import {
	EMPTY,
	eisBasis,
	epfBasis,
	notes,
	outOfDate,
	pcbBasis,
	percent,
	socsoBasis,
	summary,
	takeHomeSecondLine,
	yearHelp,
	zakatNoneBasis,
} from "./wording";
import * as ms from "./wording.ms";

const rm = (n: number) => Math.round(n * 100);
const run = (
	salary: number,
	more: Partial<Details> = {},
	opts: Partial<Options> = {},
) => {
	const options = { ...DEFAULT_OPTIONS, ...opts };
	const b = breakdown(
		{
			salary: rm(salary),
			otherPay: [],
			age: 30,
			status: "single",
			children: 0,
			...more,
		},
		options,
	);
	return { b, options };
};
const nbsp = / /g;
const plain = (s: string) => s.replace(nbsp, " ");

describe("basis lines (§4.3)", () => {
	it("EPF: the usual line, above RM20,000, and the age line wins", () => {
		expect(plain(epfBasis(run(5000).b, 2026))).toBe("11% of RM 5,000.00");
		expect(epfBasis(run(20000.01).b, 2026)).toBe(
			"11%, rounded up to the next ringgit",
		);
		expect(epfBasis(run(30000, { age: 60 }).b, 2026)).toBe(
			"None from age 60. Your employer still pays 4%",
		);
		expect(epfBasis(run(30000, { age: 75 }).b, 2026)).toBe("None from age 75");
	});

	it("SOCSO: by year and LINDUNG 24 Jam, the ceiling, and from 60", () => {
		expect(plain(socsoBasis(run(5000).b, run(5000).options))).toBe(
			"Includes LINDUNG 24 Jam, RM 37.15",
		);
		const off = run(5000, {}, { skbbk: false });
		expect(socsoBasis(off.b, off.options)).toBe("LINDUNG 24 Jam not included");
		const y2025 = run(5000, {}, { year: 2025 });
		expect(socsoBasis(y2025.b, y2025.options)).toBe(
			"About 0.5% of your salary",
		);
		const high = run(6000.01);
		expect(plain(socsoBasis(high.b, high.options))).toBe(
			"Stops rising above RM 6,000.00",
		);
		const old = run(6000.01, { age: 60 });
		expect(plain(socsoBasis(old.b, old.options))).toBe(
			"Stops rising above RM 6,000.00. All of it is LINDUNG 24 Jam from age 60. Your employer still pays for injury at work",
		);
		const oldOff = run(5000, { age: 60 }, { skbbk: false });
		expect(socsoBasis(oldOff.b, oldOff.options)).toBe(
			"None from age 60. Your employer still pays for injury at work",
		);
	});

	it("EIS and PCB", () => {
		expect(eisBasis(run(5000).b, 2026)).toBe("About 0.2% of your salary");
		expect(plain(eisBasis(run(6000.01).b, 2026))).toBe(
			"Stops rising above RM 6,000.00",
		);
		expect(eisBasis(run(5000, { age: 17 }).b, 2026)).toBe("None under 18");
		expect(eisBasis(run(5000, { age: 60 }).b, 2026)).toBe("None from age 60");
		expect(pcbBasis(run(1700).b, 2026)).toBe("No tax at this salary");
	});

	// #443: LHDN's rounding (pcb.md §3.6), with its source, in English and Malay.
	it("PCB: rounded up to 5 sen, and under RM10 a month taken later in the year, with LHDN's specification", () => {
		expect(pcbBasis(run(5000).b, 2026)).toBe(
			"Your year's tax ÷ 12, rounded up to the next 5 sen (Source: LHDN, PCB specification for 2026)",
		);
		expect(ms.pcbBasis(run(5000).b, 2026)).toBe(
			"Cukai setahun anda ÷ 12, dibundarkan ke atas kepada 5 sen berikutnya (Sumber: LHDN, Spesifikasi PCB bagi tahun 2026)",
		);
		// RM3,500: RM20 of tax a year, RM1.66 a month: the average, rounded up, not 0 (CR443-1).
		const under = run(3500).b;
		expect(under.pcb).toMatchObject({
			amount: 170,
			reasons: ["under-minimum"],
		});
		expect(plain(pcbBasis(under, 2025))).toBe(
			"Your year's tax ÷ 12, rounded up to the next 5 sen (Source: LHDN, PCB specification for 2025). LHDN deducts nothing when a month's PCB would be under RM 10.00, so the tax is deducted later in the year instead.",
		);
		expect(plain(ms.pcbBasis(under, 2025))).toBe(
			"Cukai setahun anda ÷ 12, dibundarkan ke atas kepada 5 sen berikutnya (Sumber: LHDN, Spesifikasi PCB bagi tahun 2025). LHDN tidak memotong PCB apabila PCB sebulan kurang daripada RM 10.00, jadi cukai ini dipotong pada bulan-bulan berikutnya.",
		);
		// RM3,450: under RM10 of tax for the whole year, so no month reaches the minimum (Atif, 2026-12-21).
		const year = run(3450).b;
		expect(year.pcb.annualTax).toBeLessThan(1000);
		expect(year.pcb.reasons).toEqual(["year-under-minimum"]);
		expect(plain(pcbBasis(year, 2026))).toBe(
			"Your year's tax ÷ 12, rounded up to the next 5 sen (Source: LHDN, PCB specification for 2026). LHDN deducts nothing when a month's PCB would be under RM 10.00. Your whole year's tax is under that too, so no PCB is deducted this year. The tax is worked out when you file your return.",
		);
		expect(plain(ms.pcbBasis(year, 2026))).toBe(
			"Cukai setahun anda ÷ 12, dibundarkan ke atas kepada 5 sen berikutnya (Sumber: LHDN, Spesifikasi PCB bagi tahun 2026). LHDN tidak memotong PCB apabila PCB sebulan kurang daripada RM 10.00. Cukai setahun anda pun kurang daripada jumlah itu, jadi tiada PCB dipotong tahun ini. Cukai ini dikira semasa anda mengisi borang cukai.",
		);
		expect(run(1700).b.pcb.reasons).toEqual(["none"]);
		expect(ms.pcbBasis(run(1700).b, 2026)).toBe("Tiada cukai pada gaji ini");
		expect(run(5000).b.pcb.reasons).toEqual([]);
	});
});

describe("notes that change this result (§5)", () => {
	const ids = (salary: number, more = {}, opts = {}, calendar = 2026) => {
		const { b, options } = run(salary, more, opts);
		return notes(b, options, calendar).map((n) => n.id);
	};

	it("appear only when they apply, in §5's order", () => {
		expect(ids(5000, {}, { year: 2025 })).toEqual([]);
		expect(ids(5000)).toEqual(["skbbk"]);
		expect(ids(20000.01, { age: 17 }, {}, 2027)).toEqual([
			"calendar",
			"under-18",
			"skbbk",
			"above-20000",
		]);
		expect(ids(5000, { age: 75 }, { skbbk: false })).toEqual([
			"age-60",
			"age-75",
		]);
	});

	it("name the calendar year when it has passed the latest", () => {
		const { b, options } = run(5000);
		expect(notes(b, options, 2027)[0]).toMatchObject({
			title: "2027's rules aren't in Petawang yet",
			sentence: "This uses 2026's rules, so your 2027 payslip may differ.",
		});
		expect(yearHelp(2026)).not.toMatch(/2027/);
		expect(yearHelp(2027)).toMatch(/2027 will be added once/);
	});
});

describe("other lines", () => {
	it("the summary, the second line and the share", () => {
		expect(plain(summary(rm(5000), 30, "married-spouse-working", 2))).toBe(
			"RM 5,000.00 a month · age 30 · Married, spouse works · 2 children",
		);
		expect(plain(summary(rm(5000), 30, "single", 2))).toBe(
			"RM 5,000.00 a month · age 30 · Single",
		);
		expect(
			takeHomeSecondLine("divorced-or-widowed", 1, {
				...DEFAULT_OPTIONS,
				skbbk: false,
			}),
		).toBe("Divorced or widowed · 1 child under 18 · Without LINDUNG 24 Jam");
		expect(takeHomeSecondLine("single", 3, DEFAULT_OPTIONS)).toBeUndefined();
		expect(percent(rm(4268.2), rm(5000))).toBe("85.4%");
	});

	it("the out-of-date line is a whole sentence each way", () => {
		expect(outOfDate(true, false)).toBe("Not updated. Check your salary.");
		expect(outOfDate(false, true)).toBe("Not updated. Check your age.");
		expect(outOfDate(true, true)).toBe(
			"Not updated. Check your salary and age.",
		);
	});

	it("zakat's RM 0.00 reason (§11: RM 3,000, single, 2026)", () => {
		const { b } = run(3000, {}, { zakat: true });
		const z = b.zakat;
		expect(z?.monthly).toBe(0);
		expect(plain(zakatNoneBasis(z?.counted ?? 0, z?.nisab ?? 0, 2026))).toBe(
			"None. PPZ counts RM 20,040.00 of your year's salary, after EPF and its allowances. That's below the nisab, the least zakat is due on: RM 33,996.00 for 2026.",
		);
	});
});

describe("the empty state's explanation (#36)", () => {
	it("is the owner's approved text, word for word (spec #13 §4.1)", () => {
		expect(EMPTY.explanation(2026).join(" ")).toBe(
			"Petawang works out what a monthly salary in Malaysia turns into, using 2026 rules. It shows the Employees Provident Fund (EPF, or KWSP), Social Security (SOCSO, or PERKESO), Employment Insurance (EIS, or SIP) and income tax (PCB). It also shows what an employer pays. Each figure comes with the rule behind it. The sources are below.",
		);
	});

	it("follows whichever year it's given", () => {
		for (const year of YEARS)
			expect(EMPTY.explanation(year).join(" ")).toContain(`${year} rules`);
	});

	it("uses no word the brand avoids, and advises nothing", () => {
		const text = [EMPTY.title, EMPTY.line, ...EMPTY.explanation(LATEST_YEAR)];
		expect(avoidedWords(text.join(" "))).toEqual([]);
		expect(text.join(" ")).not.toMatch(/\byou should|\bwe recommend|\btry\b/i);
	});

	it("keeps each sentence whole and short, for translation and the brand's short sentences", () => {
		for (const sentence of EMPTY.explanation(LATEST_YEAR)) {
			expect(sentence).toMatch(/^[A-Z].*\.$/);
			expect(sentence, "one sentence per string").not.toMatch(/\.\s+\S/);
			expect(sentence.split(/\s+/).length).toBeLessThanOrEqual(25);
		}
	});
});
