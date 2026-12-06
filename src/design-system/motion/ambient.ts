// The GSAP side of ambient motion. Loaded lazily by useAmbientDrawIn, so GSAP
// only downloads on screens that show ambient motion, and never under reduced
// motion. Nothing outside src/design-system/motion imports GSAP (ADR-0005).

import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";

gsap.registerPlugin(DrawSVGPlugin);

/** The whole sequence must finish within this, so it never needs a pause control (WCAG 2.2.2). */
export const ambientBudgetSeconds = 4.8;

export interface AmbientTiming {
	/** Seconds one line takes to draw in. */
	draw: number;
	/** Seconds between one line starting and the next. */
	stagger: number;
	/** Seconds for the drift there and back; 0 for none. */
	drift: number;
}

export interface AmbientRun {
	/** Resolves when the sequence has finished and settled. */
	done: Promise<void>;
	/** Stops the sequence and removes every style GSAP set. */
	revert: () => void;
}

/**
 * Draws in every element marked `data-draw` inside `svg`, in document order,
 * then drifts the whole drawing a few pixels and back. Speeds the timeline up
 * if it would run past the budget.
 */
export function drawIn(svg: SVGSVGElement, timing: AmbientTiming): AmbientRun {
	let finish: () => void = () => {};
	const done = new Promise<void>((resolve) => {
		finish = resolve;
	});

	const ctx = gsap.context(() => {
		const lines = svg.querySelectorAll<SVGGeometryElement>("[data-draw]");
		const timeline = gsap.timeline({ onComplete: () => finish() });
		timeline.set(svg, { visibility: "visible" });
		timeline.from(lines, {
			drawSVG: "0%",
			duration: timing.draw,
			ease: "power2.out",
			stagger: timing.stagger,
		});
		if (timing.drift > 0) {
			timeline.to(svg, {
				x: 4,
				y: -3,
				duration: timing.drift / 2,
				ease: "sine.inOut",
				yoyo: true,
				repeat: 1,
			});
		}
		const total = timeline.totalDuration();
		if (total > ambientBudgetSeconds)
			timeline.timeScale(total / ambientBudgetSeconds);
	}, svg);

	return {
		done,
		revert: () => {
			ctx.revert();
			finish();
		},
	};
}
