import { useState } from "react";
import { Button } from "#/design-system";
import { useWords } from "#/site/page-language";
import { SHARED_SALARY_WORDS } from "./words";

/**
 * "Clear saved details" on Salary and Your map, with its inline question (spec #205, story 51;
 * tax relief copy §13): it names what goes, the salary, savings, commitments and tax reliefs
 * (#327), and what you own (#307, a draft in what-you-own-copy.md §17), and what stays, the language and display settings. "Clear saved details" again clears; Keep leaves everything as
 * it was. Inline, as Commitments' Remove asks, not a pop-up (spec #205, story 45). Focus goes to Keep
 * as it asks, and back to Clear saved details after Keep; after clearing, the page moves it to
 * "Cleared from this device".
 */
export function ClearSavedDetails({ onClear }: { onClear: () => void }) {
	const { DEVICE } = useWords(SHARED_SALARY_WORDS);
	const [asking, setAsking] = useState(false);
	const [kept, setKept] = useState(false);
	return asking ? (
		<fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0 pt-1">
			<legend className="mb-2 p-0 text-body">{DEVICE.clearConfirm}</legend>
			<div className="flex flex-wrap gap-2">
				<Button variant="secondary" onPress={onClear}>
					{DEVICE.clear}
				</Button>
				<Button
					autoFocus
					variant="secondary"
					onPress={() => {
						setAsking(false);
						setKept(true);
					}}
				>
					{DEVICE.keep}
				</Button>
			</div>
		</fieldset>
	) : (
		<Button autoFocus={kept} variant="tertiary" onPress={() => setAsking(true)}>
			{DEVICE.clear}
		</Button>
	);
}
