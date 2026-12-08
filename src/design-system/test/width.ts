import { act } from "@testing-library/react";
import { vi } from "vitest";

/**
 * As a laptop or a phone: every `min-width` query matches, or none does. `resize` then crosses the
 * width as a window being widened or narrowed would, telling every `useMediaQuery` listening.
 * Undo it with `vi.unstubAllGlobals()`.
 */
export function stubResizableWidth(wide: boolean) {
	let isWide = wide;
	const listeners = new Set<() => void>();
	vi.stubGlobal(
		"matchMedia",
		vi.fn((query: string) => ({
			get matches() {
				return isWide && query.includes("min-width");
			},
			media: query,
			addEventListener: (_: string, listener: () => void) =>
				listeners.add(listener),
			removeEventListener: (_: string, listener: () => void) =>
				listeners.delete(listener),
		})),
	);
	return {
		resize(toWide: boolean) {
			isWide = toWide;
			act(() => {
				for (const listener of listeners) listener();
			});
		},
	};
}
