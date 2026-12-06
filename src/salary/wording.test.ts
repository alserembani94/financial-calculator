import { describe, expect, it } from "vitest";
import {
	breakdown,
	DEFAULT_OPTIONS,
	type Details,
	type Options,
} from "#/breakdown";
import {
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

const rm = (n: number) => Math.round(n * 100);
const run = (
	salary: number,
	more: Partial<Details> = {},
	opts: Partial<Options> = {},
) => {
	const options = { ...DEFAULT_OPTIONS, ...opts };
	const b = breakdown(
		{ salary: rm(salary), age: 30, status: "single", children: 0, ...more },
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
		expect(pcbBasis(run(5000).b)).toBe("Your year's tax ÷ 12");
		expect(pcbBasis(run(1700).b)).toBe("No tax at this salary");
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
