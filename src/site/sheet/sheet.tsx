import type { LucideIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Dialog, Icon, tv } from "#/design-system";
import { focusRing } from "#/design-system/lib/styles";
import { useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";

/**
 * The add sheet's frame, as Commitments and Tax relief use it (#288.6): open while it shows the
 * tiles or a form, closed by its close button, Escape or a tap outside.
 */
export function AddSheet({
	isOpen,
	title,
	onClose,
	children,
}: {
	isOpen: boolean;
	title: string;
	onClose: () => void;
	children: ReactNode;
}) {
	const { CONTROLS } = useWords(SITE_WORDS);
	return (
		<Dialog
			isOpen={isOpen}
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			title={title}
			closeLabel={CONTROLS.close}
		>
			{children}
		</Dialog>
	);
}

/**
 * The sheet's picker list, as Commitments and Tax relief use it: one tile under another, each as
 * tall as its own lines, read top to bottom in the order given. Two columns left gaps beside the
 * shorter tile in each row and squeezed the hints into a half-width column; a masonry flow would
 * read down one column, then the next, and lose the order. Its width is the tiles' container: a
 * narrow list (320px at 200% text) puts each tile's icon above its name, so the words keep the
 * whole width.
 */
export function PickList({
	children,
}: {
	/** The tiles, each an `<li>` holding a `pickTile` button. */
	children: ReactNode;
}) {
	return <ul className="@container flex flex-col gap-2">{children}</ul>;
}

/**
 * A tile in the sheet's picker, in a `PickList`: a whole-width button with its icon, then its
 * name and lines in `PickTileBody`.
 */
export const pickTile = /* @__PURE__ */ tv({
	extend: focusRing,
	base: [
		"flex w-full cursor-pointer flex-col items-start gap-2 rounded-card border border-line-neutral p-3 text-start",
		// Beside the name once the list is 16rem wide: rem here is the root's, so 200% text stacks.
		"@3xs:flex-row @3xs:gap-3",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:bg-surface-neutral data-pressed:bg-surface-neutral",
	],
});

/**
 * A picker tile's inside: its icon, decorative beside the name the tile is labelled by, then the
 * name and its lines stacked. The icon helps a person find a kind in the list; the words still say
 * what it is.
 */
export function PickTileBody({
	icon,
	children,
}: {
	/** The kind's Lucide icon, from the picker's own map (`RELIEF_ICONS`, `KIND_ICONS`). */
	icon: LucideIcon;
	/** The name, then its lines, each a `<span>`. */
	children: ReactNode;
}) {
	return (
		<>
			<Icon icon={icon} className="text-content-secondary @3xs:mt-0.5" />
			<span className="flex min-w-0 flex-col gap-1">{children}</span>
		</>
	);
}

/**
 * Where focus goes once the sheet has closed, when what opened it is gone or has moved: call the
 * setter with an element's id. If that element isn't there, the first of `fallbacks` that is takes
 * focus (Add, or the message in its place once a list is full). `fallbacks` should be a constant.
 */
export function useFocusAfterClose(
	isClosed: boolean,
	fallbacks: readonly string[],
): (id: string) => void {
	const [focusTo, setFocusTo] = useState<string | null>(null);
	useEffect(() => {
		if (focusTo === null || !isClosed) return;
		// After the sheet has given focus back, which it does as it closes.
		const frame = requestAnimationFrame(() => {
			const ids = [focusTo, ...fallbacks];
			for (const id of ids) {
				const element = document.getElementById(id);
				if (element) {
					element.focus();
					break;
				}
			}
			setFocusTo(null);
		});
		return () => cancelAnimationFrame(frame);
	}, [focusTo, isClosed, fallbacks]);
	return setFocusTo;
}

/** Focus a form's first field as it opens, after the sheet has placed its own focus. */
export function useFocusOnOpen(id: string) {
	useEffect(() => {
		const frame = requestAnimationFrame(() =>
			document.getElementById(id)?.focus(),
		);
		return () => cancelAnimationFrame(frame);
	}, [id]);
}
