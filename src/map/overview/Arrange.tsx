// Arranging Your map's tiles (#424; spec #415 "Arrange mode UI", stories 48 to 75): the bento grid
// in the kept layout, "Arrange tiles", and arrange mode: Done, "Back to the usual order", the
// Hidden tiles area above the grid, a ⋯ menu on each tile, and the keyboard (Space picks a tile up
// and puts it down, the arrow keys move it, Escape puts it back). Each change is said in a
// `role="status"` in the page's language. No dragging here: that's #425 and #426, on this state.
//
// The phone layout is used at 1 and 2 columns, the desktop one at 3 and 4, each kept on its own.
// The grid draws tiles in reading order for its measured column count, so the DOM, and Tab, follow
// what's seen after every change; focus is put back on the tile (or its menu) that moved.

import {
	ArrowLeft,
	ArrowRight,
	EyeOff,
	type LucideIcon,
	RotateCcw,
} from "lucide-react";
import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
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
	const { ARRANGE, HIDDEN, MENU, SAID, SIZE_NAMES } = useWords(ARRANGE_WORDS);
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
	const hiddenHeadingId = useId();

	// Another tab's arranging, or its "Clear saved details" (CR424-2): read the kept layout again,
	// so a change here never writes back that tab's other kind as it was when this page opened.
	useEffect(() => {
		const onStorage = (event: StorageEvent) => {
			if (event.key !== null && event.key !== mapLayoutStorageKey) return;
			setLayout(loadMapLayout());
			setPicked(null);
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, []);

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

	const shown = {
		desktop: layout.desktop.order,
		phone: layout.phone.order,
	};
	const places = placesByColumns(shown);
	const kind = cols === null ? null : kindAt(cols);
	// A tile picked up in the other kind (the grid crossed 840px while it was up: a turned tablet,
	// zoom) isn't picked here: its arrows would write that kind's order into this one (CR424-1).
	const held = picked !== null && picked.kind === kind ? picked : null;
	// The grid crossed 840px (a turned tablet, zoom, a resized window): the other kind's layout is
	// shown now, so a tile picked up is put down where its moves left it, and that's said. Escape
	// then has nothing to put back, so it never says it did (QA424-1).
	const onColumns = (next: BentoColumns) => {
		setCols(next);
		if (picked !== null && picked.kind !== kindAt(next)) {
			setPicked(null);
			say(SAID.layoutChanged(titles[picked.id]));
		}
	};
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
		const order = layout[k].order;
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
	const items: BentoItem[] = ids.flatMap((id) => {
		const at = places.get(id);
		if (!at) return [];
		const here = cols === null ? undefined : at[cols];
		const arrange: TileArrange | undefined =
			arranging && cols !== null && here
				? {
						label: where(id, layout[kindAt(cols)].order, cols),
						describedBy: helpId,
						picked: held?.id === id,
						onPress: onTitlePress(id),
						onKeyDown: onTitleKey(id),
						action: tileMenu(id, cols),
						actionAt: kindAt(cols) === "phone" ? "bottom" : "top",
					}
				: undefined;
		return [{ id, at, children: tile(id, { rows: here?.h, arrange }) }];
	});

	const hiddenHere = kind === null ? [] : layout[kind].hidden;

	return (
		<div ref={frame} className="flex flex-col gap-4">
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
							{notKeptAt !== null ? (
								<p
									className="text-small text-content-secondary"
									data-arrange-not-kept=""
								>
									{ARRANGE.notKept}
								</p>
							) : null}
							<section
								aria-labelledby={hiddenHeadingId}
								data-hidden-tiles=""
								className="flex flex-col gap-2 rounded-card border border-dashed border-line-mark p-(--padding-card)"
							>
								<h2
									id={hiddenHeadingId}
									className="text-small font-semibold text-content-primary"
								>
									{HIDDEN.heading}
								</h2>
								{hiddenHere.length === 0 ? (
									<p className="text-small text-content-secondary">
										{HIDDEN.none}
									</p>
								) : (
									<ul className="flex flex-wrap gap-2">
										{hiddenHere.map((id) => {
											const Icon = icons[id];
											return (
												<li
													key={id}
													className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-control border border-line-neutral bg-surface-elevated py-1 ps-3 pe-1"
												>
													<span className="flex min-w-0 items-center gap-2 text-small font-semibold">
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
								)}
							</section>
						</>
					) : null}
				</div>
			) : null}
			{/* Every tile hidden: the empty grid says why, and how to bring them back (PM424-1). */}
			{!arranging && kind !== null && layout[kind].order.length === 0 ? (
				<p className="text-body text-content-secondary" data-all-hidden="">
					{HIDDEN.all}
				</p>
			) : null}
			<BentoGrid aria-label={label} items={items} onColumns={onColumns} />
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
