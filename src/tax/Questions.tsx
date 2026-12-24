// Tax relief's questions: the financial year, and how the tax was paid (Form TP1 and zakat).
// Split from ./TaxReliefScreen.tsx with the page's new order (#528).

import { useId } from "react";
import { YEARS, type Year } from "#/breakdown";
import { Card, Radio, RadioGroup } from "#/design-system";
import { SALARY_WORDS } from "#/salary/words";
import { useWords } from "#/site/page-language";
import { type TaxYear, zakatWorking } from "./calculate";
import {
	TP1_ANSWERS,
	type Tp1Answer,
	ZAKAT_PAID,
	type ZakatPaid,
} from "./storage";
import { TAX_WORDS } from "./words";

/**
 * Salary's Financial year option (#290): its label, help and years, kept for the visit in this tab
 * (#449). In the filing season, a line says which year most people are filing for.
 */
export function YearChoice({
	year,
	onYear,
	filing,
	calendarYear,
}: {
	year: Year;
	onYear: (year: Year) => void;
	filing: Year | null;
	calendarYear: number;
}) {
	const { BREAKDOWN, yearHelp } = useWords(SALARY_WORDS);
	const { YEAR } = useWords(TAX_WORDS);
	return (
		<Card>
			<RadioGroup
				name="year"
				label={BREAKDOWN.year}
				description={yearHelp(calendarYear)}
				variant="segmented"
				stackWhenNarrow
				value={String(year)}
				onChange={(value) => onYear(Number(value) as Year)}
			>
				{YEARS.map((y) => (
					<Radio key={y} value={String(y)}>
						{y}
					</Radio>
				))}
			</RadioGroup>
			<div className="flex flex-col gap-1 text-small text-content-secondary">
				{filing !== null ? <p>{YEAR.filingSeason(filing)}</p> : null}
				<p>{YEAR.resident}</p>
			</div>
		</Card>
	);
}

/**
 * The one TP1 question (copy §4, #297): Yes, No or Not sure, kept per year. Unanswered and Not
 * sure are worked out as No. Donations can't go on TP1, which the card says.
 */
export function Tp1Choice({
	tp1,
	onTp1,
}: {
	tp1: Tp1Answer | null;
	onTp1: (tp1: Tp1Answer) => void;
}) {
	const { TP1 } = useWords(TAX_WORDS);
	const headingId = useId();
	return (
		<Card>
			{/* The question is the card's heading, so moving by headings finds it (QA329-3). */}
			<h3 id={headingId} className="text-body font-semibold">
				{TP1.question}
			</h3>
			<RadioGroup
				name="tp1"
				aria-labelledby={headingId}
				description={TP1.what}
				variant="segmented"
				stackWhenNarrow
				value={tp1}
				onChange={(value) => {
					const picked = TP1_ANSWERS.find((each) => each === value);
					if (picked) onTp1(picked);
				}}
			>
				{TP1_ANSWERS.map((each) => (
					<Radio key={each} value={each}>
						{TP1[each]}
					</Radio>
				))}
			</RadioGroup>
			<div className="flex flex-col gap-1 text-small text-content-secondary">
				{tp1 === "notSure" ? (
					<p data-note="tp1-not-sure">{TP1.notSureNote}</p>
				) : null}
				<p>{TP1.donations}</p>
			</div>
		</Card>
	);
}

/**
 * Zakat, a rebate counted once (#329): from Salary's zakat option or the person's Commitments zakat
 * lines, by Commitments' rule, and "How is your zakat paid?", kept per year. Shown only with zakat.
 * Unanswered, it counts nothing to a refund; through payroll, PCB is already lower by it.
 */
export function ZakatChoice({
	figures,
	onPaid,
}: {
	figures: TaxYear;
	onPaid: (paid: ZakatPaid) => void;
}) {
	const { ZAKAT } = useWords(TAX_WORDS);
	const headingId = useId();
	const zakat = figures.zakat;
	if (!zakat) return null;
	// The month's figure × the months (#452): why it can be a few sen from Salary's yearly zakat.
	const working = zakatWorking(zakat);
	// The same figure however it's paid (QA329-2), and said not to count while unanswered (PM329-2).
	return (
		<Card>
			<h3 id={headingId} className="text-body font-semibold">
				{ZAKAT.question}
			</h3>
			<p
				className="text-body text-content-primary"
				data-figure="zakat"
				data-sen={zakat.year}
				data-note={zakat.paid === null ? "zakat-unanswered" : undefined}
			>
				{zakat.paid === null
					? ZAKAT.amountUnanswered(zakat.year)
					: ZAKAT.amount(zakat.year)}
			</p>
			{working ? (
				<p
					className="text-small text-content-secondary"
					data-note="zakat-working"
				>
					{"yearly" in working
						? ZAKAT.workingYearly(working.yearly)
						: ZAKAT.working(working.monthly, working.months)}
				</p>
			) : null}
			<RadioGroup
				name="zakat-paid"
				aria-labelledby={headingId}
				description={ZAKAT.once}
				value={zakat.paid}
				onChange={(value) => {
					const picked = ZAKAT_PAID.find((each) => each === value);
					if (picked) onPaid(picked);
				}}
			>
				{ZAKAT_PAID.map((each) => (
					<Radio key={each} value={each}>
						{ZAKAT[each]}
					</Radio>
				))}
			</RadioGroup>
			{zakat.paid !== null ? (
				<p
					className="text-small text-content-secondary"
					data-note={`zakat-${zakat.paid}`}
				>
					{zakat.paid === "payroll" ? ZAKAT.payrollNote : ZAKAT.selfNote}
				</p>
			) : null}
		</Card>
	);
}
