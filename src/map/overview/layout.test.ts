// Your map's layout (#419): first-fit placement and default layout A, at 1 to 4 columns. #424
// extends the engine; these pin what it extends.

import { describe, expect, it } from "vitest";
import {
	DEFAULT_LAYOUT,
	type Item,
	kindAt,
	type Placed,
	place,
	placesByColumns,
	sizeAt,
	TILE_IDS,
} from "./layout";

/** The grid as rows of tile ids, "." for an empty cell. */
function drawn(placed: Placed[], cols: number): string[] {
	const rows: string[][] = [];
	for (const { id, row, col, w, h } of placed)
		for (let y = row; y < row + h; y++)
			for (let x = col; x < col + w; x++) {
				rows[y] ??= Array(cols).fill(".");
				expect(rows[y][x]).toBe(".");
				rows[y][x] = id.slice(0, 2);
			}
	return rows.map((r) => (r ?? Array(cols).fill(".")).join(" "));
}

describe("default layout A", () => {
	it("holds every tile once, in the default order, for phone and desktop", () => {
		for (const kind of ["phone", "desktop"] as const)
			expect(DEFAULT_LAYOUT[kind].map((i) => i.id)).toEqual([...TILE_IDS]);
	});

	it("4 columns: the lead tile 2x2, three full rows, no hole", () => {
		expect(drawn(place(DEFAULT_LAYOUT.desktop, 4), 4)).toEqual([
			"le le ta ta",
			"le le bu ow",
			"re re ne ta",
		]);
	});

	it("3 columns: the desktop sizes, first-fit, no hole", () => {
		expect(drawn(place(DEFAULT_LAYOUT.desktop, 3), 3)).toEqual([
			"le le bu",
			"le le ow",
			"ta ta ne",
			"re re ta",
		]);
	});

	it("2 columns: the phone layout", () => {
		expect(drawn(place(DEFAULT_LAYOUT.phone, 2), 2)).toEqual([
			"le le",
			"le le",
			"ta ta",
			"bu re",
			"ow ne",
			"ta ta",
		]);
	});

	it("1 column: every tile 1 wide, the lead tile 1x2", () => {
		expect(drawn(place(DEFAULT_LAYOUT.phone, 1), 1)).toEqual([
			"le",
			"le",
			"ta",
			"bu",
			"re",
			"ow",
			"ne",
			"ta",
		]);
	});

	it("phone at 2 columns or fewer, desktop at 3 and 4", () => {
		expect([1, 2, 3, 4].map((n) => kindAt(n as 1 | 2 | 3 | 4))).toEqual([
			"phone",
			"phone",
			"desktop",
			"desktop",
		]);
	});
});

describe("place", () => {
	it("floats a later tile up into a gap an earlier wide tile left", () => {
		const items: Item[] = [
			{ id: "left", w: 1, h: 1 },
			{ id: "takehome", w: 3, h: 1 },
			{ id: "buffer", w: 1, h: 1 },
		];
		expect(drawn(place(items, 3), 3)).toEqual(["le bu .", "ta ta ta"]);
	});

	it("narrows a tile wider than the grid to it", () => {
		expect(place([{ id: "left", w: 4, h: 1 }], 3)).toEqual([
			{ id: "left", w: 3, h: 1, row: 0, col: 0 },
		]);
	});

	it("keeps sizes as they are where they fit", () => {
		expect(sizeAt({ id: "retire", w: 2, h: 2 }, 4)).toEqual({
			id: "retire",
			w: 2,
			h: 2,
		});
		expect(sizeAt({ id: "retire", w: 2, h: 2 }, 2)).toEqual({
			id: "retire",
			w: 2,
			h: 2,
		});
		expect(sizeAt({ id: "retire", w: 2, h: 3 }, 1)).toEqual({
			id: "retire",
			w: 1,
			h: 2,
		});
	});

	it("an empty list places nothing", () => {
		expect(place([], 4)).toEqual([]);
	});
});

describe("placesByColumns", () => {
	it("gives each tile its place at 1, 2, 3 and 4 columns, from the phone and desktop layouts", () => {
		const places = placesByColumns();
		expect([...places.keys()]).toEqual([...TILE_IDS]);
		expect(places.get("tax")).toEqual({
			1: { row: 7, col: 0, w: 1, h: 1 },
			2: { row: 5, col: 0, w: 2, h: 1 },
			3: { row: 3, col: 2, w: 1, h: 1 },
			4: { row: 2, col: 3, w: 1, h: 1 },
		});
	});

	it("leaves out a tile missing from one of the layouts", () => {
		const places = placesByColumns({
			desktop: DEFAULT_LAYOUT.desktop.filter((i) => i.id !== "owe"),
			phone: DEFAULT_LAYOUT.phone,
		});
		expect(places.has("owe")).toBe(false);
		expect(places.size).toBe(6);
	});
});
