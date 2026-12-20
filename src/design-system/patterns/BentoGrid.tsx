import type { CSSProperties, ReactNode } from "react";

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
	/** Where it sits at each column count. The caller's layout engine works these out. */
	at: Record<BentoColumns, BentoPlace>;
	/** The tile, usually a `Tile`. It fills its cell. */
	children: ReactNode;
}

export interface BentoGridProps {
	/** The tiles, in reading order. */
	items: readonly BentoItem[];
	/** Names the list for screen readers, when the heading above doesn't. */
	"aria-label"?: string;
	/** Adds to the grid's styles. */
	className?: string;
}

/** CSS `grid-column` / `grid-row` for a place: "2 / span 2". */
const span = (start: number, size: number) => `${start + 1} / span ${size}`;

/**
 * A tile's placement at each column count, as custom properties: the grid picks the one for its
 * width with a container query, so the tiles never wait for a measurement or a script. Set with
 * the style prop, which the CSP allows (style-src 'self'; no `<style>` elements).
 */
function cellStyle(at: Record<BentoColumns, BentoPlace>): CSSProperties {
	const style: Record<string, string> = {};
	for (const cols of BENTO_COLUMNS) {
		const { row, col, w, h } = at[cols];
		style[`--bento-col-${cols}`] = span(col, w);
		style[`--bento-row-${cols}`] = span(row, h);
	}
	return style as CSSProperties;
}

/**
 * Tiles placed on a grid of 1, 2, 3 or 4 columns, by the width of its own container: 1 below
 * 18rem, 2 from 18rem, 3 from 52.5rem and 4 from 72.5rem (`--container-bento-*`). Display only:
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
 * **Accessibility:** a list, one item a tile, in reading order. Keep the order of `items` the
 * order the tiles are seen in, so focus follows the page.
 */
export function BentoGrid({
	items,
	"aria-label": label,
	className,
}: BentoGridProps) {
	return (
		<div
			className={["@container/bento w-full", className]
				.filter(Boolean)
				.join(" ")}
		>
			<ul
				aria-label={label}
				className="grid auto-rows-[minmax(9.5rem,auto)] grid-cols-1 gap-3 @bento-2/bento:grid-cols-2 @bento-3/bento:grid-cols-3 @bento-4/bento:grid-cols-4"
			>
				{items.map(({ id, at, children }) => (
					<li
						key={id}
						data-tile={id}
						style={cellStyle(at)}
						className="flex min-w-0 [grid-column:var(--bento-col-1)] [grid-row:var(--bento-row-1)] @bento-2/bento:[grid-column:var(--bento-col-2)] @bento-2/bento:[grid-row:var(--bento-row-2)] @bento-3/bento:[grid-column:var(--bento-col-3)] @bento-3/bento:[grid-row:var(--bento-row-3)] @bento-4/bento:[grid-column:var(--bento-col-4)] @bento-4/bento:[grid-row:var(--bento-row-4)] *:flex-1"
					>
						{children}
					</li>
				))}
			</ul>
		</div>
	);
}
