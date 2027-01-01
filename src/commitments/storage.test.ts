// Seam 2 of Commitments (spec #205 "Testing Decisions"; #218): what's kept on the device, read
// back with every value checked, as Salary's storage tests do.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { taxStorageKey } from "#/tax/storage";
import { type Line, monthlyAmount } from "./index";
import {
	clearCommitments,
	commitmentsSaved,
	commitmentsStorageKey,
	lastIdKept,
	loadCommitments,
	nextId,
	saveCommitments,
	saveSalaryPaid,
	thisMonth,
} from "./storage";

const put = (value: unknown) =>
	localStorage.setItem(commitmentsStorageKey, JSON.stringify(value));

const kept = () =>
	JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null") as Record<
		string,
		unknown
	>;

const line = (more: Partial<Line> = {}): Line => ({
	id: 1,
	kind: "car",
	amount: 70_670,
	name: "Myvi",
	enteredIn: "2026-11",
	...more,
});

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clearCommitments();
	localStorage.clear();
});

describe("saved commitments", () => {
	it("are an empty list on a first visit", () => {
		expect(loadCommitments()).toEqual({ lines: [], blocked: false });
	});

	it("read back what was saved, in their own record beside Salary's", () => {
		const lines = [
			line(),
			line({ id: 2, kind: "rent", amount: 90_000, name: "" }),
		];
		expect(saveCommitments(lines)).toBe(true);
		expect(loadCommitments()).toEqual({ lines, blocked: false });
		expect(
			JSON.parse(localStorage.getItem("petawang-commitments") ?? ""),
		).toEqual({ lines });
		expect(localStorage.getItem("petawang-salary")).toBeNull();
	});

	it.each([
		["null", "null"],
		["no lines", "{}"],
	])("read as empty when the record is %s", (_, raw) => {
		localStorage.setItem(commitmentsStorageKey, raw);
		expect(loadCommitments()).toEqual({ lines: [], blocked: false });
	});

	it.each([
		["not JSON", "{lines"],
		["an array", "[]"],
		["lines not a list", '{"lines":{"0":{}}}'],
	])(
		"read as empty, and as not read cleanly, when the record is %s (CR330-2)",
		(_, raw) => {
			localStorage.setItem(commitmentsStorageKey, raw);
			expect(loadCommitments()).toEqual({
				lines: [],
				blocked: false,
				unreadable: true,
			});
		},
	);

	it("drop each line that fails its check, keeping the rest", () => {
		const good = line();
		put({
			lines: [
				good,
				null,
				"car",
				[],
				line({ id: 0 }),
				line({ id: 2.5 }),
				{ ...line({ id: 3 }), kind: "loan" },
				{ ...line({ id: 4 }), kind: "__proto__" },
				line({ id: 5, amount: 0 }),
				line({ id: 6, amount: 100_000_001 }),
				line({ id: 7, amount: 12.5 }),
				{ ...line({ id: 8 }), amount: "100" },
				// A second line with an id already read.
				line({ id: 1, kind: "house" }),
			],
		});
		expect(loadCommitments().lines).toEqual([good]);
		// Some kept lines didn't read: a page acting on a line being gone waits (CR330-2).
		expect(loadCommitments().unreadable).toBe(true);
	});

	it("keep a line whose optional parts are bad, without them", () => {
		put({
			lines: [
				{ id: 1, kind: "house", amount: 150_000 },
				{ ...line({ id: 2 }), name: 42, enteredIn: "2026-13" },
				line({ id: 3, enteredIn: "2027-01" }),
				line({ id: 4, name: `  ${"x".repeat(50)}  ` }),
				// Leading spaces don't count, and the cut leaves no space at the end (QA218-2).
				line({ id: 5, name: `     ${"y".repeat(39)} zz` }),
			],
		});
		expect(loadCommitments().lines).toEqual([
			{ id: 1, kind: "house", amount: 150_000, name: "", enteredIn: "2026-12" },
			line({ id: 2, name: "", enteredIn: "2026-12" }),
			line({ id: 3, enteredIn: "2026-12" }),
			line({ id: 4, name: "x".repeat(40) }),
			line({ id: 5, name: "y".repeat(39) }),
		]);
	});

	it("hold 20 lines at most, reading and saving", () => {
		const many = Array.from({ length: 25 }, (_, i) => line({ id: i + 1 }));
		put({ lines: many });
		expect(loadCommitments().lines).toEqual(many.slice(0, 20));
		saveCommitments(many);
		expect(loadCommitments().lines).toHaveLength(20);
	});

	it("give a new line the next id", () => {
		expect(nextId([])).toBe(1);
		expect(nextId([line({ id: 4 }), line({ id: 2 })])).toBe(5);
	});

	describe("never give a removed line's id again (QA330-1)", () => {
		it("remove the last line, then add: the new line takes the next id, not the removed one's", () => {
			const six = Array.from({ length: 6 }, (_, i) => line({ id: i + 1 }));
			saveCommitments(six);
			// Ids follow the list while nothing larger was removed: no extra field.
			expect(kept()).toEqual({ lines: six });
			const five = six.slice(0, 5);
			saveCommitments(five);
			expect(kept()).toEqual({ lines: five, lastId: 6 });
			expect(nextId(loadCommitments().lines)).toBe(7);
			// Added and removed again, over and over: never back down.
			saveCommitments([...five, line({ id: 7 })]);
			saveCommitments(five);
			expect(nextId(five)).toBe(8);
			saveCommitments([]);
			expect(kept()).toEqual({ lines: [], lastId: 7 });
			expect(nextId([])).toBe(8);
		});

		it("a record saved before lastId reads its largest line's id; a bad lastId is ignored", () => {
			put({ lines: [line({ id: 2 }), line({ id: 5 })] });
			expect(lastIdKept()).toBe(5);
			expect(nextId([line({ id: 2 })])).toBe(6);
			put({ lines: [line({ id: 2 })], lastId: "9" });
			expect(lastIdKept()).toBe(2);
			put({ lines: [line({ id: 2 })], lastId: -4 });
			expect(lastIdKept()).toBe(2);
			put({ lines: [line({ id: 2 })], lastId: 9 });
			expect(lastIdKept()).toBe(9);
			// Read as any record is: the field takes nothing from the list.
			expect(loadCommitments()).toEqual({
				lines: [line({ id: 2 })],
				blocked: false,
			});
		});

		it("an older build's save drops lastId: the largest line's id stands in", () => {
			saveCommitments([line({ id: 1 }), line({ id: 2 })]);
			saveCommitments([line({ id: 1 })]);
			expect(kept().lastId).toBe(2);
			// An older build writes only lines and the guarantor.
			put({ lines: [line({ id: 1 })] });
			expect(nextId([line({ id: 1 })])).toBe(2);
		});

		it("with storage full, this tab's copy keeps it", () => {
			saveCommitments([line({ id: 1 }), line({ id: 2 })]);
			const real = localStorage;
			vi.stubGlobal("localStorage", {
				getItem: (key: string) => real.getItem(key),
				setItem: (key: string, value: string) => {
					if (key === commitmentsStorageKey)
						throw new DOMException("Full", "QuotaExceededError");
					real.setItem(key, value);
				},
				removeItem: (key: string) => real.removeItem(key),
			});
			expect(saveCommitments([line({ id: 1 })])).toBe(false);
			expect(lastIdKept()).toBe(2);
			expect(nextId([line({ id: 1 })])).toBe(3);
		});
	});

	it("name this month as the device's calendar does", () => {
		expect(thisMonth()).toBe("2026-12");
		expect(thisMonth(new Date(2027, 0, 1))).toBe("2027-01");
	});
});

describe("with storage blocked", () => {
	it("keep the list for this tab, and say so", () => {
		vi.stubGlobal("localStorage", {
			getItem: () => {
				throw new Error("blocked");
			},
			setItem: () => {
				throw new Error("blocked");
			},
			removeItem: () => {
				throw new Error("blocked");
			},
		});
		expect(loadCommitments()).toEqual({ lines: [], blocked: true });
		expect(saveCommitments([line()])).toBe(false);
		expect(loadCommitments()).toEqual({ lines: [line()], blocked: true });
		clearCommitments();
		expect(loadCommitments()).toEqual({ lines: [], blocked: true });
	});

	it("read-only: what was kept still shows, so the next save doesn't start from an empty list (#653)", () => {
		saveCommitments([line()]);
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: () => {
				throw new DOMException("Full", "QuotaExceededError");
			},
			removeItem: () => {},
		});
		expect(loadCommitments()).toEqual({ lines: [line()], blocked: true });
	});

	/** Storage that reads, and takes the probe, but refuses the record: full (CR218-2). */
	const fill = () => {
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: (key: string, value: string) => {
				if (key === commitmentsStorageKey)
					throw new DOMException("Full", "QuotaExceededError");
				real.setItem(key, value);
			},
			removeItem: (key: string) => real.removeItem(key),
		});
		return real;
	};

	it("full: this tab's copy shows, and it's reported as not kept, not as saved (CR218-2)", () => {
		saveCommitments([line()]);
		const real = fill();
		const more = [line(), line({ id: 2, kind: "rent", name: "" })];
		expect(saveCommitments(more)).toBe(false);
		// Read again, as the page does on the way back from Salary in the same tab.
		expect(loadCommitments()).toEqual({ lines: more, blocked: true });
		// What's kept is still the older list.
		expect(JSON.parse(real.getItem(commitmentsStorageKey) ?? "").lines).toEqual(
			[line()],
		);
	});

	it("full: once a save works again, what's kept is read, not this tab's copy", () => {
		fill();
		expect(saveCommitments([line()])).toBe(false);
		vi.unstubAllGlobals();
		expect(saveCommitments([line({ name: "Axia" })])).toBe(true);
		expect(loadCommitments()).toEqual({
			lines: [line({ name: "Axia" })],
			blocked: false,
		});
	});

	it("full: clearing forgets this tab's copy and the kept list", () => {
		saveCommitments([line()]);
		fill();
		saveCommitments([line(), line({ id: 2 })]);
		clearCommitments();
		expect(loadCommitments()).toEqual({ lines: [], blocked: false });
	});
});

// #221: the details a card, a BNPL plan, insurance and other payments keep, each read on its own.
describe("saved details (#221)", () => {
	const read = (more: Record<string, unknown>) => {
		put({ lines: [{ ...line(), name: "", ...more }] });
		return loadCommitments().lines;
	};

	it("read back as saved", () => {
		const lines: Line[] = [
			line({ id: 1, kind: "card", amount: 300_000, statement: "2026-11" }),
			line({
				id: 2,
				kind: "bnpl",
				amount: 12_000,
				paymentsLeft: 4,
				often: "fortnightly",
			}),
			line({ id: 3, kind: "insurance", amount: 120_000, often: "yearly" }),
			line({
				id: 4,
				kind: "otherPayment",
				amount: 5_000,
				often: "monthly",
				purpose: "roadTax",
			}),
		];
		saveCommitments(lines);
		expect(loadCommitments().lines).toEqual(lines);
	});

	it.each(["quarterly", "halfYearly"] as const)(
		"keep a payment made %s (#637)",
		(often) => {
			expect(read({ kind: "insurance", often })[0].often).toBe(often);
			expect(read({ kind: "rent", often })).toEqual([]);
		},
	);

	it("keep the next month it's due as picked, this one, a past or a later one (#638)", () => {
		for (const nextDue of ["2026-12", "2026-03", "2027-11"])
			expect(
				read({ kind: "insurance", often: "yearly", nextDue })[0].nextDue,
			).toBe(nextDue);
	});

	it.each([
		["a month that isn't one", { often: "yearly", nextDue: "2027-13" }],
		["not a month", { often: "yearly", nextDue: 202702 }],
		["on a monthly payment", { often: "monthly", nextDue: "2027-02" }],
		["on one that doesn't say how often", { nextDue: "2027-02" }],
	])("drop a due month that's %s, and keep the payment (#638)", (_, more) => {
		const [kept] = read({ kind: "insurance", ...more });
		expect(kept).toMatchObject({ kind: "insurance", amount: 70_670 });
		expect(kept).not.toHaveProperty("nextDue");
	});

	it("read a line saved before them as it was: monthly, no statement, no payments left, no purpose", () => {
		// #218's shape exactly.
		for (const kind of ["card", "bnpl", "insurance", "otherPayment"])
			expect(read({ kind }), kind).toEqual([
				{ id: 1, kind, amount: 70_670, name: "", enteredIn: "2026-11" },
			]);
	});

	it.each([
		["a month that isn't one", "2026-13"],
		["a later month", "2027-01"],
		["no year", "11"],
		["a number", 202611],
	])(
		"drop a card's statement month that's %s, and keep the card",
		(_, statement) => {
			expect(read({ kind: "card", statement })).toEqual([
				{ id: 1, kind: "card", amount: 70_670, name: "", enteredIn: "2026-11" },
			]);
		},
	);

	it("keep this month's statement", () => {
		expect(read({ kind: "card", statement: "2026-12" })[0].statement).toBe(
			"2026-12",
		);
	});

	it.each([0, 61, 2.5, "4", -1])(
		"drop payments left of %j, and keep the plan",
		(paymentsLeft) => {
			expect(read({ kind: "bnpl", paymentsLeft })[0]).not.toHaveProperty(
				"paymentsLeft",
			);
		},
	);

	it("keep payments left from 1 to 60", () => {
		expect(read({ kind: "bnpl", paymentsLeft: 1 })[0].paymentsLeft).toBe(1);
		expect(read({ kind: "bnpl", paymentsLeft: 60 })[0].paymentsLeft).toBe(60);
	});

	it.each([
		["bnpl", "yearly"],
		["insurance", "fortnightly"],
		["otherPayment", "weekly"],
		["rent", "yearly"],
		["card", "fortnightly"],
		["insurance", 12],
	])(
		"drop a %s line paid %j: read as monthly it would count the wrong amount",
		(kind, often) => {
			expect(read({ kind, often })).toEqual([]);
		},
	);

	it.each(["bnpl", "insurance", "otherPayment"])(
		"read a %s line with a null or missing frequency as monthly, not drop it (QA221-3)",
		(kind) => {
			for (const saved of [{ kind, often: null }, { kind }]) {
				const [kept] = read({ ...saved, amount: 120_000 });
				expect(kept).toMatchObject({ kind, amount: 120_000 });
				expect(kept).not.toHaveProperty("often");
				expect(monthlyAmount(kept)).toBe(120_000);
			}
		},
	);

	it("keep a frequency only on the kinds that ask, and monthly anywhere", () => {
		expect(read({ kind: "rent", often: "monthly" })[0]).not.toHaveProperty(
			"often",
		);
		expect(read({ kind: "bnpl", often: "fortnightly" })[0].often).toBe(
			"fortnightly",
		);
	});

	it("drop a purpose that isn't one, or on another kind", () => {
		expect(
			read({ kind: "otherPayment", purpose: "food" })[0],
		).not.toHaveProperty("purpose");
		expect(read({ kind: "rent", purpose: "zakat" })[0]).not.toHaveProperty(
			"purpose",
		);
		expect(read({ kind: "otherPayment", purpose: "zakat" })[0].purpose).toBe(
			"zakat",
		);
	});

	it("keep a zakat's kind, and drop one that isn't a kind or isn't on zakat, never the line (#651)", () => {
		const zakat = { kind: "otherPayment", purpose: "zakat" };
		expect(read({ ...zakat, zakatKind: "gold" })[0].zakatKind).toBe("gold");
		const [bad] = read({ ...zakat, zakatKind: "toString" });
		expect(bad).toMatchObject(zakat);
		expect(bad).not.toHaveProperty("zakatKind");
		expect(
			read({ kind: "otherPayment", purpose: "family", zakatKind: "gold" })[0],
		).not.toHaveProperty("zakatKind");
	});

	it("drop details that belong to another kind", () => {
		expect(
			read({ kind: "car", statement: "2026-11", paymentsLeft: 4 }),
		).toEqual([
			{ id: 1, kind: "car", amount: 70_670, name: "", enteredIn: "2026-11" },
		]);
	});
});

describe("saved interest and loan details (#222)", () => {
	const read = (more: Record<string, unknown>) => {
		put({ lines: [{ ...line(), name: "", ...more }] });
		return loadCommitments().lines;
	};
	const bare = (kind: string) => ({
		id: 1,
		kind,
		amount: 70_670,
		name: "",
		enteredIn: "2026-11",
	});

	it("read back as saved", () => {
		const lines: Line[] = [
			line({
				id: 1,
				interest: "flat",
				flatRate: 300,
				agreementMonths: 84,
				monthsLeft: 40,
				owed: 2_880_960,
				contract: "islamic",
			}),
			line({ id: 2, kind: "personal", interest: "balance" }),
			line({
				id: 3,
				kind: "otherLoan",
				monthsLeft: 12,
				contract: "notSure",
				lender: "cooperative",
			}),
			line({
				id: 4,
				kind: "house",
				owed: 35_000_000,
				contract: "conventional",
			}),
			line({ id: 5, kind: "ptptn", monthsLeft: 420 }),
		];
		saveCommitments(lines);
		expect(loadCommitments().lines).toEqual(lines);
	});

	it("read lines saved by #218 and #221 as they were: no interest, no details", () => {
		for (const kind of ["house", "car", "personal", "ptptn", "otherLoan"])
			expect(read({ kind }), kind).toEqual([bare(kind)]);
		// #221's card and BNPL shapes keep their details, and gain none.
		expect(read({ kind: "card", statement: "2026-11" })).toEqual([
			{ ...bare("card"), statement: "2026-11" },
		]);
		expect(read({ kind: "bnpl", paymentsLeft: 4, often: "monthly" })).toEqual([
			{ ...bare("bnpl"), paymentsLeft: 4, often: "monthly" },
		]);
	});

	it.each([
		["Flat", "a choice that isn't one"],
		[null, "null"],
		[1, "a number"],
	])(
		"drop an interest method of %j (%s), and keep the loan",
		(interest, _why) => {
			expect(read({ kind: "car", interest })).toEqual([bare("car")]);
		},
	);

	it("keep a flat rate and its months only with a flat rate, each within its bounds", () => {
		expect(
			read({ interest: "balance", flatRate: 300, agreementMonths: 84 }),
		).toEqual([{ ...bare("car"), interest: "balance" }]);
		for (const flatRate of [0, 3_001, 2.5, "300", null])
			expect(read({ interest: "flat", flatRate })[0], String(flatRate)).toEqual(
				{ ...bare("car"), interest: "flat" },
			);
		for (const flatRate of [1, 3_000])
			expect(read({ interest: "flat", flatRate })[0].flatRate).toBe(flatRate);
		for (const agreementMonths of [0, 421, 1.5, "84"])
			expect(read({ interest: "flat", agreementMonths })[0]).not.toHaveProperty(
				"agreementMonths",
			);
		for (const agreementMonths of [1, 420])
			expect(
				read({ interest: "flat", agreementMonths })[0].agreementMonths,
			).toBe(agreementMonths);
		// A flat rate with no method says nothing on its own.
		expect(read({ flatRate: 300 })).toEqual([bare("car")]);
	});

	it("keep months left from 1 to 420, and an amount owed from RM 0.01 to RM 10,000,000.00", () => {
		for (const monthsLeft of [0, 421, 2.5, "12", -1])
			expect(read({ monthsLeft })[0], String(monthsLeft)).not.toHaveProperty(
				"monthsLeft",
			);
		for (const monthsLeft of [1, 420])
			expect(read({ monthsLeft })[0].monthsLeft).toBe(monthsLeft);
		for (const owed of [0, 1_000_000_001, 1.5, "100"])
			expect(read({ owed })[0], String(owed)).not.toHaveProperty("owed");
		// Above a monthly amount's RM 1,000,000.00 limit: the amount owed has its own (PM222-3).
		for (const owed of [1, 100_000_001, 1_000_000_000])
			expect(read({ owed })[0].owed).toBe(owed);
	});

	it("keep interest on car and personal loans, details on loans with an instalment, who lends on other loans", () => {
		const details = {
			interest: "flat",
			flatRate: 300,
			monthsLeft: 12,
			owed: 100_000,
			contract: "islamic",
			lender: "family",
		};
		expect(read({ kind: "house", ...details })).toEqual([
			{ ...bare("house"), monthsLeft: 12, owed: 100_000, contract: "islamic" },
		]);
		expect(read({ kind: "otherLoan", ...details })).toEqual([
			{
				...bare("otherLoan"),
				monthsLeft: 12,
				owed: 100_000,
				contract: "islamic",
				lender: "family",
			},
		]);
		for (const kind of ["card", "bnpl", "rent", "insurance", "otherPayment"])
			expect(read({ kind, ...details }), kind).toEqual([bare(kind)]);
		expect(read({ kind: "otherLoan", lender: "bank" })).toEqual([
			bare("otherLoan"),
		]);
		expect(read({ kind: "car", contract: "sure" })).toEqual([bare("car")]);
	});
});

// #223: what counting down and the reminders read is kept as entered, however long ago, so an
// ended line or an old statement still reads, and the person decides what goes.
describe("what counts down (#223)", () => {
	it("keep a line's month, months left and payments left as entered, across years", () => {
		const lines: Line[] = [
			line({ id: 1, kind: "car", monthsLeft: 3, enteredIn: "2024-01" }),
			line({ id: 2, kind: "bnpl", paymentsLeft: 6, enteredIn: "2025-12" }),
			line({ id: 3, kind: "card", statement: "2025-06", enteredIn: "2025-06" }),
			line({ id: 4, kind: "rent", enteredIn: "2020-02" }),
		];
		saveCommitments(lines);
		expect(loadCommitments().lines).toEqual(lines);
	});

	it("read a month that's missing, not a month, or after this one as this month", () => {
		put({
			lines: [
				{ ...line({ id: 1, monthsLeft: 3 }), enteredIn: undefined },
				{ ...line({ id: 2, monthsLeft: 3 }), enteredIn: "2026-1" },
				{ ...line({ id: 3, monthsLeft: 3 }), enteredIn: 202611 },
				line({ id: 4, monthsLeft: 3, enteredIn: "2027-01" }),
			],
		});
		expect(loadCommitments().lines.map(({ enteredIn }) => enteredIn)).toEqual([
			"2026-12",
			"2026-12",
			"2026-12",
			"2026-12",
		]);
	});

	it("drop a statement month after this one, keeping the card", () => {
		put({ lines: [line({ kind: "card", statement: "2027-01" })] });
		expect(loadCommitments().lines).toEqual([line({ kind: "card" })]);
	});
});

// #226: "Have you guaranteed a loan for someone else?", kept in the same record as yes or no only.
describe("the guarantor answer (#226)", () => {
	it("is unanswered in a record saved before #226, whose lines read as before", () => {
		const lines = [line(), line({ id: 2, kind: "rent", amount: 90_000 })];
		put({ lines });
		const loaded = loadCommitments();
		expect(loaded).toEqual({ lines, blocked: false });
		expect("guarantor" in loaded).toBe(false);
	});

	it.each(["yes", "no"] as const)(
		"%s is kept beside the lines, and read back",
		(answer) => {
			expect(saveCommitments([line()], answer)).toBe(true);
			// The record holds the lines and the answer, and nothing else.
			expect(kept()).toEqual({ lines: [line()], guarantor: answer });
			expect(Object.keys(kept()).sort()).toEqual(["guarantor", "lines"]);
			expect(loadCommitments()).toEqual({
				lines: [line()],
				blocked: false,
				guarantor: answer,
			});
		},
	);

	it("isn't written at all until it's answered", () => {
		saveCommitments([line()]);
		expect(kept()).toEqual({ lines: [line()] });
		saveCommitments([line()], undefined);
		expect(Object.keys(kept())).toEqual(["lines"]);
	});

	it("is saved as yes or no only: anything else handed to it isn't written", () => {
		for (const other of ["Yes", "maybe", true, 1, { who: "brother" }, null])
			saveCommitments([line()], other as never);
		expect(kept()).toEqual({ lines: [line()] });
	});

	it.each([
		["Yes", "Yes"],
		["true", true],
		["1", 1],
		["null", null],
		["an object", { answer: "yes", amount: 5_000_000 }],
		["a list", ["yes"]],
		["empty", ""],
	])(
		"reads as unanswered when it's %s, and the lines still read",
		(_, value) => {
			put({ lines: [line()], guarantor: value });
			const loaded = loadCommitments();
			expect(loaded).toEqual({ lines: [line()], blocked: false });
			expect("guarantor" in loaded).toBe(false);
		},
	);

	it("is read on its own, even when the lines aren't", () => {
		put({ lines: "nonsense", guarantor: "yes" });
		expect(loadCommitments()).toEqual({
			lines: [],
			blocked: false,
			guarantor: "yes",
			unreadable: true,
		});
	});

	it("stays with the list when the lines change, and goes when the record is cleared", () => {
		saveCommitments([line()], "yes");
		saveCommitments([], "yes");
		expect(kept()).toEqual({ lines: [], guarantor: "yes", lastId: 1 });
		clearCommitments();
		expect(loadCommitments()).toEqual({ lines: [], blocked: false });
	});

	it("with storage blocked, lasts as this tab's copy, as the lines do", () => {
		vi.stubGlobal("localStorage", {
			getItem: () => null,
			setItem: () => {
				throw new Error("blocked");
			},
			removeItem: () => {
				throw new Error("blocked");
			},
		});
		expect(saveCommitments([line()], "no")).toBe(false);
		expect(loadCommitments()).toEqual({
			lines: [line()],
			blocked: true,
			guarantor: "no",
		});
		clearCommitments();
		expect(loadCommitments()).toEqual({ lines: [], blocked: true });
	});
});

describe("how each zakat is paid (#653)", () => {
	const zakat = (id: number, more: Partial<Line> = {}) =>
		line({ id, kind: "otherPayment", purpose: "zakat", name: "", ...more });
	const paid = () => loadCommitments().lines.map((each) => each.zakatPaid);
	/** Tax relief's one answer a year, as kept before each zakat had its own. */
	const earlier = (y2025?: string, y2026?: string) =>
		localStorage.setItem(
			taxStorageKey,
			JSON.stringify({
				version: 1,
				years: {
					2025: { entries: [], ...(y2025 && { zakat: y2025 }) },
					2026: { entries: [], ...(y2026 && { zakat: y2026 }) },
				},
			}),
		);

	it("drops an answer that isn't one, or is on fitrah or another purpose, never the line", () => {
		put({
			lines: [
				zakat(1, { zakatPaid: "payroll" }),
				{ ...zakat(2), zakatPaid: "employer" },
				zakat(3, { zakatKind: "fitrah", zakatPaid: "payroll" }),
				zakat(4, { purpose: "family", zakatPaid: "self" }),
			],
			salaryZakat: { paid: "both" },
		});
		expect(paid()).toEqual(["payroll", undefined, undefined, undefined]);
		expect(loadCommitments()).not.toHaveProperty("salaryPaid");
	});

	it("keeps Salary's beside the lines, through saves of either", () => {
		saveCommitments([line()], "yes");
		saveSalaryPaid("self");
		saveCommitments([line({ amount: 50_000 })]);
		expect(loadCommitments()).toMatchObject({
			lines: [{ amount: 50_000 }],
			guarantor: "yes",
			salaryPaid: "self",
		});
	});

	it("keeps Salary's paid once a year, its due month with it, and checks what it reads (#657)", () => {
		const yearly = {
			paid: "self",
			often: "yearly",
			nextDue: "2027-02",
		} as const;
		saveSalaryPaid(yearly);
		saveCommitments([line()]);
		expect(loadCommitments().salaryPaid).toEqual(yearly);
		saveSalaryPaid("payroll");
		expect(loadCommitments().salaryPaid).toBe("payroll");
		const read = (salaryZakat: unknown) => {
			put({ lines: [], salaryZakat });
			return loadCommitments().salaryPaid;
		};
		expect(read({ ...yearly, nextDue: "soon" })).toEqual({
			paid: "self",
			often: "yearly",
		});
		// Every month, as an employer takes it from each pay.
		expect(read({ ...yearly, paid: "payroll" })).toBe("payroll");
		expect(read({ ...yearly, often: "quarterly" })).toBe("self");
	});

	it("keeps Salary's with no list, which isn't a saved Commitments (#419)", () => {
		saveSalaryPaid("self");
		expect(loadCommitments().salaryPaid).toBe("self");
		expect(commitmentsSaved()).toBe(false);
		saveCommitments([]);
		expect(commitmentsSaved()).toBe(true);
		expect(loadCommitments().salaryPaid).toBe("self");
	});

	it.each([
		["both years the same", ["self", "self"], "self"],
		["one year answered", [undefined, "payroll"], "payroll"],
		["the years differ", ["self", "payroll"], undefined],
		["never answered", [], undefined],
	] as const)("takes Tax relief's earlier answers: %s", (_, given, want) => {
		earlier(...given);
		// With no line, they were about Salary's.
		expect(loadCommitments().salaryPaid).toBe(want);
		// A line with no kind replaced Salary's, so they were about it; fitrah isn't asked.
		put({
			lines: [zakat(1), zakat(2, { zakatKind: "fitrah" }), line({ id: 3 })],
		});
		expect(paid()).toEqual([want, undefined, undefined]);
		expect(loadCommitments().salaryPaid).toBeUndefined();
	});

	it("reads them once: after a save, a new line or a removed one doesn't take them", () => {
		earlier("payroll", "payroll");
		put({ lines: [zakat(1)] });
		const [first] = loadCommitments().lines;
		saveCommitments([first, zakat(2, { zakatKind: "savings" })]);
		expect(paid()).toEqual(["payroll", undefined]);
		saveCommitments([]);
		expect(loadCommitments()).not.toHaveProperty("salaryPaid");
		// Left where they were, for a tab open on an older build.
		expect(
			JSON.parse(localStorage.getItem(taxStorageKey) ?? "").years[2026].zakat,
		).toBe("payroll");
	});

	it("answers that differ aren't read again once a save has set them aside", () => {
		earlier("self", "payroll");
		saveCommitments([zakat(1)]);
		earlier(undefined, "payroll");
		expect(paid()).toEqual([undefined]);
	});
});
