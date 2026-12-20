// Your map's bento layout (#419, #424; spec #415 "Tiles and default layout", "Layout engine"): the
// seven tiles, the default layout A from the prototype (#408), first-fit placement, and arranging:
// moving, resizing, hiding and showing a tile, and going back to the usual order. A pure module
// with no DOM, our own code (research #413, docs/research/bento-grid.md). The saved layout is
// ./saved-layout.ts.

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

/** A tile's size in columns and rows. */
export interface Size {
	w: number;
	h: number;
}

/**
 * The sizes each tile may have, as kept in each kind's layout (spec #415, from the prototype).
 * Phone sizes are at most 2 wide; Left after commitments is never narrower than 2 columns, so its
 * DSR bar fits (story 66). Shown on fewer columns, a size is narrowed to fit (`sizeAt`).
 */
export const ALLOWED_SIZES: Record<
	LayoutKind,
	Record<TileId, readonly Size[]>
> = {
	desktop: {
		left: [
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
			{ w: 4, h: 1 },
		],
		takehome: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
		],
		buffer: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
		],
		retire: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
		],
		owe: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
		],
		networth: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
		],
		tax: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
		],
	},
	phone: {
		left: [
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
		],
		takehome: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
		],
		buffer: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
		],
		retire: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
		],
		owe: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
		],
		networth: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
		],
		tax: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
		],
	},
};

/** Whether `size` is one a tile may have in a kind's layout. */
export const isAllowed = (kind: LayoutKind, id: TileId, size: Size) =>
	ALLOWED_SIZES[kind][id].some((s) => s.w === size.w && s.h === size.h);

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
 * columns, the desktop one at 3 and 4. A tile missing from a layout (hidden in it) has no place at
 * that kind's counts, so the grid doesn't draw it there (CR419-12).
 */
export function placesByColumns(
	layout: Record<LayoutKind, readonly Item[]> = DEFAULT_LAYOUT,
): Map<TileId, Partial<Record<BentoColumns, BentoPlace>>> {
	const byTile = new Map<TileId, Partial<Record<BentoColumns, BentoPlace>>>();
	for (const cols of BENTO_COLUMNS)
		for (const { id, row, col, w, h } of place(layout[kindAt(cols)], cols))
			byTile.set(id, { ...byTile.get(id), [cols]: { row, col, w, h } });
	return byTile;
}

const same = (a: Size, b: Size) => a.w === b.w && a.h === b.h;

/**
 * The sizes offered for a tile at `cols` columns, as they're shown there: its kind's allowed sizes,
 * narrowed to the grid, each once. On 3 columns Left after commitments' 4x1 is offered as 3x1; on 1
 * column only 1x1 and 1x2 are left (spec #415).
 */
export function sizesFor(id: TileId, cols: BentoColumns): Size[] {
	const offered: Size[] = [];
	for (const size of ALLOWED_SIZES[kindAt(cols)][id]) {
		const { w, h } = sizeAt({ id, ...size }, cols);
		if (!offered.some((s) => same(s, { w, h }))) offered.push({ w, h });
	}
	return offered;
}

/**
 * Gives a tile a size, as shown at `cols` columns (one of `sizesFor`): it keeps the allowed size
 * that shows that way, its own when it already does. Any other size, or a tile not in the list,
 * gives back `items` itself.
 */
export function resize(
	items: readonly Item[],
	id: TileId,
	size: Size,
	cols: BentoColumns,
): readonly Item[] {
	const item = items.find((i) => i.id === id);
	if (!item || same(sizeAt(item, cols), size)) return items;
	const kept = ALLOWED_SIZES[kindAt(cols)][id].find((s) =>
		same(sizeAt({ id, ...s }, cols), size),
	);
	if (!kept) return items;
	return items.map((i) => (i.id === id ? { id, w: kept.w, h: kept.h } : i));
}

/** Each place a tile can land, one for each position in the order it could take. */
function landings(items: readonly Item[], id: TileId, cols: BentoColumns) {
	const from = items.findIndex((i) => i.id === id);
	if (from < 0) return null;
	const rest = items.filter((i) => i.id !== id);
	const options = rest.map((_, index) => index).concat(rest.length);
	return {
		from,
		landings: options.map((index) => {
			const order = [
				...rest.slice(0, index),
				items[from],
				...rest.slice(index),
			];
			const at = place(order, cols).find((p) => p.id === id) as Placed;
			return { index, order, row: at.row, col: at.col };
		}),
	};
}

/**
 * Moves a tile so it lands with its top-left corner nearest the cell at `row`, `col` (from 0): the
 * position in the order that puts it there, or nearest there; of positions as near, the one
 * closest to where it is. Other tiles float to fill the gap it leaves. Gives back `items` itself
 * when the tile is already nearest, or isn't in the list.
 */
export function moveTo(
	items: readonly Item[],
	id: TileId,
	row: number,
	col: number,
	cols: BentoColumns,
): readonly Item[] {
	const all = landings(items, id, cols);
	if (!all) return items;
	const { from } = all;
	let best = all.landings[from];
	let bestScore = Number.POSITIVE_INFINITY;
	for (const option of all.landings) {
		const score =
			((option.row - row) ** 2 + (option.col - col) ** 2) * items.length +
			Math.abs(option.index - from);
		if (score < bestScore) {
			best = option;
			bestScore = score;
		}
	}
	return best.index === from ? items : best.order;
}

/** A way to move a tile with the arrow keys: `left` is earlier, `right` later, in reading order. */
export type Direction = "up" | "down" | "left" | "right";

/**
 * Moves a tile one step in a direction, for the arrow keys and "Move earlier" (`left`) and "Move
 * later" (`right`): to the nearest place it can land that's different from where it is.
 * - `left` and `right`: the nearest place before or after it in reading order (row, then column),
 *   going on to the row before or after at the edges.
 * - `up` and `down`: the nearest row above or below, then the nearest column.
 * Gives back `items` itself when there's nowhere to go (the first tile can't go earlier).
 */
export function neighbour(
	items: readonly Item[],
	id: TileId,
	dir: Direction,
	cols: BentoColumns,
): readonly Item[] {
	const all = landings(items, id, cols);
	if (!all) return items;
	const { from } = all;
	const here = all.landings[from];
	const reading = (p: { row: number; col: number }) => p.row * cols + p.col;
	let best: (typeof all.landings)[number] | null = null;
	let bestScore = Number.POSITIVE_INFINITY;
	for (const option of all.landings) {
		const dr = option.row - here.row;
		const dc = option.col - here.col;
		const dRead = reading(option) - reading(here);
		const score =
			dir === "left"
				? -dRead
				: dir === "right"
					? dRead
					: (dir === "up" ? -dr : dr) * cols * 2 + Math.abs(dc);
		const ahead =
			dir === "left" || dir === "right"
				? score > 0
				: dir === "up"
					? dr < 0
					: dr > 0;
		if (!ahead) continue;
		const ranked = score * items.length + Math.abs(option.index - from);
		if (ranked < bestScore) {
			best = option;
			bestScore = ranked;
		}
	}
	return best ? best.order : items;
}

/** One kind's arrangement: the tiles shown, in order with their sizes, and the hidden ones. */
export interface Arrangement {
	order: readonly Item[];
	hidden: readonly TileId[];
}

/** A whole layout, as saved: the phone and desktop arrangements, each its own (story 65). */
export type Layout = Record<LayoutKind, Arrangement>;

/** A kind's usual order: layout A, nothing hidden ("Back to the usual order"). */
export const reset = (kind: LayoutKind): Arrangement => ({
	order: DEFAULT_LAYOUT[kind].map((i) => ({ ...i })),
	hidden: [],
});

/** Both kinds in their usual order. */
export const defaultLayout = (): Layout => ({
	desktop: reset("desktop"),
	phone: reset("phone"),
});

/** Hides a tile: out of the order, into the hidden list. A tile not shown gives back `arranged`. */
export function hide(arranged: Arrangement, id: TileId): Arrangement {
	if (!arranged.order.some((i) => i.id === id)) return arranged;
	return {
		order: arranged.order.filter((i) => i.id !== id),
		hidden: [...arranged.hidden, id],
	};
}

/**
 * Brings a hidden tile back ("Add back"), at the end of the order in its usual size for the kind.
 * A tile not hidden gives back `arranged`.
 */
export function show(
	arranged: Arrangement,
	id: TileId,
	kind: LayoutKind,
): Arrangement {
	if (!arranged.hidden.includes(id)) return arranged;
	const usual = DEFAULT_LAYOUT[kind].find((i) => i.id === id) as Item;
	return {
		order: [...arranged.order, { ...usual }],
		hidden: arranged.hidden.filter((h) => h !== id),
	};
}

/** Whether two arrangements are the same: the same tiles in the same order and sizes, hidden alike. */
export const sameArrangement = (a: Arrangement, b: Arrangement) =>
	a.order.length === b.order.length &&
	a.order.every(
		(item, n) =>
			item.id === b.order[n].id &&
			item.w === b.order[n].w &&
			item.h === b.order[n].h,
	) &&
	a.hidden.length === b.hidden.length &&
	a.hidden.every((id, n) => id === b.hidden[n]);
