export type MotionPreference = "device" | "reduced" | "full";

/** Where the motion choice is kept: this browser only (ADR-0002). */
export const motionStorageKey = "petawang-motion";

/**
 * Whether movement should be left out right now: the in-app choice first
 * (`data-motion` on `<html>`), then the device's prefers-reduced-motion. Use it
 * to gate any JavaScript animation; CSS uses the motion-safe: and
 * motion-reduce: variants, which follow the same rule.
 */
export function isMotionReduced(): boolean {
	if (typeof document === "undefined") return true;
	const choice = document.documentElement.getAttribute("data-motion");
	if (choice === "reduced") return true;
	if (choice === "full") return false;
	return typeof window.matchMedia === "function"
		? window.matchMedia("(prefers-reduced-motion: reduce)").matches
		: true;
}

/**
 * Calls `onChange` whenever the answer to `isMotionReduced()` may have changed:
 * the device setting or the in-app choice. Returns a function that stops listening.
 */
export function watchMotionPreference(onChange: () => void): () => void {
	const media = window.matchMedia("(prefers-reduced-motion: reduce)");
	media.addEventListener("change", onChange);
	const observer =
		typeof MutationObserver === "function"
			? new MutationObserver(onChange)
			: undefined;
	observer?.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["data-motion"],
	});
	return () => {
		media.removeEventListener("change", onChange);
		observer?.disconnect();
	};
}
