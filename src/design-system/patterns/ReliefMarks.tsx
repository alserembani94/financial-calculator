import { MARK_FILL } from "./mark-fill";

export interface ReliefMarksProps {
	/** How many marks: one for each thing counted, such as each relief type added. Zero or more. */
	total: number;
	/**
	 * How many of them are filled, from the start: such as the relief types at their limit. The
	 * rest are hollow. Kept within 0 and `total`.
	 */
	filled: number;
	/** The text alternative: the count in a sentence, such as "3 of 4 … still have room". */
	label: string;
	/** Adds to the outer element's styles. */
	className?: string;
}

/**
 * A count as a row of dots (spec #415, "Small pictures"): one dot for each thing counted, the
 * filled ones first, then the hollow ones. Filled is the 3:1 ink and hollow a 3:1 ring (line-mark),
 * so the two differ in shape, not only in colour, and an empty dot still shows. The row is one
 * image named by `label`; it wraps onto more lines rather than running out of a narrow tile.
 *
 * **Use it** in a tile, for a small count at a glance (Tax relief's relief types with room). **Don't
 * use it** for money or shares of an amount (use `KindBars` or `SplitBar`), for a target (no dot
 * says "enough"), or as the only place the count appears.
 *
 * **Default variant:** there's one: 12px dots, 6px apart.
 */
export function ReliefMarks({
	total,
	filled,
	label,
	className,
}: ReliefMarksProps) {
	const count = Math.max(0, Math.floor(total));
	const full = Math.min(count, Math.max(0, Math.floor(filled)));
	return (
		<div
			role="img"
			aria-label={label}
			className={`flex flex-wrap gap-1.5 ${className ?? ""}`}
		>
			{Array.from({ length: count }, (_, mark) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: a fixed row of marks, never reordered.
					key={mark}
					data-mark={mark < full ? "filled" : "hollow"}
					className={`size-3 shrink-0 rounded-full border-2 border-line-mark ${
						mark < full ? MARK_FILL.ink : ""
					}`}
				/>
			))}
		</div>
	);
}
