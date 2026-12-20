// PROTOTYPE (#408), throwaway. A tiny bento engine: tiles in an order, each with a size,
// placed first-fit row by row so later tiles float up into gaps and the grid has no holes
// where a tile can fit. Moving a tile = changing its place in the order.

export type TileId =
	| "left"
	| "takehome"
	| "buffer"
	| "retire"
	| "owe"
	| "networth"
	| "tax";
export type Size = { w: number; h: number };
export type Item = { id: TileId; w: number; h: number };
export type Placed = Item & { row: number; col: number };

export const ALL_TILES: TileId[] = [
	"left",
	"takehome",
	"buffer",
	"retire",
	"owe",
	"networth",
	"tax",
];

/** Allowed sizes per tile. Desktop grid is 4 wide (3 between 840 and 1160px), phone grid 2 wide. */
export const DESKTOP_SIZES: Record<TileId, Size[]> = {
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
};

/** Phone: S = 1×1, M = 2×1, L = 2×2. Left after commitments is never narrower than the screen. */
export const PHONE_SIZES: Record<TileId, Size[]> = {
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
};

/** Default layouts per variant. Order is always the decided order; sizes differ. */
export const DEFAULTS: Record<
	"A" | "B" | "C",
	{ desktop: Item[]; phone: Item[] }
> = {
	// A: one big lead tile, the rest wide or small. 3 rows on desktop, no gaps.
	A: {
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
	},
	// B: compact. Everything small except a wide lead tile: the whole picture in two rows.
	B: {
		desktop: [
			{ id: "left", w: 2, h: 1 },
			{ id: "takehome", w: 1, h: 1 },
			{ id: "buffer", w: 1, h: 1 },
			{ id: "retire", w: 1, h: 1 },
			{ id: "owe", w: 1, h: 1 },
			{ id: "networth", w: 1, h: 1 },
			{ id: "tax", w: 1, h: 1 },
		],
		phone: [
			{ id: "left", w: 2, h: 1 },
			{ id: "takehome", w: 1, h: 1 },
			{ id: "buffer", w: 1, h: 1 },
			{ id: "retire", w: 1, h: 1 },
			{ id: "owe", w: 1, h: 1 },
			{ id: "networth", w: 1, h: 1 },
			{ id: "tax", w: 1, h: 1 },
		],
	},
	// C: a full-width strip on top, then a big retirement tile with a chart.
	C: {
		desktop: [
			{ id: "left", w: 4, h: 1 },
			{ id: "takehome", w: 2, h: 1 },
			{ id: "buffer", w: 2, h: 1 },
			{ id: "retire", w: 2, h: 2 },
			{ id: "owe", w: 1, h: 1 },
			{ id: "networth", w: 1, h: 1 },
			{ id: "tax", w: 2, h: 1 },
		],
		phone: [
			{ id: "left", w: 2, h: 1 },
			{ id: "takehome", w: 1, h: 1 },
			{ id: "buffer", w: 1, h: 1 },
			{ id: "retire", w: 2, h: 2 },
			{ id: "owe", w: 1, h: 1 },
			{ id: "networth", w: 1, h: 1 },
			{ id: "tax", w: 2, h: 1 },
		],
	},
};

/** First-fit placement. A tile wider than the grid is narrowed to it (4 wide on a 3-column grid). */
export function place(items: Item[], cols: number): Placed[] {
	const taken: boolean[][] = [];
	const free = (r: number, c: number, w: number, h: number) => {
		for (let y = r; y < r + h; y++)
			for (let x = c; x < c + w; x++) if (taken[y]?.[x]) return false;
		return true;
	};
	const out: Placed[] = [];
	for (const it of items) {
		const w = Math.min(it.w, cols);
		let done = false;
		for (let r = 0; !done; r++) {
			for (let c = 0; c + w <= cols; c++) {
				if (free(r, c, w, it.h)) {
					for (let y = r; y < r + it.h; y++) {
						taken[y] ??= [];
						for (let x = c; x < c + w; x++) taken[y][x] = true;
					}
					out.push({ ...it, w, row: r, col: c });
					done = true;
					break;
				}
			}
		}
	}
	return out;
}

export function moveTo(items: Item[], id: TileId, index: number): Item[] {
	const from = items.findIndex((t) => t.id === id);
	if (from < 0 || index === from) return items;
	const next = items.filter((t) => t.id !== id);
	next.splice(Math.max(0, Math.min(index, next.length)), 0, items[from]);
	return next;
}

export function resize(items: Item[], id: TileId, size: Size): Item[] {
	return items.map((t) => (t.id === id ? { ...t, w: size.w, h: size.h } : t));
}

/** The allowed size nearest to a wanted one (for the corner handle). */
export function snap(sizes: Size[], w: number, h: number): Size {
	let best = sizes[0];
	let d = Number.POSITIVE_INFINITY;
	for (const s of sizes) {
		const e = (s.w - w) ** 2 + (s.h - h) ** 2;
		if (e < d) {
			d = e;
			best = s;
		}
	}
	return best;
}

export function nextSize(sizes: Size[], cur: Size): Size {
	const i = sizes.findIndex((s) => s.w === cur.w && s.h === cur.h);
	return sizes[(i + 1) % sizes.length];
}

/** For arrow keys: the tile whose slot is nearest in a direction from this one. */
export function neighbour(
	placed: Placed[],
	id: TileId,
	dir: "up" | "down" | "left" | "right",
): number | null {
	const me = placed.find((p) => p.id === id);
	if (!me) return null;
	const cx = me.col + me.w / 2;
	const cy = me.row + me.h / 2;
	let best: number | null = null;
	let bd = Number.POSITIVE_INFINITY;
	placed.forEach((p, i) => {
		if (p.id === id) return;
		const x = p.col + p.w / 2;
		const y = p.row + p.h / 2;
		const ok =
			dir === "up"
				? y < cy
				: dir === "down"
					? y > cy
					: dir === "left"
						? x < cx || y < cy
						: x > cx || y > cy;
		if (!ok) return;
		const along =
			dir === "up" || dir === "down"
				? Math.abs(y - cy)
				: Math.abs(x - cx) + Math.abs(y - cy) * 4;
		const across = dir === "up" || dir === "down" ? Math.abs(x - cx) : 0;
		const dist = along + across * 2;
		if (dist < bd) {
			bd = dist;
			best = i;
		}
	});
	return best;
}
