// Arranging Your map's tiles (#424; spec #415 "Arrange mode UI", stories 48 to 75): the bento grid
// in the kept layout, "Arrange tiles", and arrange mode: Done, "Back to the usual order", the
// Hidden tiles area above the grid, a ⋯ menu on each tile, and the keyboard (Space picks a tile up
// and puts it down, the arrow keys move it, Escape puts it back). Each change is said in a
// `role="status"` in the page's language. On wider grids a mouse can drag tiles too (#425,
// ./useTileDrag.ts), and at every width a finger can press and hold a tile to drag it (#426): the
// same changes, on the same state.
//
// The phone layout is used at 1 and 2 columns, the desktop one at 3 and 4, each kept on its own.
// The grid draws tiles in reading order for its measured column count, so the DOM, and Tab, follow
// what's seen after every change; focus is put back on the tile (or its menu) that moved.

import {
	ArrowLeft,
	ArrowRight,
	EyeOff,
	GripVertical,
	type LucideIcon,
	MoveDiagonal2,
	RotateCcw,
} from "lucide-react";
import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useEffectEvent,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import {
	type BentoColumns,
	BentoGrid,
	type BentoItem,
	Button,
	Menu,
	MenuItem,
	MenuSection,
	MenuSeparator,
	type TileArrange,
	VisuallyHidden,
} from "#/design-system";
import { useMediaQuery } from "#/design-system/lib/useMediaQuery";
import { useWords } from "#/site/page-language";
import { ARRANGE_WORDS } from "./arrange-words";
import {
	type Arrangement,
	type Direction,
	hide,
	type Item,
	kindAt,
	type Layout,
	type LayoutKind,
	neighbour,
	type Placed,
	place,
	placesByColumns,
	reset,
	resize,
	type Size,
	show,
	sizeAt,
	sizesFor,
	TILE_IDS,
	type TileId,
} from "./layout";
import {
	loadMapLayout,
	mapLayoutStorageKey,
	saveMapLayout,
} from "./saved-layout";
import { useTileDrag } from "./useTileDrag";

/** What a tile needs from the arranging around it. */
export interface TileFrame {
	/** Rows it spans where it's drawn now, for one-row detail rules. */
	rows?: number;
	/** Set while arranging. */
	arrange?: TileArrange;
}

export interface ArrangedTilesProps {
	/** The grid's name ("Overview"). */
	label: string;
	/** Each tile's title, for the menu, the Hidden tiles area and what's said. */
	titles: Record<TileId, string>;
	/** Each tile's icon, for the Hidden tiles area. */
	icons: Record<TileId, LucideIcon>;
	/** Draws a tile, with what arranging adds to it. */
	tile: (id: TileId, frame: TileFrame) => ReactNode;
}

const ARROWS: Record<string, Direction> = {
	ArrowUp: "up",
	ArrowDown: "down",
	ArrowLeft: "left",
	ArrowRight: "right",
};

/** A shown size's key: "1x1", "2x1", "2x2", "1x2", or "full" for 3 or more wide. */
const sizeKey = ({ w, h }: Size) => (w >= 3 ? "full" : `${w}x${h}`);

/** A size's small shape in the menu: a box of its proportions. Classes only (CSP). */
const SHAPE: Record<string, string> = {
	"1x1": "h-3 w-3",
	"2x1": "h-3 w-6",
	"2x2": "h-6 w-6",
	"1x2": "h-6 w-3",
	full: "h-3 w-7",
};

/** Where focus goes once a change is drawn. */
type FocusAfter = { id: TileId; on: "title" | "menu" | "addBack" };

/** A tile picked up with the keyboard: its kind's order before, for Escape. */
type Picked = { id: TileId; kind: LayoutKind; before: readonly Item[] };

/**
 * The overview's grid in the kept layout, with "Arrange tiles" over it. Arranging changes only
 * the layout of the column count shown (phone or desktop), and keeps it on this device.
 */
export function ArrangedTiles({
	label,
	titles,
	icons,
	tile,
}: ArrangedTilesProps) {
	const { ARRANGE, DRAG, HIDDEN, MENU, SAID, SIZE_NAMES } =
		useWords(ARRANGE_WORDS);
	const [layout, setLayout] = useState<Layout>(loadMapLayout);
	const [cols, setCols] = useState<BentoColumns | null>(null);
	const [arranging, setArranging] = useState(false);
	const [picked, setPicked] = useState<Picked | null>(null);
	// What the status says, and a count of each time something is said: the text is drawn in a
	// node keyed on the count, so the same words said again (an arrow at an edge, twice) are put in
	// anew and announced again (CR424-4).
	const [said, setSaid] = useState({ text: "", n: 0 });
	const say = (text: string) => setSaid((last) => ({ text, n: last.n + 1 }));
	// The said count at which a change first couldn't be kept (storage full or blocked, or a newer
	// build's record), so that time's announcement says so; null while changes are kept (CR424-7).
	const [notKeptAt, setNotKeptAt] = useState<number | null>(null);
	const frame = useRef<HTMLDivElement>(null);
	// State, not a ref: it's set in handlers that the render builds (the menu's), and the effect
	// runs on each new one.
	const [focusAfter, setFocusAfter] = useState<FocusAfter | null>(null);
	const helpId = useId();
	// A touch screen, even beside a mouse: its help line shows (#426).
	const touchScreen = useMediaQuery("(any-pointer: coarse)");
	// A touch screen with no mouse or trackpad beside it (a tablet on its own): the mouse's help
	// line isn't for it, and three help lines would push Hidden tiles down the screen (QA426-7).
	const fineToo = useMediaQuery("(any-pointer: fine)");
	const mouseHelp = !touchScreen || fineToo;
	const hiddenHeadingId = useId();

	// After a change is drawn: focus back on what was used, in its new place (story 70). From the
	// menu, once its list has closed: React Aria puts focus back on the menu button as it goes,
	// which for Hide is gone, so focus would fall to the page; for a few frames after, focus that
	// fell to the page is put back.
	useLayoutEffect(() => {
		const after = focusAfter;
		const root = frame.current;
		if (!after || !root) return;
		const selector =
			after.on === "title"
				? `[data-tile="${after.id}"] [data-tile-title]`
				: after.on === "menu"
					? `[data-tile-menu="${after.id}"]`
					: `[data-add-back="${after.id}"]`;
		let frames = 0;
		let kept = 0;
		let handle = 0;
		const focus = () => {
			if (document.querySelector('[role="menu"]') && frames++ < 60) {
				handle = requestAnimationFrame(focus);
				return;
			}
			const target = root.querySelector<HTMLElement>(selector);
			const active = document.activeElement;
			if (
				target &&
				active !== target &&
				(kept === 0 || active === null || active === document.body)
			)
				target.focus();
			if (kept++ < 5) handle = requestAnimationFrame(focus);
		};
		focus();
		return () => cancelAnimationFrame(handle);
	}, [focusAfter]);

	const kind = cols === null ? null : kindAt(cols);
	// A tile picked up in the other kind (the grid crossed 840px while it was up: a turned tablet,
	// zoom) isn't picked here: its arrows would write that kind's order into this one (CR424-1).
	const held = picked !== null && picked.kind === kind ? picked : null;
	const sizeName = (size: Size) =>
		SIZE_NAMES[sizeKey(size) as keyof typeof SIZE_NAMES];

	/** "Net worth, row 2 column 3, size small." for a tile in an order at the count shown. */
	const where = (id: TileId, order: readonly Item[], at: BentoColumns) => {
		const p = place(order, at).find((t) => t.id === id) as Placed;
		return SAID.where(
			titles[id],
			p.row + 1,
			p.col + 1,
			sizeName(p).toLowerCase(),
		);
	};

	const commit = (k: LayoutKind, arranged: Arrangement) => {
		const next = { ...layout, [k]: arranged };
		setLayout(next);
		// Every caller says what changed next, once: that's said count + 1.
		if (saveMapLayout(next)) setNotKeptAt(null);
		else if (notKeptAt === null) setNotKeptAt(said.n + 1);
	};

	const dragging = useTileDrag({
		enabled: arranging && kind !== null,
		mouse: kind === "desktop",
		cols,
		layout,
		frame,
		titles,
		words: SAID,
		say,
		where,
		commit,
		focus: setFocusAfter,
		// A tile picked up with the keyboard is put down by a drag of another, and that's said
		// first, as picking up another with the keyboard says it (QA425-7).
		onStart: (id) => {
			setPicked(null);
			return held !== null && held.id !== id
				? SAID.dropped(titles[held.id])
				: "";
		},
	});
	const drag = dragging.drag;
	const onOtherTab = useEffectEvent((next: Layout) =>
		dragging.stop("storage", next),
	);

	// Mid-drag, the grid shows where the tiles would be if it were let go now.
	const shownIn = (k: LayoutKind) =>
		drag !== null && drag.kind === k ? drag.preview : layout[k];
	const shown = {
		desktop: shownIn("desktop").order,
		phone: shownIn("phone").order,
	};
	const places = placesByColumns(shown);

	// The grid crossed 840px (a turned tablet, zoom, a resized window): the other kind's layout is
	// shown now, so a tile picked up is put down where its moves left it, and that's said. Escape
	// then has nothing to put back, so it never says it did (QA424-1). A drag is stopped, with
	// nothing changed (#425).
	const onColumns = (next: BentoColumns) => {
		setCols(next);
		if (drag !== null && drag.kind !== kindAt(next)) dragging.stop("kind");
		if (picked !== null && picked.kind !== kindAt(next)) {
			setPicked(null);
			say(SAID.layoutChanged(titles[picked.id]));
		}
	};

	// Another tab's arranging, or its "Clear saved details" (CR424-2): read the kept layout again,
	// so a change here never writes back that tab's other kind as it was when this page opened.
	useEffect(() => {
		const onStorage = (event: StorageEvent) => {
			if (event.key !== null && event.key !== mapLayoutStorageKey) return;
			const next = loadMapLayout();
			setLayout(next);
			setPicked(null);
			onOtherTab(next);
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, []);

	const move = (
		id: TileId,
		next: readonly Item[],
		at: BentoColumns,
		focusOn: FocusAfter["on"],
	) => {
		const k = kindAt(at);
		if (next !== layout[k].order) commit(k, { ...layout[k], order: next });
		setFocusAfter({ id, on: focusOn });
		say(where(id, next, at));
	};

	const onTitleKey = (id: TileId) => (event: KeyboardEvent) => {
		if (cols === null || held?.id !== id) return;
		const dir = ARROWS[event.key];
		if (dir) {
			event.preventDefault();
			const order = layout[held.kind].order;
			const next = neighbour(order, id, dir, cols);
			// At an edge: said, so a key that does nothing isn't silent (CR424-4).
			if (next === order) say(SAID.edge[dir](titles[id]));
			else move(id, next, cols, "title");
			return;
		}
		if (event.key === "Escape") {
			event.preventDefault();
			event.stopPropagation();
			commit(held.kind, { ...layout[held.kind], order: held.before });
			setPicked(null);
			setFocusAfter({ id, on: "title" });
			say(SAID.cancelled(titles[id]));
		}
	};

	const onTitlePress = (id: TileId) => () => {
		if (cols === null || kind === null) return;
		if (held?.id === id) {
			setPicked(null);
			say(`${SAID.dropped(titles[id])} ${where(id, layout[kind].order, cols)}`);
			return;
		}
		setPicked({ id, kind, before: layout[kind].order });
		// Picking up another tile puts the first one down where it is: said first (CR424-8).
		say(
			held === null
				? SAID.picked(titles[id])
				: `${SAID.dropped(titles[held.id])} ${SAID.picked(titles[id])}`,
		);
	};

	const tileMenu = (id: TileId, at: BentoColumns) => {
		const k = kindAt(at);
		const order = shownIn(k).order;
		const earlier = neighbour(order, id, "left", at);
		const later = neighbour(order, id, "right", at);
		const current = sizeAt(order.find((i) => i.id === id) as Item, at);
		const sizes = sizesFor(id, at);
		return (
			<Menu
				label={MENU.options(titles[id])}
				placement={k === "phone" ? "top end" : "bottom end"}
				data={{ "data-tile-menu": id }}
			>
				<MenuSection>
					<MenuItem
						id="earlier"
						icon={<ArrowLeft />}
						isDisabled={earlier === order}
						onAction={() => {
							setPicked(null);
							move(id, earlier, at, "menu");
						}}
					>
						{MENU.earlier}
					</MenuItem>
					<MenuItem
						id="later"
						icon={<ArrowRight />}
						isDisabled={later === order}
						onAction={() => {
							setPicked(null);
							move(id, later, at, "menu");
						}}
					>
						{MENU.later}
					</MenuItem>
				</MenuSection>
				{sizes.length > 1 ? (
					<>
						<MenuSeparator />
						<MenuSection
							title={MENU.size}
							selectedKey={sizeKey(current)}
							onSelect={(key) => {
								const size = sizes.find((s) => sizeKey(s) === key);
								if (!size) return;
								setPicked(null);
								move(id, resize(order, id, size, at), at, "menu");
							}}
						>
							{sizes.map((size) => (
								<MenuItem
									key={sizeKey(size)}
									id={sizeKey(size)}
									data={{ "data-size": sizeKey(size) }}
									icon={
										<span
											className={`block rounded-[2px] border-2 border-current ${SHAPE[sizeKey(size)]}`}
										/>
									}
								>
									{sizeName(size)}
								</MenuItem>
							))}
						</MenuSection>
					</>
				) : null}
				<MenuSeparator />
				<MenuSection>
					<MenuItem
						id="hide"
						icon={<EyeOff />}
						onAction={() => {
							setPicked(null);
							commit(k, hide(layout[k], id));
							setFocusAfter({ id, on: "addBack" });
							say(SAID.hidden(titles[id]));
						}}
					>
						{MENU.hide}
					</MenuItem>
				</MenuSection>
			</Menu>
		);
	};

	// The items in the phone layout's order (the 1- and 2-column reading order before the grid's
	// measured), each with its place at every count where it's shown.
	const ids = [
		...layout.phone.order.map((i) => i.id),
		...TILE_IDS.filter((id) => !layout.phone.order.some((i) => i.id === id)),
	];
	// Mid-drag, the tiles keep their places in the DOM as they were when it started (their order as
	// seen then), so nothing is taken out and put back at each step; once let go, the DOM follows
	// what's seen again.
	const startSeen =
		drag !== null && cols !== null
			? place(layout[drag.kind].order, cols)
					.sort((a, b) => a.row - b.row || a.col - b.col)
					.map((p) => p.id)
			: null;
	const byStart = (id: TileId) => {
		const at = startSeen?.indexOf(id) ?? -1;
		return at < 0 ? TILE_IDS.length : at;
	};
	const drawn =
		startSeen === null ? ids : [...ids].sort((a, b) => byStart(a) - byStart(b));
	const items: BentoItem[] = drawn.flatMap((id) => {
		const at = places.get(id);
		if (!at) return [];
		const here = cols === null ? undefined : at[cols];
		const wide = cols !== null && kindAt(cols) === "desktop";
		const arrange: TileArrange | undefined =
			arranging && cols !== null && here
				? {
						label: where(id, shownIn(kindAt(cols)).order, cols),
						describedBy: helpId,
						picked: held?.id === id,
						onPress: onTitlePress(id),
						onKeyDown: onTitleKey(id),
						action: tileMenu(id, cols),
						actionAt: wide ? "top" : "bottom",
						// A mouse drags on wider grids; a finger presses and holds at any width (#426).
						draggable: wide,
						dragging: drag !== null && drag.id === id && drag.mode !== "resize",
						// Pointer only: the ⋯ menu's Size does the same (WCAG 2.5.7).
						corner:
							wide && sizesFor(id, cols).length > 1 ? (
								<span
									aria-hidden="true"
									data-resize-handle={id}
									className="grid size-11 cursor-nwse-resize place-items-end rounded-card p-1.5 text-content-secondary hover:text-interactive-primary"
								>
									<MoveDiagonal2 size={16} strokeWidth={1.75} />
								</span>
							) : undefined,
					}
				: undefined;
		return [{ id, at, children: tile(id, { rows: here?.h, arrange }) }];
	});

	// Hidden tiles sticks to the top while a tile is dragged. (Your map's header never sticks: only
	// Salary's does, so nothing covers it or is covered: CR425-10.)
	// On phones, only while a tile is dragged: a hidden tile is dragged out from there, down onto
	// the grid, and stuck it would cover the grid it's going to (#426).
	const stuck =
		drag !== null &&
		(drag.mode === "tile" || (drag.mode === "chip" && drag.kind === "desktop"));
	// A tile dragged on a phone: Hidden tiles lists no chips (none can be used until it's let go),
	// so stuck to the top it covers as little of the small screen as it can (at 320px and 200% text,
	// one chip made it over half the screen). The page scrolls by as much, so the grid stays put.
	const compact =
		drag !== null && drag.mode === "tile" && drag.kind === "phone";

	// Nothing is kept mid-drag, so Hidden tiles lists what it did when the drag began.
	const hiddenHere = kind === null ? [] : layout[kind].hidden;
	// A tile dragged over Hidden tiles shows there as it would be once let go: on the line that
	// says "Let go here…", in its place, so Hidden tiles doesn't grow and push the grid down under the
	// pointer (QA425-6).
	const ghost =
		drag !== null && drag.mode === "tile" && drag.overTray ? drag.id : null;
	const spotAt =
		drag !== null && drag.mode !== "resize" && !drag.overTray && cols !== null
			? place(drag.preview.order, cols).find((p) => p.id === drag.id)
			: undefined;

	return (
		<div
			ref={frame}
			className="flex flex-col gap-4"
			onPointerDown={dragging.frameProps.onPointerDown}
			onClickCapture={dragging.frameProps.onClickCapture}
		>
			{cols !== null ? (
				<div className="flex flex-col gap-3 print:hidden">
					<div className="flex flex-wrap items-center gap-3">
						<Button
							variant={arranging ? "primary" : "secondary"}
							data-arrange-toggle=""
							onPress={() => {
								setArranging(!arranging);
								setPicked(null);
								setSaid({ text: "", n: said.n + 1 });
							}}
						>
							{arranging ? ARRANGE.done : ARRANGE.start}
						</Button>
						{arranging ? (
							<Button
								variant="secondary"
								// Wraps in place of running off a 320px screen at 200% text (Malay's
								// one long word "Kembalikan" with the icon is wider than the screen).
								className="h-auto min-h-12 max-w-full py-2"
								onPress={() => {
									if (kind === null) return;
									setPicked(null);
									// From the keyboard while the mouse holds a tile: the drag
									// stops first, so letting go doesn't write over this (CR425-11).
									dragging.stop("off");
									commit(kind, reset(kind));
									say(SAID.reset);
								}}
							>
								<RotateCcw aria-hidden="true" />
								{ARRANGE.reset}
							</Button>
						) : null}
					</div>
					{arranging ? (
						<>
							<p id={helpId} className="text-small text-content-secondary">
								{ARRANGE.help}
							</p>
							{kind === "desktop" && mouseHelp ? (
								<p
									className="text-small text-content-secondary"
									data-drag-help=""
								>
									{ARRANGE.dragHelp}
								</p>
							) : null}
							{touchScreen ? (
								<p
									className="text-small text-content-secondary"
									data-hold-help=""
								>
									{ARRANGE.holdHelp}
								</p>
							) : null}
							{notKeptAt !== null ? (
								<p
									className="text-small text-content-secondary"
									data-arrange-not-kept=""
								>
									{ARRANGE.notKept}
								</p>
							) : null}
						</>
					) : null}
				</div>
			) : null}
			{arranging && cols !== null ? (
				<section
					aria-labelledby={hiddenHeadingId}
					data-hidden-tiles=""
					data-drop-over={drag?.overTray ? "" : undefined}
					// While a tile is dragged it stays in view over the grid, to drop a tile on (#425).
					className={`flex flex-col gap-2 rounded-card border-dashed p-(--padding-card) print:hidden ${
						drag?.overTray
							? "border-2 border-interactive-primary bg-surface-elevated"
							: "border border-line-mark bg-surface-screen"
					} ${stuck ? "sticky top-2 z-20 shadow-overlay" : ""}`}
				>
					<h2
						id={hiddenHeadingId}
						className="text-small font-semibold text-content-primary"
					>
						{HIDDEN.heading}
					</h2>
					{drag !== null && drag.mode === "tile" ? (
						<p
							// On a phone, one line at most, cut short if it must: stuck to the top at 320px
							// and 200% text, Malay's two lines made Hidden tiles 44% of the window
							// (QA426-2). The whole line is still read, and what letting go here does is
							// said as the tile comes over it.
							className={`text-small text-content-secondary ${compact ? "truncate" : ""}`}
							data-drop-to-hide=""
						>
							{ghost !== null ? (
								// Where the dragged tile goes if it's let go here: said already, so not read.
								// Inline, so its edge doesn't make the line taller.
								<span
									aria-hidden="true"
									data-hidden-ghost={ghost}
									className="rounded-control border-2 border-dashed border-interactive-primary bg-surface-elevated px-2 font-semibold text-content-primary box-decoration-clone"
								>
									{titles[ghost]}
								</span>
							) : (
								DRAG.dropToHide
							)}
						</p>
					) : hiddenHere.length === 0 ? (
						<p className="text-small text-content-secondary">{HIDDEN.none}</p>
					) : null}
					{hiddenHere.length > 0 && !compact ? (
						<ul className="flex flex-wrap gap-2">
							{hiddenHere.map((id) => {
								const Icon = icons[id];
								// A mouse drags it out on wider grids (#425); a finger holds it at any width (#426).
								const mouseChip = kind === "desktop";
								return (
									<li
										key={id}
										className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-control border border-line-neutral bg-surface-elevated py-1 ps-3 pe-1"
									>
										<span
											// Dragged out onto the grid, it's brought back there.
											data-hidden-chip={id}
											className={`flex min-h-11 min-w-0 items-center gap-2 text-small font-semibold select-none [-webkit-touch-callout:none] ${
												mouseChip ? "cursor-grab" : ""
											} ${
												drag?.mode === "chip" && drag.id === id
													? "rounded-control outline-2 outline-offset-2 outline-interactive-primary outline-dashed"
													: ""
											}`}
										>
											{mouseChip || touchScreen ? (
												<GripVertical
													aria-hidden="true"
													size={16}
													className="-ms-1 shrink-0 text-content-secondary"
												/>
											) : null}
											<Icon
												aria-hidden="true"
												size={18}
												strokeWidth={1.5}
												className="shrink-0 text-content-secondary"
											/>
											<span className="min-w-0 wrap-break-word">
												{titles[id]}
											</span>
										</span>
										<Button
											variant="tertiary"
											data-add-back={id}
											onPress={() => {
												if (kind === null || cols === null) return;
												const next = show(layout[kind], id, kind);
												commit(kind, next);
												setFocusAfter({ id, on: "title" });
												// Added at the end of the order, but drawn where
												// it first fits, which can be a gap higher up: the
												// place follows (QA424-6).
												say(
													`${SAID.shown(titles[id])} ${where(id, next.order, cols)}`,
												);
											}}
										>
											{HIDDEN.addBack}
											<VisuallyHidden> {titles[id]}</VisuallyHidden>
										</Button>
									</li>
								);
							})}
						</ul>
					) : null}
				</section>
			) : null}
			{/* Every tile hidden: the empty grid says why, and how to bring them back (PM424-1). */}
			{!arranging && kind !== null && layout[kind].order.length === 0 ? (
				<p className="text-body text-content-secondary" data-all-hidden="">
					{HIDDEN.all}
				</p>
			) : null}
			<BentoGrid
				aria-label={label}
				items={items}
				order={startSeen === null ? "reading" : "given"}
				onColumns={onColumns}
				spot={
					spotAt
						? {
								at: spotAt,
								children: (
									<div className="grid place-items-center rounded-card border-2 border-dashed border-interactive-primary bg-surface-accent p-(--padding-card) text-center text-small font-semibold text-interactive-primary">
										{DRAG.spot}
									</div>
								),
							}
						: undefined
				}
			/>
			{/* Only while arranging, so the page has one status region otherwise (the unsaved band's).
			    It's there, empty, from Arrange tiles on, so each change after it is announced. */}
			{arranging ? (
				// biome-ignore lint/a11y/useSemanticElements: an <output> isn't announced reliably as a live region; role="status" is (as ResultFigure's).
				<div role="status" className="sr-only" data-arrange-status="">
					<span key={said.n}>
						{said.n === notKeptAt
							? `${said.text} ${ARRANGE.notKept}`
							: said.text}
					</span>
				</div>
			) : null}
		</div>
	);
}
