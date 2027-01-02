import { type ReactNode, useState } from "react";
import {
	type Breakdown,
	type MaritalStatus,
	type Options,
	type OtherPay,
	type Sen,
	YEARS,
	type Year,
	yearFacts,
} from "#/breakdown";
import { AGE_60 } from "#/breakdown/details";
import {
	AmountRow,
	AmountTable,
	BreakdownBar,
	Button,
	Card,
	ContourLines,
	InlineAlert,
	Link,
	PageRow,
	PageSide,
	Radio,
	RadioGroup,
	ResultFigure,
	Switch,
	TermHint,
} from "#/design-system";
import type { Words } from "#/site/language";
import { usePageHref, useWords } from "#/site/page-language";
import { ToolLinkLine } from "#/site/ToolLinkLine";
import { SITE_WORDS } from "#/site/words";
import { FIELD_ID } from "./DetailsCard";
import {
	EPF_ROUNDING_GAP,
	hasOtherPay,
	isMarried,
	type Varying,
} from "./facts";
import { SourcesSection } from "./SourcesSection";
import type * as en from "./wording";
import { SALARY_WORDS } from "./words";

export const BREAKDOWN_ID = "breakdown";

export interface BreakdownViewProps {
	result: Breakdown;
	/** The other pay in the result, listed under the salary (#566). */
	otherPay: readonly OtherPay[];
	/** Overtime or commission is in it: which, and the take-home without them (#569). */
	varying: { kinds: Varying; without: Sen } | null;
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
	 * Commitments' card (#228), beside "What this adds up to by 60" and before it in reading order, as
	 * the header puts Commitments before Your map; null for none.
	 */
	commitments?: ReactNode;
}

/** Everything under the Details: the take-home, the notes, each deduction and the working (§4.2). */
export function BreakdownView({
	result: b,
	otherPay,
	varying,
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
}: BreakdownViewProps) {
	const { CONTROLS } = useWords(SITE_WORDS);
	const {
		ASSUMPTIONS,
		BREAKDOWN,
		EMPLOYER_CAPTION,
		eisBasis,
		epfBasis,
		GROSS_BASIS,
		GROSS_BASIS_LISTED,
		notes,
		OPTIONS_TEXT,
		OTHER_PAY_ASSUMPTIONS,
		otherPayBasis,
		otherPayName,
		pcbBasis,
		SALARY_CARD,
		socsoBasis,
		TERMS,
		TO_TAX_RELIEF,
		VARYING,
		takeHomeSecondLine,
		yearButton,
		yearHelp,
		nisabNote,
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
	const usual = hasOtherPay(b);
	// Dimmed under the out-of-date line (§4.1): the take-home and what follows it, in every row.
	// The sources and the line itself aren't, so the row that holds one dims its other side alone.
	const dimmed = outOfDate ? "opacity-60" : undefined;
	const figures = outOfDate
		? "flex flex-col gap-6 opacity-60"
		: "flex flex-col gap-6";
	return (
		<section
			id={BREAKDOWN_ID}
			aria-label={BREAKDOWN.name}
			tabIndex={-1}
			// From lg it's no box of its own: it starts on the right of the page's first row, beside
			// the Details, and its other rows follow (#522). It stays one region at every width.
			className="flex scroll-mt-4 flex-col gap-6 outline-none lg:contents"
		>
			<PageSide span={7}>
				{outOfDate ? <InlineAlert tone="warning" title={outOfDate} /> : null}
				<div data-slot="breakdown-figures" className={figures}>
					<div className="relative isolate flex flex-col overflow-hidden rounded-card bg-surface-accent">
						<ContourLines
							drawIn={drawIn}
							className="absolute inset-0 -z-10 size-full opacity-50"
						/>
						<ResultFigure
							label={usual ? BREAKDOWN.takeHomeUsual : BREAKDOWN.takeHome}
							figure="take-home"
							headingLevel={2}
							amount={b.takeHome}
							announceFirst={announceFirst}
							className="bg-transparent"
							context={
								<div className="flex flex-col gap-1">
									<p>
										{BREAKDOWN.share(b.takeHome, b.pay.total)} ·{" "}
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

					{varying ? (
						<Card>
							<h2 className="text-title-sm">
								{VARYING.card.title(varying.kinds)}
							</h2>
							<p className="text-body text-content-secondary">
								{VARYING.card.note}
							</p>
							<div className="flex flex-col divide-y divide-line-neutral">
								<AmountRow
									figure="take-home-without"
									title={VARYING.card.without(varying.kinds)}
									amount={varying.without}
								/>
								<AmountRow
									figure="take-home-difference"
									title={VARYING.card.difference}
									// Never negative: a small amount can cross a band or the tax
									// rebate's limit, and leave a little less than without it (#569).
									amount={Math.abs(b.takeHome - varying.without)}
								/>
							</div>
						</Card>
					) : null}

					{list.map((note) => (
						<InlineAlert key={note.id} tone="warning" title={note.title}>
							{note.sentence}
						</InlineAlert>
					))}

					<Card>
						<h2 className="text-title-sm">
							{usual ? BREAKDOWN.whereUsual : BREAKDOWN.where}
						</h2>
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
						<ul
							className="flex flex-col divide-y divide-line-neutral"
							data-list="breakdown"
						>
							<AmountRow
								as="li"
								figure="gross"
								title={BREAKDOWN.rows.gross}
								basis={usual ? GROSS_BASIS_LISTED : GROSS_BASIS}
								amount={b.grossSalary}
							/>
							{otherPay.map((pay) => (
								<AmountRow
									key={pay.id}
									as="li"
									figure="other-pay"
									title={otherPayName(pay)}
									basis={otherPayBasis(pay, year)}
									amount={pay.amount}
								/>
							))}
							{usual ? (
								<AmountRow
									as="li"
									figure="total-pay"
									title={BREAKDOWN.totalPay}
									amount={b.pay.total}
									emphasis="result"
								/>
							) : null}
							<AmountRow
								as="li"
								figure="epf"
								title={BREAKDOWN.rows.epf}
								basis={epfBasis(b)}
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
								basis={pcbBasis(b, year)}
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
				</div>
			</PageSide>

			<PageRow
				split="6/6"
				className={dimmed}
				start={
					<Card>
						<h2 className="text-title-sm">{BREAKDOWN.zakat.heading}</h2>
						<div className="flex flex-col items-start gap-1">
							<Switch
								id={FIELD_ID.zakat}
								name="zakat"
								isSelected={options.zakat}
								onChange={(on) => onOption("zakat", on)}
								description={
									usual
										? OPTIONS_TEXT.zakat.helpOtherPay
										: OPTIONS_TEXT.zakat.help
								}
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
											basis={zakatNoneBasis(
												z.counted,
												z.nisab,
												z.nisabFrom,
												usual,
											)}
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
								{z.nisabFrom !== year ? (
									<p className="text-small text-content-secondary">
										{nisabNote(z.nisab, z.nisabFrom, year)}
									</p>
								) : null}
								<ZakatElsewhere {...BREAKDOWN.zakat.elsewhere} />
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
				}
				end={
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
				}
			/>

			<PageRow
				split="6/6"
				heading={BREAKDOWN.elsewhere}
				className={dimmed}
				start={commitments}
				end={
					// The way to Your map (#88, W8 on #64).
					age < AGE_60 ? (
						<Card>
							<h3 className="text-title-sm">{SALARY_CARD.title}</h3>
							<p className="text-body">{SALARY_CARD.body(b.intoEpf)}</p>
							<div>
								<Link href={href("/map")} className="min-h-11 items-center">
									{SALARY_CARD.link}
								</Link>
							</div>
						</Card>
					) : null
				}
			/>

			<PageRow
				split="5/7"
				start={
					<div data-slot="breakdown-figures" className={figures}>
						<Card>
							<h2 className="text-title-sm">{BREAKDOWN.working.heading}</h2>
							<ul className="flex max-w-reading list-disc flex-col gap-1 ps-5 text-body">
								<li>
									{usual
										? OTHER_PAY_ASSUMPTIONS.samePay
										: ASSUMPTIONS.sameSalary}
								</li>
								<li>
									{usual
										? OTHER_PAY_ASSUMPTIONS.otherPay
										: ASSUMPTIONS.noExtras}
								</li>
								<li>{BREAKDOWN.working.rules(year)}</li>
								<li>{ASSUMPTIONS.oneEmployer}</li>
								<li>{BREAKDOWN.working.reliefs}</li>
								{b.pay.epf > facts.epfRoundsUpAbove ? (
									<li>{BREAKDOWN.working.epfRounding(EPF_ROUNDING_GAP)}</li>
								) : null}
							</ul>
						</Card>
					</div>
				}
				end={<SourcesSection year={year} zakat={z !== undefined} />}
			/>
		</section>
	);
}

/** Where Salary's zakat also counts, and where the other kinds go (#652). */
function ZakatElsewhere({
	counts: [before, commitments, and, taxRelief, stop],
	others,
}: Words<typeof en.BREAKDOWN>["zakat"]["elsewhere"]) {
	const href = usePageHref();
	return (
		<p className="text-small text-content-secondary">
			{before}
			<Link href={href("/commitments")}>{commitments}</Link>
			{and}
			{/* Kept together, as in `ToolLinkLine`: a full stop could wrap onto a line of its own. */}
			<span className="whitespace-nowrap">
				<Link href={href("/tax-relief")}>{taxRelief}</Link>
				{stop}
			</span>{" "}
			{others}
		</p>
	);
}
