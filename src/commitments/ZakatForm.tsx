// One zakat's form, in the Zakat sheet (#651). It holds, checks and saves what Commitments' other
// forms do (./commitment-form.ts): only its kind is zakat's own.

import { type FormEvent, useState } from "react";
import type { Sen } from "#/design-system";
import { useWords } from "#/site/page-language";
import { useFocusOnOpen } from "#/site/sheet/sheet";
import {
	BackButton,
	NameField,
	RemoveLine,
	SaveButtons,
} from "./CommitmentForm";
import {
	AmountField,
	DueField,
	FIELD_IDS,
	OftenChoice,
} from "./CommitmentFormFields";
import {
	type CommitmentEntry,
	type CommitmentTyped,
	commitmentEntry,
	commitmentProblems,
	openingTyped,
} from "./commitment-form";
import { type Line, OFTEN_CHOICES, type ZakatKind } from "./index";
import { COMMITMENTS_WORDS } from "./words";
import { useZakatName } from "./zakat-name";

const KIND = "otherPayment";

export function ZakatForm({
	kind,
	line,
	month,
	salaryCounts,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	kind: ZakatKind;
	/** The zakat being edited; none when adding. */
	line?: Line;
	month: string;
	/** Salary's zakat a month, when saving this kind means it counts as well (#632); else null. */
	salaryCounts: Sen | null;
	onBack: () => void;
	onCancel: () => void;
	onSave: (entry: CommitmentEntry) => void;
	onRemove: (line: Line) => void;
}) {
	const { FORM, ZAKAT } = useWords(COMMITMENTS_WORDS);
	const nameOf = useZakatName();
	const [typed, setTyped] = useState(() => ({
		...openingTyped(line, month),
		purpose: "zakat" as const,
		// Zakat pendapatan is usually paid each month, the rest once a year (#635).
		...(!line && kind !== "pendapatan" && { often: "yearly" as const }),
	}));
	const change = (part: Partial<CommitmentTyped>) =>
		setTyped((before) => ({ ...before, ...part, purpose: "zakat" }));
	const [tried, setTried] = useState(false);
	const problems = commitmentProblems(KIND, typed);
	const fields = { kind: KIND, typed, change, problems, tried } as const;
	useFocusOnOpen(FIELD_IDS.amount);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const entry = commitmentEntry(KIND, typed, month);
		if (entry && problems.amount === null) {
			onSave({ ...entry, zakatKind: kind });
			return;
		}
		setTried(true);
		document.getElementById(FIELD_IDS.amount)?.focus();
	};

	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			<BackButton
				label={line?.zakatKind ? ZAKAT.back : ZAKAT.backToKinds}
				onPress={onBack}
			/>
			{line?.zakatKind ? (
				<p className="text-small text-content-secondary">{FORM.kindFixed}</p>
			) : null}
			<AmountField
				{...fields}
				hint={kind === "other" ? ZAKAT.otherHint : undefined}
			/>
			<OftenChoice {...fields} choices={OFTEN_CHOICES[KIND] ?? []} />
			<DueField {...fields} month={month} />
			<NameField
				hint={ZAKAT.nameHint}
				value={typed.name}
				onChange={(name) => change({ name })}
			/>
			{salaryCounts === null ? null : (
				<p data-note="salary-counts">{ZAKAT.salaryCounts(salaryCounts)}</p>
			)}
			<SaveButtons editing={line !== undefined} onCancel={onCancel} />
			{line ? (
				<RemoveLine line={line} name={nameOf({ line })} onRemove={onRemove} />
			) : null}
		</form>
	);
}
