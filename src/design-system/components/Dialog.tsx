import { X } from "lucide-react";
import type { ReactNode } from "react";
import {
	Heading,
	Modal,
	ModalOverlay,
	type ModalOverlayProps,
	Button as RACButton,
	Dialog as RACDialog,
	type DialogProps as RACDialogProps,
} from "react-aria-components";
import { focusRing } from "../lib/styles";
import { tv } from "../lib/tv";

const overlay = tv({
	base: [
		"fixed inset-0 z-50 flex items-end justify-center bg-scrim pt-12",
		"sm:items-center sm:p-(--gutter-page)",
		"transition-opacity duration-(--motion-panel) ease-standard data-entering:opacity-0 data-exiting:opacity-0",
		"data-exiting:duration-(--motion-hover) data-exiting:ease-exit",
	],
});

const modal = tv({
	base: [
		"flex max-h-full w-full flex-col rounded-t-sheet border border-line-neutral bg-surface-elevated text-content-primary shadow-overlay outline-none",
		"sm:max-w-lg sm:rounded-card",
		"transition-transform duration-(--motion-panel) ease-standard data-entering:translate-y-8 data-exiting:translate-y-8",
		"sm:data-entering:translate-y-2 sm:data-exiting:translate-y-2",
		"data-exiting:duration-(--motion-hover) data-exiting:ease-exit",
		"motion-reduce:data-entering:translate-y-0 motion-reduce:data-exiting:translate-y-0",
	],
});

const closeButton = tv({
	extend: focusRing,
	base: [
		"-me-2 grid size-11 shrink-0 place-items-center rounded-control text-content-secondary",
		"transition-colors duration-(--motion-hover) ease-standard [&_svg]:size-5",
		"data-hovered:bg-surface-neutral data-hovered:text-content-primary data-pressed:bg-surface-neutral",
	],
});

const body = tv({
	base: "min-h-0 overflow-y-auto px-(--padding-card) pt-2 pb-(--padding-sheet-bottom) text-body text-content-secondary",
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
				<RACDialog
					{...props}
					className="flex max-h-full min-h-0 flex-col outline-none"
				>
					{({ close }) => (
						<>
							<div className="flex items-start justify-between gap-4 px-(--padding-card) pt-(--padding-card)">
								<Heading slot="title" className="pt-2 text-title-sm">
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
							<div className={body({ class: className })}>
								{typeof children === "function"
									? children({ close })
									: children}
							</div>
						</>
					)}
				</RACDialog>
			</Modal>
		</ModalOverlay>
	);
}
