import type { CSSProperties } from "react";
import { MARK_FILL, type MarkFill } from "./mark-fill";

/** The most cells MonthCells draws: a year. */
export const MONTH_CELLS_MAX = 12;

export interface MonthCellsProps {
	/**
	 * The months to show, in tenths of a month (25 is 2.5 months), as What you own's measures give
	 * them. Each cell is a month: full cells, then one partly filled, then empty ones. Past the last
	 * cell, every cell is full; the text alternative says what the cells can't.
	 */
	tenths: number;
	/** How many cells, 1 to 12. @default 12 */
	cells?: number;
	/** The text alternative: the months in a sentence, and the scale ("2.5 of 12 months"). */
	label: string;
	/** A short note under the last cell, such as "12 months", so the scale shows. Not read out. */
	endLabel?: string;
	/** The filled part's colour. @default "ink" */
	fill?: MarkFill;
	/** Adds to the outer element's styles. */
	className?: string;
}

/** A cell's filled share, 0 to 1, in whole tenths: cell 0 holds tenths 0 to 10. */
export const cellFill = (tenths: number, cell: number): number =>
	Math.min(10, Math.max(0, tenths - cell * 10)) / 10;

/**
 * Months as a row of cells, one a month, partly filled: a buffer of 2.5 months fills two cells and
 * half of the third. Every cell has a 3:1 edge (line-mark), so an empty cell shows as a cell and
 * not as a gap, and the filled part is the 3:1 ink or a chart colour, never the only cue: the row is
 * one image named by `label`.
 *
 * **Use it** in a tile, for a count of months at a glance. **Don't use it** for money, for a target
 * (no cell is marked as "enough"), or as the only place the figure appears.
 *
 * **Default variant:** there's one: 12 cells of 16px height, 4px gaps.
 */
export function MonthCells({
	tenths,
	cells = MONTH_CELLS_MAX,
	label,
	endLabel,
	fill = "ink",
	className,
}: MonthCellsProps) {
	const count = Math.min(MONTH_CELLS_MAX, Math.max(1, Math.round(cells)));
	return (
		<div className={className}>
			<div
				role="img"
				aria-label={label}
				className="grid gap-1"
				style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
			>
				{Array.from({ length: count }, (_, cell) => {
					const share = cellFill(tenths, cell);
					return (
						<div
							// biome-ignore lint/suspicious/noArrayIndexKey: a fixed row of cells, never reordered.
							key={cell}
							data-cell={cell + 1}
							data-fill={share}
							className="relative h-4 overflow-hidden rounded-sm border border-line-mark"
						>
							{share > 0 ? (
								<div
									className={`absolute inset-y-0 start-0 ${MARK_FILL[fill]}`}
									style={{ width: `${share * 100}%` } as CSSProperties}
								/>
							) : null}
						</div>
					);
				})}
			</div>
			{endLabel ? (
				<p
					aria-hidden="true"
					className="mt-1 text-end text-caption text-content-secondary wrap-break-word"
				>
					{endLabel}
				</p>
			) : null}
		</div>
	);
}
