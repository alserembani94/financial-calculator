// FLIP for elements whose place changes in a layout (spec #415 "Arrange mode UI": "If FLIP is used,
// it lives in the design system's motion folder with a test"). First, `snapshot` where each element
// is; change the layout; then `flip` starts each moved element where it was and slides it to its new
// place with the Web Animations API. Nothing is written to markup (CSP style-src 'self'), and no
// library is used (ADR-0005's dated note, #425).
//
// With less motion (Petawang's setting or the device's: `isMotionReduced()`), pass `reduce`, and
// elements are simply in their new places.

/** Where an element's box was on screen, by its key. */
export type FlipSnapshot = Map<string, { left: number; top: number }>;

/** The slide: as --motion-panel and --ease-standard. */
export const FLIP_TIMING: KeyframeAnimationOptions = {
	duration: 200,
	easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
};

/** Each element's box now (a slide in progress included), by `keyOf`. Elements with no key are left out. */
export function snapshot(
	elements: Iterable<HTMLElement>,
	keyOf: (element: HTMLElement) => string | undefined,
): FlipSnapshot {
	const at: FlipSnapshot = new Map();
	for (const element of elements) {
		const key = keyOf(element);
		if (key === undefined) continue;
		const box = element.getBoundingClientRect();
		at.set(key, { left: box.left, top: box.top });
	}
	return at;
}

export interface FlipOptions {
	keyOf: (element: HTMLElement) => string | undefined;
	/** Less motion: no slide, each element is in its place now. */
	reduce: boolean;
	/** A key not to touch (an element that follows the pointer). */
	skip?: string | null;
	/** Called once an element is settled: its slide finished or was cancelled, or it had none. */
	onSettled?: (element: HTMLElement) => void;
	timing?: KeyframeAnimationOptions;
}

/**
 * Slides each element that moved since `was` from its old place to its new one. A slide already
 * running on an element is cancelled first, so a new layout mid-slide starts from where the element
 * is seen. Returns the animations started.
 */
export function flip(
	elements: Iterable<HTMLElement>,
	was: FlipSnapshot,
	{ keyOf, reduce, skip = null, onSettled, timing = FLIP_TIMING }: FlipOptions,
): Animation[] {
	const started: Animation[] = [];
	for (const element of elements) {
		const key = keyOf(element);
		if (key !== undefined && key === skip) continue;
		for (const animation of element.getAnimations?.() ?? []) animation.cancel();
		const old = key === undefined ? undefined : was.get(key);
		const box = element.getBoundingClientRect();
		const dx = old ? old.left - box.left : 0;
		const dy = old ? old.top - box.top : 0;
		if (reduce || typeof element.animate !== "function" || (!dx && !dy)) {
			onSettled?.(element);
			continue;
		}
		const animation = element.animate(
			[{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
			timing,
		);
		if (onSettled) {
			const settled = () => onSettled(element);
			animation.onfinish = settled;
			animation.oncancel = settled;
		}
		started.push(animation);
	}
	return started;
}
