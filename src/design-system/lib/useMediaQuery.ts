import { useSyncExternalStore } from "react";

/** The `lg` breakpoint as a media query: must match `--breakpoint-lg` in styles.css. */
export const LG_QUERY = "(min-width: 72.5rem)";

/**
 * Whether a CSS media query matches, kept in sync as the window changes.
 * Use it only when a component must render different elements (not just
 * different styles) at a breakpoint; for styles, use Tailwind's sm:, md:, lg:.
 */
export function useMediaQuery(query: string): boolean {
	return useSyncExternalStore(
		(onChange) => {
			const media = window.matchMedia(query);
			media.addEventListener("change", onChange);
			return () => media.removeEventListener("change", onChange);
		},
		() => window.matchMedia(query).matches,
		() => false,
	);
}
