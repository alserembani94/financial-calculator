import { useId, useState } from "react";
import {
	type Details,
	isComplete,
	type Sen,
	YEARS,
	type Year,
} from "#/breakdown";
import {
	Card,
	Disclosure,
	formatRinggit,
	Link,
	Radio,
	RadioGroup,
	ResultFigure,
	Wordmark,
} from "#/design-system";
import { type Shown, shownDetails } from "#/salary/shown";
import { SALARY_WORDS } from "#/salary/words";
import { NoSalaryCard } from "#/site/NoSalaryCard";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { EDIT_HASH, SiteHeader } from "#/site/SiteHeader";
import { SITE_WORDS } from "#/site/words";
import {
	type AlreadyCounted,
	fromSalary,
	type SalaryOptions,
	type TaxYear,
	workOut,
} from "./calculate";
import {
	TAX_SOURCE_IDS,
	TAX_SOURCE_LINKS,
	TAX_SOURCES_CHECKED,
} from "./sources";
import { TAX_WORDS } from "./words";
import { openingYear } from "./year";

/** The saved salary the page reads: whole Details with the options its figures depend on. */
interface SalaryShown {
	details: Details;
	options: SalaryOptions;
}

/**
 * The salary the page works from: the saved one, read the way every page reads it
 * (`shownDetails`), whole and valid; null without one. A prefilled link's unsaved details aren't
 * read yet: the link band and its Save and Discard come with the ticket that adds links here, and
 * this is the one place that changes.
 */
function salaryFrom({ saved }: Shown): SalaryShown | null {
	if (saved.kind === "empty" || saved.saved === null) return null;
	const { salary, age, status, children, skbbk } = saved.saved;
	const details = { salary, age, status, children };
	if (!isComplete(details)) return null;
	return { details, options: { skbbk } };
}

/**
 * Tax relief (spec #305, #326): the possible refund when the person files, from their saved salary
 * for the financial year chosen. This first part counts what Salary already knows (yourself, your
 * spouse, your children, EPF, and SOCSO and EIS); the reliefs the person adds, and zakat (#329),
 * come later. Salary's figures never change.
 *
 * Commitments' frame (#288): on phones one column in the page's order, the top, the result, then
 * the year, Already counted, Good to know and the sources; from `lg`, those on the left and the
 * result on the right, beside them. Without a saved salary, the result card asks for it, and no row
 * from Salary shows (#295).
 */
export function TaxReliefScreen() {
	const { PAGE } = useWords(TAX_WORDS);
	const href = usePageHref();
	const [salary] = useState(() => salaryFrom(shownDetails()));
	// Read once as the page arrives: the year isn't saved, so every visit opens on the default (#290).
	const [today] = useState(() => new Date());
	const [opening] = useState(() => openingYear(today));
	const [year, setYear] = useState<Year>(opening.year);
	const figures = salary
		? workOut(fromSalary(salary.details, salary.options, year))
		: null;
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader
				current="tax-relief"
				wordmark={<Wordmark href={href("/")} />}
			/>
			{/* From `lg`, the top and the result share the first rows and the left column runs under
			    the top, as on Commitments, so the left column stays right under the top however tall
			    the result card. */}
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6 lg:grid lg:max-w-6xl lg:grid-cols-5 lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-8">
				<div className="flex flex-col gap-2 lg:col-span-3 lg:row-start-1">
					<h1 className="hyphens-auto font-display text-title-lg wrap-break-word">
						{PAGE.heading}
					</h1>
					<p className="text-body text-content-secondary">{PAGE.intro}</p>
					<p className="text-body text-content-secondary">{PAGE.onlyWorking}</p>
					<p className="text-small text-content-secondary">{PAGE.privacy}</p>
				</div>
				<div className="lg:col-span-2 lg:col-start-4 lg:row-span-2 lg:row-start-1">
					{figures ? <Result figures={figures} year={year} /> : <NoSalary />}
				</div>
				<div className="flex flex-col gap-6 lg:col-span-3 lg:col-start-1 lg:row-span-2 lg:row-start-2">
					<YearChoice
						year={year}
						onYear={setYear}
						filing={opening.filing}
						calendarYear={today.getFullYear()}
					/>
					{figures ? <Counted counted={figures.counted} /> : null}
					<GoodToKnow />
					<Sources />
				</div>
			</main>
			<SiteFooter />
		</div>
	);
}

/**
 * Salary's Financial year option (#290): its label, help and years, never saved. In the filing
 * season, a line says which year most people are filing for.
 */
function YearChoice({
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
function Result({ figures, year }: { figures: TaxYear; year: Year }) {
	const { RESULT } = useWords(TAX_WORDS);
	const { pcbYear, taxAfter, refund } = figures;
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
					{refund === 0 ? <p>{RESULT.none}</p> : null}
					<div className="flex flex-col gap-2">
						<ResultRow
							name={RESULT.pcbYear}
							amount={pcbYear}
							note={RESULT.pcbYearNote(figures.pcb)}
							figure="pcb-year"
						/>
						<ResultRow
							name={RESULT.taxAfter}
							amount={taxAfter}
							note={RESULT.taxAfterNote}
							figure="tax-after"
						/>
					</div>
					<p>{RESULT.payslipGap}</p>
					<p>{RESULT.mayOwe}</p>
					<p>{RESULT.takeHome}</p>
					<p>{RESULT.rules(year)}</p>
				</div>
			}
		/>
	);
}

/** No salary saved (#295): the card asks for it and links to Salary's form, as Commitments' does. */
function NoSalary() {
	const { RESULT } = useWords(TAX_WORDS);
	return (
		<NoSalaryCard
			title={RESULT.noSalary.title}
			line={RESULT.noSalary.line}
			button={RESULT.noSalary.button}
		/>
	);
}

/** A row of "See what's included": its name and, for a plain relief, its amount. */
const ROW =
	"flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line-neutral py-2 first:border-t-0 first:pt-0";

/**
 * "Already counted from Salary" (copy §5, #288): one line with the total, and "See what's included"
 * opening the rows: yourself, your spouse, your children, EPF and SOCSO and EIS, each with its
 * amount on the right. Shown only with a saved salary (#295).
 */
function Counted({ counted }: { counted: AlreadyCounted }) {
	const { COUNTED } = useWords(TAX_WORDS);
	const href = usePageHref();
	const headingId = useId();
	const [open, setOpen] = useState(false);
	const { self, spouse, children, epf, socsoEis, total } = counted;
	const amount = (text: string) => (
		<span className="ms-auto text-end tabular-nums text-content-primary">
			{text}
		</span>
	);
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2
					id={headingId}
					className="text-title-sm wrap-anywhere"
					data-figure="already-counted"
					data-sen={total}
				>
					{COUNTED.line(total)}
				</h2>
				<Disclosure
					title={COUNTED.open}
					level={3}
					isExpanded={open}
					onExpandedChange={setOpen}
				>
					<ul className="flex flex-col text-body text-content-primary">
						<li className={ROW} data-figure="counted-self" data-sen={self}>
							<span>{COUNTED.self}</span>
							{amount(formatRinggit(self))}
						</li>
						{spouse !== null ? (
							<li
								className={ROW}
								data-figure="counted-spouse"
								data-sen={spouse}
							>
								<span>{COUNTED.spouse}</span>
								{amount(formatRinggit(spouse))}
							</li>
						) : null}
						{children ? (
							<li
								className={ROW}
								data-figure="counted-children"
								data-sen={children.total}
							>
								<span>{COUNTED.children(children.count, children.each)}</span>
								{amount(formatRinggit(children.total))}
							</li>
						) : null}
						<li className={ROW} data-figure="counted-epf" data-sen={epf.used}>
							<span>{COUNTED.epf}</span>
							{amount(COUNTED.usedOf(epf.used, epf.cap))}
						</li>
						<li
							className={ROW}
							data-figure="counted-socso-eis"
							data-sen={socsoEis.used}
						>
							<span>{COUNTED.socsoEis}</span>
							{amount(COUNTED.usedOf(socsoEis.used, socsoEis.cap))}
							<span className="basis-full text-small text-content-secondary">
								{COUNTED.socsoEisNote}
							</span>
						</li>
					</ul>
					<p className="mt-3">{COUNTED.inPcb}</p>
					{/* Only while open, as Commitments' links in a panel: a closed panel's link would be
					    hidden but focusable to some browsers (axe's aria-hidden-focus). */}
					{open ? (
						<p className="mt-2">
							<Link href={href(`/salary${EDIT_HASH}`)}>{COUNTED.edit}</Link>
						</p>
					) : null}
				</Disclosure>
			</Card>
		</section>
	);
}

/** "Good to know" (copy §11): facts, never a plan. */
function GoodToKnow() {
	const { KNOW } = useWords(TAX_WORDS);
	const headingId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{KNOW.title}
				</h2>
				<ul className="flex list-disc flex-col gap-2 ps-5 text-body">
					{KNOW.lines.map((line) => (
						<li key={line}>{line}</li>
					))}
				</ul>
			</Card>
		</section>
	);
}

/** The sources (copy §12): each linked in the page's language, then the day they were checked. */
function Sources() {
	const { SOURCES } = useWords(TAX_WORDS);
	const { READING, CONTROLS } = useWords(SITE_WORDS);
	const lang = useLang();
	const headingId = useId();
	return (
		<section aria-labelledby={headingId} className="flex flex-col gap-3">
			<h2 id={headingId} className="text-title-sm">
				{READING.sources}
			</h2>
			<ul className="flex flex-col gap-2 text-small">
				{TAX_SOURCE_IDS.map((id) => (
					<li key={id}>
						<Link
							href={TAX_SOURCE_LINKS[id][lang]}
							target="_blank"
							newTabLabel={CONTROLS.newTab}
						>
							{SOURCES.titles[id]}
						</Link>
					</li>
				))}
			</ul>
			<p className="text-small text-content-secondary">
				{SOURCES.checked(TAX_SOURCES_CHECKED)}
			</p>
		</section>
	);
}
