// Tax relief's result card: the possible refund, how it's worked out, or the ask for a salary.
// Split from ./TaxReliefScreen.tsx with the page's new order (#528).

import type { Sen, Year } from "#/breakdown";
import { Disclosure, formatRinggit, ResultFigure } from "#/design-system";
import { NoSalaryCard } from "#/site/NoSalaryCard";
import { useWords } from "#/site/page-language";
import { AmountText } from "./AmountText";
import type { TaxYear } from "./calculate";
import { rebateThreshold, spouseRebate } from "./reliefs";
import { TAX_WORDS } from "./words";

/** One figure under the result: its name and amount, then how it's worked out. */
function ResultRow({
	name,
	amount,
	note,
	figure,
}: {
	name: string;
	amount: Sen;
	note: string;
	figure: string;
}) {
	return (
		<div className="flex flex-wrap items-baseline gap-x-3">
			<span className="min-w-0 flex-auto text-content-primary">{name}</span>
			<span
				className="ms-auto min-w-0 text-end tabular-nums text-content-primary wrap-anywhere"
				data-figure={figure}
				data-sen={amount}
			>
				{formatRinggit(amount)}
			</span>
			<span className="basis-full">{note}</span>
		</div>
	);
}

/**
 * The result card (copy §3): the possible refund, an estimate, then PCB for the year and tax after
 * reliefs, which it's the difference of, and the lines that keep it honest. Never "pay more": the
 * refund is never below 0 (#297).
 */
export function Result({
	figures,
	year,
	fromLink,
	otherPay,
	workingOpen,
	onWorkingOpen,
}: {
	figures: TaxYear;
	year: Year;
	/** The salary is a prefilled link's, unsaved (#332): the lines naming it say so (PM332-1). */
	fromLink: boolean;
	/** Allowances, overtime or commission are in the pay (#566). */
	otherPay: boolean;
	/** "How this is worked out" is open: the page's, so it stays open as the result moves. */
	workingOpen: boolean;
	onWorkingOpen: (open: boolean) => void;
}) {
	const { RESULT } = useWords(TAX_WORDS);
	const { pcbYear, taxAfter, refund, tp1, zakat } = figures;
	// A month's, not December's, which takes the sen a yearly payment leaves.
	const payrollMonthly = zakat?.payrollByMonth[0] ?? 0;
	return (
		<ResultFigure
			label={RESULT.title}
			prefix={refund > 0 ? RESULT.about : undefined}
			amount={refund}
			headingLevel={2}
			figure="refund"
			context={
				<div className="flex flex-col gap-3 wrap-anywhere">
					<p className="text-content-primary">{RESULT.estimate}</p>
					{tp1 ? (
						<p data-note="tp1-yes">
							{figures.alimonyRebate > 0
								? RESULT.tp1YesAlimonyRebate
								: RESULT.tp1Yes}
						</p>
					) : refund === 0 ? (
						<p>{RESULT.none}</p>
					) : null}
					<div className="flex flex-col gap-2">
						<ResultRow
							name={RESULT.pcbYear}
							amount={pcbYear}
							note={RESULT.pcbYearNote(figures.pcb, {
								from: figures.pcbFrom,
								payrollZakat:
									zakat && zakat.payroll > 0 ? payrollMonthly : null,
								link: fromLink,
							})}
							figure="pcb-year"
						/>
						{/* Not on `pcbFrom`: OKU has no TP1 item, so TP1 Yes doesn't put it in PCB (CR328-2). */}
						{figures.disabledInPcb ? (
							<p data-note="disabled-in-pcb">{RESULT.disabledInPcb}</p>
						) : null}
						<ResultRow
							name={RESULT.taxAfter}
							amount={taxAfter}
							note={
								figures.zakatRebate > 0
									? RESULT.taxAfterNoteZakat
									: RESULT.taxAfterNote
							}
							figure="tax-after"
						/>
						{figures.zakatCoversTax ? (
							<p data-note="zakat-covers-tax">{RESULT.zakatCoversTax}</p>
						) : null}
						{figures.alimonyRebate > 0 ? (
							<p data-note="alimony-rebate">
								{RESULT.alimonyRebate(
									spouseRebate(year),
									rebateThreshold(year),
								)}
							</p>
						) : null}
					</div>
					<Working
						figures={figures}
						year={year}
						otherPay={otherPay}
						open={workingOpen}
						onOpen={onWorkingOpen}
					/>
					<p>{otherPay ? RESULT.mayOweOtherPay : RESULT.mayOwe}</p>
					<p data-note="rules">
						{fromLink ? RESULT.rulesFromLink(year) : RESULT.rules(year)}
					</p>
				</div>
			}
		/>
	);
}

/**
 * "How this is worked out", folded (copy §10): the steps from the salary for the year to the
 * possible refund, every figure from the working-out. The RM400 rebate is inside Salary's tax, so
 * the tax shows at the year's rates and the rebates (it and zakat, as far as the tax goes) apart.
 * Each step is laid out as an `AmountRow` is (QA329-1): the name wraps, and the amount drops under
 * it when the two don't fit side by side. The number never breaks; only "RM" can go on a line
 * above it, when even the amount alone is wider than the card (a large salary at 200% text on a
 * 320px phone). `AmountRow` itself isn't used: its quiet "RM" is too faint on the result card.
 */
function Working({
	figures,
	year,
	otherPay,
	open,
	onOpen,
}: {
	figures: TaxYear;
	year: Year;
	otherPay: boolean;
	open: boolean;
	onOpen: (open: boolean) => void;
}) {
	const { WORKING } = useWords(TAX_WORDS);
	const w = figures.working;
	const rows: [string, Sen, string][] = [
		[
			(otherPay ? WORKING.taxedPay : WORKING.salary)(w.salaryYear / 12),
			w.salaryYear,
			"salary-year",
		],
		[WORKING.donations, w.donations, "donations"],
		[WORKING.totalIncome, w.totalIncome, "total-income"],
		[WORKING.reliefs, w.reliefs, "reliefs"],
		[WORKING.chargeable, w.chargeable, "chargeable"],
		[WORKING.tax(year), w.taxAtRates, "tax-at-rates"],
		[WORKING.rebates(w.rebateParts), w.rebates, "rebates"],
		[WORKING.taxAfter, figures.taxAfter, "working-tax-after"],
		[WORKING.pcb, figures.pcbYear, "working-pcb-year"],
		[WORKING.refund, figures.refund, "working-refund"],
	];
	return (
		<Disclosure
			title={WORKING.title}
			level={3}
			isExpanded={open}
			onExpandedChange={onOpen}
		>
			<ul
				className="divide-y divide-line-neutral text-content-primary"
				data-working=""
			>
				{rows.map(([name, amount, id]) => (
					<li
						key={id}
						className="flex flex-wrap items-baseline gap-x-4 py-1.5"
						data-figure={id}
						data-sen={amount}
					>
						<span className="min-w-0 flex-1 basis-48 wrap-break-word hyphens-auto">
							{name}
						</span>
						<WorkingAmount sen={amount} />
					</li>
				))}
			</ul>
			<p className="mt-2 text-small text-content-secondary">
				{otherPay ? WORKING.payOnly : WORKING.salaryOnly}
			</p>
		</Disclosure>
	);
}

/**
 * An amount in "How this is worked out": "RM" and the number, each kept whole, the number in
 * tabular figures, with a break allowed only between the two (QA329-1).
 */
function WorkingAmount({ sen }: { sen: Sen }) {
	return (
		<span className="ms-auto text-end tabular-nums">
			<AmountText sen={sen} />
		</span>
	);
}

/** No salary saved (#295): the card asks for it and links to Salary's form, as Commitments' does. */
export function NoSalary() {
	const { RESULT } = useWords(TAX_WORDS);
	return (
		<NoSalaryCard
			title={RESULT.noSalary.title}
			line={RESULT.noSalary.line}
			button={RESULT.noSalary.button}
		/>
	);
}
