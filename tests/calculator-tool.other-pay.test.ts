// Allowances, overtime and commission sent to the calculator tool: what it takes, what it gives
// back, and when it refuses. What each deduction counts is tested in other-pay.test.ts.

import { describe, expect, it } from "vitest";
import { readLink } from "../src/prefill/link";
import { KINDS, openingTyped } from "../src/salary/other-pay-form";
import { BASIC, call, connect } from "./calculator-tool-setup";

const AT_5000 = { gross: 5000, age: 30, status: "single", year: 2026 } as const;
const overtime = (amount: number | string) => ({ kind: "overtime", amount });
const commission = (amount: number) => ({ kind: "commission", amount });
const allowance = (
	kind: string,
	amount: number,
	epf: boolean,
	taxed: boolean,
) => ({ kind, amount, epf, taxed });

/** The refusal's text for arguments the tool doesn't take. */
async function refusal(args: Record<string, unknown>): Promise<string> {
	const client = await connect("modern");
	const result = await client.callTool({
		name: "salary_breakdown",
		arguments: args,
	});
	await client.close();
	expect(result.isError).toBe(true);
	expect(result.structuredContent).toBeUndefined();
	return JSON.stringify(result);
}

describe("other pay in the breakdown", () => {
	it("matches LHDN's 2026 calculator for every kind but meal and parking", async () => {
		// "all-married-2-children" in docs/research/data/pcb-verification-cases.json.
		const out = await call({
			gross: 6000,
			age: 30,
			status: "married",
			spouse: "not-working",
			kids: 2,
			year: 2026,
			otherPay: [
				overtime(650),
				commission(900),
				allowance("allowance", 300, true, true),
				allowance("travel", 800, false, false),
				allowance("childcare", 450, false, false),
			],
		});
		expect(out.pcb.sen).toBe(45_400);
		expect(out.epf.sen).toBe(79_200);
		expect(out.grossSalary.sen).toBe(600_000);
		expect(out.totalPay.sen).toBe(910_000);
		expect(out.takeHome.sen).toBe(910_000 - out.totalDeductions.sen);
		expect(out.employerCost.sen).toBe(
			910_000 +
				out.employer.epf.sen +
				out.employer.socso.sen +
				out.employer.eis.sen,
		);
	});

	it("lists each in the order sent, with what isn't deducted from it", async () => {
		const out = await call({
			...AT_5000,
			otherPay: [
				overtime("300.50"),
				allowance("travel", 800, false, false),
				allowance("meal", 200, true, false),
				allowance("allowance", 100, true, true),
				allowance("allowance", 50, false, true),
			],
		});
		expect(
			out.otherPay.map(({ kind, name, sen, basis }) => [
				kind,
				name,
				sen,
				basis,
			]),
		).toEqual([
			["overtime", "Overtime", 30_050, "No EPF"],
			[
				"travel",
				"Travel allowance",
				80_000,
				"No EPF, SOCSO or EIS. Taxed above RM\u00a0500.00",
			],
			["meal", "Meal allowance", 20_000, "Not taxed"],
			["allowance", "Allowance", 10_000, undefined],
			["allowance", "Allowance", 5_000, "No EPF, SOCSO or EIS"],
		]);
		expect(out.epf.basis).toBe("11% of RM\u00a05,300.00, the pay EPF counts");
	});

	it("gives the take-home in a month without overtime and commission, allowances kept", async () => {
		// By hand on RM5,000: with RM300 of overtime PCB is RM130.50 and take-home RM4,543.40
		// (other-pay.test.ts); without it, 5,000 - 550 - 71.80 - 110.
		const out = await call({ ...AT_5000, otherPay: [overtime(300)] });
		expect(out.takeHome.sen).toBe(454_340);
		expect(out.withoutOvertimeAndCommission).toEqual({
			takeHome: { sen: 426_820, text: "RM\u00a04,268.20" },
			difference: { sen: 27_520, text: "RM\u00a0275.20" },
		});
		const meal = allowance("meal", 200, true, false);
		const fixed = await call({ ...AT_5000, otherPay: [meal] });
		expect(fixed).not.toHaveProperty("withoutOvertimeAndCommission");
		const both = await call({ ...AT_5000, otherPay: [meal, commission(400)] });
		expect(both.withoutOvertimeAndCommission?.takeHome).toEqual(fixed.takeHome);
	});

	it("says it's a usual month, and counts it all for zakat", async () => {
		// 4,200 x 12 = 50,400 - 12,000 - 3,960 EPF = 34,440, x 2.5% = 861 a year.
		const out = await call({
			...AT_5000,
			gross: 3000,
			zakat: true,
			otherPay: [allowance("meal", 1200, false, false)],
		});
		expect(out.assumptions).toEqual([
			"The same pay every month, January to December.",
			"Your other pay as you entered it, for a usual month. No bonus.",
			"A private-sector job with one employer.",
			"PCB may turn out lower once your reliefs are counted when you file.",
		]);
		expect(out.zakat?.annual.sen).toBe(86_100);
		expect(out.zakat?.appliesTo).toContain("on your total pay");
		const none = await call({
			...AT_5000,
			gross: 2000,
			zakat: true,
			otherPay: [allowance("meal", 100, false, false)],
		});
		expect(none.zakat?.basis).toContain("of your year's pay");
	});

	it("is empty when none is sent, or an empty list is", async () => {
		const without = await call(BASIC);
		expect(without.otherPay).toEqual([]);
		expect(without.totalPay).toEqual(without.grossSalary);
		expect(await call({ ...BASIC, otherPay: [] })).toEqual(without);
	});

	it("reads in Malay", async () => {
		const out = await call({
			...AT_5000,
			zakat: true,
			language: "ms",
			otherPay: [allowance("travel", 800, false, false), overtime(300)],
		});
		expect(out.otherPay.map(({ name, basis }) => [name, basis])).toEqual([
			[
				"Elaun perjalanan",
				"Tiada KWSP, PERKESO dan SIP. Dikenakan cukai bagi jumlah melebihi RM\u00a0500.00",
			],
			["Kerja lebih masa", "Tiada KWSP"],
		]);
		expect(out.assumptions.slice(0, 2)).toEqual([
			"Jumlah gaji yang sama setiap bulan, Januari hingga Disember.",
			"Elaun dan bayaran tambahan seperti yang anda masukkan, untuk bulan biasa. Tiada bonus.",
		]);
		expect(out.zakat?.appliesTo).toContain("zakat atas jumlah gaji anda");
		expect(out.warnings).toEqual([
			{
				id: "link-salary-only",
				text: "Pautan ini membuka halaman Gaji dengan gaji ini sahaja, tanpa elaun dan bayaran tambahan, jadi angkanya berbeza daripada angka di sini. Elaun dan bayaran tambahan boleh ditambah di halaman itu, sehingga RM\u00a0100,000 setiap satu.",
			},
		]);
	});
});

describe("the link with other pay", () => {
	it("opens the salary alone, with a warning that says so", async () => {
		const out = await call({ ...AT_5000, otherPay: [overtime(300)] });
		const read = readLink(new URL(out.link ?? "").hash);
		expect(read).toMatchObject({ kind: "values", values: { salary: 500_000 } });
		expect(out.link).toBe((await call(AT_5000)).link);
		expect(out.warnings).toEqual([
			{
				id: "link-salary-only",
				text: "The link opens this salary without the other pay, so its figures differ from these. On the Salary page, other pay can be added under the salary, up to RM\u00a0100,000 each.",
			},
		]);
	});

	it("is null above the page's limit, with that warning alone", async () => {
		const out = await call({
			...AT_5000,
			gross: 150_000,
			otherPay: [overtime(300)],
		});
		expect(out.link).toBeNull();
		expect(out.warnings.map(({ id }) => id)).toEqual(["no-page-link"]);
	});
});

describe("a salary of RM0", () => {
	it("is taken with other pay, for someone paid by commission alone", async () => {
		const out = await call({
			...AT_5000,
			gross: 0,
			otherPay: [commission(5000)],
		});
		expect(out.takeHome).toEqual((await call(AT_5000)).takeHome);
		expect(out.withoutOvertimeAndCommission?.takeHome.sen).toBe(0);
		// The minimum wage is then for the commission (Minimum Wages Order 2024, para 3(2)).
		expect(out.warnings.map(({ id }) => id)).toEqual(["link-salary-only"]);
		const low = await call({
			...AT_5000,
			gross: 0,
			otherPay: [commission(1699.99), overtime(500)],
		});
		expect(low.warnings.map(({ id }) => id)).toEqual([
			"below-minimum-wage",
			"link-salary-only",
		]);
	});

	it("is refused without any", async () => {
		expect(await refusal({ ...BASIC, gross: 0, otherPay: [] })).toContain(
			"gross: the monthly gross salary",
		);
	});
});

it("stays a whole number of sen with every amount at its most", async () => {
	const most = 10_000_000;
	const out = await call({
		...AT_5000,
		gross: most,
		otherPay: [
			overtime(most),
			commission(most),
			...["travel", "meal", "parking", "childcare"].map((kind) =>
				allowance(kind, most, true, true),
			),
			...Array(5).fill(allowance("allowance", most, true, true)),
		],
	});
	expect(out.totalPay.sen).toBe(12_000_000_000);
	// 1,440,000,000 - 13,000 - 2,000,000 at 30%, + 528,400, over 12, up to the next 5 sen.
	expect(out.pcb.sen).toBe(3_599_370_835);
});

describe("other pay it refuses, naming the field and never the value", () => {
	const meal = allowance("meal", 777, true, false);
	it.each<[string, unknown, string]>([
		["an allowance with no EPF answer", [{ ...meal, epf: undefined }], "epf"],
		[
			"an allowance with no tax answer",
			[{ ...meal, taxed: undefined }],
			"taxed",
		],
		["overtime with an EPF answer", [{ ...overtime(777), epf: false }], "epf"],
		[
			"commission with a tax answer",
			[{ ...commission(777), taxed: true }],
			"taxed",
		],
		["a bonus", [{ kind: "bonus", amount: 777 }], "kind"],
		["RM0", [overtime(0)], "amount"],
		["a minus amount", [overtime(-777)], "amount"],
		["three decimal places", [overtime("777.777")], "amount"],
		["more than the most", [overtime(10_000_000.01)], "amount"],
		["no amount", [{ kind: "overtime" }], "amount"],
	])("%s", async (_, otherPay, field) => {
		const text = await refusal({ ...BASIC, otherPay });
		expect(text).toContain(`otherPay.0.${field}: `);
		expect(text).not.toMatch(/777|bonus|10000000\.01/);
	});

	it.each<[string, unknown]>([
		["two of a kind there's one of", [meal, meal]],
		["six other allowances", Array(6).fill({ ...meal, kind: "allowance" })],
		["one that isn't a list", meal],
	])("%s", async (_, otherPay) => {
		const text = await refusal({ ...BASIC, otherPay });
		expect(text).toContain("otherPay: a list of");
		expect(text).toContain("up to 5 of kind allowance");
		expect(text).not.toContain("777");
	});

	it("something that isn't an object, saying what it takes", async () => {
		const text = await refusal({ ...BASIC, otherPay: [777] });
		expect(text).toContain("otherPay.0: an object with a kind and an amount");
		expect(text).not.toContain("777");
	});

	it("a very long list, in a short answer", async () => {
		const text = await refusal({ ...BASIC, otherPay: Array(2500).fill({}) });
		expect(text).toContain("otherPay: a list of");
		expect(text.length).toBeLessThan(1000);
	});

	it("a name, which the tool has no use for", async () => {
		const text = await refusal({
			...BASIC,
			otherPay: [{ ...meal, name: "Canteen" }],
		});
		expect(text).toMatch(/name/);
		expect(text).not.toMatch(/Canteen|777/);
	});
});

it("tells the assistant the same usual answers as the Salary page's form", async () => {
	const client = await connect("modern");
	const { tools } = await client.listTools();
	await client.close();
	const list = tools[0].inputSchema.properties?.otherPay as {
		items: { properties: Record<string, { description: string }> };
	};
	const { epf, taxed } = list.items.properties;
	const allowances = KINDS.filter(
		(kind) => kind !== "overtime" && kind !== "commission",
	);
	const answering = (key: "epf" | "taxed", answer: boolean) =>
		allowances.filter((kind) => openingTyped(kind)[key] === answer);
	expect(answering("epf", false)).toEqual(["travel"]);
	expect(taxed.description).toContain(
		"official duties, up to RM\u00a0500 a month",
	);
	expect(taxed.description).toContain("up to 12, up to RM\u00a0250 a month");
	expect(epf.description).toContain("is true, and false for travel:");
	expect(answering("taxed", true)).toEqual(["travel", "allowance"]);
	expect(answering("taxed", false)).toEqual(["meal", "parking", "childcare"]);
	expect(taxed.description).toContain(
		"is true for travel and allowance, and false for meal, parking and childcare:",
	);
});
