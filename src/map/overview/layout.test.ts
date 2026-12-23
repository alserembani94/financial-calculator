// Your map's layout (#419, #424): first-fit placement and default layout A, at 1 to 4 columns,
// and arranging: sizes per column count, moveTo, neighbour, resize, hide, show and reset.

import { describe, expect, it } from "vitest";
import {
	ALLOWED_SIZES,
	DEFAULT_LAYOUT,
	hide,
	type Item,
	kindAt,
	moveTo,
	neighbour,
	type Placed,
	place,
	placesByColumns,
	reset,
	resize,
	show,
	sizeAt,
	sizesFor,
	TILE_IDS,
	type TileId,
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

	it("a tile hidden in one kind has places only at the other kind's counts (CR419-12)", () => {
		const places = placesByColumns({
			desktop: DEFAULT_LAYOUT.desktop.filter((i) => i.id !== "owe"),
			phone: DEFAULT_LAYOUT.phone,
		});
		expect(places.get("owe")).toEqual({
			1: { row: 5, col: 0, w: 1, h: 1 },
			2: { row: 4, col: 0, w: 1, h: 1 },
		});
		expect(places.get("networth")?.[4]).toBeDefined();
	});
});

/** The ids in a list, for short assertions. */
const ids = (items: readonly Item[]) => items.map((i) => i.id);
const COUNTS = [1, 2, 3, 4] as const;

describe("no holes, whatever the arrangement", () => {
	// Two tiles in either order and every allowed size, then a 1x1: first-fit never leaves a hole a later 1x1
	// could fill above the last row. (A wide tile can leave a gap at a row's end only when nothing
	// after it fits there.)
	it("a 1x1 after any arrangement goes in the first free cell", () => {
		for (const cols of COUNTS) {
			const kind = kindAt(cols);
			for (const leftSize of ALLOWED_SIZES[kind].left)
				for (const takeSize of ALLOWED_SIZES[kind].takehome) {
					const left: Item = { id: "left", ...leftSize };
					const takehome: Item = { id: "takehome", ...takeSize };
					for (const pair of [
						[takehome, left],
						[left, takehome],
					]) {
						const placed = place([...pair, { id: "buffer", w: 1, h: 1 }], cols);
						const grid = drawn(placed, cols);
						const buffer = placed.find((p) => p.id === "buffer") as Placed;
						const firstFree = grid.join(" ").split(" ").indexOf(".");
						if (firstFree >= 0 && firstFree < buffer.row * cols + buffer.col)
							throw new Error(
								`hole before buffer at ${cols}: ${grid.join(" / ")}`,
							);
					}
				}
		}
	});
});

describe("sizes per column count", () => {
	it("4 columns: the desktop sizes, Left after commitments up to full width", () => {
		expect(sizesFor("left", 4)).toEqual([
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
			{ w: 4, h: 1 },
		]);
		expect(sizesFor("takehome", 4)).toEqual([
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
		]);
		for (const id of ["buffer", "owe", "networth", "tax"] as const)
			expect(sizesFor(id, 4)).toEqual([
				{ w: 1, h: 1 },
				{ w: 2, h: 1 },
			]);
	});

	it("3 columns: nothing wider than 3, so Left's full width is 3 wide", () => {
		expect(sizesFor("left", 3)).toEqual([
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
			{ w: 3, h: 1 },
		]);
		for (const id of TILE_IDS)
			for (const size of sizesFor(id, 3)) expect(size.w).toBeLessThanOrEqual(3);
	});

	it("2 columns: the phone sizes, Take-home without 2x2", () => {
		expect(sizesFor("left", 2)).toEqual([
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
		]);
		expect(sizesFor("takehome", 2)).toEqual([
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
		]);
		expect(sizesFor("retire", 2)).toEqual([
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
		]);
	});

	it("1 column: only 1x1 and 1x2", () => {
		expect(sizesFor("left", 1)).toEqual([
			{ w: 1, h: 1 },
			{ w: 1, h: 2 },
		]);
		expect(sizesFor("buffer", 1)).toEqual([{ w: 1, h: 1 }]);
		for (const id of TILE_IDS)
			for (const { w, h } of sizesFor(id, 1)) {
				expect(w).toBe(1);
				expect(h).toBeLessThanOrEqual(2);
			}
	});

	it("Left after commitments is never narrower than 2 columns, except in 1 column", () => {
		for (const kind of ["phone", "desktop"] as const)
			for (const { w } of ALLOWED_SIZES[kind].left)
				expect(w).toBeGreaterThanOrEqual(2);
		for (const cols of [2, 3, 4] as const)
			for (const { w } of sizesFor("left", cols))
				expect(w).toBeGreaterThanOrEqual(2);
		// resize can't make it 1 wide either.
		const items = DEFAULT_LAYOUT.desktop;
		expect(resize(items, "left", { w: 1, h: 1 }, 4)).toBe(items);
	});

	it("phone sizes are at most 2 wide", () => {
		for (const id of TILE_IDS)
			for (const { w } of ALLOWED_SIZES.phone[id])
				expect(w).toBeLessThanOrEqual(2);
	});
});

describe("resize", () => {
	it("gives a tile an offered size, and only that tile", () => {
		const next = resize(DEFAULT_LAYOUT.desktop, "owe", { w: 2, h: 1 }, 4);
		expect(next.find((i) => i.id === "owe")).toEqual({ id: "owe", w: 2, h: 1 });
		expect(next.filter((i) => i.id !== "owe")).toEqual(
			DEFAULT_LAYOUT.desktop.filter((i) => i.id !== "owe"),
		);
	});

	it("refuses a size the tile may not have at that count", () => {
		const items = DEFAULT_LAYOUT.desktop;
		expect(resize(items, "owe", { w: 2, h: 2 }, 4)).toBe(items);
		expect(resize(items, "takehome", { w: 3, h: 1 }, 4)).toBe(items);
		expect(resize(DEFAULT_LAYOUT.phone, "takehome", { w: 2, h: 2 }, 2)).toBe(
			DEFAULT_LAYOUT.phone,
		);
		expect(resize(items, "left", { w: 4, h: 1 }, 3)).toBe(items);
	});

	it("3 columns: full width keeps Left's 4x1", () => {
		const next = resize(DEFAULT_LAYOUT.desktop, "left", { w: 3, h: 1 }, 3);
		expect(next[0]).toEqual({ id: "left", w: 4, h: 1 });
		expect(place(next, 4)[0]).toMatchObject({ w: 4, h: 1 });
		expect(place(next, 3)[0]).toMatchObject({ w: 3, h: 1 });
	});

	it("1 column: 1x1 keeps a kept size that shows as 1x1, and 1x2 a tall one", () => {
		const short = resize(DEFAULT_LAYOUT.phone, "left", { w: 1, h: 1 }, 1);
		expect(short[0]).toEqual({ id: "left", w: 2, h: 1 });
		expect(resize(short, "left", { w: 1, h: 2 }, 1)[0]).toEqual({
			id: "left",
			w: 2,
			h: 2,
		});
	});

	it("the size it has already gives back the same list", () => {
		const items = DEFAULT_LAYOUT.desktop;
		expect(resize(items, "left", { w: 2, h: 2 }, 4)).toBe(items);
		expect(resize(items, "nope" as TileId, { w: 1, h: 1 }, 4)).toBe(items);
	});
});

describe("moveTo", () => {
	it("lands the tile with its top-left on the target cell when it can", () => {
		// 4 columns, layout A: le le ta ta / le le bu ow / re re ne ta.
		const next = moveTo(DEFAULT_LAYOUT.desktop, "tax", 0, 2, 4);
		expect(place(next, 4).find((p) => p.id === "tax")).toMatchObject({
			row: 0,
			col: 2,
		});
		// ("ta" is Take-home and Tax: Tax is the 1x1.)
		expect(drawn(place(next, 4), 4)).toEqual([
			"le le ta bu",
			"le le ta ta",
			"re re ow ne",
		]);
	});

	it("lands nearest the target when the target can't hold it", () => {
		// Left after commitments is 2 wide: column 3 of 4 can't be its top-left.
		const next = moveTo(DEFAULT_LAYOUT.desktop, "left", 0, 3, 4);
		const at = place(next, 4).find((p) => p.id === "left") as Placed;
		expect(at).toMatchObject({ row: 0, col: 2 });
	});

	it("the place it's in gives back the same list", () => {
		const items = DEFAULT_LAYOUT.desktop;
		expect(moveTo(items, "left", 0, 0, 4)).toBe(items);
		expect(moveTo(items, "owe" as TileId, 1, 3, 4)).toBe(items);
		expect(moveTo(items, "nope" as TileId, 0, 0, 4)).toBe(items);
	});

	it("moving to the end, the others float up: no holes", () => {
		const next = moveTo(DEFAULT_LAYOUT.phone, "left", 9, 0, 2);
		expect(ids(next).at(-1)).toBe("left");
		expect(drawn(place(next, 2), 2)).toEqual([
			"ta ta",
			"bu re",
			"ow ne",
			"ta ta",
			"le le",
			"le le",
		]);
	});
});

describe("neighbour", () => {
	const A = DEFAULT_LAYOUT.desktop;
	const at = (items: readonly Item[], id: TileId, cols: 1 | 2 | 3 | 4) =>
		place(items, cols).find((p) => p.id === id) as Placed;

	it("right (later): the nearest place after it in reading order", () => {
		// le le ta ta / le le bu ow / re re ne ta: Safety buffer later lets EPF's 2x1 float up
		// beside Left after commitments, and Safety buffer starts the next row.
		const next = neighbour(A, "buffer", "right", 4);
		expect(at(next, "buffer", 4)).toMatchObject({ row: 2, col: 0 });
		expect(at(next, "retire", 4)).toMatchObject({ row: 1, col: 2 });
		const owe = neighbour(A, "networth", "right", 4);
		expect(at(owe, "networth", 4)).toMatchObject({ row: 2, col: 3 });
	});

	it("left (earlier): the place before it, on the row above at a row's start", () => {
		const next = neighbour(A, "owe", "left", 4);
		expect(at(next, "owe", 4)).toMatchObject({ row: 1, col: 2 });
		const up = neighbour(A, "retire", "left", 4);
		expect(at(up, "retire", 4).row * 4 + at(up, "retire", 4).col).toBeLessThan(
			2 * 4,
		);
	});

	it("down and up: the row below or above, nearest column", () => {
		const down = neighbour(A, "buffer", "down", 4);
		expect(at(down, "buffer", 4).row).toBe(2);
		const up = neighbour(A, "networth", "up", 4);
		expect(at(up, "networth", 4).row).toBe(1);
	});

	it("down: the nearest row first, even where a row further down has a nearer column", () => {
		// 3 columns: ow ta ta / bu bu re / ne tx tx. What you owe down: row 2 (from column 2 or 3),
		// not row 3 for column 1.
		const items: Item[] = [
			{ id: "owe", w: 1, h: 1 },
			{ id: "takehome", w: 2, h: 1 },
			{ id: "buffer", w: 2, h: 1 },
			{ id: "retire", w: 1, h: 1 },
			{ id: "networth", w: 1, h: 1 },
			{ id: "tax", w: 2, h: 1 },
		];
		expect(at(neighbour(items, "owe", "down", 3), "owe", 3)).toMatchObject({
			row: 1,
		});
	});

	it("the first tile can't go earlier or up, the last can't go later", () => {
		expect(neighbour(A, "left", "left", 4)).toBe(A);
		expect(neighbour(A, "left", "up", 4)).toBe(A);
		const phone = DEFAULT_LAYOUT.phone;
		expect(neighbour(phone, "tax", "right", 2)).toBe(phone);
		expect(neighbour(phone, "tax", "down", 2)).toBe(phone);
	});

	it("1 column: up and down are earlier and later", () => {
		const phone = DEFAULT_LAYOUT.phone;
		expect(ids(neighbour(phone, "buffer", "up", 1)).slice(0, 3)).toEqual([
			"left",
			"buffer",
			"takehome",
		]);
		expect(ids(neighbour(phone, "buffer", "down", 1)).slice(2, 4)).toEqual([
			"retire",
			"buffer",
		]);
	});

	it("a tile not in the list gives back the same list", () => {
		expect(neighbour(A, "nope" as TileId, "right", 4)).toBe(A);
	});
});

describe("hide, show and reset", () => {
	it("hide takes the tile out of the order into the hidden list", () => {
		const hidden = hide(reset("desktop"), "networth");
		expect(ids(hidden.order)).not.toContain("networth");
		expect(hidden.hidden).toEqual(["networth"]);
		expect(hide(hidden, "networth")).toBe(hidden);
	});

	it("hiding Left after commitments leaves no hero: nothing else takes its place's size", () => {
		const hidden = hide(reset("desktop"), "left");
		expect(hidden.order).toEqual(DEFAULT_LAYOUT.desktop.slice(1));
	});

	it("show puts it back at the end in its usual size for the kind", () => {
		const shown = show(hide(reset("phone"), "takehome"), "takehome", "phone");
		expect(shown.order.at(-1)).toEqual({ id: "takehome", w: 2, h: 1 });
		expect(shown.hidden).toEqual([]);
		const desk = show(hide(reset("desktop"), "retire"), "retire", "desktop");
		expect(desk.order.at(-1)).toEqual({ id: "retire", w: 2, h: 1 });
		const a = reset("desktop");
		expect(show(a, "retire", "desktop")).toBe(a);
	});

	it("reset gives the usual order of each kind, nothing hidden, as new lists", () => {
		for (const kind of ["phone", "desktop"] as const) {
			const usual = reset(kind);
			expect(usual).toEqual({ order: DEFAULT_LAYOUT[kind], hidden: [] });
			expect(usual.order).not.toBe(DEFAULT_LAYOUT[kind]);
		}
	});
});

describe("neighbour: of places as near, the order nearest the tile's own (L7)", () => {
	it("up on 2 columns keeps the tiles it passes in their order", () => {
		const items = [
			{ id: "retire", w: 2, h: 1 },
			{ id: "buffer", w: 1, h: 1 },
			{ id: "networth", w: 1, h: 1 },
			{ id: "tax", w: 1, h: 1 },
			{ id: "takehome", w: 1, h: 1 },
			{ id: "left", w: 2, h: 1 },
			{ id: "owe", w: 1, h: 1 },
		] as const;
		expect(neighbour(items, "left", "up", 2).map((i) => i.id)).toEqual([
			"retire",
			"buffer",
			"networth",
			"left",
			"tax",
			"takehome",
			"owe",
		]);
	});
});
