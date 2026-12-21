import { type ReactNode, useId, useState } from "react";
import { Button } from "#/design-system";

/** What the trigger needs: focus back on it after Keep, and the press that asks. */
export interface ConfirmTrigger {
	autoFocus: boolean;
	onPress: () => void;
}

/**
 * A remove that asks inline first (spec #205, story 45: no pop-up, no timed undo): the trigger,
 * then in its place the question with Yes and Keep. Focus goes to Keep as the question opens, and
 * back to the trigger after Keep. Commitments' line, ended line and Remove all, and Tax relief's
 * entry share it, each with its own words.
 */
export function InlineConfirm({
	question,
	yes,
	keep,
	onYes,
	trigger,
	notes,
	className,
}: {
	question: string;
	/**
	 * Lines under the question, read as it opens and announced with it: what else the remove
	 * changes, only the parts that apply (Commitments' line, #437). None or empty: the question alone.
	 */
	notes?: () => readonly string[];
	yes: string;
	keep: string;
	onYes: () => void;
	/** The button (or buttons) shown before asking; call `onPress` to ask. */
	trigger: (props: ConfirmTrigger) => ReactNode;
	/** Added to the question's fieldset. */
	className?: string;
}) {
	const [asking, setAsking] = useState(false);
	const [kept, setKept] = useState(false);
	const [shown, setShown] = useState<readonly string[]>([]);
	const notesId = useId();
	return asking ? (
		<fieldset
			aria-describedby={shown.length > 0 ? notesId : undefined}
			className={`m-0 flex min-w-0 flex-col gap-2 border-0 p-0 ${className ?? ""}`}
		>
			<legend className="mb-2 p-0 text-body font-semibold wrap-break-word">
				{question}
			</legend>
			{shown.length > 0 ? (
				<div
					id={notesId}
					className="mb-2 flex flex-col gap-1 text-small text-content-primary wrap-break-word"
					data-note="remove-notes"
				>
					{shown.map((note) => (
						<p key={note}>{note}</p>
					))}
				</div>
			) : null}
			<div className="flex flex-wrap gap-2">
				<Button variant="secondary" onPress={onYes}>
					{yes}
				</Button>
				<Button
					autoFocus
					variant="secondary"
					onPress={() => {
						setAsking(false);
						setKept(true);
					}}
				>
					{keep}
				</Button>
			</div>
		</fieldset>
	) : (
		trigger({
			autoFocus: kept,
			onPress: () => {
				setShown(notes?.() ?? []);
				setAsking(true);
			},
		})
	);
}
