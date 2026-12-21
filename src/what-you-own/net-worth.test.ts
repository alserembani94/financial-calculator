// Net worth and the split by when money can be used (#312): the What you own calculation's totals
// by access group (EPF per account, PRS 70/30), what's owed from Commitments, net worth and the
// figure without EPF. Whole sen in and out, every figure worked by hand.

import { describe, expect, it } from "vitest";
import type { Line } from "#/commitments";
import { ACCESS_GROUPS } from "#/guides/savings-kinds";
import {
	ACCESS_ORDER,
	itemGroups,
	owedOn,
	PRS_LOCKED_PERCENT,
	prsLocked,
	whatYouOwn,
} from "./calculate";
import { EPF_ACCOUNT_MAX } from "./epf";
import {
	type EpfItem,
	type Item,
	KINDS,
	VALUE_MAX,
	type ValueItem,
} from "./index";

const value = (
	id: number,
	kind: ValueItem["kind"],
	sen: number,
): ValueItem => ({ id, kind, name: "", asAt: "2026-12", value: sen });
const epf = (
	accounts: EpfItem["epf"],
	more: Partial<EpfItem> = {},
): EpfItem => ({
	id: 99,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: accounts,
	enteredOn: "2026-12-01",
	...more,
});
const line = (
	id: number,
	kind: Line["kind"],
	amount: number,
	more: Partial<Line> = {},
): Line => ({ id, kind, amount, name: "", enteredIn: "2026-12", ...more });
const NONE = { now: 0, set: 0, locked: 0, things: 0 };

describe("the split by when money can be used (#312, copy §4)", () => {
	it("has the four groups in the copy's order", () => {
		expect(ACCESS_ORDER).toEqual(["now", "set", "locked", "things"]);
	});

	it("puts each kind's whole value in the savings guide's group, but EPF and PRS, which span groups", () => {
		const whole = KINDS.filter((kind) => kind !== "epf" && kind !== "prs");
		for (const kind of whole) {
			const [[group, sen], ...rest] = itemGroups(
				kind === "unittrust" || kind === "shares" || kind === "gold"
					? {
							id: 1,
							kind,
							name: "",
							asAt: "2026-12",
							units: "2",
							price: "1.5",
						}
					: value(1, kind, 300),
			);
			expect(rest, kind).toEqual([]);
			expect(sen, kind).toBe(300);
			expect(ACCESS_GROUPS[group] as readonly string[], kind).toContain(kind);
		}
		// By hand, as the guide lists them (#308).
		const split = (kind: ValueItem["kind"]) =>
			itemGroups(value(1, kind, 100))[0][0];
		expect((["bank", "asnb", "th"] as const).map(split)).toEqual([
			"now",
			"now",
			"now",
		]);
		expect((["fd", "sspn"] as const).map(split)).toEqual(["set", "set"]);
		expect(
			(["property", "vehicle", "other", "otherinvest"] as const).map(split),
		).toEqual(["things", "things", "things", "things"]);
	});

	it("adds each group's items, and the four add up to what's owned", () => {
		const result = whatYouOwn([
			value(1, "bank", 1_250_050),
			value(2, "fd", 2_000_000),
			value(3, "sspn", 300_000),
			value(4, "property", 46_000_000),
			value(5, "asnb", 1),
		]);
		expect(result.groups).toEqual({
			now: 1_250_051,
			set: 2_300_000,
			locked: 0,
			things: 46_000_000,
		});
		expect(result.own).toBe(49_550_051);
	});

	it("owns nothing in any group with nothing listed, and every share is 0.00%", () => {
		const result = whatYouOwn([]);
		expect(result.groups).toEqual(NONE);
		expect(result.shares).toEqual(NONE);
		expect(result.own).toBe(0);
	});

	it("gives each group's share of what's owned, each rounded on its own to a hundredth of a percent, halves up", () => {
		// RM 0.01 in each of three groups: 33.333…% each, down to 33.33%, so they add up to 99.99%.
		expect(
			whatYouOwn([
				value(1, "bank", 1),
				value(2, "fd", 1),
				value(3, "property", 1),
			]).shares,
		).toEqual({ now: 3333, set: 3333, locked: 0, things: 3333 });
		// 2 of 3: 66.666…% up to 66.67%, with 33.33%: 100.00%.
		expect(whatYouOwn([value(1, "bank", 2), value(2, "fd", 1)]).shares).toEqual(
			{ now: 6667, set: 3333, locked: 0, things: 0 },
		);
		// 1 of 8 is 12.5% exactly; 1 of 16 is 6.25%; 1 of 32 is 3.125%, half up to 3.13%.
		expect(
			whatYouOwn([value(1, "bank", 1), value(2, "property", 31)]).shares,
		).toEqual({ now: 313, set: 0, locked: 0, things: 9688 });
		// PRS's RM 0.10 against RM 0.30 in the bank: 7 sen locked of 40 is 17.5%, 3 sen for set
		// purposes 7.5%, the bank's 75%.
		expect(
			whatYouOwn([value(1, "prs", 10), value(2, "bank", 30)]).shares,
		).toEqual({ now: 7500, set: 750, locked: 1750, things: 0 });
		// One group alone is 100.00%.
		expect(whatYouOwn([value(1, "vehicle", 5)]).shares.things).toBe(10_000);
	});
});

describe("EPF by account (#312, copy §8)", () => {
	const under = {
		persaraan: 4_500_000,
		sejahtera: 900_000,
		fleksibel: 600_000,
	};

	it("under 55: Fleksibel available now, Sejahtera for set purposes, Persaraan locked", () => {
		expect(whatYouOwn([epf(under)], { age: 30 }).groups).toEqual({
			now: 600_000,
			set: 900_000,
			locked: 4_500_000,
			things: 0,
		});
		// With no age known, the accounts as saved.
		expect(whatYouOwn([epf(under)]).groups.locked).toBe(4_500_000);
	});

	it("from 55: Akaun 55 available now, Akaun Emas locked until 60", () => {
		const from55 = { akaun55: 30_000_000, emas: 1_200_000 };
		expect(whatYouOwn([epf(from55)], { age: 56 }).groups).toEqual({
			now: 30_000_000,
			set: 0,
			locked: 1_200_000,
			things: 0,
		});
		expect(whatYouOwn([epf(from55)]).groups.now).toBe(30_000_000);
	});

	it("from 60: Akaun Emas, and Your map's one figure, available now; i-Invest stays locked (RE312-3)", () => {
		const from55 = { akaun55: 30_000_000, emas: 1_200_000 };
		const invest = { invest: { value: 100_000, asAt: "2026-11" } };
		expect(whatYouOwn([epf(from55)], { age: 59 }).groups.locked).toBe(
			1_200_000,
		);
		for (const age of [60, 75])
			expect(
				whatYouOwn([epf(from55, invest)], { age }).groups,
				String(age),
			).toEqual({ now: 31_200_000, set: 0, locked: 100_000, things: 0 });
		expect(
			whatYouOwn([epf({ akaun55: 30_000_000, emas: 0 }, { combined: true })], {
				age: 60,
			}).groups,
		).toEqual({ now: 30_000_000, set: 0, locked: 0, things: 0 });
	});

	it("counts Your map's one figure from 55 (Akaun 55 and Akaun Emas together) as locked until it's split, then by account (CR312-1)", () => {
		const one = { akaun55: 30_000_000, emas: 0 };
		const invest = { invest: { value: 100_000, asAt: "2026-11" } };
		// Combined: what of it is Akaun Emas can't be told, so none of it is shown as usable now.
		for (const age of [56, 59, null]) {
			const result = whatYouOwn([epf(one, { combined: true, ...invest })], {
				age,
			});
			expect(result.groups, String(age)).toEqual({
				now: 0,
				set: 0,
				locked: 30_100_000,
				things: 0,
			});
			expect(result.epf, String(age)).toBe(30_100_000);
			expect(result.own, String(age)).toBe(30_100_000);
		}
		// Split on the EPF form (the mark is gone): Akaun 55 available now, Akaun Emas locked.
		expect(
			whatYouOwn([epf({ akaun55: 25_000_000, emas: 5_000_000 }, invest)], {
				age: 56,
			}).groups,
		).toEqual({ now: 25_000_000, set: 0, locked: 5_100_000, things: 0 });
		// The same figures with the mark: still all locked.
		expect(
			whatYouOwn(
				[
					epf(
						{ akaun55: 25_000_000, emas: 5_000_000 },
						{ combined: true, ...invest },
					),
				],
				{ age: 56 },
			).groups,
		).toEqual({ now: 0, set: 0, locked: 30_100_000, things: 0 });
		// Under 55 (an age put right), it's Akaun Persaraan, locked, as without the mark.
		expect(
			whatYouOwn([epf(one, { combined: true })], { age: 54 }).groups,
		).toEqual({ now: 0, set: 0, locked: 30_000_000, things: 0 });
	});

	it("follows the accounts the list shows: saved under 55 and now 55, all three moved into Akaun 55", () => {
		expect(whatYouOwn([epf(under)], { age: 55 }).groups).toEqual({
			now: 6_000_000,
			set: 0,
			locked: 0,
			things: 0,
		});
		// Saved from 55 and the age put right to 54: one figure, read as Akaun Persaraan.
		expect(
			whatYouOwn([epf({ akaun55: 100, emas: 50 })], { age: 54 }).groups,
		).toEqual({ now: 0, set: 0, locked: 150, things: 0 });
	});

	it("puts i-Invest units with the locked money, counted once, and leaves them out of Without EPF with the accounts", () => {
		const item = epf(under, { invest: { value: 1_000_000, asAt: "2026-11" } });
		const result = whatYouOwn([item, value(1, "bank", 500_000)], { age: 30 });
		expect(result.groups).toEqual({
			now: 1_100_000,
			set: 900_000,
			locked: 5_500_000,
			things: 0,
		});
		expect(result.own).toBe(7_500_000);
		expect(result.epf).toBe(7_000_000);
		expect(result.withoutEpf).toBe(500_000);
	});

	it("counts EPF not entered, or at 0.00, as nothing", () => {
		const zero = epf({ persaraan: 0, sejahtera: 0, fleksibel: 0 });
		expect(whatYouOwn([zero]).groups).toEqual(NONE);
		expect(whatYouOwn([zero]).shares).toEqual(NONE);
	});
});

describe("PRS, 70% locked until 55 and 30% for set purposes (#312, copy §8)", () => {
	it("is 70%", () => {
		expect(PRS_LOCKED_PERCENT).toBe(70);
	});

	it("splits to the sen, the sen left over going to the locked part from half a sen up", () => {
		const prs = (sen: number) => itemGroups(value(1, "prs", sen));
		expect(prs(1_000_000)).toEqual([
			["set", 300_000],
			["locked", 700_000],
		]);
		// RM 0.01: 0.7 sen locked, up to 1.
		expect(prs(1)).toEqual([
			["set", 0],
			["locked", 1],
		]);
		// RM 0.03: 2.1 sen locked, down to 2; 1 for set purposes.
		expect(prs(3)).toEqual([
			["set", 1],
			["locked", 2],
		]);
		// RM 0.05: 3.5 sen, half up to 4.
		expect(prs(5)).toEqual([
			["set", 1],
			["locked", 4],
		]);
		// RM 1,234.57: 86,419.9 sen, up to 86,420; 37,037 for set purposes.
		expect(prs(123_457)).toEqual([
			["set", 37_037],
			["locked", 86_420],
		]);
	});

	it("always adds up to the value, and stays exact at the most an item takes", () => {
		for (let sen = 1; sen <= 2_000; sen++) {
			const locked = prsLocked(sen);
			expect(Math.abs(locked * 100 - sen * 70)).toBeLessThanOrEqual(50);
		}
		expect(prsLocked(VALUE_MAX)).toBe(7_000_000_000);
		const result = whatYouOwn([value(1, "prs", 123_457)]);
		expect(result.groups.set + result.groups.locked).toBe(123_457);
		expect(result.own).toBe(123_457);
	});
});

describe("what you owe, from Commitments (#312, copy §6)", () => {
	it("counts a loan's amount still owed and a card's statement amount", () => {
		const result = whatYouOwn([], {
			lines: [
				line(1, "house", 185_000, { owed: 38_200_000 }),
				line(2, "card", 620_000),
				line(3, "ptptn", 20_000, { owed: 1_180_000 }),
			],
		});
		expect(result.owe).toBe(40_000_000);
		expect(result.uncounted).toBe(0);
		expect(result.owed.map(({ line, owed }) => [line.id, owed])).toEqual([
			[1, 38_200_000],
			[2, 620_000],
			[3, 1_180_000],
		]);
	});

	it("leaves out a loan with no amount owed and counts it, never working one out from its details", () => {
		const result = whatYouOwn([], {
			lines: [
				line(1, "personal", 42_000, { monthsLeft: 24, interest: "flat" }),
				line(2, "car", 65_000, { owed: 2_740_000 }),
				line(4, "otherLoan", 5_000),
			],
		});
		expect(result.owe).toBe(2_740_000);
		expect(result.uncounted).toBe(2);
		expect(result.owed.map(({ owed }) => owed)).toEqual([
			null,
			2_740_000,
			null,
		]);
	});

	it("counts a BNPL plan's payments left × its amount, the one balance worked out (#446)", () => {
		const result = whatYouOwn([], {
			lines: [
				// 3 × RM 150.00, no interest.
				line(1, "bnpl", 15_000, { paymentsLeft: 3, often: "fortnightly" }),
				line(2, "bnpl", 5_000, { paymentsLeft: 4 }),
				// Saved before payments left were asked for: nothing to multiply.
				line(3, "bnpl", 5_000),
			],
		});
		expect(result.owed.map(({ owed }) => owed)).toEqual([45_000, 20_000, null]);
		expect(result.owe).toBe(65_000);
		expect(result.uncounted).toBe(1);
	});

	it("counts a BNPL plan's payments left down to this month, as Commitments shows them (#446)", () => {
		const lines = [
			// 4 a month from October: 2 made by December, 2 left.
			line(1, "bnpl", 5_000, { paymentsLeft: 4, enteredIn: "2026-10" }),
			// 6 every two weeks from November: 4 left in December.
			line(2, "bnpl", 12_000, {
				paymentsLeft: 6,
				often: "fortnightly",
				enteredIn: "2026-11",
			}),
		];
		expect(
			whatYouOwn([], { lines, month: "2026-12" }).owed.map(({ owed }) => owed),
		).toEqual([10_000, 48_000]);
		// Without a month, as entered.
		expect(whatYouOwn([], { lines }).owed.map(({ owed }) => owed)).toEqual([
			20_000, 72_000,
		]);
	});

	it("leaves out other monthly payments: rent, insurance and the rest owe nothing", () => {
		for (const kind of ["rent", "insurance", "otherPayment"] as const)
			expect(owedOn(line(1, kind, 100_000)), kind).toBeUndefined();
		const result = whatYouOwn([], {
			lines: [line(1, "rent", 150_000), line(2, "insurance", 20_000)],
		});
		expect(result).toMatchObject({ owe: 0, uncounted: 0, owed: [] });
	});

	it("leaves out a loan past its last month, as Commitments' totals do, but only given this month", () => {
		// 3 months left from October 2026: October, November and December; ended from January.
		const ending = line(1, "car", 65_000, {
			enteredIn: "2026-10",
			monthsLeft: 3,
			owed: 195_000,
		});
		expect(whatYouOwn([], { lines: [ending], month: "2026-12" }).owe).toBe(
			195_000,
		);
		expect(whatYouOwn([], { lines: [ending], month: "2027-01" })).toMatchObject(
			{ owe: 0, uncounted: 0, owed: [] },
		);
		expect(whatYouOwn([], { lines: [ending] }).owe).toBe(195_000);
		// A loan with no end, and a card, never end.
		expect(
			whatYouOwn([], {
				lines: [line(2, "house", 1, { owed: 5 }), line(3, "card", 7)],
				month: "2099-12",
			}).owe,
		).toBe(12);
	});

	it("stays exact in whole sen at the most Commitments keeps: 20 lines of RM 10,000,000.00", () => {
		const lines = Array.from({ length: 20 }, (_, i) =>
			line(i + 1, "house", 100, { owed: 1_000_000_000 }),
		);
		expect(whatYouOwn([], { lines }).owe).toBe(20_000_000_000);
	});
});

describe("net worth and Without EPF (#312, copy §3)", () => {
	it("is what's owned less what's owed, and Without EPF leaves out every EPF account", () => {
		const result = whatYouOwn(
			[
				epf({
					persaraan: 10_374_000,
					sejahtera: 1_000_000,
					fleksibel: 500_000,
				}),
				value(1, "bank", 5_234_800),
				value(2, "property", 46_000_000),
			],
			{
				age: 30,
				lines: [
					line(1, "house", 185_000, { owed: 38_200_000 }),
					line(2, "personal", 42_000),
				],
			},
		);
		expect(result.own).toBe(63_108_800);
		expect(result.owe).toBe(38_200_000);
		expect(result.net).toBe(24_908_800);
		expect(result.epf).toBe(11_874_000);
		expect(result.withoutEpf).toBe(13_034_800);
		expect(result.uncounted).toBe(1);
	});

	it("goes below zero when more is owed, and Without EPF further below", () => {
		const result = whatYouOwn(
			[
				epf({ persaraan: 1_000_000, sejahtera: 0, fleksibel: 0 }),
				value(1, "bank", 250_000),
			],
			{ lines: [line(1, "card", 2_500_000)] },
		);
		expect(result.net).toBe(-1_250_000);
		expect(result.withoutEpf).toBe(-2_250_000);
	});

	it("is RM 0.00 with nothing owned or owed, and exactly 0 when the two are equal", () => {
		expect(whatYouOwn([])).toMatchObject({ net: 0, withoutEpf: 0, owe: 0 });
		expect(
			whatYouOwn([value(1, "bank", 500)], { lines: [line(1, "card", 500)] })
				.net,
		).toBe(0);
	});

	it("stays exact at the most the page keeps: 50 items, EPF's accounts and 20 loans at their most", () => {
		const items: Item[] = [
			...Array.from({ length: 50 }, (_, i) => value(i + 1, "prs", VALUE_MAX)),
			epf(
				{
					persaraan: EPF_ACCOUNT_MAX,
					sejahtera: EPF_ACCOUNT_MAX,
					fleksibel: EPF_ACCOUNT_MAX,
				},
				{ invest: { value: VALUE_MAX, asAt: "2026-12" } },
			),
		];
		const lines = Array.from({ length: 20 }, (_, i) =>
			line(i + 1, "house", 100, { owed: 1_000_000_000 }),
		);
		const result = whatYouOwn(items, { lines });
		// 50 × RM 100,000,000.00 + 3 × RM 5,000,000.00 + RM 100,000,000.00.
		expect(result.own).toBe(511_500_000_000);
		expect(result.groups).toEqual({
			now: EPF_ACCOUNT_MAX,
			set: 50 * 3_000_000_000 + EPF_ACCOUNT_MAX,
			locked: 50 * 7_000_000_000 + EPF_ACCOUNT_MAX + VALUE_MAX,
			things: 0,
		});
		expect(result.net).toBe(511_500_000_000 - 20_000_000_000);
		expect(Number.isSafeInteger(result.net)).toBe(true);
	});

	it("doesn't change what it's given", () => {
		const items = Object.freeze([
			Object.freeze(value(1, "prs", 1_000)),
			Object.freeze(epf({ persaraan: 1, sejahtera: 2, fleksibel: 3 })),
		]);
		const lines = Object.freeze([Object.freeze(line(1, "card", 900))]);
		const before = JSON.stringify([items, lines]);
		whatYouOwn(items, { age: 60, lines, month: "2026-12" });
		expect(JSON.stringify([items, lines])).toBe(before);
	});
});
