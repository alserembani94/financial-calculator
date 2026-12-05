import { tv } from "../lib/tv";

const scale = tv({
	slots: {
		root: "relative py-7",
		valueLabel: [
			"absolute top-0 -translate-x-1/2 whitespace-nowrap text-caption font-semibold text-content-primary",
			"transition-[left] duration-(--motion-spring) ease-spring-gentle motion-reduce:transition-none",
		],
		track: "relative h-2 rounded-full bg-surface-neutral",
		concern: "absolute inset-y-0 rounded-full bg-hatch-concern opacity-70",
		tick: "absolute -top-1.5 h-5 w-0.5 -translate-x-1/2 rounded-full bg-content-secondary",
		marker: [
			"absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface-elevated bg-content-primary",
			"transition-[left] duration-(--motion-spring) ease-spring-gentle motion-reduce:transition-none",
		],
		benchmarkLabel:
			"absolute bottom-0 -translate-x-1/2 whitespace-nowrap text-caption text-content-secondary",
	},
});

const percentAlong = (n: number, min: number, max: number) =>
	max === min ? 0 : Math.min(100, Math.max(0, ((n - min) / (max - min)) * 100));

/** Keeps a centred label from running off either end. */
const clampLabel = (p: number) => Math.min(88, Math.max(12, p));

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
	/** The person's figure as text, above the marker: "You: 26.9%". */
	valueLabel: string;
	/** The benchmark as text, under its tick: "BNM marker: 60%". */
	benchmarkLabel: string;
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
 * **Default variant:** there's one. Labels stay inside the scale's ends.
 *
 * **Good:**
 * ```tsx
 * <BenchmarkScale min={0} max={100} value={26.9} benchmark={60} concernSide="above"
 *   valueLabel="You: 26.9%" benchmarkLabel="BNM marker: 60%" />
 * ```
 *
 * **Bad:** a scale whose ends hide the gap (min and max should frame both figures with room to spare).
 *
 * **Motion:** when the figure changes, the marker and its label slide to the
 * new spot on the gentle spring (`ease-spring-gentle`), settling with a hint of
 * give. With less motion they move instantly.
 *
 * **Accessibility:** the scale is one image named by both labels.
 */
export function BenchmarkScale({
	min,
	max,
	value,
	benchmark,
	concernSide,
	valueLabel,
	benchmarkLabel,
	className,
}: BenchmarkScaleProps) {
	const s = scale();
	const v = percentAlong(value, min, max);
	const b = percentAlong(benchmark, min, max);
	return (
		<div
			role="img"
			aria-label={`${valueLabel}. ${benchmarkLabel}.`}
			className={s.root({ class: className })}
		>
			<span className={s.valueLabel()} style={{ left: `${clampLabel(v)}%` }}>
				{valueLabel}
			</span>
			<div className={s.track()}>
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
			<span
				className={s.benchmarkLabel()}
				style={{ left: `${clampLabel(b)}%` }}
			>
				{benchmarkLabel}
			</span>
		</div>
	);
}
