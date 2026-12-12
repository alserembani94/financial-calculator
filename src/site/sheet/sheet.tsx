import { type ReactNode, useEffect, useState } from "react";
import { Dialog, tv } from "#/design-system";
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

/** A tile in the sheet's picker: a whole-width button with its name, then its lines. */
export const pickTile = /* @__PURE__ */ tv({
	extend: focusRing,
	base: [
		"flex w-full cursor-pointer flex-col items-start rounded-card border border-line-neutral p-3 text-start",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:bg-surface-neutral data-pressed:bg-surface-neutral",
	],
});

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
