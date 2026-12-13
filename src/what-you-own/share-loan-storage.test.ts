// What's kept for a property's share and its loan link (#314): What you own's record at version 3
// with the share, Commitments' record with each house or car loan's `assetId` (decision #282, 5),
// linking and unlinking on either side, an older record with neither, and an entry this build can't
// read, carried forward as it is. Also the hand-over from Commitments' offer.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Line } from "#/commitments";
import {
	clearCommitments,
	commitmentsStorageKey,
	linkAsset,
	loadCommitments,
	saveCommitments,
	unlinkAsset,
	withKeptLinks,
} from "#/commitments/storage";
import * as buildMain from "#/commitments/test/build-main/storage";
import {
	dropHeldLoan,
	fromLoanStorageKey,
	handOverLoan,
	heldLoan,
} from "./from-loan";
import type { ValueItem } from "./index";
import {
	clearWhatYouOwn,
	loadWhatYouOwn,
	saveWhatYouOwn,
	WHAT_YOU_OWN_VERSION,
	whatYouOwnStorageKey,
} from "./storage";

const putOwn = (value: unknown) =>
	localStorage.setItem(whatYouOwnStorageKey, JSON.stringify(value));
const keptOwn = () =>
	JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
		version: number;
		items: unknown[];
	};
const putLines = (lines: unknown[], more: object = {}) =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({ lines, ...more }),
	);
const keptLines = () =>
	(
		JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null") as {
			lines: Record<string, unknown>[];
		}
	).lines;

const house = (more: Partial<ValueItem> = {}): ValueItem => ({
	id: 4,
	kind: "property",
	name: "Rumah Kajang",
	asAt: "2026-12",
	value: 90_000_000,
	...more,
});
const line = (more: Partial<Line> = {}): Line => ({
	id: 1,
	kind: "house",
	amount: 185_000,
	name: "",
	enteredIn: "2026-12",
	...more,
});

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clearWhatYouOwn();
	clearCommitments();
	dropHeldLoan();
	localStorage.clear();
	sessionStorage.clear();
});

describe("What you own's record with a share (#314)", () => {
	it("keeps a property's or vehicle's share from version 3 on; all of it is no share", () => {
		expect(WHAT_YOU_OWN_VERSION).toBeGreaterThanOrEqual(4);
		const items = [
			house({ share: 5000 }),
			house({ id: 5, kind: "vehicle", share: 3333 }),
			house({ id: 6 }),
		];
		expect(saveWhatYouOwn(items)).toBe(true);
		expect(keptOwn()).toEqual({ version: WHAT_YOU_OWN_VERSION, items });
		expect(loadWhatYouOwn()).toEqual({ items, blocked: false });
		// 100% reads as no share.
		putOwn({ version: 3, items: [house({ share: 10_000 })] });
		expect(loadWhatYouOwn().items).toEqual([house()]);
	});

	it("reads a version 2 record, or one with no version, as it is: every property whole", () => {
		for (const version of [1, 2, undefined]) {
			putOwn({ version, items: [house()] });
			expect(loadWhatYouOwn(), String(version)).toEqual({
				items: [house()],
				blocked: false,
			});
		}
	});

	it("carries a share it can't read forward as it is, unseen, never counting the item whole", () => {
		const bad = [
			house({ id: 1, share: 0 }),
			house({ id: 2, share: 10_001 }),
			house({ id: 3, share: 33.5 }),
			{ ...house({ id: 7 }), share: "50" },
			// A share on a kind that has none.
			house({ id: 8, kind: "bank", share: 5000 }),
		];
		putOwn({ version: 3, items: [...bad, house({ id: 9, share: 5000 })] });
		expect(loadWhatYouOwn()).toEqual({
			items: [house({ id: 9, share: 5000 })],
			blocked: false,
			unread: 5,
			unreadable: true,
		});
		// A save keeps each in its place, as it was.
		saveWhatYouOwn([house({ id: 9, share: 2500 })]);
		expect(keptOwn().items).toEqual([...bad, house({ id: 9, share: 2500 })]);
	});

	it("is read-only under a newer build's record (version 6)", () => {
		putOwn({ version: 6, items: [house()] });
		expect(saveWhatYouOwn([house({ share: 5000 })])).toBe(false);
		expect(keptOwn()).toEqual({ version: 6, items: [house()] });
	});
});

describe("Commitments' record with a loan's link (#314)", () => {
	it("reads a house or car loan's assetId; any other kind's, or a bad one, is left off the line", () => {
		putLines([
			line({ assetId: 4 }),
			line({ id: 2, kind: "car", assetId: 5 }),
			{ ...line({ id: 3, kind: "personal" }), assetId: 6 },
			{ ...line({ id: 4 }), assetId: 0 },
			{ ...line({ id: 5 }), assetId: "4" },
			{ ...line({ id: 6 }), assetId: 2 ** 31 },
		]);
		expect(loadCommitments().lines).toEqual([
			line({ assetId: 4 }),
			line({ id: 2, kind: "car", assetId: 5 }),
			line({ id: 3, kind: "personal" }),
			line({ id: 4 }),
			line({ id: 5 }),
			line({ id: 6 }),
		]);
	});

	it("reads a record saved before #314, with no links, as it was", () => {
		putLines([line(), line({ id: 2, kind: "car" })]);
		expect(loadCommitments()).toEqual({
			lines: [line(), line({ id: 2, kind: "car" })],
			blocked: false,
		});
	});

	it("links a loan to an item, on the loan, keeping the rest of the record", () => {
		putLines([line(), line({ id: 2, kind: "rent" })], { guarantor: "no" });
		expect(linkAsset(1, 4)).toBe(true);
		expect(keptLines()).toEqual([
			line({ assetId: 4 }),
			line({ id: 2, kind: "rent" }),
		]);
		expect(loadCommitments().guarantor).toBe("no");
	});

	it("gives an item one loan and a loan one item: linking moves the link", () => {
		putLines([
			line({ assetId: 4 }),
			line({ id: 2 }),
			line({ id: 3, assetId: 9 }),
		]);
		// The item's link moves from loan 1 to loan 2.
		expect(linkAsset(2, 4)).toBe(true);
		expect(loadCommitments().lines.map(({ assetId }) => assetId)).toEqual([
			undefined,
			4,
			9,
		]);
		// Loan 3 is linked to another item now: item 9 has none.
		expect(linkAsset(3, 4)).toBe(true);
		expect(loadCommitments().lines.map(({ assetId }) => assetId)).toEqual([
			undefined,
			undefined,
			4,
		]);
	});

	it("links nothing to a loan that's gone, or isn't a house or car loan", () => {
		putLines([line({ id: 1, kind: "personal" })]);
		expect(linkAsset(1, 4)).toBe(false);
		expect(linkAsset(7, 4)).toBe(false);
		expect(keptLines()).toEqual([line({ id: 1, kind: "personal" })]);
	});

	it("unlinks the item removed on What you own: the loan stays, with no link", () => {
		putLines([line({ assetId: 4 }), line({ id: 2, kind: "car", assetId: 5 })]);
		expect(unlinkAsset(4)).toBe(true);
		expect(keptLines()).toEqual([
			line(),
			line({ id: 2, kind: "car", assetId: 5 }),
		]);
		// Nothing to take off: nothing written.
		const before = localStorage.getItem(commitmentsStorageKey);
		expect(unlinkAsset(4)).toBe(true);
		expect(localStorage.getItem(commitmentsStorageKey)).toBe(before);
	});

	it("leaves a record it can't read whole alone: a save would drop the line it can't read", () => {
		const unknown = {
			id: 2,
			kind: "boat",
			amount: 100,
			name: "",
			enteredIn: "2026-12",
		};
		putLines([line(), unknown]);
		expect(linkAsset(1, 4)).toBe(false);
		expect(keptLines()).toEqual([line(), unknown]);
	});

	it("changes only assetId where it's kept (CR314-1): unknown fields, odd values, lines past the most and the record's own fields stay as they were", () => {
		const rent = Array.from({ length: 19 }, (_, i) =>
			line({ id: i + 2, kind: "rent" }),
		);
		// A house line a later build wrote, a car line with odd details this build would tidy away
		// on its own save, 19 more, then 2 lines past the 20 this build reads, the last linked to
		// the same item.
		const kept = {
			lines: [
				{ ...line(), futureField: 1, jointSharePct: 5000 },
				{
					id: 30,
					kind: "car",
					amount: 65_000,
					name: 7,
					enteredIn: "2031-01",
					owed: -5,
					monthsLeft: "soon",
				},
				...rent,
				{ ...line({ id: 21, kind: "boat" as Line["kind"] }) },
				{ ...line({ id: 22, kind: "car" }), assetId: 4, more: [1, 2] },
			],
			guarantor: "no",
			lastId: 40,
			futureTop: { a: 1 },
		};
		localStorage.setItem(commitmentsStorageKey, JSON.stringify(kept));
		expect(loadCommitments().unreadable).toBeUndefined();
		// Linking the house to item 4 takes the last line's link to it off, and nothing else.
		expect(linkAsset(1, 4)).toBe(true);
		const { assetId: _taken, ...last } = kept.lines[22] as Record<
			string,
			unknown
		>;
		expect(localStorage.getItem(commitmentsStorageKey)).toBe(
			JSON.stringify({
				...kept,
				lines: [
					{ ...kept.lines[0], assetId: 4 },
					...kept.lines.slice(1, 22),
					last,
				],
			}),
		);
		// Linking the car instead, then unlinking: as it was, but for the last line's link.
		expect(linkAsset(30, 4)).toBe(true);
		expect(unlinkAsset(4)).toBe(true);
		expect(localStorage.getItem(commitmentsStorageKey)).toBe(
			JSON.stringify({ ...kept, lines: [...kept.lines.slice(0, 22), last] }),
		);
	});

	it("leaves the record alone while the browser isn't keeping the list (CR314-1)", () => {
		putLines([line()]);
		const before = localStorage.getItem(commitmentsStorageKey);
		// A save refused (storage full): this tab's copy shows, and may be older than what's kept.
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: (key: string, value: string) => {
				if (key === commitmentsStorageKey) throw new Error("full");
				real.setItem(key, value);
			},
			removeItem: (key: string) => real.removeItem(key),
		});
		saveCommitments([line({ amount: 1 })]);
		vi.unstubAllGlobals();
		expect(loadCommitments().blocked).toBe(true);
		expect(linkAsset(1, 4)).toBe(false);
		expect(unlinkAsset(4)).toBe(false);
		expect(localStorage.getItem(commitmentsStorageKey)).toBe(before);
	});

	it("reads cleanly in production's build, whose save drops the link only (CR314-7)", () => {
		putLines([line(), line({ id: 2, kind: "car", amount: 65_000 })], {
			guarantor: "no",
		});
		linkAsset(1, 4);
		linkAsset(2, 5);
		expect(keptLines().map(({ assetId }) => assetId)).toEqual([4, 5]);
		const loaded = buildMain.loadCommitments();
		// No `unreadable`: Tax relief, which acts only on a clean read, still does (CR330-2).
		expect(loaded).toEqual({
			lines: [line(), line({ id: 2, kind: "car", amount: 65_000 })],
			guarantor: "no",
			blocked: false,
		});
		buildMain.saveCommitments(loaded.lines, loaded.guarantor);
		expect(keptLines()).toEqual([
			line(),
			line({ id: 2, kind: "car", amount: 65_000 }),
		]);
		expect(loadCommitments()).toEqual({
			lines: [line(), line({ id: 2, kind: "car", amount: 65_000 })],
			guarantor: "no",
			blocked: false,
		});
	});

	it("keeps each line's link as it's kept now when the Commitments page saves: an edit keeps it, and one What you own took off stays off", () => {
		putLines([line({ assetId: 4 }), line({ id: 2, kind: "car", assetId: 5 })]);
		// The page's copy, from before What you own unlinked the car and linked the house to item 6.
		const shown = loadCommitments().lines;
		linkAsset(1, 6);
		unlinkAsset(5);
		// An edit replaces a line's details whole: no assetId in it.
		const edited = [
			{ ...line({ amount: 200_000 }) },
			shown[1],
			line({ id: 3, kind: "car" }),
		];
		const linked = withKeptLinks(edited);
		expect(linked).toEqual([
			line({ amount: 200_000, assetId: 6 }),
			line({ id: 2, kind: "car" }),
			line({ id: 3, kind: "car" }),
		]);
		// The list it was given is left as it was.
		expect(shown[1].assetId).toBe(5);
		saveCommitments(linked);
		expect(loadCommitments().lines).toEqual(linked);
	});

	it("removing a loan takes its link with it: the item on What you own is left as it was", () => {
		saveWhatYouOwn([house()]);
		putLines([line({ assetId: 4 }), line({ id: 2 })]);
		saveCommitments(withKeptLinks(loadCommitments().lines.slice(1)));
		expect(keptLines()).toEqual([line({ id: 2 })]);
		expect(loadWhatYouOwn().items).toEqual([house()]);
	});
});

describe("Commitments' offer, handed over to What you own (#314)", () => {
	it("holds the kind and the loan's id in this tab until What you own drops it", () => {
		expect(heldLoan()).toBeNull();
		handOverLoan({ kind: "property", loanId: 3 });
		expect(
			JSON.parse(sessionStorage.getItem(fromLoanStorageKey) ?? ""),
		).toEqual({ kind: "property", loanId: 3 });
		expect(heldLoan()).toEqual({ kind: "property", loanId: 3 });
		// Read again, it's still there, until dropped: React may read it twice as the page arrives.
		expect(heldLoan()).toEqual({ kind: "property", loanId: 3 });
		dropHeldLoan();
		expect(heldLoan()).toBeNull();
		expect(sessionStorage.getItem(fromLoanStorageKey)).toBeNull();
	});

	it("reads nothing from a hand-over that isn't one", () => {
		for (const text of [
			"nope",
			"null",
			JSON.stringify({ kind: "bank", loanId: 1 }),
			JSON.stringify({ kind: "vehicle", loanId: 0 }),
			JSON.stringify({ kind: "vehicle", loanId: 1.5 }),
			JSON.stringify({ kind: "vehicle", loanId: "1" }),
		]) {
			sessionStorage.setItem(fromLoanStorageKey, text);
			expect(heldLoan(), text).toBeNull();
		}
	});

	it("holds it in memory when sessionStorage is blocked", () => {
		vi.stubGlobal("sessionStorage", {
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
		handOverLoan({ kind: "vehicle", loanId: 2 });
		expect(heldLoan()).toEqual({ kind: "vehicle", loanId: 2 });
		dropHeldLoan();
		expect(heldLoan()).toBeNull();
	});
});
