// The What you own calculator tool (ADR-0010), called as an assistant calls it. How each kind and
// account is grouped is proved by the module's own tests (src/what-you-own); here, that the tool
// sends the right things to it, warns or refuses as ADR-0010 says, and gives a link that opens the
// same figures.

import { describe, expect, it } from "vitest";
import { readLink } from "../src/prefill/link";
import type { Item } from "../src/what-you-own";
import { whatYouOwn } from "../src/what-you-own/calculate";
import { epfFromLink, itemsFromLink } from "../src/what-you-own/from-link";
import { MAX_BODY } from "../worker/mcp";
import { ask, callWhatYouOwn } from "./calculator-tool-setup";

const UNDER_55 = {
	age: 35,
	persaraan: 60000,
	sejahtera: "12000.50",
	fleksibel: 0,
};
const FROM_55 = { age: 57, akaun55: 80000, emas: 20000 };
const KINDS = [
	["bank", "Bank account", "now"],
	["fixed-deposit", "Fixed deposit", "set"],
	["asnb", "ASNB unit trust", "now"],
	["tabung-haji", "Tabung Haji", "now"],
	["sspn", "SSPN", "set"],
	["prs", "PRS", "set,locked"],
	["unit-trust", "Unit trust", "now"],
	["shares", "Shares, ETFs or REITs", "now"],
	["gold", "Gold", "now"],
	["other-investment", "Other investment", "things"],
	["property", "Property", "things"],
	["vehicle", "Vehicle", "things"],
	["other-thing", "Other thing you own", "things"],
];

/** What the page shows for a link, on a device with nothing saved. */
function onPage(link: string | null) {
	const read = readLink(new URL(link ?? "").hash);
	if (read.kind !== "values") throw new Error("the link wasn't read");
	expect(read.notes).toEqual({ unusable: false, askedYear: null });
	const { age, savings } = read.values;
	const items: Item[] = itemsFromLink(read.own?.items ?? [], 2, "2026-06");
	if (savings !== null)
		items.push(
			epfFromLink(
				undefined,
				{
					persaraan: savings,
					sejahtera: read.own?.sejahtera ?? null,
					fleksibel: read.own?.fleksibel ?? null,
				},
				{ age, from55: (age ?? 0) >= 55, id: 1, today: "2026-06-01" },
			),
		);
	return whatYouOwn(items, { age });
}
const groupsOf = (out: Awaited<ReturnType<typeof callWhatYouOwn>>) =>
	Object.fromEntries(out.groups.map(({ id, sen }) => [id, sen]));

describe("what_you_own_breakdown", () => {
	it("gives net worth, with and without EPF, and the split by when it can be used", async () => {
		const out = await callWhatYouOwn({
			items: [
				{ kind: "bank", value: 12000 },
				{ kind: "prs", value: 1000.01 },
				{ kind: "property", value: 450000 },
			],
			epf: { ...UNDER_55, fleksibel: 3000 },
			owed: [310000, "2500.00"],
		});
		// By hand: 12,000 + 1,000.01 + 450,000 + 75,000.50; PRS 70% locked is 700.007, to the sen.
		expect(out.owned.sen).toBe(53_800_051);
		expect(out.owed.sen).toBe(31_250_000);
		expect(out.netWorth.sen).toBe(22_550_051);
		expect(out.netWorthWithoutEpf?.sen).toBe(15_050_001);
		expect(groupsOf(out)).toEqual({
			now: 1_500_000,
			set: 1_230_050,
			locked: 6_070_001,
			things: 45_000_000,
		});
		expect(out.groups[3].share).toEqual({ basisPoints: 8364, text: "83.64%" });
		expect(out.items.map((item) => item.groups)).toEqual([
			["now"],
			["set", "locked"],
			["things"],
			["now", "set", "locked"],
		]);
		expect(out.warnings.map((w) => w.id)).toEqual(["link-without-owed"]);
		expect(out.notAdvice).toContain("isn't financial advice");
		expect(out.assumptions.map((line) => line.slice(0, 12))).toEqual([
			"Each value i",
			"EPF is split",
			"PRS is split",
		]);
	});

	it("knows every kind by the page's name and group, and its link opens the same", async () => {
		const out = await callWhatYouOwn({
			items: KINDS.map(([kind], i) => ({ kind, value: 1000.5 + i })),
			epf: UNDER_55,
			owed: [],
		});
		expect(
			out.items
				.slice(0, -1)
				.map(({ kind, name, groups }) => [kind, name, groups.join()]),
		).toEqual(KINDS);
		expect(out.warnings).toEqual([]);
		const page = onPage(out.link);
		expect(page.groups).toEqual(groupsOf(out));
		expect(page.net).toBe(out.netWorth.sen);
		expect(page.withoutEpf).toBe(out.netWorthWithoutEpf?.sen);
	});

	it("without EPF has no figure without it, and can be below zero", async () => {
		const out = await callWhatYouOwn({
			items: [{ kind: "bank", value: 0 }],
			owed: [2500],
		});
		expect(out.netWorth).toEqual({
			sen: -250_000,
			text: expect.stringMatching(/^[-\u2212]RM\u00a02,500\.00$/),
		});
		expect(out).not.toHaveProperty("netWorthWithoutEpf");
	});

	it("says when nothing was said about what's owed, but not when it's none", async () => {
		const items = [{ kind: "bank", value: 100 }];
		const ids = async (more: object) =>
			(await callWhatYouOwn({ items, ...more })).warnings.map((w) => w.id);
		expect(await ids({})).toEqual(["owed-not-given"]);
		expect(await ids({ owed: [] })).toEqual([]);
	});

	it("from 55 says the link has both accounts as one, until 60, when both can be used", async () => {
		const at57 = await callWhatYouOwn({ epf: FROM_55, owed: [] });
		expect(groupsOf(at57)).toMatchObject({ now: 8_000_000, locked: 2_000_000 });
		expect(at57.warnings.map((w) => w.id)).toEqual(["link-epf-together"]);
		const page = onPage(at57.link);
		expect(page.net).toBe(at57.netWorth.sen);
		expect(page.groups.locked).toBe(10_000_000);
		for (const epf of [
			{ ...FROM_55, age: 60 },
			{ ...FROM_55, akaun55: 0 },
		]) {
			const out = await callWhatYouOwn({ epf, owed: [] });
			expect(out.warnings).toEqual([]);
			expect(onPage(out.link).groups).toEqual(groupsOf(out));
		}
	});

	it("has no link when the two accounts are over the page's limit", async () => {
		const out = await callWhatYouOwn({
			epf: { age: 57, akaun55: 4000000, emas: 1000000.01 },
			owed: [100],
		});
		expect(out.link).toBeNull();
		expect(out.netWorth.sen).toBe(499_990_001);
		// Nothing about what the link holds: there isn't one.
		expect(out.warnings.map((w) => w.id)).toEqual(["no-page-link"]);
	});

	it("answers in Malay, with the Malay page's link", async () => {
		const args = {
			items: [{ kind: "vehicle", value: 30000 }],
			epf: FROM_55,
			owed: [100],
		};
		const out = await callWhatYouOwn({ ...args, language: "ms" });
		const english = await callWhatYouOwn(args);
		expect(out.link).toBe(
			english.link?.replace("/go/what-you-own", "/go/ms/what-you-own"),
		);
		expect(out.netWorth).toEqual(english.netWorth);
		expect(out.groups[0].name).toBe("Boleh guna sekarang");
		const said = JSON.stringify(out);
		for (const word of ["Available", "The link", "Each value", "net worth"])
			expect(said).not.toContain(word);
	});
});

describe("what what_you_own_breakdown refuses (ADR-0010)", () => {
	const bank = { kind: "bank", value: 4321.09 };
	it.each<[string, Record<string, unknown>, string]>([
		["nothing owned", { owed: [4321.09] }, "items"],
		["an empty list", { items: [] }, "items"],
		["21 items", { items: Array(21).fill(bank) }, "items"],
		["21 debts", { items: [bank], owed: Array(21).fill(4321.09) }, "owed"],
		["EPF as an item", { items: [{ ...bank, kind: "epf" }] }, "items.0.kind"],
		[
			"shares worth 0",
			{ items: [{ kind: "shares", value: 0 }] },
			"items.0.value",
		],
		[
			"a minus value",
			{ items: [{ ...bank, value: -4321.09 }] },
			"items.0.value",
		],
		[
			"a value over the page's limit",
			{ items: [{ ...bank, value: 432109876 }] },
			"items.0.value",
		],
		[
			"three decimal places",
			{ items: [{ ...bank, value: 4321.098 }] },
			"items.0.value",
		],
		["EPF without the age", { epf: { persaraan: 4321.09 } }, "epf.age"],
		["one EPF total", { epf: 4321.09 }, "epf"],
		[
			"an account left out before 55",
			{ epf: { age: 30, persaraan: 4321.09, fleksibel: 0 } },
			"epf.sejahtera",
		],
		[
			"an account left out from 55",
			{ epf: { age: 55, akaun55: 4321.09 } },
			"epf.emas",
		],
		[
			"Akaun 55 before 55",
			{ epf: { ...UNDER_55, age: 54, akaun55: 4321.09 } },
			"epf.akaun55",
		],
		[
			"Akaun Persaraan from 55",
			{ epf: { ...FROM_55, persaraan: 4321.09 } },
			"epf.persaraan",
		],
		[
			"an account over the page's limit",
			{ epf: { ...UNDER_55, persaraan: 5432109.01 } },
			"epf.persaraan",
		],
		["a debt below 0", { items: [bank], owed: [-4321.09] }, "owed.0"],
		["a salary", { items: [bank], gross: 4321.09 }, "gross"],
		["a loan on an item", { items: [{ ...bank, owed: 4321.09 }] }, "owed"],
	])("%s, naming the field and never the value", async (_, args, field) => {
		const result = await ask("what_you_own_breakdown", args);
		expect(result.isError).toBe(true);
		expect(result.structuredContent).toBeUndefined();
		const text = JSON.stringify(result);
		expect(text).toContain(field);
		for (const value of ["4321", "432109876", "5432109"])
			expect(text).not.toContain(value);
	});

	it("keeps the answer short for a list with many wrong items", async () => {
		for (const args of [
			{ items: Array(20).fill({ kind: "x", value: "x" }) },
			{ items: Array(500).fill({}), owed: Array(1500).fill("x") },
		]) {
			const result = await ask("what_you_own_breakdown", args);
			expect(result.isError).toBe(true);
			expect(JSON.stringify(result).length).toBeLessThan(20_000);
		}
	});

	it("takes the largest request within the size limit, in whole sen", async () => {
		const args = {
			items: Array(20).fill({
				kind: "other-investment",
				value: "100000000.00",
			}),
			epf: {
				age: 54,
				persaraan: "5000000.00",
				sejahtera: "5000000.00",
				fleksibel: "4999999.99",
			},
			owed: Array(20).fill("99999999.99"),
			language: "ms",
		};
		// Room left for the envelope an app adds.
		expect(JSON.stringify(args).length).toBeLessThan(MAX_BODY / 2);
		const out = await callWhatYouOwn(args);
		expect(out.owned.sen).toBe(201_499_999_999);
		expect(out.netWorth.sen).toBe(1_500_000_019);
		expect(onPage(out.link).own).toBe(out.owned.sen);
	});
});
