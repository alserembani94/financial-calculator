import type { ReactNode } from "react";
import { tv } from "../lib/tv";

export type SignalTone = "concern" | "clear" | "none";

const signal = tv({
	base: "inline-flex max-w-full items-start gap-1.5 rounded-chip px-2 py-1 text-small font-semibold motion-safe:animate-signal-in",
	variants: {
		tone: {
			concern: "bg-signal-concern-surface text-signal-concern",
			clear: "bg-signal-clear-surface text-signal-clear",
			none: "bg-surface-neutral text-content-secondary",
		},
	},
});

function Shape({ tone }: { tone: SignalTone }) {
	return (
		<svg
			width="14"
			height="14"
			viewBox="0 0 14 14"
			aria-hidden="true"
			className="mt-0.75 shrink-0"
		>
			{tone === "concern" ? (
				<path d="M7 1.5 12.5 7 7 12.5 1.5 7z" fill="currentColor" />
			) : tone === "clear" ? (
				<circle cx="7" cy="7" r="5.5" fill="currentColor" />
			) : (
				<path
					d="M2.5 7h9"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
				/>
			)}
		</svg>
	);
}

export interface SignalProps {
	/**
	 * Which side of its benchmark the measure is on (see "Concern side" and
	 * "Clear side" in CONTEXT.md).
	 * - `concern`: on the side the benchmark's publisher marks for care. Amber, with a diamond.
	 * - `clear`: on the other side. Blue, with a dot. It says where the measure sits, not that the person is doing well.
	 * - `none`: there's no published benchmark to compare with. Grey, with a dash.
	 */
	tone: SignalTone;
	/** The position and the benchmark, nothing more: "Below EPF's Basic Savings for age 30". */
	children: ReactNode;
	/** Adds to the chip's styles. */
	className?: string;
}

/**
 * Where one measure sits against its published benchmark, as a short label.
 * There's one signal per measure and never one for the person, and it
 * describes the number, not the person.
 *
 * **Use it** inside a `MeasureCard`, or next to a measure's value. **Don't use
 * it** for system messages (`InlineAlert`), for praise, or for a comparison
 * with a rule of thumb (only a figure published by a named public body counts
 * as a benchmark).
 *
 * **Default variant:** none; choose the tone from the benchmark.
 *
 * **Good:**
 * ```tsx
 * <Signal tone="concern">Below EPF's Basic Savings for age 30</Signal>
 * <Signal tone="clear">Below BNM's 60% high-leverage marker</Signal>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Signal tone="concern">You're behind</Signal>    // judges the person
 * <Signal tone="clear">Great job!</Signal>          // praise isn't a position
 * ```
 *
 * **Motion:** fades in with a small rise the first time it appears; never
 * pulses or flashes. Nothing moves with less motion. Signals never use the
 * status colours, so a measure never looks like an error or a success.
 */
export function Signal({ tone, children, className }: SignalProps) {
	return (
		<span className={signal({ tone, class: className })}>
			<Shape tone={tone} />
			<span>{children}</span>
		</span>
	);
}
