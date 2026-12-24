import { type RefObject, useEffect, useState } from "react";

/**
 * Whether an element's content is wider than it, so it scrolls sideways: now, and whenever either
 * changes size. A box that scrolls must take focus and have a name, so a keyboard can reach the
 * rest of it (WCAG 2.1.1, #525); one that doesn't scroll must not add a stop on the way.
 */
export function useScrollsSideways(ref: RefObject<HTMLElement | null>) {
	const [scrolls, setScrolls] = useState(false);
	useEffect(() => {
		const box = ref.current;
		if (!box) return;
		const measure = () =>
			setScrolls(
				box.scrollWidth > box.clientWidth &&
					getComputedStyle(box).overflowX === "auto",
			);
		measure();
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(measure);
		observer.observe(box);
		for (const child of box.children) observer.observe(child);
		return () => observer.disconnect();
	}, [ref]);
	return scrolls;
}
