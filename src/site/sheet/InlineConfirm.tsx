import { type ReactNode, useState } from "react";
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
	className,
}: {
	question: string;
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
	return asking ? (
		<fieldset
			className={`m-0 flex min-w-0 flex-col gap-2 border-0 p-0 ${className ?? ""}`}
		>
			<legend className="mb-2 p-0 text-body font-semibold wrap-break-word">
				{question}
			</legend>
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
		trigger({ autoFocus: kept, onPress: () => setAsking(true) })
	);
}
