// The pure part of dragging tiles (#425): the pointer to a grid cell from measured tracks (rows
// aren't uniform), the corner drag to an allowed size, and that the drop spot a page draws for a
// pointer (moveTo, then place) is where the tile lands.

import { describe, expect, it } from "vitest";
import {
	cellAt,
	inside,
	pixelTracks,
	snapSize,
	type Tracks,
	trackStarts,
} from "./drag";
import { DEFAULT_LAYOUT, moveTo, place, sizesFor } from "./layout";

/** Four 100px columns, rows of 152px, 300px and 152px (a tall row, as Left's grows), 12px gaps. */
const UNEVEN: Tracks = {
	cols: [100, 100, 100, 100],
	rows: [152, 300, 152],
	colGap: 12,
	rowGap: 12,
};

describe("trackStarts", () => {
	it("each track starts after the ones before and their gaps", () => {
		expect(trackStarts([152, 300, 152], 12)).toEqual([0, 164, 476]);
		expect(trackStarts([], 12)).toEqual([]);
	});
});

describe("cellAt: the cell whose top-left corner is nearest the tile's", () => {
	it("on the corners themselves", () => {
		expect(cellAt(0, 0, UNEVEN)).toEqual({ row: 0, col: 0 });
		expect(cellAt(112, 164, UNEVEN)).toEqual({ row: 1, col: 1 });
		expect(cellAt(336, 476, UNEVEN)).toEqual({ row: 2, col: 3 });
	});

	it("rows from their measured heights, not a fixed one: halfway down the tall row is still that row", () => {
		// 164 + 150 = 314: past a 152px row's half, but under the 300px row's (164 + 156 = 320).
		expect(cellAt(0, 314, UNEVEN)).toEqual({ row: 1, col: 0 });
		expect(cellAt(0, 321, UNEVEN)).toEqual({ row: 2, col: 0 });
		// The same height on uniform rows is a row further.
		const even = { ...UNEVEN, rows: [152, 152, 152] };
		expect(cellAt(0, 314, even)).toEqual({ row: 2, col: 0 });
	});

	it("a tile more than half over a column counts as there; a tie keeps the first", () => {
		expect(cellAt(55, 0, UNEVEN)).toEqual({ row: 0, col: 0 });
		expect(cellAt(57, 0, UNEVEN)).toEqual({ row: 0, col: 1 });
		expect(cellAt(56, 0, UNEVEN)).toEqual({ row: 0, col: 0 });
	});

	it("off the grid: the nearest edge cell, and one row past the last for under the tiles", () => {
		expect(cellAt(-500, -500, UNEVEN)).toEqual({ row: 0, col: 0 });
		expect(cellAt(5000, 0, UNEVEN)).toEqual({ row: 0, col: 3 });
		// The row after the last starts at 476 + 152 + 12 = 640.
		expect(cellAt(0, 640, UNEVEN)).toEqual({ row: 3, col: 0 });
		// Halfway from the last row's start (476) to there is 558: above it, still the last row.
		expect(cellAt(0, 555, UNEVEN)).toEqual({ row: 2, col: 0 });
		expect(cellAt(0, 559, UNEVEN)).toEqual({ row: 3, col: 0 });
		expect(cellAt(0, 5000, UNEVEN)).toEqual({ row: 3, col: 0 });
	});

	it("with the cell it's at kept, another wins only once it's `bias` pixels nearer than it, in rows and in columns (QA425-2)", () => {
		// Rows 0 and 1 start at 0 and 164: the middle is 82.
		const at0 = { row: 0, col: 0 };
		const at1 = { row: 1, col: 1 };
		// Kept at row 0, row 1 wins past 82 + 8 / 2 = 86.
		expect(cellAt(0, 84, UNEVEN, at0, 8)).toEqual(at0);
		expect(cellAt(0, 86, UNEVEN, at0, 8)).toEqual(at0);
		expect(cellAt(0, 87, UNEVEN, at0, 8)).toEqual({ row: 1, col: 0 });
		// Coming back up from row 1, it stays there past the middle, to 78.
		expect(cellAt(112, 80, UNEVEN, at1, 8)).toEqual(at1);
		expect(cellAt(112, 78, UNEVEN, at1, 8)).toEqual(at1);
		expect(cellAt(112, 77, UNEVEN, at1, 8)).toEqual({ row: 0, col: 1 });
		// Columns 0 and 1 start at 0 and 112: the middle is 56, so kept at column 0 to 60.
		expect(cellAt(60, 0, UNEVEN, at0, 8)).toEqual(at0);
		expect(cellAt(61, 0, UNEVEN, at0, 8)).toEqual({ row: 0, col: 1 });
		// Without a kept cell, or with no bias, the nearest as before.
		expect(cellAt(0, 84, UNEVEN)).toEqual({ row: 1, col: 0 });
		expect(cellAt(0, 84, UNEVEN, at0, 0)).toEqual({ row: 1, col: 0 });
	});

	it("a grid with no measured rows yet: the first row", () => {
		expect(cellAt(200, 300, { ...UNEVEN, rows: [] })).toEqual({
			row: 0,
			col: 2,
		});
		expect(cellAt(200, 300, { ...UNEVEN, rows: [], cols: [] })).toEqual({
			row: 0,
			col: 0,
		});
	});
});

describe("the drop spot is where the tile lands", () => {
	it("for every cell of a 4-column grid, moveTo's landing for Safety buffer is the cell under it, or the nearest it can take", () => {
		const order = DEFAULT_LAYOUT.desktop;
		const even: Tracks = {
			cols: [100, 100, 100, 100],
			rows: [100, 100, 100],
			colGap: 0,
			rowGap: 0,
		};
		for (let row = 0; row < 4; row++)
			for (let col = 0; col < 4; col++) {
				const cell = cellAt(col * 100 + 10, row * 100 + 10, even);
				expect(cell).toEqual({ row, col });
				const next = moveTo(order, "buffer", cell.row, cell.col, 4);
				const at = place(next, 4).find((p) => p.id === "buffer");
				// A 1x1 tile can always land at least as near as where it was.
				const was = place(order, 4).find((p) => p.id === "buffer");
				const d = (p: { row: number; col: number } | undefined) =>
					p ? (p.row - row) ** 2 + (p.col - col) ** 2 : Number.NaN;
				expect(d(at)).toBeLessThanOrEqual(d(was));
			}
		// The cell itself, where a 1x1 can go: row 3, column 4.
		const there = moveTo(order, "buffer", 2, 3, 4);
		expect(place(there, 4).find((p) => p.id === "buffer")).toMatchObject({
			row: 2,
			col: 3,
		});
	});
});

describe("snapSize: a corner drag snaps to an allowed size", () => {
	const pitch = { x: 112, y: 164 };

	it("no drag: the size it has", () => {
		expect(
			snapSize({ w: 2, h: 1 }, 0, 0, pitch, sizesFor("takehome", 4)),
		).toEqual({ w: 2, h: 1 });
	});

	it("narrower by more than half a column: the next allowed size down", () => {
		expect(
			snapSize({ w: 2, h: 1 }, -60, 0, pitch, sizesFor("takehome", 4)),
		).toEqual({ w: 1, h: 1 });
		expect(
			snapSize({ w: 2, h: 1 }, -50, 0, pitch, sizesFor("takehome", 4)),
		).toEqual({ w: 2, h: 1 });
	});

	it("only allowed sizes: Take-home never goes 1x2 or 4x1, Left never below 2 wide", () => {
		// Down from 1x1: 1x2 isn't Take-home's, so the nearest allowed (2x2 or 1x1).
		const down = snapSize(
			{ w: 1, h: 1 },
			0,
			pitch.y,
			pitch,
			sizesFor("takehome", 4),
		);
		expect(down).not.toEqual({ w: 1, h: 2 });
		expect(sizesFor("takehome", 4)).toContainEqual(down);
		expect(
			snapSize({ w: 2, h: 1 }, 1000, 0, pitch, sizesFor("takehome", 4)),
		).toEqual({ w: 2, h: 1 });
		expect(
			snapSize({ w: 2, h: 2 }, -1000, -1000, pitch, sizesFor("left", 4)),
		).toEqual({ w: 2, h: 1 });
		// Left's full width, as drawn on 3 columns.
		expect(
			snapSize({ w: 2, h: 1 }, 1000, 0, pitch, sizesFor("left", 3)),
		).toEqual({ w: 3, h: 1 });
	});

	it("a tie keeps the size nearer where it started", () => {
		// Halfway between 1x1 and 2x1 from 1x1: stays 1x1.
		expect(
			snapSize({ w: 1, h: 1 }, 56, 0, pitch, [
				{ w: 2, h: 1 },
				{ w: 1, h: 1 },
			]),
		).toEqual({ w: 1, h: 1 });
		// The same from 2x1: stays 2x1.
		expect(
			snapSize({ w: 2, h: 1 }, -56, 0, pitch, [
				{ w: 1, h: 1 },
				{ w: 2, h: 1 },
			]),
		).toEqual({ w: 2, h: 1 });
	});

	it("no pitch measured: the drag doesn't count", () => {
		expect(
			snapSize(
				{ w: 2, h: 1 },
				-500,
				0,
				{ x: 0, y: 0 },
				sizesFor("takehome", 4),
			),
		).toEqual({ w: 2, h: 1 });
	});
});

describe("inside, pixelTracks", () => {
	it("a point in a box, its edges included; no box, nowhere", () => {
		const box = { left: 10, top: 20, right: 110, bottom: 70 };
		expect(inside(box, 10, 20)).toBe(true);
		expect(inside(box, 110, 70)).toBe(true);
		expect(inside(box, 9, 30)).toBe(false);
		expect(inside(box, 50, 71)).toBe(false);
		expect(inside(box, 111, 30)).toBe(false);
		expect(inside(box, 50, 19)).toBe(false);
		expect(inside(null, 50, 30)).toBe(false);
	});

	it("a computed track list in pixels", () => {
		expect(pixelTracks("120px 152.5px 98px")).toEqual([120, 152.5, 98]);
		expect(pixelTracks("none")).toEqual([]);
		expect(pixelTracks("")).toEqual([]);
	});
});
