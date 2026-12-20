// Your map's tile layout as kept on this device (#424; spec #415 "Layout engine", stories 64, 65,
// 78, 79): one key holding the phone and desktop arrangements, each on its own. Local storage only,
// never sent anywhere (ADR-0002), and nothing about how tiles are arranged is collected.
//
// The usual order isn't kept: a layout equal to it removes the key. Salary's "Clear saved
// details" removes it too (`clearMapLayout`). A link never carries or changes a layout: a
// prefilled link carries figures only, and the page shows them in the person's own kept layout.
// The person's own arranging is theirs, so arranging while a link's figures show is saved (owner
// Q2, story 47).
//
// Everything read back is checked, since storage can hold anything: bad JSON or another shape
// reads as the usual order; an unknown tile or a second copy of one is left out; a size a tile
// may not have in that kind is put back to its usual size; and a tile the record doesn't name (one
// added in a later version) is added at the end, shown, so it's noticed (story 64). A record saved
// by a newer build (a larger `version`) is read as far as it passes, and never written over.
//
// Salary's "Clear saved details" imports `clearMapLayout` from here. This file imports only
// ./layout.ts, which takes `BENTO_COLUMNS` from the design system's barrel: tree-shaking keeps the
// rest of it out of Salary's chunk (CR424-6).

import {
	type Arrangement,
	DEFAULT_LAYOUT,
	defaultLayout,
	type Item,
	isAllowed,
	type Layout,
	type LayoutKind,
	sameArrangement,
	TILE_IDS,
	type TileId,
} from "./layout";

export const mapLayoutStorageKey = "petawang-map-layout";

/** The record's shape. A larger one was saved by a newer build: read, never written over. */
export const MAP_LAYOUT_VERSION = 1;

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const isTileId = (value: unknown): value is TileId =>
	(TILE_IDS as readonly unknown[]).includes(value);

/** One kind's arrangement from whatever was kept, repaired as the file's header says. */
function arrangementOf(raw: unknown, kind: LayoutKind): Arrangement {
	const kept = isRecord(raw) ? raw : {};
	const seen = new Set<TileId>();
	const order: Item[] = [];
	for (const entry of Array.isArray(kept.order) ? kept.order : []) {
		if (!isRecord(entry) || !isTileId(entry.id) || seen.has(entry.id)) continue;
		const id = entry.id;
		seen.add(id);
		const size = { w: entry.w, h: entry.h };
		order.push(
			typeof size.w === "number" &&
				typeof size.h === "number" &&
				isAllowed(kind, id, size as Item)
				? { id, w: size.w, h: size.h }
				: ({ ...DEFAULT_LAYOUT[kind].find((i) => i.id === id) } as Item),
		);
	}
	const hidden: TileId[] = [];
	for (const id of Array.isArray(kept.hidden) ? kept.hidden : []) {
		if (!isTileId(id) || seen.has(id)) continue;
		seen.add(id);
		hidden.push(id);
	}
	// A tile the record doesn't name goes at the end, shown, in its usual size.
	for (const usual of DEFAULT_LAYOUT[kind])
		if (!seen.has(usual.id)) order.push({ ...usual });
	return { order, hidden };
}

/**
 * The layout in a kept text (null: nothing kept), and whether a newer build wrote it. Never throws.
 */
export function readMapLayout(text: string | null): {
	layout: Layout;
	newer: boolean;
} {
	let raw: unknown = null;
	try {
		raw = text === null ? null : JSON.parse(text);
	} catch {
		raw = null;
	}
	const version = isRecord(raw) ? raw.version : undefined;
	const ours = version === MAP_LAYOUT_VERSION;
	const newer =
		typeof version === "number" &&
		Number.isInteger(version) &&
		version > MAP_LAYOUT_VERSION;
	if (!isRecord(raw) || !(ours || newer))
		return { layout: defaultLayout(), newer: false };
	return {
		layout: {
			desktop: arrangementOf(raw.desktop, "desktop"),
			phone: arrangementOf(raw.phone, "phone"),
		},
		newer,
	};
}

function storedText(): string | null {
	try {
		return localStorage.getItem(mapLayoutStorageKey);
	} catch {
		return null;
	}
}

/** The kept layout, or the usual one with none (or with storage blocked). */
export const loadMapLayout = (): Layout => readMapLayout(storedText()).layout;

/** Whether a layout is the usual one in both kinds. */
export const isDefaultLayout = (layout: Layout) =>
	sameArrangement(layout.desktop, defaultLayout().desktop) &&
	sameArrangement(layout.phone, defaultLayout().phone);

/**
 * Keeps a layout: the usual one removes the key. Returns false when it wasn't kept (storage blocked
 * or full, or a newer build's record): the page still shows it until it's left.
 */
export function saveMapLayout(layout: Layout): boolean {
	if (readMapLayout(storedText()).newer) return false;
	try {
		if (isDefaultLayout(layout)) {
			localStorage.removeItem(mapLayoutStorageKey);
			return true;
		}
		const kind = ({ order, hidden }: Arrangement) => ({
			order: order.map(({ id, w, h }) => ({ id, w, h })),
			hidden: [...hidden],
		});
		localStorage.setItem(
			mapLayoutStorageKey,
			JSON.stringify({
				version: MAP_LAYOUT_VERSION,
				desktop: kind(layout.desktop),
				phone: kind(layout.phone),
			}),
		);
		return true;
	} catch {
		return false;
	}
}

/** Removes the kept layout ("Clear saved details"). */
export function clearMapLayout(): void {
	try {
		localStorage.removeItem(mapLayoutStorageKey);
	} catch {
		// Nothing was kept.
	}
}
