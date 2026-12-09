import type { Ref } from "react";
import {
	Popover as RACPopover,
	type PopoverProps as RACPopoverProps,
} from "react-aria-components";
import { composeTailwindRenderProps } from "../lib/styles";
import { tv } from "../lib/tv";

const popover = tv({
	base: [
		"rounded-card border border-line-neutral bg-surface-elevated text-content-primary shadow-overlay outline-none",
		"transition-opacity duration-(--motion-panel) ease-standard",
		"data-entering:opacity-0 data-exiting:opacity-0",
		"data-exiting:duration-(--motion-hover) data-exiting:ease-exit",
	],
});

export interface PopoverProps extends RACPopoverProps {
	/**
	 * Gap between the trigger and the popover, in pixels.
	 * @default 8
	 */
	offset?: number;
	/** The panel's element, for a caller that must tell a click inside it from one outside. */
	ref?: Ref<HTMLElement>;
}

/**
 * A floating panel anchored to the control that opened it: a `Select`'s list,
 * or a short explanation. It closes on Escape, on a click outside, and when
 * focus leaves.
 *
 * **Use it** for supporting detail or a short list tied to one control. **Don't
 * use it** for anything people need in order to understand a result, for long
 * content, or for a task with several steps; those belong on the page or in a
 * `Dialog`. Never stack popovers.
 *
 * **Default variant:** there's one. It sizes to its content; give it a width
 * with `className` (`w-80`, or `min-w-(--trigger-width)` to match the trigger).
 *
 * **Good:** `Select` uses it for its list. On its own, wrap it in React Aria's
 * `DialogTrigger` with a trigger and content:
 * ```tsx
 * <DialogTrigger>
 *   <Button variant="tertiary">What is EIS?</Button>
 *   <Popover className="w-80"><Dialog className="p-4 outline-none">…</Dialog></Popover>
 * </DialogTrigger>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Popover>{breakdownTable}</Popover>  // the result belongs on the page
 * ```
 *
 * **States:**
 * - **Entering and exiting** (`data-entering`, `data-exiting`): fades in over `--motion-panel` and out faster, over `--motion-hover` with `ease-exit`. Fades stay with less motion.
 * - **Placement** (`data-placement`): React Aria flips it above the trigger when there's no room below.
 *
 * Light mode has `shadow-overlay`; dark mode has none and relies on the lighter
 * surface and border. Takes every React Aria `Popover` prop (`placement`,
 * `triggerRef`, `isOpen`, `onOpenChange`, …).
 */
export function Popover({ offset = 8, className, ...props }: PopoverProps) {
	return (
		<RACPopover
			offset={offset}
			{...props}
			className={composeTailwindRenderProps(className, popover())}
		/>
	);
}
