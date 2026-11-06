import { tv } from "../lib/tv";

const contour = tv({ base: "pointer-events-none select-none" });

function rings(count: number, cx: number, cy: number): string[] {
	const paths: string[] = [];
	for (let k = 1; k <= count; k++) {
		const r = 16 + k * 22;
		const points: string[] = [];
		for (let i = 0; i <= 72; i++) {
			const t = (i / 72) * Math.PI * 2;
			const wobble =
				1 + 0.11 * Math.sin(3 * t + k * 0.5) + 0.05 * Math.sin(5 * t - k * 0.3);
			const x = cx + r * wobble * Math.cos(t) * 1.25;
			const y = cy + r * wobble * Math.sin(t);
			points.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
		}
		paths.push(`${points.join(" ")}Z`);
	}
	return paths;
}

/** Fades the lines out towards the start edge, where text usually sits. */
const fadeToStart = "linear-gradient(to right, transparent 25%, black 75%)";

export interface ContourLinesProps {
	/** How many rings. More rings reach further across the surface. @default 7 */
	rings?: number;
	/** Horizontal centre of the rings, in a 400 by 200 drawing. @default 330 */
	centerX?: number;
	/** Vertical centre of the rings, in a 400 by 200 drawing. @default 70 */
	centerY?: number;
	/** Position and size it, usually `absolute inset-0 -z-10 size-full`, plus an opacity. */
	className?: string;
}

/**
 * Petawang's one graphic: ochre contour lines, like a survey map's, around a
 * point. Decorative and hidden from screen readers. They fade out towards the
 * start edge, so they never cross text at full strength.
 *
 * **Use it** on covers and behind the one dominant result, inside a container
 * with `relative isolate overflow-hidden`. **Don't use it** on more than one
 * surface per screen, behind body text without the fade, or in another colour.
 *
 * **Default variant:** 7 rings centred towards the top end.
 *
 * **Good:**
 * ```tsx
 * <section className="relative isolate overflow-hidden rounded-card bg-surface-accent p-(--padding-card)">
 *   <ContourLines className="absolute inset-0 -z-10 size-full opacity-60" />
 *   …
 * </section>
 * ```
 *
 * **Bad:** contour lines on every card (the motif stops meaning anything).
 *
 * **States:** none.
 */
export function ContourLines({
	rings: count = 7,
	centerX = 330,
	centerY = 70,
	className,
}: ContourLinesProps) {
	return (
		<svg
			viewBox="0 0 400 200"
			preserveAspectRatio="xMaxYMin slice"
			aria-hidden="true"
			className={contour({ class: className })}
			style={{ maskImage: fadeToStart, WebkitMaskImage: fadeToStart }}
		>
			{rings(count, centerX, centerY).map((d) => (
				<path
					key={d}
					d={d}
					fill="none"
					strokeWidth="1.25"
					className="stroke-brand-contour"
				/>
			))}
		</svg>
	);
}
