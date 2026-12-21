// Dragging Your map's tiles with a mouse on wider grids (#425; spec #415 "Arrange mode UI"): a
// tile follows the pointer while the others slide to make room, a dashed "Drops here" shows where
// it will land (the engine's `moveTo`, from the start order, for the cell nearest the tile's
// top-left corner), a corner handle snaps the size to the allowed ones, and Hidden tiles takes a
// tile to hide it or gives one back. Escape puts everything back; nothing is kept until the drop.
//
// Every result is also reachable by the ⋯ menu and the keyboard (WCAG 2.5.7): this is an extra
// way, for pointers that aren't touch, on the desktop layout only (phones are #426's). The pointer
// comes from React Aria's `useMove`; positions are set through the element's style object, which
// the CSP allows (style-src 'self': no style attributes in markup, no `<style>`). Sliding is the
// design system's `flip` (Web Animations API) and stops with Petawang's Less motion or the device's
// reduced motion.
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
import { useMove } from "react-aria";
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
	resizing: (title: string) => string;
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
	/** Arranging, on the desktop layout. */
	enabled: boolean;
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

/** Moves under this many pixels are a click, not a drag. */
const SLOP = 4;
/** Auto-scroll starts this near the window's top or bottom edge (or Hidden tiles' bottom). */
const EDGE = 48;
/** Another cell wins over the one the preview is for once it's this many pixels nearer. */
const BIAS = 16;
/** At most one new place on the grid in this many milliseconds, as the prototype's 120ms. */
const SETTLE = 120;
/** While a drag is live, on `<html>`: no scroll anchoring (styles.css; QA425-1). */
const LIVE_ATTRIBUTE = "data-tile-drag";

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

/** Keeps the dragged tile under the pointer, wherever its own place is now. */
function follow(grid: HTMLElement, s: Session) {
	const li = tileIn(grid, s.id);
	if (!li) return;
	li.style.transform = "";
	const box = li.getBoundingClientRect();
	li.style.transform = `translate(${s.cx - s.offX - box.left}px, ${s.cy - s.offY - box.top}px)`;
	li.style.zIndex = "30";
	// Over Hidden tiles it's shown there, in place of under it.
	li.style.visibility = s.overTray ? "hidden" : "";
}

/** Lets the dragged tile go back to its place in the grid (its layer stays up while it slides). */
function unfollow(grid: HTMLElement | null, id: TileId) {
	const li = grid ? tileIn(grid, id) : null;
	if (!li) return;
	li.style.transform = "";
	li.style.visibility = "";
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
	// Where the tiles were just before a change, for the slide after it's drawn.
	const before = useRef<FlipSnapshot | null>(null);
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
		const overTray = inside(tray, s.cx, s.cy);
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
		const first = onStart(s.id);
		setDrag(view(s));
		const title = titles[s.id];
		const text =
			s.mode === "resize" ? words.resizing(title) : words.dragging(title);
		say(first ? `${first} ${text}` : text);
	};

	const finish = (s: Session) => {
		const grid = gridOf(frame.current);
		// Let go while a newer place still waits for SETTLE: it lands where "Drops here" shows, as
		// the prototype's did. What's seen is what's kept.
		s.done = true;
		session.current = null;
		swallowNextClick();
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
		const s = session.current;
		if (!s?.live || s.done) return;
		s.done = true;
		session.current = null;
		stoppedHeld.current = why !== "lost";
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

	const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (
			!enabled ||
			cols === null ||
			event.button !== 0 ||
			event.pointerType === "touch" ||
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
		session.current = {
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
		};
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
		const grid = gridOf(frame.current);
		if (!grid) return;
		const s = session.current;
		const following = s?.live && !s.done && s.mode !== "resize" ? s : null;
		if (was) slide(grid, was, following?.id ?? null, isMotionReduced());
		if (following) follow(grid, following);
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
		// Not while over Hidden tiles: it sticks to the top while a tile is dragged, so scrolling
		// there would carry the page, and then Hidden tiles, away from the pointer.
		if (s.overTray) return;
		// Up: within EDGE under the window's top, or under Hidden tiles while it's stuck there; at
		// full speed above that line (beside Hidden tiles). Down: within EDGE of the window's bottom.
		const top = topEdge(frame.current);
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
	const onLost = useEffectEvent(() => stop("lost"));
	const onHidden = useEffectEvent(() => {
		if (document.visibilityState === "hidden") stop("lost");
	});
	// A wheel or keyboard scroll while held: the tile stays under the pointer, and a corner drag
	// counts it as movement (CR425-6, QA425-4).
	const onScroll = useEffectEvent(() => update());
	// A resized window draws other tracks: measured again at the next move.
	const onResize = useEffectEvent(() => {
		if (session.current) session.current.tracks = null;
		update();
	});
	useEffect(() => {
		if (!live) return;
		const onKeyDown = (event: KeyboardEvent) => onKey(event);
		const lost = () => onLost();
		const hidden = () => onHidden();
		const scrolled = () => onScroll();
		const resized = () => onResize();
		// No scroll anchoring while the grid reflows under the pointer: Chromium would move the page
		// by hundreds of pixels to keep a tile above it still (QA425-1).
		const root = document.documentElement;
		root.setAttribute(LIVE_ATTRIBUTE, "");
		window.addEventListener("keydown", onKeyDown, true);
		window.addEventListener("pointercancel", lost, true);
		window.addEventListener("blur", lost);
		document.addEventListener("visibilitychange", hidden);
		window.addEventListener("scroll", scrolled, { passive: true });
		window.addEventListener("resize", resized);
		let handle = requestAnimationFrame(function tick() {
			onFrame();
			handle = requestAnimationFrame(tick);
		});
		return () => {
			window.removeEventListener("keydown", onKeyDown, true);
			window.removeEventListener("pointercancel", lost, true);
			window.removeEventListener("blur", lost);
			document.removeEventListener("visibilitychange", hidden);
			window.removeEventListener("scroll", scrolled);
			window.removeEventListener("resize", resized);
			root.removeAttribute(LIVE_ATTRIBUTE);
			cancelAnimationFrame(handle);
		};
	}, [live]);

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
			const s = session.current;
			if (s) s.done = true;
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
