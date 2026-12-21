// Dragging Your map's tiles on desktop (#425; spec #415 "Arrange mode UI"): the pure part. Where a
// tile held at a point would land, and which allowed size a corner drag snaps to. No DOM here: the
// grid's tracks are measured by the caller (they aren't uniform: rows are minmax(9.5rem, auto)
// and grow with their tiles), and the landing itself is the engine's `moveTo`.

import type { Size } from "./layout";

/** A grid's measured tracks, in pixels: each column's and row's size, and the gaps between. */
export interface Tracks {
	cols: readonly number[];
	rows: readonly number[];
	colGap: number;
	rowGap: number;
}

/** Where each track starts, from the grid's edge: the first at 0, the next after a track and a gap. */
export function trackStarts(sizes: readonly number[], gap: number): number[] {
	const starts: number[] = [];
	let at = 0;
	for (const size of sizes) {
		starts.push(at);
		at += size + gap;
	}
	return starts;
}

/**
 * The index of the start nearest `x`; of two as near, the first (or the kept one). The start at `keep` counts as
 * `bias` pixels nearer than it is, so a point near the middle between two stays with the one it was
 * at (a hand's tremor doesn't flip it back and forth: QA425-2).
 */
function nearest(
	starts: readonly number[],
	x: number,
	keep = -1,
	bias = 0,
): number {
	const far = (i: number) => Math.abs(starts[i] - x) - (i === keep ? bias : 0);
	// A tie with the kept start keeps it; otherwise of two as near, the first.
	let best = keep >= 0 && keep < starts.length ? keep : 0;
	for (let i = 0; i < starts.length; i++) if (far(i) < far(best)) best = i;
	return best;
}

/**
 * The cell whose top-left corner is nearest a tile's top-left corner at `x`, `y` (pixels from the
 * grid's top-left): a tile more than half over a cell counts as there. The row can be one past the
 * last, so a tile can be dropped under the others. Rows and columns from 0. With `keep`, the cell
 * the tile is at now wins until another is `bias` pixels nearer, in each direction.
 */
export function cellAt(
	x: number,
	y: number,
	tracks: Tracks,
	keep?: { row: number; col: number } | null,
	bias = 0,
): { row: number; col: number } {
	const colStarts = trackStarts(tracks.cols, tracks.colGap);
	const rows = trackStarts(tracks.rows, tracks.rowGap);
	// The row a tile dropped under the last would start: after the last row and a gap.
	const end =
		tracks.rows.length === 0
			? 0
			: rows[rows.length - 1] +
				tracks.rows[tracks.rows.length - 1] +
				tracks.rowGap;
	return {
		row: nearest([...rows, end], y, keep?.row, bias),
		col: colStarts.length === 0 ? 0 : nearest(colStarts, x, keep?.col, bias),
	};
}

/**
 * The size a corner drag snaps to: the tile's drawn size grown by the drag (`dx`, `dy` pixels; a
 * cell and its gap is `pitch`), then the nearest of the `offered` sizes (the allowed ones, as drawn
 * at this column count: `sizesFor`). Of two as near, the one nearer the size it started at.
 */
export function snapSize(
	start: Size,
	dx: number,
	dy: number,
	pitch: { x: number; y: number },
	offered: readonly Size[],
): Size {
	const w = start.w + (pitch.x > 0 ? dx / pitch.x : 0);
	const h = start.h + (pitch.y > 0 ? dy / pitch.y : 0);
	let best = start;
	let bestScore = Number.POSITIVE_INFINITY;
	for (const size of offered) {
		const score =
			(size.w - w) ** 2 +
			(size.h - h) ** 2 +
			// A hair for distance from the start, so a tie keeps the size nearer where it began.
			((size.w - start.w) ** 2 + (size.h - start.h) ** 2) * 1e-6;
		if (score < bestScore) {
			best = size;
			bestScore = score;
		}
	}
	return { w: best.w, h: best.h };
}

/** A box on screen. */
export interface Box {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

/** Whether a point is inside a box, edges included. */
export const inside = (box: Box | null, x: number, y: number) =>
	box !== null &&
	x >= box.left &&
	x <= box.right &&
	y >= box.top &&
	y <= box.bottom;

/** A list of pixel sizes from a computed `grid-template-*`: "120px 152px" → [120, 152]. */
export function pixelTracks(value: string): number[] {
	return value
		.split(" ")
		.map((track) => Number.parseFloat(track))
		.filter((n) => Number.isFinite(n));
}
