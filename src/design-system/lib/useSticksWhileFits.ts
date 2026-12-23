import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { watchFits } from "./fits-window";
import { LG_QUERY, useMediaQuery } from "./useMediaQuery";

/**
 * Whether a block that may stay in view sticks: from `lg`, and only while it fits the window with
 * 2rem above and below it. Taller (large text, a short window, a long result), it scrolls with the
 * page, so none of it is out of reach for good (WCAG 2.4.11). For the page layouts alone
 * (`PageSide`, `TwoColumnResult`), which own the sticking. `watch` goes on the block's `ref`. (It
 * isn't named `ref`: the React Compiler would take the whole object for a ref and not compile.)
 */
export function useSticksWhileFits(sticky: boolean) {
	const wide = useMediaQuery(LG_QUERY);
	const [block, setBlock] = useState<HTMLElement | null>(null);
	const [fits, setFits] = useState(true);
	const may = sticky && wide;
	useEffect(() => {
		if (!block || !may) return;
		return watchFits(block, setFits);
	}, [block, may]);
	const sticks = may && fits;
	// A block that outgrows the window while in use (a picker opened inside it, a short window)
	// stops sticking and goes back to its place in the page, which can be far above the window.
	// If the focus is in it, bring the focused control back into view before the frame is drawn,
	// so the person isn't left looking at the other column (#417).
	const stuck = useRef(sticks);
	useLayoutEffect(() => {
		const was = stuck.current;
		stuck.current = sticks;
		if (!was || sticks || !block) return;
		const focused = document.activeElement;
		if (focused instanceof HTMLElement && block.contains(focused))
			focused.scrollIntoView({ block: "nearest" });
	}, [block, sticks]);
	return { watch: setBlock, sticks };
}
