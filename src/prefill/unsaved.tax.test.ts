// Tax relief's answers about a prefilled link's lines (#332, spec #305 story 74, decided on #295.5):
// held in the tab with the link, never in `petawang-tax` until Save; Save keeps them under the ids
// the lines are saved with, Discard drops them. Through the modules' own functions, with storage as
// the browser has it.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Line } from "#/commitments";
import {
	clearCommitments,
	commitmentsStorageKey,
	loadCommitments,
	saveCommitments,
} from "#/commitments/storage";
import { clear } from "#/salary/storage";
import {
	clearTax,
	emptyRecord,
	type LineParts,
	linePartsOf,
	loadTax,
	saveTax,
	taxStorageKey,
	withAnswer,
	withLineParts,
	withOverride,
	withStatement,
	withYear,
} from "#/tax/storage";
import {
	arrive,
	dropUnsaved,
	editUnsaved,
	editUnsavedCommitments,
	editUnsavedTax,
	readUnsaved,
	saveUnsaved,
	unsavedStorageKey,
} from "./unsaved";

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	clearCommitments();
	clearTax();
	dropUnsaved();
	localStorage.clear();
	sessionStorage.clear();
});

const line = (part: Partial<Line> & Pick<Line, "id" | "kind">): Line => ({
	amount: 25_000,
	name: "",
	enteredIn: "2026-12",
	...part,
});
const kept = () => JSON.parse(localStorage.getItem(taxStorageKey) ?? "null");
const held = () =>
	JSON.parse(sessionStorage.getItem(unsavedStorageKey) ?? "null");

/** Saved: a house loan (1) answered "Doesn't count", and a life policy (2), lines given up to 5. */
const SAVED: Line[] = [
	line({ id: 1, kind: "house", amount: 185_000, name: "Rumah" }),
	line({ id: 2, kind: "insurance", name: "Life policy" }),
];
function savedEverything() {
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({ lines: SAVED, lastId: 5 }),
	);
	let record = withAnswer(emptyRecord(), SAVED[0], "none");
	record = withAnswer(record, SAVED[1], "lifeInsurance");
	record = withYear(record, 2026, {
		entries: [{ id: 1, relief: "medical", amount: 80_000, name: "Dental" }],
		tp1: "no",
	});
	saveTax(record);
}

/** The link's lines in the tab: an insurance (1) and a house loan (2), numbered from 1. */
const openLink = () =>
	arrive("#pay=insurance:250&loan=house:1850", { kind: "empty" });
const linkLines = () => readUnsaved()?.commitments ?? [];

/** Answers on the page to the link's lines, as the page makes them: over the saved record. */
function answerLinkLines(): LineParts {
	const [insurance, house] = linkLines();
	let view = withLineParts(
		loadTax().record,
		readUnsaved()?.tax ?? { years: {} },
	);
	view = withAnswer(view, insurance, "educationMedicalInsurance");
	view = withOverride(view, 2026, insurance, 120_000);
	view = withAnswer(view, house, "firstHomeLoanInterest", undefined, "low");
	view = withStatement(view, 2025, house, 900_000);
	const parts = linePartsOf(view);
	editUnsavedTax(parts);
	return parts;
}

describe("the page's line parts (#332)", () => {
	it("a link's parts take the place of the record's line parts; its entries and answers for the year stay", () => {
		savedEverything();
		const record = loadTax().record;
		const parts: LineParts = {
			lines: [
				{ line: 1, kind: "insurance", countsAs: "educationMedicalInsurance" },
			],
			years: {
				2025: { overrides: [{ line: 1, kind: "insurance", amount: 5 }] },
			},
		};
		const view = withLineParts(record, parts);
		expect(view.lines).toEqual(parts.lines);
		expect(view.years[2025]).toEqual({
			entries: [],
			overrides: [{ line: 1, kind: "insurance", amount: 5 }],
		});
		expect(view.years[2026]?.entries).toEqual(record.years[2026]?.entries);
		expect(view.years[2026]?.tp1).toBe("no");
		expect(linePartsOf(view)).toEqual(parts);
		// No parts: no answers about lines at all, not the saved ones.
		expect(withLineParts(record, { years: {} }).lines).toBeUndefined();
	});
});

describe("answers about a link's lines, held in the tab (#332)", () => {
	it("are held with the link, never on the device; edits to the details or lines keep them", () => {
		savedEverything();
		const before = localStorage.getItem(taxStorageKey);
		openLink();
		const parts = answerLinkLines();
		expect(localStorage.getItem(taxStorageKey)).toBe(before);
		expect(readUnsaved()?.tax).toEqual(parts);
		editUnsaved({ salary: 600_000 });
		editUnsavedCommitments(linkLines());
		expect(readUnsaved()?.tax).toEqual(parts);
	});

	it("are read back through the record's own checks: a bad answer is dropped", () => {
		openLink();
		sessionStorage.setItem(
			unsavedStorageKey,
			JSON.stringify({
				...held(),
				tax: {
					lines: [
						{ line: 1, kind: "insurance", countsAs: "lifeInsurance" },
						{ line: 2, kind: "house", countsAs: "lifeInsurance" },
						{ line: "x", kind: "car", countsAs: "none" },
					],
					years: {
						2026: { overrides: [{ line: 1, kind: "insurance", amount: -1 }] },
					},
				},
			}),
		);
		expect(readUnsaved()?.tax).toEqual({
			lines: [{ line: 1, kind: "insurance", countsAs: "lifeInsurance" }],
			years: {},
		});
	});

	it("need the link's lines: none held for a link of details only", () => {
		arrive("#gross=6000&age=30", { kind: "empty" });
		editUnsavedTax({
			lines: [{ line: 1, kind: "insurance", countsAs: "lifeInsurance" }],
			years: {},
		});
		expect(readUnsaved()?.tax).toBeUndefined();
		expect(held().tax).toBeUndefined();
	});

	it("Discard drops them, and the saved answers are as they were", () => {
		savedEverything();
		const before = localStorage.getItem(taxStorageKey);
		openLink();
		answerLinkLines();
		dropUnsaved();
		expect(readUnsaved()).toBeNull();
		expect(localStorage.getItem(taxStorageKey)).toBe(before);
	});

	it("a new link drops the last link's answers", () => {
		openLink();
		answerLinkLines();
		arrive("#loan=car:700", { kind: "empty" });
		expect(readUnsaved()?.tax).toBeUndefined();
	});

	it("Save keeps each under the id its line is saved with, above every id given; the replaced lines' answers go with them", () => {
		savedEverything();
		openLink();
		answerLinkLines();
		saveUnsaved();
		// The link's lines are saved as 6 and 7: 5 was the last id given.
		const saved = loadCommitments().lines;
		expect(saved.map(({ id, kind }) => [id, kind])).toEqual([
			[6, "insurance"],
			[7, "house"],
		]);
		const record = kept();
		// Lines 1 and 2 were replaced: nothing about them stays on the device (CR332-3).
		expect(record.lines).toEqual([
			{ line: 6, kind: "insurance", countsAs: "educationMedicalInsurance" },
			{
				line: 7,
				kind: "house",
				countsAs: "firstHomeLoanInterest",
				price: "low",
			},
		]);
		expect(record.years[2026].overrides).toEqual([
			{ line: 6, kind: "insurance", amount: 120_000 },
		]);
		expect(record.years[2026].entries).toEqual([
			{ id: 1, relief: "medical", amount: 80_000, name: "Dental" },
		]);
		expect(record.years[2026].tp1).toBe("no");
		expect(record.years[2025].statementInterest).toEqual([
			{ line: 7, kind: "house", amount: 900_000 },
		]);
		expect(readUnsaved()).toBeNull();
	});

	it("Save leaves out an answer whose line was removed, or is another purpose now, on Commitments", () => {
		saveCommitments([line({ id: 1, kind: "car" })]);
		arrive("#pay=insurance:250&pay=other:300&loan=house:1850", {
			kind: "empty",
		});
		const [insurance, other, house] = linkLines();
		let view = withAnswer(emptyRecord(), insurance, "lifeInsurance");
		view = withAnswer(view, other, "sports");
		view = withAnswer(view, house, "none");
		editUnsavedTax(linePartsOf(view));
		// On Commitments: the insurance removed, the other payment now childcare.
		editUnsavedCommitments([{ ...other, purpose: "childcare" }, house]);
		saveUnsaved();
		expect(loadCommitments().lines.map(({ id }) => id)).toEqual([2, 3]);
		expect(kept().lines).toEqual([
			{ line: 3, kind: "house", countsAs: "none" },
		]);
	});

	it("an answer goes with its line removed on Commitments: a line added there with its id is asked again (CR332-1)", () => {
		openLink();
		answerLinkLines();
		const [insurance, house] = linkLines();
		// On Commitments: the house loan (2) removed, then a new house loan added. Nothing is saved
		// on the device, so it takes id 2 again.
		editUnsavedCommitments([insurance]);
		expect(readUnsaved()?.tax).toEqual({
			lines: [
				{ line: 1, kind: "insurance", countsAs: "educationMedicalInsurance" },
			],
			years: {
				2026: { overrides: [{ line: 1, kind: "insurance", amount: 120_000 }] },
			},
		});
		const added = { ...house, amount: 210_000 };
		editUnsavedCommitments([insurance, added]);
		const tax = readUnsaved()?.tax;
		expect(tax?.lines?.some((a) => a.line === added.id)).toBe(false);
		expect(tax?.years[2025]).toBeUndefined();
		saveUnsaved();
		expect(loadCommitments().lines.map(({ id, kind }) => [id, kind])).toEqual([
			[1, "insurance"],
			[2, "house"],
		]);
		expect(kept().lines).toEqual([
			{ line: 1, kind: "insurance", countsAs: "educationMedicalInsurance" },
		]);
		expect(kept().years[2025]).toBeUndefined();
	});

	it("Save with Commitments blocked keeps the saved answers: the list on the device is the one before (CR332-3)", () => {
		savedEverything();
		const before = kept().lines;
		openLink();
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
		try {
			saveUnsaved();
		} finally {
			vi.unstubAllGlobals();
		}
		expect(kept().lines).toEqual(before);
	});

	it("Save with no answers about the link's lines writes no record", () => {
		openLink();
		saveUnsaved();
		expect(localStorage.getItem(taxStorageKey)).toBeNull();
	});
});
