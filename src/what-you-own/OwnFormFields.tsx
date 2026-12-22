// The fields one group of kinds has on What you own's form (#498): each takes what the form holds
// and what's wrong with it (./own-form.ts), and says what changed.

import type { ReactNode } from "react";
import type { Line } from "#/commitments";
import { COMMITMENTS_WORDS } from "#/commitments/words";
import {
	formatRinggit,
	MoneyField,
	NumberField,
	Radio,
	RadioGroup,
	type Sen,
	TextField,
} from "#/design-system";
import { useWords } from "#/site/page-language";
import { breakAfterCommas } from "./break-after-commas";
import { afterLoan, countedValue, loanOwed } from "./calculate";
import {
	AsAtFields,
	MONTH_ID,
	maturityYears,
	withFigures,
	yearsFor,
} from "./form-parts";
import {
	type Item,
	isThing,
	SHARE_FULL,
	type ShareKind,
	VALUE_MAX,
} from "./index";
import {
	type OwnField,
	type OwnFormFor,
	type OwnProblems,
	type OwnTyped,
	ownEntry,
} from "./own-form";
import { OWN_RATE_ID, toBasisPoints } from "./RateFields";
import { formatSen, readUnits } from "./units";
import { WHAT_YOU_OWN_WORDS } from "./words";

/** Each field's fixed id, where Save puts focus: one form shows at a time, so none is repeated. */
export const FIELD_IDS: Record<OwnField, string> = {
	value: "own-value",
	units: "own-units",
	price: "own-price",
	share: "own-share",
	asAt: MONTH_ID,
	rate: "own-rate",
	ownRate: OWN_RATE_ID,
	placed: "own-placed-month",
	maturity: "own-maturity-month",
	paid: "own-paid",
	taken: "own-taken",
};
const UNITS_HELP_ID = "own-units-help";
const LOAN_ID = "own-loan";
const PLACED_YEAR_ID = "own-placed-year";
const MATURITY_YEAR_ID = "own-maturity-year";
/** The loan choice's "No loan". */
const NO_LOAN = "none";
/**
 * The most characters units or a price take, typed or pasted (#310): "RM 99,999,999,999.9999" with
 * room for spaces. Any product of two numbers that long is past an item's most already.
 */
const DECIMAL_TYPED_MAX = 24;

/** What every field below is given. */
export interface FieldsProps {
	form: OwnFormFor;
	typed: OwnTyped;
	change: (part: Partial<OwnTyped>) => void;
	problems: OwnProblems;
	/** Save was pressed with something wrong: errors show from then on. */
	tried: boolean;
	/** The form adds an item, so there's no Remove for an error to offer (#307). */
	adding: boolean;
}

/** The years each month's field offers, with a saved one outside them kept. */
export const yearsOffered = (
	{ now, kept }: OwnFormFor,
	item: Item | undefined,
) => ({
	asAt: yearsFor(now, item?.asAt),
	placed: yearsFor(now, kept?.placed),
	maturity: maturityYears(now, kept?.maturity),
});

/** The form's errors, in words that offer Remove only when there is one. */
function useErrors(adding: boolean) {
	const { FORM } = useWords(WHAT_YOU_OWN_WORDS);
	return adding ? { ...FORM.errors, ...FORM.errorsAdding } : FORM.errors;
}

/** A figure worked out from the fields above it, with its name. */
function WorkedOut({
	name,
	figure,
	sen,
	children,
}: {
	name: string;
	/** For the tests: which figure, and its whole sen. */
	figure: string;
	sen: string | number;
	/** The amount as shown. */
	children: string;
}): ReactNode {
	return (
		<p
			className="flex flex-wrap justify-between gap-x-3 text-body"
			data-figure={figure}
			data-sen={sen}
		>
			<span>{name}</span>
			<span className="min-w-0 tabular-nums wrap-anywhere">
				{breakAfterCommas(children)}
			</span>
		</p>
	);
}

/** The value: a thing's is what it would sell for today, at the person's estimate (copy §10.1). */
export function ValueField({
	form: { kind, kept },
	typed,
	change,
	problems,
	tried,
	adding,
}: FieldsProps) {
	const { FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const errors = useErrors(adding);
	const thing = isThing(kind);
	const problem = problems.value;
	const onChange = (value: Sen | null) => change({ value });
	return (
		<MoneyField
			id={FIELD_IDS.value}
			label={thing ? FORM.valueThing : FORM.value}
			description={thing ? FORM.valueThingHelp : undefined}
			defaultValue={kept?.value}
			maxValue={VALUE_MAX}
			onLiveChange={onChange}
			onChange={onChange}
			isInvalid={tried && problem !== null}
			errorMessage={
				problem === null
					? undefined
					: problem === "too-large"
						? withFigures(
								errors["too-large"](formatRinggit(typed.value ?? VALUE_MAX)),
							)
						: errors[problem]
			}
			className="max-w-sm"
		/>
	);
}

/**
 * A unit trust's, shares' or gold's units (grams) and price a unit, with their total as it's typed
 * (copy §10.2, #310). TextField, not NumberField: both are kept as the exact decimal text typed
 * (spec #306), which NumberField would turn into a floating-point number.
 */
export function UnitsFields({
	form: { kind },
	typed,
	change,
	problems,
	tried,
	adding,
}: FieldsProps) {
	const { FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const errors = useErrors(adding);
	const { sen } = readUnits(typed.units, typed.price);
	const gold = kind === "gold";
	const { units, price } = problems;
	return (
		<div className="flex flex-col gap-3">
			<div className="flex flex-wrap gap-3">
				<TextField
					id={FIELD_IDS.units}
					label={gold ? FORM.grams : FORM.units}
					inputMode="decimal"
					autoComplete="off"
					maxLength={DECIMAL_TYPED_MAX}
					value={typed.units}
					onChange={(text) => change({ units: text })}
					aria-describedby={UNITS_HELP_ID}
					isInvalid={tried && units !== null}
					errorMessage={units === null ? undefined : errors[units]}
					className="min-w-0 flex-1 basis-40"
				/>
				<TextField
					id={FIELD_IDS.price}
					label={gold ? FORM.priceGram : FORM.priceUnit}
					inputMode="decimal"
					autoComplete="off"
					maxLength={DECIMAL_TYPED_MAX}
					value={typed.price}
					onChange={(text) => change({ price: text })}
					aria-describedby={UNITS_HELP_ID}
					isInvalid={tried && price !== null}
					errorMessage={
						price === null
							? undefined
							: price === "total-too-large"
								? withFigures(errors["too-large"](formatSen(sen ?? 0n)))
								: errors[price]
					}
					className="min-w-0 flex-1 basis-40"
				/>
			</div>
			<p id={UNITS_HELP_ID} className="text-small text-content-secondary">
				{FORM.unitsHelp}
			</p>
			{sen === null ? null : (
				<WorkedOut name={FORM.total} figure="total" sen={String(sen)}>
					{formatSen(sen)}
				</WorkedOut>
			)}
		</div>
	);
}

/**
 * The property or vehicle as typed, once its value and share read (#314): what the share counts for,
 * and what's left after the loan chosen.
 */
function sharedItem({ form, typed, problems }: FieldsProps): Item | null {
	if (problems.value !== null || problems.share !== null) return null;
	const entry = ownEntry(form, typed);
	return entry && { id: form.kept?.id ?? 0, ...entry };
}

/**
 * "Your share" of a property or vehicle (#314), and what it counts for when it isn't all of it.
 * TextField, not NumberField: a share is read as typed, in whole-number arithmetic.
 */
export function ShareField(props: FieldsProps) {
	const { typed, change, problems, tried } = props;
	const { FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const item = sharedItem(props);
	const problem = problems.share;
	const partly =
		item && "share" in item && (item.share ?? SHARE_FULL) < SHARE_FULL;
	return (
		<div className="flex flex-col gap-3">
			<TextField
				id={FIELD_IDS.share}
				label={FORM.share}
				description={FORM.shareHelp}
				inputMode="decimal"
				autoComplete="off"
				maxLength={DECIMAL_TYPED_MAX}
				value={typed.share}
				onChange={(share) => change({ share })}
				isInvalid={tried && problem !== null}
				errorMessage={
					problem === null ? undefined : FORM.errors[`share-${problem}`]
				}
				className="max-w-sm"
			/>
			{partly ? (
				<WorkedOut
					name={FORM.shareValue}
					figure="share-value"
					sen={countedValue(item)}
				>
					{formatRinggit(countedValue(item))}
				</WorkedOut>
			) : null}
		</div>
	);
}

/** The loan on Commitments a property or vehicle is linked to (#314), or a line on why there's none. */
export function LoanField({
	kind,
	loans,
	loan,
	onLoan,
	linkable,
	fromLink,
	month,
	...props
}: FieldsProps & {
	kind: ShareKind;
	/** The loans offered, and the one chosen, if any. */
	loans: readonly Line[];
	loan: Line | undefined;
	/** The loan chosen, by its id; null for "No loan". */
	onLoan: (id: number | null) => void;
	linkable: boolean;
	fromLink: boolean;
	/** The page's month: a loan past its last month owes nothing more. */
	month: string;
}) {
	const { FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const { lineName } = useWords(COMMITMENTS_WORDS);
	const item = sharedItem(props);
	if (!linkable)
		return (
			<p
				className="text-small text-content-secondary"
				data-note={fromLink ? "loans-from-link" : "loans-unreadable"}
			>
				{fromLink ? FORM.loansFromLink : FORM.loansUnreadable}
			</p>
		);
	if (loans.length === 0)
		return (
			<p className="text-small text-content-secondary" data-note="no-loans">
				{FORM.noLoans[kind]}
			</p>
		);
	// With no amount owed given, the choice says so, and there's nothing to take off.
	const after = item && loan ? afterLoan(item, loan, month).after : null;
	return (
		<div className="flex flex-col gap-3">
			<RadioGroup
				id={LOAN_ID}
				label={FORM.loanQuestion}
				value={loan ? String(loan.id) : NO_LOAN}
				onChange={(value) => onLoan(value === NO_LOAN ? null : Number(value))}
			>
				{loans.map((line) => {
					const owed = loanOwed(line, month);
					const loanName = lineName(line.kind, line.name);
					const option =
						owed === null
							? FORM.loanOptionNotGiven(loanName)
							: FORM.loanOption(loanName, owed);
					// The amount breaks only after a comma, and stays whole where it fits (#310); its
					// name is the same words, as one string.
					return (
						<Radio key={line.id} value={String(line.id)} aria-label={option}>
							{withFigures(option)}
						</Radio>
					);
				})}
				<Radio value={NO_LOAN}>{FORM.noLoan}</Radio>
			</RadioGroup>
			{after === null ? null : (
				<WorkedOut name={FORM.afterLoan} figure="after-loan" sen={after}>
					{formatRinggit(after)}
				</WorkedOut>
			)}
		</div>
	);
}

/** A fixed deposit's rate and months (#315): each optional, the months "Not given" until chosen. */
export function DepositFields({
	form,
	typed,
	change,
	problems,
	tried,
}: FieldsProps) {
	const { FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const { placed, maturity } = typed;
	const years = yearsOffered(form, form.kept);
	const onRate = (n: number | null) => change({ rate: toBasisPoints(n) });
	return (
		<>
			<NumberField
				id={FIELD_IDS.rate}
				label={FORM.rate}
				formatOptions={{
					style: "percent",
					minimumFractionDigits: 2,
					maximumFractionDigits: 2,
				}}
				// No minValue: a minus sign shows the error on Save, not a silent revert (#316).
				defaultValue={typed.rate === null ? undefined : typed.rate / 10_000}
				onLiveChange={onRate}
				onChange={onRate}
				isInvalid={tried && problems.rate !== null}
				errorMessage={problems.rate === null ? undefined : FORM.errors.rate}
				className="max-w-sm"
			/>
			<AsAtFields
				legend={FORM.placed}
				monthId={FIELD_IDS.placed}
				yearId={PLACED_YEAR_ID}
				{...placed}
				years={years.placed}
				onMonth={(month) => change({ placed: { ...placed, month } })}
				onYear={(year) => change({ placed: { ...placed, year } })}
				invalid={tried && problems.placed !== null}
				none={FORM.notGiven}
			/>
			<AsAtFields
				legend={FORM.matures}
				help={FORM.maturedNote}
				monthId={FIELD_IDS.maturity}
				yearId={MATURITY_YEAR_ID}
				{...maturity}
				years={years.maturity}
				onMonth={(month) => change({ maturity: { ...maturity, month } })}
				onYear={(year) => change({ maturity: { ...maturity, year } })}
				invalid={tried && problems.maturity !== null}
				none={FORM.notGiven}
				error={FORM.errors["matures-before"]}
			/>
		</>
	);
}
