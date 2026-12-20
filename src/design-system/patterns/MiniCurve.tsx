import type { Sen } from "../lib/money";
import { tv } from "../lib/tv";
import type { ProjectionPoint } from "./ProjectionChart";
import { projectionScale } from "./projection-scale";

const curve = tv({
	slots: {
		root: "relative h-16 w-full",
		svg: "absolute inset-0 size-full overflow-visible",
		band: "fill-chart-projection-band",
		line: "fill-none stroke-chart-projection",
		// A published benchmark: dashed, in the 3:1 ink for non-text marks, never a signal colour.
		mark: "fill-none stroke-line-mark",
	},
});

export interface MiniCurveProps {
	/**
	 * One point an age, youngest first, as ProjectionChart takes them: the median drawn as the line,
	 * the low to the high as the shaded band under and over it.
	 */
	points: readonly ProjectionPoint[];
	/**
	 * A published benchmark's amount, drawn as a dashed line across, on the same scale: the scale
	 * always holds it. Name it, with its source, in `label` and in text beside the curve.
	 */
	mark?: Sen;
	/**
	 * The text alternative: what the curve shows, from the first age to the last, with the amounts
	 * at each end and the benchmark when there's one. The drawing itself isn't read out.
	 */
	label: string;
	/** Adds to the outer element's styles. */
	className?: string;
}

/**
 * A projection as a small curve, with no axes, labels or reader: ProjectionChart's line and band,
 * drawn with its scale (`projectionScale`), so a tile's curve is the chart's shape. One image named
 * by `label`; the figures it stands for must be in text beside it.
 *
 * **Use it** in a tile, for the shape of a projection at a glance. **Don't use it** where the person
 * needs to read an age's amount (use ProjectionChart, which has the age reader and the table), or as
 * the only place the figure appears.
 *
 * **Default variant:** there's one: 4rem tall, as wide as its container; the line 2px, the band
 * shaded, a benchmark 1px dashed.
 */
export function MiniCurve({ points, mark, label, className }: MiniCurveProps) {
	const s = curve();
	if (points.length === 0) return null;
	const scale = projectionScale(points, mark === undefined ? [] : [mark]);
	const markY = mark === undefined ? null : scale.y(mark);
	return (
		<div role="img" aria-label={label} className={s.root({ class: className })}>
			<svg
				viewBox="0 0 100 100"
				preserveAspectRatio="none"
				aria-hidden="true"
				className={s.svg()}
			>
				<path d={scale.band()} className={s.band()} data-curve="band" />
				{markY === null ? null : (
					<path
						d={`M0,${markY} L100,${markY}`}
						className={s.mark()}
						strokeWidth={1}
						strokeDasharray="4 4"
						vectorEffect="non-scaling-stroke"
						data-curve="mark"
					/>
				)}
				<path
					d={scale.line("median")}
					className={s.line()}
					strokeWidth={2}
					strokeLinejoin="round"
					strokeLinecap="round"
					vectorEffect="non-scaling-stroke"
					data-curve="line"
				/>
			</svg>
		</div>
	);
}
