import { tv } from "../lib/tv";

const scale = tv({
	slots: {
		root: "relative py-7",
		valueLabel: [
			"absolute top-0 whitespace-nowrap text-caption font-semibold text-content-primary",
			"transition-[left,translate] duration-(--motion-spring) ease-spring-gentle motion-reduce:transition-none",
		],
		track: "relative h-2 rounded-full bg-surface-neutral",
		concern: "absolute inset-y-0 rounded-full bg-hatch-concern opacity-70",
		// 3:1 against the track in light and dark (WCAG 1.4.11, QA220-1): 4.8:1 and 3.3:1. A chart hue
		// no signal uses, unlike the tick's grey and the concern side's amber, and not the projection's
		// indigo, which Your map's lines use beside these cards (#228).
		band: "absolute inset-y-0 bg-chart-eis",
		key: "flex items-start gap-x-2 text-caption text-content-secondary",
		swatch: "inline-block h-2 w-4 shrink-0 rounded-full bg-chart-eis",
		tick: "absolute -top-1.5 h-5 w-0.5 -translate-x-1/2 rounded-full bg-content-secondary",
		marker: [
			"absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface-elevated bg-content-primary",
			"transition-[left] duration-(--motion-spring) ease-spring-gentle motion-reduce:transition-none",
		],
		benchmarkLabel:
			"absolute bottom-0 whitespace-nowrap text-caption text-content-secondary",
	},
});

const percentAlong = (n: number, min: number, max: number) =>
	max === min ? 0 : Math.min(100, Math.max(0, ((n - min) / (max - min)) * 100));

/**
 * A label's place at `p`% along: its own width shifted back by the same share, so it's centred
 * over the middle, starts at the left end and ends at the right one. However wide the label (200%
 * text, "167.89%"), it never runs off either end.
 */
const at = (p: number) => ({ left: `${p}%`, translate: `-${p}% 0` });

export interface BenchmarkScaleProps {
	/** The left end of the scale, in the same unit as `value` and `benchmark`. */
	min: number;
	/** The right end of the scale. */
	max: number;
	/** The person's figure. */
	value: number;
	/** The benchmark's figure. */
	benchmark: number;
	/** Which side of the benchmark its publisher marks for care. */
	concernSide: "above" | "below";
	/** The person's figure as text, above the marker: "26.9%". */
	valueLabel: string;
	/** The benchmark as text, under its tick: "BNM 60%". */
	benchmarkLabel: string;
	/**
	 * A published range to show beside the benchmark, shaded on the track and named in a key under
	 * the scale: PIDM's 30% to 40% beside BNM's 60% DSR line. It never has a concern side or a
	 * signal of its own. Without a `label` it's unlabelled: shaded only, with no key, for a compact
	 * scale (Your map's hero tile, #419) whose source is named beside it.
	 */
	band?: { from: number; to: number; label?: string };
	/**
	 * The scale's text alternative, when the labels alone don't say what the figure is: every figure
	 * on the scale, in a sentence. Defaults to both labels (and the band's).
	 */
	label?: string;
	/** Adds to the outer element's styles. */
	className?: string;
}

/**
 * Where one figure sits against one benchmark, on a horizontal scale: the
 * benchmark as a tick, the person's figure as a marker, and the benchmark's
 * concern side hatched (texture as well as colour).
 *
 * **Use it** inside a `MeasureCard`, under the signal. **Don't use it** for
 * more than one benchmark or one figure, or without a published benchmark.
 *
 * **Default variant:** there's one. Labels stay inside the scale's ends: each is shifted back by
 * its own width as far along as it sits, so it's centred in the middle and flush at either end.
 *
 * **Good:**
 * ```tsx
 * <BenchmarkScale min={0} max={100} value={26.9} benchmark={60} concernSide="above"
 *   valueLabel="26.9%" benchmarkLabel="BNM 60%" />
 * ```
 *
 * **Bad:** a scale whose ends hide the gap (min and max should frame both figures with room to spare).
 *
 * **Motion:** when the figure changes, the marker and its label slide to the
 * new spot on the gentle spring (`ease-spring-gentle`), settling with a hint of
 * give. With less motion they move instantly.
 *
 * **With a band:** a second published range, such as PIDM's 30% to 40% beside BNM's 60%, shaded on
 * the track with no concern side, and named in a key under the scale, which wraps rather than
 * crowding the tick's label.
 *
 * **Accessibility:** the scale is one image named by both labels and the band's, or by `label`.
 */
export function BenchmarkScale({
	min,
	max,
	value,
	benchmark,
	concernSide,
	valueLabel,
	benchmarkLabel,
	band,
	label,
	className,
}: BenchmarkScaleProps) {
	const s = scale();
	const v = percentAlong(value, min, max);
	const b = percentAlong(benchmark, min, max);
	const named =
		label ??
		`${valueLabel}. ${benchmarkLabel}.${band?.label ? ` ${band.label}.` : ""}`;
	return (
		<div role="img" aria-label={named} className={className}>
			<div className={s.root()}>
				<span className={s.valueLabel()} style={at(v)}>
					{valueLabel}
				</span>
				<div className={s.track()}>
					{band ? (
						<div
							data-band=""
							className={s.band()}
							style={{
								left: `${percentAlong(band.from, min, max)}%`,
								right: `${100 - percentAlong(band.to, min, max)}%`,
							}}
						/>
					) : null}
					<div
						className={s.concern()}
						style={
							concernSide === "above"
								? { left: `${b}%`, right: 0 }
								: { left: 0, right: `${100 - b}%` }
						}
					/>
					<div className={s.tick()} style={{ left: `${b}%` }} />
					<div className={s.marker()} style={{ left: `${v}%` }} />
				</div>
				<span className={s.benchmarkLabel()} style={at(b)}>
					{benchmarkLabel}
				</span>
			</div>
			{band?.label ? (
				<p className={s.key()}>
					<span aria-hidden="true" className={s.swatch()} />
					<span className="min-w-0">{band.label}</span>
				</p>
			) : null}
		</div>
	);
}
