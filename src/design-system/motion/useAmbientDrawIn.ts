import { type RefObject, useEffect, useState } from "react";
import type { AmbientTiming } from "./ambient";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function prefersReducedMotion(): boolean {
	return typeof window !== "undefined" &&
		typeof window.matchMedia === "function"
		? window.matchMedia(reducedMotionQuery).matches
		: true;
}

/** Reads a duration token such as "1600ms" or "1.6s" from :root, in seconds. */
function readSeconds(token: string, fallback: number): number {
	const raw = getComputedStyle(document.documentElement)
		.getPropertyValue(token)
		.trim();
	if (raw.endsWith("ms")) return Number.parseFloat(raw) / 1000;
	if (raw.endsWith("s")) return Number.parseFloat(raw);
	return fallback;
}

function readTiming(drift: boolean): AmbientTiming {
	return {
		draw: readSeconds("--motion-ambient-draw", 1.6),
		stagger: readSeconds("--motion-ambient-stagger", 0.08),
		drift: drift ? readSeconds("--motion-ambient-drift", 2.4) : 0,
	};
}

/** If GSAP hasn't loaded by then, show the drawing as it is rather than leave it hidden. */
const loadTimeoutMs = 3000;

/**
 * Waits until `svg` is on screen, loads GSAP, plays the draw-in once and calls
 * `onSettled` when it's over, if it fails, if loading takes too long, or if the
 * person switches on reduced motion. Returns a cleanup that stops everything.
 *
 * A plain function, not part of the hook: the React Compiler doesn't support
 * `import()` or reassigning variables from callbacks inside hooks yet.
 */
function startAmbient(
	svg: SVGSVGElement,
	drift: boolean,
	onSettled: () => void,
): () => void {
	let cancelled = false;
	let revert: (() => void) | undefined;
	const settle = () => {
		if (!cancelled) onSettled();
	};

	const timeout = window.setTimeout(settle, loadTimeoutMs);
	const play = () => {
		import("./ambient")
			.then(({ drawIn }) => {
				window.clearTimeout(timeout);
				if (cancelled) return;
				const run = drawIn(svg, readTiming(drift));
				revert = run.revert;
				return run.done;
			})
			.then(settle, settle);
	};

	let observer: IntersectionObserver | undefined;
	if (typeof IntersectionObserver === "function") {
		observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					observer?.disconnect();
					play();
				}
			},
			{ threshold: 0.3 },
		);
		observer.observe(svg);
	} else {
		play();
	}

	const media = window.matchMedia(reducedMotionQuery);
	const onMotionChange = () => {
		if (media.matches) settle();
	};
	media.addEventListener("change", onMotionChange);

	return () => {
		cancelled = true;
		window.clearTimeout(timeout);
		observer?.disconnect();
		media.removeEventListener("change", onMotionChange);
		revert?.();
	};
}

type Phase = "waiting" | "settled";

/**
 * Plays a drawing's ambient draw-in once, the first time it's on screen, then
 * leaves it settled. The drawing starts hidden only while motion is allowed and
 * the animation is pending; under reduced motion, or if GSAP fails to load, it
 * simply shows. Mark the lines to draw with `data-draw`.
 *
 * The caller owns the ref and puts it on the `<svg>`; the hook returns only a
 * class to add while the drawing waits. Keeping the ref out of the return value
 * lets the React Compiler see that nothing reads it during render.
 *
 * @param ref - the drawing's `<svg>`.
 * @param options.enabled - false shows the drawing straight away, with no motion.
 * @param options.drift - add the slow drift after drawing.
 * @returns a class for the `<svg>`: "invisible" while waiting, otherwise "".
 */
export function useAmbientDrawIn(
	ref: RefObject<SVGSVGElement | null>,
	{ enabled = true, drift = true }: { enabled?: boolean; drift?: boolean } = {},
): string {
	const [phase, setPhase] = useState<Phase>(() =>
		enabled && !prefersReducedMotion() ? "waiting" : "settled",
	);

	useEffect(() => {
		const svg = ref.current;
		if (phase !== "waiting" || !svg) return;
		return startAmbient(svg, drift, () => setPhase("settled"));
	}, [phase, drift, ref]);

	return phase === "waiting" ? "invisible" : "";
}
