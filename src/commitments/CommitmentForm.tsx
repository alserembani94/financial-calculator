// A kind's form on Commitments (#218): its layout, focus and Save. What it holds, checks and saves
// is in ./commitment-form.ts, and each group of kinds' fields in ./CommitmentFormFields.tsx (#498).

import { ArrowLeft } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button, TextField } from "#/design-system";
import { NAME_MAX, thisMonth } from "#/site/device-list";
import { useWords } from "#/site/page-language";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import { useFocusOnOpen } from "#/site/sheet/sheet";
import {
	AmountField,
	DueField,
	FIELD_IDS,
	InterestChoice,
	LoanDetails,
	OftenChoice,
	PaymentsLeftField,
	PurposeField,
	StatementField,
} from "./CommitmentFormFields";
import {
	asksDetails,
	type CommitmentEntry,
	type CommitmentTyped,
	commitmentEntry,
	commitmentProblems,
	firstWrong,
	hasLoanDetails,
	openingTyped,
	statementMonths,
} from "./commitment-form";
import { isInterestKind, type Kind, type Line, OFTEN_CHOICES } from "./index";
import { removeLines } from "./remove-notes";
import { COMMITMENTS_WORDS } from "./words";

const NAME_ID = "commitment-name";

/**
 * A kind's form: its one required number first, then the details its kind asks for (#221: a
 * card's statement month, a BNPL plan's payments left and how often, how often insurance and other
 * regular payments are paid, the next month they're due (#638), and what an other payment is for), then an optional name. Editing,
 * the kind is fixed, Save reads "Save changes", and Remove asks inline before it removes (spec
 * #205, story 45: no pop-up, no timed undo).
 */
export function CommitmentForm({
	kind,
	line,
	stillPaying,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	kind: Kind;
	/** The line being edited; none when adding. */
	line?: Line;
	/**
	 * An ended line, to give months or payments left again (#223): the loan details start open, and
	 * focus starts on months left, or payments left for a plan.
	 */
	stillPaying: boolean;
	onBack: () => void;
	onCancel: () => void;
	onSave: (entry: CommitmentEntry) => void;
	onRemove: (line: Line) => void;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const [month] = useState(() => thisMonth());
	const [typed, setTyped] = useState(() => openingTyped(line, month));
	const change = (part: Partial<CommitmentTyped>) =>
		setTyped((before) => ({ ...before, ...part }));
	const [detailsOpen, setDetailsOpen] = useState(
		stillPaying || hasLoanDetails(line),
	);
	// Errors show once Save is pressed, then follow the field as it's typed in.
	const [tried, setTried] = useState(false);
	const problems = commitmentProblems(kind, typed);
	const fields = { kind, typed, change, problems, tried };
	// Both ways into the form, from the picker and from a line, start at the number: after the
	// sheet has placed its own focus, which it does as it opens. An ended line's starts at what's
	// asked again: months left, or a plan's payments left (#223).
	const asked = kind === "bnpl" ? "paymentsLeft" : "monthsLeft";
	useFocusOnOpen(FIELD_IDS[stillPaying ? asked : "amount"]);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const wrong = firstWrong(problems);
		const entry = commitmentEntry(kind, typed, month);
		if (wrong === undefined) {
			if (entry) onSave(entry);
			return;
		}
		setTried(true);
		// A detail to fix opens the details, if they were closed, so its error shows even when an
		// earlier field takes focus (#222). Focus goes to the first, after they've opened.
		if (problems.monthsLeft !== null || problems.owed !== null)
			setDetailsOpen(true);
		const focus = () => document.getElementById(FIELD_IDS[wrong])?.focus();
		if (wrong === "monthsLeft" || wrong === "owed")
			requestAnimationFrame(focus);
		else focus();
	};

	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			{line ? (
				<p className="text-small text-content-secondary">{FORM.kindFixed}</p>
			) : (
				<BackButton label={FORM.back} onPress={onBack} />
			)}
			<AmountField
				{...fields}
				hint={(FORM.hint as Partial<Record<Kind, string>>)[kind]}
			/>
			{kind === "card" ? (
				<StatementField
					{...fields}
					months={statementMonths(month, line?.statement)}
				/>
			) : null}
			{kind === "bnpl" ? <PaymentsLeftField {...fields} /> : null}
			{OFTEN_CHOICES[kind] ? (
				<>
					<OftenChoice {...fields} choices={OFTEN_CHOICES[kind]} />
					<DueField {...fields} month={month} />
				</>
			) : null}
			{kind === "otherPayment" ? <PurposeField {...fields} /> : null}
			{isInterestKind(kind) ? <InterestChoice {...fields} kind={kind} /> : null}
			{asksDetails(kind) ? (
				<LoanDetails
					{...fields}
					isOpen={detailsOpen}
					onOpenChange={setDetailsOpen}
				/>
			) : null}
			<NameField
				hint={FORM.nameHint[kind]}
				value={typed.name}
				onChange={(name) => change({ name })}
			/>
			<SaveButtons editing={line !== undefined} onCancel={onCancel} />
			{line ? (
				<RemoveLine line={line} name={line.name} onRemove={onRemove} />
			) : null}
		</form>
	);
}

/** An arrow back to what came before the form, named for screen readers. */
export function BackButton({
	label,
	onPress,
}: {
	label: string;
	onPress: () => void;
}) {
	return (
		<Button
			variant="tertiary"
			aria-label={label}
			className="-ms-2 min-w-11 self-start px-0 no-underline"
			onPress={onPress}
		>
			<ArrowLeft aria-hidden="true" />
		</Button>
	);
}

/** The person's own name for it, optional. */
export function NameField({
	hint,
	value,
	onChange,
}: {
	hint: string;
	value: string;
	onChange: (name: string) => void;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	return (
		<TextField
			id={NAME_ID}
			label={FORM.name}
			description={hint}
			value={value}
			// Leading spaces don't count towards the limit, typed or pasted (#218).
			onChange={(name) => onChange(name.trimStart().slice(0, NAME_MAX))}
			className="max-w-sm"
		/>
	);
}

/** Save, worded for a new one or a change, and Cancel. */
export function SaveButtons({
	editing,
	onCancel,
}: {
	editing: boolean;
	onCancel: () => void;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	return (
		<div className="flex flex-wrap gap-2">
			<Button type="submit">{editing ? FORM.saveEdit : FORM.saveAdd}</Button>
			<Button variant="secondary" onPress={onCancel}>
				{FORM.cancel}
			</Button>
		</div>
	);
}

/** "Remove this commitment", then the inline question with Remove and Keep. */
export function RemoveLine({
	line,
	name,
	onRemove,
}: {
	line: Line;
	/** What the question calls it; "" for its kind's name. */
	name: string;
	onRemove: (line: Line) => void;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	return (
		<div className="border-t border-line-neutral pt-4">
			<InlineConfirm
				question={FORM.removeConfirm(line.kind, name)}
				notes={() => removeLines(FORM.removeGoes, line)}
				yes={FORM.removeYes}
				keep={FORM.removeKeep}
				onYes={() => onRemove(line)}
				trigger={(ask) => (
					<Button variant="tertiary" className="px-0" {...ask}>
						{FORM.remove}
					</Button>
				)}
			/>
		</div>
	);
}
