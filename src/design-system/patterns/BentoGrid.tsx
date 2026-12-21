import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";

/** The column counts a bento grid has: 1, 2, 3 or 4, by the width of its container. */
export type BentoColumns = 1 | 2 | 3 | 4;

export const BENTO_COLUMNS: readonly BentoColumns[] = [1, 2, 3, 4];

/** Where one tile sits: its first row and column, from 0, and how many it spans. */
export interface BentoPlace {
	row: number;
	col: number;
	w: number;
	h: number;
}

export interface BentoItem {
	/** A key for the tile, also on its cell as `data-tile`. */
	id: string;
	/**
	 * Where it sits at each column count. The caller's layout engine works these out. A count left
	 * out means the tile isn't drawn at that count (hidden in that layout).
	 */
	at: Partial<Record<BentoColumns, BentoPlace>>;
	/** The tile, usually a `Tile`. It fills its cell. */
	children: ReactNode;
}

export interface BentoGridProps {
	/** The tiles. Drawn in reading order at each column count: by row, then column. */
	items: readonly BentoItem[];
	/**
	 * Called with the column count the grid has, once it's measured and whenever it changes: for a
	 * page that arranges tiles (moving one needs the count). Placement never waits for it.
	 */
	onColumns?: (cols: BentoColumns) => void;
	/** Names the list for screen readers, when the heading above doesn't. */
	"aria-label"?: string;
	/** Adds to the grid's styles. */
	className?: string;
	/**
	 * A mark drawn under the tiles at one place, at the column count measured now: where a dragged
	 * tile will land. Hidden from screen readers (what's said comes from the page), and drawn only
	 * once the grid is measured.
	 */
	spot?: { at: BentoPlace; children: ReactNode };
	/**
	 * `given` keeps `items` in the DOM in the order given, not reading order: for a drag in
	 * progress, so tiles aren't moved in the DOM (which restarts their CSS animations) at each step.
	 * Placement still follows `at`. @default "reading"
	 */
	order?: "reading" | "given";
}

/** A cell: placed and shown by the custom properties `cellStyle` sets, for the count in use. */
const CELL =
	"flex min-w-0 [display:var(--bento-display-1,flex)] @bento-2/bento:[display:var(--bento-display-2,flex)] @bento-3/bento:[display:var(--bento-display-3,flex)] @bento-4/bento:[display:var(--bento-display-4,flex)] [grid-column:var(--bento-col-1)] [grid-row:var(--bento-row-1)] @bento-2/bento:[grid-column:var(--bento-col-2)] @bento-2/bento:[grid-row:var(--bento-row-2)] @bento-3/bento:[grid-column:var(--bento-col-3)] @bento-3/bento:[grid-row:var(--bento-row-3)] @bento-4/bento:[grid-column:var(--bento-col-4)] @bento-4/bento:[grid-row:var(--bento-row-4)] *:flex-1";

/** CSS `grid-column` / `grid-row` for a place: "2 / span 2". */
const span = (start: number, size: number) => `${start + 1} / span ${size}`;

/**
 * A tile's placement at each column count, as custom properties: the grid picks the one for its
 * width with a container query, so the tiles never wait for a measurement or a script. A count
 * with no place sets `--bento-display-N: none`. Set with the style prop, which the CSP allows
 * (style-src 'self'; no `<style>` elements, `cssText` or `insertRule`).
 */
function cellStyle(at: BentoItem["at"]): CSSProperties {
	const style: Record<string, string> = {};
	for (const cols of BENTO_COLUMNS) {
		const place = at[cols];
		if (!place) {
			style[`--bento-display-${cols}`] = "none";
			continue;
		}
		const { row, col, w, h } = place;
		style[`--bento-col-${cols}`] = span(col, w);
		style[`--bento-row-${cols}`] = span(row, h);
	}
	return style as CSSProperties;
}

/** The grid's column count, from its computed tracks: what the container queries chose. */
function columnsOf(list: HTMLElement): BentoColumns {
	const tracks = getComputedStyle(list)
		.gridTemplateColumns.split(" ")
		.filter((track) => track !== "" && track !== "none").length;
	return Math.min(Math.max(tracks, 1), 4) as BentoColumns;
}

/**
 * The items in reading order at `cols` columns: by row, then column, as they're seen. Items that
 * start on the same cell keep their given order; items not drawn at `cols` go last.
 */
export function bentoReadingOrder(
	items: readonly BentoItem[],
	cols: BentoColumns,
): BentoItem[] {
	const key = (item: BentoItem) => {
		const place = item.at[cols];
		return place
			? [place.row, place.col]
			: [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
	};
	return items
		.map((item, index) => ({ item, index, at: key(item) }))
		.sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1] || a.index - b.index)
		.map(({ item }) => item);
}

/**
 * Tiles placed on a grid of 1, 2, 3 or 4 columns, by the width of its own container: 1 below
 * 18rem, 2 from 18rem, 3 from 49.5rem and 4 from 68rem (`--container-bento-*`: on Your map's
 * page, an 840px and a 1160px screen). Display only:
 * it draws the places it's given, and knows nothing about what the tiles are. The layout engine
 * that works out the places (and moving, resizing and hiding) stays with the page.
 *
 * **Use it** for an overview of measures, with a `Tile` in each cell. **Don't use it** for a form
 * or a list a person reads in order.
 *
 * **Default variant:** there's one. Rows are at least 9.5rem and grow with their tiles, so
 * nothing is cut off at 200% text.
 *
 * **Good:**
 * ```tsx
 * <BentoGrid items={[{ id: "takehome", at: placesOf("takehome"), children: <Tile … /> }]} />
 * ```
 *
 * **Hidden tiles:** leave a column count out of an item's `at` and it isn't drawn at that count
 * (a tile hidden in the phone layout only, say).
 *
 * **Print:** the tiles in the order they're seen on screen (the DOM's, measured), one a cell in two
 * columns (one when the page is narrower than 36rem, as at 200% text), so the order has no gaps;
 * none split across pages. CSS only (styles.css, "Print"). The count isn't measured again while
 * printing: the screen's order is what prints.
 *
 * **Accessibility:** a list, one item a tile. Where tiles float up into gaps, what's seen first
 * isn't always first in `items`, so the grid draws them in the order they're seen at its column
 * count, by row and then column, and focus and screen readers follow the page (WCAG 1.3.2, 2.4.3).
 * The count is read from the grid's own tracks as it resizes (a ResizeObserver); until then, and
 * with no script, `items` order is used, so keep it the order at 1 and 2 columns.
 */
export function BentoGrid({
	items,
	"aria-label": label,
	className,
	onColumns,
	spot,
	order = "reading",
}: BentoGridProps) {
	const listRef = useRef<HTMLUListElement>(null);
	const [cols, setCols] = useState<BentoColumns | null>(null);
	useEffect(() => {
		const list = listRef.current;
		if (!list || typeof ResizeObserver === "undefined") return;
		// Not while printing: the printed grid has its own columns (styles.css, "Print"), and taking
		// them for the screen's would print another kind's order (#427).
		const printing = window.matchMedia?.("print");
		const observer = new ResizeObserver(() => {
			if (!printing?.matches) setCols(columnsOf(list));
		});
		observer.observe(list);
		return () => observer.disconnect();
	}, []);
	useEffect(() => {
		if (cols !== null) onColumns?.(cols);
	}, [cols, onColumns]);
	// Once measured, only the items with a place at this count are drawn (the rest are hidden).
	const ordered =
		cols === null
			? items
			: (order === "given" ? items : bentoReadingOrder(items, cols)).filter(
					(item) => item.at[cols],
				);
	return (
		<div
			className={["@container/bento w-full", className]
				.filter(Boolean)
				.join(" ")}
		>
			<ul
				ref={listRef}
				aria-label={label}
				data-bento=""
				data-columns={cols ?? undefined}
				className="grid auto-rows-[minmax(9.5rem,auto)] grid-cols-1 gap-3 @bento-2/bento:grid-cols-2 @bento-3/bento:grid-cols-3 @bento-4/bento:grid-cols-4"
			>
				{spot && cols !== null ? (
					// First, so the tiles are drawn over it. Not a tile: no data-tile, hidden from screen
					// readers. Placed for the measured count only: at any other it isn't drawn, so it never
					// adds a track of its own while the grid changes count (that would hold the count).
					<li
						aria-hidden="true"
						data-drop-spot=""
						style={cellStyle({ [cols]: spot.at })}
						className={CELL}
					>
						{spot.children}
					</li>
				) : null}
				{ordered.map(({ id, at, children }) => (
					<li key={id} data-tile={id} style={cellStyle(at)} className={CELL}>
						{children}
					</li>
				))}
			</ul>
		</div>
	);
}
