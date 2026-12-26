// The form for an earlier or a later salary (#578), and what another employer pays (#580). What it
// holds, checks and saves is in ./change-form.ts.

import { useId, useState } from "react";
import { type Details, varies } from "#/breakdown";
import {
	Checkbox,
	formatRinggit,
	Link,
	MoneyField,
	Radio,
	RadioGroup,
	SelectItem,
} from "#/design-system";
import { SALARY_WORDS } from "#/salary/words";
import { usePageHref, useWords } from "#/site/page-language";
import { EDIT_HASH } from "#/site/SiteHeader";
import { useFocusOnOpen } from "#/site/sheet/sheet";
import type { FormProps } from "./ChangeSheet";
import {
	type EntryType,
	entryFromTyped,
	extraProblem,
	type MonthProblem,
	monthProblem,
	NEXT_YEAR,
	openingTyped,
	payProblem,
	type Typed,
} from "./change-form";
import { ChangeForm, focusMonth, MonthSelect, NEW_ID } from "./FormParts";
import { changesFrom, type Entry, type SalaryEntry } from "./storage";
import { PAY_CHANGES_WORDS } from "./words";
import { YearBlocks } from "./YearBlocks";
import { paidRuns, type Stretch, stretches } from "./year";

const PAY_ID = "pay-change-pay";
const MONTH_ID = "pay-change-month";
const EXTRA_ID = "pay-change-extra";

/** The months a salary covers, among the others: null while the month isn't usable. */
function placed(
	type: EntryType,
	month: number,
	id: number,
	others: readonly Entry[],
	details: Details,
	/** While it isn't typed, anything but RM0, which has a meaning. */
	pay = 1,
): {
	runs: Stretch[];
	own?: Stretch;
	/** What starts after it; null when months without pay began before its last month. */
	next: "pay" | "noPay" | null;
} | null {
	if (monthProblem(type, month, others)) return null;
	const job = { id, pay, moved: false, keeps: [], extra: null };
	const entry: SalaryEntry =
		type === "earlier"
			? { type, until: month, ...job }
			: { type, from: month, ...job };
	const changes = changesFrom([...others, entry], details);
	const list = stretches(details, changes);
	const own = list.find((each) => each.id === id);
	const unpaid = (month: number) =>
		changes.unpaid.some(({ from, to }) => from <= month && month <= to);
	return {
		runs: paidRuns(list, changes),
		own,
		next: !own || !unpaid(own.to + 1) ? "pay" : unpaid(own.to) ? null : "noPay",
	};
}

export function SalaryForm({
	type,
	entry,
	opening,
	details,
	salaryNow,
	others,
	year,
	back,
	onCancel,
	onSave,
	onRemove,
}: FormProps & {
	type: EntryType;
	entry?: SalaryEntry;
	/** What a new one starts with, when the page knows some of it (#585). */
	opening?: Typed;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const [typed, setTyped] = useState(() => opening ?? openingTyped(entry));
	const change = (part: Partial<Typed>) =>
		setTyped((before) => ({ ...before, ...part }));
	// An amount's error shows once Add is pressed; a month's as soon as it's picked.
	const [tried, setTried] = useState(false);
	useFocusOnOpen(PAY_ID);
	const id = entry?.id ?? NEW_ID;
	const { pay, month, moved } = typed;
	const payWrong = payProblem(pay);
	const place =
		month === null
			? null
			: placed(type, month, id, others, details, pay ?? undefined);
	const monthWrong: MonthProblem | null =
		monthProblem(type, month, others) ??
		(place?.runs.every((run) => run.pay === 0 && run.otherPay.length === 0)
			? { why: "noPay" }
			: null);
	/** RM0 is a time without a job (#593). */
	const noPay = pay === 0;
	const own = place?.own;
	const option = (to: number) => {
		if (type === "later") return SHEET.monthName(to);
		const there = placed(type, to, id, others, details)?.own;
		return there ? SHEET.monthOption(there.from, to) : SHEET.monthName(to);
	};

	const submit = () => {
		// An allowance removed on Salary since it was ticked is left out.
		const keeps = typed.keeps.filter((kept) =>
			details.otherPay.some((each) => each.id === kept),
		);
		const build = (now: readonly Entry[], id: number) =>
			entryFromTyped(type, { ...typed, keeps }, now, id, details);
		if (build(others, id)) return onSave(build);
		setTried(true);
		if (payWrong) document.getElementById(PAY_ID)?.focus();
		else if (monthWrong) focusMonth(MONTH_ID);
		else document.getElementById(EXTRA_ID)?.focus();
	};
	const saved =
		entry &&
		stretches(details, changesFrom([...others, entry], details)).find(
			(each) => each.id === entry.id,
		);

	return (
		<ChangeForm
			back={back}
			onSubmit={submit}
			onCancel={onCancel}
			remove={
				saved && onRemove
					? {
							label: SHEET.remove,
							question:
								saved.pay === 0
									? SHEET.removeUnpaidConfirm(saved.from, saved.to)
									: SHEET.removeConfirm(saved.from, saved.to, saved.pay),
							onYes: onRemove,
						}
					: undefined
			}
		>
			<MoneyField
				id={PAY_ID}
				label={SHEET.pay[type]}
				description={noPay ? SHEET.noPay : SHEET.payHelp[type](salaryNow)}
				defaultValue={typed.pay ?? undefined}
				onLiveChange={(pay) => change({ pay })}
				onChange={(pay) => change({ pay })}
				isInvalid={tried && payWrong !== null}
				errorMessage={payWrong === null ? undefined : SHEET.payErrors[payWrong]}
				className="max-w-sm"
			/>
			<div>
				<MonthSelect
					id={MONTH_ID}
					label={SHEET.month[type]}
					value={month}
					option={option}
					description={
						own
							? SHEET.monthHelp[type](own.from, own.to, place.next)
							: undefined
					}
					error={
						monthWrong && (month !== null || tried)
							? SHEET.monthError(type, monthWrong, year)
							: undefined
					}
					onChange={(month) => change({ month })}
				>
					{type === "later" ? (
						<SelectItem id={String(NEXT_YEAR)}>
							{SHEET.nextYear(year)}
						</SelectItem>
					) : null}
				</MonthSelect>
				{month === NEXT_YEAR ? <ToSalary /> : null}
			</div>
			{place && payWrong === null ? <YearBlocks list={place.runs} /> : null}
			{/* A job that ends doesn't come with an employer: the next salary says so (#593). */}
			{noPay && type === "later" && !moved ? null : (
				<RadioGroup
					label={SHEET.employer.label[type]}
					value={moved ? "moved" : "same"}
					onChange={(answer) => change({ moved: answer === "moved" })}
				>
					<Radio value="same">{SHEET.employer.same[type]}</Radio>
					<Radio value="moved">{SHEET.employer.moved[type]}</Radio>
				</RadioGroup>
			)}
			{moved ? (
				<OtherJob
					type={type}
					typed={typed}
					details={details}
					tried={tried}
					onChange={change}
				/>
			) : null}
		</ChangeForm>
	);
}

/** What the other employer pays besides the salary: Salary's allowances ticked, and one amount. */
function OtherJob({
	type,
	typed: { keeps, extra },
	details: { otherPay },
	tried,
	onChange,
}: {
	type: EntryType;
	typed: Typed;
	details: Details;
	tried: boolean;
	onChange: (part: Partial<Typed>) => void;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const { otherPayName } = useWords(SALARY_WORDS);
	const groupId = useId();
	const allowances = otherPay.filter((pay) => !varies(pay));
	const extraWrong = extraProblem(extra);
	return (
		<>
			{allowances.length > 0 ? (
				// biome-ignore lint/a11y/useSemanticElements: as RadioGroup's, whose group it matches.
				<div
					role="group"
					aria-labelledby={groupId}
					aria-describedby={`${groupId}-help`}
					className="flex flex-col gap-2"
				>
					<p id={groupId} className="text-body font-medium">
						{SHEET.keeps[type]}
					</p>
					<p
						id={`${groupId}-help`}
						className="text-small text-content-secondary"
					>
						{SHEET.keepsHelp}
					</p>
					{allowances.map((pay) => (
						<Checkbox
							key={pay.id}
							isSelected={keeps.includes(pay.id)}
							onChange={(on) =>
								onChange({
									keeps: on
										? [...keeps, pay.id]
										: keeps.filter((id) => id !== pay.id),
								})
							}
						>
							<span className="wrap-anywhere">
								{`${otherPayName(pay)}, ${formatRinggit(pay.amount)}`}
							</span>
						</Checkbox>
					))}
				</div>
			) : null}
			<MoneyField
				id={EXTRA_ID}
				label={SHEET.extra}
				description={SHEET.extraHelp}
				defaultValue={extra ?? undefined}
				onLiveChange={(extra) => onChange({ extra })}
				onChange={(extra) => onChange({ extra })}
				isInvalid={tried && extraWrong !== null}
				errorMessage={
					extraWrong === null ? undefined : SHEET.payErrors[extraWrong]
				}
				className="max-w-sm"
			/>
			{otherPay.some(varies) ? (
				<p className="text-small text-content-secondary">{SHEET.usualThere}</p>
			) : null}
			<p className="text-small text-content-secondary">{SHEET.partMonth}</p>
		</>
	);
}

/** Where a salary that starts next January goes: Salary shows a full year at one salary. */
function ToSalary() {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const href = usePageHref();
	const [before, link, after] = SHEET.nextYearSalary;
	return (
		<p className="pt-2 text-body">
			{before}
			<span className="whitespace-nowrap">
				<Link href={href(`/salary${EDIT_HASH}`)}>{link}</Link>
				{after}
			</span>
		</p>
	);
}
