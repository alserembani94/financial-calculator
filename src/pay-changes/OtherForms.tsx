// The forms for an allowance in part of the year and one of Salary's that started late (#581), and
// for a bonus, overtime or commission in one month (#582). What they hold, check and save is in
// ./other-form.ts.

import { useState } from "react";
import type { AllowanceKind, Sen } from "#/breakdown";
import { Link, MoneyField, Radio, RadioGroup } from "#/design-system";
import { AMOUNT_ID, PayFields } from "#/salary/OtherPayFields";
import { otherPayProblem } from "#/salary/other-pay-form";
import { SALARY_WORDS } from "#/salary/words";
import { usePageHref, useWords } from "#/site/page-language";
import { EDIT_HASH } from "#/site/SiteHeader";
import { useFocusOnOpen } from "#/site/sheet/sheet";
import type { FormProps } from "./ChangeSheet";
import { type Allowance, type Month, noPay } from "./changes";
import {
	ChangeForm,
	focusMonth,
	MonthSelect,
	NEW_ID,
	useFocusMonthOnOpen,
} from "./FormParts";
import {
	canStart,
	monthsProblem,
	type OnceKind,
	onceMonthProblem,
	onceProblem,
	openingPart,
	type PartTyped,
	partFromTyped,
	unpaidFromTyped,
	unpaidProblem,
} from "./other-form";
import { changesFrom, type Entry } from "./storage";
import { PAY_CHANGES_WORDS } from "./words";
import { YearBlocks } from "./YearBlocks";
import { paidRuns, stretches } from "./year";

const FIRST_ID = "pay-change-first";
const LAST_ID = "pay-change-last";

/** The question before a change goes; none when adding. */
function useRemove(
	what: string,
	from: Month | undefined,
	to: Month | undefined,
	onYes?: () => void,
) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	return onYes && from && to
		? {
				label: SHEET.removeOther,
				question: SHEET.removeOtherConfirm(what, from, to),
				onYes,
			}
		: undefined;
}

export function PartForm({
	kind,
	entry,
	year,
	back,
	onCancel,
	onSave,
	onRemove,
}: FormProps & {
	kind: AllowanceKind;
	entry?: Extract<Entry, { type: "part" }>;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const { otherPayName } = useWords(SALARY_WORDS);
	const [typed, setTyped] = useState(() => openingPart(kind, entry));
	const change = (part: Partial<PartTyped>) =>
		setTyped((before) => ({ ...before, ...part }));
	const [tried, setTried] = useState(false);
	useFocusOnOpen(AMOUNT_ID);
	const remove = useRemove(
		entry ? otherPayName(entry.item) : "",
		entry?.from,
		entry?.to,
		onRemove,
	);
	const wrong = monthsProblem(typed);
	const submit = () => {
		if (partFromTyped(kind, typed, 1))
			return onSave((_, id) => partFromTyped(kind, typed, id));
		setTried(true);
		if (otherPayProblem(typed.amount))
			document.getElementById(AMOUNT_ID)?.focus();
		else focusMonth(typed.from === null ? FIRST_ID : LAST_ID);
	};
	return (
		<ChangeForm
			back={back}
			remove={remove}
			onSubmit={submit}
			onCancel={onCancel}
		>
			<PayFields
				kind={kind}
				typed={typed}
				year={year}
				tried={tried}
				help={{ taxed: SHEET.taxedHelp(kind, year), name: SHEET.nameHelp }}
				onChange={change}
			/>
			<MonthSelect
				id={FIRST_ID}
				label={SHEET.firstMonth}
				value={typed.from}
				error={
					tried && typed.from === null ? SHEET.monthsErrors.empty : undefined
				}
				onChange={(from) => change({ from })}
			/>
			<MonthSelect
				id={LAST_ID}
				label={SHEET.lastMonth}
				value={typed.to}
				error={
					wrong && (typed.to !== null || tried)
						? SHEET.monthsErrors[wrong]
						: undefined
				}
				onChange={(to) => change({ to })}
			/>
		</ChangeForm>
	);
}

/** Months with no pay at all, anywhere in the year (#593). */
export function UnpaidForm({
	entry,
	details,
	others,
	back,
	onCancel,
	onSave,
	onRemove,
}: FormProps & { entry?: Extract<Entry, { type: "unpaid" }> }) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const [from, setFrom] = useState<Month | null>(entry?.from ?? null);
	const [to, setTo] = useState<Month | null>(entry?.to ?? null);
	const [tried, setTried] = useState(false);
	useFocusMonthOnOpen(FIRST_ID);
	const wrong = unpaidProblem({ from, to }, others, details);
	const typed = unpaidFromTyped(
		{ from, to },
		others,
		entry?.id ?? NEW_ID,
		details,
	);
	const changes = typed && changesFrom([...others, typed], details);
	const submit = () => {
		if (typed)
			return onSave((now, id) =>
				unpaidFromTyped({ from, to }, now, id, details),
			);
		setTried(true);
		focusMonth(from === null ? FIRST_ID : LAST_ID);
	};
	return (
		<ChangeForm
			back={back}
			remove={
				entry && onRemove
					? {
							label: SHEET.removeOther,
							question: SHEET.removeUnpaidConfirm(entry.from, entry.to),
							onYes: onRemove,
						}
					: undefined
			}
			onSubmit={submit}
			onCancel={onCancel}
		>
			{/* With RM0 on Salary, there's no salary to come back to (#596). */}
			{noPay(details) ? null : <p className="text-body">{SHEET.unpaidHelp}</p>}
			<MonthSelect
				id={FIRST_ID}
				label={SHEET.firstMonth}
				value={from}
				error={tried && from === null ? SHEET.unpaidErrors.empty : undefined}
				onChange={setFrom}
			/>
			<MonthSelect
				id={LAST_ID}
				label={SHEET.lastMonth}
				value={to}
				error={
					wrong && (to !== null || tried)
						? SHEET.unpaidErrors[wrong]
						: undefined
				}
				onChange={setTo}
			/>
			{changes ? (
				<YearBlocks list={paidRuns(stretches(details, changes), changes)} />
			) : null}
		</ChangeForm>
	);
}

/** When one of Salary's allowances started: its amount and answers stay on Salary. */
export function StartForm({
	entry,
	details,
	others,
	back,
	onCancel,
	onSave,
	onRemove,
}: FormProps & { entry?: Extract<Entry, { type: "start" }> }) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const { otherPayName } = useWords(SALARY_WORDS);
	const href = usePageHref();
	const left = canStart(details, others);
	const [picked, setPicked] = useState(entry?.item ?? left[0]?.id);
	const [from, setFrom] = useState<Month | null>(entry?.from ?? null);
	const [tried, setTried] = useState(false);
	useFocusMonthOnOpen(FIRST_ID);
	const item: Allowance | undefined = left.find(({ id }) => id === picked);
	const remove = useRemove(
		item ? otherPayName(item) : "",
		entry?.from,
		12,
		onRemove,
	);
	if (!item) return null;
	const [before, link, after] = SHEET.startAmount(item.amount);
	const submit = () => {
		if (from === null) {
			setTried(true);
			return focusMonth(FIRST_ID);
		}
		onSave((now, id) =>
			canStart(details, now).some((each) => each.id === item.id)
				? { type: "start", id, item: item.id, kind: item.kind, from }
				: null,
		);
	};
	return (
		<ChangeForm
			back={back}
			remove={remove}
			onSubmit={submit}
			onCancel={onCancel}
		>
			{left.length > 1 && !entry ? (
				<RadioGroup
					label={SHEET.which}
					value={String(item.id)}
					onChange={(id) => setPicked(Number(id))}
				>
					{left.map((each) => (
						<Radio key={each.id} value={String(each.id)}>
							{otherPayName(each)}
						</Radio>
					))}
				</RadioGroup>
			) : (
				<p className="text-body font-semibold">{otherPayName(item)}</p>
			)}
			<p className="text-body">
				{before}
				<Link href={href(`/salary${EDIT_HASH}`)}>{link}</Link>
				{after}
			</p>
			<MonthSelect
				id={FIRST_ID}
				label={SHEET.startMonth}
				value={from}
				from={2}
				error={tried && from === null ? SHEET.monthsErrors.empty : undefined}
				onChange={setFrom}
			/>
		</ChangeForm>
	);
}

export function OnceForm({
	kind,
	entry,
	details,
	others,
	back,
	onCancel,
	onSave,
	onRemove,
}: FormProps & { kind: OnceKind; entry?: Extract<Entry, { type: "once" }> }) {
	const { SHEET, LIST } = useWords(PAY_CHANGES_WORDS);
	const [amount, setAmount] = useState<Sen | null>(entry?.amount ?? null);
	const [month, setMonth] = useState<Month | null>(entry?.month ?? null);
	const [tried, setTried] = useState(false);
	useFocusOnOpen(AMOUNT_ID);
	const remove = useRemove(
		LIST.once[kind],
		entry?.month,
		entry?.month,
		onRemove,
	);
	const amountWrong = onceProblem(kind, amount);
	const monthWrong = onceMonthProblem(kind, month, others, details);
	const usual = details.otherPay.find((pay) => pay.kind === kind)?.amount ?? 0;
	const submit = () => {
		if (amount !== null && month !== null && !amountWrong && !monthWrong)
			return onSave((now, id) =>
				onceMonthProblem(kind, month, now, details)
					? null
					: { type: "once", id, kind, amount, month },
			);
		setTried(true);
		if (amountWrong) document.getElementById(AMOUNT_ID)?.focus();
		else focusMonth(FIRST_ID);
	};
	return (
		<ChangeForm
			back={back}
			remove={remove}
			onSubmit={submit}
			onCancel={onCancel}
		>
			<MoneyField
				id={AMOUNT_ID}
				label={SHEET.onceAmount[kind]}
				description={SHEET.onceHelp(kind, usual)}
				defaultValue={amount ?? undefined}
				onLiveChange={setAmount}
				onChange={setAmount}
				isInvalid={tried && amountWrong !== null}
				errorMessage={amountWrong ? SHEET.onceErrors[amountWrong] : undefined}
				className="max-w-sm"
			/>
			<MonthSelect
				id={FIRST_ID}
				label={SHEET.onceMonth}
				value={month}
				error={
					monthWrong && (month !== null || tried)
						? SHEET.onceMonthErrors[monthWrong]
						: undefined
				}
				onChange={setMonth}
			/>
		</ChangeForm>
	);
}
