import { type FormEvent, useEffect, useId, useState } from "react";
import type { Sen, Year } from "#/breakdown";
import { AMOUNT_MAX, amountProblem } from "#/commitments";
import { COMMITMENTS_WORDS } from "#/commitments/words";
import { Button, MoneyField, VisuallyHidden } from "#/design-system";
import { useWords } from "#/site/page-language";
import { TAX_WORDS } from "./words";

/**
 * "Change the figure for {year}" (#291.5): the year's figure, typed from the person's statements,
 * kept for that year only; "Use the Commitments figure" puts it back. A zakat's can be RM 0 (#655).
 */
export function ChangeFigure({
	year,
	figure,
	fromCommitments,
	changed,
	name,
	fromSalary = false,
	canBeZero = false,
	onOverride,
}: {
	year: Year;
	figure: Sen;
	fromCommitments: Sen;
	changed: boolean;
	/** Said first to a screen reader, where the buttons are in a list with others like them. */
	name?: string;
	/** The figure is Salary's, not Commitments'. */
	fromSalary?: boolean;
	/** RM 0 is an answer: it wasn't paid that year. */
	canBeZero?: boolean;
	onOverride: (amount: Sen | null) => void;
}) {
	const { FROM_COMMITMENTS: W, SHEET } = useWords(TAX_WORDS);
	const { ZAKAT } = useWords(COMMITMENTS_WORDS);
	const spoken = name ? <VisuallyHidden>{`${name}: `}</VisuallyHidden> : null;
	const fieldId = useId();
	const changeId = useId();
	const [open, setOpen] = useState(false);
	const [amount, setAmount] = useState<Sen | null>(figure);
	const [tried, setTried] = useState(false);
	// Where focus goes once the form closes or the figure is put back: "Change the figure", which
	// stays in the row, so focus isn't left on the page (CR330-3). Not on the first render.
	const [returning, setReturning] = useState(false);
	const problem = canBeZero && amount === 0 ? null : amountProblem(amount);
	useEffect(() => {
		if (!open && !returning) return;
		const frame = requestAnimationFrame(() => {
			if (open) {
				// The figure is selected, so typing replaces it (QA330-3).
				const field = document.getElementById(fieldId);
				field?.focus();
				if (field instanceof HTMLInputElement) field.select();
			} else {
				document.getElementById(changeId)?.focus();
				setReturning(false);
			}
		});
		return () => cancelAnimationFrame(frame);
	}, [open, returning, fieldId, changeId]);
	const close = () => {
		setOpen(false);
		setReturning(true);
	};
	if (!open)
		return (
			<div className="flex flex-wrap gap-x-4">
				<Button
					id={changeId}
					variant="tertiary"
					className="px-0 text-start"
					onPress={() => {
						setAmount(figure);
						setTried(false);
						setOpen(true);
					}}
				>
					{spoken}
					{W.change(year)}
				</Button>
				{changed ? (
					<Button
						variant="tertiary"
						className="px-0 text-start"
						onPress={() => {
							onOverride(null);
							setReturning(true);
						}}
					>
						{spoken}
						{fromSalary ? ZAKAT.backToSalary : W.reset}
					</Button>
				) : null}
			</div>
		);
	const submit = (event: FormEvent) => {
		event.preventDefault();
		if (problem !== null || amount === null) {
			setTried(true);
			document.getElementById(fieldId)?.focus();
			return;
		}
		onOverride(amount === fromCommitments ? null : amount);
		close();
	};
	return (
		<form
			noValidate
			onSubmit={submit}
			// Escape closes it, as Cancel does (QA330-6).
			onKeyDown={(event) => {
				if (event.key === "Escape") close();
			}}
			className="flex flex-col gap-3"
		>
			<MoneyField
				id={fieldId}
				label={W.changeField(year)}
				description={canBeZero ? W.zero(year) : undefined}
				defaultValue={figure}
				maxValue={AMOUNT_MAX}
				onLiveChange={setAmount}
				onChange={setAmount}
				isInvalid={tried && problem !== null}
				errorMessage={problem === null ? undefined : SHEET.errors[problem]}
				className="max-w-sm"
			/>
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{SHEET.save}</Button>
				<Button variant="secondary" onPress={close}>
					{SHEET.cancel}
				</Button>
			</div>
		</form>
	);
}
