// What you own's amounts for Tax relief (#439): each scheme with a figure for the chosen year as a
// row under its relief, SSPN's paid in less taken out once "For your own child?" is yes, and an
// entry typed for the same relief set aside, never both counted (Atif, #439).

import { describe, expect, it } from "vitest";
import type { EpfItem, ValueItem } from "#/what-you-own/index";
import { countedEntries, ownRows, ownSources, setAsideReliefs } from "./own";
import type { PaidEntry } from "./storage";

const sspn = (more: Partial<ValueItem> = {}): ValueItem => ({
	id: 2,
	kind: "sspn",
	name: "",
	asAt: "2026-12",
	value: 1_200_000,
	paidThisYear: { year: 2026, amount: 300_000 },
	takenOutThisYear: { year: 2026, amount: 50_000 },
	...more,
});
const prs = (more: Partial<ValueItem> = {}): ValueItem => ({
	id: 4,
	kind: "prs",
	name: "",
	asAt: "2026-12",
	value: 800_000,
	paidThisYear: { year: 2026, amount: 300_000 },
	...more,
});
const epf: EpfItem = {
	id: 3,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
	enteredOn: "2026-12-01",
	paidThisYear: { year: 2026, amount: 1_200_000 },
};
const entry = (part: Partial<PaidEntry>): PaidEntry => ({
	id: 1,
	relief: "sspn",
	amount: 100_000,
	name: "",
	...part,
});

describe("ownRows", () => {
	it("gives each scheme with a figure for the chosen year its row, under its relief", () => {
		expect(ownRows([sspn(), prs(), epf], 2026, "yes")).toEqual([
			{
				scheme: "sspn",
				relief: "sspn",
				figure: 250_000,
				sspn: { paidIn: 300_000, takenOut: 50_000 },
				counts: true,
				withdrawnToZero: false,
			},
			{
				scheme: "prs",
				relief: "prsDeferredAnnuity",
				figure: 300_000,
				counts: true,
			},
			{
				scheme: "epfVoluntary",
				relief: "voluntaryEpf",
				figure: 1_200_000,
				counts: true,
			},
		]);
	});

	it("reads only figures labelled with the chosen year: none for 2025 from 2026's", () => {
		expect(ownRows([sspn(), prs(), epf], 2025, "yes")).toEqual([]);
		expect(
			ownRows(
				[prs({ paidThisYear: { year: 2025, amount: 70_000 } })],
				2025,
				undefined,
			),
		).toEqual([
			{
				scheme: "prs",
				relief: "prsDeferredAnnuity",
				figure: 70_000,
				counts: true,
			},
		]);
	});

	it("SSPN counts only once answered yes, and never below RM 0", () => {
		expect(ownRows([sspn()], 2026, undefined)[0]?.counts).toBe(false);
		expect(ownRows([sspn()], 2026, "no")[0]?.counts).toBe(false);
		const out = sspn({ takenOutThisYear: { year: 2026, amount: 900_000 } });
		expect(ownRows([out], 2026, "yes")[0]?.figure).toBe(0);
	});

	it("SSPN brought to RM 0 by withdrawals doesn't count, so a typed SSPN entry counts instead (Atif, 2026-12-21)", () => {
		const out = sspn({
			paidThisYear: { year: 2026, amount: 100_000 },
			takenOutThisYear: { year: 2026, amount: 300_000 },
		});
		const rows = ownRows([out], 2026, "yes");
		expect(rows[0]).toMatchObject({
			figure: 0,
			counts: false,
			withdrawnToZero: true,
		});
		expect(setAsideReliefs(rows)).toEqual([]);
		expect(
			countedEntries(
				[entry({ id: 1, relief: "sspn", amount: 200_000 })],
				setAsideReliefs(rows),
			).map((e) => e.id),
		).toEqual([1]);
	});
});

describe("ownSources and the entries set aside", () => {
	it("counts each row that counts, and sets aside entries for those reliefs only", () => {
		const rows = ownRows([sspn(), prs()], 2026, "no");
		expect(ownSources(rows)).toEqual([
			{
				id: -2,
				relief: "prsDeferredAnnuity",
				amount: 300_000,
				name: "",
				own: "prs",
			},
		]);
		expect(setAsideReliefs(rows)).toEqual(["prsDeferredAnnuity"]);
		const entries = [
			entry({ id: 1, relief: "sspn" }),
			entry({ id: 2, relief: "prsDeferredAnnuity" }),
			entry({ id: 3, relief: "medical" }),
		];
		expect(
			countedEntries(entries, setAsideReliefs(rows)).map((e) => e.id),
		).toEqual([1, 3]);
		// Answered yes, SSPN's typed entry is set aside too.
		const yes = ownRows([sspn(), prs()], 2026, "yes");
		expect(
			countedEntries(entries, setAsideReliefs(yes)).map((e) => e.id),
		).toEqual([3]);
	});
});
