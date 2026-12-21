// Your map's kept tile layout (#424; spec #415 "Layout engine"): what's read back from anything
// storage can hold, the usual order never kept, phone and desktop kept apart, and Clear saved
// details removing it.

import { afterEach, describe, expect, it, vi } from "vitest";
import { clear } from "#/salary/storage";
import { DEFAULT_LAYOUT, defaultLayout, hide, reset, show } from "./layout";
import {
	clearMapLayout,
	loadMapLayout,
	mapLayoutStorageKey,
	readMapLayout,
	saveMapLayout,
} from "./saved-layout";

const kept = () => localStorage.getItem(mapLayoutStorageKey);
const keep = (value: unknown) =>
	localStorage.setItem(mapLayoutStorageKey, JSON.stringify(value));

afterEach(() => {
	vi.unstubAllGlobals();
	localStorage.clear();
});

describe("reading", () => {
	it("nothing kept: the usual order for both kinds", () => {
		expect(readMapLayout(null)).toEqual({
			layout: defaultLayout(),
			newer: false,
		});
		expect(loadMapLayout()).toEqual(defaultLayout());
	});

	it("bad JSON, another shape or another version: the usual order", () => {
		for (const text of [
			"{nope",
			"null",
			"[]",
			'"text"',
			JSON.stringify({ desktop: {}, phone: {} }),
			JSON.stringify({ version: 0, desktop: {}, phone: {} }),
			JSON.stringify({ version: "1", desktop: {}, phone: {} }),
			JSON.stringify({ version: 1.5, desktop: {}, phone: {} }),
		])
			expect(readMapLayout(text).layout).toEqual(defaultLayout());
	});

	it("a well-formed layout without version 1 is not read", () => {
		const arranged = {
			desktop: { order: [{ id: "tax", w: 2, h: 1 }], hidden: ["owe"] },
			phone: { order: [{ id: "tax", w: 2, h: 1 }], hidden: [] },
		};
		for (const version of [undefined, 0, "1", 1.5, null])
			expect(
				readMapLayout(JSON.stringify({ version, ...arranged })).layout,
			).toEqual(defaultLayout());
		expect(
			readMapLayout(JSON.stringify({ version: 1, ...arranged })).layout.desktop
				.hidden,
		).toEqual(["owe"]);
	});

	it("a kind that isn't a record, or has no order, reads as its usual order", () => {
		const { layout } = readMapLayout(
			JSON.stringify({ version: 1, desktop: "x", phone: { hidden: 3 } }),
		);
		expect(layout).toEqual(defaultLayout());
	});

	it("unknown tiles, duplicates and non-records are left out; a missing tile goes at the end, shown", () => {
		const { layout } = readMapLayout(
			JSON.stringify({
				version: 1,
				desktop: {
					order: [
						{ id: "tax", w: 2, h: 1 },
						{ id: "loanroom", w: 1, h: 1 },
						{ id: "tax", w: 1, h: 1 },
						"owe",
						null,
						{ id: "left", w: 4, h: 1 },
					],
					hidden: ["owe", "owe", "nope", "tax", 7],
				},
				phone: { order: [], hidden: [] },
			}),
		);
		expect(layout.desktop).toEqual({
			order: [
				{ id: "tax", w: 2, h: 1 },
				{ id: "left", w: 4, h: 1 },
				// Not named: added at the end, in the usual order and sizes.
				{ id: "takehome", w: 2, h: 1 },
				{ id: "buffer", w: 1, h: 1 },
				{ id: "retire", w: 2, h: 1 },
				{ id: "networth", w: 1, h: 1 },
			],
			// Tax is shown (its order entry wins), owe once.
			hidden: ["owe"],
		});
		expect(layout.phone).toEqual(reset("phone"));
	});

	it("a size a tile may not have in that kind goes back to its usual size", () => {
		const { layout } = readMapLayout(
			JSON.stringify({
				version: 1,
				desktop: {
					order: [
						{ id: "left", w: 1, h: 1 },
						{ id: "owe", w: 2, h: 2 },
						{ id: "takehome", w: "2", h: 1 },
						{ id: "buffer", w: 2, h: 1 },
					],
					hidden: [],
				},
				phone: {
					order: [
						{ id: "left", w: 4, h: 1 },
						{ id: "takehome", w: 2, h: 2 },
						{ id: "retire", w: 2, h: 2 },
					],
					hidden: [],
				},
			}),
		);
		expect(layout.desktop.order.slice(0, 4)).toEqual([
			{ id: "left", w: 2, h: 2 },
			{ id: "owe", w: 1, h: 1 },
			{ id: "takehome", w: 2, h: 1 },
			{ id: "buffer", w: 2, h: 1 },
		]);
		// Phone sizes are the phone's: no 4x1, Take-home no 2x2; EPF may be 2x2.
		expect(layout.phone.order.slice(0, 3)).toEqual([
			{ id: "left", w: 2, h: 2 },
			{ id: "takehome", w: 2, h: 1 },
			{ id: "retire", w: 2, h: 2 },
		]);
	});

	it("a newer build's record is read as far as it passes", () => {
		const { layout, newer } = readMapLayout(
			JSON.stringify({
				version: 2,
				desktop: { order: [{ id: "tax", w: 2, h: 1 }], hidden: ["owe"] },
				phone: { order: [], hidden: [] },
				extra: true,
			}),
		);
		expect(newer).toBe(true);
		expect(layout.desktop.order[0]).toEqual({ id: "tax", w: 2, h: 1 });
		expect(layout.desktop.hidden).toEqual(["owe"]);
	});

	it("storage blocked: the usual order", () => {
		vi.stubGlobal("localStorage", {
			getItem: () => {
				throw new DOMException("Blocked", "SecurityError");
			},
		});
		expect(loadMapLayout()).toEqual(defaultLayout());
	});
});

describe("saving", () => {
	it("keeps phone and desktop apart, each read back as saved", () => {
		const layout = {
			desktop: hide(reset("desktop"), "networth"),
			phone: { order: [...DEFAULT_LAYOUT.phone].reverse(), hidden: [] },
		};
		expect(saveMapLayout(layout)).toBe(true);
		expect(JSON.parse(kept() ?? "null")).toEqual({
			version: 1,
			desktop: {
				order: DEFAULT_LAYOUT.desktop.filter((i) => i.id !== "networth"),
				hidden: ["networth"],
			},
			phone: { order: [...DEFAULT_LAYOUT.phone].reverse(), hidden: [] },
		});
		expect(loadMapLayout()).toEqual(layout);
		// Changing one kind leaves the other as it was.
		saveMapLayout({ ...layout, desktop: reset("desktop") });
		expect(loadMapLayout()).toEqual({ ...layout, desktop: reset("desktop") });
	});

	it("the usual order isn't kept: saving it removes the key", () => {
		saveMapLayout({
			desktop: hide(reset("desktop"), "tax"),
			phone: reset("phone"),
		});
		expect(kept()).not.toBeNull();
		saveMapLayout({
			desktop: show(hide(reset("desktop"), "tax"), "tax", "desktop"),
			phone: reset("phone"),
		});
		expect(kept()).toBeNull();
		saveMapLayout(defaultLayout());
		expect(kept()).toBeNull();
	});

	it("never writes over a newer build's record", () => {
		const newer = JSON.stringify({ version: 2, desktop: {}, phone: {} });
		localStorage.setItem(mapLayoutStorageKey, newer);
		expect(
			saveMapLayout({
				desktop: hide(reset("desktop"), "tax"),
				phone: reset("phone"),
			}),
		).toBe(false);
		expect(kept()).toBe(newer);
	});

	it("storage full: not kept, and says so", () => {
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: () => {
				throw new DOMException("Full", "QuotaExceededError");
			},
			removeItem: (key: string) => real.removeItem(key),
		});
		expect(
			saveMapLayout({
				desktop: hide(reset("desktop"), "tax"),
				phone: reset("phone"),
			}),
		).toBe(false);
	});
});

describe("clearing", () => {
	it("clearMapLayout removes the key", () => {
		keep({
			version: 1,
			desktop: hide(reset("desktop"), "tax"),
			phone: reset("phone"),
		});
		clearMapLayout();
		expect(kept()).toBeNull();
	});

	it("Salary's Clear saved details removes it with everything else", () => {
		keep({
			version: 1,
			desktop: hide(reset("desktop"), "tax"),
			phone: reset("phone"),
		});
		clear();
		expect(kept()).toBeNull();
	});
});
