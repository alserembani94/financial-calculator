// The Zakat card (#631, #653): each zakat in the year with how it's paid, and what they come to.

import { useId } from "react";
import type { Year } from "#/breakdown";
import {
	hasDueMonth,
	type Line,
	monthsApart,
	ZAKAT_PAID,
	type ZakatPaid,
} from "#/commitments";
import { FIGURE, ROW, ROW_TEXT } from "#/commitments/list-row";
import { COMMITMENTS_WORDS } from "#/commitments/words";
import { useZakatName } from "#/commitments/zakat-name";
import {
	Card,
	Select,
	SelectItem,
	type Sen,
	VisuallyHidden,
} from "#/design-system";
import { useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { AmountText } from "./AmountText";
import { ChangeFigure } from "./ChangeFigure";
import { oncePaid, type ZakatYear } from "./calculate";
import { useOnceKindName } from "./entry-names";
import { WRAP } from "./HouseLoan";
import { asksPaid } from "./ids";
import { TAX_WORDS } from "./words";

export function ZakatCard({
	year,
	zakat,
	overTax,
	onPaid,
	onOverride,
}: {
	year: Year;
	zakat: ZakatYear;
	/** It's more than the year's tax. */
	overTax: boolean;
	/** How one is paid, Salary's for a null line: the same answer shows in Commitments. */
	onPaid: (line: Line | null, paid: ZakatPaid) => void;
	/** One's figure for this year, Salary's for a null line; null to put it back (#655). */
	onOverride: (line: Line | null, amount: Sen | null) => void;
}) {
	const { ZAKAT: W, ZAKAT_ONCE: ONCE, FROM_COMMITMENTS } = useWords(TAX_WORDS);
	const { ZAKAT } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const nameOf = useZakatName();
	const headingId = useId();
	const onceKindName = useOnceKindName();
	const late =
		zakat.each.some(
			({ line, paid, year: sen }) =>
				sen > 0 && paid === "payroll" && hasDueMonth(line?.often),
		) || zakat.once.some((entry) => oncePaid(entry) === "payroll");
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h3 id={headingId} className="text-title-sm">
					{W.heading}
				</h3>
				<p className="text-small text-content-secondary">{W.intro}</p>
				<ul className="flex flex-col">
					{zakat.each.map((each) => {
						const { line, paid, monthly, yearly, year: sen } = each;
						// Salary's once a year is its yearly figure (#657), not 12 of a month's.
						const apart = yearly ? 12 : (monthsApart(line?.often) ?? 1);
						const salarys = yearly?.amount ?? monthly;
						const name = nameOf({ line });
						const kind = line?.zakatKind;
						return (
							<li
								key={line?.id ?? "salary"}
								className={ROW}
								data-zakat={line?.id ?? "salary"}
							>
								<div className={`${ROW_TEXT} gap-1`}>
									<span className="max-w-full font-semibold wrap-break-word">
										{name}
									</span>
									{line === null || (line.name && kind) ? (
										<span className="text-small text-content-secondary">
											{kind ? ZAKAT.kinds[kind] : ZAKAT.fromSalary}
										</span>
									) : null}
									<span
										className="text-small text-content-secondary"
										data-note="zakat-worked"
									>
										{!each.changed
											? FROM_COMMITMENTS.worked(line?.amount ?? salarys, apart)
											: line
												? FROM_COMMITMENTS.changeDone(line.amount, apart)
												: FROM_COMMITMENTS.changeDoneSalary(
														salarys,
														year,
														apart,
													)}
									</span>
									{kind === "fitrah" ? null : (
										<Select
											// The zakat first, as a list of them needs (QA330-4).
											label={
												<>
													<VisuallyHidden>{`${name}: `}</VisuallyHidden>
													{ZAKAT.paid.question}
												</>
											}
											placeholder={CONTROLS.choose}
											selectedKey={paid}
											onSelectionChange={(key) => {
												const picked = ZAKAT_PAID.find((each) => each === key);
												if (picked && picked !== paid) onPaid(line, picked);
											}}
											className={`w-full max-w-md ${WRAP}`}
										>
											{ZAKAT_PAID.map((each) => (
												<SelectItem key={each} id={each} className={WRAP}>
													{ZAKAT.paid[each]}
												</SelectItem>
											))}
										</Select>
									)}
									<ChangeFigure
										// A year's own form: it closes when the year changes.
										key={year}
										year={year}
										figure={sen}
										fromCommitments={each.unchanged}
										changed={each.changed}
										name={name}
										fromSalary={line === null}
										canBeZero
										onOverride={(amount) => onOverride(line, amount)}
									/>
								</div>
								<span
									className={FIGURE}
									data-figure="zakat-year"
									data-sen={sen}
								>
									<AmountText sen={sen} />
								</span>
							</li>
						);
					})}
					{zakat.once.map((entry) => {
						const kind = onceKindName(entry.zakatKind);
						const paid = oncePaid(entry);
						return (
							<li
								key={`once-${entry.id}`}
								className={ROW}
								data-zakat={`once-${entry.id}`}
							>
								<div className={`${ROW_TEXT} gap-1`}>
									<span className="max-w-full font-semibold wrap-break-word">
										{entry.name || kind}
									</span>
									{[
										entry.name ? kind : null,
										asksPaid(entry.zakatKind) && paid ? ZAKAT.paid[paid] : null,
										ONCE.addedUnder(year),
									].map((line) =>
										line ? (
											<span
												key={line}
												className="text-small text-content-secondary"
											>
												{line}
											</span>
										) : null,
									)}
								</div>
								<span
									className={FIGURE}
									data-figure="zakat-year"
									data-sen={entry.amount}
								>
									<AmountText sen={entry.amount} />
								</span>
							</li>
						);
					})}
				</ul>
				<div className="flex flex-col gap-2 border-t border-line-neutral pt-(--gap-stack)">
					<Total
						label={W.total(year)}
						sen={zakat.year}
						figure="zakat"
						className="font-semibold"
					/>
					{zakat.payroll > 0 ? (
						<Total
							label={W.payroll}
							sen={zakat.payroll}
							figure="zakat-payroll"
							note={late ? `${W.payrollNote} ${W.late}` : W.payrollNote}
						/>
					) : null}
					{zakat.self > 0 ? (
						<Total
							label={W.self}
							sen={zakat.self}
							figure="zakat-self"
							note={W.selfNote}
						/>
					) : null}
					{zakat.unanswered > 0 ? (
						<p data-note="zakat-unanswered">{W.unanswered(zakat.unanswered)}</p>
					) : null}
					{overTax ? <p data-note="zakat-over-tax">{W.overTax}</p> : null}
				</div>
			</Card>
		</section>
	);
}

function Total({
	label,
	sen,
	figure,
	note,
	className = "",
}: {
	label: string;
	sen: Sen;
	figure: string;
	note?: string;
	className?: string;
}) {
	return (
		<div>
			<p className={`flex flex-wrap justify-between gap-x-3 ${className}`}>
				<span>{label}</span>
				<span
					className="ms-auto min-w-0 tabular-nums wrap-anywhere"
					data-figure={figure}
					data-sen={sen}
				>
					<AmountText sen={sen} />
				</span>
			</p>
			{note ? (
				<p className="text-small text-content-secondary">{note}</p>
			) : null}
		</div>
	);
}
