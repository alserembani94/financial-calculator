import { X } from "lucide-react";
import type { ReactNode } from "react";
import {
	Heading,
	Button as RACButton,
	Dialog as RACDialog,
	type DialogProps as RACDialogProps,
} from "react-aria-components";
import { focusRing } from "../lib/styles";
import { tv } from "../lib/tv";

const frame = /* @__PURE__ */ tv({
	base: "flex min-h-0 flex-col outline-none",
	variants: {
		/** `fit`: as tall as its content, up to the window (Dialog). `fill`: the sheet's full height (Drawer). */
		height: { fit: "max-h-full", fill: "flex-1" },
	},
});

const closeButton = /* @__PURE__ */ tv({
	extend: focusRing,
	base: [
		"-me-2 grid size-11 shrink-0 place-items-center rounded-control text-content-secondary",
		"transition-colors duration-(--motion-hover) ease-standard [&_svg]:size-5",
		"data-hovered:bg-surface-neutral data-hovered:text-content-primary data-pressed:bg-surface-neutral",
	],
});

/**
 * The scrolling content area. `relative`, so a radio's visually hidden input is placed inside it
 * and Tab scrolls to it (QA122-1). Its scroll padding keeps a whole 44px control in view when the
 * browser scrolls a focused input into view: React Aria's input is 1px at the top of its label, so
 * without it the label could end below the window (#224, once the drawer grew past 667px).
 */
const body = /* @__PURE__ */ tv({
	base: "relative min-h-0 scroll-py-12 overflow-y-auto px-(--padding-card) pt-2 pb-(--padding-sheet-bottom) text-body text-content-secondary",
	variants: { height: { fit: "", fill: "flex-1" } },
});

interface SheetFrameProps extends Omit<RACDialogProps, "children"> {
	title: string;
	closeLabel: string;
	height: "fit" | "fill";
	/** Adds to the content area's styles (not the dialog's), as both callers document. */
	className?: RACDialogProps["className"];
	children: ReactNode | ((opts: { close: () => void }) => ReactNode);
}

/**
 * Internal: what `Dialog` and `Drawer` share inside their `Modal`. The React Aria dialog with the
 * title, the close button (an X), and the scrolling content area that gets `close`. Not exported
 * from the design system: use `Dialog` or `Drawer`.
 */
export function SheetFrame({
	title,
	closeLabel,
	height,
	className,
	children,
	...props
}: SheetFrameProps) {
	return (
		<RACDialog {...props} className={frame({ height })}>
			{({ close }) => (
				<>
					<div className="flex items-start justify-between gap-4 px-(--padding-card) pt-(--padding-card)">
						<Heading
							slot="title"
							className="min-w-0 pt-2 text-title-sm wrap-break-word"
						>
							{title}
						</Heading>
						<RACButton
							slot="close"
							aria-label={closeLabel}
							className={closeButton()}
						>
							<X aria-hidden="true" />
						</RACButton>
					</div>
					<div className={body({ height, class: className })}>
						{typeof children === "function" ? children({ close }) : children}
					</div>
				</>
			)}
		</RACDialog>
	);
}
