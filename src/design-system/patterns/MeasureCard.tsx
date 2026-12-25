import type { ReactNode } from "react";
import { Card } from "../components/Card";
import { Signal, type SignalTone } from "./Signal";

export interface MeasureCardProps {
	/** The measure's name: "Debt service ratio". */
	title: string;
	/** The figure, formatted: "26.9%" or "RM 24,500.00". */
	value: string;
	/**
	 * Data attributes on the figure, so tests and the figures map (#206) can read it unformatted:
	 * `{ "data-figure": "dsr", "data-basis-points": 2706 }`.
	 */
	valueData?: { "data-figure": string } & (
		| { "data-sen": number }
		| { "data-basis-points": number }
	);
	/** One line saying what the figure is made of: "RM 1,150.00 of commitments a month, out of RM 4,268.20 take-home". */
	context?: string;
	/**
	 * The same measure in another case, as a whole sentence under `context` (#568): "In a month
	 * without overtime: 31.20%." The signal and scale are only ever the figure's above.
	 */
	alsoAs?: string;
	/** The measure's signal: its tone and label. */
	signal: { tone: SignalTone; label: string };
	/** A `BenchmarkScale`, when there's a benchmark to show. */
	scale?: ReactNode;
	/**
	 * Anything else the measure needs, under its signal and scale and before its source: a chart,
	 * the benchmark's own line, the estimate line next to a projection.
	 */
	children?: ReactNode;
	/** A `SourceNote` for the benchmark. Required whenever there's a benchmark. */
	source?: ReactNode;
	/** The title's heading level, to fit the page outline. @default 3 */
	headingLevel?: 2 | 3;
	/** Adds to the card's styles. */
	className?: string;
}

/**
 * One measure on Your map: its figure, what it's made of, its signal against a
 * published benchmark, a scale showing where it sits, and the benchmark's
 * source. Each measure stands alone; nothing adds them up.
 *
 * **Use it** for each measure on Your map. **Don't use it** for the dominant
 * result (`ResultFigure`), to combine measures into a score, or without a
 * source when there's a benchmark.
 *
 * **Default variant:** there's one.
 *
 * **Good:**
 * ```tsx
 * <MeasureCard title="EPF savings" value="RM 24,500.00" context="At age 30"
 *   signal={{ tone: "concern", label: "Below EPF's Basic Savings for age 30" }}
 *   scale={<BenchmarkScale … />}
 *   source={<SourceNote publisher="EPF" title="Basic Savings by age, 2026" checkedOn="2026-11-06" />} />
 * ```
 *
 * A projection (ADR-0003) adds its lines as children: the measure's range as the value, the
 * condition as the context, then the benchmark's line and the estimate line under the signal.
 *
 * **Bad:** a card whose title is the verdict ("You're behind on EPF").
 *
 * **States:** none of its own; its signal and scale animate as described in
 * their own docs.
 */
export function MeasureCard({
	title,
	value,
	valueData,
	context,
	alsoAs,
	signal,
	scale,
	children,
	source,
	headingLevel = 3,
	className,
}: MeasureCardProps) {
	const Heading = `h${headingLevel}` as const;
	return (
		<Card className={className}>
			<div className="@container flex flex-col gap-1">
				<Heading className="text-small font-semibold text-content-secondary">
					{title}
				</Heading>
				<p
					{...valueData}
					className="text-measure-fit tabular-nums text-content-primary"
				>
					{value}
				</p>
				{context ? (
					<p className="text-small text-content-secondary">{context}</p>
				) : null}
				{alsoAs ? (
					<p className="text-small text-content-secondary">{alsoAs}</p>
				) : null}
			</div>
			<div>
				<Signal tone={signal.tone}>{signal.label}</Signal>
			</div>
			{scale}
			{children}
			{source}
		</Card>
	);
}
