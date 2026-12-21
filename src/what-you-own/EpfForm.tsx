// EPF on What you own (#311): its row in the list and its form, apart from the screen that holds
// them (CR311-12). The item's rules are ./epf.ts; how it's kept and shared with Your map,
// ./epf-store.ts.

import { ArrowLeft } from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";
import { AGE_MAX, AGE_MIN } from "#/breakdown";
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
	accountProblem,
	accountsAt,
	type EpfAccounts,
	type EpfFrom55,
	type EpfUnder55,
	epfTotal,
	isFrom55,
	isFrom55Age,
	monthlyProblem,
	pastYearLimit,
	thisDay,
	VOLUNTARY_ROUTES,
	type VoluntaryRoute,
} from "./epf";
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
import {
	asAtProblem,
	type EpfItem,
	ownRateProblem,
	valueProblem,
	yearAmountProblem,
} from "./index";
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
			<div className="flex min-w-0 flex-[1_1_12rem] flex-col items-start py-2.5">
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

/** EPF's form's fields' ids (#311): English, as the other forms' and Salary's are. */
const EPF_ID = {
	age: "epf-age",
	persaraan: "epf-persaraan",
	sejahtera: "epf-sejahtera",
	fleksibel: "epf-fleksibel",
	akaun55: "epf-akaun55",
	emas: "epf-emas",
	monthly: "epf-monthly",
	paid: "epf-paid",
	route: "epf-route",
	invest: "epf-invest",
	investMonth: "epf-invest-month",
	investYear: "epf-invest-year",
	dividends: "epf-dividends",
} as const;

/** EPF's two dividend records (#90), in the order the choice lists them. */
const SAVINGS_KINDS: readonly Savings[] = ["conventional", "syariah"];

type Under55Field = keyof EpfUnder55;
type From55Field = keyof EpfFrom55;
const UNDER55_FIELDS: readonly Under55Field[] = [
	"persaraan",
	"sejahtera",
	"fleksibel",
];
const FROM55_FIELDS: readonly From55Field[] = ["akaun55", "emas"];

/** Why an age typed in EPF's form can't be used: Salary's checks (story 27). */
function ageProblem(
	age: number | null,
): "ageRequired" | "ageNotWhole" | "ageRange" | null {
	if (age === null || Number.isNaN(age)) return "ageRequired";
	// The field keeps "27.5" as typed (#436), as Salary's does.
	if (!Number.isInteger(age)) return "ageNotWhole";
	if (age < AGE_MIN || age > AGE_MAX) return "ageRange";
	return null;
}

/** Two account sets alike, account by account. */
const sameAccounts = (a: EpfAccounts, b: EpfAccounts) =>
	JSON.stringify(a) === JSON.stringify(b);

/** The accounts with each 0.00 as empty, so a saved item's empty account opens blank (PM436-2). */
const emptyAtZero = (
	accounts: Record<Under55Field | From55Field, Sen>,
): Record<Under55Field | From55Field, Sen | null> =>
	Object.fromEntries(
		Object.entries(accounts).map(([field, value]) => [
			field,
			value === 0 ? null : value,
		]),
	) as Record<Under55Field | From55Field, Sen | null>;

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
	const [now] = useState(() => thisMonth());
	const [typedAge, setTypedAge] = useState<number | null>(item?.age ?? null);
	const age = savedAge ?? typedAge;
	const knownAge = age !== null && ageProblem(age) === null ? age : null;
	// Both sets as the item shows them, so the fields keep what's typed when the age crosses 55.
	// A new item's are empty, not 0.00 (#436), and so is a saved one's 0.00: empty reads as 0.00
	// and saves as 0, and a click there can't land after the sen (PM436-2).
	const [opened] = useState<Record<Under55Field | From55Field, Sen | null>>(
		() =>
			item
				? emptyAtZero({
						...(accountsAt(item.epf, 0).accounts as EpfUnder55),
						...(accountsAt(item.epf, AGE_MAX).accounts as EpfFrom55),
					})
				: {
						persaraan: null,
						sejahtera: null,
						fleksibel: null,
						akaun55: null,
						emas: null,
					},
	);
	const [under55, setUnder55] = useState<Record<Under55Field, Sen | null>>(
		() => ({
			persaraan: opened.persaraan,
			sejahtera: opened.sejahtera,
			fleksibel: opened.fleksibel,
		}),
	);
	const [from55, setFrom55] = useState<Record<From55Field, Sen | null>>(() => ({
		akaun55: opened.akaun55,
		emas: opened.emas,
	}));
	// With no age known, the accounts follow what's saved: three until it says two.
	const showFrom55 =
		knownAge !== null
			? isFrom55Age(knownAge)
			: item
				? isFrom55(item.epf)
				: false;
	const note = item ? accountsAt(item.epf, knownAge, item.combined).note : null;
	const [monthly, setMonthly] = useState<Sen | null>(item?.monthly ?? null);
	const [route, setRoute] = useState<VoluntaryRoute | null>(
		item?.route ?? null,
	);
	const [invest, setInvest] = useState<Sen | null>(item?.invest?.value ?? null);
	const [year, setYear] = useState((item?.asAt ?? now).slice(0, 4));
	const [month, setMonth] = useState((item?.asAt ?? now).slice(5, 7));
	const [years] = useState(() => yearsFor(now, item?.asAt));
	const [investYear, setInvestYear] = useState(
		(item?.invest?.asAt ?? now).slice(0, 4),
	);
	const [investMonth, setInvestMonth] = useState(
		(item?.invest?.asAt ?? now).slice(5, 7),
	);
	const [investYears] = useState(() => yearsFor(now, item?.invest?.asAt));
	// Voluntary contributions paid in this year (#315): the field is this year's; an earlier year's
	// figure stays, labelled with its year, until this year's is typed in its place.
	const thisYear = Number(now.slice(0, 4));
	const [paid, setPaid] = useState<Sen | null>(
		item?.paidThisYear?.year === thisYear ? item.paidThisYear.amount : null,
	);
	const paidBefore =
		item?.paidThisYear && item.paidThisYear.year < thisYear
			? item.paidThisYear
			: undefined;
	const paidWrong = yearAmountProblem(paid) !== null;
	// The person's own rate, in place of EPF's dividend record (#316).
	const [ownRate, setOwnRate] = useState<number | null>(item?.ownRate ?? null);
	// The dividend record (#90), saved with Salary's details on Save.
	const [dividends, setDividends] = useState<Savings>(savings);
	const ownRateWrong = ownRateProblem("epf", ownRate) !== null;
	const [tried, setTried] = useState(false);
	useFocusOnOpen(
		savedAge === null
			? EPF_ID.age
			: showFrom55
				? EPF_ID.akaun55
				: EPF_ID.persaraan,
	);

	const asAt = `${year}-${month}`;
	const investAsAt = `${investYear}-${investMonth}`;
	const accounts: EpfAccounts = showFrom55
		? { akaun55: from55.akaun55 ?? 0, emas: from55.emas ?? 0 }
		: {
				persaraan: under55.persaraan ?? 0,
				sejahtera: under55.sejahtera ?? 0,
				fleksibel: under55.fleksibel ?? 0,
			};
	const fields: readonly (Under55Field | From55Field)[] = showFrom55
		? FROM55_FIELDS
		: UNDER55_FIELDS;
	const typedIn = (field: Under55Field | From55Field) =>
		field in under55
			? under55[field as Under55Field]
			: from55[field as From55Field];
	const ageWrong = savedAge === null ? ageProblem(typedAge) : null;
	// Only a figure typed is held to the most an account takes: Akaun 55 as the page moved the
	// three accounts into it at 55 can pass it, and is kept as it is (PM311-3; `AKAUN55_MAX`).
	// One below 0.00 is always typed: nothing saved is.
	const accountWrong = (field: Under55Field | From55Field) =>
		typedIn(field) === opened[field] ? null : accountProblem(typedIn(field));
	const wrongAccount = fields.find((field) => accountWrong(field) !== null);
	// The total as typed, leaving out an account below 0.00: it can't be saved, and its error
	// shows (QA436-4).
	const total = fields.reduce((sum, field) => {
		const value = typedIn(field) ?? 0;
		return value < 0 ? sum : sum + value;
	}, 0);
	const paying = monthly !== null && monthly > 0;
	const monthlyWrong = monthlyProblem(monthly);
	const routeWrong = paying && route === null;
	const investing = invest !== null && invest > 0;
	// Below 0.00 isn't left out as none: the field keeps the minus sign, so it's said (#436).
	const investWrong =
		invest !== null && invest < 0
			? "negative"
			: investing
				? valueProblem(invest)
				: null;
	const investDateWrong = investing
		? asAtProblem(investAsAt, thisMonth())
		: null;
	const dateWrong = asAtProblem(asAt, thisMonth());

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const first =
			ageWrong !== null
				? EPF_ID.age
				: wrongAccount !== undefined
					? EPF_ID[wrongAccount]
					: monthlyWrong !== null
						? EPF_ID.monthly
						: routeWrong
							? EPF_ID.route
							: investWrong !== null
								? EPF_ID.invest
								: investDateWrong !== null
									? EPF_ID.investMonth
									: dateWrong !== null
										? MONTH_ID
										: paidWrong
											? EPF_ID.paid
											: ownRateWrong
												? OWN_RATE_ID
												: null;
		if (first !== null) {
			setTried(true);
			// The route is a group of radios: its first one takes focus.
			const target =
				first === EPF_ID.route
					? document.querySelector<HTMLElement>(`#${EPF_ID.route} input`)
					: document.getElementById(first);
			target?.focus();
			return;
		}
		// The day the accounts were entered moves only when they change (Your map's "Entered").
		const kept =
			item && sameAccounts(accountsAt(item.epf, knownAge).accounts, accounts);
		const paidFigure =
			paid !== null ? { year: thisYear, amount: paid } : paidBefore;
		if (onSavings && dividends !== savings) onSavings(dividends);
		onSave({
			kind: "epf",
			name: "",
			asAt,
			epf: accounts,
			enteredOn: kept ? item.enteredOn : thisDay(),
			...(paying && route !== null && { monthly, route }),
			...(investing && { invest: { value: invest, asAt: investAsAt } }),
			...(savedAge === null && typedAge !== null && { age: typedAge }),
			...(paidFigure && { paidThisYear: paidFigure }),
			...(ownRate !== null && { ownRate }),
		});
	};

	const errorFor = (field: Under55Field | From55Field) => {
		const value = typedIn(field);
		const problem = accountWrong(field);
		if (problem === null || value === null) return undefined;
		return problem === "negative"
			? FORM.errors.negative
			: withFigures(EPF.errors.account(formatRinggit(value)));
	};
	const setAccount = (field: Under55Field | From55Field, value: Sen | null) => {
		if (field in under55) setUnder55((each) => ({ ...each, [field]: value }));
		else setFrom55((each) => ({ ...each, [field]: value }));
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
			<p className="text-body">{showFrom55 ? EPF.intro55 : EPF.intro}</p>
			{note ? (
				<InlineAlert
					tone="neutral"
					title={note === "moved" ? EPF.moved : EPF.combined}
				/>
			) : null}
			{savedAge === null ? (
				<NumberField
					id={EPF_ID.age}
					label={EPF.age}
					description={EPF.ageHelp}
					formatOptions={{ maximumFractionDigits: 0 }}
					minValue={0}
					value={typedAge ?? Number.NaN}
					onLiveChange={(value) =>
						setTypedAge(value === null || Number.isNaN(value) ? null : value)
					}
					isInvalid={tried && ageWrong !== null}
					errorMessage={ageWrong === null ? undefined : EPF.errors[ageWrong]}
					className="max-w-sm"
				/>
			) : null}
			{fields.map((field) => (
				<MoneyField
					key={field}
					id={EPF_ID[field]}
					label={EPF[field]}
					defaultValue={typedIn(field) ?? undefined}
					onLiveChange={(value) => setAccount(field, value)}
					onChange={(value) => setAccount(field, value)}
					isInvalid={tried && accountWrong(field) !== null}
					errorMessage={errorFor(field)}
					className="max-w-sm"
				/>
			))}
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
			<p className="text-small text-content-secondary">{EPF.note}</p>
			<AsAtFields
				legend={FORM.asAt}
				help={FORM.asAtHelp}
				monthId={MONTH_ID}
				yearId={YEAR_ID}
				month={month}
				year={year}
				years={years}
				onMonth={setMonth}
				onYear={setYear}
				invalid={tried && dateWrong !== null}
			/>
			<MoneyField
				id={EPF_ID.monthly}
				label={EPF.monthly}
				description={EPF.monthlyHelp}
				defaultValue={monthly ?? undefined}
				onLiveChange={setMonthly}
				onChange={setMonthly}
				isInvalid={tried && monthlyWrong !== null}
				errorMessage={
					monthlyWrong === null || monthly === null
						? undefined
						: monthlyWrong === "negative"
							? FORM.errors.negative
							: withFigures(EPF.errors.monthly(formatRinggit(monthly)))
				}
				className="max-w-sm"
			/>
			{paying ? (
				<RadioGroup
					id={EPF_ID.route}
					label={EPF.route}
					value={route}
					onChange={(value) => setRoute(value as VoluntaryRoute)}
					isInvalid={tried && routeWrong}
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
			<MoneyField
				id={EPF_ID.invest}
				label={EPF.invest}
				description={showFrom55 ? EPF.investHelp55 : EPF.investHelp}
				defaultValue={invest ?? undefined}
				onLiveChange={setInvest}
				onChange={setInvest}
				isInvalid={tried && investWrong !== null}
				errorMessage={
					investWrong === "negative"
						? FORM.errors.negative
						: investWrong === "too-large" && invest !== null
							? withFigures(FORM.errors["too-large"](formatRinggit(invest)))
							: undefined
				}
				className="max-w-sm"
			/>
			{investing ? (
				<AsAtFields
					legend={EPF.investAsAt}
					monthId={EPF_ID.investMonth}
					yearId={EPF_ID.investYear}
					month={investMonth}
					year={investYear}
					years={investYears}
					onMonth={setInvestMonth}
					onYear={setInvestYear}
					invalid={tried && investDateWrong !== null}
				/>
			) : null}
			<YearAmountField
				id={EPF_ID.paid}
				label={EPF.paidIn(thisYear)}
				amount={paid}
				before={
					paidBefore && LIST.paidInEpf(paidBefore.year, paidBefore.amount)
				}
				onChange={setPaid}
				invalid={tried && paidWrong}
			/>
			{onSavings ? (
				<RadioGroup
					id={EPF_ID.dividends}
					name="epftype"
					label={EPF.dividends.label}
					variant="segmented"
					stackWhenNarrow
					value={dividends}
					onChange={(value) => setDividends(value as Savings)}
					className="max-w-sm"
				>
					{SAVINGS_KINDS.map((each) => (
						<Radio key={each} value={each}>
							{EPF.dividends[each]}
						</Radio>
					))}
				</RadioGroup>
			) : null}
			<OwnRateField
				kind="epf"
				rate={ownRate}
				onRate={setOwnRate}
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
