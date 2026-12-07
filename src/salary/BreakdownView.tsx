import { useState } from "react";
import {
	type Breakdown,
	type MaritalStatus,
	type Options,
	YEARS,
	type Year,
	yearFacts,
} from "#/breakdown";
import { AGE_60 } from "#/breakdown/rules";
import {
	AmountRow,
	AmountTable,
	BreakdownBar,
	Button,
	Card,
	ContourLines,
	formatRinggit,
	InlineAlert,
	Link,
	Radio,
	RadioGroup,
	ResultFigure,
	Switch,
	TermHint,
} from "#/design-system";
import { SourcesSection } from "./SourcesSection";
import {
	ASSUMPTIONS,
	EMPLOYER_CAPTION,
	eisBasis,
	epfBasis,
	GROSS_BASIS,
	isMarried,
	notes,
	OPTIONS_TEXT,
	pcbBasis,
	percent,
	SALARY_CARD,
	socsoBasis,
	TERMS,
	takeHomeSecondLine,
	yearButton,
	yearHelp,
	zakatNoneBasis,
} from "./wording";

export const BREAKDOWN_ID = "breakdown";

export interface BreakdownViewProps {
	result: Breakdown;
	status: MaritalStatus;
	childrenCount: number;
	options: Options;
	onOption: <K extends keyof Options>(key: K, value: Options[K]) => void;
	/** The out-of-date line, while a Detail is invalid: the breakdown is dimmed under it (§4.1). */
	outOfDate: string | null;
	/** Announce the take-home when it first appears, but not on a return visit (§8). */
	announceFirst: boolean;
	/** Draw the contour lines in, once, when the breakdown first appears during a visit (§8). */
	drawIn: boolean;
	calendarYear: number;
	/** The age the breakdown is for. Your map projects only before 60, so its card shows only then. */
	age: number;
}

const term = (key: keyof typeof TERMS) => (
	<TermHint label={TERMS[key].label} title={TERMS[key].title}>
		{TERMS[key].text}
	</TermHint>
);

/** Everything under the Details: the take-home, the notes, each deduction and the working (§4.2). */
export function BreakdownView({
	result: b,
	status,
	childrenCount,
	options,
	onOption,
	outOfDate,
	announceFirst,
	drawIn,
	calendarYear,
	age,
}: BreakdownViewProps) {
	const [yearOpen, setYearOpen] = useState(false);
	const { year } = options;
	const facts = yearFacts(year);
	const second = takeHomeSecondLine(status, childrenCount, options);
	const button = yearButton(year);
	const list = notes(b, options, calendarYear);
	const z = b.zakat;
	return (
		<section
			id={BREAKDOWN_ID}
			aria-label="Your breakdown"
			tabIndex={-1}
			className="flex scroll-mt-4 flex-col gap-6 outline-none"
		>
			{outOfDate ? <InlineAlert tone="warning" title={outOfDate} /> : null}
			<div
				data-slot="breakdown-figures"
				className={
					outOfDate ? "flex flex-col gap-6 opacity-60" : "flex flex-col gap-6"
				}
			>
				<div className="relative isolate flex flex-col overflow-hidden rounded-card bg-surface-accent">
					<ContourLines
						drawIn={drawIn}
						className="absolute inset-0 -z-10 size-full opacity-50"
					/>
					<ResultFigure
						label="Take-home a month"
						headingLevel={2}
						amount={b.takeHome}
						announceFirst={announceFirst}
						className="bg-transparent"
						context={
							<div className="flex flex-col gap-1">
								<p>
									{percent(b.takeHome, b.grossSalary)} of{" "}
									{formatRinggit(b.grossSalary)} ·{" "}
									<Button
										variant="tertiary"
										aria-label={button.label}
										aria-expanded={yearOpen}
										onPress={() => setYearOpen((o) => !o)}
									>
										{button.text}
									</Button>
								</p>
								{second ? <p>{second}</p> : null}
							</div>
						}
					/>
					{yearOpen ? (
						<div className="px-(--padding-card) pb-(--padding-card)">
							<RadioGroup
								label="Financial year"
								description={yearHelp(calendarYear)}
								variant="segmented"
								stackWhenNarrow
								value={String(year)}
								onChange={(v) => onOption("year", Number(v) as Year)}
							>
								{YEARS.map((y) => (
									<Radio key={y} value={String(y)}>
										{y}
									</Radio>
								))}
							</RadioGroup>
						</div>
					) : null}
				</div>

				{list.map((note) => (
					<InlineAlert key={note.id} tone="warning" title={note.title}>
						{note.sentence}
					</InlineAlert>
				))}

				<Card>
					<h2 className="text-title-sm">Where your salary goes</h2>
					<BreakdownBar
						segments={[
							{ series: "takehome", label: "Take-home", amount: b.takeHome },
							{ series: "epf", label: "EPF", amount: b.epf.employee },
							{ series: "socso", label: "SOCSO", amount: b.socso.employee },
							{ series: "eis", label: "EIS", amount: b.eis.employee },
							{ series: "pcb", label: "PCB", amount: b.pcb.amount },
						]}
					/>
					<ul className="flex flex-col divide-y divide-line-neutral">
						<AmountRow
							as="li"
							title="Gross salary"
							basis={GROSS_BASIS}
							amount={b.grossSalary}
						/>
						<AmountRow
							as="li"
							title="Employees Provident Fund (EPF)"
							basis={epfBasis(b, year)}
							amount={b.epf.employee}
							hint={term("epf")}
						/>
						<AmountRow
							as="li"
							title="Social Security (SOCSO)"
							basis={socsoBasis(b, options)}
							amount={b.socso.employee}
							hint={
								<div className="flex flex-col items-start gap-2">
									{term("socso")}
									{facts.hasSkbbk ? (
										<div className="flex flex-col items-start gap-1">
											<Switch
												isSelected={options.skbbk}
												onChange={(on) => onOption("skbbk", on)}
												description={OPTIONS_TEXT.skbbk.help}
											>
												{OPTIONS_TEXT.skbbk.label}
											</Switch>
											{term("lindung")}
										</div>
									) : null}
								</div>
							}
						/>
						<AmountRow
							as="li"
							title="Employment Insurance (EIS)"
							basis={eisBasis(b, year)}
							amount={b.eis.employee}
							hint={term("eis")}
						/>
						<AmountRow
							as="li"
							title="Income tax (PCB)"
							basis={pcbBasis(b)}
							amount={b.pcb.amount}
							hint={term("pcb")}
						/>
						<AmountRow
							as="li"
							title="Total deductions"
							amount={b.totalDeductions}
							emphasis="total"
						/>
					</ul>
				</Card>

				<Card>
					<h2 className="text-title-sm">Zakat, for information</h2>
					<div className="flex flex-col items-start gap-1">
						<Switch
							isSelected={options.zakat}
							onChange={(on) => onOption("zakat", on)}
							description={OPTIONS_TEXT.zakat.help}
						>
							{OPTIONS_TEXT.zakat.label}
						</Switch>
						{term("zakat")}
					</div>
					{z ? (
						<>
							{z.notRefunded > 0 ? (
								<InlineAlert
									tone="warning"
									title="Your zakat is more than your income tax"
								>
									The part above your tax isn't refunded.
								</InlineAlert>
							) : null}
							<ul className="flex flex-col divide-y divide-line-neutral">
								{z.reasons.includes("below-nisab") ? (
									<AmountRow
										as="li"
										title="Zakat a month"
										basis={zakatNoneBasis(z.counted, z.nisab, year)}
										amount={0}
									/>
								) : (
									<>
										<AmountRow
											as="li"
											title="Zakat a month"
											amount={z.monthly}
										/>
										<AmountRow
											as="li"
											title="Left after paying zakat, a month"
											amount={z.leftAfterZakat}
										/>
										<AmountRow
											as="li"
											title="Zakat for the year"
											amount={z.annual}
										/>
										<AmountRow
											as="li"
											title="Claimable as a tax rebate, for the year"
											amount={z.rebate}
										/>
										{z.notRefunded > 0 ? (
											<AmountRow
												as="li"
												title="Not refunded, for the year"
												amount={z.notRefunded}
											/>
										) : null}
									</>
								)}
							</ul>
							<p className="text-small text-content-secondary">
								Zakat paid on your salary reduces your income tax by the same
								amount, up to your tax for the year. You claim it when you file,
								or your employer can deduct it each month through PPZ, which
								lowers your PCB.
							</p>
							{isMarried(status) ? (
								<Switch
									isSelected={options.wifeDeduction}
									onChange={(on) => onOption("wifeDeduction", on)}
									description={OPTIONS_TEXT.wife.help}
								>
									{OPTIONS_TEXT.wife.label}
								</Switch>
							) : null}
						</>
					) : null}
				</Card>

				<Card>
					<h2 className="text-title-sm">What your employer pays</h2>
					<p className="text-body">
						{formatRinggit(b.intoEpf)} a month goes into your EPF account:{" "}
						{formatRinggit(b.epf.employee)} from you and{" "}
						{formatRinggit(b.epf.employer)} from your employer.
					</p>
					<AmountTable
						caption={EMPLOYER_CAPTION}
						rowHeader="Scheme"
						columns={[
							{ id: "you", label: "You" },
							{ id: "employer", label: "Your employer" },
						]}
						rows={[
							{
								id: "epf",
								label: "EPF",
								amounts: { you: b.epf.employee, employer: b.epf.employer },
							},
							{
								id: "socso",
								label: "SOCSO",
								amounts: { you: b.socso.employee, employer: b.socso.employer },
							},
							{
								id: "eis",
								label: "EIS",
								amounts: { you: b.eis.employee, employer: b.eis.employer },
							},
						]}
					/>
					<p className="text-body">
						Your employer's total cost: {formatRinggit(b.employerCost)} a month.
					</p>
				</Card>

				<Card>
					<h2 className="text-title-sm">How this is worked out</h2>
					<ul className="flex list-disc flex-col gap-1 ps-5 text-body">
						<li>{ASSUMPTIONS.sameSalary}</li>
						<li>{ASSUMPTIONS.noExtras}</li>
						<li>{year}'s rules. Older payslips may have used earlier ones.</li>
						<li>{ASSUMPTIONS.oneEmployer}</li>
						<li>
							PCB may turn out lower once your reliefs are counted when you
							file.
						</li>
						{b.grossSalary > facts.epfRoundsUpAbove ? (
							<li>
								EPF may differ from your payslip by up to {formatRinggit(100)}.
							</li>
						) : null}
					</ul>
				</Card>

				{/* The way to Your map (#88, W8 on #64): the last card before the sources. */}
				{age < AGE_60 ? (
					<Card>
						<h2 className="text-title-sm">{SALARY_CARD.title}</h2>
						<p className="text-body">{SALARY_CARD.body(b.intoEpf)}</p>
						<div>
							<Link href="/map" className="min-h-11 items-center">
								{SALARY_CARD.link}
							</Link>
						</div>
					</Card>
				) : null}
			</div>

			<SourcesSection year={year} zakat={z !== undefined} />
		</section>
	);
}
