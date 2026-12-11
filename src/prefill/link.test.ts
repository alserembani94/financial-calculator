import { describe, expect, it } from "vitest";
import {
	type Link,
	NO_VALUES,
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
		"#%E0%A4%A",
		`#${"x".repeat(1001)}`,
	])("%j is no link", (hash) => {
		expect(readLink(hash)).toEqual({ kind: "none" } satisfies Link);
	});

	it("reads up to 1000 characters; a longer link can't be used, and brings nothing (SEC183-1)", () => {
		const pad = (to: number, start: string) =>
			`${start}&pad=${"x".repeat(to - start.length - 5)}`;
		expect(pad(1000, "gross=8000")).toHaveLength(1000);
		expect(value(pad(1000, "gross=8000")).salary).toBe(800000);
		expect(readLink(pad(1001, "gross=8000"))).toEqual({
			kind: "empty",
			notes: { unusable: true, askedYear: null },
		} satisfies Link);
	});

	it.each([
		["gross=abc", { unusable: true, askedYear: null }],
		["gross=&age=", { unusable: true, askedYear: null }],
		["gross", { unusable: true, askedYear: null }],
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
