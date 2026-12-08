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
		"fixed inset-0 z-50 bg-scrim",
		"transition-opacity duration-(--motion-panel) ease-standard data-entering:opacity-0 data-exiting:opacity-0",
		"data-exiting:duration-(--motion-hover) data-exiting:ease-exit",
	],
});

/**
 * The sheet: full height on the right, most of a phone's width and at most 24rem,
 * so a strip of the dimmed page stays visible and can be tapped to close it.
 */
const sheet = /* @__PURE__ */ tv({
	base: [
		"fixed inset-y-0 right-0 flex w-11/12 max-w-sm flex-col border-l border-line-neutral bg-surface-elevated text-content-primary shadow-overlay outline-none",
		"transition-transform duration-(--motion-panel) ease-standard data-entering:translate-x-full data-exiting:translate-x-full",
		"data-exiting:duration-(--motion-hover) data-exiting:ease-exit",
		"motion-reduce:data-entering:translate-x-0 motion-reduce:data-exiting:translate-x-0",
	],
});

export interface DrawerProps
	extends Omit<RACDialogProps, "children" | "className">,
		Pick<ModalOverlayProps, "isOpen" | "defaultOpen" | "onOpenChange"> {
	/** The drawer's title, shown at the top and used as its accessible name: "Menu". */
	title: string;
	/** Accessible name of the close button, from the site's wording ("Close"). */
	closeLabel: string;
	/** Adds to the content area's styles, such as a gap. */
	className?: string;
	/** The content. A function receives `close`, for links and buttons that should close the drawer. */
	children: ReactNode | ((opts: { close: () => void }) => ReactNode);
}

/**
 * A sheet that slides in from the right, full height, over the dimmed page: the site's menu on a
 * narrow screen. Focus moves in when it opens, stays inside, and returns to whatever opened it
 * when it closes. Escape, a tap on the dimmed page and the close button close it.
 *
 * **Use it** for navigation and settings that don't fit in the header on a phone: the pages, the
 * language and the display choices. Open it from a `Button` inside React Aria's `DialogTrigger`,
 * or control it with `isOpen` and `onOpenChange`. **Don't use it** for a short task or an
 * explanation (use `Dialog`), for anything needed to understand a result, or on top of another
 * drawer or dialog.
 *
 * **Default variant:** there's one. Always dismissable, with a visible close button.
 *
 * **Good:**
 * ```tsx
 * <DialogTrigger>
 *   <Button variant="tertiary" aria-label={NAV.menu}><Menu /></Button>
 *   <Drawer title={NAV.menu} closeLabel={CONTROLS.close}>{({ close }) => <Pages onNavigate={close} />}</Drawer>
 * </DialogTrigger>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Drawer title="Your take-home pay">{result}</Drawer>   // the result belongs on the page
 * ```
 *
 * **States:**
 * - **Entering and exiting** (`data-entering`, `data-exiting`): the backdrop fades and the sheet
 *   slides in from the right over `--motion-panel`, and out faster. With less motion it only fades.
 * - **Open:** focus is trapped inside; Escape, a tap on the backdrop and the close button close it.
 *
 * The content scrolls inside the sheet; the title and close button stay put. Takes React Aria
 * `Dialog` props (`aria-describedby`, …); `className` adds to the content area.
 */
export function Drawer({
	title,
	closeLabel,
	isOpen,
	defaultOpen,
	onOpenChange,
	className,
	children,
	...props
}: DrawerProps) {
	return (
		<ModalOverlay
			isDismissable
			isOpen={isOpen}
			defaultOpen={defaultOpen}
			onOpenChange={onOpenChange}
			className={overlay()}
		>
			<Modal className={sheet()}>
				<SheetFrame
					{...props}
					title={title}
					closeLabel={closeLabel}
					height="fill"
					className={className}
				>
					{children}
				</SheetFrame>
			</Modal>
		</ModalOverlay>
	);
}
