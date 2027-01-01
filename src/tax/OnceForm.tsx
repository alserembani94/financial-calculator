// The form for zakat paid once in the year (#656): its kind, the amount, how it was paid, a name.

import { ArrowLeft } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import type { Sen, Year } from "#/breakdown";
import { AMOUNT_MAX, amountProblem, type ZakatPaid } from "#/commitments";
import { COMMITMENTS_WORDS } from "#/commitments/words";
import { PAID_ID, PaidChoice } from "#/commitments/ZakatForm";
import {
	Button,
	Link,
	MoneyField,
	Radio,
	RadioGroup,
	TextField,
} from "#/design-system";
import { cleanName, NAME_MAX } from "#/site/device-list";
import { usePageHref, useWords } from "#/site/page-language";
import { useOnceKindName } from "./entry-names";
import { asksPaid, ONCE_KINDS, type OnceKind } from "./ids";
import { RemoveEntry } from "./ReliefForm";
import type { ZakatEntry } from "./storage";
import { TAX_WORDS } from "./words";

/** What the form hands back on Save. */
export type OnceTyped = Omit<ZakatEntry, "id" | "relief">;

const KIND_NAME = "zakat-once-kind";
const AMOUNT_ID = "zakat-once-amount";

/** Focuses a group of choices as arrow keys would: the chosen one, or the first. */
const focusChoice = (group: string) =>
	(
		document.querySelector<HTMLInputElement>(`${group} input:checked`) ??
		document.querySelector<HTMLInputElement>(`${group} input`)
	)?.focus();

export function OnceForm({
	year,
	entry,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	year: Year;
	/** The zakat being edited; none when adding. */
	entry?: ZakatEntry;
	onBack: () => void;
	onCancel: () => void;
	onSave: (typed: OnceTyped) => void;
	onRemove: (entry: ZakatEntry) => void;
}) {
	const { SHEET, ZAKAT_ONCE } = useWords(TAX_WORDS);
	const { ZAKAT } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const kindName = useOnceKindName();
	const [kind, setKind] = useState<OnceKind | null>(entry?.zakatKind ?? null);
	const [amount, setAmount] = useState<Sen | null>(entry?.amount ?? null);
	// Most is paid by the person, as in Commitments' form; one saved without an answer is asked.
	const [paid, setPaid] = useState<ZakatPaid | null>(
		entry ? (entry.zakatPaid ?? null) : "self",
	);
	const [name, setName] = useState(entry?.name ?? "");
	const [tried, setTried] = useState(false);
	const wrongAmount = amountProblem(amount);
	const asked = kind !== null && asksPaid(kind);
	const unpaid = asked && paid === null;
	// At the form's first field once the sheet has placed its own focus, as a relief's form is.
	useEffect(() => {
		const frame = requestAnimationFrame(() => focusChoice(`#${KIND_NAME}`));
		return () => cancelAnimationFrame(frame);
	}, []);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		if (kind && amount !== null && wrongAmount === null && !unpaid)
			return onSave({
				amount,
				name: cleanName(name),
				zakatKind: kind,
				...(asked && paid && { zakatPaid: paid }),
			});
		setTried(true);
		if (!kind) focusChoice(`#${KIND_NAME}`);
		else if (wrongAmount !== null) document.getElementById(AMOUNT_ID)?.focus();
		else focusChoice(`#${PAID_ID}`);
	};

	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			{entry ? null : (
				<>
					<Button
						variant="tertiary"
						aria-label={SHEET.back}
						className="-ms-2 min-w-11 self-start px-0 no-underline"
						onPress={onBack}
					>
						<ArrowLeft aria-hidden="true" />
					</Button>
					<p className="text-small" data-note="zakat-regular">
						{ZAKAT_ONCE.regular.start}{" "}
						{/* Inline, so a long Malay word can break on a narrow screen with large text. */}
						<Link
							href={href("/commitments")}
							className="inline wrap-break-word"
						>
							{ZAKAT_ONCE.regular.link}
						</Link>
					</p>
				</>
			)}
			<RadioGroup
				id={KIND_NAME}
				label={ZAKAT.which}
				value={kind}
				onChange={(chosen) =>
					setKind(ONCE_KINDS.find((each) => each === chosen) ?? null)
				}
				isInvalid={tried && kind === null}
				errorMessage={SHEET.errors.kind}
			>
				{ONCE_KINDS.map((each) => (
					<Radio key={each} value={each}>
						{kindName(each)}
					</Radio>
				))}
			</RadioGroup>
			<MoneyField
				id={AMOUNT_ID}
				label={SHEET.amount(year)}
				description={
					kind === "asnb"
						? ZAKAT_ONCE.asnbHint
						: kind === "other"
							? ZAKAT.otherHint
							: undefined
				}
				defaultValue={entry?.amount}
				maxValue={AMOUNT_MAX}
				onLiveChange={setAmount}
				onChange={setAmount}
				isInvalid={tried && wrongAmount !== null}
				errorMessage={
					wrongAmount === null ? undefined : SHEET.errors[wrongAmount]
				}
				className="max-w-sm"
			/>
			{asked ? (
				<PaidChoice paid={paid} onPaid={setPaid} isInvalid={tried && unpaid} />
			) : null}
			<TextField
				label={SHEET.name}
				description={ZAKAT.nameHint}
				value={name}
				// Leading spaces don't count towards the limit, typed or pasted, as on Commitments.
				onChange={(typed) => setName(typed.trimStart().slice(0, NAME_MAX))}
				className="max-w-sm"
			/>
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{entry ? SHEET.saveChanges : SHEET.save}</Button>
				<Button variant="secondary" onPress={onCancel}>
					{SHEET.cancel}
				</Button>
			</div>
			{entry ? (
				<RemoveEntry entry={entry} year={year} onRemove={onRemove} />
			) : (
				<div className="flex flex-col gap-2 border-t border-line-neutral pt-4 text-small text-content-secondary">
					<p data-note="zakat-kwsp">{ZAKAT_ONCE.kwsp}</p>
					<p data-note="zakat-tabung-haji">{ZAKAT_ONCE.tabungHaji}</p>
				</div>
			)}
		</form>
	);
}
