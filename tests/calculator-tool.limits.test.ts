// When the calculator tool warns and still answers, and when it rejects (ADR-0010).

import { describe, expect, it } from "vitest";
import {
	breakdown,
	DEFAULT_OPTIONS,
	type Details,
	LATEST_YEAR,
	yearFacts,
} from "../src/breakdown";
import { formatRinggit } from "../src/design-system/lib/money";
import * as salaryEn from "../src/salary/wording";
import { ORIGIN } from "../src/seo/pages";
import * as toolEn from "../src/tool/wording";
import * as toolMs from "../src/tool/wording.ms";
import {
	BASIC,
	call,
	connect,
	figuresFrom,
	figuresOf,
} from "./calculator-tool-setup";

const MINIMUM_WAGE = 170_000;

describe("a salary below the minimum wage", () => {
	const details = (salary: number, age = 19): Details => ({
		salary,
		otherPay: [],
		age,
		status: "single",
		children: 0,
	});

	it("is worked out as the breakdown does, with a warning and the page's link", async () => {
		const out = await call({ gross: 1500, age: 19, status: "single" });
		const b = breakdown(details(150000), DEFAULT_OPTIONS);
		expect(figuresOf(out)).toEqual(
			figuresFrom(details(150000), DEFAULT_OPTIONS),
		);
		expect(out.epf.reasons).toEqual([]);
		expect(out.epf.sen).toBe(16500);
		expect(out.epf.basis).toBe(salaryEn.epfBasis(b));
		// The warning says it: the page's own note would say it twice.
		expect(out.notes.map((note) => note.id)).not.toContain(
			"below-minimum-wage",
		);
		expect(out.warnings).toEqual([
			{
				id: "below-minimum-wage",
				text: toolEn.WARNINGS.belowMinimumWage(MINIMUM_WAGE, b),
			},
		]);
		expect(out.warnings[0].text).toContain(
			`, ${formatRinggit(yearFacts(LATEST_YEAR).minimumWage, { whole: true })} a month`,
		);
		expect(out.warnings[0].text).toContain("RM\u00a01,700 a month");
		expect(out.warnings[0].text).toContain("Minimum Wages Order 2024");
		expect(out.warnings[0].text).toContain(
			"EPF here is worked out on your actual pay. For full-time work, your share is at least RM\u00a0187.00 a month.",
		);
		expect(out.link?.startsWith(`${ORIGIN}/go/salary#`)).toBe(true);
	});

	it("starts at RM1.00; RM1,700 itself has no warning", async () => {
		const one = await call({ gross: "1.00", age: 30, status: "single" });
		expect(one.grossSalary.sen).toBe(100);
		expect(one.link).toMatch(/salary#.*gross=1&/);
		const at = await call({ gross: 1700, age: 30, status: "single" });
		expect(at.warnings).toEqual([]);
		expect(at.epf.reasons).toEqual([]);
		expect(at.link?.startsWith(`${ORIGIN}/go/salary#`)).toBe(true);
		const below = await call({
			gross: (MINIMUM_WAGE - 1) / 100,
			age: 30,
			status: "single",
		});
		expect(below.warnings.map((warning) => warning.id)).toContain(
			"below-minimum-wage",
		);
	});

	it("gives the warnings in Malay, with the same ids and figures", async () => {
		const args = { gross: 100, age: 30, status: "single" };
		const out = await call({ ...args, language: "ms" });
		const english = await call(args);
		const b = breakdown(details(10000, 30), DEFAULT_OPTIONS);
		expect(out.warnings).toEqual([
			{
				id: "below-minimum-wage",
				text: toolMs.WARNINGS.belowMinimumWage(MINIMUM_WAGE, b),
			},
		]);
		expect(out.warnings[0].text).toContain("Perintah Gaji Minimum 2024");
		expect(out.warnings[0].text).toContain(
			"KWSP dikira atas gaji sebenar anda.",
		);
		expect(figuresOf(out)).toEqual(figuresOf(english));
		expect(out.link?.startsWith(`${ORIGIN}/go/ms/salary#`)).toBe(true);
	});
});

describe("a salary above the Salary page's limit (warn or reject, ADR-0010)", () => {
	const details = (salary: number): Details => ({
		salary,
		otherPay: [],
		age: 30,
		status: "single",
		children: 0,
	});

	it("is worked out as the breakdown does, with a no-page-link warning and no link", async () => {
		const out = await call({ gross: 150000, age: 30, status: "single" });
		expect(figuresOf(out)).toEqual(
			figuresFrom(details(15_000_000), DEFAULT_OPTIONS),
		);
		const b = breakdown(details(15_000_000), DEFAULT_OPTIONS);
		expect([
			out.employer.epf.sen,
			out.employer.socso.sen,
			out.employer.eis.sen,
		]).toEqual([b.epf.employer, b.socso.employer, b.eis.employer]);
		// By hand, from the rules: EPF 11% and 23% rounded up to the ringgit, SOCSO and EIS at their
		// ceilings, and PCB on the 28% band: (1,800,000 - 13,000 - 600,000) x 28% + 136,400, over 12, cut to
		// the sen and rounded up to the next 5 sen.
		expect(out.epf.sen).toBe(1_650_000);
		expect(out.employer.epf.sen).toBe(1_800_000);
		expect(out.socso.sen).toBe(7440);
		expect(out.eis.sen).toBe(1190);
		expect(out.pcb.sen).toBe(3_906_335);
		expect(out.epf.reasons).toEqual(["above-20000"]);
		expect(out.socso.reasons).toEqual(["ceiling"]);
		expect(out.eis.reasons).toEqual(["ceiling"]);
		expect(out.warnings).toEqual([
			{ id: "no-page-link", text: toolEn.WARNINGS.noPageLink(10_000_000) },
		]);
		expect(out.warnings[0].text).toContain("up to RM\u00a0100,000");
		expect(out.link).toBeNull();
	});

	it("uses the last tax band, open above RM2,000,000 a year, up to RM10,000,000 a month", async () => {
		// RM200,000: (2,400,000 - 13,000 - 2,000,000) x 30% + 528,400, over 12, up to the
		// next 5 sen.
		const at = await call({ gross: 200000, age: 30, status: "single" });
		expect(at.pcb.sen).toBe(5_370_835);
		for (const gross of [100000.01, 200000, "10000000", 10000000]) {
			const out = await call({
				gross,
				age: 45,
				status: "married",
				spouse: "not-working",
				kids: 2,
			});
			const salary = Math.round(Number(gross) * 100);
			const d: Details = {
				salary,
				otherPay: [],
				age: 45,
				status: "married-spouse-not-working",
				children: 2,
			};
			expect(figuresOf(out)).toEqual(figuresFrom(d, DEFAULT_OPTIONS));
			expect(Number.isSafeInteger(out.pcb.sen)).toBe(true);
			expect(out.warnings.map((w) => w.id)).toEqual(["no-page-link"]);
			expect(out.link).toBeNull();
		}
	});

	it("at RM100,000 exactly has no warning and a link", async () => {
		const out = await call({ gross: 100000, age: 30, status: "single" });
		expect(out.warnings).toEqual([]);
		expect(out.link?.startsWith(`${ORIGIN}/go/salary#`)).toBe(true);
	});

	it("gives the warning in Malay, with the same id and figures", async () => {
		const args = { gross: 150000, age: 30, status: "single" };
		const out = await call({ ...args, language: "ms" });
		expect(out.warnings).toEqual([
			{ id: "no-page-link", text: toolMs.WARNINGS.noPageLink(10_000_000) },
		]);
		expect(out.warnings[0].text).toContain("sehingga RM\u00a0100,000");
		expect(figuresOf(out)).toEqual(figuresOf(await call(args)));
		expect(out.link).toBeNull();
	});
});

describe("a spouse sent with a status other than married (warn or reject, ADR-0010)", () => {
	it.each([
		["single", "working"],
		["divorced-or-widowed", "working"],
	] as const)(
		"%s with spouse %s: left out, with a warning, the same figures and link",
		async (status, spouse) => {
			const args = {
				gross: 8000,
				age: 30,
				status,
				...(status !== "single" && { kids: 2 }),
			};
			const without = await call(args);
			const out = await call({ ...args, spouse });
			expect(figuresOf(out)).toEqual(figuresOf(without));
			expect(out.notes).toEqual(without.notes);
			expect(out.warnings).toEqual([
				{ id: "spouse-ignored", text: toolEn.WARNINGS.spouseIgnored },
			]);
			expect(out.link).toBe(without.link);
			expect(out.link).not.toContain("spouse");
		},
	);

	it("gives the warning in Malay", async () => {
		const out = await call({ ...BASIC, spouse: "working", language: "ms" });
		expect(out.warnings).toEqual([
			{ id: "spouse-ignored", text: toolMs.WARNINGS.spouseIgnored },
		]);
		expect(figuresOf(out)).toEqual(figuresOf(await call(BASIC)));
		expect(out.link).not.toContain("spouse");
	});

	it.each(["single", "divorced-or-widowed"] as const)(
		"%s with spouse not-working: refused at spouse, without echoing a value",
		async (status) => {
			const client = await connect("modern");
			const result = await client.callTool({
				name: "salary_breakdown",
				arguments: {
					gross: 8123.45,
					age: 30,
					status,
					spouse: "not-working",
				},
			});
			await client.close();
			expect(result.isError).toBe(true);
			expect(result.structuredContent).toBeUndefined();
			const text = JSON.stringify(result);
			expect(text).toContain(
				"spouse: working or not-working, required when status is married, and not-working only when status is married",
			);
			for (const value of ["8123", status]) expect(text).not.toContain(value);
		},
	);

	it("refuses not-working because a married reading would change the tax", async () => {
		// RM8,000 in 2026: single (Category 1) against married with a spouse who doesn't work
		// (Category 2, with the RM4,000 spouse relief). Guessing either would be wrong for someone.
		const single = await call({ ...BASIC, year: 2026 });
		const married = await call({
			...BASIC,
			status: "married",
			spouse: "not-working",
			year: 2026,
		});
		expect(single.pcb.sen).toBe(51_420);
		expect(married.pcb.sen).toBe(45_085);
	});

	it("puts the warnings in a fixed order when several apply", async () => {
		const out = await call({
			gross: 150000,
			age: 30,
			status: "single",
			spouse: "working",
			year: 2030,
		});
		expect(out.warnings.map((w) => w.id)).toEqual([
			"year-not-available",
			"no-page-link",
			"spouse-ignored",
		]);
	});

	it("still refuses a value it doesn't know, even when it would be left out", async () => {
		const client = await connect("modern");
		const result = await client.callTool({
			name: "salary_breakdown",
			arguments: { ...BASIC, spouse: "sometimes" },
		});
		await client.close();
		expect(result.isError).toBe(true);
		const text = JSON.stringify(result);
		expect(text).toContain("spouse:");
		expect(text).not.toContain("sometimes");
	});
});
