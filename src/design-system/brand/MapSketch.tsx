import { useRef } from "react";
import { tv } from "../lib/tv";
import { useAmbientDrawIn } from "../motion/useAmbientDrawIn";

const sketch = tv({
	base: "pointer-events-none h-auto w-full max-w-60 select-none",
});

export interface MapSketchProps {
	/**
	 * Draw the contours and the route in once, the first time the sketch is on
	 * screen, settling within 5 seconds. Off under reduced motion.
	 * @default true
	 */
	drawIn?: boolean;
	/** Adds to the drawing's styles, usually a width or margin. */
	className?: string;
}

/**
 * A small map sketch: a route from a starting point to "you are here", among
 * contour lines. Petawang's illustration for empty states, such as Your map
 * before anything has been entered. Decorative and hidden from screen readers;
 * the words next to it carry the meaning.
 *
 * **Use it** once, above the heading of an empty state or a first-run screen.
 * **Don't use it** as a progress indicator (it doesn't mean "you're getting
 * there"), next to figures, or more than once on a screen.
 *
 * **Default variant:** draws in once.
 *
 * **Good:**
 * ```tsx
 * <MapSketch />
 * <h2>Nothing on your map yet</h2>
 * <p>Add your salary to see your first measures.</p>
 * ```
 *
 * **Bad:** `<MapSketch />` beside a result, as if celebrating it.
 *
 * **Motion:** the contours, then the route, then the destination ring draw in
 * (GSAP, loaded only when needed), with no drift. Under reduced motion, or if
 * the animation can't load, the sketch simply shows.
 */
export function MapSketch({ drawIn = true, className }: MapSketchProps) {
	const ref = useRef<SVGSVGElement>(null);
	const hiddenClass = useAmbientDrawIn(ref, { enabled: drawIn, drift: false });
	return (
		<svg
			ref={ref}
			viewBox="0 0 240 150"
			aria-hidden="true"
			className={sketch({ class: [className, hiddenClass] })}
		>
			<g
				fill="none"
				strokeWidth="1.25"
				className="stroke-brand-contour"
				opacity="0.55"
			>
				<path
					data-draw
					d="M128 56c0-20 18-34 42-34s44 13 44 32-19 36-44 36-42-14-42-34z"
				/>
				<path
					data-draw
					d="M146 56c0-11 10-19 24-19s25 7 25 18-11 20-25 20-24-8-24-19z"
				/>
				<path data-draw d="M18 132c26-12 40-34 70-36s44 12 72 4" />
			</g>
			<path
				data-draw
				d="M28 124c18-4 30-20 46-30s34-6 50-14 30-20 46-24"
				fill="none"
				strokeWidth="2"
				strokeLinecap="round"
				className="stroke-content-secondary"
			/>
			<circle cx="28" cy="124" r="4" className="fill-content-tertiary" />
			<circle
				data-draw
				cx="170"
				cy="56"
				r="9"
				fill="none"
				strokeWidth="2"
				className="stroke-brand-contour"
			/>
			<circle cx="170" cy="56" r="4" className="fill-content-primary" />
		</svg>
	);
}
