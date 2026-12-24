// EPF on What you own (#311): its row in the list and its form, apart from the screen that holds
// them (CR311-12). The item's rules are ./epf.ts; how it's kept and shared with Your map,
// ./epf-store.ts.

import { ArrowLeft } from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";
import {
	Button,
	formatRinggit,
	InlineAlert,
	MoneyField,
	NumberField,
	Radio,
	RadioGroup,
	type Sen,
} from "#/design-system";
import type { Savings } from "#/projection";
import { thisMonth } from "#/site/device-list";
import { useWords } from "#/site/page-language";
import { useFocusOnOpen } from "#/site/sheet/sheet";
import { breakAfterCommas } from "./break-after-commas";
import {
	accountsAt,
	type EpfAccounts,
	epfTotal,
	isFrom55,
	pastYearLimit,
	VOLUNTARY_ROUTES,
	type VoluntaryRoute,
} from "./epf";
import {
	type AccountField,
	accountFields,
	accountsTotal,
	type EpfField,
	type EpfFormFor,
	type EpfProblems,
	type EpfTyped,
	epfEntry,
	epfFormFor,
	epfProblems,
	firstWrong,
	isInvesting,
	isPaying,
	knownAge,
	openingEpf,
	showsFrom55,
} from "./epf-form";
import {
	AsAtFields,
	AsAtLine,
	CurrentLines,
	MONTH_ID,
	ROW,
	withFigures,
	YEAR_ID,
	YearAmountField,
	yearsFor,
} from "./form-parts";
import type { EpfItem } from "./index";
import { yearOf } from "./own-form";
import { OWN_RATE_ID, OwnRateField } from "./RateFields";
import { WHAT_YOU_OWN_WORDS } from "./words";

/** EPF's row and its Edit: one, there before anything is entered (#311). */
export const EPF_ROW_ID = "own-epf";
export const EPF_EDIT_ID = "own-epf-edit";

/**
 * Each row's Edit, at the row's end: a 44px target however short its word (WCAG 2.5.8; "Edit" is
 * 30px wide on its own), its text kept against the row's end so every row's Edit still lines up (#322).
 */
export const EDIT_CLASS = "min-w-11 justify-end px-0";

/**
 * EPF's row (#311): its accounts as the age shows them, any note on them, the voluntary amount, the
 * i-Invest units on their own line outside the EPF total, the "as at" month, the EPF total and
 * Edit. Before anything is entered, "Not entered yet". It has no Remove (story 34).
 */
export function EpfRow({
	item,
	age,
	month,
	projection,
	onEdit,
}: {
	item: EpfItem | undefined;
	age: number | null;
	/** EPF's projection lines (#316), once it's entered. */
	projection: ReactNode;
	/** This month, "2026-12": how old the accounts are, and January's prompt (#315). */
	month: string;
	onEdit: () => void;
}) {
	const { LIST, KINDS, EPF } = useWords(WHAT_YOU_OWN_WORDS);
	const name = KINDS.epf.name;
	const shown = item ? accountsAt(item.epf, age, item.combined) : null;
	const total = shown ? epfTotal(shown.accounts) : null;
	return (
		<li id={EPF_ROW_ID} data-kind="epf" className={ROW}>
			<div className="flex max-w-reading min-w-0 flex-[1_1_12rem] flex-col items-start py-2.5">
				<span className="text-body wrap-break-word">{name}</span>
				{item && shown ? (
					<>
						<span
							className="text-small text-content-secondary"
							data-line="accounts"
						>
							{withFigures(accountsLine(LIST, shown.accounts))}
						</span>
						{shown.note ? (
							<span
								className="text-small text-content-secondary"
								data-note={shown.note}
							>
								{shown.note === "moved" ? EPF.moved : EPF.combined}
							</span>
						) : null}
						{item.monthly !== undefined && item.route !== undefined ? (
							<span
								className="text-small text-content-secondary"
								data-line="voluntary"
							>
								{withFigures(LIST.voluntary(item.monthly, item.route))}
							</span>
						) : null}
						{item.invest ? (
							<span
								className="text-small text-content-secondary"
								data-line="invest"
								data-sen={item.invest.value}
							>
								{withFigures(LIST.invest(item.invest.value, item.invest.asAt))}
							</span>
						) : null}
						<CurrentLines item={item} month={month} />
						<AsAtLine asAt={item.asAt} month={month} />
					</>
				) : null}
			</div>
			<div className="ms-auto flex min-w-0 flex-wrap items-baseline justify-end gap-x-3">
				<span
					className="min-w-0 py-2.5 tabular-nums wrap-anywhere"
					data-figure="value"
					data-sen={total ?? undefined}
				>
					{total === null
						? LIST.notEntered
						: breakAfterCommas(formatRinggit(total))}
				</span>
				<Button
					id={EPF_EDIT_ID}
					variant="tertiary"
					aria-label={
						total === null
							? LIST.editNotEntered(name)
							: LIST.editLabel(name, total)
					}
					className={EDIT_CLASS}
					onPress={onEdit}
				>
					{LIST.edit}
				</Button>
			</div>
			{/* Under the value, across the row (PM316-2, QA316-2). */}
			{item && shown ? projection : null}
		</li>
	);
}

/** EPF's accounts as the list's line says them: three under 55, two from 55. */
function accountsLine(
	LIST: {
		epfAccounts: (p: Sen, s: Sen, f: Sen) => string;
		epfAccounts55: (a: Sen, e: Sen) => string;
	},
	accounts: EpfAccounts,
) {
	return isFrom55(accounts)
		? LIST.epfAccounts55(accounts.akaun55, accounts.emas)
		: LIST.epfAccounts(
				accounts.persaraan,
				accounts.sejahtera,
				accounts.fleksibel,
			);
}

/**
 * EPF's form's fields' ids (#311), where Save puts focus: English, as the other forms' and Salary's
 * are.
 */
const FIELD_IDS: Record<EpfField, string> = {
	age: "epf-age",
	persaraan: "epf-persaraan",
	sejahtera: "epf-sejahtera",
	fleksibel: "epf-fleksibel",
	akaun55: "epf-akaun55",
	emas: "epf-emas",
	monthly: "epf-monthly",
	route: "epf-route",
	invest: "epf-invest",
	investAsAt: "epf-invest-month",
	asAt: MONTH_ID,
	paid: "epf-paid",
	ownRate: OWN_RATE_ID,
};
const INVEST_YEAR_ID = "epf-invest-year";
const DIVIDENDS_ID = "epf-dividends";

/** EPF's two dividend records (#90), in the order the choice lists them. */
const SAVINGS_KINDS: readonly Savings[] = ["conventional", "syariah"];

/** What each group of fields below is given. */
interface FieldsProps {
	form: EpfFormFor;
	typed: EpfTyped;
	change: (part: Partial<EpfTyped>) => void;
	problems: EpfProblems;
	/** Save was pressed with something wrong: errors show from then on. */
	tried: boolean;
}

/** The accounts as the KWSP app shows them, three under 55 and two from 55, and their total. */
function AccountFields({ form, typed, change, problems, tried }: FieldsProps) {
	const { EPF, FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const total = accountsTotal(form, typed);
	const errorFor = (field: AccountField) => {
		const problem = problems[field];
		if (problem === null) return undefined;
		return problem === "negative"
			? FORM.errors.negative
			: withFigures(
					EPF.errors.account(formatRinggit(typed.accounts[field] ?? 0)),
				);
	};
	const { accounts } = typed;
	return (
		<>
			{accountFields(showsFrom55(form, typed)).map((field) => {
				const onChange = (value: Sen | null) =>
					change({ accounts: { ...accounts, [field]: value } });
				return (
					<MoneyField
						key={field}
						id={FIELD_IDS[field]}
						label={EPF[field]}
						defaultValue={accounts[field] ?? undefined}
						onLiveChange={onChange}
						onChange={onChange}
						isInvalid={tried && problems[field] !== null}
						errorMessage={errorFor(field)}
						className="max-w-sm"
					/>
				);
			})}
			<p
				className="flex max-w-sm flex-wrap justify-between gap-x-3 text-body"
				data-figure="total"
				data-sen={total}
			>
				<span>{FORM.total}</span>
				<span className="min-w-0 tabular-nums wrap-anywhere">
					{breakAfterCommas(formatRinggit(total))}
				</span>
			</p>
		</>
	);
}

/** A voluntary amount a month and how it's paid, with EPF's yearly limit as a line, never a block. */
function VoluntaryFields({ typed, change, problems, tried }: FieldsProps) {
	const { EPF, FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const { monthly, route } = typed;
	const onMonthly = (value: Sen | null) => change({ monthly: value });
	return (
		<>
			<MoneyField
				id={FIELD_IDS.monthly}
				label={EPF.monthly}
				description={EPF.monthlyHelp}
				defaultValue={monthly ?? undefined}
				onLiveChange={onMonthly}
				onChange={onMonthly}
				isInvalid={tried && problems.monthly !== null}
				errorMessage={
					problems.monthly === null || monthly === null
						? undefined
						: problems.monthly === "negative"
							? FORM.errors.negative
							: withFigures(EPF.errors.monthly(formatRinggit(monthly)))
				}
				className="max-w-sm"
			/>
			{isPaying(typed) ? (
				<RadioGroup
					id={FIELD_IDS.route}
					label={EPF.route}
					value={route}
					onChange={(value) => change({ route: value as VoluntaryRoute })}
					isInvalid={tried && problems.route !== null}
					errorMessage={EPF.errors.route}
				>
					{VOLUNTARY_ROUTES.map((each) => (
						<Radio key={each} value={each}>
							{EPF.routes[each]}
						</Radio>
					))}
				</RadioGroup>
			) : null}
			{/* Said once a route is picked: until then the amount isn't paid by any (#445). */}
			{route !== null && pastYearLimit(monthly, route) && monthly !== null ? (
				<p className="text-small text-content-secondary" data-note="year-limit">
					{withFigures(EPF.yearLimit(monthly * 12))}
				</p>
			) : null}
		</>
	);
}

/** i-Invest units with their own month, outside the EPF total. */
function InvestFields({ form, typed, change, problems, tried }: FieldsProps) {
	const { EPF, FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const { invest, investAsAt } = typed;
	const onInvest = (value: Sen | null) => change({ invest: value });
	return (
		<>
			<MoneyField
				id={FIELD_IDS.invest}
				label={EPF.invest}
				description={
					showsFrom55(form, typed) ? EPF.investHelp55 : EPF.investHelp
				}
				defaultValue={invest ?? undefined}
				onLiveChange={onInvest}
				onChange={onInvest}
				isInvalid={tried && problems.invest !== null}
				errorMessage={
					problems.invest === "negative"
						? FORM.errors.negative
						: problems.invest === "too-large" && invest !== null
							? withFigures(FORM.errors["too-large"](formatRinggit(invest)))
							: undefined
				}
				className="max-w-sm"
			/>
			{isInvesting(typed) ? (
				<AsAtFields
					legend={EPF.investAsAt}
					monthId={FIELD_IDS.investAsAt}
					yearId={INVEST_YEAR_ID}
					{...investAsAt}
					years={yearsFor(form.now, form.item?.invest?.asAt)}
					onMonth={(month) => change({ investAsAt: { ...investAsAt, month } })}
					onYear={(year) => change({ investAsAt: { ...investAsAt, year } })}
					invalid={tried && problems.investAsAt !== null}
				/>
			) : null}
		</>
	);
}

/** EPF's dividend record (#90, #421), kept with Salary's details. */
function DividendsChoice({
	dividends,
	change,
}: Pick<FieldsProps, "change"> & { dividends: Savings }) {
	const { EPF } = useWords(WHAT_YOU_OWN_WORDS);
	return (
		<RadioGroup
			id={DIVIDENDS_ID}
			name="epftype"
			label={EPF.dividends.label}
			variant="segmented"
			stackWhenNarrow
			value={dividends}
			onChange={(value) => change({ dividends: value as Savings })}
			className="max-w-sm"
		>
			{SAVINGS_KINDS.map((each) => (
				<Radio key={each} value={each}>
					{EPF.dividends[each]}
				</Radio>
			))}
		</RadioGroup>
	);
}

/**
 * EPF's form (copy §10.2, #279's resolution, #311): the accounts as the KWSP app shows them, three
 * under 55 and two from 55, by the age saved with Salary's details or, without one, the age asked
 * here; their total; one "as at" month; a voluntary amount a month and how it's paid, with EPF's
 * yearly limit as a line, never a block; and i-Invest units with their own month, outside the EPF
 * total. A new item's accounts start empty, so a click and typing can't land after a 0.00's sen
 * (#436); an empty account is 0.00. There's no Remove: EPF always stays on the list.
 */
export function EpfForm({
	item,
	savedAge,
	picked,
	onBack,
	onCancel,
	onSave,
	savings = "conventional",
	onSavings,
}: {
	item: EpfItem | undefined;
	/** The age saved with Salary's details, if any: then the form doesn't ask. */
	savedAge: number | null;
	/** EPF's dividend record, from Salary's saved option: the own rate's help names it (#316). */
	savings?: Savings;
	/**
	 * Where the dividend record chosen goes on Save, when it changed (#421: Your map's EPF field,
	 * which held the choice, went). Without it the form doesn't offer the choice: no Salary record to
	 * keep it with, or a link's EPF showing, whose choice is the link's.
	 */
	onSavings?: (savings: Savings) => void;
	/** Opened from the picker: Back goes there. */
	picked: boolean;
	onBack: () => void;
	onCancel: () => void;
	onSave: (entry: Omit<EpfItem, "id">) => void;
}) {
	const { EPF, FORM, LIST } = useWords(WHAT_YOU_OWN_WORDS);
	const [form] = useState(() => epfFormFor(item, savedAge, thisMonth()));
	const [typed, setTyped] = useState(() => openingEpf(form, savings));
	const change = (part: Partial<EpfTyped>) =>
		setTyped((before) => ({ ...before, ...part }));
	const [tried, setTried] = useState(false);
	const problems = epfProblems(form, typed, thisMonth());
	const fields = { form, typed, change, problems, tried };
	const from55 = showsFrom55(form, typed);
	const note = item
		? accountsAt(item.epf, knownAge(form, typed), item.combined).note
		: null;
	const { asAt, dividends } = typed;
	useFocusOnOpen(
		FIELD_IDS[savedAge === null ? "age" : from55 ? "akaun55" : "persaraan"],
	);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const wrong = firstWrong(problems);
		if (wrong !== undefined) {
			setTried(true);
			// The route is a group of radios: its first one takes focus.
			const target =
				wrong === "route"
					? document.querySelector<HTMLElement>(`#${FIELD_IDS.route} input`)
					: document.getElementById(FIELD_IDS[wrong]);
			target?.focus();
			return;
		}
		if (onSavings && dividends !== savings) onSavings(dividends);
		onSave(epfEntry(form, typed));
	};

	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			{picked ? (
				<Button
					variant="tertiary"
					aria-label={FORM.back}
					className="-ms-2 min-w-11 self-start px-0 no-underline"
					onPress={onBack}
				>
					<ArrowLeft aria-hidden="true" />
				</Button>
			) : null}
			<p className="text-body">{from55 ? EPF.intro55 : EPF.intro}</p>
			{note ? (
				<InlineAlert
					tone="neutral"
					title={note === "moved" ? EPF.moved : EPF.combined}
				/>
			) : null}
			{savedAge === null ? (
				<NumberField
					id={FIELD_IDS.age}
					label={EPF.age}
					description={EPF.ageHelp}
					formatOptions={{ maximumFractionDigits: 0 }}
					minValue={0}
					value={typed.age ?? Number.NaN}
					onLiveChange={(value) =>
						change({ age: Number.isNaN(value) ? null : value })
					}
					isInvalid={tried && problems.age !== null}
					errorMessage={
						problems.age === null ? undefined : EPF.errors[problems.age]
					}
					className="max-w-sm"
				/>
			) : null}
			<AccountFields {...fields} />
			<p className="text-small text-content-secondary">{EPF.note}</p>
			<AsAtFields
				legend={FORM.asAt}
				help={FORM.asAtHelp}
				monthId={MONTH_ID}
				yearId={YEAR_ID}
				{...asAt}
				years={yearsFor(form.now, item?.asAt)}
				onMonth={(month) => change({ asAt: { ...asAt, month } })}
				onYear={(year) => change({ asAt: { ...asAt, year } })}
				invalid={tried && problems.asAt !== null}
			/>
			<VoluntaryFields {...fields} />
			<InvestFields {...fields} />
			<YearAmountField
				id={FIELD_IDS.paid}
				label={EPF.paidIn(yearOf(form.now))}
				amount={typed.paid}
				before={
					form.paidBefore &&
					LIST.paidInEpf(form.paidBefore.year, form.paidBefore.amount)
				}
				onChange={(paid) => change({ paid })}
				invalid={tried && problems.paid !== null}
			/>
			{onSavings ? (
				<DividendsChoice dividends={dividends} change={change} />
			) : null}
			<OwnRateField
				kind="epf"
				rate={typed.ownRate}
				onRate={(ownRate) => change({ ownRate })}
				invalid={tried}
				savings={onSavings ? dividends : savings}
			/>
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{FORM.save}</Button>
				<Button variant="secondary" onPress={onCancel}>
					{FORM.cancel}
				</Button>
			</div>
		</form>
	);
}
