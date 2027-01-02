// The Tax relief working-out, relief by relief (#297, #328): shared limits, sub-limits and what
// changes from year to year, worked by hand.

import { describe, expect, it } from "vitest";
import { type Details, YEARS } from "#/breakdown";
import { CONFIG } from "#/breakdown/data";
import {
	countsIn,
	fromSalary,
	inYear,
	limitsUsed,
	placeIn,
	workOut,
} from "./calculate";
import { RELIEF_LISTS, reliefFor, type YearReliefs } from "./reliefs";
import type { PaidEntry } from "./storage";
import { OPTIONS, PLAIN, paid, single } from "./test/calculate-setup";

describe("s.49: voluntary EPF shares the EPF relief, then life insurance's (#297.1)", () => {
	it("with the salary's EPF already at RM4,000, voluntary EPF all goes into life insurance's RM3,000", () => {
		// RM6,000 a month: EPF RM7,920 a year, so the EPF relief's RM4,000 is full.
		const from = { ...fromSalary(single(600_000), OPTIONS, 2026), socsoEis: 0 };
		const voluntary = paid("voluntaryEpf", 200_000);
		const year = workOut(from, [voluntary]);
		expect(year.limits).toEqual([
			{
				relief: "lifeInsurance",
				cap: 300_000,
				used: 200_000,
				over: 0,
				fromSalary: 0,
				entries: [],
				spilled: 200_000,
				sharedCap: 700_000,
				...PLAIN,
			},
			{
				relief: "voluntaryEpf",
				cap: 400_000,
				used: 400_000,
				over: 0,
				fromSalary: 400_000,
				entries: [voluntary],
				spilled: 0,
				sharedCap: 700_000,
				...PLAIN,
				fromSalaryOf: "epf",
			},
		]);
		expect(year.added).toBe(200_000);
		// RM57,000 chargeable: RM1,500 + 11% of RM7,000.
		expect(year.taxAfter).toBe(227_000);
	});

	it("with life insurance entered too, the two share RM3,000, and above it isn't counted", () => {
		const from = { ...fromSalary(single(600_000), OPTIONS, 2026), socsoEis: 0 };
		const year = workOut(from, [
			paid("voluntaryEpf", 200_000, 1),
			paid("lifeInsurance", 200_000, 2),
		]);
		const life = year.limits.find((l) => l.relief === "lifeInsurance");
		expect(life).toMatchObject({
			used: 300_000,
			over: 100_000,
			spilled: 200_000,
			sharedCap: 700_000,
		});
		expect(year.added).toBe(300_000);
		// Never more than the RM7,000 the two limits make together.
		expect(year.counted.epf.used + year.added).toBe(700_000);
		expect(year.taxAfter).toBe(
			workOut(from, [paid("lifeInsurance", 300_000)]).taxAfter,
		);
	});

	it("with the salary's EPF under RM4,000, voluntary EPF fills the EPF relief first, then spills", () => {
		// RM2,000 a month: the salary's EPF uses part of the RM4,000.
		const from = { ...fromSalary(single(200_000), OPTIONS, 2026), socsoEis: 0 };
		const epf = from.employeeEpf * 12;
		expect(epf).toBeLessThan(400_000);
		const room = 400_000 - epf;
		const year = workOut(from, [paid("voluntaryEpf", room + 64_000)]);
		expect(year.limits.find((l) => l.relief === "voluntaryEpf")).toMatchObject({
			used: 400_000,
			fromSalary: epf,
		});
		expect(year.limits.find((l) => l.relief === "lifeInsurance")).toMatchObject(
			{
				used: 64_000,
				spilled: 64_000,
			},
		);
		expect(year.added).toBe(room + 64_000);
	});

	it("voluntary EPF within the room left counts in full, with nothing spilled", () => {
		const from = { ...fromSalary(single(200_000), OPTIONS, 2025), socsoEis: 0 };
		const year = workOut(from, [paid("voluntaryEpf", 50_000)]);
		expect(year.limits).toEqual([
			expect.objectContaining({
				relief: "voluntaryEpf",
				used: from.employeeEpf * 12 + 50_000,
				sharedCap: null,
			}),
		]);
		expect(year.added).toBe(50_000);
	});

	it("without a salary, voluntary EPF has the whole RM4,000, then life insurance's RM3,000, then no more", () => {
		const limits = limitsUsed(2026, [paid("voluntaryEpf", 800_000)], 0);
		expect(limits).toEqual([
			expect.objectContaining({
				relief: "lifeInsurance",
				used: 300_000,
				over: 100_000,
				spilled: 400_000,
			}),
			expect.objectContaining({
				relief: "voluntaryEpf",
				used: 400_000,
				fromSalary: 0,
			}),
		]);
	});
});

// CR327-3: the EPF relief's limit is read twice, by Salary (CONFIG's `epfRelief`, for the salary's
// EPF) and by the year file's `epf` row (voluntary EPF's room). A data update to one alone would
// count EPF twice or lose it, so each year ties the two.
describe("the EPF relief's limit, one figure in each year", () => {
	for (const year of YEARS)
		it(`${year}: voluntary EPF's limit is Salary's EPF relief, and it overflows into life insurance's`, () => {
			const epf = reliefFor(year, "voluntaryEpf");
			expect(epf?.cap).toBe(CONFIG[year].epfRelief);
			expect(epf?.overflow?.into).toBe("lifeInsurance");
			expect(epf?.overflow?.cap).toBe(reliefFor(year, "lifeInsurance")?.cap);
		});
});

describe("other reliefs, sub-limits and year changes (#328)", () => {
	const kindOf = (
		relief: PaidEntry["relief"],
		kind: NonNullable<PaidEntry["kind"]>,
		amount: number,
		id: number,
	): PaidEntry => ({ ...paid(relief, amount, id), kind });
	const plain2026 = () => ({
		...fromSalary(single(600_000), OPTIONS, 2026),
		socsoEis: 0,
	});

	it("golden: medical with dental above its RM1,000 sub-limit: RM10,000 counts, RM1,440 tax", () => {
		const entries = [
			kindOf("medical", "dental", 150_000, 1),
			kindOf("medical", "vaccination", 80_000, 2),
			kindOf("medical", "seriousDisease", 900_000, 3),
		];
		const year = workOut(plain2026(), entries);
		// Dental counts RM1,000 of RM1,500; with the rest, RM10,800 against the RM10,000 limit.
		expect(year.limits).toEqual([
			expect.objectContaining({
				relief: "medical",
				cap: 1_000_000,
				used: 1_000_000,
				over: 50_000 + 80_000,
				subLimits: [
					{ kind: "vaccination", cap: 100_000, used: 80_000, over: 0 },
					{ kind: "dental", cap: 100_000, used: 100_000, over: 50_000 },
				],
			}),
		]);
		// RM49,000 chargeable: RM600 on the first RM35,000, then 6% of RM14,000.
		expect(year.taxAfter).toBe(144_000);
	});

	it("each sub-limit is the year file's: check-ups, parents' check-ups, up-skilling, a child's learning disability", () => {
		for (const year of YEARS) {
			const limits = limitsUsed(
				year,
				[
					kindOf("medical", "checkupMentalHealthTests", 300_000, 1),
					kindOf("medical", "learningDisabilityChild", 5_000_000, 2),
					kindOf("parentsMedical", "parentsFullCheckupVaccination", 150_000, 3),
					kindOf("educationSelf", "upskilling", 250_000, 4),
					kindOf(
						"educationSelf",
						year === 2027 ? "recognisedCourse" : "coursePostgraduate",
						600_000,
						5,
					),
				],
				0,
			);
			const sub = (relief: string, kind: string) =>
				limits
					.find((l) => l.relief === relief)
					?.subLimits.find((s) => s.kind === kind);
			expect(sub("medical", "checkupMentalHealthTests")?.used).toBe(100_000);
			expect(sub("medical", "learningDisabilityChild")?.cap).toBe(
				year === 2025 ? 600_000 : 1_000_000,
			);
			expect(sub("parentsMedical", "parentsFullCheckupVaccination")).toEqual({
				kind: "parentsFullCheckupVaccination",
				cap: 100_000,
				used: 100_000,
				over: 50_000,
			});
			// RM3,000 from 2027 (Act 890), so all RM2,500 counts.
			expect(sub("educationSelf", "upskilling")?.used).toBe(
				year === 2027 ? 250_000 : 200_000,
			);
			// That up-skilling and RM6,000 of a master's: RM7,000, the relief's own limit.
			const course = limits.find((l) => l.relief === "educationSelf");
			expect(course?.used).toBe(700_000);
			expect(course?.over).toBe(850_000 - 700_000);
			// The medical relief: RM1,000 of check-ups and the learning disability's sub-limit,
			// up to RM10,000 in all.
			expect(limits.find((l) => l.relief === "medical")?.used).toBe(
				year === 2025 ? 700_000 : 1_000_000,
			);
		}
	});

	it("an entry saved before kinds were asked counts against its relief's own limit", () => {
		const limits = limitsUsed(2026, [paid("medical", 1_200_000)], 0);
		expect(limits[0]).toMatchObject({ used: 1_000_000, subLimits: [] });
	});

	it("registered disabled (OKU), yes: RM7,000 once, however often answered; in PCB, so no refund from it", () => {
		const from = plain2026();
		const year = workOut(from, [
			paid("disabledSelf", 700_000, 1),
			paid("disabledSelf", 700_000, 2),
		]);
		expect(year.limits).toEqual([
			expect.objectContaining({
				relief: "disabledSelf",
				cap: 700_000,
				used: 700_000,
				over: 0,
				fixed: true,
			}),
		]);
		// RM52,000 chargeable: RM1,500 + 11% of RM2,000.
		expect(year.taxAfter).toBe(172_000);
		// Salary doesn't ask, so its PCB leaves it out; payroll counts it once the employer knows
		// (Du), without Form TP1. Counted in PCB here, so it never makes a refund on its own.
		expect(from.pcb).toBe(20_750);
		expect(year.pcbFrom).toBe("withoutTp1");
		expect(year.pcb).toBe(14_335);
		// Nothing back from the relief, nor from PCB's round-up to 5 sen (CR443-2).
		expect(year.refund).toBe(0);
	});

	it("a disabled spouse: RM6,000 only where spouse relief applies (a spouse at home)", () => {
		const at = (status: Details["status"]) =>
			workOut(
				{
					...fromSalary({ ...single(600_000), status }, OPTIONS, 2026),
					socsoEis: 0,
				},
				[paid("disabledSpouse", 600_000)],
			);
		const home = at("married-spouse-not-working");
		expect(home.limits[0]).toMatchObject({ used: 600_000, notApplied: false });
		expect(home.added).toBe(600_000);
		for (const status of [
			"single",
			"married-spouse-working",
			"divorced-or-widowed",
		] as const) {
			const none = at(status);
			expect(none.limits[0], status).toMatchObject({
				used: 0,
				notApplied: true,
				fixed: true,
			});
			expect(none.added).toBe(0);
			expect(none.pcbFrom).toBe("salary");
		}
		// Without a salary the page can't tell: listed as answered.
		expect(
			limitsUsed(2026, [paid("disabledSpouse", 600_000)], 0)[0],
		).toMatchObject({ used: 600_000, notApplied: false });
	});

	it("alimony shares the spouse relief's RM4,000 (s.47(3)): a spouse at home already uses it", () => {
		const alimony = paid("alimony", 300_000);
		const single2026 = workOut(plain2026(), [alimony]);
		expect(single2026.limits[0]).toMatchObject({
			relief: "alimony",
			cap: 400_000,
			used: 300_000,
			fromSalary: 0,
			fromSalaryOf: null,
		});
		// RM56,000 chargeable: RM1,500 + 11% of RM6,000.
		expect(single2026.taxAfter).toBe(216_000);
		expect(limitsUsed(2026, [paid("alimony", 500_000)], 0)[0]).toMatchObject({
			used: 400_000,
			over: 100_000,
		});
		const married = {
			...fromSalary(
				{ ...single(600_000), status: "married-spouse-not-working" },
				OPTIONS,
				2026,
			),
			socsoEis: 0,
		};
		const both = workOut(married, [alimony]);
		expect(both.limits[0]).toMatchObject({
			used: 400_000,
			over: 300_000,
			fromSalary: 400_000,
			fromSalaryOf: "spouse",
		});
		expect(both.added).toBe(0);
		expect(both.taxAfter).toBe(workOut(married).taxAfter);
	});

	it("alimony earns the spouse rebate at RM35,000 of chargeable income or less, outside category 2 (s.6A(2)(c), CR328-3)", () => {
		const at = (status: Details["status"], alimony: number, year = 2026) =>
			workOut(
				{
					...fromSalary(
						{ ...single(year === 2027 ? 450_000 : 425_000), status },
						OPTIONS,
						year as (typeof YEARS)[number],
					),
					socsoEis: 0,
					lindung: 0,
				},
				[paid("alimony", alimony)],
			);
		for (const year of YEARS) {
			// RM51,000 less RM9,000 yourself, RM4,000 EPF and RM3,000 alimony: RM35,000 exactly.
			// 2027: RM54,000 less RM12,000 yourself, and the same.
			// RM600 at rates, less the RM400 (yourself), less alimony's RM400, as far as the tax goes.
			const edge = at("single", 300_000, year);
			expect(edge.working.chargeable, String(year)).toBe(3_500_000);
			expect(edge.working.taxAtRates).toBe(60_000);
			expect(edge.alimonyRebate).toBe(20_000);
			expect(edge.taxAfter).toBe(0);
			expect(edge.working.rebates).toBe(60_000);
			expect(edge.working.rebateParts.personal).toBe("withSpouse");
			// Not in PCB: Salary's table has it for a spouse at home only.
			expect(edge.refund).toBe(edge.pcbYear);
			expect(at("divorced-or-widowed", 300_000, year).alimonyRebate).toBe(
				20_000,
			);
			// RM1 above RM35,000: no rebate at all.
			const above = at("single", 299_900, year);
			expect(above.working.chargeable).toBe(3_500_100);
			expect(above.alimonyRebate).toBe(0);
			expect(above.working.rebateParts.personal).toBeNull();
			// A spouse at home: one spouse rebate, already in Salary's table; alimony adds nothing.
			const home = at("married-spouse-not-working", 300_000, year);
			expect(home.alimonyRebate).toBe(0);
		}
		// Without alimony, nothing changes.
		const none = workOut({
			...fromSalary(single(425_000), OPTIONS, 2026),
			socsoEis: 0,
		});
		expect(none.alimonyRebate).toBe(0);
	});

	it("the OKU note follows the relief, not TP1: it has no TP1 item, so it's in PCB only once the employer knows (CR328-2)", () => {
		const from = plain2026();
		const oku = [paid("disabledSelf", 700_000)];
		expect(workOut(from, oku).disabledInPcb).toBe(true);
		const tp1 = workOut(from, oku, { tp1: "yes" });
		expect(tp1.pcbFrom).toBe("tp1");
		expect(tp1.disabledInPcb).toBe(true);
		expect(workOut(from, [], { tp1: "yes" }).disabledInPcb).toBe(false);
		// A disabled spouse that counts nothing (single) isn't in PCB either.
		expect(workOut(from, [paid("disabledSpouse", 600_000)]).disabledInPcb).toBe(
			false,
		);
	});

	it("tourist attractions are a relief in 2026 only: under 2025 they count nothing", () => {
		const tourism = paid("tourismAdmission", 50_000);
		expect(countsIn(2025, tourism)).toBe(false);
		expect(countsIn(2026, tourism)).toBe(true);
		expect(limitsUsed(2025, [tourism], 0)).toEqual([]);
		expect(limitsUsed(2026, [tourism], 0)[0]).toMatchObject({ used: 50_000 });
	});

	it("a kind a relief doesn't have that year isn't a relief there", () => {
		expect(countsIn(2026, { relief: "medical", kind: "upskilling" })).toBe(
			false,
		);
		expect(countsIn(2026, { relief: "medical", kind: "dental" })).toBe(true);
	});

	it("a kind that moved counts under its new relief (a list of its own: no year has a move yet)", () => {
		for (const year of YEARS) expect(RELIEF_LISTS[year].kindMoves).toEqual({});
		const real = RELIEF_LISTS[2026];
		const upskilling = reliefFor(2026, "educationSelf")?.kinds.find(
			(k) => k.id === "upskilling",
		);
		if (!upskilling) throw new Error("No up-skilling kind");
		const moved: YearReliefs = {
			...real,
			reliefs: real.reliefs.map((r) =>
				r.id === "lifestyle"
					? { ...r, kinds: [upskilling] }
					: r.id === "educationSelf"
						? { ...r, kinds: r.kinds.filter((k) => k.id !== "upskilling") }
						: r,
			),
			kindMoves: { upskilling: "lifestyle" },
		};
		const course = kindOf("educationSelf", "upskilling", 100_000, 1);
		expect(placeIn(moved, course)).toBe("lifestyle");
		const counted = inYear(2026, [course], moved);
		expect(counted).toEqual([{ ...course, relief: "lifestyle" }]);
		// The entry itself isn't changed.
		expect(course.relief).toBe("educationSelf");
		// Without the move, that list has no such kind under the course fees: not a relief.
		expect(placeIn({ ...moved, kindMoves: {} }, course)).toBeNull();
	});
});
