import type { ChartSeries } from "./BreakdownBar";

/** One of the two parts: its name and amount, and its colour (a chart series, or ink). */
export interface SplitPart {
	/** Its name under the bar: "Commitments". */
	label: string;
	/** Its size, in any unit both parts share (sen). Zero or less draws no segment; the name stays. */
	amount: number;
	/** A chart series' colour, or `ink` for a part that isn't one. */
	series: ChartSeries | "ink";
}

const FILL: Record<SplitPart["series"], string> = {
	ink: "bg-content-tertiary",
	takehome: "bg-chart-takehome",
	epf: "bg-chart-epf",
	socso: "bg-chart-socso",
	eis: "bg-chart-eis",
	pcb: "bg-chart-pcb",
};

export interface SplitBarProps {
	/** The two parts, start to end. */
	parts: readonly [SplitPart, SplitPart];
	/** The text alternative: every figure, in a sentence. */
	label: string;
	/** Adds to the outer element's styles. */
	className?: string;
}

/**
 * One whole in two parts, on one thin track, each part named under its own end: take-home split
 * into commitments and what's left. The names wrap when they don't fit; the whole bar is one image
 * named by `label`, so neither colour nor length carries a figure alone.
 *
 * **Use it** in a tile, for a two-part split at a glance. **Don't use it** for more than two parts
 * (use `BreakdownBar`) or as the only place the figures appear.
 *
 * **Default variant:** there's one: a 12px track, 2px gap, 4px ends.
 */
export function SplitBar({ parts, label, className }: SplitBarProps) {
	return (
		<div role="img" aria-label={label} className={className}>
			<div className="flex h-3 gap-0.5">
				{parts
					.filter((part) => part.amount > 0)
					.map((part) => (
						<div
							key={part.label}
							data-part={part.label}
							className={`min-w-1 rounded-bar ${FILL[part.series]}`}
							style={{ flexGrow: part.amount, flexBasis: 0 }}
						/>
					))}
			</div>
			<div className="mt-1.5 flex flex-wrap justify-between gap-x-2 text-caption text-content-secondary">
				<span className="min-w-0 wrap-break-word">{parts[0].label}</span>
				<span className="min-w-0 text-end wrap-break-word">
					{parts[1].label}
				</span>
			</div>
		</div>
	);
}
