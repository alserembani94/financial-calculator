import { type ReactNode, useState } from "react";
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
	InlineAlert,
	Link,
	Radio,
	RadioGroup,
	ResultFigure,
	Switch,
	TermHint,
} from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import { ToolLinkLine } from "#/site/ToolLinkLine";
import { SITE_WORDS } from "#/site/words";
import { FIELD_ID } from "./DetailsCard";
import { EPF_ROUNDING_GAP, isMarried } from "./facts";
import { SourcesSection } from "./SourcesSection";
import type * as en from "./wording";
import { SALARY_WORDS } from "./words";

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
	/**
	 * Commitments' card (#228), near "What this adds up to by 60", just before it, as the header puts
	 * Commitments before Your map; null for none.
	 */
	commitments?: ReactNode;
	/**
	 * The page's two columns (#417), from `twoColumnPage` and `useStickyResult`: the take-home, with
	 * its notes, is the result; everything after it is `more`. The section is then no box of its own
	 * from `lg`, so both are the page's grid items, and it stays one region at every width.
	 */
	columns?: {
		result: string;
		watch: (column: HTMLDivElement | null) => void;
		sticks: boolean;
		more: string;
	};
}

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
	commitments = null,
	columns,
}: BreakdownViewProps) {
	const { CONTROLS } = useWords(SITE_WORDS);
	const {
		ASSUMPTIONS,
		BREAKDOWN,
		EMPLOYER_CAPTION,
		eisBasis,
		epfBasis,
		GROSS_BASIS,
		notes,
		OPTIONS_TEXT,
		pcbBasis,
		SALARY_CARD,
		socsoBasis,
		TERMS,
		TO_TAX_RELIEF,
		takeHomeSecondLine,
		yearButton,
		yearHelp,
		zakatNoneBasis,
	} = useWords(SALARY_WORDS);
	const href = usePageHref();
	const term = (key: keyof typeof en.TERMS) => (
		<TermHint
			label={TERMS[key].label}
			title={TERMS[key].title}
			closeLabel={CONTROLS.close}
		>
			{TERMS[key].text}
		</TermHint>
	);
	const [yearOpen, setYearOpen] = useState(false);
	const { year } = options;
	const facts = yearFacts(year);
	const second = takeHomeSecondLine(status, childrenCount, options);
	const button = yearButton(year);
	const list = notes(b, options, calendarYear);
	const z = b.zakat;
	// Dimmed under the out-of-date line (§4.1): the take-home and what follows it, in both columns.
	const figures = outOfDate
		? "flex flex-col gap-6 opacity-60"
		: "flex flex-col gap-6";
	return (
		<section
			id={BREAKDOWN_ID}
			aria-label={BREAKDOWN.name}
			tabIndex={-1}
			className={`flex scroll-mt-4 flex-col gap-6 outline-none ${columns ? "lg:contents" : ""}`}
		>
			<div
				ref={columns?.watch}
				data-column="result"
				data-sticks={columns?.sticks ? "" : undefined}
				className={columns?.result ?? "flex flex-col gap-6"}
			>
				{outOfDate ? <InlineAlert tone="warning" title={outOfDate} /> : null}
				<div data-slot="breakdown-figures" className={figures}>
					<div className="relative isolate flex flex-col overflow-hidden rounded-card bg-surface-accent">
						<ContourLines
							drawIn={drawIn}
							className="absolute inset-0 -z-10 size-full opacity-50"
						/>
						<ResultFigure
							label={BREAKDOWN.takeHome}
							figure="take-home"
							headingLevel={2}
							amount={b.takeHome}
							announceFirst={announceFirst}
							className="bg-transparent"
							context={
								<div className="flex flex-col gap-1">
									<p>
										{BREAKDOWN.share(b.takeHome, b.grossSalary)} ·{" "}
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
									name="year"
									label={BREAKDOWN.year}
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
				</div>
			</div>

			<div
				data-column="more"
				className={columns?.more ?? "flex flex-col gap-6"}
			>
				<div data-slot="breakdown-figures" className={figures}>
					<Card>
						<h2 className="text-title-sm">{BREAKDOWN.where}</h2>
						<BreakdownBar
							segments={[
								{
									series: "takehome",
									label: BREAKDOWN.bar.takehome,
									amount: b.takeHome,
								},
								{
									series: "epf",
									label: BREAKDOWN.bar.epf,
									amount: b.epf.employee,
								},
								{
									series: "socso",
									label: BREAKDOWN.bar.socso,
									amount: b.socso.employee,
								},
								{
									series: "eis",
									label: BREAKDOWN.bar.eis,
									amount: b.eis.employee,
								},
								{
									series: "pcb",
									label: BREAKDOWN.bar.pcb,
									amount: b.pcb.amount,
								},
							]}
							underShare={CONTROLS.underShare}
						/>
						<ul className="flex flex-col divide-y divide-line-neutral">
							<AmountRow
								as="li"
								figure="gross"
								title={BREAKDOWN.rows.gross}
								basis={GROSS_BASIS}
								amount={b.grossSalary}
							/>
							<AmountRow
								as="li"
								figure="epf"
								title={BREAKDOWN.rows.epf}
								basis={epfBasis(b, year)}
								amount={b.epf.employee}
								hint={term("epf")}
							/>
							<AmountRow
								as="li"
								figure="socso"
								title={BREAKDOWN.rows.socso}
								basis={socsoBasis(b, options)}
								amount={b.socso.employee}
								hint={
									<div className="flex flex-col items-start gap-2">
										{term("socso")}
										{facts.hasSkbbk ? (
											<div className="flex flex-col items-start gap-1">
												<Switch
													id={FIELD_ID.skbbk}
													name="skbbk"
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
								figure="eis"
								title={BREAKDOWN.rows.eis}
								basis={eisBasis(b, year)}
								amount={b.eis.employee}
								hint={term("eis")}
							/>
							<AmountRow
								as="li"
								figure="pcb"
								title={BREAKDOWN.rows.pcb}
								basis={pcbBasis(b)}
								amount={b.pcb.amount}
								hint={term("pcb")}
							/>
							<AmountRow
								as="li"
								figure="total-deductions"
								title={BREAKDOWN.rows.total}
								amount={b.totalDeductions}
								emphasis="total"
							/>
						</ul>
						{/* Under the tax result (#333): the way to Tax relief, for the year shown. */}
						<ToolLinkLine page="tax-relief" sentence={TO_TAX_RELIEF(year)} />
					</Card>

					<Card>
						<h2 className="text-title-sm">{BREAKDOWN.zakat.heading}</h2>
						<div className="flex flex-col items-start gap-1">
							<Switch
								id={FIELD_ID.zakat}
								name="zakat"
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
										title={BREAKDOWN.zakat.overTax.title}
									>
										{BREAKDOWN.zakat.overTax.body}
									</InlineAlert>
								) : null}
								<ul className="flex flex-col divide-y divide-line-neutral">
									{z.reasons.includes("below-nisab") ? (
										<AmountRow
											as="li"
											figure="zakat-monthly"
											title={BREAKDOWN.zakat.monthly}
											basis={zakatNoneBasis(z.counted, z.nisab, year)}
											amount={0}
										/>
									) : (
										<>
											<AmountRow
												as="li"
												figure="zakat-monthly"
												title={BREAKDOWN.zakat.monthly}
												amount={z.monthly}
											/>
											<AmountRow
												as="li"
												figure="zakat-left"
												title={BREAKDOWN.zakat.left}
												amount={z.leftAfterZakat}
											/>
											<AmountRow
												as="li"
												figure="zakat-annual"
												title={BREAKDOWN.zakat.annual}
												amount={z.annual}
											/>
											<AmountRow
												as="li"
												figure="zakat-rebate"
												title={BREAKDOWN.zakat.rebate}
												amount={z.rebate}
											/>
											{z.notRefunded > 0 ? (
												<AmountRow
													as="li"
													figure="zakat-not-refunded"
													title={BREAKDOWN.zakat.notRefunded}
													amount={z.notRefunded}
												/>
											) : null}
										</>
									)}
								</ul>
								<p className="text-small text-content-secondary">
									{BREAKDOWN.zakat.explanation}
								</p>
								{isMarried(status) ? (
									<Switch
										id={FIELD_ID.wife}
										name="wife"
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
						<h2 className="text-title-sm">{BREAKDOWN.employer.heading}</h2>
						<p className="text-body">
							{BREAKDOWN.employer.intoEpf(
								b.intoEpf,
								b.epf.employee,
								b.epf.employer,
							)}
						</p>
						<AmountTable
							figures
							caption={EMPLOYER_CAPTION}
							rowHeader={BREAKDOWN.employer.scheme}
							columns={[
								{ id: "you", label: BREAKDOWN.employer.you },
								{ id: "employer", label: BREAKDOWN.employer.yourEmployer },
							]}
							rows={[
								{
									id: "epf",
									label: BREAKDOWN.employer.schemes.epf,
									amounts: { you: b.epf.employee, employer: b.epf.employer },
								},
								{
									id: "socso",
									label: BREAKDOWN.employer.schemes.socso,
									amounts: {
										you: b.socso.employee,
										employer: b.socso.employer,
									},
								},
								{
									id: "eis",
									label: BREAKDOWN.employer.schemes.eis,
									amounts: { you: b.eis.employee, employer: b.eis.employer },
								},
							]}
						/>
						<p className="text-body">
							{BREAKDOWN.employer.totalCost(b.employerCost)}
						</p>
					</Card>

					<Card>
						<h2 className="text-title-sm">{BREAKDOWN.working.heading}</h2>
						<ul className="flex max-w-reading list-disc flex-col gap-1 ps-5 text-body">
							<li>{ASSUMPTIONS.sameSalary}</li>
							<li>{ASSUMPTIONS.noExtras}</li>
							<li>{BREAKDOWN.working.rules(year)}</li>
							<li>{ASSUMPTIONS.oneEmployer}</li>
							<li>{BREAKDOWN.working.reliefs}</li>
							{b.grossSalary > facts.epfRoundsUpAbove ? (
								<li>{BREAKDOWN.working.epfRounding(EPF_ROUNDING_GAP)}</li>
							) : null}
						</ul>
					</Card>

					{commitments}
					{/* The way to Your map (#88, W8 on #64): the last card before the sources. */}
					{age < AGE_60 ? (
						<Card>
							<h2 className="text-title-sm">{SALARY_CARD.title}</h2>
							<p className="text-body">{SALARY_CARD.body(b.intoEpf)}</p>
							<div>
								<Link href={href("/map")} className="min-h-11 items-center">
									{SALARY_CARD.link}
								</Link>
							</div>
						</Card>
					) : null}
				</div>

				<SourcesSection year={year} zakat={z !== undefined} />
			</div>
		</section>
	);
}
