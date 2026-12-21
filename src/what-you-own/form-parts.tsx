// The parts What you own's forms and list share (#307, #310, #311, #315): figures kept whole on a
// line, a list row's layout, the "as at" month and year, and what keeps an item current.

import type { ReactNode } from "react";
import {
	formatRinggit,
	MoneyField,
	Select,
	SelectItem,
	type Sen,
} from "#/design-system";
import { useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { breakAfterCommas } from "./break-after-commas";
import { asksNewYear, isStale, maturedIn } from "./current";
import { type Item, isEpfItem, MATURITY_YEARS_AHEAD } from "./index";
import { WHAT_YOU_OWN_WORDS } from "./words";

export const MONTH_ID = "own-as-at-month";
export const YEAR_ID = "own-as-at-year";
/** How many years back the "as at" year goes, this one included. */
export const YEARS_BACK = 10;

/**
 * A line or message with figures among its words ("9,999,999.9999 units at RM 10.00", "RM
 * 100,001,000.00 is more than this page can keep (RM 100,000,000.00 an item)."): each figure with
 * a thousands comma, with what's joined to it ("RM", a bracket), is kept whole on a line wherever
 * it fits, and only where it can't fit the width does it break, after a comma (PM310-1, QA310-1).
 * An inline block does both: the line breaks round it as round one word, and it's never wider than
 * the line, so inside it the breaks after its commas take over.
 */
export function withFigures(text: string): ReactNode {
	return text.split(/( )/).map((part, i) =>
		/\d,\d/.test(part) ? (
			// biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed text, never reordered.
			<span key={i} className="inline-block max-w-full">
				{breakAfterCommas(part)}
			</span>
		) : (
			part
		),
	);
}

/** A list's row, as Commitments' rows. */
export const ROW =
	"flex flex-wrap items-start justify-between gap-x-3 border-t border-line-neutral py-2 first:border-t-0 first:pt-0";

/** The "as at" years offered: this year and the ones before it, and a saved one older than those. */
export function yearsFor(now: string, saved?: string): number[] {
	const year = Number(now.slice(0, 4));
	const years = Array.from({ length: YEARS_BACK }, (_, i) => year - i);
	const savedYear = saved ? Number(saved.slice(0, 4)) : null;
	return savedYear !== null && !years.includes(savedYear)
		? [...years, savedYear]
		: years;
}

/**
 * The years a fixed deposit's maturity is offered in (#315): from `MATURITY_YEARS_AHEAD` ahead
 * back to `YEARS_BACK` back, as the "as at" month, newest first as the "as at" and placed months
 * list them (QA315-3), with a saved year outside them kept.
 */
export function maturityYears(now: string, saved?: string): number[] {
	const year = Number(now.slice(0, 4));
	const years = Array.from(
		{ length: YEARS_BACK + MATURITY_YEARS_AHEAD },
		(_, i) => year + MATURITY_YEARS_AHEAD - i,
	);
	const savedYear = saved ? Number(saved.slice(0, 4)) : null;
	return savedYear !== null && !years.includes(savedYear)
		? [...years, savedYear].sort((a, b) => b - a)
		: years;
}

/** An optional month's choice for none given (#315). */
export const NO_MONTH = "none";

/**
 * An "as at" month (copy §10.1): a month and a year, from this year back `YEARS_BACK`, with a
 * saved older year kept. A month after this one is an error, shown once Save is pressed.
 *
 * An optional month (#315, a deposit's placed and maturity months) passes `none`, the words for
 * its first choice, `NO_MONTH`: with it chosen there's no month, and the year doesn't show. Its
 * error is `error`, when it isn't the "as at" month's.
 */
export function AsAtFields({
	legend,
	help,
	monthId,
	yearId,
	month,
	year,
	years,
	onMonth,
	onYear,
	invalid,
	none,
	error,
}: {
	legend: string;
	help?: string;
	monthId: string;
	yearId: string;
	month: string;
	year: string;
	years: readonly number[];
	onMonth: (month: string) => void;
	onYear: (year: string) => void;
	invalid: boolean;
	/** For an optional month: the words for none given, its first choice. */
	none?: string;
	/** The month's error, when it isn't "this month or earlier". */
	error?: string;
}) {
	const { FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	return (
		<fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
			<legend className="mb-1 p-0 text-body font-semibold">{legend}</legend>
			{help ? (
				<p className="text-small text-content-secondary">{help}</p>
			) : null}
			<div className="flex flex-wrap gap-3">
				<Select
					id={monthId}
					label={FORM.month}
					placeholder={CONTROLS.choose}
					selectedKey={month}
					onSelectionChange={(key) => {
						if (typeof key === "string") onMonth(key);
					}}
					isInvalid={invalid}
					errorMessage={error ?? FORM.errors.future}
					className="min-w-0 flex-1 basis-40"
				>
					{none === undefined ? null : (
						<SelectItem id={NO_MONTH}>{none}</SelectItem>
					)}
					{Array.from({ length: 12 }, (_, i) => {
						const id = String(i + 1).padStart(2, "0");
						return (
							<SelectItem key={id} id={id}>
								{FORM.monthName(i + 1)}
							</SelectItem>
						);
					})}
				</Select>
				{none !== undefined && month === NO_MONTH ? null : (
					<Select
						id={yearId}
						label={FORM.year}
						placeholder={CONTROLS.choose}
						selectedKey={year}
						onSelectionChange={(key) => {
							if (typeof key === "string") onYear(key);
						}}
						className="min-w-0 flex-1 basis-28"
					>
						{years.map((each) => (
							<SelectItem key={each} id={String(each)}>
								{String(each)}
							</SelectItem>
						))}
					</Select>
				)}
			</div>
		</fieldset>
	);
}

/**
 * An item's "as at" month (copy §5), or once it's 6 months old or more, "Last updated {month}.
 * Worth checking." in its place (#315, `isStale`). EPF's row uses it too.
 */
export function AsAtLine({ asAt, month }: { asAt: string; month: string }) {
	const { LIST } = useWords(WHAT_YOU_OWN_WORDS);
	const stale = isStale(asAt, month);
	return (
		<span
			className="text-small text-content-secondary"
			data-as-at={asAt}
			{...(stale && { "data-stale": "" })}
		>
			{stale ? LIST.stale(asAt) : LIST.asAt(asAt)}
		</span>
	);
}

/**
 * The lines that keep an item current (#315): a fixed deposit's rate and its maturity, or, once
 * that's passed, that it's assumed renewed at the same rate; the year's amounts paid in and taken
 * out, each with its year; and in January, on an item with only an earlier year's, the prompt for
 * the new year's. EPF's row uses it too, for its voluntary contributions.
 */
export function CurrentLines({ item, month }: { item: Item; month: string }) {
	const { LIST } = useWords(WHAT_YOU_OWN_WORDS);
	const line = "text-small text-content-secondary";
	const deposit = !isEpfItem(item) && "value" in item ? item : undefined;
	const matured = maturedIn(item, month);
	const paid = "paidThisYear" in item ? item.paidThisYear : undefined;
	const taken = "takenOutThisYear" in item ? item.takenOutThisYear : undefined;
	return (
		<>
			{deposit?.rate !== undefined ? (
				<span className={line} data-line="rate">
					{LIST.rate(deposit.rate)}
				</span>
			) : null}
			{deposit?.maturity === undefined ? null : matured !== null ? (
				<span className={line} data-line="matured">
					{LIST.matured(matured)}
				</span>
			) : (
				<span className={line} data-line="matures">
					{LIST.matures(deposit.maturity)}
				</span>
			)}
			{paid ? (
				<span className={line} data-line="paid-in" data-year={paid.year}>
					{withFigures(
						isEpfItem(item)
							? LIST.paidInEpf(paid.year, paid.amount)
							: LIST.paidIn(paid.year, paid.amount),
					)}
				</span>
			) : null}
			{taken ? (
				<span className={line} data-line="taken-out" data-year={taken.year}>
					{withFigures(LIST.takenOut(taken.year, taken.amount))}
				</span>
			) : null}
			{asksNewYear(item, month) ? (
				<span className={line} data-note="new-year">
					{LIST.newYear(Number(month.slice(0, 4)))}
				</span>
			) : null}
		</>
	);
}

/**
 * "Paid in so far in {year}" or "Taken out so far in {year}" (copy §10.1, §10.2, #315): this year's
 * amount, optional, with its help; an earlier year's figure, kept until this year's is typed, is
 * said under it with its year. EPF's form uses it too.
 */
export function YearAmountField({
	id,
	label,
	amount,
	before,
	onChange,
	invalid,
	helpId,
}: {
	id: string;
	label: string;
	amount: Sen | null;
	/** An earlier year's figure, as the list says it, if one is kept. */
	before?: string;
	onChange: (amount: Sen | null) => void;
	invalid: boolean;
	/**
	 * The help shows once on a form, under the last of its year's fields (QA315-2): an earlier
	 * field names that field's help here, and is described by it. Without it, the field shows the
	 * help itself, as `${id}-help`.
	 */
	helpId?: string;
}) {
	const { FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const ownHelp = helpId === undefined;
	const beforeId = `${id}-before`;
	// Read with the field: the help, then the earlier year's figure, which says that saving the
	// field empty keeps it (CR315-2).
	const describedBy = [ownHelp ? `${id}-help` : helpId, before && beforeId]
		.filter(Boolean)
		.join(" ");
	return (
		<div className="flex flex-col gap-2">
			<MoneyField
				id={id}
				label={label}
				aria-describedby={describedBy}
				defaultValue={amount ?? undefined}
				onLiveChange={onChange}
				onChange={onChange}
				isInvalid={invalid}
				errorMessage={
					!invalid || amount === null
						? undefined
						: amount < 0
							? FORM.errors.negative
							: withFigures(
									FORM.errors["year-too-large"](formatRinggit(amount)),
								)
				}
				className="max-w-sm"
			/>
			{before ? (
				<p
					id={beforeId}
					className="text-small text-content-secondary"
					data-note="year-before"
				>
					{withFigures(before)}
				</p>
			) : null}
			{ownHelp ? (
				<p
					id={`${id}-help`}
					className="text-small text-content-secondary"
					data-note="year-help"
				>
					{FORM.paidInHelp}
				</p>
			) : null}
		</div>
	);
}
