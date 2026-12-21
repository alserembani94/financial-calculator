import { describe, expect, it } from "vitest";
import { KINDS, LINK_KEY } from "#/commitments";
import {
	type Link,
	LOAN_TYPES,
	MAX_LENGTH,
	NO_VALUES,
	OWN_MAX,
	PAY_TYPES,
	readLink,
	ringgitToSen,
	writeLink,
} from "./link";

/** What a link brought and noted; a link with nothing usable brings no values. */
const values = (hash: string) => {
	const link = readLink(hash);
	if (link.kind === "empty") return { values: NO_VALUES, notes: link.notes };
	if (link.kind !== "values") throw new Error(`${hash} read as ${link.kind}`);
	return link;
};
const value = (hash: string) => values(hash).values;
const unusable = (hash: string) => values(hash).notes.unusable;

describe("ringgitToSen", () => {
	it.each([
		["8000", 800000],
		["8000.5", 800050],
		["8000.50", 800050],
		["8000.05", 800005],
		["0.01", 1],
		["0", 0],
	])("%s is %i sen, exactly", (text, sen) => {
		expect(ringgitToSen(text)).toBe(sen);
	});

	it.each([
		"8000.505",
		"8,000",
		"RM8000",
		"-8000",
		"+8000",
		" 8000",
		"8000.",
		".5",
		"8e3",
		"0x10",
		"1234567890",
		"",
	])("rejects %j", (text) => {
		expect(ringgitToSen(text)).toBeNull();
	});
});

describe("readLink (#130)", () => {
	it.each([
		"",
		"#",
		"#edit",
		"#top",
		"#foo=1&bar=2",
		"#v=1",
		// No `=` anywhere: a form's hash or an anchor, never a link (#320), whatever its name.
		"#gross",
		"#epf",
		"#edit-epf",
		"#edit-3",
		"#own",
		"#card&bnpl",
		"#%E0%A4%A",
		`#${"x".repeat(1001)}`,
	])("%j is no link", (hash) => {
		expect(readLink(hash)).toEqual({ kind: "none" } satisfies Link);
	});

	it("reads up to MAX_LENGTH characters; a longer link can't be used, and brings nothing (SEC183-1)", () => {
		expect(MAX_LENGTH).toBe(2000);
		const pad = (to: number, start: string) =>
			`${start}&pad=${"x".repeat(to - start.length - 5)}`;
		expect(pad(MAX_LENGTH, "gross=8000")).toHaveLength(MAX_LENGTH);
		expect(value(pad(MAX_LENGTH, "gross=8000")).salary).toBe(800000);
		expect(readLink(pad(MAX_LENGTH + 1, "gross=8000"))).toEqual({
			kind: "empty",
			notes: { unusable: true, askedYear: null },
		} satisfies Link);
	});

	it.each([
		["gross=abc", { unusable: true, askedYear: null }],
		["gross=&age=", { unusable: true, askedYear: null }],
		["gross&age=", { unusable: true, askedYear: null }],
		["year=2019", { unusable: false, askedYear: 2019 }],
		["age=300&year=2027&v=1", { unusable: true, askedYear: 2027 }],
	])("%s has nothing usable: only its notes (CR183-1)", (hash, notes) => {
		expect(readLink(hash)).toEqual({ kind: "empty", notes } satisfies Link);
	});

	it("reads with or without the #", () => {
		expect(readLink("gross=8000")).toEqual(readLink("#gross=8000"));
	});

	it("reads every key", () => {
		expect(
			value(
				"#gross=8000.50&age=41&status=married&spouse=working&kids=2&epf=120000&epftype=syariah&year=2025&skbbk=1&zakat=0&wife=1&v=1",
			),
		).toEqual({
			salary: 800050,
			age: 41,
			status: "married-spouse-working",
			children: 2,
			skbbk: true,
			zakat: false,
			wifeDeduction: true,
			savings: 12000000,
			savingsType: "syariah",
			year: 2025,
		});
		expect(values("#gross=8000").notes).toEqual({
			unusable: false,
			askedYear: null,
		});
	});

	it("leaves out what the link didn't carry", () => {
		expect(value("#age=30")).toEqual({ ...NO_VALUES, age: 30 });
	});

	describe("limits, as the pages' own", () => {
		it.each([
			["gross=1700", 170000],
			["gross=100000", 10000000],
			["gross=1699.99", null],
			["gross=100000.01", null],
			["age=15", 15],
			["age=99", 99],
			["age=14", null],
			["age=100", null],
			["age=30.5", null],
			["age=-30", null],
		] as const)("%s", (hash, expected) => {
			const read = value(hash);
			const key = hash.startsWith("gross") ? "salary" : "age";
			expect(read[key]).toBe(expected);
			expect(unusable(hash)).toBe(expected === null);
		});

		it.each([
			["kids=0", 0],
			["kids=20", 20],
			["kids=21", null],
			["kids=two", null],
		] as const)("status=married&%s", (kids, expected) => {
			expect(value(`status=married&${kids}`).children).toBe(expected);
			expect(unusable(`status=married&${kids}`)).toBe(expected === null);
		});

		it.each([
			["epf=0", 0],
			["epf=5000000", 500000000],
			["epf=5000000.01", null],
			["epf=1,000", null],
		] as const)("%s", (hash, expected) => {
			expect(value(hash).savings).toBe(expected);
			expect(unusable(hash)).toBe(expected === null);
		});
	});

	it("reads status and spouse together", () => {
		expect(value("status=single").status).toBe("single");
		expect(value("status=married&spouse=working").status).toBe(
			"married-spouse-working",
		);
		expect(value("status=married&spouse=not-working").status).toBe(
			"married-spouse-not-working",
		);
		// Married without saying whether the spouse works: the page asks.
		expect(value("status=married").status).toBe("married");
		expect(unusable("status=married")).toBe(false);
		// Divorced or widowed has one value (#208); the words on their own aren't read.
		expect(value("status=divorced-or-widowed").status).toBe(
			"divorced-or-widowed",
		);
		expect(unusable("status=divorced-or-widowed")).toBe(false);
		for (const word of ["divorced", "widowed", "Divorced-or-widowed"]) {
			expect(value(`gross=8000&status=${word}`).status).toBeNull();
			expect(unusable(`gross=8000&status=${word}`)).toBe(true);
		}
	});

	it("reads kids with divorced or widowed, and ignores spouse and wife quietly", () => {
		const link = "status=divorced-or-widowed&kids=2&spouse=working&wife=1";
		expect(value(link).status).toBe("divorced-or-widowed");
		expect(value(link).children).toBe(2);
		expect(value(link).wifeDeduction).toBeNull();
		expect(unusable(link)).toBe(false);
		expect(value("status=divorced-or-widowed&kids=0").children).toBe(0);
		expect(unusable("status=divorced-or-widowed&kids=21")).toBe(true);
		// A malformed spouse still counts, whatever the status.
		expect(unusable("status=divorced-or-widowed&spouse=yes")).toBe(true);
	});

	it("drops kids when single, with a note unless there are none (#208)", () => {
		expect(value("status=single&kids=2").children).toBeNull();
		expect(value("status=single&kids=2").status).toBe("single");
		expect(unusable("status=single&kids=2")).toBe(true);
		expect(unusable("status=single&kids=abc")).toBe(true);
		expect(unusable("status=single&kids=0")).toBe(false);
		expect(unusable("status=single&kids=00")).toBe(false);
		expect(value("status=single&kids=0").children).toBeNull();
	});

	it("ignores wife unless married, quietly, whatever it holds", () => {
		expect(value("status=single&wife=1").wifeDeduction).toBeNull();
		expect(value("gross=8000&wife=1").wifeDeduction).toBeNull();
		expect(unusable("gross=8000&wife=2")).toBe(false);
		expect(unusable("status=married&wife=2")).toBe(true);
		expect(value("status=married&wife=0").wifeDeduction).toBe(false);
		// Without a status, kids are kept for the page to use once it's chosen.
		expect(value("kids=3").children).toBe(3);
	});

	it.each(["skbbk", "zakat"] as const)("reads %s as 1 or 0 only", (key) => {
		expect(value(`${key}=1`)[key]).toBe(true);
		expect(value(`${key}=0`)[key]).toBe(false);
		expect(value(`gross=8000&${key}=yes`)[key]).toBeNull();
		expect(unusable(`gross=8000&${key}=yes`)).toBe(true);
	});

	it("reads epftype as conventional or syariah only", () => {
		expect(value("epftype=conventional").savingsType).toBe("conventional");
		expect(value("gross=8000&epftype=islamic").savingsType).toBeNull();
		expect(unusable("gross=8000&epftype=islamic")).toBe(true);
	});

	it("takes the first of a duplicated key", () => {
		expect(value("gross=8000&gross=9000").salary).toBe(800000);
		// Even when the first is unusable: the link said it first.
		expect(value("gross=abc&gross=9000").salary).toBeNull();
	});

	it("ignores unknown keys quietly", () => {
		const read = values("gross=8000&utm_source=chatgpt.com&salary=9000");
		expect(read.values.salary).toBe(800000);
		expect(read.notes.unusable).toBe(false);
	});

	it("counts a key with no value as unusable", () => {
		expect(unusable("gross=8000&age=")).toBe(true);
		expect(unusable("gross=8000&age")).toBe(true);
	});

	it("decodes values, and drops what doesn't decode", () => {
		expect(value("gross=8000%2E50").salary).toBe(800050);
		expect(value("gross=8000&age=%E0%A4%A").age).toBeNull();
		expect(unusable("gross=8000&age=%E0%A4%A")).toBe(true);
	});

	describe("version", () => {
		it("reads v=1 and no v the same", () => {
			expect(readLink("gross=8000&v=1")).toEqual(readLink("gross=8000"));
		});
		it("ignores the whole link from a newer version", () => {
			expect(readLink("gross=8000&age=30&v=2")).toEqual({ kind: "newer" });
			expect(readLink("v=2")).toEqual({ kind: "newer" });
		});
		it("notes a version that isn't one, and reads the rest", () => {
			expect(values("gross=8000&v=x").notes.unusable).toBe(true);
			expect(values("gross=8000&v=0").notes.unusable).toBe(true);
			expect(value("gross=8000&v=0").salary).toBe(800000);
			expect(value("gross=8000&v=x").salary).toBe(800000);
		});
	});

	describe("year", () => {
		it("reads a published rules year", () => {
			expect(values("gross=8000&year=2025").values.year).toBe(2025);
			expect(values("gross=8000&year=2025").notes.askedYear).toBeNull();
		});
		it("notes a year Petawang hasn't published, and uses the latest", () => {
			const read = values("gross=8000&year=2027");
			expect(read.values.year).toBeNull();
			expect(read.notes).toEqual({ unusable: false, askedYear: 2027 });
			expect(values("year=2019").notes.askedYear).toBe(2019);
		});
		it.each([
			"next",
			"0999",
			"20250",
			"2025.0",
		])("counts year=%s as unusable", (year) => {
			const read = values(`gross=8000&year=${year}`);
			expect(read.values.year).toBeNull();
			expect(read.notes).toEqual({ unusable: true, askedYear: null });
		});
	});

	it("reads garbage as no link, or as unusable with nothing taken", () => {
		expect(readLink("#<script>alert(1)</script>")).toEqual({ kind: "none" });
		expect(readLink("gross=<b>8000</b>&age=thirty")).toEqual({
			kind: "empty",
			notes: { unusable: true, askedYear: null },
		} satisfies Link);
	});
});

describe("readLink: commitment lines (#229, decided on #193)", () => {
	/** The lines a link carried, and its notes. */
	const lines = (hash: string) => {
		const link = readLink(hash);
		if (link.kind === "empty") return { lines: null, notes: link.notes };
		if (link.kind !== "values") throw new Error(`${hash} read as ${link.kind}`);
		return { lines: link.lines, notes: link.notes };
	};
	const clean = { unusable: false, askedYear: null };
	const noted = { unusable: true, askedYear: null };

	it("has a type for every loan and other payment kind, as llms.txt lists them", () => {
		expect([...LOAN_TYPES.keys()]).toEqual([
			"house",
			"car",
			"personal",
			"ptptn",
			"other",
		]);
		expect([...PAY_TYPES.keys()]).toEqual(["rent", "insurance", "other"]);
		expect(
			KINDS.filter(
				(kind) => LINK_KEY[kind] === "loan" || LINK_KEY[kind] === "pay",
			),
		).toEqual(
			[...LOAN_TYPES.values(), ...PAY_TYPES.values()].sort(
				(a, b) => KINDS.indexOf(a) - KINDS.indexOf(b),
			),
		);
	});

	it("reads the four keys, each type, in the link's order", () => {
		expect(
			lines(
				"loan=house:1819.40&loan=car:706.70&loan=personal:600&loan=ptptn:178.13&loan=other:250&card=3000&bnpl=120&pay=rent:900&pay=insurance:100&pay=other:300",
			),
		).toEqual({
			lines: [
				{ kind: "house", amount: 181940 },
				{ kind: "car", amount: 70670 },
				{ kind: "personal", amount: 60000 },
				{ kind: "ptptn", amount: 17813 },
				{ kind: "otherLoan", amount: 25000 },
				{ kind: "card", amount: 300000 },
				{ kind: "bnpl", amount: 12000 },
				{ kind: "rent", amount: 90000 },
				{ kind: "insurance", amount: 10000 },
				{ kind: "otherPayment", amount: 30000 },
			],
			notes: clean,
		});
	});

	it("keeps the order across keys, and repeats of one key are each a line", () => {
		expect(
			lines("loan=car:550&pay=rent:900&loan=car:820&card=10&loan=car:210")
				.lines,
		).toEqual([
			{ kind: "car", amount: 55000 },
			{ kind: "rent", amount: 90000 },
			{ kind: "car", amount: 82000 },
			{ kind: "card", amount: 1000 },
			{ kind: "car", amount: 21000 },
		]);
	});

	it("reads them beside every other key, which keeps first-one-wins", () => {
		const read = readLink(
			"#gross=5000&age=30&status=single&loan=car:706.70&gross=9000&age=50&loan=ptptn:178.13&card=3000&pay=rent:900&v=1",
		);
		expect(read).toEqual({
			kind: "values",
			values: { ...NO_VALUES, salary: 500000, age: 30, status: "single" },
			notes: clean,
			lines: [
				{ kind: "car", amount: 70670 },
				{ kind: "ptptn", amount: 17813 },
				{ kind: "card", amount: 300000 },
				{ kind: "rent", amount: 90000 },
			],
			own: null,
		} satisfies Link);
	});

	it("a link without commitment keys carries no lines, and one with only them no details", () => {
		expect(readLink("gross=5000")).toMatchObject({ lines: null });
		expect(readLink("bnpl=89")).toEqual({
			kind: "values",
			values: NO_VALUES,
			notes: clean,
			lines: [{ kind: "bnpl", amount: 8900 }],
			own: null,
		} satisfies Link);
	});

	it("takes up to 20 lines, of every key together", () => {
		const twenty = [
			...Array.from({ length: 8 }, (_, i) => `loan=car:${i + 1}`),
			...Array.from({ length: 4 }, (_, i) => `card=${i + 101}`),
			...Array.from({ length: 4 }, (_, i) => `bnpl=${i + 201}`),
			...Array.from({ length: 4 }, (_, i) => `pay=rent:${i + 301}`),
		];
		const read = lines(twenty.join("&"));
		expect(read.notes).toEqual(clean);
		expect(read.lines).toHaveLength(20);
		expect(read.lines?.map((line) => line.amount / 100)).toEqual([
			1, 2, 3, 4, 5, 6, 7, 8, 101, 102, 103, 104, 201, 202, 203, 204, 301, 302,
			303, 304,
		]);
	});

	it("past 20 lines: the first 20, with the usual note", () => {
		const many = Array.from({ length: 25 }, (_, i) => `bnpl=${i + 1}`);
		const read = lines(`gross=5000&${many.join("&")}`);
		expect(read.notes).toEqual(noted);
		expect(read.lines?.map((line) => line.amount)).toEqual(
			Array.from({ length: 20 }, (_, i) => (i + 1) * 100),
		);
		// Lines that can't be used don't take a place among the 20.
		const mixed = lines(
			["loan=boat:5", ...many.slice(0, 20), "card=1"].join("&"),
		);
		expect(mixed.notes).toEqual(noted);
		expect(mixed.lines).toHaveLength(20);
		expect(mixed.lines?.[0]).toEqual({ kind: "bnpl", amount: 100 });
		expect(mixed.lines?.at(-1)).toEqual({ kind: "bnpl", amount: 2000 });
	});

	it.each([
		["loan=boat:500", "a loan type that isn't one"],
		["loan=House:500", "a type in capitals"],
		["loan=card:500", "a kind that has its own key"],
		["loan=otherLoan:500", "the page's own name for the kind"],
		["loan=toString:500", "a name every object has"],
		["pay=zakat:200", "zakat, which isn't a pay type"],
		["pay=car:500", "a loan type under pay"],
		["loan=500", "no type"],
		["loan=car", "no amount"],
		["loan=car:", "an empty amount"],
		["loan=:500", "an empty type"],
		["loan=car:500:1", "a second colon"],
		["card=car:500", "a type where none goes"],
		["bnpl=60:6", "payments left, which a link doesn't carry"],
		["card=0", "nothing owed"],
		["bnpl=0.00", "zero"],
		["pay=rent:1000000.01", "past RM1,000,000"],
		["card=8000.505", "a third decimal"],
		["bnpl=1,200", "a comma"],
		["card=RM3000", '"RM"'],
		["bnpl=-120", "a sign"],
		["card=", "an empty value"],
		["card", "no value"],
		["loan=car%3A500%", "a value that doesn't decode"],
	])("%s can't be used (%s): left out, with the note", (hash) => {
		expect(lines(`${hash}&gross=5000`)).toEqual({
			lines: null,
			notes: noted,
		});
		expect(lines(`${hash}&bnpl=120`)).toEqual({
			lines: [{ kind: "bnpl", amount: 12000 }],
			notes: noted,
		});
		// A hash with no `=` at all is no link (#320).
		expect(readLink(hash)).toEqual(
			hash.includes("=")
				? ({ kind: "empty", notes: noted } satisfies Link)
				: ({ kind: "none" } satisfies Link),
		);
	});

	it("takes the limits a line's form takes: RM0.01 to RM1,000,000", () => {
		expect(lines("card=0.01&bnpl=1000000&loan=house:1000000.00").lines).toEqual(
			[
				{ kind: "card", amount: 1 },
				{ kind: "bnpl", amount: 100000000 },
				{ kind: "house", amount: 100000000 },
			],
		);
		expect(lines("pay=insurance:8000.5").lines).toEqual([
			{ kind: "insurance", amount: 800050 },
		]);
	});

	it("decodes a line's value, as every value", () => {
		expect(lines("loan=car%3A706.70").lines).toEqual([
			{ kind: "car", amount: 70670 },
		]);
	});

	it("v stays 1: v=1 reads the lines, a newer version none of them", () => {
		expect(lines("v=1&loan=car:500").lines).toEqual([
			{ kind: "car", amount: 50000 },
		]);
		expect(readLink("loan=car:500&v=2")).toEqual({ kind: "newer" });
	});

	it("reads 20 lines of the longest amounts and a salary, inside the length limit", () => {
		// The colon percent-encoded, as some apps write it: the longest a real line gets.
		const hash = [
			"gross=100000.00&age=99&status=married&spouse=not-working&kids=20&epf=5000000.00&epftype=conventional&skbbk=1&zakat=1&wife=1&year=2026&v=1",
			...Array.from({ length: 20 }, () => "loan=personal%3A1000000.00"),
		].join("&");
		expect(hash.length).toBeLessThan(MAX_LENGTH);
		expect(lines(hash).lines).toHaveLength(20);
	});
});

describe("readLink: What you own (#320, decided on #283)", () => {
	const own = (hash: string) => {
		const link = readLink(hash);
		if (link.kind === "empty") return { own: null, notes: link.notes };
		if (link.kind !== "values") throw new Error(`${hash} read as ${link.kind}`);
		return { own: link.own, notes: link.notes };
	};
	const clean = { unusable: false, askedYear: null };
	const noted = { unusable: true, askedYear: null };

	it("has the 13 types llms.txt lists: every kind but EPF, by its id", () => {
		const types = [
			"bank",
			"fd",
			"asnb",
			"th",
			"unittrust",
			"prs",
			"sspn",
			"shares",
			"gold",
			"property",
			"vehicle",
			"otherinvest",
			"other",
		];
		expect(
			own(types.map((type, i) => `own=${type}:${i + 1}`).join("&")),
		).toEqual({
			own: {
				items: types.map((kind, i) => ({ kind, value: (i + 1) * 100 })),
				sejahtera: null,
				fleksibel: null,
			},
			notes: clean,
		});
	});

	it("reads items in the link's order, two of one type both kept, beside every other key", () => {
		const read = readLink(
			"#gross=5000&age=30&own=asnb:12000&own=gold:8500.50&own=asnb%3A100&loan=car:500&epfs=17000&epff=8000.25",
		);
		expect(read).toEqual({
			kind: "values",
			values: { ...NO_VALUES, salary: 500000, age: 30 },
			notes: clean,
			lines: [{ kind: "car", amount: 50000 }],
			own: {
				items: [
					{ kind: "asnb", value: 1200000 },
					{ kind: "gold", value: 850050 },
					{ kind: "asnb", value: 10000 },
				],
				sejahtera: 1700000,
				fleksibel: 800025,
			},
		} satisfies Link);
	});

	it("epf keeps meaning Akaun Persaraan; epfs and epff are Sejahtera and Fleksibel, first one wins", () => {
		const read = readLink("epf=85000&epfs=17000&epff=8000&epfs=1");
		expect(read).toMatchObject({
			values: { ...NO_VALUES, savings: 8500000 },
			own: { items: null, sejahtera: 1700000, fleksibel: 800000 },
		});
		// A link with only epf is as before: no What you own part of its own.
		expect(readLink("epf=85000")).toMatchObject({ own: null });
	});

	it("takes each account from RM0 to RM5,000,000, as epf", () => {
		expect(own("epfs=0&epff=5000000").own).toEqual({
			items: null,
			sejahtera: 0,
			fleksibel: 500000000,
		});
		for (const hash of [
			"epfs=5000000.01",
			"epff=-1",
			"epfs=1,000",
			"epff=RM10",
			"epfs=",
			"epff=1.005",
		])
			expect(own(hash), hash).toEqual({ own: null, notes: noted });
	});

	it("from 55 by the link's age only epf is read: epfs and epff are left out, with the note", () => {
		expect(own("age=55&epf=300000&epfs=1000&epff=2000")).toEqual({
			own: null,
			notes: noted,
		});
		expect(value("age=55&epf=300000&epfs=1000").savings).toBe(30000000);
		expect(own("age=54&epfs=1000").own).toMatchObject({ sejahtera: 100000 });
		// Items stay from 55.
		expect(own("age=60&own=bank:10&epfs=1")).toEqual({
			own: {
				items: [{ kind: "bank", value: 1000 }],
				sejahtera: null,
				fleksibel: null,
			},
			notes: noted,
		});
	});

	it("takes RM0.01 to RM100,000,000 an item, as the form", () => {
		expect(own("own=bank:0.01&own=property:100000000").own?.items).toEqual([
			{ kind: "bank", value: 1 },
			{ kind: "property", value: 10_000_000_000 },
		]);
	});

	it("takes RM0 for a bank account, as the form (#450)", () => {
		expect(own("own=bank:0&own=bank:0.00").own?.items).toEqual([
			{ kind: "bank", value: 0 },
			{ kind: "bank", value: 0 },
		]);
	});

	it.each([
		["own=epf:5000", "EPF, which has keys of its own"],
		["own=crypto:500", "a type that isn't one"],
		["own=Bank:500", "a type in capitals"],
		["own=toString:500", "a name every object has"],
		["own=unit_trust:500", "a spelling of its own"],
		["own=500", "no type"],
		["own=bank", "no value"],
		["own=bank:", "an empty value"],
		["own=:500", "an empty type"],
		["own=bank:500:1", "a second colon"],
		["own=fd:0", "zero, on any kind but a bank account"],
		["own=bank:100000000.01", "past RM100,000,000"],
		["own=bank:-5", "a sign"],
		["own=bank:1,200", "a comma"],
		["own=bank:RM500", '"RM"'],
		["own=gold:1.005", "a third decimal"],
		["own=", "an empty item"],
		["own=bank%3A5%", "a value that doesn't decode"],
	])("%s can't be used (%s): left out, with the note", (hash) => {
		expect(own(`${hash}&gross=5000`)).toEqual({ own: null, notes: noted });
		expect(own(`${hash}&own=th:5`)).toEqual({
			own: {
				items: [{ kind: "th", value: 500 }],
				sejahtera: null,
				fleksibel: null,
			},
			notes: noted,
		});
		expect(readLink(hash)).toEqual({ kind: "empty", notes: noted });
	});

	it("past 20 items: the first 20, with the usual note; ones that can't be used take no place", () => {
		expect(OWN_MAX).toBe(20);
		const many = Array.from({ length: 25 }, (_, i) => `own=bank:${i + 1}`);
		const read = own(many.join("&"));
		expect(read.notes).toEqual(noted);
		expect(read.own?.items?.map((item) => item.value)).toEqual(
			Array.from({ length: 20 }, (_, i) => (i + 1) * 100),
		);
		const twenty = own(["own=boat:5", ...many.slice(0, 20)].join("&"));
		expect(twenty.own?.items).toHaveLength(20);
		expect(own(many.slice(0, 20).join("&")).notes).toEqual(clean);
	});

	it("v stays 1: a newer version reads none of it", () => {
		expect(readLink("own=bank:5&v=2")).toEqual({ kind: "newer" });
	});

	it("reads 20 items and 20 lines of the longest values, with every other key, inside the length limit", () => {
		const hash = [
			"gross=100000.00&age=54&status=married&spouse=not-working&kids=20&epf=5000000.00&epfs=5000000.00&epff=5000000.00&epftype=conventional&skbbk=1&zakat=1&wife=1&year=2026&v=1",
			...Array.from({ length: 20 }, () => "loan=personal%3A1000000.00"),
			...Array.from({ length: 20 }, () => "own=otherinvest%3A100000000.00"),
		].join("&");
		expect(hash.length).toBeLessThan(MAX_LENGTH);
		const read = readLink(hash);
		expect(read).toMatchObject({
			kind: "values",
			notes: clean,
			own: { sejahtera: 500000000, fleksibel: 500000000 },
		});
		if (read.kind !== "values") throw new Error("not read");
		expect(read.lines).toHaveLength(20);
		expect(read.own?.items).toHaveLength(20);
	});

	it("past the length limit, a link of items alone can't be used, and brings nothing", () => {
		const hash = Array.from({ length: 120 }, () => "own=bank:100000000").join(
			"&",
		);
		expect(hash.length).toBeGreaterThan(MAX_LENGTH);
		expect(readLink(hash)).toEqual({
			kind: "empty",
			notes: noted,
		} satisfies Link);
	});
});

describe("writeLink", () => {
	it.each([
		"gross=8000.5&age=41&status=married&spouse=not-working&kids=2&epf=0.01&epftype=conventional&year=2025&skbbk=0&zakat=1&wife=1",
		"gross=1700",
		"status=married",
		"age=60&epf=5000000",
		"gross=6000&age=38&status=divorced-or-widowed&kids=1",
		"status=single",
	])("reads back what it writes: %s", (hash) => {
		const read = value(hash);
		expect(value(writeLink(read))).toEqual(read);
	});

	it("writes divorced or widowed as its own value", () => {
		expect(
			writeLink({
				...value("gross=6000"),
				status: "divorced-or-widowed",
				children: 1,
			}),
		).toBe("gross=6000&status=divorced-or-widowed&kids=1");
	});
});
