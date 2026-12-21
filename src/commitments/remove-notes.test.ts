// What a removed line takes and leaves (#437): its Tax relief parts, read from the saved record or,
// while a prefilled link's lines show, from the link's in the tab; and the What you own item it's
// linked to. Every way a part can name a line, and every way it can fail to.

import { afterEach, describe, expect, it } from "vitest";
import { keepUnsaved } from "#/prefill/held";
import { NO_VALUES } from "#/prefill/link";
import { taxStorageKey } from "#/tax/storage";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";
import type { Line } from "./index";
import { partsName, removeNotes } from "./remove-notes";
import { commitmentsStorageKey } from "./storage";

afterEach(() => {
	localStorage.clear();
	sessionStorage.clear();
});

const HOUSE: Line = {
	id: 1,
	kind: "house",
	amount: 200_000,
	name: "",
	enteredIn: "2026-12",
};
const key = { line: 1, kind: "house" as const };
const savedTax = (record: Record<string, unknown>) =>
	localStorage.setItem(
		taxStorageKey,
		JSON.stringify({ version: 1, years: {}, ...record }),
	);
const own = (items: unknown[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 3, items }),
	);
/** The Commitments list as kept, where a line's link to What you own is read from. */
const kept = (lines: Line[]) =>
	localStorage.setItem(commitmentsStorageKey, JSON.stringify({ lines }));
const item = (id: number, kind: string, name = "") => ({
	id,
	kind,
	name,
	value: 90_000_000,
	asAt: "2026-12",
});

describe("partsName", () => {
	it.each([
		[
			"a Counts as answer",
			{ lines: [{ ...key, countsAs: "none" }], years: {} },
		],
		[
			"a year's figure",
			{ years: { 2026: { overrides: [{ ...key, amount: 1 }] } } },
		],
		[
			"a year's statement interest",
			{ years: { 2025: { statementInterest: [{ ...key, amount: 1 }] } } },
		],
	])("names the line by %s", (_, parts) => {
		expect(partsName(parts as never, HOUSE)).toBe(true);
	});

	it.each([
		["nothing", { years: {} }],
		[
			"another line's id",
			{ lines: [{ ...key, line: 2, countsAs: "none" }], years: {} },
		],
		[
			"its id under another kind",
			{ lines: [{ ...key, kind: "car", countsAs: "none" }], years: {} },
		],
		["an empty year", { years: { 2026: { overrides: [] } } }],
	])("doesn't name it with %s", (_, parts) => {
		expect(partsName(parts as never, HOUSE)).toBe(false);
	});
});

describe("removeNotes", () => {
	it("nothing saved: nothing goes, nothing stays", () => {
		expect(removeNotes(HOUSE)).toEqual({ tax: false, own: null });
	});

	it("the saved Tax relief record's answer for it", () => {
		savedTax({ lines: [{ ...key, countsAs: "firstHomeLoanInterest" }] });
		expect(removeNotes(HOUSE).tax).toBe(true);
		expect(removeNotes({ ...HOUSE, id: 2 }).tax).toBe(false);
	});

	it("the linked item, with its name, or none when it's gone or isn't a property or vehicle", () => {
		own([
			item(3, "property", "Teres Bangi"),
			item(5, "vehicle"),
			item(6, "bank"),
		]);
		const linked = (line: Line) => {
			kept([line]);
			return line;
		};
		expect(removeNotes(linked({ ...HOUSE, assetId: 3 })).own).toEqual({
			kind: "property",
			name: "Teres Bangi",
		});
		expect(
			removeNotes(linked({ ...HOUSE, kind: "car", assetId: 5 })).own,
		).toEqual({
			kind: "vehicle",
			name: "",
		});
		expect(removeNotes(linked({ ...HOUSE, assetId: 6 })).own).toBeNull();
		expect(removeNotes(linked({ ...HOUSE, assetId: 9 })).own).toBeNull();
		// Not linked: the item with its id isn't its.
		expect(removeNotes(linked(HOUSE)).own).toBeNull();
	});

	it("the link as kept, not the page's out-of-date copy of it (CR437-3)", () => {
		own([item(3, "property", "Teres Bangi"), item(4, "property", "Flat PJ")]);
		// What you own, in another tab, linked item 4 after this page read the line unlinked.
		kept([{ ...HOUSE, assetId: 4 }]);
		expect(removeNotes(HOUSE).own).toEqual({
			kind: "property",
			name: "Flat PJ",
		});
		// The page still shows item 3's link; What you own has since moved it to item 4.
		expect(removeNotes({ ...HOUSE, assetId: 3 }).own).toEqual({
			kind: "property",
			name: "Flat PJ",
		});
		// Taken off there: nothing stays linked, whatever the page's copy says.
		kept([HOUSE]);
		expect(removeNotes({ ...HOUSE, assetId: 3 }).own).toBeNull();
		// A line that isn't kept (removed in another tab) is linked to nothing.
		kept([]);
		expect(removeNotes({ ...HOUSE, assetId: 3 }).own).toBeNull();
	});

	it("while a link's lines show: the link's Tax relief parts, not the saved record's, and no item", () => {
		savedTax({ lines: [{ ...key, countsAs: "none" }] });
		own([item(3, "property", "Teres Bangi")]);
		kept([{ ...HOUSE, assetId: 3 }]);
		const link = {
			values: NO_VALUES,
			notes: { unusable: false, askedYear: null },
			commitments: [HOUSE],
		};
		keepUnsaved(link);
		// The saved answer is about the saved line 1, not the link's.
		expect(removeNotes({ ...HOUSE, assetId: 3 })).toEqual({
			tax: false,
			own: null,
		});
		keepUnsaved({
			...link,
			tax: { lines: [{ ...key, countsAs: "none" }], years: {} },
		});
		expect(removeNotes(HOUSE).tax).toBe(true);
	});

	it("a link that carried no commitments leaves the saved list's", () => {
		savedTax({ lines: [{ ...key, countsAs: "none" }] });
		keepUnsaved({
			values: NO_VALUES,
			notes: { unusable: false, askedYear: null },
		});
		expect(removeNotes(HOUSE).tax).toBe(true);
	});
});
