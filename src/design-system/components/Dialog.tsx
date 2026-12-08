import type { ReactNode } from "react";
import {
	Modal,
	ModalOverlay,
	type ModalOverlayProps,
	type DialogProps as RACDialogProps,
} from "react-aria-components";
import { tv } from "../lib/tv";
import { SheetFrame } from "./SheetFrame";

const overlay = /* @__PURE__ */ tv({
	base: [
		"fixed inset-0 z-50 flex items-end justify-center bg-scrim pt-12",
		"sm:items-center sm:p-(--gutter-page)",
		"transition-opacity duration-(--motion-panel) ease-standard data-entering:opacity-0 data-exiting:opacity-0",
		"data-exiting:duration-(--motion-hover) data-exiting:ease-exit",
	],
});

const modal = /* @__PURE__ */ tv({
	base: [
		"flex max-h-full w-full flex-col rounded-t-sheet border border-line-neutral bg-surface-elevated text-content-primary shadow-overlay outline-none",
		"sm:max-w-lg sm:rounded-card",
		"transition-transform duration-(--motion-panel) ease-standard data-entering:translate-y-8 data-exiting:translate-y-8",
		"sm:data-entering:translate-y-2 sm:data-exiting:translate-y-2",
		"data-exiting:duration-(--motion-hover) data-exiting:ease-exit",
		"motion-reduce:data-entering:translate-y-0 motion-reduce:data-exiting:translate-y-0",
	],
});

export interface DialogProps
	extends Omit<RACDialogProps, "children">,
		Pick<ModalOverlayProps, "isOpen" | "defaultOpen" | "onOpenChange"> {
	/** The dialog's title, shown at the top and used as its accessible name. */
	title: string;
	/** Accessible name of the close button, from the site's wording ("Close"). */
	closeLabel: string;
	/**
	 * Close on a tap outside or on Escape. Turn off only for something that must
	 * be answered, and then put both choices in the content.
	 * @default true
	 */
	isDismissable?: boolean;
	/** The content. A function receives `close`, for buttons that should close the dialog. */
	children: ReactNode | ((opts: { close: () => void }) => ReactNode);
}

/**
 * A window over the page for a short, focused task or a longer explanation,
 * with the page dimmed behind it. On phones it's a bottom sheet; from 600px it's
 * centred. Focus moves in when it opens, stays inside, and returns to whatever
 * opened it when it closes.
 *
 * **Use it** for supporting detail too long for a `Popover`, or a short task
 * that needs the person's full attention. Open it from a `Button` inside React
 * Aria's `DialogTrigger`, or control it with `isOpen` and `onOpenChange`.
 * **Don't use it** for anything needed to understand a result (put that on the
 * page), for navigation, or on top of another dialog: never stack them.
 *
 * **Default variant:** there's one. It's dismissable, with a visible close button.
 *
 * **Good:**
 * ```tsx
 * <DialogTrigger>
 *   <Button variant="tertiary">How is PCB worked out?</Button>
 *   <Dialog title="How PCB is worked out" closeLabel={CONTROLS.close}>…</Dialog>
 * </DialogTrigger>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Dialog title="Your take-home pay">{result}</Dialog>   // the result belongs on the page
 * <Dialog title="Step 1 of 4">…</Dialog>                  // multi-step flows are pages
 * ```
 *
 * **States:**
 * - **Entering and exiting** (`data-entering`, `data-exiting`): the backdrop fades and the sheet slides up over `--motion-panel`. With less motion it only fades.
 * - **Open:** focus is trapped inside; Escape and a tap on the backdrop close it (unless `isDismissable` is false); the close button always does.
 *
 * The content scrolls inside the sheet when it's taller than the screen; the
 * title and close button stay put. Takes React Aria `Dialog` props (`role`,
 * `aria-describedby`, …); `className` adds to the dialog's content area.
 */
export function Dialog({
	title,
	closeLabel,
	isDismissable = true,
	isOpen,
	defaultOpen,
	onOpenChange,
	className,
	children,
	...props
}: DialogProps) {
	return (
		<ModalOverlay
			isDismissable={isDismissable}
			isKeyboardDismissDisabled={!isDismissable}
			isOpen={isOpen}
			defaultOpen={defaultOpen}
			onOpenChange={onOpenChange}
			className={overlay()}
		>
			<Modal className={modal()}>
				<SheetFrame
					{...props}
					title={title}
					closeLabel={closeLabel}
					height="fit"
					className={className}
				>
					{children}
				</SheetFrame>
			</Modal>
		</ModalOverlay>
	);
}
