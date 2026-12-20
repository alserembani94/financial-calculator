import { useRef } from "react";
import { tv } from "../lib/tv";
import { useAmbientDrawIn } from "../motion/useAmbientDrawIn";
import { type DrawingBox, rings as ringPaths, ringsIn } from "./geometry";

const contour = tv({ base: "pointer-events-none select-none" });

/** Fades the lines out towards the start edge, where text usually sits. */
const fadeToStart = "linear-gradient(to right, transparent 25%, black 75%)";
/** In a corner: strongest at the top-end corner, gone by the box's start and bottom edges. */
const fadeFromCorner =
	"radial-gradient(circle at 100% 0, black 30%, transparent 95%)";

/**
 * Where the lines sit. `cover` fills the box it's given, centred towards the top end and fading
 * towards the start. `corner` is centred on the box's top-end corner and fades out towards its
 * start and bottom edges, so a small box in a surface's corner holds them, away from the text
 * (#419, the hero tile).
 */
export type ContourPlacement = "cover" | "corner";

const CORNER = { rings: 6, centerX: 400, centerY: 0 } as const;
/**
 * The corner's drawing: the top-end 200 by 200 of the 400 by 200 one, shown whole ("meet") in
 * the top-end corner of the box it's given, and the rings cut to it. So no ring, and no ring's
 * box, reaches past the element, whatever the box's shape (#419 QA419-1).
 */
const CORNER_BOX: DrawingBox = { x: 200, y: 0, width: 200, height: 200 };
const COVER = { rings: 7, centerX: 330, centerY: 70 } as const;

export interface ContourLinesProps {
	/**
	 * Where the lines sit in the box `className` gives them: `cover` or `corner`. How far they
	 * reach is the box's size: for `corner`, give it a share of the surface's top-end corner.
	 * @default "cover"
	 */
	placement?: ContourPlacement;
	/** How many rings. More rings reach further across the surface. @default 7 (corner: 6) */
	rings?: number;
	/** Horizontal centre of the rings, in a 400 by 200 drawing. @default 330 (corner: 400) */
	centerX?: number;
	/** Vertical centre of the rings, in a 400 by 200 drawing. @default 70 (corner: 0) */
	centerY?: number;
	/**
	 * Draw the lines in once, the first time they're on screen, then drift a few
	 * pixels and settle, all within 5 seconds. Off under reduced motion. Use it
	 * on a cover or a page header, or behind the take-home figure when the
	 * breakdown first appears (the one exception in ADR-0005); never behind other
	 * figures, and never replayed when a figure changes.
	 * @default false
	 */
	drawIn?: boolean;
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
 * **Default variant:** 7 rings centred towards the top end, static.
 *
 * **Good:**
 * ```tsx
 * <section className="relative isolate overflow-hidden rounded-card bg-surface-accent p-(--padding-card)">
 *   <ContourLines className="absolute inset-0 -z-10 size-full opacity-60" />
 *   …
 * </section>
 * ```
 *
 * **In a corner** (`placement="corner"`): the rings are centred on the box's top-end corner and fade
 * towards its start and bottom, so the box can sit in a surface's corner, beside the text rather
 * than under it. They're drawn whole inside the box (a square at its top-end corner, as big as the
 * box's shorter side) and cut at its edges, so nothing of them reaches past it. Tile's hero variant uses it: the box is the top-end third of the tile's header,
 * whose text keeps out of it, and it's hidden in narrow tiles.
 *
 * ```tsx
 * <ContourLines placement="corner" className="absolute end-0 top-0 -z-10 h-full w-1/3 opacity-60" />
 * ```
 *
 * **Bad:** contour lines on every card (the motif stops meaning anything).
 *
 * **Motion:** with `drawIn`, the lines draw in once (GSAP, loaded only when
 * needed) and settle within 5 seconds. Until then the drawing is hidden; under
 * reduced motion, or if the animation can't load, it simply shows.
 */
export function ContourLines({
	placement = "cover",
	rings,
	centerX,
	centerY,
	drawIn = false,
	className,
}: ContourLinesProps) {
	const fallback = placement === "corner" ? CORNER : COVER;
	const count = rings ?? fallback.rings;
	const ref = useRef<SVGSVGElement>(null);
	const hiddenClass = useAmbientDrawIn(ref, { enabled: drawIn });
	const corner = placement === "corner";
	const mask = corner ? fadeFromCorner : fadeToStart;
	const cx = centerX ?? fallback.centerX;
	const cy = centerY ?? fallback.centerY;
	const paths = corner
		? ringsIn(count, cx, cy, CORNER_BOX).filter(Boolean)
		: ringPaths(count, cx, cy);
	return (
		<svg
			ref={ref}
			viewBox={corner ? "200 0 200 200" : "0 0 400 200"}
			preserveAspectRatio={corner ? "xMaxYMin meet" : "xMaxYMin slice"}
			aria-hidden="true"
			data-placement={corner ? "corner" : undefined}
			className={contour({ class: [className, hiddenClass] })}
			style={{ maskImage: mask, WebkitMaskImage: mask }}
		>
			{paths.map((d) => (
				<path
					key={d}
					d={d}
					data-draw
					fill="none"
					strokeWidth="1.25"
					className="stroke-brand-contour"
				/>
			))}
		</svg>
	);
}
