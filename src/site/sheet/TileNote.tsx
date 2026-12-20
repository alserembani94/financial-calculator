// A picker tile's "What is this?" note (#309): a button under the tile, in the tile's own `<li>`,
// that shows or hides a short note right under it. Never inside the tile's button: a button can't
// hold another, or a link. A plain disclosure, as Commitments' CCRIS tags are: the button says
// whether it's open (`aria-expanded`) and names the note it controls, and focus stays on it, so a
// person reads on with the next Tab. Escape isn't caught here: in a sheet it closes the sheet, as
// before.

import { ChevronDown } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { Button } from "#/design-system";

export function TileNote({
	label,
	kind,
	children,
}: {
	/** What the button shows: "What is this?". */
	label: string;
	/**
	 * The tile's kind, as its tile names it: said after `label` for screen readers alone, so the
	 * button's name is "What is this? Bank account", starting with the words shown (WCAG 2.5.3).
	 */
	kind: string;
	/** The note, shown under the button while it's open. */
	children: ReactNode;
}) {
	const [open, setOpen] = useState(false);
	const noteId = useId();
	return (
		<div className="flex flex-col items-start">
			<Button
				variant="tertiary"
				aria-expanded={open}
				aria-controls={open ? noteId : undefined}
				// Its words sit at the top of its 44px target, just under the tile they belong to; the
				// rest of the target reaches down into the gap before the next choice (CR309-7).
				className="group min-h-11 max-w-full items-start px-3 pt-1 text-start text-small"
				data-open={open || undefined}
				onPress={() => setOpen(!open)}
			>
				{/* Its name starts with the words shown, for voice control (WCAG 2.5.3, CR309-1), then
				    names the kind, which the eye gets from the tile beside it (copy §9). */}
				<span>{label}</span>
				<span className="sr-only">{` ${kind}`}</span>
				<ChevronDown
					aria-hidden="true"
					className="text-content-secondary transition-transform duration-(--motion-micro) group-data-open:rotate-180 motion-reduce:transition-none"
				/>
			</Button>
			{open ? (
				<div
					id={noteId}
					// The accent surface, not the neutral one a hovered tile takes, so an open note never
					// looks like a tile under the pointer (QA309-2).
					className="flex w-full min-w-0 flex-col gap-2 rounded-card bg-surface-accent p-3 text-small text-content-primary wrap-anywhere"
				>
					{children}
				</div>
			) : null}
		</div>
	);
}
