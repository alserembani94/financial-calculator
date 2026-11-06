import { useLocale } from "react-aria-components";
import { formatRinggit, type Sen } from "../lib/money";
import { tv } from "../lib/tv";

/** The chart series a segment can belong to. Each keeps its colour everywhere, whatever its size or order. */
export type ChartSeries = "takehome" | "epf" | "socso" | "eis" | "pcb";

const fill: Record<ChartSeries, string> = {
	takehome: "bg-chart-takehome",
	epf: "bg-chart-epf",
	socso: "bg-chart-socso",
	eis: "bg-chart-eis",
	pcb: "bg-chart-pcb",
};

const bar = tv({
	slots: {
		root: "@container flex flex-col gap-3",
		caption: "text-title-sm",
		track: "flex h-4 gap-0.5",
		segment: [
			"min-w-1 rounded-bar",
			"transition-[flex-grow] duration-(--motion-data) ease-standard motion-reduce:transition-none",
		],
		legend: "grid max-w-2xl grid-cols-1 gap-x-8 gap-y-1.5 @lg:grid-cols-2",
		item: "flex items-center gap-2 text-caption text-content-secondary",
		swatch: "size-2.5 shrink-0 rounded-full",
		name: "text-content-primary",
		value: "ms-auto whitespace-nowrap font-numeric",
	},
});

export interface BreakdownSegment {
	/** Which series it belongs to; sets its colour. */
	series: ChartSeries;
	/** Its name in the legend: "EPF". */
	label: string;
	/** Its amount in whole sen. */
	amount: Sen;
}

export interface BreakdownBarProps {
	/** The segments, in a fixed order (take-home first, then each deduction). Keep the order when amounts change. */
	segments: BreakdownSegment[];
	/** A visible heading for the chart: "Where your RM 5,000.00 goes". */
	caption?: string;
	/** Adds to the outer element's styles. */
	className?: string;
}

/**
 * How one amount splits into parts, as a single stacked bar with a legend: a
 * salary into take-home and each deduction. Each segment's colour belongs to
 * its series and never changes with its size or rank, and every segment is
 * named in the legend with its amount and share, so colour never carries
 * meaning alone.
 *
 * **Use it** above the rows of a breakdown, to show proportions at a glance.
 * **Don't use it** for change over time, for more than the five series, or as
 * the only place an amount appears (the rows carry the exact figures).
 *
 * **Default variant:** there's one. Segments have 2px gaps and 4px ends.
 *
 * **Good:**
 * ```tsx
 * <BreakdownBar caption="Where your RM 5,000.00 goes" segments={[
 *   { series: "takehome", label: "Take-home", amount: 426820 },
 *   { series: "epf", label: "EPF", amount: 55000 },
 * ]} />
 * ```
 *
 * **Bad:** sorting segments by size (colours and positions would jump about).
 *
 * **Motion:** when amounts change, segments resize in place over
 * `--motion-data`, keeping their order, so every frame is still a true split.
 * With less motion they change instantly.
 *
 * **Accessibility:** the bar is one image whose name lists every part; the
 * legend repeats them as text.
 */
export function BreakdownBar({
	segments,
	caption,
	className,
}: BreakdownBarProps) {
	const s = bar();
	const { locale } = useLocale();
	const percent = new Intl.NumberFormat(locale, {
		style: "percent",
		maximumFractionDigits: 1,
	});
	const total = segments.reduce((sum, segment) => sum + segment.amount, 0);
	const share = (amount: Sen) => percent.format(total > 0 ? amount / total : 0);
	const summary = segments
		.map((segment) => `${segment.label} ${formatRinggit(segment.amount)}`)
		.join(", ");

	return (
		<figure className={s.root({ class: className })}>
			{caption ? (
				<figcaption className={s.caption()}>{caption}</figcaption>
			) : null}
			<div role="img" aria-label={summary} className={s.track()}>
				{segments.map((segment) => (
					<div
						key={segment.series}
						className={s.segment({ class: fill[segment.series] })}
						style={{ flexGrow: segment.amount, flexBasis: 0 }}
					/>
				))}
			</div>
			<ul className={s.legend()}>
				{segments.map((segment) => (
					<li key={segment.series} className={s.item()}>
						<span
							aria-hidden="true"
							className={s.swatch({ class: fill[segment.series] })}
						/>
						<span className={s.name()}>{segment.label}</span>
						<span className={s.value()}>
							{formatRinggit(segment.amount)} · {share(segment.amount)}
						</span>
					</li>
				))}
			</ul>
		</figure>
	);
}
