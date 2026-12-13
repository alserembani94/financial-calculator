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
	name,
	children,
}: {
	/** What the button shows: "What is this?". */
	label: string;
	/** Its name for screen readers, naming the tile's kind: "What is Bank account?". */
	name: string;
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
				className="group min-h-11 max-w-full px-3 text-start text-small"
				data-open={open || undefined}
				onPress={() => setOpen(!open)}
			>
				{/* Its name is the kind's, from its words: screen readers read `name`, and everyone else
				    sees `label`, which needs the tile beside it (copy §9). */}
				<span aria-hidden="true">{label}</span>
				<span className="sr-only">{name}</span>
				<ChevronDown
					aria-hidden="true"
					className="text-content-secondary transition-transform duration-(--motion-micro) group-data-open:rotate-180 motion-reduce:transition-none"
				/>
			</Button>
			{open ? (
				<div
					id={noteId}
					className="flex w-full min-w-0 flex-col gap-2 rounded-card bg-surface-neutral p-3 text-small text-content-primary wrap-anywhere"
				>
					{children}
				</div>
			) : null}
		</div>
	);
}
