// One zakat's form, in the Zakat sheet (#651). It holds, checks and saves what Commitments' other
// forms do (./commitment-form.ts): only its kind is zakat's own.

import { type FormEvent, useState } from "react";
import { Button, Link, Radio, RadioGroup, type Sen } from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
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
	OFTEN_ID,
	OftenChoice,
} from "./CommitmentFormFields";
import {
	type CommitmentEntry,
	type CommitmentTyped,
	commitmentEntry,
	commitmentProblems,
	openingTyped,
} from "./commitment-form";
import {
	type Line,
	nextDue,
	OFTEN_CHOICES,
	type SalaryPaid,
	ZAKAT_PAID,
	type ZakatKind,
	type ZakatPaid,
} from "./index";
import { COMMITMENTS_WORDS } from "./words";
import { useZakatName } from "./zakat-name";

const KIND = "otherPayment";
export const PAID_ID = "zakat-paid";

/** "How is it paid?" (#626), for one zakat: a line's in its form, or Salary's. */
export function PaidChoice({
	paid,
	onPaid,
	isInvalid,
}: {
	paid: ZakatPaid | null;
	onPaid: (paid: ZakatPaid) => void;
	isInvalid?: boolean;
}) {
	const { ZAKAT } = useWords(COMMITMENTS_WORDS);
	return (
		<RadioGroup
			id={PAID_ID}
			label={ZAKAT.paid.question}
			value={paid}
			onChange={(value) => onPaid(value as ZakatPaid)}
			isInvalid={isInvalid}
			errorMessage={ZAKAT.paid.error}
		>
			{ZAKAT_PAID.map((each) => (
				<Radio key={each} value={each}>
					{ZAKAT.paid[each]}
				</Radio>
			))}
		</RadioGroup>
	);
}

/**
 * How often Salary's zakat is paid, when the person pays it (#657): every month or once a year, with
 * the month it's due. Each answer is kept as it's given, as how it's paid is.
 */
export function SalaryOften({
	paid,
	onPaid,
	month,
}: {
	paid: SalaryPaid;
	onPaid: (paid: SalaryPaid) => void;
	month: string;
}) {
	const { FORM, ZAKAT } = useWords(COMMITMENTS_WORDS);
	const yearly = typeof paid === "object";
	return (
		<>
			<RadioGroup
				id={OFTEN_ID}
				label={FORM.often.label}
				value={yearly ? "yearly" : "monthly"}
				onChange={(value) =>
					onPaid(
						value === "yearly" ? { paid: "self", often: "yearly" } : "self",
					)
				}
			>
				{(["monthly", "yearly"] as const).map((each) => (
					<Radio key={each} value={each}>
						{FORM.often.byMonths[each]}
					</Radio>
				))}
			</RadioGroup>
			{yearly ? (
				<DueField
					typed={{ often: "yearly", nextDue: nextDue(paid, month) }}
					change={({ nextDue: due }) =>
						onPaid({
							paid: "self",
							often: "yearly",
							...(due && { nextDue: due }),
						})
					}
					month={month}
					hint={ZAKAT.islamic}
				/>
			) : null}
		</>
	);
}

export function ZakatForm({
	kind,
	line,
	month,
	salaryCounts,
	salaryZakat,
	onUseSalary,
	ownCount,
	backLabel,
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
	/** Salary's zakat a month: 0 under the nisab, null with its option off or no salary. */
	salaryZakat: Sen | null;
	/** Removes what was typed in place of Salary's, so Salary's counts again; null if it wouldn't. */
	onUseSalary: (() => void) | null;
	/** How many that would remove: from two, it asks first. */
	ownCount: number;
	/** Names where `onBack` goes, for screen readers. */
	backLabel: string;
	onBack: () => void;
	onCancel: () => void;
	onSave: (entry: CommitmentEntry) => void;
	onRemove: (line: Line) => void;
}) {
	const { FORM, ZAKAT } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const nameOf = useZakatName();
	const [typed, setTyped] = useState(() => ({
		...openingTyped(line, month),
		purpose: "zakat" as const,
		// Zakat pendapatan is usually paid each month, the rest once a year (#635).
		...(!line && kind !== "pendapatan" && { often: "yearly" as const }),
	}));
	const change = (part: Partial<CommitmentTyped>) =>
		setTyped((before) => ({ ...before, ...part, purpose: "zakat" }));
	const asksPaid = kind !== "fitrah";
	// Most is paid by the person; zakat pendapatan is as likely to come from salary, so it's asked.
	const [paid, setPaid] = useState<ZakatPaid | null>(
		line?.zakatPaid ?? (kind === "pendapatan" ? null : "self"),
	);
	const unpaid = asksPaid && paid === null;
	const [tried, setTried] = useState(false);
	const problems = commitmentProblems(KIND, typed);
	const fields = { kind: KIND, typed, change, problems, tried } as const;
	useFocusOnOpen(FIELD_IDS.amount);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const entry = commitmentEntry(KIND, typed, month);
		if (entry && problems.amount === null && !unpaid) {
			onSave({
				...entry,
				zakatKind: kind,
				...(asksPaid && paid && { zakatPaid: paid }),
			});
			return;
		}
		setTried(true);
		if (problems.amount === null)
			document.getElementById(PAID_ID)?.querySelector("input")?.focus();
		else document.getElementById(FIELD_IDS.amount)?.focus();
	};

	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			<BackButton label={backLabel} onPress={onBack} />
			{line?.zakatKind ? (
				<p className="text-small text-content-secondary">{FORM.kindFixed}</p>
			) : null}
			<AmountField
				{...fields}
				hint={kind === "other" ? ZAKAT.otherHint : undefined}
			/>
			<OftenChoice {...fields} choices={OFTEN_CHOICES[KIND] ?? []} />
			<DueField
				typed={typed}
				change={change}
				month={month}
				hint={typed.often === "yearly" ? ZAKAT.islamic : undefined}
			/>
			{asksPaid ? (
				<PaidChoice paid={paid} onPaid={setPaid} isInvalid={tried && unpaid} />
			) : null}
			<NameField
				hint={ZAKAT.nameHint}
				value={typed.name}
				onChange={(name) => change({ name })}
			/>
			{salaryCounts === null ? null : (
				<p data-note="salary-counts">{ZAKAT.salaryCounts(salaryCounts)}</p>
			)}
			{kind !== "pendapatan" ? null : salaryZakat === null ? (
				<p>
					{/* Inline, so its long Malay word can break on a narrow screen with large text. */}
					<Link href={href("/salary")} className="inline wrap-break-word">
						{ZAKAT.estimate}
					</Link>
				</p>
			) : salaryZakat > 0 ? (
				<div className="flex flex-col items-start gap-2">
					<p data-note="replaces-salary">{ZAKAT.replaces(salaryZakat)}</p>
					{onUseSalary === null ? null : ownCount > 1 ? (
						<InlineConfirm
							question={ZAKAT.backToSalaryConfirm(ownCount)}
							yes={ZAKAT.backToSalary}
							keep={ZAKAT.keepOwn}
							onYes={onUseSalary}
							trigger={(ask) => (
								<Button variant="secondary" {...ask}>
									{ZAKAT.backToSalary}
								</Button>
							)}
						/>
					) : (
						<Button variant="secondary" onPress={onUseSalary}>
							{ZAKAT.backToSalary}
						</Button>
					)}
				</div>
			) : null}
			<SaveButtons editing={line !== undefined} onCancel={onCancel} />
			{line ? (
				<RemoveLine line={line} name={nameOf({ line })} onRemove={onRemove} />
			) : null}
		</form>
	);
}
