import type { ReactNode } from "react";
import { Card } from "../components/Card";
import { Signal, type SignalTone } from "./Signal";

export interface MeasureCardProps {
	/** The measure's name: "Debt service ratio". */
	title: string;
	/** The figure, formatted: "26.9%" or "RM 24,500.00". */
	value: string;
	/** One line saying what the figure is made of: "RM 1,150.00 of commitments a month, out of RM 4,268.20 take-home". */
	context?: string;
	/** The measure's signal: its tone and label. */
	signal: { tone: SignalTone; label: string };
	/** A `BenchmarkScale`, when there's a benchmark to show. */
	scale?: ReactNode;
	/** A `SourceNote` for the benchmark. Required whenever there's a benchmark. */
	source?: ReactNode;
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
 * **Bad:** a card whose title is the verdict ("You're behind on EPF").
 *
 * **States:** none of its own; its signal and scale animate as described in
 * their own docs.
 */
export function MeasureCard({
	title,
	value,
	context,
	signal,
	scale,
	source,
	className,
}: MeasureCardProps) {
	return (
		<Card className={className}>
			<div className="flex flex-col gap-1">
				<h3 className="text-small font-semibold text-content-secondary">
					{title}
				</h3>
				<p className="text-title-md tabular-nums text-content-primary">
					{value}
				</p>
				{context ? (
					<p className="text-small text-content-secondary">{context}</p>
				) : null}
			</div>
			<div>
				<Signal tone={signal.tone}>{signal.label}</Signal>
			</div>
			{scale}
			{source}
		</Card>
	);
}
