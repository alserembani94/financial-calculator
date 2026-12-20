// Your map's bento layout (#419, spec #415 "Tiles and default layout", "Layout engine"): the seven
// tiles, the default layout A from the prototype (#408), and first-fit placement. A pure module
// with no DOM. #424 extends it (moveTo, resize, neighbour, hide, show, reset, the saved layout);
// for now the overview shows the default layout only.

import {
	BENTO_COLUMNS,
	type BentoColumns,
	type BentoPlace,
} from "#/design-system";

/** The tiles, in their default order (spec #415). */
export const TILE_IDS = [
	"left",
	"takehome",
	"buffer",
	"retire",
	"owe",
	"networth",
	"tax",
] as const;
export type TileId = (typeof TILE_IDS)[number];

/** A tile in a layout's order, with its size in columns and rows. */
export interface Item {
	id: TileId;
	w: number;
	h: number;
}
/** A tile where `place` put it: its first row and column, from 0. */
export type Placed = Item & { row: number; col: number };

/** Which of a layout's two forms a column count uses: phone at 2 columns or fewer. */
export type LayoutKind = "phone" | "desktop";
export const kindAt = (cols: BentoColumns): LayoutKind =>
	cols <= 2 ? "phone" : "desktop";

/** Layout A, "big lead tile" (spec #415): the default for each kind. */
export const DEFAULT_LAYOUT: Record<LayoutKind, readonly Item[]> = {
	desktop: [
		{ id: "left", w: 2, h: 2 },
		{ id: "takehome", w: 2, h: 1 },
		{ id: "buffer", w: 1, h: 1 },
		{ id: "retire", w: 2, h: 1 },
		{ id: "owe", w: 1, h: 1 },
		{ id: "networth", w: 1, h: 1 },
		{ id: "tax", w: 1, h: 1 },
	],
	phone: [
		{ id: "left", w: 2, h: 2 },
		{ id: "takehome", w: 2, h: 1 },
		{ id: "buffer", w: 1, h: 1 },
		{ id: "retire", w: 1, h: 1 },
		{ id: "owe", w: 1, h: 1 },
		{ id: "networth", w: 1, h: 1 },
		{ id: "tax", w: 2, h: 1 },
	],
};

/**
 * A size as it fits `cols` columns: a tile wider than the grid is narrowed to it (a saved 4-wide
 * tile is 3 wide on 3 columns), and in 1 column every tile is 1 wide and at most 2 tall (spec
 * #415: only 1x1 or 1x2 there).
 */
export function sizeAt(item: Item, cols: BentoColumns): Item {
	if (cols === 1) return { ...item, w: 1, h: Math.min(item.h, 2) };
	return { ...item, w: Math.min(item.w, cols) };
}

/**
 * First-fit placement, row by row: each tile, in order, takes the first place from the top where
 * it fits, so later tiles float up into gaps and the grid has no hole a later tile could fill.
 */
export function place(items: readonly Item[], cols: BentoColumns): Placed[] {
	const taken: boolean[][] = [];
	const free = (r: number, c: number, w: number, h: number) => {
		for (let y = r; y < r + h; y++)
			for (let x = c; x < c + w; x++) if (taken[y]?.[x]) return false;
		return true;
	};
	const placed: Placed[] = [];
	for (const item of items) {
		const { w, h } = sizeAt(item, cols);
		for (let r = 0; ; r++) {
			const c = Array.from({ length: cols - w + 1 }, (_, i) => i).find((i) =>
				free(r, i, w, h),
			);
			if (c === undefined) continue;
			for (let y = r; y < r + h; y++) {
				taken[y] ??= [];
				for (let x = c; x < c + w; x++) taken[y][x] = true;
			}
			placed.push({ id: item.id, w, h, row: r, col: c });
			break;
		}
	}
	return placed;
}

/**
 * Where each tile sits at every column count, for `BentoGrid`: the phone layout at 1 and 2
 * columns, the desktop one at 3 and 4. Tiles missing from a layout aren't shown.
 */
export function placesByColumns(
	layout: Record<LayoutKind, readonly Item[]> = DEFAULT_LAYOUT,
): Map<TileId, Record<BentoColumns, BentoPlace>> {
	const byTile = new Map<TileId, Partial<Record<BentoColumns, BentoPlace>>>();
	for (const cols of BENTO_COLUMNS)
		for (const { id, row, col, w, h } of place(layout[kindAt(cols)], cols))
			byTile.set(id, { ...byTile.get(id), [cols]: { row, col, w, h } });
	const whole = new Map<TileId, Record<BentoColumns, BentoPlace>>();
	for (const [id, at] of byTile)
		if (BENTO_COLUMNS.every((cols) => at[cols]))
			whole.set(id, at as Record<BentoColumns, BentoPlace>);
	return whole;
}
