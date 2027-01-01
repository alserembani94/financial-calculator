// The fields one group of kinds has on Commitments' form (#498): each takes what the form holds and
// what's wrong with it (./commitment-form.ts), and says what changed.

import { type ReactNode, useId, useState } from "react";
import {
	Disclosure,
	Link,
	MoneyField,
	NumberField,
	Radio,
	RadioGroup,
	Select,
	SelectItem,
	type Sen,
} from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import { sitePath } from "#/site/site-pages";
import { SITE_WORDS } from "#/site/words";
import {
	type CommitmentField,
	type CommitmentProblems,
	type CommitmentTyped,
	countedMonthly,
	flatOnBalance,
	owedOverPayments,
} from "./commitment-form";
import {
	AMOUNT_MAX,
	addMonths,
	CONTRACTS,
	type Contract,
	dueMonths,
	INTEREST_METHODS,
	type Interest,
	type InterestKind,
	type Kind,
	LENDERS,
	type Lender,
	LINK_KEY,
	monthsApart,
	type Often,
	OWED_MAX,
	PURPOSES,
	type Purpose,
} from "./index";
import { COMMITMENTS_WORDS } from "./words";

/**
 * Each field's fixed id, where Save puts focus: one form shows at a time, so none is repeated
 * (#206). Only the amount has a `name`, its link key (#193, #209); the details are no link's key.
 */
export const FIELD_IDS: Record<CommitmentField, string> = {
	amount: "commitment-amount",
	paymentsLeft: "commitment-payments-left",
	flatRate: "commitment-flat-rate",
	agreementMonths: "commitment-agreement-months",
	monthsLeft: "commitment-months-left",
	owed: "commitment-owed",
};
const STATEMENT_ID = "commitment-statement";
const OFTEN_ID = "commitment-often";
const DUE_ID = "commitment-next-due";
const PURPOSE_ID = "commitment-purpose";
const INTEREST_ID = "commitment-interest";
const CONTRACT_ID = "commitment-contract";
const LENDER_ID = "commitment-lender";
/** "Read how loan interest works": the guide page (#225), linked from "What's the difference?". */
const INTEREST_GUIDE = sitePath("interest");
const INTEREST_GUIDE_ID = "commitment-interest-guide";

/** What every field below is given. */
export interface FieldsProps {
	kind: Kind;
	typed: CommitmentTyped;
	change: (part: Partial<CommitmentTyped>) => void;
	problems: CommitmentProblems;
	/** Save was pressed with something wrong: errors show from then on. */
	tried: boolean;
}

/**
 * A line under a field, heard as it changes while the fields above it are typed. Kept in the page
 * while empty, so it's heard when it fills, but with no gap (#221).
 */
function LiveLine({
	children,
	...data
}: {
	children: string;
	"data-figure"?: string;
	"data-note"?: string;
}) {
	return (
		<p
			aria-live="polite"
			className="mt-2 text-small text-content-secondary empty:mt-0"
			{...data}
		>
			{children}
		</p>
	);
}

/** A whole number of months or payments. */
function WholeNumberField({
	field,
	label,
	description,
	value,
	onChange,
	error,
}: {
	field: CommitmentField;
	label: string;
	description?: string;
	value: number | null;
	onChange: (n: number | null) => void;
	/** The error to show; none while it's fine, or before Save finds it wrong. */
	error: string | null;
}): ReactNode {
	return (
		<NumberField
			id={FIELD_IDS[field]}
			label={label}
			description={description}
			formatOptions={{ maximumFractionDigits: 0 }}
			minValue={0}
			defaultValue={value ?? undefined}
			onLiveChange={onChange}
			onChange={(n) => onChange(Number.isNaN(n) ? null : n)}
			isInvalid={error !== null}
			errorMessage={error ?? undefined}
			className="max-w-sm"
		/>
	);
}

/** The one required number: what's paid a month, or a card's statement balance. */
export function AmountField({
	kind,
	typed,
	change,
	problems,
	tried,
}: FieldsProps) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const problem = problems.amount;
	const onChange = (amount: Sen | null) => change({ amount });
	return (
		<div className="flex flex-col gap-2">
			<MoneyField
				id={FIELD_IDS.amount}
				name={LINK_KEY[kind]}
				label={FORM.amount[kind]}
				description={(FORM.hint as Partial<Record<Kind, string>>)[kind]}
				defaultValue={typed.amount ?? undefined}
				maxValue={AMOUNT_MAX}
				onLiveChange={onChange}
				onChange={onChange}
				isInvalid={tried && problem !== null}
				errorMessage={problem === null ? undefined : FORM.errors[problem]}
				className="max-w-sm"
			/>
			{kind === "card" ? (
				<p className="text-small text-content-secondary">{FORM.cardSource}</p>
			) : null}
		</div>
	);
}

/** A credit card's statement month (#221). */
export function StatementField({
	typed,
	change,
	months,
}: FieldsProps & { months: readonly string[] }) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	return (
		<Select
			id={STATEMENT_ID}
			label={FORM.statement}
			placeholder={CONTROLS.choose}
			selectedKey={typed.statement}
			onSelectionChange={(key) => {
				if (typeof key === "string") change({ statement: key });
			}}
			className="max-w-sm"
		>
			{months.map((month) => (
				<SelectItem key={month} id={month}>
					{FORM.month(month)}
				</SelectItem>
			))}
		</Select>
	);
}

/** A BNPL plan's payments left (#221). */
export function PaymentsLeftField({
	typed,
	change,
	problems,
	tried,
}: FieldsProps) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	return (
		<WholeNumberField
			field="paymentsLeft"
			label={FORM.paymentsLeft}
			value={typed.paymentsLeft}
			onChange={(paymentsLeft) => change({ paymentsLeft })}
			error={
				tried && problems.paymentsLeft !== null
					? FORM.errors.paymentsLeft
					: null
			}
		/>
	);
}

/** How often it's paid (#221), and what that counts a month when it isn't monthly. */
export function OftenChoice({
	kind,
	typed,
	change,
	problems,
	choices,
	month,
}: FieldsProps & {
	choices: readonly Often[];
	/** This month, which the months it can be due in start from (#638). */
	month: string;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const counted = countedMonthly(kind, typed, problems);
	return (
		<div className="flex flex-col">
			<RadioGroup
				id={OFTEN_ID}
				label={FORM.often.label}
				value={typed.often}
				onChange={(value) => {
					const often = value as Often;
					// The month picked stays while it's still one of the choices (#638).
					const stays =
						typed.nextDue !== null &&
						dueMonths(often, month).includes(typed.nextDue);
					change({ often, nextDue: stays ? typed.nextDue : null });
				}}
			>
				{choices.map((choice) => (
					<Radio key={choice} value={choice}>
						{kind === "bnpl"
							? FORM.often.bnpl[choice as "monthly" | "fortnightly"]
							: FORM.often.byMonths[choice as Exclude<Often, "fortnightly">]}
					</Radio>
				))}
			</RadioGroup>
			<LiveLine data-figure="counted-as">
				{counted === null ? "" : FORM.countedAs(counted)}
			</LiveLine>
		</div>
	);
}

/** DueField's choice for no month. */
const NOT_SET = "none";

/** The next month it's due, for a payment that isn't monthly, and when the one after falls (#638). */
export function DueField({
	typed,
	change,
	month,
}: FieldsProps & {
	/** This month: the first it can be due in. */
	month: string;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const months = dueMonths(typed.often, month);
	const apart = monthsApart(typed.often);
	if (months.length === 0 || apart === null) return null;
	return (
		<div className="flex flex-col">
			<Select
				id={DUE_ID}
				label={FORM.due.label}
				placeholder={FORM.due.none}
				selectedKey={typed.nextDue ?? NOT_SET}
				onSelectionChange={(key) =>
					change({ nextDue: key === NOT_SET ? null : String(key) })
				}
				className="max-w-sm"
			>
				{[NOT_SET, ...months].map((each) => (
					<SelectItem key={each} id={each}>
						{each === NOT_SET ? FORM.due.none : FORM.month(each)}
					</SelectItem>
				))}
			</Select>
			<LiveLine data-note="due-after">
				{typed.nextDue === null
					? ""
					: FORM.due.after(addMonths(typed.nextDue, apart), apart)}
			</LiveLine>
		</div>
	);
}

/** What an other regular payment is for (#221). */
export function PurposeField({
	typed,
	change,
	offerZakat,
}: FieldsProps & {
	/** Not while Salary's zakat is a line (#190). */
	offerZakat: boolean;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	return (
		<Select
			id={PURPOSE_ID}
			label={FORM.purpose.label}
			description={FORM.purpose.hint}
			placeholder={CONTROLS.choose}
			selectedKey={typed.purpose}
			onSelectionChange={(key) => {
				if (typeof key === "string") change({ purpose: key as Purpose });
			}}
			className="max-w-sm"
		>
			{PURPOSES.filter((each) => each !== "zakat" || offerZakat).map((each) => (
				<SelectItem key={each} id={each}>
					{FORM.purpose.names[each]}
				</SelectItem>
			))}
		</Select>
	);
}

/** A rate as typed, 0.03 for 3%, in hundredths of a percent; null when empty. */
const toBasisPoints = (n: number | null) =>
	n === null || Number.isNaN(n) ? null : Math.round(n * 10_000);

/** A flat rate and the months it's spread over, both optional, and that rate on the balance. */
function FlatRateFields({ kind, typed, change, problems, tried }: FieldsProps) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const { flatRate } = typed;
	const wrong = problems.flatRate !== null;
	const onRate = (n: number | null) => change({ flatRate: toBasisPoints(n) });
	const onBalance = flatOnBalance(kind, typed, problems);
	return (
		<div className="flex flex-col gap-4">
			<NumberField
				id={FIELD_IDS.flatRate}
				label={FORM.interest.flatRate}
				formatOptions={{
					style: "percent",
					minimumFractionDigits: 2,
					maximumFractionDigits: 2,
				}}
				minValue={0}
				defaultValue={flatRate === null ? undefined : flatRate / 10_000}
				onLiveChange={onRate}
				onChange={onRate}
				isInvalid={tried && wrong}
				errorMessage={wrong ? FORM.errors.flatRate : undefined}
				className="max-w-sm"
			/>
			<div className="flex flex-col">
				<WholeNumberField
					field="agreementMonths"
					label={FORM.interest.agreementMonths}
					value={typed.agreementMonths}
					onChange={(agreementMonths) => change({ agreementMonths })}
					error={
						tried && problems.agreementMonths !== null
							? FORM.errors.agreementMonths
							: null
					}
				/>
				<LiveLine data-figure="on-balance">
					{onBalance === null
						? ""
						: onBalance === "months-needed"
							? FORM.interest.monthsNeeded
							: FORM.interest.onBalance(onBalance)}
				</LiveLine>
			</div>
		</div>
	);
}

/**
 * "How is interest charged?" for car and personal loans (#222, copy §5.2): On the balance or Flat
 * rate, each with its plain line, as the person chooses, never switched for them. A car loan on
 * the balance carries the hint that older agreements were usually flat rate. A flat rate asks its
 * rate and the months it's spread over, both optional, and says about how much that is a year on
 * the balance. "What's the difference?" opens the worked example and links the full guide (#225).
 */
export function InterestChoice({
	kind,
	...fields
}: FieldsProps & { kind: InterestKind }) {
	const { interest } = fields.typed;
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const href = usePageHref();
	const [differenceOpen, setDifferenceOpen] = useState(false);
	const baseId = useId();
	return (
		<>
			<RadioGroup
				id={INTEREST_ID}
				label={FORM.interest.label}
				description={
					kind === "car" && interest === "balance"
						? FORM.interest.olderCar
						: undefined
				}
				value={interest}
				onChange={(value) => fields.change({ interest: value as Interest })}
			>
				{INTEREST_METHODS.map((method) => (
					<Radio
						key={method}
						value={method}
						aria-labelledby={`${baseId}-${method}`}
						aria-describedby={`${baseId}-${method}-line`}
						// The circle stays by the option's name when its line wraps under it.
						className="items-start py-2 [&>span:first-child]:mt-0.5"
					>
						<span className="flex min-w-0 flex-col wrap-anywhere">
							<span id={`${baseId}-${method}`}>
								{FORM.interest.names[method]}
							</span>
							<span
								id={`${baseId}-${method}-line`}
								className="text-small text-content-secondary"
							>
								{FORM.interest.lines[kind][method]}
							</span>
						</span>
					</Radio>
				))}
			</RadioGroup>
			{/* The fields start from what was last typed when Flat rate is chosen again. */}
			{interest === "flat" ? <FlatRateFields kind={kind} {...fields} /> : null}
			<Disclosure
				title={FORM.interest.difference}
				isExpanded={differenceOpen}
				onExpandedChange={setDifferenceOpen}
			>
				<div className="flex flex-col gap-2">
					<p>{FORM.interest.example}</p>
					{/* The full guide (#225), in a new tab: the form stays as typed in this one. Only while
					    open, as the details' fields: a closed panel's link would be hidden but focusable
					    to some browsers (axe's aria-hidden-focus). */}
					{differenceOpen ? (
						<p>
							<Link
								id={INTEREST_GUIDE_ID}
								href={href(INTEREST_GUIDE)}
								target="_blank"
								newTabLabel={CONTROLS.newTab}
							>
								{FORM.interest.guide}
							</Link>
						</p>
					) : null}
				</div>
			</Disclosure>
		</>
	);
}

/** The loan details (#222): months left, the amount still owed, the contract and who lends. */
export function LoanDetails({
	kind,
	typed,
	change,
	problems,
	tried,
	isOpen,
	onOpenChange,
}: FieldsProps & {
	isOpen: boolean;
	onOpenChange: (isOpen: boolean) => void;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const { agreementMonths, owed } = typed;
	const over = owedOverPayments(kind, typed, problems);
	const onOwed = (amount: Sen | null) => change({ owed: amount });
	const monthsLeftError =
		problems.monthsLeft === "over-agreement" && agreementMonths !== null
			? FORM.errors.monthsOverAgreement(agreementMonths)
			: FORM.errors.monthsLeft;
	return (
		<Disclosure
			title={FORM.details.toggle}
			isExpanded={isOpen}
			onExpandedChange={onOpenChange}
		>
			{/* Only while open: a closed panel's fields would still be in the page, hidden but
			    focusable to some browsers (axe's aria-hidden-focus). The form keeps what's typed, so
			    closing and opening again loses nothing. */}
			{isOpen ? (
				<div className="flex flex-col gap-4 pt-1 text-body text-content-primary">
					<p className="text-small text-content-secondary">
						{FORM.details.note}
					</p>
					<WholeNumberField
						field="monthsLeft"
						label={FORM.details.monthsLeft}
						description={FORM.details.monthsLeftHint}
						value={typed.monthsLeft}
						onChange={(monthsLeft) => change({ monthsLeft })}
						error={
							tried && problems.monthsLeft !== null ? monthsLeftError : null
						}
					/>
					<div className="flex flex-col">
						<MoneyField
							id={FIELD_IDS.owed}
							label={FORM.details.owed}
							defaultValue={owed ?? undefined}
							maxValue={OWED_MAX}
							onLiveChange={onOwed}
							onChange={onOwed}
							isInvalid={tried && problems.owed !== null}
							errorMessage={
								problems.owed === null ? undefined : FORM.errors[problems.owed]
							}
							className="max-w-sm"
						/>
						{/* Both a monthly amount and an amount still owed: the monthly one is counted. */}
						<LiveLine data-note="both-given">
							{owed !== null && problems.owed === null
								? FORM.details.bothGiven
								: ""}
						</LiveLine>
						<LiveLine data-note="owed-over">
							{over
								? FORM.details.owedOverPayments(
										over.monthly,
										over.monthsLeft,
										over.owed,
									)
								: ""}
						</LiveLine>
					</div>
					<RadioGroup
						id={CONTRACT_ID}
						label={FORM.details.contract.label}
						value={typed.contract}
						onChange={(value) => change({ contract: value as Contract })}
					>
						{CONTRACTS.map((each) => (
							<Radio key={each} value={each}>
								{/* "Konvensional" is wider than a 320px phone's panel at 200% text. */}
								<span className="wrap-anywhere">
									{FORM.details.contract.names[each]}
								</span>
							</Radio>
						))}
					</RadioGroup>
					{kind === "otherLoan" ? (
						<Select
							id={LENDER_ID}
							label={FORM.details.lender.label}
							placeholder={CONTROLS.choose}
							selectedKey={typed.lender}
							onSelectionChange={(key) => {
								if (typeof key === "string") change({ lender: key as Lender });
							}}
							className="max-w-sm"
						>
							{LENDERS.map((each) => (
								<SelectItem key={each} id={each}>
									{FORM.details.lender.names[each]}
								</SelectItem>
							))}
						</Select>
					) : null}
				</div>
			) : null}
		</Disclosure>
	);
}
