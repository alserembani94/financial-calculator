// Dragging Your map's tiles with a mouse on wider grids (#425; spec #415 "Arrange mode UI"): a
// tile follows the pointer while the others slide to make room, a dashed "Drops here" shows where
// it will land (the engine's `moveTo`, from the start order, for the cell nearest the tile's
// top-left corner), a corner handle snaps the size to the allowed ones, and Hidden tiles takes a
// tile to hide it or gives one back. Escape puts everything back; nothing is kept until the drop.
//
// Every result is also reachable by the ⋯ menu and the keyboard (WCAG 2.5.7): this is an extra
// way. A mouse or pen drags at once, on the desktop layout only. A finger presses and holds first
// (#426; React Aria's `useLongPress`), at every width, so a swipe still scrolls the page: until the
// hold, nothing is taken from the browser; once held, the page's touchmoves are cancelled so the
// finger moves the tile, not the page. The pointer comes from React Aria's `useMove`; positions are
// set through the element's style object, which the CSP allows (style-src 'self': no style
// attributes in markup, no `<style>`). Sliding is the design system's `flip` (Web Animations API)
// and stops with Petawang's Less motion or the device's reduced motion.
//
// The drop spot is steady (QA425-2): cells come from the grid as drawn when the drag began, the
// cell it's at wins until another is clearly nearer, and a new place waits SETTLE ms after the last.
// While a drag is live, `<html>` has no scroll anchoring (QA425-1).

import {
	type MouseEvent as ReactMouseEvent,
	type PointerEvent as ReactPointerEvent,
	type RefObject,
	useEffect,
	useEffectEvent,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { useLongPress, useMove } from "react-aria";
import {
	type BentoColumns,
	type FlipSnapshot,
	flip,
	isMotionReduced,
	snapshot,
} from "#/design-system";
import { cellAt, inside, pixelTracks, snapSize, type Tracks } from "./drag";
import {
	type Arrangement,
	hide,
	type Item,
	kindAt,
	type Layout,
	type LayoutKind,
	moveTo,
	resize,
	type Size,
	sameArrangement,
	show,
	sizeAt,
	sizesFor,
	TILE_IDS,
	type TileId,
} from "./layout";

/** What's being dragged: a tile, a hidden tile's chip out of Hidden tiles, or a tile's corner. */
export type DragMode = "tile" | "chip" | "resize";

/** A drag as the page draws it. */
export interface DragView {
	mode: DragMode;
	id: TileId;
	/** The layout kind it started in: the grid shows `preview` for this kind only. */
	kind: LayoutKind;
	/** Where the tiles would be if it were let go now (the start, until it moves). */
	preview: Arrangement;
	/** The pointer is over Hidden tiles. */
	overTray: boolean;
}

/** Where focus goes once a drag's result is drawn. */
export type DragFocus = { id: TileId; on: "title" | "addBack" };

/** What a drag says, in the page's language. */
export interface DragWords {
	dragging: (title: string) => string;
	/** A tile or hidden tile picked up by pressing and holding it (#426): no Escape to name. */
	holding: (title: string) => string;
	resizing: (title: string) => string;
	/** A corner held by a finger (#426, QA426-5): no Escape to name. */
	holdResizing: (title: string) => string;
	overHidden: (title: string) => string;
	dropped: (title: string) => string;
	resized: (title: string) => string;
	hidden: (title: string) => string;
	shown: (title: string) => string;
	stillHidden: (title: string) => string;
	cancelled: (title: string) => string;
	/** Escape on a corner drag: the size is as it was. */
	resizeCancelled: (title: string) => string;
	dragStopped: (title: string) => string;
	/** Another tab changed the tiles mid-drag: they're shown as it left them (CR425-5). */
	otherTab: (title: string) => string;
}

export interface TileDragOptions {
	/** Arranging: a finger can press and hold a tile to drag it (#426). */
	enabled: boolean;
	/** A mouse or pen drags too (the desktop layout, while arranging). */
	mouse: boolean;
	cols: BentoColumns | null;
	layout: Layout;
	/** Holds the grid and Hidden tiles (`[data-hidden-tiles]`). */
	frame: RefObject<HTMLDivElement | null>;
	titles: Record<TileId, string>;
	words: DragWords;
	/** Says a sentence in the page's status. */
	say: (text: string) => void;
	/** "Net worth, row 2 column 3, size small." for a tile in an order. */
	where: (id: TileId, order: readonly Item[], at: BentoColumns) => string;
	/** Keeps a kind's arrangement. */
	commit: (kind: LayoutKind, arranged: Arrangement) => void;
	/** Puts focus on the tile, or its Add back, once drawn. */
	focus: (after: DragFocus) => void;
	/**
	 * A drag of `id` began: a tile picked up with the keyboard is put down. Returns what to say
	 * first, before the drag's own words ("Tax relief put down."), or "" (QA425-7).
	 */
	onStart: (id: TileId) => string;
}

/**
 * Why a drag stopped before it was let go. `lost`: the browser took the pointer (pointercancel: a
 * pen's pan, a native drag) or the window lost focus or went out of view mid-drag (CR425-2).
 * `storage`: another tab changed the tiles (give the layout read again). `off`: arranging ended,
 * or the layout was reset, from the keyboard mid-drag: nothing said, focus left alone (CR425-11).
 */
export type DragStop = "escape" | "kind" | "storage" | "lost" | "off";

/** The pointer and what it holds, for the handlers; never read while rendering. */
interface Session {
	mode: DragMode;
	id: TileId;
	kind: LayoutKind;
	start: Arrangement;
	/** The pointer where it went down, and the page's scroll then. */
	x0: number;
	y0: number;
	sx0: number;
	sy0: number;
	/** How far the pointer moved over the page (useMove's deltas). */
	dx: number;
	dy: number;
	/** The pointer now, on screen. */
	cx: number;
	cy: number;
	/** Where the tile was held: the pointer from its top-left corner. */
	offX: number;
	offY: number;
	/** For a corner drag: the size drawn at the start, and a cell and its gap in pixels. */
	size: Size;
	pitch: { x: number; y: number };
	/** Past the few pixels that tell a drag from a click. */
	live: boolean;
	/** Let go or stopped: later moves do nothing. */
	done: boolean;
	/** Picked up by a finger's press and hold (#426): the page's touchmoves are the tile's. */
	touch: boolean;
	/** What the finger holds, with `touch-action: none` until it's let go. */
	grabbed: HTMLElement | null;
	/** The pointer that holds it. */
	pointerId: number;
	/** Where it was picked up, on screen, and whether it has moved SLOP from there since. */
	lx: number;
	ly: number;
	roamed: boolean;
	preview: Arrangement;
	overTray: boolean;
	/**
	 * The grid's tracks as drawn when the drag began, for the pointer's cell. Not the preview's:
	 * its rows grow and shrink with it, so the same pointer would map to another cell and back
	 * (QA425-2). Measured again only if the columns change (a resized window).
	 */
	tracks: Tracks | null;
	/** The cell the preview is for, kept until another is clearly nearer. */
	cell: { row: number; col: number } | null;
	/** When the preview last moved on the grid, and whether a newer one waits for SETTLE. */
	changedAt: number;
	waiting: boolean;
}

/**
 * A finger down on a tile, waiting for the hold: nothing is taken from the browser yet, so if the
 * finger moves the page scrolls (and the browser cancels the pointer), and the hold never comes.
 */
interface Hold {
	event: ReactPointerEvent<HTMLDivElement>;
	session: Session;
	/** Stops watching the finger. */
	off: () => void;
}

/** Moves under this many pixels are a click, not a drag. */
const SLOP = 4;
/** Auto-scroll starts this near the window's top or bottom edge (or Hidden tiles' bottom). */
const EDGE = 48;
/** Another cell wins over the one the preview is for once it's this many pixels nearer. */
const BIAS = 16;
/** At most one new place on the grid in this many milliseconds, as the prototype's 120ms. */
const SETTLE = 120;
/** The most of the window's height a tile under the pointer takes: a taller one is shown smaller. */
const HELD_MOST = 0.4;
/** A finger held this long, without moving, picks a tile up: React Aria's default (#426). */
const HOLD = 500;
/** A finger that moves this far before the hold is scrolling, not holding. */
const HOLD_SLOP = 10;
/** While a drag is live, on `<html>`: no scroll anchoring (styles.css; QA425-1). */
const LIVE_ATTRIBUTE = "data-tile-drag";
/** While arranging, on `<html>`: the page doesn't run off sideways (styles.css; QA426-1). */
const ARRANGING_ATTRIBUTE = "data-arranging";

const isTile = (id: string | undefined): id is TileId =>
	TILE_IDS.some((t) => t === id);

/** The grid's list, once measured. */
const gridOf = (frame: HTMLElement | null) =>
	frame?.querySelector<HTMLElement>("ul[data-columns]") ?? null;

const tilesOf = (grid: HTMLElement) => [
	...grid.querySelectorAll<HTMLElement>(":scope > li[data-tile]"),
];

const tileIn = (grid: HTMLElement, id: TileId) =>
	tilesOf(grid).find((li) => li.dataset.tile === id) ?? null;

/** The grid's tracks as the browser drew them. */
function tracksOf(grid: HTMLElement): Tracks {
	const style = getComputedStyle(grid);
	return {
		cols: pixelTracks(style.gridTemplateColumns),
		rows: pixelTracks(style.gridTemplateRows),
		colGap: Number.parseFloat(style.columnGap) || 0,
		rowGap: Number.parseFloat(style.rowGap) || 0,
	};
}

const tileKey = (li: HTMLElement) => li.dataset.tile;

/** Where each tile is on screen now, a slide in progress included. */
const rectsOf = (grid: HTMLElement) => snapshot(tilesOf(grid), tileKey);

/**
 * Keeps the dragged tile under the pointer, wherever its own place is now. A tile taller than
 * HELD_MOST of the window (a phone at 200% text: one tile can fill the screen) is shown smaller
 * around the point that's held, so the drop spot and the tiles around it stay in sight (#426).
 */
function follow(grid: HTMLElement, s: Session) {
	const li = tileIn(grid, s.id);
	if (!li) return;
	li.style.transform = "";
	const box = li.getBoundingClientRect();
	const most = window.innerHeight * HELD_MOST;
	const scale =
		box.height > most ? Math.floor((most / box.height) * 100) / 100 : 1;
	// Never past the window's right edge, so all of it stays in sight: its right edge stops at the
	// window's, and the finger stays on it. (The page is clipped sideways while arranging too, so
	// nothing that runs off widens it: QA426-1.)
	const right = s.cx + scale * (box.width - s.offX);
	const x = s.cx - s.offX - box.left - Math.max(0, right - pageWidth());
	li.style.transformOrigin = scale === 1 ? "" : `${s.offX}px ${s.offY}px`;
	li.style.transform = `translate(${x}px, ${s.cy - s.offY - box.top}px)${scale === 1 ? "" : ` scale(${scale})`}`;
	li.style.zIndex = "30";
	// Over Hidden tiles it's shown there, in place of under it.
	li.style.visibility = s.overTray ? "hidden" : "";
}

/** The window's width, without a scrollbar: what a held tile doesn't hang past. */
const pageWidth = () =>
	document.documentElement.clientWidth || window.innerWidth;

/** Lets the dragged tile go back to its place in the grid (its layer stays up while it slides). */
function unfollow(grid: HTMLElement | null, id: TileId) {
	const li = grid ? tileIn(grid, id) : null;
	if (!li) return;
	li.style.transform = "";
	li.style.transformOrigin = "";
	li.style.visibility = "";
}

/** The grid's top in the window. */
const screenTop = (grid: HTMLElement) => grid.getBoundingClientRect().top;

/** What a finger held goes back to letting the browser pan (#426). */
function release(s: Session) {
	if (s.grabbed) s.grabbed.style.touchAction = "";
	s.grabbed = null;
}

/**
 * Each tile that moved starts where it was and slides to its place (the design system's FLIP).
 * With less motion, tiles are simply in their new places. The tile under the pointer isn't slid:
 * it follows the pointer. A tile just let go keeps its layer up until it has settled.
 */
function slide(
	grid: HTMLElement,
	was: FlipSnapshot,
	following: TileId | null,
	reduce: boolean,
) {
	flip(tilesOf(grid), was, {
		keyOf: tileKey,
		reduce,
		skip: following,
		onSettled: (li) => {
			if (li.style.zIndex !== "") li.style.zIndex = "";
		},
	});
}

/** The line under which the page scrolls up: the window's top, or Hidden tiles' bottom while it's stuck there. */
function topEdge(frame: HTMLElement | null) {
	const tray = frame?.querySelector<HTMLElement>("[data-hidden-tiles]");
	if (!tray) return 0;
	const style = getComputedStyle(tray);
	const box = tray.getBoundingClientRect();
	const stuckAt = Number.parseFloat(style.top);
	// Stuck to the top, Hidden tiles covers the window's top edge: the edge is under it (QA425-3).
	return style.position === "sticky" &&
		Number.isFinite(stuckAt) &&
		box.top <= stuckAt + 1
		? Math.max(0, box.bottom)
		: 0;
}

/**
 * Desktop drag for the arranged grid. Give `frameProps` to the element that holds the grid and
 * Hidden tiles; draw the grid from `drag.preview` while `drag` is set. Tiles are grabbed anywhere
 * but their ⋯ menu; `[data-resize-handle=<id>]` starts a corner drag and `[data-hidden-chip=<id>]`
 * drags a hidden tile out.
 */
export function useTileDrag({
	enabled,
	mouse,
	cols,
	layout,
	frame,
	titles,
	words,
	say,
	where,
	commit,
	focus,
	onStart,
}: TileDragOptions) {
	const [drag, setDrag] = useState<DragView | null>(null);
	const session = useRef<Session | null>(null);
	// The drag last drawn lifted, and one picked up under Hidden tiles as it stuck to the top over
	// the pointer (a tile held near the top of a phone's screen): Hidden tiles takes that one only
	// once it's been out from under it, never at once (#426).
	const drawn = useRef<Session | null>(null);
	const underTray = useRef<Session | null>(null);
	// A finger down, waiting for the hold (#426).
	const hold = useRef<Hold | null>(null);
	/** A finger's hold that hasn't come yet won't: it's forgotten. */
	const forget = () => {
		const h = hold.current;
		hold.current = null;
		h?.off();
	};
	// Where the tiles were just before a change, for the slide after it's drawn.
	const before = useRef<FlipSnapshot | null>(null);
	// The grid's top in the window just before a drag began or ended: what's above it (Hidden
	// tiles) can change height then (#426: on phones it lists no chips while a tile is dragged), and
	// the page scrolls by as much, so the grid stays where it was under the finger. In the window,
	// not on the page: the browser's own scroll anchoring may have kept it there already.
	const gridWas = useRef<number | null>(null);
	const keepGrid = () => {
		const grid = gridOf(frame.current);
		gridWas.current = grid ? screenTop(grid) : null;
	};
	// A drag ends with a click on what it started on: that click isn't a press.
	const swallowClick = useRef(false);
	// Stopped (Escape, a kind change, another tab) while the button is still down: the click its
	// release makes isn't a press either (CR425-3).
	const stoppedHeld = useRef(false);
	const swallowNextClick = () => {
		swallowClick.current = true;
		setTimeout(() => {
			swallowClick.current = false;
		}, 0);
	};

	const view = (s: Session): DragView => ({
		mode: s.mode,
		id: s.id,
		kind: s.kind,
		preview: s.preview,
		overTray: s.overTray,
	});

	/** A new preview or tray state: drawn, slid to, and said. */
	const change = (s: Session, preview: Arrangement, overTray: boolean) => {
		const moved = !sameArrangement(preview, s.preview);
		const trayChanged = overTray !== s.overTray;
		if (!moved && !trayChanged) return;
		const grid = gridOf(frame.current);
		if (moved && grid) before.current = rectsOf(grid);
		s.preview = preview;
		s.overTray = overTray;
		setDrag(view(s));
		if (cols === null) return;
		const title = titles[s.id];
		// Over Hidden tiles nothing changes from move to move, so this is said once, on the way in.
		if (overTray) say(words.overHidden(title));
		else if (preview.order.some((i) => i.id === s.id))
			say(where(s.id, preview.order, cols));
	};

	/**
	 * Where the tiles would be for the pointer where it is now: over Hidden tiles, or on the grid at
	 * the cell nearest the tile's top-left corner (from the tracks the drag began with).
	 */
	const aim = (s: Session, grid: HTMLElement, at: BentoColumns) => {
		const tray =
			frame.current
				?.querySelector<HTMLElement>("[data-hidden-tiles]")
				?.getBoundingClientRect() ?? null;
		const inTray = inside(tray, s.cx, s.cy);
		if (!inTray && underTray.current === s) underTray.current = null;
		const overTray = inTray && underTray.current !== s;
		let preview: Arrangement;
		let cell = s.cell;
		if (overTray) {
			// Over Hidden tiles the grid is as it was at the start, the tile's place left empty
			// (what letting go there gives: PM425-4); the tile shows in Hidden tiles instead.
			preview = s.start;
		} else {
			if (s.tracks === null || s.tracks.cols.length !== at)
				s.tracks = tracksOf(grid);
			const box = grid.getBoundingClientRect();
			cell = cellAt(
				s.cx - s.offX - box.left,
				s.cy - s.offY - box.top,
				s.tracks,
				s.cell,
				BIAS,
			);
			const from = s.mode === "chip" ? show(s.start, s.id, s.kind) : s.start;
			preview = {
				...from,
				order: moveTo(from.order, s.id, cell.row, cell.col, at),
			};
		}
		return { preview, overTray, cell };
	};

	/** A tile pressed where Hidden tiles now is. */
	const pressedUnderTray = (s: Session) =>
		s.mode === "tile" &&
		inside(
			frame.current
				?.querySelector<HTMLElement>("[data-hidden-tiles]")
				?.getBoundingClientRect() ?? null,
			s.x0,
			s.y0,
		);

	/** Works out the preview for the pointer where it is now. */
	const update = () => {
		const s = session.current;
		if (!s?.live || s.done || cols === null) return;
		const grid = gridOf(frame.current);
		if (!grid) return;
		if (s.mode === "resize") {
			// Over the page, so a scroll while held counts as the pointer moving.
			const dx = s.cx - s.x0 + (window.scrollX - s.sx0);
			const dy = s.cy - s.y0 + (window.scrollY - s.sy0);
			const size = snapSize(s.size, dx, dy, s.pitch, sizesFor(s.id, cols));
			change(
				s,
				{ ...s.start, order: resize(s.start.order, s.id, size, cols) },
				false,
			);
			return;
		}
		const { preview, overTray, cell } = aim(s, grid, cols);
		const now = performance.now();
		const moves =
			overTray === s.overTray && !sameArrangement(preview, s.preview);
		// A new place on the grid soon after the last waits, and is worked out again then: one
		// place at most every SETTLE ms, so a sweep or a tremor doesn't reflow and say each step.
		// Until it shows, the spot is where the tile lands if it's let go.
		if (moves && now - s.changedAt < SETTLE) {
			s.waiting = true;
		} else {
			s.waiting = false;
			if (moves || overTray !== s.overTray) s.changedAt = now;
			s.cell = cell;
			change(s, preview, overTray);
		}
		follow(grid, s);
	};

	const begin = (s: Session) => {
		s.live = true;
		keepGrid();
		// A mouse has moved SLOP to get here; a finger was held still, and the page doesn't scroll
		// by itself until it moves (a tile held near an edge would otherwise carry the page away).
		s.lx = s.cx;
		s.ly = s.cy;
		s.roamed = !s.touch;
		// Whether Hidden tiles stuck over it is seen once it's drawn stuck (the layout effect).
		underTray.current = null;
		const first = onStart(s.id);
		setDrag(view(s));
		const title = titles[s.id];
		const text =
			s.mode === "resize"
				? s.touch
					? words.holdResizing(title)
					: words.resizing(title)
				: s.touch
					? words.holding(title)
					: words.dragging(title);
		say(first ? `${first} ${text}` : text);
	};

	const finish = (s: Session) => {
		const grid = gridOf(frame.current);
		// Let go while a newer place still waits for SETTLE: it lands where "Drops here" shows, as
		// the prototype's did. What's seen is what's kept.
		s.done = true;
		session.current = null;
		swallowNextClick();
		release(s);
		keepGrid();
		if (grid) before.current = rectsOf(grid);
		unfollow(grid, s.id);
		setDrag(null);
		if (cols === null) return;
		const title = titles[s.id];
		const changed = !sameArrangement(s.preview, s.start);
		const shownAt = () => where(s.id, s.preview.order, cols);
		if (s.mode === "resize") {
			if (changed) commit(s.kind, s.preview);
			focus({ id: s.id, on: "title" });
			say(`${words.resized(title)} ${shownAt()}`);
			return;
		}
		const onGrid = s.preview.order.some((i) => i.id === s.id);
		if (s.mode === "chip") {
			// Over Hidden tiles its preview is the start, without it.
			if (!onGrid) {
				focus({ id: s.id, on: "addBack" });
				say(words.stillHidden(title));
				return;
			}
			commit(s.kind, s.preview);
			focus({ id: s.id, on: "title" });
			say(`${words.shown(title)} ${shownAt()}`);
			return;
		}
		if (s.overTray) {
			commit(s.kind, hide(s.start, s.id));
			focus({ id: s.id, on: "addBack" });
			say(words.hidden(title));
			return;
		}
		if (changed) commit(s.kind, s.preview);
		focus({ id: s.id, on: "title" });
		say(`${words.dropped(title)} ${shownAt()}`);
	};

	/**
	 * Stops a drag before it's let go: nothing changes, and it's said why. For `storage`, give the
	 * layout as the other tab left it: focus goes to the tile where it is now, its Add back if it's
	 * hidden there, or stays put if it's in neither.
	 */
	const stop = (why: DragStop, next?: Layout) => {
		// A finger still waiting for its hold picks nothing up after this.
		forget();
		const s = session.current;
		if (!s?.live || s.done) return;
		s.done = true;
		session.current = null;
		release(s);
		stoppedHeld.current = why !== "lost";
		keepGrid();
		const grid = gridOf(frame.current);
		if (grid) before.current = rectsOf(grid);
		unfollow(grid, s.id);
		setDrag(null);
		if (why === "off") return;
		const title = titles[s.id];
		if (why === "storage") {
			const now = (next ?? layout)[s.kind];
			if (now.order.some((i) => i.id === s.id))
				focus({ id: s.id, on: "title" });
			else if (now.hidden.includes(s.id)) focus({ id: s.id, on: "addBack" });
			say(words.otherTab(title));
			return;
		}
		focus({ id: s.id, on: s.mode === "chip" ? "addBack" : "title" });
		say(
			s.mode === "chip"
				? words.stillHidden(title)
				: why === "kind"
					? words.dragStopped(title)
					: s.mode === "resize"
						? words.resizeCancelled(title)
						: words.cancelled(title),
		);
	};

	const { moveProps } = useMove({
		onMove(event) {
			if (event.pointerType === "keyboard") return;
			const s = session.current;
			if (!s || s.done) return;
			s.dx += event.deltaX;
			s.dy += event.deltaY;
			s.cx = s.x0 + s.dx - (window.scrollX - s.sx0);
			s.cy = s.y0 + s.dy - (window.scrollY - s.sy0);
			if (!s.live) {
				if (Math.hypot(s.cx - s.x0, s.cy - s.y0) < SLOP) return;
				begin(s);
			}
			if (!s.roamed && Math.hypot(s.cx - s.lx, s.cy - s.ly) >= SLOP)
				s.roamed = true;
			update();
		},
		onMoveEnd(event) {
			if (event.pointerType === "keyboard") return;
			const s = session.current;
			if (!s || s.done) {
				if (stoppedHeld.current) swallowNextClick();
				stoppedHeld.current = false;
				return;
			}
			if (!s.live) {
				session.current = null;
				return;
			}
			finish(s);
		},
	});

	/**
	 * Picks up what a finger has held still for HOLD ms (React Aria's `useLongPress`), if it's
	 * still there to pick up. The tile follows the finger from here, by useMove, as a mouse's does.
	 */
	const lift = () => {
		const h = hold.current;
		if (!h) return;
		forget();
		const s = h.session;
		if (
			!enabled ||
			cols === null ||
			kindAt(cols) !== s.kind ||
			session.current?.live
		)
			return;
		session.current = s;
		moveProps.onPointerDown?.(h.event);
		// The held tile no longer pans the page (the page's touchmoves are cancelled too, below:
		// most browsers settle touch-action when the finger goes down).
		const el = (h.event.target as Element).closest<HTMLElement>(
			"li[data-tile], [data-hidden-chip], [data-resize-handle]",
		);
		if (el) {
			el.style.touchAction = "none";
			s.grabbed = el;
		}
		// Focus goes to the held tile's title, as a mouse's press puts it there. On a phone, Hidden
		// tiles lists no chips while a tile is held, so focus left on an Add back there (where hiding
		// a tile put it) would go with it, to the page (CR426-6).
		if (s.mode === "tile")
			gridOf(frame.current)
				?.querySelector<HTMLElement>(
					`li[data-tile="${s.id}"] [data-tile-title]`,
				)
				?.focus({ preventScroll: true });
		begin(s);
	};
	// The long press fires later than the render that started it, and isn't an effect, so it goes
	// through a ref to the latest `lift`, not an Effect Event (#503).
	const latestLift = useRef(lift);
	useEffect(() => {
		latestLift.current = lift;
	});
	const { longPressProps } = useLongPress({
		pointerType: "touch",
		threshold: HOLD,
		onLongPress: () => latestLift.current(),
	});

	/**
	 * A finger is down: wait for the hold. If it moves past HOLD_SLOP first, or the browser takes it
	 * (a scroll: pointercancel), or it's lifted, nothing is picked up.
	 */
	const awaitHold = (event: ReactPointerEvent<HTMLDivElement>, s: Session) => {
		const id = event.pointerId;
		const moved = (e: PointerEvent) => {
			if (
				e.pointerId === id &&
				Math.hypot(e.clientX - s.x0, e.clientY - s.y0) > HOLD_SLOP
			)
				drop();
		};
		const lifted = (e: PointerEvent) => {
			if (e.pointerId === id) drop();
		};
		// useLongPress cancels its own press, with a pointercancel of its own, just before it calls
		// back: this waits until after, so a hold that came isn't taken for a scroll.
		const cancelled = () => queueMicrotask(drop);
		const h: Hold = {
			event,
			session: s,
			off: () => {
				window.removeEventListener("pointermove", moved, true);
				window.removeEventListener("pointerup", lifted, true);
				window.removeEventListener("pointercancel", cancelled, true);
			},
		};
		function drop() {
			if (hold.current === h) forget();
			else h.off();
		}
		// A second finger while the first waits (a pinch, say) isn't a hold: neither picks anything up.
		// React Aria's long press times the first finger only, so it would pick up the second's tile
		// at the first's half second.
		if (hold.current) {
			forget();
			return;
		}
		hold.current = h;
		window.addEventListener("pointermove", moved, true);
		window.addEventListener("pointerup", lifted, true);
		window.addEventListener("pointercancel", cancelled, true);
		longPressProps.onPointerDown?.(event);
	};

	const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
		const touch = event.pointerType === "touch";
		if (
			!enabled ||
			cols === null ||
			event.button !== 0 ||
			(!touch && !mouse) ||
			session.current?.live
		)
			return;
		stoppedHeld.current = false;
		const target = event.target as Element;
		// The tile's own controls, and the buttons around the grid, stay buttons.
		if (target.closest("button:not([data-tile-title])")) return;
		const grid = gridOf(frame.current);
		if (!grid) return;
		const kind = kindAt(cols);
		const start = layout[kind];
		const handle = target.closest<HTMLElement>("[data-resize-handle]");
		const chip = target.closest<HTMLElement>("[data-hidden-chip]");
		const li = target.closest<HTMLElement>("li[data-tile]");
		let mode: DragMode;
		let id: string | undefined;
		if (handle) {
			mode = "resize";
			id = handle.dataset.resizeHandle;
		} else if (chip) {
			mode = "chip";
			id = chip.dataset.hiddenChip;
		} else if (li && li.parentElement === grid) {
			mode = "tile";
			id = li.dataset.tile;
		} else return;
		if (!isTile(id)) return;
		if (
			mode === "chip"
				? !start.hidden.includes(id)
				: !start.order.some((i) => i.id === id)
		)
			return;
		const cell = tileIn(grid, id);
		const box = cell?.getBoundingClientRect();
		const item = start.order.find((i) => i.id === id);
		const size = item ? sizeAt(item, cols) : { w: 1, h: 1 };
		const tracks = tracksOf(grid);
		const s: Session = {
			mode,
			id,
			kind,
			start,
			x0: event.clientX,
			y0: event.clientY,
			sx0: window.scrollX,
			sy0: window.scrollY,
			dx: 0,
			dy: 0,
			cx: event.clientX,
			cy: event.clientY,
			// A hidden tile comes out held near its corner.
			offX: mode === "tile" && box ? event.clientX - box.left : 24,
			offY: mode === "tile" && box ? event.clientY - box.top : 24,
			size: { w: size.w, h: size.h },
			pitch: {
				x: box ? (box.width + tracks.colGap) / size.w : 0,
				y: box ? (box.height + tracks.rowGap) / size.h : 0,
			},
			live: false,
			done: false,
			preview: start,
			overTray: mode === "chip",
			tracks,
			cell: null,
			changedAt: Number.NEGATIVE_INFINITY,
			waiting: false,
			touch,
			grabbed: null,
			pointerId: event.pointerId,
			lx: event.clientX,
			ly: event.clientY,
			roamed: false,
		};
		if (touch) {
			awaitHold(event, s);
			return;
		}
		session.current = s;
		moveProps.onPointerDown?.(event);
		// useMove's preventDefault keeps the browser from focusing what was pressed; a press on the
		// title still picks the tile up for the arrow keys, so focus goes there as a click's would
		// (CR425-1).
		if (mode === "tile")
			target
				.closest<HTMLElement>("[data-tile-title]")
				?.focus({ preventScroll: true });
	};

	const onClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
		if (!swallowClick.current) return;
		swallowClick.current = false;
		event.preventDefault();
		event.stopPropagation();
	};

	// After each change is drawn: the others slide, and the dragged tile stays under the pointer.
	useLayoutEffect(() => {
		const was = before.current;
		before.current = null;
		const top = gridWas.current;
		gridWas.current = null;
		const grid = gridOf(frame.current);
		if (!grid) return;
		// Moved by what's above it: the page scrolls by as much, so it's where it was on screen.
		const moved = top === null ? 0 : screenTop(grid) - top;
		if (Math.abs(moved) >= 1)
			window.scrollBy({ top: moved, behavior: "instant" });
		const s = session.current;
		const following = s?.live && !s.done && s.mode !== "resize" ? s : null;
		if (was) slide(grid, was, following?.id ?? null, isMotionReduced());
		if (following) {
			if (drawn.current !== following) {
				drawn.current = following;
				// Hidden tiles stuck to the top over where the tile was picked up: it doesn't take
				// the tile until it's been dragged out from under it and back.
				if (pressedUnderTray(following)) underTray.current = following;
			}
			follow(grid, following);
		}
	});

	const live = drag !== null;
	const onKey = useEffectEvent((event: KeyboardEvent) => {
		if (event.key !== "Escape") return;
		event.preventDefault();
		event.stopPropagation();
		stop("escape");
	});
	// Near the window's top or bottom edge, the page scrolls, and the drag goes on with it.
	const onFrame = useEffectEvent(() => {
		const s = session.current;
		if (!s?.live || s.done) return;
		// A place that waited for SETTLE is shown once it's due, without another move.
		if (s.waiting && performance.now() - s.changedAt >= SETTLE) update();
		if (!s.roamed) return;
		// Up: within EDGE under the window's top, or under Hidden tiles while it's stuck there; at
		// full speed above that line (beside Hidden tiles). Down: within EDGE of the window's bottom.
		const top = topEdge(frame.current);
		// Not while over Hidden tiles stuck to the top: scrolling there would carry the page away
		// under it. Over Hidden tiles in its place on the page (a hidden tile held out, low on a
		// tablet's screen), the window's edges scroll as anywhere: a finger can't scroll by hand
		// mid-drag, and the grid may be below it (QA426-3).
		if (s.overTray && top > 0) return;
		const by =
			s.cy < top + EDGE
				? -Math.ceil((top + EDGE - Math.max(s.cy, top)) / 4)
				: s.cy > window.innerHeight - EDGE
					? Math.ceil(
							(Math.min(s.cy, window.innerHeight) -
								(window.innerHeight - EDGE)) /
								4,
						)
					: 0;
		if (by === 0) return;
		const was = window.scrollY;
		window.scrollBy({ top: by, behavior: "instant" });
		if (window.scrollY !== was) update();
	});
	// The browser took the pointer, or the person left the window: nothing is let go (CR425-2).
	// Capture, so this runs before useMove's own pointercancel listener ends the move as a drop.
	// Only a drag: React Aria's long press sends a pointercancel of its own just before the hold.
	const onLost = useEffectEvent(() => {
		if (session.current?.live) stop("lost");
	});
	// Leaving the window or the page also forgets a finger's hold that hasn't come yet.
	const onLeft = useEffectEvent(() => stop("lost"));
	const onHidden = useEffectEvent(() => {
		if (document.visibilityState === "hidden") stop("lost");
	});
	// A wheel or keyboard scroll while held: the tile stays under the pointer, and a corner drag
	// counts it as movement (CR425-6, QA425-4).
	const onScroll = useEffectEvent(() => update());
	// A finger held and let go without moving: useMove saw no move, so it ends nothing; it's put
	// down here, where it was (#426). Another finger's lift ends nothing.
	const onLetGo = useEffectEvent((event: PointerEvent) => {
		const s = session.current;
		if (s?.touch && s.live && !s.done && event.pointerId === s.pointerId)
			finish(s);
	});
	// A finger's drag moves the tile, not the page (#426).
	const onTouchMove = useEffectEvent((event: TouchEvent) => {
		const s = session.current;
		if (s?.touch && s.live && !s.done && event.cancelable)
			event.preventDefault();
	});
	// A resized window draws other tracks: measured again at the next move.
	const onResize = useEffectEvent(() => {
		if (session.current) session.current.tracks = null;
		update();
	});
	useEffect(() => {
		if (!live) return;
		const onKeyDown = (event: KeyboardEvent) => onKey(event);
		const scrolled = () => onScroll();
		const resized = () => onResize();
		const held = (event: TouchEvent) => onTouchMove(event);
		// No scroll anchoring while the grid reflows under the pointer: Chromium would move the page
		// by hundreds of pixels to keep a tile above it still (QA425-1).
		const root = document.documentElement;
		root.setAttribute(LIVE_ATTRIBUTE, "");
		window.addEventListener("keydown", onKeyDown, true);
		window.addEventListener("scroll", scrolled, { passive: true });
		window.addEventListener("resize", resized);
		window.addEventListener("touchmove", held, { passive: false });
		let handle = requestAnimationFrame(function tick() {
			onFrame();
			handle = requestAnimationFrame(tick);
		});
		return () => {
			window.removeEventListener("keydown", onKeyDown, true);
			window.removeEventListener("scroll", scrolled);
			window.removeEventListener("resize", resized);
			window.removeEventListener("touchmove", held);
			root.removeAttribute(LIVE_ATTRIBUTE);
			cancelAnimationFrame(handle);
		};
	}, [live]);

	// While arranging, the grid and Hidden tiles listen to touchmoves, not passively: a browser asks
	// the page before it pans for a touch that starts there, so once a hold has picked a tile up, the
	// page can keep that finger from scrolling (onTouchMove). Before the hold it never does.
	//
	// Ending a drag is listened for all the while too, not only once it's drawn (CR426-1): a hold
	// comes from a timer, and a finger lifted, or taken by the browser, before the drag's effects
	// ran would otherwise leave the tile held with no finger on it, and nothing else picked up.
	useEffect(() => {
		const root = frame.current;
		if (!enabled || !root) return;
		const held = (event: TouchEvent) => onTouchMove(event);
		const up = (event: PointerEvent) => onLetGo(event);
		const lost = () => onLost();
		const left = () => onLeft();
		const hidden = () => onHidden();
		// Nothing runs off the page sideways while arranging (styles.css): a tile held past the
		// window's edge, or a tile's slide, would widen the page, and a phone's browser widens its
		// layout to match, so the page jumps and the bottom edge stops scrolling (QA426-1). For the
		// whole of arranging, so a slide after the drop is covered too.
		const page = document.documentElement;
		page.setAttribute(ARRANGING_ATTRIBUTE, "");
		root.addEventListener("touchmove", held, { passive: false });
		window.addEventListener("pointerup", up);
		window.addEventListener("pointercancel", lost, true);
		window.addEventListener("blur", left);
		document.addEventListener("visibilitychange", hidden);
		return () => {
			page.removeAttribute(ARRANGING_ATTRIBUTE);
			root.removeEventListener("touchmove", held);
			window.removeEventListener("pointerup", up);
			window.removeEventListener("pointercancel", lost, true);
			window.removeEventListener("blur", left);
			document.removeEventListener("visibilitychange", hidden);
		};
	}, [enabled, frame]);

	// Arranging ended (Done from the keyboard) or this kind went away mid-drag: stopped, silently.
	const onDisabled = useEffectEvent(() => stop("off"));
	useEffect(() => {
		if (!enabled) onDisabled();
	}, [enabled]);

	// Unmounted mid-drag (the page left with the mouse's back button, say): nothing is let go.
	// useMove's window listeners can still end the move after this, and then `finish` would keep
	// the preview from another page (RE425-4).
	useEffect(
		() => () => {
			const h = hold.current;
			hold.current = null;
			h?.off();
			const s = session.current;
			if (s) {
				s.done = true;
				release(s);
			}
			session.current = null;
		},
		[],
	);

	return {
		drag,
		frameProps: { onPointerDown, onClickCapture },
		stop,
	};
}
