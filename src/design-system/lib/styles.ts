import { composeRenderProps } from "react-aria-components";
import { tv } from "./tv";

/**
 * Keyboard focus: a 2px ring in `focus-ring` with a 2px gap, shown only for
 * keyboard focus (React Aria's `data-focus-visible`). Every focusable
 * component includes it.
 */
export const focusRing = tv({
	base: "outline-none data-focus-visible:outline-2 data-focus-visible:outline-solid data-focus-visible:outline-offset-2 data-focus-visible:outline-focus-ring",
});

/**
 * Merges a component's own classes with a caller's `className`, which React
 * Aria allows to be a string or a function of the component's state. The
 * caller's classes win where they conflict; they never replace ours wholesale.
 */
export function composeTailwindRenderProps<T>(
	className: string | ((state: T) => string) | undefined,
	ours: string,
): string | ((state: T) => string) {
	return composeRenderProps(className, (theirs) =>
		tv({ base: ours })({ class: theirs }),
	);
}
