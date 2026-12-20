import { useLocale } from "react-aria-components";
import { Money } from "../lib/MoneyText";
import { formatRinggit, type Sen } from "../lib/money";
import { tv } from "../lib/tv";

/** The chart series a segment can belong to. Each keeps its colour everywhere, whatever its size or order. */
export type ChartSeries = "takehome" | "epf" | "socso" | "eis" | "pcb";

/** Each series' fill: one map for every picture that draws a series (BreakdownBar, SplitBar). */
export const CHART_FILL: Record<ChartSeries, string> = {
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
		// The strip: the bar alone, thinner, for a small tile (Your map's Take-home, #419).
		strip: "flex h-2.5 gap-0.5",
		segment: [
			"min-w-1 rounded-bar",
			"transition-[flex-grow] duration-(--motion-data) ease-standard motion-reduce:transition-none",
		],
		legend:
			"grid grid-cols-1 gap-x-8 gap-y-1.5 @lg:grid-cols-2 @4xl:grid-cols-3",
		// When the name and value don't fit on one line, the value drops under the name.
		item: "flex flex-wrap items-center gap-x-2 text-caption text-content-secondary",
		swatch: "size-2.5 shrink-0 rounded-full",
		name: "flex-auto text-content-primary",
		// The amount and its share are each kept whole; between them, at the "·", it may wrap.
		value: "ms-auto max-w-full text-end font-numeric",
		piece: "whitespace-nowrap",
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

interface BreakdownBarCommon {
	/** The segments, in a fixed order (take-home first, then each deduction). Keep the order when amounts change. */
	segments: BreakdownSegment[];
	/** Adds to the outer element's styles. */
	className?: string;
}

export type BreakdownBarProps = BreakdownBarCommon &
	(
		| {
				/** The bar with its legend. @default "full" */
				variant?: "full";
				/** A visible heading for the chart: "Where your RM 5,000.00 goes". */
				caption?: string;
				/**
				 * Words for a share that isn't zero but rounds to 0%, given the smallest share shown
				 * ("0.1%"), from the site's wording: (smallest) => `under ${smallest}`.
				 */
				underShare: (smallest: string) => string;
		  }
		| {
				/** The bar alone, thinner, with no legend: for a small tile. */
				variant: "strip";
				/** Its text alternative, every part in a sentence: the strip has no legend to repeat them. */
				label: string;
		  }
	);

/** The bar's segments: a part of RM 0.00 draws none. */
function segmentsOf(segments: BreakdownSegment[], className: string) {
	return segments
		.filter((segment) => segment.amount > 0)
		.map((segment) => (
			<div
				key={segment.series}
				data-series={segment.series}
				className={`${className} ${CHART_FILL[segment.series]}`}
				style={{ flexGrow: segment.amount, flexBasis: 0 }}
			/>
		));
}

/**
 * How one amount splits into parts, as a single stacked bar with a legend: a
 * salary into take-home and each deduction. Each segment's colour belongs to
 * its series and never changes with its size or rank, and every segment is
 * named in the legend with its amount and share, so colour never carries
 * meaning alone. A part of RM 0.00 has no segment in the bar but keeps its
 * place in the legend. A share that isn't zero but would round to 0% reads
 * "under 0.1%". The legend spans its container: one column, two from `@lg`,
 * three from `@4xl`.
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
 * ]} underShare={CONTROLS.underShare} />
 * ```
 *
 * **Bad:** sorting segments by size (colours and positions would jump about).
 *
 * **Motion:** when amounts change, segments resize in place over
 * `--motion-data`, keeping their order, so every frame is still a true split.
 * With less motion they change instantly.
 *
 * **Strip** (`variant="strip"`): the bar alone, 10px, no legend, named by
 * `label`. For a tile too small for the legend (Your map's Take-home); the
 * page the tile opens has the figures.
 *
 * **Accessibility:** the bar is one image whose name lists every part; the
 * legend repeats them as text.
 */
export function BreakdownBar(props: BreakdownBarProps) {
	const s = bar();
	if (props.variant === "strip")
		return (
			<div
				role="img"
				aria-label={props.label}
				className={s.strip({ class: props.className })}
			>
				{segmentsOf(props.segments, s.segment())}
			</div>
		);
	return <FullBar {...props} />;
}

function FullBar({
	segments,
	caption,
	underShare,
	className,
}: Extract<BreakdownBarProps, { underShare: unknown }>) {
	const s = bar();
	const { locale } = useLocale();
	const percent = new Intl.NumberFormat(locale, {
		style: "percent",
		maximumFractionDigits: 1,
	});
	const total = segments.reduce((sum, segment) => sum + segment.amount, 0);
	const smallest = 0.001; // 0.1%, the smallest share shown at one decimal
	const share = (amount: Sen) => {
		const fraction = total > 0 ? amount / total : 0;
		return fraction > 0 && fraction < smallest / 2
			? underShare(percent.format(smallest))
			: percent.format(fraction);
	};
	const summary = segments
		.map((segment) => `${segment.label} ${formatRinggit(segment.amount)}`)
		.join(", ");

	return (
		<figure className={s.root({ class: className })}>
			{caption ? (
				<figcaption className={s.caption()}>{caption}</figcaption>
			) : null}
			<div role="img" aria-label={summary} className={s.track()}>
				{segmentsOf(segments, s.segment())}
			</div>
			<ul className={s.legend()}>
				{segments.map((segment) => (
					<li key={segment.series} className={s.item()}>
						<span
							aria-hidden="true"
							className={s.swatch({ class: CHART_FILL[segment.series] })}
						/>
						<span className={s.name()}>{segment.label}</span>
						<span data-slot="legend-value" className={s.value()}>
							<span className={s.piece()}>
								<Money sen={segment.amount} />
							</span>{" "}
							<span className={s.piece()}>· {share(segment.amount)}</span>
						</span>
					</li>
				))}
			</ul>
		</figure>
	);
}
