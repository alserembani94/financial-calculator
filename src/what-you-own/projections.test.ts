// Which basis each What you own entry projects on, and its projection (#316; decision #278).

import { describe, expect, it } from "vitest";
import { LATEST_YEAR } from "#/breakdown";
import { DIVIDEND_SCENARIOS, INFLATION_BP } from "#/projection/data";
import { ASNB_CLASS_B_RANGE, SCHEME_RECORDS } from "#/projection/schemes";
import type { EpfItem, Item } from "./index";
import {
	basisOf,
	entryProjection,
	epfYearly,
	isProjectable,
	type ProjectionSettings,
	projectionYears,
	withEpfAge,
} from "./projections";

const RM = (ringgit: number) => Math.round(ringgit * 100);
const settings: ProjectionSettings = {
	age: 30,
	ageFrom: "salary",
	retirementAge: 60,
	inflation: INFLATION_BP,
	savings: "conventional",
	details: null,
	rulesYear: LATEST_YEAR,
};
const item = (fields: Partial<Item> & Pick<Item, "kind">): Item =>
	({ id: 1, name: "", asAt: "2026-12", value: RM(10_000), ...fields }) as Item;
const epf = (fields: Partial<EpfItem> = {}): EpfItem => ({
	id: 9,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	enteredOn: "2026-12-01",
	epf: { persaraan: RM(30_000), sejahtera: RM(10_000), fleksibel: RM(2_000) },
	...fields,
});

describe("which kinds project, and on what", () => {
	it("schemes and bank savings on their own record; EPF on its dividend record", () => {
		for (const kind of ["bank", "asnb", "th", "sspn"] as const)
			expect(basisOf(item({ kind }))).toEqual({
				basis: "record",
				record: kind,
				classB: false,
			});
		expect(basisOf(epf())).toEqual({
			basis: "record",
			record: "epf",
			classB: false,
		});
	});

	it("ASNB's Class B answer picks the after-zakat range", () => {
		const p = entryProjection(
			item({ kind: "asnb", classB: true }),
			settings,
			30,
		);
		expect(p?.state).toBe("projected");
		if (p?.state !== "projected") return;
		expect(p.on).toEqual({ basis: "record", record: "asnb", classB: true });
		expect(p.projection.low.rate).toBe(ASNB_CLASS_B_RANGE.lowest);
		expect(p.projection.high.rate).toBe(ASNB_CLASS_B_RANGE.highest);
		const full = entryProjection(item({ kind: "asnb" }), settings, 30);
		if (full?.state !== "projected") throw new Error("not projected");
		expect(full.projection.median.rate).toBe(SCHEME_RECORDS.asnb.range.median);
		expect(p.projection.median.todaysMoney).toBeLessThan(
			full.projection.median.todaysMoney,
		);
	});

	it("the person's own rate replaces any record, and without it a market item waits for one", () => {
		expect(basisOf(item({ kind: "th", ownRate: 400 }))).toEqual({
			basis: "own",
			rate: 400,
		});
		expect(basisOf(epf({ ownRate: 250 }))).toEqual({ basis: "own", rate: 250 });
		for (const kind of ["prs", "otherinvest"] as const) {
			expect(entryProjection(item({ kind }), settings, 30)).toEqual({
				state: "needs-rate",
			});
			expect(basisOf(item({ kind, ownRate: -300 }))).toEqual({
				basis: "own",
				rate: -300,
			});
		}
		const units = {
			id: 2,
			kind: "unittrust",
			name: "",
			asAt: "2026-12",
			units: "1000",
			price: "1.5",
		} as const;
		expect(entryProjection(units, settings, 30)).toEqual({
			state: "needs-rate",
		});
		const own = entryProjection({ ...units, ownRate: 600 }, settings, 30);
		expect(own?.state === "projected" && own.projection.basis).toBe("own");
	});

	it("a fixed deposit on its own rate, and without one it waits", () => {
		expect(basisOf(item({ kind: "fd", rate: 385 }))).toEqual({
			basis: "deposit",
			rate: 385,
		});
		expect(entryProjection(item({ kind: "fd" }), settings, 30)).toEqual({
			state: "needs-rate",
		});
	});

	it("never property, vehicles or other things", () => {
		for (const kind of ["property", "vehicle", "other"] as const) {
			expect(isProjectable(kind)).toBe(false);
			expect(entryProjection(item({ kind }), settings, 30)).toBeNull();
		}
	});
});

describe("the figures", () => {
	it("at 0 years is a scheme's value as typed", () => {
		const p = entryProjection(item({ kind: "sspn" }), settings, 0);
		expect(p?.state === "projected" && p.projection.median.todaysMoney).toBe(
			RM(10_000),
		);
	});

	it("bank savings fall in today's money: the record's highest is below inflation", () => {
		const p = entryProjection(item({ kind: "bank" }), settings, 30);
		if (p?.state !== "projected") throw new Error("not projected");
		expect(p.projection.belowInflation).toBe(true);
		expect(p.projection.high.todaysMoney).toBeLessThan(RM(10_000));
	});

	it("EPF: every account, the voluntary amount, and with a salary saved its contributions", () => {
		const accountsOnly = entryProjection(epf(), settings, 30);
		if (accountsOnly?.state !== "projected") throw new Error("not projected");
		expect(accountsOnly.withSalary).toBe(false);
		expect(accountsOnly.projection.low.rate).toBe(
			DIVIDEND_SCENARIOS.conventional.lowest,
		);
		const voluntary = entryProjection(
			epf({ monthly: RM(100), route: "topup" }),
			settings,
			30,
		);
		if (voluntary?.state !== "projected") throw new Error("not projected");
		expect(voluntary.projection.median.todaysMoney).toBeGreaterThan(
			accountsOnly.projection.median.todaysMoney,
		);
		const withSalary = {
			...settings,
			details: {
				salary: RM(5000),
				otherPay: [],
				age: 30,
				status: "single" as const,
				children: 0,
			},
		};
		const yearly = epfYearly(withSalary, 30);
		expect(yearly).toHaveLength(30);
		// RM 5,000 a month: 11% employee and 13% employer (RM 5,000 or less), 12 months.
		expect(yearly?.[0]).toBe(RM(5000 * 0.24 * 12));
		const salaried = entryProjection(epf(), withSalary, 30, yearly);
		if (salaried?.state !== "projected") throw new Error("not projected");
		expect(salaried.withSalary).toBe(true);
		expect(salaried.projection.median.todaysMoney).toBeGreaterThan(
			accountsOnly.projection.median.todaysMoney,
		);
		expect(epfYearly(settings, 30)).toBeNull();
	});

	it("EPF: i-Simpan, or no route, counts up to EPF's yearly limit, RM 100,000.00; i-Topup as entered (#445)", () => {
		const median = (item: EpfItem, at = settings) => {
			const p = entryProjection(item, at, 30);
			if (p?.state !== "projected") throw new Error("not projected");
			return { at: p.projection.median.todaysMoney, capped: p.yearCapped };
		};
		// RM 120,000.00 and RM 100,000.08 a year by i-Simpan both project as RM 100,000.00 a year:
		// between RM 99,999.96 and RM 100,000.08 a year by i-Topup.
		const past = median(epf({ monthly: RM(10_000), route: "simpan" }));
		expect(past.capped).toBe(true);
		expect(median(epf({ monthly: 833_334, route: "simpan" }))).toEqual(past);
		const under = median(epf({ monthly: 833_333, route: "simpan" }));
		expect(under.capped).toBe(false);
		expect(under.at).toBe(median(epf({ monthly: 833_333, route: "topup" })).at);
		expect(past.at).toBeGreaterThan(under.at);
		expect(past.at).toBeLessThan(
			median(epf({ monthly: 833_334, route: "topup" })).at,
		);
		const entered = median(epf({ monthly: RM(10_000), route: "topup" }));
		expect(entered.capped).toBe(false);
		expect(entered.at).toBeGreaterThan(past.at);
		expect(median(epf({ monthly: RM(10_000), route: undefined }))).toEqual(
			past,
		);
		// From 75 nothing voluntary goes in, so nothing is held back.
		const at75 = { ...settings, age: 75, retirementAge: 100 };
		expect(
			entryProjection(epf({ monthly: RM(10_000), route: "simpan" }), at75, 25),
		).toMatchObject({ yearCapped: false });
		expect(entryProjection(epf(), settings, 30)).toMatchObject({
			yearCapped: false,
		});
	});

	it("EPF on Syariah savings uses the Syariah record", () => {
		const p = entryProjection(epf(), { ...settings, savings: "syariah" }, 10);
		expect(p?.state === "projected" && p.projection.high.rate).toBe(
			DIVIDEND_SCENARIOS.syariah.highest,
		);
	});
});

describe("years", () => {
	it("from the saved age to 60; none without an age or from 60", () => {
		expect(projectionYears(settings)).toBe(30);
		expect(projectionYears({ ...settings, age: null })).toBeNull();
		expect(projectionYears({ ...settings, age: 60 })).toBeNull();
	});
});

describe("the age without a salary saved (CR316-7; decision #280, 12)", () => {
	const none: ProjectionSettings = { ...settings, age: null, ageFrom: null };
	it("takes the age given in EPF's form when Salary has none", () => {
		const s = withEpfAge(none, [item({ kind: "asnb" }), epf({ age: 37 })]);
		expect(s).toMatchObject({ age: 37, ageFrom: "epf", details: null });
		expect(projectionYears(s)).toBe(23);
		// No salary, so EPF projects on its accounts alone and says so.
		const p = entryProjection(epf({ age: 37 }), s, 23, epfYearly(s, 23));
		expect(p?.state === "projected" && p.withSalary).toBe(false);
		// Items that don't depend on salary still project.
		expect(entryProjection(item({ kind: "asnb" }), s, 23)?.state).toBe(
			"projected",
		);
	});

	it("keeps Salary's age when there is one, and stays without an age when neither has one", () => {
		expect(withEpfAge(settings, [epf({ age: 45 })])).toBe(settings);
		expect(withEpfAge(none, [epf()])).toBe(none);
		expect(withEpfAge(none, [item({ kind: "asnb" })])).toBe(none);
	});
});
